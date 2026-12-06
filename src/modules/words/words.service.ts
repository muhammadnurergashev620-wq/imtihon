import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { paginate } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { adjustDictionaryWordCount, releaseWordsFromLists } from '../../common/utils/counters';
import { normalize } from '../../common/utils/normalize';
import type { Db } from '../../prisma/prisma.service';
import { PrismaService } from '../../prisma/prisma.service';
import { visibleDictionaryWhere } from '../dictionaries/dictionary-access';
import { CreateWordDto, UpdateWordDto, WordQueryDto } from './dto/words.dto';
import { findWordContext } from './word-context';

/** Everything `/words/:id/full` returns, loaded with one query per relation level (no N+1). */
const fullWordInclude = {
  dictionary: true,
  partOfSpeech: true,
  pronunciations: {
    include: { category: true },
    orderBy: [{ category: { position: 'asc' } }, { id: 'asc' }],
  },
  meanings: {
    orderBy: { position: 'asc' },
    include: {
      translations: { orderBy: { position: 'asc' } },
      examples: { orderBy: { id: 'asc' } },
      collocations: { orderBy: { position: 'asc' } },
      properties: { include: { property: { include: { category: true } } } },
      domains: { include: { domain: true } },
      outgoingRelations: {
        orderBy: [{ relationType: 'asc' }, { targetMeaningId: 'asc' }],
        include: {
          targetMeaning: {
            select: {
              id: true,
              value: true,
              shortValue: true,
              word: { select: { id: true, value: true } },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.WordInclude;

@Injectable()
export class WordsService {
  constructor(private readonly prisma: PrismaService) {}

  list(user: AuthUser, query: WordQueryDto) {
    const where: Prisma.WordWhereInput = {
      dictionary: visibleDictionaryWhere(user),
      ...(query.dictionaryId ? { dictionaryId: query.dictionaryId } : {}),
      ...(query.partOfSpeechId ? { partOfSpeechId: query.partOfSpeechId } : {}),
      ...(query.startsWith ? { normalizedValue: { startsWith: normalize(query.startsWith) } } : {}),
    };
    return paginate(
      query,
      (page) =>
        this.prisma.word.findMany({
          where,
          orderBy: [{ [query.sortBy]: query.order }, { id: 'asc' }],
          ...page,
        }),
      () => this.prisma.word.count({ where }),
    );
  }

  async get(user: AuthUser, id: number) {
    await findWordContext(this.prisma, user, id);
    return this.prisma.word.findUniqueOrThrow({ where: { id }, include: { partOfSpeech: true } });
  }

  async full(user: AuthUser, id: number) {
    await findWordContext(this.prisma, user, id);
    const word = await this.prisma.word.findUniqueOrThrow({
      where: { id },
      include: fullWordInclude,
    });
    return {
      ...word,
      meanings: word.meanings.map(({ properties, domains, outgoingRelations, ...meaning }) => ({
        ...meaning,
        properties: properties.map((link) => link.property),
        domains: domains.map((link) => link.domain),
        relations: outgoingRelations.map((relation) => ({
          relationType: relation.relationType,
          targetMeaning: relation.targetMeaning,
        })),
      })),
    };
  }

  /** Rules 1, 3, 8: normalized value, POS language check, dictionary counter in the same transaction. */
  async create(dto: CreateWordDto) {
    return this.prisma.$transaction(async (tx) => {
      const dictionary = await tx.dictionary.findUnique({ where: { id: dto.dictionaryId } });
      if (!dictionary) throw new BadRequestException('Dictionary does not exist');
      await assertPartOfSpeechLanguage(tx, dto.partOfSpeechId, dictionary.sourceLanguageId);
      const word = await tx.word.create({
        data: {
          dictionaryId: dto.dictionaryId,
          partOfSpeechId: dto.partOfSpeechId,
          value: dto.value,
          normalizedValue: normalize(dto.value),
        },
      });
      await adjustDictionaryWordCount(tx, dto.dictionaryId, 1);
      return word;
    });
  }

  async update(id: number, dto: UpdateWordDto) {
    return this.prisma.$transaction(async (tx) => {
      const word = await tx.word.findUnique({ where: { id }, include: { dictionary: true } });
      if (!word) throw new NotFoundException('Word not found');

      if (dto.partOfSpeechId !== undefined && dto.partOfSpeechId !== word.partOfSpeechId) {
        await assertPartOfSpeechLanguage(tx, dto.partOfSpeechId, word.dictionary.sourceLanguageId);
        // Properties (rule 5) and relations (rule 6) were validated against the old POS.
        const [properties, relations] = await Promise.all([
          tx.meaningProperty.count({ where: { meaning: { wordId: id } } }),
          tx.meaningRelation.count({
            where: { OR: [{ sourceMeaning: { wordId: id } }, { targetMeaning: { wordId: id } }] },
          }),
        ]);
        if (properties + relations > 0) {
          throw new ConflictException(
            'Cannot change the part of speech while meanings have properties or thesaurus relations',
          );
        }
      }
      return tx.word.update({
        where: { id },
        data: {
          ...(dto.partOfSpeechId !== undefined ? { partOfSpeechId: dto.partOfSpeechId } : {}),
          ...(dto.value !== undefined
            ? { value: dto.value, normalizedValue: normalize(dto.value) }
            : {}),
        },
      });
    });
  }

  /** Rule 8: list counters are released before the cascade removes list items. */
  async delete(id: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const word = await tx.word.findUnique({ where: { id }, select: { dictionaryId: true } });
      if (!word) throw new NotFoundException('Word not found');
      await releaseWordsFromLists(tx, [id]);
      await tx.word.delete({ where: { id } });
      await adjustDictionaryWordCount(tx, word.dictionaryId, -1);
    });
  }
}

/** Rule 3: a word's part of speech must belong to the dictionary's source language. */
export async function assertPartOfSpeechLanguage(
  db: Db,
  partOfSpeechId: number,
  languageId: number,
): Promise<void> {
  const pos = await db.partOfSpeech.findUnique({
    where: { id: partOfSpeechId },
    select: { languageId: true },
  });
  if (!pos) throw new BadRequestException('Part of speech does not exist');
  if (pos.languageId !== languageId) {
    throw new BadRequestException(
      "Part of speech does not belong to the dictionary's source language",
    );
  }
}
