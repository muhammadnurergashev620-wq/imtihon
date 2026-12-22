import { Injectable, Logger } from '@nestjs/common';
import type { Namespace, Socket } from 'socket.io';
import { DuelError, DuelMatchRunner } from './duel-match';
import { DuelResultsService } from './duel-results.service';
import {
  BOT_ID,
  LEVELS,
  newPlayer,
  RANKED_SETTINGS,
  RECONNECT_MS,
  ROOM_TIMEOUT_MS,
  type DuelModeName,
  type DuelSettings,
} from './duel-types';
import { DuelWordsService } from './duel-words.service';

export interface DuelUser {
  id: number;
  role: string;
  name: string;
}

export function duelUser(socket: Socket) {
  return (socket.data as { user?: DuelUser }).user!;
}

interface QueueEntry {
  userId: number;
  name: string;
  since: number;
}

interface FriendRoom {
  code: string;
  settings: DuelSettings;
  host: { userId: number; name: string };
  guest: { userId: number; name: string } | null;
  ready: Set<number>;
  timer: NodeJS.Timeout;
}

const RATE_LIMIT = 10; // events per second per user
const REMATCH_MS = 60 * 1000;

/**
 * "Kamonchilar dueli" in memory: who is connected, who is on which level server, the queues,
 * friend rooms and running matches. Works with ONE server instance (see README).
 */
@Injectable()
export class DuelStore {
  private readonly logger = new Logger(DuelStore.name);
  server: Namespace | null = null;
  private sockets = new Map<number, string>();
  private presence = new Map<string, Set<number>>(LEVELS.map((level) => [level, new Set()]));
  private queues = new Map<string, QueueEntry[]>(LEVELS.map((level) => [level, []]));
  private rooms = new Map<string, FriendRoom>();
  private matches = new Map<string, DuelMatchRunner>();
  private userMatch = new Map<number, string>();
  private rates = new Map<number, { second: number; count: number }>();

  constructor(
    private readonly words: DuelWordsService,
    private readonly results: DuelResultsService,
  ) {}

  // ---------- connection ----------

  private emitTo(userId: number, event: string, payload: unknown) {
    const socketId = this.sockets.get(userId);
    if (socketId) this.server?.to(socketId).emit(event, payload);
  }

  /** A second device drops the first one; a player of a running match comes back to it. */
  connect(socket: Socket) {
    const user = duelUser(socket);
    const old = this.sockets.get(user.id);
    if (old && old !== socket.id) {
      this.server?.to(old).emit('session:replaced', {});
      this.server?.in(old).disconnectSockets(true);
    }
    this.sockets.set(user.id, socket.id);
    const match = this.runningMatch(user.id);
    const player = match?.player(user.id);
    if (match && player) {
      player.socketId = socket.id;
      if (player.leaveTimer) clearTimeout(player.leaveTimer);
      player.leaveTimer = null;
      this.emitTo(match.opponentOf(user.id).userId, 'opponent:online', {});
    }
  }

  disconnect(socket: Socket) {
    const user = (socket.data as { user?: DuelUser }).user;
    if (!user || this.sockets.get(user.id) !== socket.id) return;
    this.sockets.delete(user.id);
    this.leaveServers(user.id);
    this.removeFromQueues(user.id);
    this.dropGuest(user.id);
    const match = this.runningMatch(user.id);
    const player = match?.player(user.id);
    if (!match || !player) return;
    player.socketId = null;
    this.emitTo(match.opponentOf(user.id).userId, 'opponent:offline', { reconnectMs: RECONNECT_MS });
    player.leaveTimer = setTimeout(() => match.forfeit(user.id, "Raqib chiqib ketdi, siz g'alaba qozondingiz"), RECONNECT_MS);
  }

  /** Simple flood guard: at most 10 events per second per user. */
  checkRate(userId: number) {
    const second = Math.floor(Date.now() / 1000);
    const rate = this.rates.get(userId);
    if (!rate || rate.second !== second) {
      this.rates.set(userId, { second, count: 1 });
      return;
    }
    rate.count++;
    if (rate.count > RATE_LIMIT) throw new DuelError("Juda ko'p so'rov, biroz kuting");
  }

