/**
 * Ready-made (system) word lists for the English - Uzbek dictionary.
 * Data: prisma/data/system-lists/*.json (one file per category).
 *
 *   pnpm seed:system-lists --dry-run   # only reads the database and prints what would be created
 *   pnpm seed:system-lists             # creates missing categories, lists, words and list items
 *
 * Idempotent: categories and lists are matched by slug, words by (dictionary, part of speech,
 * normalized value). Nothing is deleted and existing words, categories and lists are not changed.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { CefrLevel, PrismaClient } from '../generated/prisma/client';
import { env } from '../src/config';

type SeedWord = {
  value: string;
  pos: string;
  uz: string | string[];
  meaning: string;
  example?: string;
  review?: boolean;
};
type SeedList = { slug: string; title: string; description?: string; words: SeedWord[] };
type SeedCategory = {
  slug: string;
  title: string;
  icon?: string;
  cefrLevel?: CefrLevel;
  position?: number;
  description?: string;
  lists: SeedList[];
};

const DATA_DIR = join(__dirname, 'data', 'system-lists');
const DRY_RUN = process.argv.includes('--dry-run');
const EXAMPLE_USAGE = 'Neutral';

const PARTS_OF_SPEECH: Record<string, { title: string; shortTitle: string }> = {
  noun: { title: 'Noun', shortTitle: 'n.' },
  verb: { title: 'Verb', shortTitle: 'v.' },
  adjective: { title: 'Adjective', shortTitle: 'adj.' },
  adverb: { title: 'Adverb', shortTitle: 'adv.' },
  pronoun: { title: 'Pronoun', shortTitle: 'pron.' },
  numeral: { title: 'Numeral', shortTitle: 'num.' },
  preposition: { title: 'Preposition', shortTitle: 'prep.' },
  conjunction: { title: 'Conjunction', shortTitle: 'conj.' },
  interjection: { title: 'Interjection', shortTitle: 'interj.' },
  determiner: { title: 'Determiner', shortTitle: 'det.' },
  phrase: { title: 'Phrase', shortTitle: 'phr.' },
};

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DB_URI }) });

const stats = {
  categories: 0,
  lists: 0,
  partsOfSpeech: 0,
  words: 0,
  linkedExisting: 0,
  items: 0,
};
const plannedWords = new Set<string>();
let listColumnsReady = true;
const linkedWords = new Set<string>();

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function loadCategories(): SeedCategory[] {
  return readdirSync(DATA_DIR)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8')) as SeedCategory);
}

async function findDictionary() {
  const english = await prisma.language.findUnique({ where: { shortCode: 'en' } });
  const uzbek = await prisma.language.findUnique({ where: { shortCode: 'uz' } });
  const dictionary =
    english && uzbek
      ? await prisma.dictionary.findFirst({
          where: { sourceLanguageId: english.id, targetLanguageId: uzbek.id },
          orderBy: { id: 'asc' },
        })
      : null;
  if (!english || !dictionary) {
    throw new Error('English - Uzbek dictionary not found. Create it first (pnpm prisma db seed).');
  }
  return { dictionary, englishId: english.id };
}

async function partOfSpeechIds(languageId: number) {
  const ids = new Map<string, number>();
  for (const [key, item] of Object.entries(PARTS_OF_SPEECH)) {
    const found = await prisma.partOfSpeech.findFirst({ where: { languageId, title: item.title } });
    if (found) {
      ids.set(key, found.id);
    } else if (DRY_RUN) {
      stats.partsOfSpeech++;
      ids.set(key, -1);
    } else {
      const created = await prisma.partOfSpeech.create({ data: { languageId, ...item } });
      stats.partsOfSpeech++;
      ids.set(key, created.id);
    }
  }
  return ids;
}

/** Before the system_word_lists migration the slug columns do not exist yet (dry run only). */
async function checkListColumns() {
  const rows = await prisma.$queryRaw<{ count: bigint }[]>`
    SELECT COUNT(*) AS count FROM information_schema.columns
    WHERE table_name = 'word_list_categories' AND column_name = 'slug'`;
  listColumnsReady = Number(rows[0].count) > 0;
  if (!listColumnsReady && !DRY_RUN) {
    throw new Error('Run the migrations first: pnpm prisma migrate deploy');
  }
}

async function seedCategory(dictionaryId: number, data: SeedCategory) {
  const found = listColumnsReady
    ? await prisma.wordListCategory.findUnique({ where: { slug: data.slug } })
    : null;
  if (found || DRY_RUN) {
    if (!found) stats.categories++;
    return found;
  }
  stats.categories++;
  return prisma.wordListCategory.create({
    data: {
      dictionaryId,
      isSystem: true,
      userId: null,
      slug: data.slug,
      title: data.title,
      icon: data.icon,
      cefrLevel: data.cefrLevel ?? CefrLevel.a1,
      description: data.description,
      position: data.position ?? 1,
    },
  });
}

async function seedList(categoryId: number | undefined, data: SeedList, position: number) {
  const found = listColumnsReady ? await prisma.wordList.findUnique({ where: { slug: data.slug } }) : null;
  if (found || DRY_RUN || !categoryId) {
    if (!found) stats.lists++;
    return found;
  }
  stats.lists++;
  const [list] = await prisma.$transaction([
    prisma.wordList.create({
      data: { categoryId, slug: data.slug, title: data.title, description: data.description, position },
    }),
    prisma.wordListCategory.update({
      where: { id: categoryId },
      data: { listCount: { increment: 1 } },
    }),
  ]);
  return list;
}

