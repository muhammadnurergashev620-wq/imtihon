import { Injectable, Logger } from '@nestjs/common';
import type { Server, Socket } from 'socket.io';
import { LiveGameStatus } from '../../../generated/prisma/client';
import { PrismaService } from '../../config/database/prisma.service';
import { LearningService } from '../progress/learning.service';
import { LiveQuestion, livePoints } from './live-questions';
import {
  answeredCount,
  HOST_RECONNECT_MS,
  LiveRoom,
  LOBBY_TIMEOUT_MS,
  lobbyPayload,
  optionCounts,
  PLAYER_RECONNECT_MS,
  questionPayload,
  ranking,
  topFive,
} from './live-room';

export interface SocketUser {
  id: number;
  role: string;
  name: string;
}

/** The user saved on the socket at connection (see LiveGamesGateway.handleConnection). */
export function socketUser(socket: Socket) {
  return (socket.data as { user?: SocketUser }).user;
}

/** A refused action: the message goes back to the client in the ack. */
export class LiveError extends Error {}

/**
 * All running live games, kept in memory (Map<code, room>): works with ONE server instance.
 * Finished games are written to live_games / live_game_players / live_game_answers.
 */
@Injectable()
export class LiveGamesStore {
  private readonly logger = new Logger(LiveGamesStore.name);
  private readonly rooms = new Map<string, LiveRoom>();
  server: Server | null = null;

  constructor(
    private readonly db: PrismaService,
    private readonly learning: LearningService,
  ) {}

  isCodeTaken(code: string) {
    return this.rooms.has(code);
  }

  addRoom(data: { id: number; code: string; hostId: number; title: string | null; seconds: number; questions: LiveQuestion[] }) {
    const room: LiveRoom = {
      ...data,
      hostSocketId: null,
      phase: 'lobby',
      index: -1,
      questionStartedAt: 0,
      questionEndsAt: 0,
      players: new Map(),
      questionTimer: null,
      hostTimer: null,
      lobbyTimer: null,
      lastReveal: null,
    };
    room.lobbyTimer = setTimeout(() => void this.cancel(room, "Lobbi 30 daqiqa ichida boshlanmadi"), LOBBY_TIMEOUT_MS);
    this.rooms.set(room.code, room);
  }

  private findById(gameId: number) {
    return [...this.rooms.values()].find((room) => room.id === gameId);
  }

  private hostRoom(socket: Socket) {
    const user = socketUser(socket)!;
    const room = [...this.rooms.values()].find((item) => item.hostId === user.id && item.hostSocketId === socket.id);
    if (!room) throw new LiveError("O'yin topilmadi");
    return room;
  }

  private emit(room: LiveRoom, event: string, payload: unknown) {
    this.server?.to(`live:${room.code}`).emit(event, payload);
  }

  private emitHost(room: LiveRoom, event: string, payload: unknown) {
    if (room.hostSocketId) this.server?.to(room.hostSocketId).emit(event, payload);
  }

  // ---------- host ----------

  /** The teacher opens (or re-opens after a reload) the room of a game he created. */
  async hostJoin(socket: Socket, gameId: number) {
    const user = socketUser(socket)!;
    const room = this.findById(gameId);
    if (!room || room.hostId !== user.id) throw new LiveError("O'yin topilmadi yoki tugagan");
    if (room.hostSocketId && room.hostSocketId !== socket.id) {
      this.server?.to(room.hostSocketId).emit('session:replaced', {});
      this.server?.in(room.hostSocketId).disconnectSockets(true);
    }
    room.hostSocketId = socket.id;
    if (room.hostTimer) clearTimeout(room.hostTimer);
    room.hostTimer = null;
    await socket.join(`live:${room.code}`);
    return this.state(room, null);
  }

  start(socket: Socket) {
    const room = this.hostRoom(socket);
    if (room.phase !== 'lobby') throw new LiveError("O'yin allaqachon boshlangan");
    if (room.players.size === 0) throw new LiveError("Kamida 1 ta o'yinchi kerak");
    if (room.lobbyTimer) clearTimeout(room.lobbyTimer);
    void this.db.liveGame.update({ where: { id: room.id }, data: { status: LiveGameStatus.running, startedAt: new Date() } });
    this.emit(room, 'game:started', { total: room.questions.length });
    this.showQuestion(room, 0);
    return { ok: true };
  }

  next(socket: Socket) {
    const room = this.hostRoom(socket);
    if (room.phase !== 'reveal') throw new LiveError('Avval javoblar ochilsin');
    if (room.index + 1 >= room.questions.length) {
      void this.finish(room);
    } else {
      this.showQuestion(room, room.index + 1);
    }
    return { ok: true };
  }

  end(socket: Socket) {
    const room = this.hostRoom(socket);
    if (room.phase === 'lobby') {
      void this.cancel(room, "O'qituvchi o'yinni bekor qildi");
    } else {
      if (room.phase === 'question') this.reveal(room);
      void this.finish(room);
    }
    return { ok: true };
  }

