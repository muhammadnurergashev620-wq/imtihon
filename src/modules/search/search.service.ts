import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { AuthUser } from '../../common/types/auth-user';
import { escapeLike, normalize } from '../../common/utils/normalize';
import { PrismaService } from '../../prisma/prisma.service';
import { canSeeInactive } from '../dictionaries/dictionary-access';
import {
  MatchType,
  SearchQueryDto,
  SearchResultDto,
  TranslationHitDto,
  WordHitDto,
} from './dto/search.dto';

const MATCH: MatchType[] = ['exact', 'prefix', 'fuzzy'];

interface RankedRow {
  rank: number;
  score: number;
}

/**
 * Searches words and translations by normalized value.
 * Ranking: exact match, then prefix match, then trigram similarity (pg_trgm `%`),
 * all served by the btree and GIN trigram indexes on `normalized_value`.
 */
@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(user: AuthUser, query: SearchQueryDto): Promise<SearchResultDto> {
    const q = normalize(query.q);
    const prefix = `${escapeLike(q)}%`;
    const dictionaryFilter = query.dictionaryId
      ? Prisma.sql`AND d.id = ${query.dictionaryId}`
      : Prisma.empty;
    const activeFilter = canSeeInactive(user) ? Prisma.empty : Prisma.sql`AND d.is_active`;

    const [words, translations] = await Promise.all([
      this.prisma.$queryRaw<Array<Omit<WordHitDto, 'match'> & RankedRow>>`
        SELECT w.id,
               w.dictionary_id     AS "dictionaryId",
               w.part_of_speech_id AS "partOfSpeechId",
               w.value,
               w.normalized_value  AS "normalizedValue",
               CASE WHEN w.normalized_value = ${q} THEN 0
                    WHEN w.normalized_value LIKE ${prefix} ESCAPE '\\' THEN 1
                    ELSE 2 END::int AS rank,
               similarity(w.normalized_value, ${q})::float8 AS score
        FROM words w
        JOIN dictionaries d ON d.id = w.dictionary_id
        WHERE (w.normalized_value = ${q}
               OR w.normalized_value LIKE ${prefix} ESCAPE '\\'
               OR w.normalized_value % ${q})
          ${dictionaryFilter} ${activeFilter}
        ORDER BY rank, score DESC, length(w.normalized_value), w.id
        LIMIT ${query.limit}`,
      this.prisma.$queryRaw<Array<Omit<TranslationHitDto, 'match'> & RankedRow>>`
        SELECT t.id,
               t.dictionary_id AS "dictionaryId",
               t.word_id       AS "wordId",
               t.meaning_id    AS "meaningId",
               t.value,
               w.value         AS "wordValue",
               CASE WHEN t.normalized_value = ${q} THEN 0
                    WHEN t.normalized_value LIKE ${prefix} ESCAPE '\\' THEN 1
                    ELSE 2 END::int AS rank,
               similarity(t.normalized_value, ${q})::float8 AS score
        FROM translations t
        JOIN words w ON w.id = t.word_id
        JOIN dictionaries d ON d.id = t.dictionary_id
        WHERE (t.normalized_value = ${q}
               OR t.normalized_value LIKE ${prefix} ESCAPE '\\'
               OR t.normalized_value % ${q})
          ${dictionaryFilter} ${activeFilter}
        ORDER BY rank, score DESC, length(t.normalized_value), t.id
        LIMIT ${query.limit}`,
    ]);

    const withMatch = <T extends RankedRow>({ rank, ...row }: T) => ({
      ...row,
      match: MATCH[rank],
    });
    return {
      query: q,
      words: words.map(withMatch),
      translations: translations.map(withMatch),
    };
  }
}