async function createWord(dictionaryId: number, partOfSpeechId: number, data: SeedWord, cefrLevel: CefrLevel) {
  const translations = (Array.isArray(data.uz) ? data.uz : [data.uz]).map((value, index) => ({
    dictionaryId,
    value,
    normalizedValue: normalize(value),
    position: index + 1,
  }));
  return prisma.$transaction(async (tx) => {
    const word = await tx.word.create({
      data: { dictionaryId, partOfSpeechId, value: data.value.trim(), normalizedValue: normalize(data.value) },
    });
    await tx.meaning.create({
      data: {
        wordId: word.id,
        value: data.meaning,
        normalizedValue: normalize(data.meaning),
        cefrLevel,
        translations: { create: translations.map((item) => ({ ...item, wordId: word.id })) },
        examples: data.example ? { create: { value: data.example, usage: EXAMPLE_USAGE } } : undefined,
      },
    });
    await tx.dictionary.update({ where: { id: dictionaryId }, data: { wordCount: { increment: 1 } } });
    return word;
  });
}

async function findOrCreateWord(dictionaryId: number, partOfSpeechId: number, data: SeedWord, cefrLevel: CefrLevel) {
  const key = `${partOfSpeechId}:${normalize(data.value)}`;
  const found =
    partOfSpeechId > 0
      ? await prisma.word.findUnique({
          where: {
            dictionaryId_partOfSpeechId_normalizedValue: {
              dictionaryId,
              partOfSpeechId,
              normalizedValue: normalize(data.value),
            },
          },
        })
      : null;
  if (found) {
    if (!plannedWords.has(key) && !linkedWords.has(key)) {
      linkedWords.add(key);
      stats.linkedExisting++;
    }
    return found;
  }
  if (!plannedWords.has(key)) {
    plannedWords.add(key);
    stats.words++;
  }
  return DRY_RUN ? null : createWord(dictionaryId, partOfSpeechId, data, cefrLevel);
}

async function linkWord(listId: number, categoryId: number, wordId: number, position: number) {
  const where = { wordListId_wordId: { wordListId: listId, wordId } };
  if (await prisma.wordListItem.findUnique({ where })) {
    return;
  }
  stats.items++;
  await prisma.$transaction([
    prisma.wordListItem.create({ data: { wordListId: listId, wordId, position } }),
    prisma.wordList.update({ where: { id: listId }, data: { wordCount: { increment: 1 } } }),
    prisma.wordListCategory.update({ where: { id: categoryId }, data: { wordCount: { increment: 1 } } }),
  ]);
}

async function seedWords(context: { dictionaryId: number; posIds: Map<string, number> }, list: SeedList, ids: { listId?: number; categoryId?: number }, cefrLevel: CefrLevel) {
  for (const [index, data] of list.words.entries()) {
    const partOfSpeechId = context.posIds.get(data.pos);
    if (partOfSpeechId === undefined) {
      throw new Error(`Unknown part of speech "${data.pos}" for "${data.value}" in list "${list.slug}"`);
    }
    const word = await findOrCreateWord(context.dictionaryId, partOfSpeechId, data, cefrLevel);
    if (word && ids.listId && ids.categoryId) {
      await linkWord(ids.listId, ids.categoryId, word.id, index + 1);
    } else if (!ids.listId || !word) {
      stats.items++;
    }
  }
}

async function main() {
  await checkListColumns();
  const { dictionary, englishId } = await findDictionary();
  const posIds = await partOfSpeechIds(englishId);
  const context = { dictionaryId: dictionary.id, posIds };
  const categories = loadCategories();
  for (const categoryData of categories) {
    const category = await seedCategory(dictionary.id, categoryData);
    const cefrLevel = categoryData.cefrLevel ?? CefrLevel.a1;
    for (const [index, listData] of categoryData.lists.entries()) {
      const list = await seedList(category?.id, listData, index + 1);
      await seedWords(context, listData, { listId: list?.id, categoryId: category?.id }, cefrLevel);
    }
  }
  console.log(DRY_RUN ? 'DRY RUN (nothing was written). Would create:' : 'Created:');
  console.log(`  dictionary:          ${dictionary.title} (id ${dictionary.id})`);
  console.log(`  parts of speech:     ${stats.partsOfSpeech}`);
  console.log(`  categories:          ${stats.categories}`);
  console.log(`  lists:               ${stats.lists}`);
  console.log(`  new words:           ${stats.words} (each with 1 meaning, translations and an example)`);
  console.log(`  existing words used: ${stats.linkedExisting}`);
  console.log(`  list items (links):  ${stats.items}`);
  printReview(categories);
}

/** Words marked "review": true in the JSON: a person should check their translations. */
function printReview(categories: SeedCategory[]) {
  const words = categories.flatMap((category) =>
    category.lists.flatMap((list) =>
      list.words.filter((word) => word.review).map((word) => `${word.value} (${list.slug}): ${[word.uz].flat().join(', ')}`),
    ),
  );
  console.log(`\nTranslations to review (${words.length}):`);
  words.forEach((line) => console.log(`  - ${line}`));
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
