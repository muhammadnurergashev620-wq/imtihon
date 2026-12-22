import { AIM_LEVELS, AIM_MS, crosshairAt, zoneOf, ZONE_DAMAGE, type AimZone } from './duel-aim';
import {
  BOT_ACCURACY,
  GOLDEN_MAX,
  type DuelPlayer,
  type MatchSetup,
  type RoundState,
  type ShotLog,
} from './duel-types';

/** How the runner talks to the outside world (the store sends it over Socket.IO). */
export interface MatchHooks {
  emitTo(userId: number, event: string, payload: unknown): void;
  onFinish(match: DuelMatchRunner, winnerId: number | null, reason: string): void;
}

/** A refused action inside a match (wrong phase, late answer...). */
export class DuelError extends Error {}

const AIM_LEAD_MS = 700; // time between "aim:start" and the moving crosshair (client draws the target)
const RELEASE_TOLERANCE_MS = 120;
const SHOT_SHOW_MS = 1900; // arrow flight (700 ms) + 1.2 s pause
const NEXT_ROUND_MS = 1600;
const COUNTDOWN_MS = 3000;

/**
 * One running duel. The server is the authority: it keeps the right answers, the time,
 * the aim parameters, the hit zones and the hearts. Clients only send an option and the release time.
 */
export class DuelMatchRunner {
  readonly key: string;
  readonly dbId: number;
  readonly setup: MatchSetup;
  readonly players: DuelPlayer[];
  round: RoundState | null = null;
  goldenCount = 0;
  phase: 'countdown' | 'round' | 'finished' = 'countdown';
  winnerId: number | null = null;
  endReason = '';
  readonly shots: ShotLog[] = [];
  readonly rounds: { index: number; wordId: number; firstCorrectUserId: number | null }[] = [];
  readonly startedAt = Date.now();
  private timers: NodeJS.Timeout[] = [];

  constructor(
    setup: MatchSetup,
    private readonly hooks: MatchHooks,
  ) {
    this.setup = setup;
    this.key = setup.key;
    this.dbId = setup.dbId;
    this.players = setup.players;
  }

  // ---------- helpers ----------

  player(userId: number) {
    return this.players.find((player) => player.userId === userId);
  }

  opponentOf(userId: number) {
    return this.players.find((player) => player.userId !== userId)!;
  }

  private emitAll(event: string, payload: unknown) {
    for (const player of this.players) this.hooks.emitTo(player.userId, event, payload);
  }

  private later(ms: number, run: () => void) {
    const timer = setTimeout(() => {
      this.timers = this.timers.filter((item) => item !== timer);
      if (this.phase !== 'finished') run();
    }, ms);
    this.timers.push(timer);
  }

  private clearTimers() {
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers = [];
  }

  hp() {
    return Object.fromEntries(this.players.map((player) => [player.userId, player.hp]));
  }

  private regularCount() {
    return this.setup.settings.questionCount;
  }

  // ---------- flow ----------

  start() {
    this.emitAll('match:start', { startsIn: COUNTDOWN_MS, serverNow: Date.now() });
    this.later(COUNTDOWN_MS, () => this.startRound(0));
  }

  private startRound(index: number) {
    const golden = index >= this.regularCount();
    const question = this.setup.questions[index % this.setup.questions.length];
    const now = Date.now();
    this.phase = 'round';
    this.round = {
      index,
      golden,
      question,
      startedAt: now,
      endsAt: now + this.setup.settings.seconds * 1000,
      answers: new Map(),
      shooters: [],
      firstCorrect: null,
      aim: null,
      phase: 'answer',
    };
    this.emitAll('round:question', this.questionPayload());
    const round = this.round;
    // The timer of an already finished round must not close the next one.
    this.later(this.setup.settings.seconds * 1000 + 150, () => this.round === round && this.endAnswering());
    this.planBotAnswer();
  }