  private runningMatch(userId: number) {
    const key = this.userMatch.get(userId);
    const match = key ? this.matches.get(key) : undefined;
    return match && match.phase !== 'finished' ? match : undefined;
  }

  /** The full state after (re)connecting: running match, friend room or queue. */
  state(socket: Socket) {
    const user = duelUser(socket);
    const match = this.runningMatch(user.id);
    const room = [...this.rooms.values()].find((item) => item.host.userId === user.id || item.guest?.userId === user.id);
    const queue = [...this.queues.entries()].map(([level, entries]) => ({ level, entry: entries.find((item) => item.userId === user.id) })).find((item) => item.entry);
    return {
      ok: true,
      userId: user.id,
      match: match ? match.stateFor(user.id) : null,
      room: room ? this.roomPayload(room) : null,
      queue: queue ? { level: queue.level, since: queue.entry!.since, serverNow: Date.now() } : null,
    };
  }

  // ---------- level servers ----------

  /** Live numbers of a level server: users on its page and users in its queue. */
  counts() {
    return Object.fromEntries(LEVELS.map((level) => [level, { onlineCount: this.presence.get(level)!.size, searchingCount: this.queues.get(level)!.length }]));
  }

  serverJoin(socket: Socket, level: string) {
    if (!LEVELS.includes(level)) throw new DuelError("Bunday server yo'q");
    this.leaveServers(duelUser(socket).id);
    this.presence.get(level)!.add(duelUser(socket).id);
    return { ok: true };
  }

  serverLeave(socket: Socket) {
    this.leaveServers(duelUser(socket).id);
    return { ok: true };
  }

  private leaveServers(userId: number) {
    for (const users of this.presence.values()) users.delete(userId);
  }

  // ---------- queue (ranked) ----------

  private removeFromQueues(userId: number) {
    for (const [level, entries] of this.queues) this.queues.set(level, entries.filter((entry) => entry.userId !== userId));
  }

  private checkFree(userId: number) {
    if (this.runningMatch(userId)) throw new DuelError("Siz hozir o'yindasiz");
  }

  private async checkLevel(level: string) {
    if (!LEVELS.includes(level)) throw new DuelError("Bunday server yo'q");
    if ((await this.words.levelCount(level)) < RANKED_SETTINGS.questionCount) throw new DuelError('Bu server hozircha mavjud emas');
  }

  /**
   * FIFO per level. A user is in one queue at a time and never meets himself.
   * The last 2 opponents are skipped when somebody else waits; otherwise they are paired anyway.
   */
  async queueJoin(socket: Socket, level: string) {
    const user = duelUser(socket);
    this.checkFree(user.id);
    await this.checkLevel(level);
    this.removeFromQueues(user.id);
    this.leaveRoom(user.id);
    const queue = this.queues.get(level)!;
    const others = queue.filter((entry) => entry.userId !== user.id);
    const recent = others.length > 1 ? await this.results.recentOpponents(user.id) : [];
    const partner = others.find((entry) => !recent.includes(entry.userId)) ?? others[0];
    if (!partner) {
      const entry = { userId: user.id, name: user.name, since: Date.now() };
      queue.push(entry);
      return { ok: true, queued: true, level, since: entry.since, serverNow: Date.now() };
    }
    this.removeFromQueues(partner.userId);
    void this.startMatch('ranked', level, this.rankedSettings(level), [partner, { userId: user.id, name: user.name }]);
    return { ok: true, queued: false };
  }

  queueLeave(socket: Socket) {
    this.removeFromQueues(duelUser(socket).id);
    return { ok: true };
  }

  /** "Bot bilan mashq": a practice match against the server bot (no trophies). */
  async practice(socket: Socket, level: string) {
    const user = duelUser(socket);
    this.checkFree(user.id);
    await this.checkLevel(level);
    this.removeFromQueues(user.id);
    void this.startMatch('practice', level, this.rankedSettings(level), [{ userId: user.id, name: user.name }, { userId: BOT_ID, name: `Bot · ${level.toUpperCase()}` }]);
    return { ok: true };
  }

  private rankedSettings(level: string): DuelSettings {
    return { ...RANKED_SETTINGS, source: { mode: 'levels', listIds: [], levels: [level] } };
  }

