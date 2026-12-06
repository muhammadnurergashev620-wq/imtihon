import type { Db } from '../../prisma/prisma.service';

/**
 * Business rule 8: counters are server-managed and changed only through these
 * helpers, always inside the same transaction as the change that caused them.
 *
 * - dictionaries.word_count        = number of words in the dictionary
 * - word_lists.word_count          = number of items in the list
 * - word_list_categories.list_count = number of DIRECT child lists
 * - word_list_categories.word_count = sum of word_count of DIRECT child lists
 */

export async function adjustDictionaryWordCount(
  db: Db,
  dictionaryId: number,
  delta: number,
): Promise<void> {
  if (delta === 0) return;
  await db.dictionary.update({
    where: { id: dictionaryId },
    data: { wordCount: { increment: delta } },
  });
}

/** Changes a list's word count and propagates the delta to its category. */
export async function adjustWordListWordCount(
  db: Db,
  wordListId: number,
  delta: number,
): Promise<void> {
  if (delta === 0) return;
  const list = await db.wordList.update({
    where: { id: wordListId },
    data: { wordCount: { increment: delta } },
    select: { categoryId: true },
  });
  await db.wordListCategory.update({
    where: { id: list.categoryId },
    data: { wordCount: { increment: delta } },
  });
}

/** Adds (sign=1) or removes (sign=-1) a whole list from a category's counters. */
export async function adjustCategoryForList(
  db: Db,
  categoryId: number,
  listWordCount: number,
  sign: 1 | -1,
): Promise<void> {
  await db.wordListCategory.update({
    where: { id: categoryId },
    data: {
      listCount: { increment: sign },
      wordCount: { increment: sign * listWordCount },
    },
  });
}

/**
 * Must run BEFORE deleting words: their list items will be removed by cascade,
 * so the owning lists and categories are decremented here.
 */
export async function releaseWordsFromLists(db: Db, wordIds: number[]): Promise<void> {
  if (wordIds.length === 0) return;
  const grouped = await db.wordListItem.groupBy({
    by: ['wordListId'],
    where: { wordId: { in: wordIds } },
    _count: { _all: true },
  });
  for (const group of grouped) {
    await adjustWordListWordCount(db, group.wordListId, -group._count._all);
  }
}

/** Recomputes every counter from scratch. Used by `pnpm counters:recalculate`. */
export async function recalculateAllCounters(db: Db): Promise<void> {
  await db.$executeRaw`
    UPDATE dictionaries d
    SET word_count = (SELECT count(*) FROM words w WHERE w.dictionary_id = d.id)`;
  await db.$executeRaw`
    UPDATE word_lists l
    SET word_count = (SELECT count(*) FROM word_list_items i WHERE i.word_list_id = l.id)`;
  await db.$executeRaw`
    UPDATE word_list_categories c
    SET list_count = (SELECT count(*) FROM word_lists l WHERE l.category_id = c.id),
        word_count = (SELECT coalesce(sum(l.word_count), 0) FROM word_lists l WHERE l.category_id = c.id)`;
}