  questionPayload() {
    const round = this.round!;
    return {
      index: round.index,
      number: round.golden ? this.goldenCount + 1 : round.index + 1,
      total: this.regularCount(),
      golden: round.golden,
      prompt: round.question.prompt,
      partOfSpeech: round.question.partOfSpeech,
      options: round.question.options,
      seconds: this.setup.settings.seconds,
      endsAt: round.endsAt,
      serverNow: Date.now(),
    };
  }

  private rule() {
    return this.round?.golden ? 'first' : this.setup.settings.answerRule;
  }

  /** A player's answer: only the first one counts, late answers are refused. */
  answer(userId: number, index: number, option: number) {
    const round = this.round;
    const player = this.player(userId);
    if (!round || !player || round.index !== index || round.phase !== 'answer') throw new DuelError('Bu savol yopilgan');
    if (Date.now() > round.endsAt) throw new DuelError('Vaqt tugadi');
    if (round.answers.has(userId)) throw new DuelError('Javob allaqachon qabul qilingan');
    if (!Number.isInteger(option) || option < 0 || option >= round.question.options.length) throw new DuelError("Noto'g'ri variant");

    const isCorrect = option === round.question.correctIndex;
    const ms = Date.now() - round.startedAt;
    round.answers.set(userId, { option, ms, isCorrect });
    this.countAnswer(player, isCorrect, ms);
    if (!isCorrect) this.emitAll('round:locked', { userId });

    if (this.rule() === 'first') {
      if (isCorrect) {
        round.firstCorrect = userId;
        round.shooters = [userId];
        this.endAnswering();
      } else if (round.answers.size === this.players.length) {
        this.endAnswering();
      }
    } else {
      if (isCorrect && round.firstCorrect === null) round.firstCorrect = userId;
      if (round.answers.size === this.players.length) this.endAnswering();
    }
    return { isCorrect };
  }

  private countAnswer(player: DuelPlayer, isCorrect: boolean, ms: number) {
    const round = this.round!;
    player.stats.answered++;
    player.answers.push({ wordId: round.question.wordId, isCorrect });
    if (isCorrect) {
      player.stats.correct++;
      player.stats.fastestMs = player.stats.fastestMs === null ? ms : Math.min(player.stats.fastestMs, ms);
    } else if (!player.isBot) {
      const correct = round.question.options[round.question.correctIndex];
      player.mistakes.push({ wordId: round.question.wordId, value: round.question.value, correct });
    }
  }

  /** Answering is over (right answer, everybody answered or time): shooters aim, or the round ends. */
  private endAnswering() {
    const round = this.round;
    if (!round || round.phase !== 'answer') return;
    if (this.rule() === 'both') {
      round.shooters = [...round.answers.entries()].filter(([, answer]) => answer.isCorrect).sort((a, b) => a[1].ms - b[1].ms).map(([id]) => id);
    }
    this.rounds.push({ index: round.index, wordId: round.question.wordId, firstCorrectUserId: round.firstCorrect || null });
    this.emitAll('round:winner', { index: round.index, shooterIds: round.shooters });
    if (round.shooters.length === 0) {
      round.phase = 'result';
      this.endRound(false);
    } else {
      this.startAim();
    }
  }

  private startAim() {
    const round = this.round!;
    const level = AIM_LEVELS[this.setup.level] ?? AIM_LEVELS.b1;
    round.phase = 'aim';
    round.aim = { seed: 1 + Math.floor(Math.random() * 999_983), speed: level.speed, startAt: Date.now() + AIM_LEAD_MS, zones: level.zones, releases: new Map() };
    for (const player of this.players) {
      if (round.shooters.includes(player.userId)) {
        this.hooks.emitTo(player.userId, 'aim:start', this.aimPayload());
      } else {
        this.hooks.emitTo(player.userId, 'aim:wait', { shooterIds: round.shooters });
      }
    }
    this.later(AIM_LEAD_MS + AIM_MS + 150, () => this.round === round && this.resolveAim());
    this.planBotAim();
  }