  kick(socket: Socket, userId: number) {
    const room = this.hostRoom(socket);
    const player = room.players.get(userId);
    if (!player) throw new LiveError("O'yinchi topilmadi");
    if (player.socketId) {
      this.server?.to(player.socketId).emit('player:kicked', {});
      this.server?.in(player.socketId).socketsLeave(`live:${room.code}`);
    }
    if (player.leaveTimer) clearTimeout(player.leaveTimer);
    room.players.delete(userId);
    this.emit(room, 'lobby:update', lobbyPayload(room));
    return { ok: true };
  }

  // ---------- player ----------

  /** Join by code. A player who already joined comes back (reload, other device: the old one is dropped). */
  async playerJoin(socket: Socket, code: string) {
    const user = socketUser(socket)!;
    if (user.role !== 'STUDENT') throw new LiveError("Jonli o'yinga faqat o'quvchilar qo'shiladi");
    const room = this.rooms.get(code);
    if (!room) throw new LiveError('Bunday o\'yin topilmadi');
    let player = room.players.get(user.id);
    if (!player && room.phase !== 'lobby') throw new LiveError("O'yin boshlangan");
    if (!player) {
      player = { userId: user.id, name: user.name, socketId: null, score: 0, correctCount: 0, streak: 0, lastPoints: 0, answers: new Map(), leaveTimer: null };
      room.players.set(user.id, player);
    }
    if (player.socketId && player.socketId !== socket.id) {
      this.server?.to(player.socketId).emit('session:replaced', {});
      this.server?.in(player.socketId).disconnectSockets(true);
    }
    player.socketId = socket.id;
    if (player.leaveTimer) clearTimeout(player.leaveTimer);
    player.leaveTimer = null;
    await socket.join(`live:${room.code}`);
    this.emit(room, 'lobby:update', lobbyPayload(room));
    return this.state(room, user.id);
  }

  answer(socket: Socket, index: number, option: number) {
    const user = socketUser(socket)!;
    const room = [...this.rooms.values()].find((item) => item.players.get(user.id)?.socketId === socket.id);
    const player = room?.players.get(user.id);
    if (!room || !player) throw new LiveError("Siz bu o'yinda emassiz");
    if (room.phase !== 'question' || index !== room.index) throw new LiveError('Bu savol yopilgan');
    const now = Date.now();
    if (now > room.questionEndsAt) throw new LiveError('Vaqt tugadi');
    if (player.answers.has(index)) throw new LiveError('Javob allaqachon qabul qilingan');
    const question = room.questions[index];
    if (!Number.isInteger(option) || option < 0 || option >= question.options.length) throw new LiveError("Noto'g'ri variant");

    const isCorrect = option === question.correctIndex;
    player.streak = isCorrect ? player.streak + 1 : 0;
    const points = isCorrect ? livePoints(room.questionEndsAt - now, room.seconds * 1000, player.streak) : 0;
    player.answers.set(index, { option, ms: now - room.questionStartedAt, points, isCorrect });
    player.score += points;
    player.correctCount += isCorrect ? 1 : 0;
    player.lastPoints = points;

    this.emitHost(room, 'question:progress', { answered: answeredCount(room), total: room.players.size, counts: optionCounts(room) });
    if (answeredCount(room) === room.players.size) this.reveal(room);
    return { ok: true };
  }

  async playerLeave(socket: Socket) {
    const user = socketUser(socket)!;
    for (const room of this.rooms.values()) {
      const player = room.players.get(user.id);
      if (player?.socketId !== socket.id) continue;
      await socket.leave(`live:${room.code}`);
      if (room.phase === 'lobby') {
        room.players.delete(user.id);
      } else {
        player.socketId = null;
      }
      this.emit(room, 'lobby:update', lobbyPayload(room));
    }
    return { ok: true };
  }

  /** A dropped connection: players get 30 s to come back in the lobby, the host 2 minutes. */
  disconnect(socket: Socket) {
    const user = socketUser(socket);
    if (!user) return;
    for (const room of this.rooms.values()) {
      if (room.hostSocketId === socket.id) {
        room.hostSocketId = null;
        room.hostTimer = setTimeout(() => void this.cancel(room, "O'qituvchi uzilib qoldi"), HOST_RECONNECT_MS);
      }
      const player = room.players.get(user.id);
      if (player?.socketId !== socket.id) continue;
      player.socketId = null;
      if (room.phase === 'lobby') {
        player.leaveTimer = setTimeout(() => {
          room.players.delete(user.id);
          this.emit(room, 'lobby:update', lobbyPayload(room));
        }, PLAYER_RECONNECT_MS);
      }
      this.emit(room, 'lobby:update', lobbyPayload(room));
    }
  }

  // ---------- game flow ----------

  private showQuestion(room: LiveRoom, index: number) {
    room.phase = 'question';
    room.index = index;
    room.questionStartedAt = Date.now();
    room.questionEndsAt = room.questionStartedAt + room.seconds * 1000;
    if (room.questionTimer) clearTimeout(room.questionTimer);
    room.questionTimer = setTimeout(() => this.reveal(room), room.seconds * 1000 + 200);
    this.emit(room, 'question:show', questionPayload(room));
    this.emitHost(room, 'question:progress', { answered: 0, total: room.players.size, counts: optionCounts(room) });
  }

