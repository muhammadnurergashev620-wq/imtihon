import { LiveQuestion } from './live-questions';

/** Types of a live game kept in memory while it runs (one server instance). */

export interface LiveAnswer {
  option: number;
  ms: number;
  points: number;
  isCorrect: boolean;
}

export interface LivePlayer {
  userId: number;
  name: string;
  socketId: string | null;
  score: number;
  correctCount: number;
  streak: number;
  lastPoints: number;
  answers: Map<number, LiveAnswer>;
  leaveTimer: NodeJS.Timeout | null;
}

export type LivePhase = 'lobby' | 'question' | 'reveal' | 'finished';

export interface LiveRoom {
  id: number;
  code: string;
  hostId: number;
  hostSocketId: string | null;
  title: string | null;
  seconds: number;
  questions: LiveQuestion[];
  phase: LivePhase;
  index: number;
  questionStartedAt: number;
  questionEndsAt: number;
  players: Map<number, LivePlayer>;
  questionTimer: NodeJS.Timeout | null;
  hostTimer: NodeJS.Timeout | null;
  lobbyTimer: NodeJS.Timeout | null;
  /** The last question:reveal payload, for a client that reconnects during the reveal. */
  lastReveal: unknown;
}

export const LOBBY_TIMEOUT_MS = 30 * 60 * 1000;
export const HOST_RECONNECT_MS = 2 * 60 * 1000;
export const PLAYER_RECONNECT_MS = 30 * 1000;

/** Players ordered by score (then by fewer total answer time): 1st place first. */
export function ranking(room: LiveRoom) {
  const totalMs = (player: LivePlayer) => [...player.answers.values()].reduce((sum, answer) => sum + answer.ms, 0);
  return [...room.players.values()].sort((a, b) => b.score - a.score || totalMs(a) - totalMs(b));
}

export function lobbyPayload(room: LiveRoom) {
  return {
    gameId: room.id,
    code: room.code,
    title: room.title,
    players: [...room.players.values()].map((player) => ({ userId: player.userId, name: player.name, online: !!player.socketId })),
  };
}

/** The question without the right answer. */
export function questionPayload(room: LiveRoom) {
  const question = room.questions[room.index];
  return {
    index: room.index,
    total: room.questions.length,
    prompt: question.prompt,
    partOfSpeech: question.partOfSpeech,
    options: question.options,
    seconds: room.seconds,
    endsAt: room.questionEndsAt,
    serverNow: Date.now(),
  };
}

/** How many players chose each option of the current question. */
export function optionCounts(room: LiveRoom) {
  const counts = room.questions[room.index].options.map(() => 0);
  for (const player of room.players.values()) {
    const answer = player.answers.get(room.index);
    if (answer) counts[answer.option]++;
  }
  return counts;
}

export function answeredCount(room: LiveRoom) {
  return [...room.players.values()].filter((player) => player.answers.has(room.index)).length;
}

export function topFive(room: LiveRoom) {
  return ranking(room).slice(0, 5).map((player, index) => ({
    rank: index + 1,
    userId: player.userId,
    name: player.name,
    score: player.score,
    lastPoints: player.lastPoints,
  }));
}