  aimPayload() {
    const aim = this.round!.aim!;
    return { seed: aim.seed, speed: aim.speed, startAt: aim.startAt, zones: aim.zones, durationMs: AIM_MS, serverNow: Date.now() };
  }

  /**
   * The shooter lets go. `t` is the client's ms since startAt; the server measures it too.
   * The client value is used only within ±120 ms of the server's (network delay), otherwise the server's.
   */
  release(userId: number, t: number) {
    const round = this.round;
    const aim = round?.aim;
    if (!round || !aim || round.phase !== 'aim' || !round.shooters.includes(userId)) throw new DuelError("Hozir o'q otib bo'lmaydi");
    if (aim.releases.has(userId)) throw new DuelError("O'q allaqachon uzilgan");
    const serverMs = Date.now() - aim.startAt;
    if (serverMs > AIM_MS + 150) throw new DuelError('Vaqt tugadi');
    const clientMs = Number(t);
    const used = Number.isFinite(clientMs) && Math.abs(clientMs - serverMs) <= RELEASE_TOLERANCE_MS ? clientMs : serverMs;
    const ms = Math.min(AIM_MS, Math.max(0, used));
    const point = crosshairAt(aim, ms);
    aim.releases.set(userId, { ms, zone: serverMs < 0 ? 'miss' : zoneOf(point, aim.zones), point });
    if (aim.releases.size === round.shooters.length) this.resolveAim();
    return { ok: true };
  }

  /** All shots land at the same time; a shooter who did not release misses. */
  private resolveAim() {
    const round = this.round;
    const aim = round?.aim;
    if (!round || !aim || round.phase !== 'aim') return;
    round.phase = 'result';
    const shots = round.shooters.map((shooterId) => {
      const release = aim.releases.get(shooterId) ?? { ms: AIM_MS, zone: 'miss' as AimZone, point: crosshairAt(aim, AIM_MS) };
      return { shooterId, targetId: this.opponentOf(shooterId).userId, zone: release.zone, damage: ZONE_DAMAGE[release.zone], point: release.point, aimMs: Math.round(release.ms), released: aim.releases.has(shooterId) };
    });
    for (const shot of shots) {
      const shooter = this.player(shot.shooterId)!;
      const target = this.player(shot.targetId)!;
      target.hp = Math.max(0, target.hp - shot.damage);
      shooter.stats.shots++;
      if (shot.damage > 0) shooter.stats.hits++;
      if (shot.zone === 'head') shooter.stats.heads++;
      this.shots.push({ roundIndex: round.index, shooterId: shot.shooterId, zone: shot.zone, damage: shot.damage, aimMs: shot.aimMs });
    }
    this.emitAll('shot:result', { index: round.index, shots, hp: this.hp() });
    const hit = shots.some((shot) => shot.damage > 0);
    this.later(SHOT_SHOW_MS, () => this.endRound(hit));
  }

  /** Shows the right answer, then: end of the match, a golden question, or the next question. */
  private endRound(hit: boolean) {
    const round = this.round!;
    const correctText = round.question.options[round.question.correctIndex];
    this.emitAll('round:end', { index: round.index, correctIndex: round.question.correctIndex, correctText, hp: this.hp() });
    const dead = this.players.filter((player) => player.hp <= 0);
    if (dead.length > 0) return this.finish(this.byHp(), dead.length === 2 ? 'Ikkalangiz ham yiqildingiz' : 'Jon tugadi');
    if (round.golden) {
      this.goldenCount++;
      if (hit) return this.finish(round.shooters[0], 'Oltin savol');
      if (this.goldenCount >= GOLDEN_MAX) return this.finish(null, "Oltin savollar tugadi");
    } else if (round.index + 1 >= this.regularCount()) {
      const leader = this.byHp();
      if (leader !== null) return this.finish(leader, 'Savollar tugadi');
      this.emitAll('round:golden', { max: GOLDEN_MAX });
    }
    this.later(NEXT_ROUND_MS, () => this.startRound(round.index + 1));
  }

