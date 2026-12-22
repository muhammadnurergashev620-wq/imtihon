import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../config/database/prisma.service';

/** One word as the games use it. translations[0] is the main one (first meaning, position 1). */
export interface GameWord {
  id: number;
  value: string;
  dictionaryId: number;
  partOfSpeech: { id: number; title: string; shortTitle: string | null };
  cefrLevel: string | null;
  definition: string | null;
  translations: string[];
  examples: string[];
  status: string;
  correctStreak: number;
}

export interface WordSource {
  listIds?: number[];
  levels?: string[];
  dictionaryId: number;
  needDefinition?: boolean;
}

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Picks the words of a game: from word lists the user can open, or at random by CEFR level. */
@Injectable()
export class GameWordsService {
  constructor(private readonly db: PrismaService) {}

  /** The English - Uzbek dictionary (games work with it unless dictionaryId is given). */
  async defaultDictionaryId() {
    const dictionary =
      (await this.db.dictionary.findFirst({
        where: { sourceLanguage: { shortCode: 'en' }, targetLanguage: { shortCode: 'uz' } },
        orderBy: { id: 'asc' },
      })) ?? (await this.db.dictionary.findFirst({ orderBy: { id: 'asc' } }));
    if (!dictionary) {
      throw new BadRequestException('No dictionary found');
    }
    return dictionary.id;
  }

  parseSource(query: { listIds?: string; levels?: string; needDefinition?: boolean }, dictionaryId: number): WordSource {
    const listIds = query.listIds ? query.listIds.split(',').map(Number) : undefined;
    const levels = query.levels ? query.levels.split(',') : undefined;
    if (!listIds && !levels) {
      throw new BadRequestException('Give listIds or levels');
    }
    return { listIds, levels, dictionaryId, needDefinition: query.needDefinition };
  }

  /** Ids of all words in the source (lists mode) or a random sample of `count` (levels mode). */
  async pickIds(userId: number, source: WordSource, count: number) {
    if (source.listIds) {
      return shuffle(await this.listWordIds(userId, source.listIds)).slice(0, count);
    }
    const rows = await this.db.$queryRaw<{ word_id: number }[]>`
      SELECT word_id FROM (${this.levelWordsSql(source)}) AS words ORDER BY random() LIMIT ${count}`;
    return rows.map((row) => row.word_id);
  }

  async poolSize(userId: number, source: WordSource) {
    if (source.listIds) {
      return (await this.listWordIds(userId, source.listIds)).length;
    }
    const rows = await this.db.$queryRaw<{ count: bigint }[]>`
      SELECT count(*) AS count FROM (${this.levelWordsSql(source)}) AS words`;
    return Number(rows[0]?.count ?? 0);
  }

  /** Words of the user's own lists, published system lists and "Xatolarim" that have a translation. */
  async listWordIds(userId: number, listIds: number[], onlyOwn = false) {
    const access: Prisma.WordListWhereInput[] = [{ category: { userId, isSystem: false } }];
    if (!onlyOwn) {
      access.push({ isPublished: true, category: { isSystem: true } });
    }
    const items = await this.db.wordListItem.findMany({
      where: {
        wordListId: { in: listIds },
        wordList: { OR: access },
        word: { translations: { some: {} } },
      },
      select: { wordId: true },
    });
    return [...new Set(items.map((item) => item.wordId))];
  }

  /** Distinct word ids whose FIRST meaning has one of the levels (uses meanings(cefr_level, word_id)). */
  private levelWordsSql(source: WordSource) {
    const definition = source.needDefinition ? Prisma.sql`AND length(trim(m.value)) > 1` : Prisma.empty;
    return Prisma.sql`
      SELECT DISTINCT m.word_id FROM meanings m
      JOIN words w ON w.id = m.word_id
      WHERE w.dictionary_id = ${source.dictionaryId}
        AND m.cefr_level = ANY(${source.levels ?? []}::text[]::cefr_level[])
        AND m.position = (SELECT min(m2.position) FROM meanings m2 WHERE m2.word_id = m.word_id)
        AND EXISTS (SELECT 1 FROM translations t WHERE t.word_id = m.word_id)
        ${definition}`;
  }

  /** Random words of the dictionary (not in `exclude`): wrong options when the source is small. */
  async extraIds(dictionaryId: number, exclude: number[], count: number) {
    const rows = await this.db.$queryRaw<{ id: number }[]>`
      SELECT w.id FROM words w
      WHERE w.dictionary_id = ${dictionaryId}
        AND NOT (w.id = ANY(${exclude}::int[]))
        AND EXISTS (SELECT 1 FROM translations t WHERE t.word_id = w.id)
      ORDER BY random() LIMIT ${count}`;
    return rows.map((row) => row.id);
  }

  /** Full game data of the words, in the order of `ids`. */
  async load(userId: number, ids: number[]): Promise<GameWord[]> {
    const words = await this.db.word.findMany({
      where: { id: { in: ids } },
      include: {
        partOfSpeech: true,
        meanings: {
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
          include: { translations: { orderBy: { position: 'asc' } }, examples: true },
        },
        progress: { where: { userId } },
      },
    });
    const byId = new Map(words.map((word) => [word.id, word]));
    return ids.flatMap((id) => {
      const word = byId.get(id);
      if (!word) return [];
      const first = word.meanings[0];
      return [{
        id: word.id,
        value: word.value,
        dictionaryId: word.dictionaryId,
        partOfSpeech: { id: word.partOfSpeech.id, title: word.partOfSpeech.title, shortTitle: word.partOfSpeech.shortTitle },
        cefrLevel: first?.cefrLevel ?? null,
        definition: first?.value ?? null,
        translations: [...new Set(word.meanings.flatMap((meaning) => meaning.translations.map((t) => t.value)))],
        examples: word.meanings.flatMap((meaning) => meaning.examples.map((example) => example.value)),
        status: word.progress[0]?.status ?? 'new',
        correctStreak: word.progress[0]?.correctStreak ?? 0,
      }];
    });
  }
}