  // ---------- friend rooms ----------

  private roomPayload(room: FriendRoom) {
    return { code: room.code, settings: room.settings, host: room.host, guest: room.guest, ready: [...room.ready] };
  }

  private emitRoom(room: FriendRoom, event: string, payload: unknown) {
    this.emitTo(room.host.userId, event, payload);
    if (room.guest) this.emitTo(room.guest.userId, event, payload);
  }

  async roomCreate(socket: Socket, settings: DuelSettings) {
    const user = duelUser(socket);
    this.checkFree(user.id);
    const count = await this.words.sourceCount(user.id, settings);
    if (count < settings.questionCount) throw new DuelError(`So'zlar yetarli emas: ${count} ta, kamida ${settings.questionCount} ta kerak`);
    this.removeFromQueues(user.id);
    this.leaveRoom(user.id);
    const code = this.newCode();
    const room: FriendRoom = {
      code,
      settings,
      host: { userId: user.id, name: user.name },
      guest: null,
      ready: new Set(),
      timer: setTimeout(() => this.closeRoom(code, "Xona 10 daqiqada boshlanmadi va yopildi"), ROOM_TIMEOUT_MS),
    };
    this.rooms.set(code, room);
    return { ok: true, room: this.roomPayload(room) };
  }

  private newCode() {
    for (;;) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      if (!this.rooms.has(code)) return code;
    }
  }

  roomJoin(socket: Socket, code: string) {
    const user = duelUser(socket);
    this.checkFree(user.id);
    const room = this.rooms.get(code);
    if (!room) throw new DuelError('Bunday xona topilmadi');
    if (room.host.userId === user.id) throw new DuelError("O'zingiz bilan o'ynay olmaysiz");
    if (room.guest && room.guest.userId !== user.id) throw new DuelError('Xona to\'lgan');
    this.removeFromQueues(user.id);
    room.guest = { userId: user.id, name: user.name };
    this.emitRoom(room, 'room:update', this.roomPayload(room));
    return { ok: true, room: this.roomPayload(room) };
  }

  roomReady(socket: Socket) {
    const user = duelUser(socket);
    const room = this.userRoom(user.id);
    if (!room.guest) throw new DuelError("Do'stingiz hali qo'shilmadi");
    room.ready.add(user.id);
    this.emitRoom(room, 'room:update', this.roomPayload(room));
    if (room.ready.has(room.host.userId) && room.ready.has(room.guest.userId)) {
      clearTimeout(room.timer);
      this.rooms.delete(room.code);
      const level = room.settings.source.mode === 'levels' ? (room.settings.source.levels[0] ?? 'a2') : 'a2';
      void this.startMatch('friend', level, room.settings, [room.host, room.guest], room.host.userId);
    }
    return { ok: true };
  }

  roomLeave(socket: Socket) {
    this.leaveRoom(duelUser(socket).id);
    return { ok: true };
  }

  private userRoom(userId: number) {
    const room = [...this.rooms.values()].find((item) => item.host.userId === userId || item.guest?.userId === userId);
    if (!room) throw new DuelError('Xona topilmadi');
    return room;
  }

  /** The host leaving closes the room; the guest leaving frees the place. */
  private leaveRoom(userId: number) {
    const room = [...this.rooms.values()].find((item) => item.host.userId === userId || item.guest?.userId === userId);
    if (!room) return;
    if (room.host.userId === userId) {
      this.closeRoom(room.code, 'Xona egasi chiqib ketdi');
      return;
    }
    room.guest = null;
    room.ready.clear();
    this.emitRoom(room, 'room:update', this.roomPayload(room));
  }

  /** A guest who drops frees the place; the host's room waits (until its 10 minutes end) for a reload. */
  private dropGuest(userId: number) {
    const room = [...this.rooms.values()].find((item) => item.guest?.userId === userId);
    if (room) this.leaveRoom(userId);
  }

  private closeRoom(code: string, reason: string) {
    const room = this.rooms.get(code);
    if (!room) return;
    clearTimeout(room.timer);
    this.rooms.delete(code);
    this.emitRoom(room, 'room:closed', { reason });
  }

  // ---------- matches ----------

  /** Builds the questions once, saves the match row and starts it ("match:found" → 3 s → first question). */
  private async startMatch(mode: DuelModeName, level: string, settings: DuelSettings, people: { userId: number; name: string }[], wordsUserId = people[0].userId) {
    try {
      const questions = await this.words.questions(wordsUserId, settings);
      const humanIds = people.filter((person) => person.userId !== BOT_ID).map((person) => person.userId);
      const dbId = await this.results.createMatch(mode, level, settings, humanIds[0], humanIds[1] ?? null);
      const players = people.map((person) => newPlayer(person.userId, person.name, this.sockets.get(person.userId) ?? null, person.userId === BOT_ID));
      const key = `m${dbId}`;
      const match = new DuelMatchRunner({ key, dbId, mode, level, settings, players, questions }, {
        emitTo: (userId, event, payload) => this.emitTo(userId, event, payload),
        onFinish: (runner, winnerId, reason) => void this.finished(runner, winnerId, reason),
      });
      this.matches.set(key, match);
      for (const id of humanIds) this.userMatch.set(id, key);
      for (const id of humanIds) this.emitTo(id, 'match:found', match.stateFor(id));
      match.start();
    } catch (error) {
      const text = error instanceof DuelError ? error.message : "O'yinni boshlab bo'lmadi";
      if (!(error instanceof DuelError)) this.logger.error(error);
      for (const person of people) this.emitTo(person.userId, 'match:error', { error: text });
    }
  }

  private matchOf(socket: Socket) {
    const match = this.runningMatch(duelUser(socket).id);
    if (!match) throw new DuelError("Siz o'yinda emassiz");
    return match;
  }

  answer(socket: Socket, index: number, option: number) {
    return { ok: true, ...this.matchOf(socket).answer(duelUser(socket).id, index, option) };
  }

  release(socket: Socket, t: number) {
    return this.matchOf(socket).release(duelUser(socket).id, t);
  }

  forfeit(socket: Socket) {
    this.matchOf(socket).forfeit(duelUser(socket).id, "Raqib taslim bo'ldi");
    return { ok: true };
  }

  /** Saves the match, sends each player his result and keeps the match 60 s for "Revansh". */
  private async finished(match: DuelMatchRunner, winnerId: number | null, reason: string) {
    let trophies = new Map<number, number>();
    try {
      trophies = await this.results.save(match, winnerId);
    } catch (error) {
      this.logger.error(`Saving duel ${match.dbId} failed`, error as Error);
    }
    for (const player of match.players.filter((item) => !item.isBot)) {
      this.emitTo(player.userId, 'match:end', {
        matchId: match.dbId,
        mode: match.setup.mode,
        winnerId,
        reason,
        players: match.players.map((item) => ({ userId: item.userId, name: item.name, isBot: item.isBot, hp: item.hp, stats: item.stats })),
        trophyChange: trophies.get(player.userId) ?? 0,
        mistakes: player.mistakes,
      });
    }
    setTimeout(() => {
      this.matches.delete(match.key);
      for (const player of match.players) if (this.userMatch.get(player.userId) === match.key) this.userMatch.delete(player.userId);
    }, REMATCH_MS);
  }

  /** "Revansh": when both players (or the player against the bot) ask, a new match with the same settings. */
  rematch(socket: Socket) {
    const user = duelUser(socket);
    const key = this.userMatch.get(user.id);
    const match = key ? this.matches.get(key) : undefined;
    if (!match || match.phase !== 'finished') throw new DuelError('Revansh vaqti tugadi');
    const me = match.player(user.id)!;
    const opponent = match.opponentOf(user.id);
    me.rematch = true;
    if (!opponent.isBot && !opponent.rematch) {
      this.emitTo(opponent.userId, 'rematch:offer', { from: me.name });
      return { ok: true, waiting: true };
    }
    match.players.forEach((player) => (player.rematch = false));
    this.matches.delete(match.key);
    const people = match.players.map((player) => ({ userId: player.userId, name: player.name }));
    void this.startMatch(match.setup.mode, match.setup.level, match.setup.settings, people);
    return { ok: true, waiting: false };
  }
}