  /** The player with more hearts, or null when equal. */
  private byHp() {
    const [a, b] = this.players;
    if (a.hp === b.hp) return null;
    return a.hp > b.hp ? a.userId : b.userId;
  }

  forfeit(userId: number, reason: string) {
    if (this.phase === 'finished') return;
    this.finish(this.opponentOf(userId).userId, reason);
  }

  private finish(winnerId: number | null, reason: string) {
    if (this.phase === 'finished') return;
    this.phase = 'finished';
    this.winnerId = winnerId;
    this.endReason = reason;
    this.clearTimers();
    for (const player of this.players) {
      if (player.leaveTimer) clearTimeout(player.leaveTimer);
      player.leaveTimer = null;
    }
    this.hooks.onFinish(this, winnerId, reason);
  }

  // ---------- bot ----------

  private bot() {
    return this.players.find((player) => player.isBot);
  }

  /** The bot answers in 2–9 s, right with the probability of its level. */
  private planBotAnswer() {
    const bot = this.bot();
    const round = this.round!;
    if (!bot) return;
    const latest = Math.max(2200, this.setup.settings.seconds * 1000 - 400);
    const delay = Math.min(latest, 2000 + Math.random() * 7000);
    const isRight = Math.random() < (BOT_ACCURACY[this.setup.level] ?? 0.7);
    const wrong = round.question.options.map((_, i) => i).filter((i) => i !== round.question.correctIndex);
    const option = isRight ? round.question.correctIndex : wrong[Math.floor(Math.random() * wrong.length)];
    this.later(delay, () => {
      if (this.round === round && round.phase === 'answer' && Date.now() <= round.endsAt) this.answer(bot.userId, round.index, option);
    });
  }

  /** The bot aims like its level: a head shot, a body shot or a miss. */
  private planBotAim() {
    const bot = this.bot();
    const round = this.round!;
    if (!bot || !round.shooters.includes(bot.userId)) return;
    const accuracy = BOT_ACCURACY[this.setup.level] ?? 0.7;
    const roll = Math.random();
    const zone: AimZone = roll < accuracy * 0.3 ? 'head' : roll < accuracy ? 'body' : 'miss';
    const ms = 900 + Math.random() * 2200;
    this.later(AIM_LEAD_MS + ms, () => {
      const aim = round.aim;
      if (!aim || round.phase !== 'aim') return;
      aim.releases.set(bot.userId, { ms, zone, point: botPoint(zone, aim.zones) });
      if (aim.releases.size === round.shooters.length) this.resolveAim();
    });
  }

  // ---------- reconnect ----------

  /** Everything a (re)connected player needs to draw the current screen. */
  stateFor(userId: number) {
    const round = this.round;
    const me = this.player(userId);
    const aimForMe = round?.phase === 'aim' && round.shooters.includes(userId) && !round.aim?.releases.has(userId);
    return {
      key: this.key,
      matchId: this.dbId,
      mode: this.setup.mode,
      level: this.setup.level,
      settings: this.setup.settings,
      phase: this.phase,
      players: this.players.map((player) => ({ userId: player.userId, name: player.name, isBot: player.isBot, hp: player.hp, online: player.isBot || !!player.socketId })),
      question: round && round.phase === 'answer' ? this.questionPayload() : null,
      myAnswer: round && me ? (round.answers.get(userId) ?? null) : null,
      roundPhase: round?.phase ?? null,
      shooterIds: round?.shooters ?? [],
      aim: aimForMe ? this.aimPayload() : null,
    };
  }
}

/** A point inside the bot's zone (for drawing its arrow). */
function botPoint(zone: AimZone, zones: { head: number; body: number }) {
  const angle = Math.random() * Math.PI * 2;
  const radius = zone === 'head' ? Math.random() * zones.head * 0.8 : zone === 'body' ? zones.head + Math.random() * (zones.body - zones.head) * 0.9 : zones.body + 6 + Math.random() * 15;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}