  /** Time is over or everybody answered: the right answer, counts and top 5 go to everybody. */
  private reveal(room: LiveRoom) {
    if (room.phase !== 'question') return;
    if (room.questionTimer) clearTimeout(room.questionTimer);
    room.phase = 'reveal';
    for (const player of room.players.values()) {
      if (!player.answers.has(room.index)) {
        player.streak = 0;
        player.lastPoints = 0;
      }
    }
    const question = room.questions[room.index];
    room.lastReveal = {
      index: room.index,
      total: room.questions.length,
      correctIndex: question.correctIndex,
      correctText: question.options[question.correctIndex],
      counts: optionCounts(room),
      top5: topFive(room),
      isLast: room.index + 1 >= room.questions.length,
    };
    this.emit(room, 'question:reveal', room.lastReveal);
    this.sendPersonalResults(room);
  }

  private sendPersonalResults(room: LiveRoom) {
    const order = ranking(room);
    order.forEach((player, place) => {
      if (!player.socketId) return;
      const answer = player.answers.get(room.index);
      this.server?.to(player.socketId).emit('player:result', {
        answered: !!answer,
        isCorrect: !!answer?.isCorrect,
        points: answer?.points ?? 0,
        score: player.score,
        rank: place + 1,
        players: order.length,
        gapToNext: place > 0 ? order[place - 1].score - player.score : 0,
      });
    });
  }

  /** Writes the game, sends the final table and updates learning progress of every player. */
  private async finish(room: LiveRoom) {
    if (room.phase === 'finished') return;
    room.phase = 'finished';
    this.clearTimers(room);
    const order = ranking(room);
    const table = order.map((player, index) => ({ rank: index + 1, userId: player.userId, name: player.name, score: player.score, correctCount: player.correctCount }));
    this.emit(room, 'game:finished', { gameId: room.id, table, total: room.index + 1 });
    try {
      await this.save(room, table);
      await this.updateLearning(room);
    } catch (error) {
      this.logger.error(`Saving live game ${room.id} failed`, error as Error);
    }
    setTimeout(() => this.rooms.delete(room.code), 60 * 1000);
  }

  private async save(room: LiveRoom, table: { rank: number; userId: number; score: number; correctCount: number }[]) {
    const asked = room.questions.slice(0, room.index + 1);
    const answers = [...room.players.values()].flatMap((player) =>
      asked.map((question, index) => {
        const answer = player.answers.get(index);
        return {
          gameId: room.id,
          userId: player.userId,
          questionIndex: index,
          wordId: question.wordId,
          isCorrect: !!answer?.isCorrect,
          ms: answer?.ms ?? room.seconds * 1000,
          points: answer?.points ?? 0,
        };
      }),
    );
    await this.db.$transaction([
      this.db.liveGame.update({ where: { id: room.id }, data: { status: LiveGameStatus.finished, finishedAt: new Date() } }),
      this.db.liveGamePlayer.createMany({ data: table.map((row) => ({ gameId: room.id, userId: row.userId, score: row.score, correctCount: row.correctCount, rank: row.rank })) }),
      this.db.liveGameAnswer.createMany({ data: answers }),
    ]);
  }

  /** Given answers count as learning (1.4); unanswered questions are skipped. No rating for live score. */
  private async updateLearning(room: LiveRoom) {
    for (const player of room.players.values()) {
      for (const [index, answer] of player.answers) {
        await this.learning.answer(player.userId, room.questions[index].wordId, answer.isCorrect);
      }
    }
  }

  async cancel(room: LiveRoom, reason: string) {
    if (!this.rooms.has(room.code) || room.phase === 'finished') return;
    this.clearTimers(room);
    this.emit(room, 'game:cancelled', { reason });
    this.rooms.delete(room.code);
    await this.db.liveGame.update({ where: { id: room.id }, data: { status: LiveGameStatus.cancelled, finishedAt: new Date() } });
  }

  private clearTimers(room: LiveRoom) {
    for (const timer of [room.questionTimer, room.hostTimer, room.lobbyTimer]) {
      if (timer) clearTimeout(timer);
    }
    for (const player of room.players.values()) {
      if (player.leaveTimer) clearTimeout(player.leaveTimer);
    }
  }

  /** Everything a (re)connected client needs to draw the current screen. */
  private state(room: LiveRoom, userId: number | null) {
    const player = userId ? room.players.get(userId) : undefined;
    return {
      ok: true,
      phase: room.phase,
      lobby: lobbyPayload(room),
      question: room.phase === 'question' ? questionPayload(room) : null,
      reveal: room.phase === 'reveal' ? room.lastReveal : null,
      answered: player ? player.answers.has(room.index) : false,
      score: player?.score ?? 0,
      progress: room.phase === 'question' ? { answered: answeredCount(room), total: room.players.size, counts: optionCounts(room) } : null,
    };
  }
}
