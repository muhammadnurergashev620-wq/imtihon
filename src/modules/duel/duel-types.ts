import type { LiveQuestion } from '../live-games/live-questions';
import type { AimParams, AimZone, AimZones } from './duel-aim';

/** Types of "Kamonchilar dueli" kept in memory while a match runs (one server instance). */

export type AnswerRule = 'first' | 'both';
export type DuelModeName = 'friend' | 'ranked' | 'practice';

export interface DuelSettings {
  source: { mode: 'lists' | 'levels'; listIds: number[]; levels: string[] };
  direction: 'en-uz' | 'uz-en';
  questionCount: number;
  seconds: number;
  answerRule: AnswerRule;
}

export const LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
export const LEVEL_TITLES: Record<string, string> = {
  a1: "Boshlang'ich",
  a2: 'Elementar',
  b1: "O'rta",
  b2: "O'rtadan yuqori",
  c1: 'Ilg\'or',
  c2: 'Mukammal',
};

export const START_HP = 10;
export const GOLDEN_MAX = 5;
export const BOT_ID = 0;
export const BOT_ACCURACY: Record<string, number> = { a1: 0.55, a2: 0.62, b1: 0.7, b2: 0.78, c1: 0.85, c2: 0.9 };
export const RANKED_SETTINGS = { direction: 'en-uz', questionCount: 15, seconds: 12, answerRule: 'first' } as const;
export const RECONNECT_MS = 30 * 1000;
export const ROOM_TIMEOUT_MS = 10 * 60 * 1000;
export const TROPHY_WIN = 25;
export const TROPHY_LOSS = 15;

export interface PlayerStats {
  correct: number;
  answered: number;
  shots: number;
  hits: number;
  heads: number;
  fastestMs: number | null;
}

export interface DuelPlayer {
  userId: number; // BOT_ID for the bot
  name: string;
  isBot: boolean;
  socketId: string | null;
  hp: number;
  leaveTimer: NodeJS.Timeout | null;
  stats: PlayerStats;
  answers: { wordId: number; isCorrect: boolean }[];
  mistakes: { wordId: number; value: string; correct: string }[];
  rematch: boolean;
}

export interface RoundAnswer {
  option: number;
  ms: number;
  isCorrect: boolean;
}

export interface AimState extends AimParams {
  startAt: number;
  zones: AimZones;
  releases: Map<number, { ms: number; zone: AimZone; point: { x: number; y: number } }>;
}

export interface RoundState {
  index: number;
  golden: boolean;
  question: LiveQuestion;
  startedAt: number;
  endsAt: number;
  answers: Map<number, RoundAnswer>;
  shooters: number[];
  firstCorrect: number | null;
  aim: AimState | null;
  phase: 'answer' | 'aim' | 'result';
}

export interface ShotLog {
  roundIndex: number;
  shooterId: number;
  zone: AimZone;
  damage: number;
  aimMs: number;
}

export interface MatchSetup {
  key: string;
  dbId: number;
  mode: DuelModeName;
  level: string; // aim difficulty (a1..c2)
  settings: DuelSettings;
  players: DuelPlayer[];
  questions: LiveQuestion[];
}

export function newPlayer(userId: number, name: string, socketId: string | null, isBot = false): DuelPlayer {
  return {
    userId,
    name,
    isBot,
    socketId,
    hp: START_HP,
    leaveTimer: null,
    stats: { correct: 0, answered: 0, shots: 0, hits: 0, heads: 0, fastestMs: null },
    answers: [],
    mistakes: [],
    rematch: false,
  };
}
