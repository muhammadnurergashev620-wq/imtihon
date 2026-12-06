import { NotFoundException } from '@nestjs/common';
import { AuthUser } from '../../common/types/auth-user';
import type { Db } from '../../prisma/prisma.service';
import { visibleDictionaryWhere } from '../dictionaries/dictionary-access';

/** Selected facts about a word needed to validate rules 3–6. */
const wordContextSelect = {
  id: true,
  dictionaryId: true,
  partOfSpeechId: true,
  dictionary: { select: { id: true, sourceLanguageId: true, isActive: true } },
} as const;

export interface WordContext {
  id: number;
  dictionaryId: number;
  partOfSpeechId: number;
  dictionary: { id: number; sourceLanguageId: number; isActive: boolean };
}

export interface MeaningContext {
  id: number;
  wordId: number;
  word: WordContext;
}

/** Loads a word whose dictionary is visible to the user; otherwise 404. */
export async function findWordContext(
  db: Db,
  user: AuthUser,
  wordId: number,
): Promise<WordContext> {
  const word = await db.word.findFirst({
    where: { id: wordId, dictionary: visibleDictionaryWhere(user) },
    select: wordContextSelect,
  });
  if (!word) throw new NotFoundException('Word not found');
  return word;
}

/** Loads a meaning (with its word and dictionary) visible to the user; otherwise 404. */
export async function findMeaningContext(
  db: Db,
  user: AuthUser,
  meaningId: number,
): Promise<MeaningContext> {
  const meaning = await db.meaning.findFirst({
    where: { id: meaningId, word: { dictionary: visibleDictionaryWhere(user) } },
    select: { id: true, wordId: true, word: { select: wordContextSelect } },
  });
  if (!meaning) throw new NotFoundException('Meaning not found');
  return meaning;
}
