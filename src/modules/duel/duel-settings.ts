import { DuelError } from './duel-match';
import { LEVELS, type DuelSettings } from './duel-types';

/** Checks the friend room settings sent over the socket (no DTO pipe there). */
export function parseSettings(body: unknown): DuelSettings {
  const value = (body ?? {}) as Record<string, unknown>;
  const source = (value.source ?? {}) as Record<string, unknown>;
  const mode = source.mode === 'lists' ? 'lists' : 'levels';
  const listIds = Array.isArray(source.listIds) ? source.listIds.map(Number).filter(Number.isInteger).slice(0, 50) : [];
  const levels = Array.isArray(source.levels) ? source.levels.map(String).filter((level) => LEVELS.includes(level)) : [];
  if (mode === 'lists' && listIds.length === 0) throw new DuelError("Kamida bitta to'plam tanlang");
  if (mode === 'levels' && levels.length === 0) throw new DuelError('Kamida bitta daraja tanlang');
  const questionCount = Number(value.questionCount);
  const seconds = Number(value.seconds);
  if (![10, 15, 20].includes(questionCount)) throw new DuelError("Savollar soni 10, 15 yoki 20 bo'lishi kerak");
  if (![8, 12, 15].includes(seconds)) throw new DuelError("Savol vaqti 8, 12 yoki 15 soniya bo'lishi kerak");
  return {
    source: { mode, listIds, levels },
    direction: value.direction === 'uz-en' ? 'uz-en' : 'en-uz',
    questionCount,
    seconds,
    answerRule: value.answerRule === 'both' ? 'both' : 'first',
  };
}
