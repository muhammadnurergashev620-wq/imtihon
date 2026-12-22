import { GameWord } from '../games/game-words.service';

export type Direction = 'en-uz' | 'uz-en';

export interface LiveQuestion {
  wordId: number;
  value: string;
  prompt: string;
  partOfSpeech: string;
  options: string[];
  correctIndex: number;
}

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** What is asked and what the right option is for one word. */
function promptOf(word: GameWord, direction: Direction) {
  return direction === 'en-uz' ? word.value : word.translations[0];
}

function answerOf(word: GameWord, direction: Direction) {
  return direction === 'en-uz' ? word.translations[0] : word.value;
}

/** Every text that is also a right answer for this word (other translations): never a wrong option. */
function rightTexts(word: GameWord, direction: Direction) {
  const texts = direction === 'en-uz' ? word.translations : [word.value];
  return new Set(texts.map((text) => text.toLowerCase()));
}

/**
 * 3 wrong options: first other words of the source with the same part of speech,
 * then other words of the source, then extra words of the dictionary.
 */
function wrongOptions(word: GameWord, pool: GameWord[], extras: GameWord[], direction: Direction) {
  const taken = rightTexts(word, direction);
  const result: string[] = [];
  const others = shuffle(pool.filter((item) => item.id !== word.id));
  const ordered = [
    ...others.filter((item) => item.partOfSpeech.id === word.partOfSpeech.id),
    ...others,
    ...shuffle(extras.filter((item) => item.partOfSpeech.id === word.partOfSpeech.id)),
    ...shuffle(extras),
  ];
  for (const item of ordered) {
    const text = answerOf(item, direction);
    if (result.length === 3) break;
    if (!text || taken.has(text.toLowerCase())) continue;
    taken.add(text.toLowerCase());
    result.push(text);
  }
  return result;
}

export function buildQuestions(words: GameWord[], extras: GameWord[], direction: Direction): LiveQuestion[] {
  return words.map((word) => {
    const right = answerOf(word, direction);
    const options = shuffle([right, ...wrongOptions(word, words, extras, direction)]);
    return {
      wordId: word.id,
      value: word.value,
      prompt: promptOf(word, direction),
      partOfSpeech: word.partOfSpeech.shortTitle ?? word.partOfSpeech.title,
      options,
      correctIndex: options.indexOf(right),
    };
  });
}

/** 500 base + up to 500 for speed; 3 right in a row +100, 5 in a row +200; at most 1000. */
export function livePoints(remainingMs: number, totalMs: number, streak: number) {
  const speed = Math.round(500 * Math.max(0, Math.min(1, remainingMs / totalMs)));
  const bonus = streak >= 5 ? 200 : streak >= 3 ? 100 : 0;
  return Math.min(1000, 500 + speed + bonus);
}
