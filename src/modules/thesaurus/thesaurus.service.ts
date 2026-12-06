import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { ThesaurusRelationType } from '../../generated/prisma/enums';
import { paginate } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { PrismaService } from '../../prisma/prisma.service';
import { findMeaningContext } from '../words/word-context';
import {
  CreateMeaningRelationDto,
  CreateRelationRuleDto,
  RelationRuleQueryDto,
  UpdateRelationRuleDto,
} from './dto/thesaurus.dto';
import { inverseOf } from './relation-types';

const targetMeaningInclude = {
  targetMeaning: {
    select: {
      id: true,
      value: true,
      shortValue: true,
      word: { select: { id: true, value: true } },
    },
  },
} satisfies Prisma.MeaningRelationInclude;

@Injectable()
export class ThesaurusService {
  constructor(private readonly prisma: PrismaService) {}

  // ───────────── Relation rules ─────────────

  listRules(query: RelationRuleQueryDto) {
    const where: Prisma.RelationRuleWhereInput = {
      ...(query.languageId ? { languageId: query.languageId } : {}),
      ...(query.relationType ? { relationType: query.relationType } : {}),
    };
    return paginate(
      query,
      (page) =>
        this.prisma.relationRule.findMany({
          where,
          orderBy: [{ [query.sortBy]: query.order }, { id: 'asc' }],
          ...page,
        }),
      () => this.prisma.relationRule.count({ where }),
    );
  }

  async getRule(id: number) {
    const rule = await this.prisma.relationRule.findUnique({ where: { id } });
    if (!rule) throw new NotFoundException('Relation rule not found');
    return rule;
  }

  async createRule(dto: CreateRelationRuleDto) {
    await this.assertPartsOfSpeechInLanguage(dto.languageId, [
      dto.sourcePartOfSpeechId,
      dto.targetPartOfSpeechId,
    ]);
    return this.prisma.relationRule.create({ data: dto });
  }

  async updateRule(id: number, dto: UpdateRelationRuleDto) {
    const rule = await this.getRule(id);
    await this.assertPartsOfSpeechInLanguage(rule.languageId, [
      dto.sourcePartOfSpeechId ?? rule.sourcePartOfSpeechId,
      dto.targetPartOfSpeechId ?? rule.targetPartOfSpeechId,
    ]);
    return this.prisma.relationRule.update({ where: { id }, data: dto });
  }

  /** Existing relations are kept: rules gate the creation of new relations only. */
  async deleteRule(id: number): Promise<void> {
    await this.prisma.relationRule.delete({ where: { id } });
  }

  // ───────────── Meaning relations (rule 6) ─────────────

  async listRelations(user: AuthUser, meaningId: number) {
    await findMeaningContext(this.prisma, user, meaningId);
    return this.prisma.meaningRelation.findMany({
      where: { sourceMeaningId: meaningId },
      include: targetMeaningInclude,
      orderBy: [{ relationType: 'asc' }, { targetMeaningId: 'asc' }],
    });
  }

  /**
   * Rule 6: no self-relation; both meanings in the same language; a relation rule
   * must allow (language, source POS, target POS, type). The inverse direction is
   * stored too (same type for synonym/antonym, the counterpart for hypernym/hyponym
   * and meronym/holonym).
   */
  async createRelation(user: AuthUser, sourceMeaningId: number, dto: CreateMeaningRelationDto) {
    const { targetMeaningId, relationType } = dto;
    if (sourceMeaningId === targetMeaningId) {
      throw new BadRequestException('A meaning cannot be related to itself');
    }
    const [source, target] = await Promise.all([
      findMeaningContext(this.prisma, user, sourceMeaningId),
      findMeaningContext(this.prisma, user, targetMeaningId),
    ]);
    const languageId = source.word.dictionary.sourceLanguageId;
    if (target.word.dictionary.sourceLanguageId !== languageId) {
      throw new BadRequestException('Related meanings must belong to the same language');
    }
    const rule = await this.prisma.relationRule.findUnique({
      where: {
        languageId_sourcePartOfSpeechId_targetPartOfSpeechId_relationType: {
          languageId,
          sourcePartOfSpeechId: source.word.partOfSpeechId,
          targetPartOfSpeechId: target.word.partOfSpeechId,
          relationType,
        },
      },
    });
    if (!rule) {
      throw new BadRequestException({
        message: 'No relation rule allows this relation',
        details: {
          languageId,
          sourcePartOfSpeechId: source.word.partOfSpeechId,
          targetPartOfSpeechId: target.word.partOfSpeechId,
          relationType,
        },
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.meaningRelation.create({
        data: { sourceMeaningId, targetMeaningId, relationType },
        include: targetMeaningInclude,
      });
      await tx.meaningRelation.createMany({
        data: [
          {
            sourceMeaningId: targetMeaningId,
            targetMeaningId: sourceMeaningId,
            relationType: inverseOf(relationType),
          },
        ],
        skipDuplicates: true,
      });
      return created;
    });
  }

  /** Deletes the relation and its inverse in one transaction. */
  async deleteRelation(
    user: AuthUser,
    sourceMeaningId: number,
    targetMeaningId: number,
    relationType: ThesaurusRelationType,
  ): Promise<void> {
    await findMeaningContext(this.prisma, user, sourceMeaningId);
    await this.prisma.$transaction(async (tx) => {
      await tx.meaningRelation.delete({
        where: {
          sourceMeaningId_targetMeaningId_relationType: {
            sourceMeaningId,
            targetMeaningId,
            relationType,
          },
        },
      });
      await tx.meaningRelation.deleteMany({
        where: {
          sourceMeaningId: targetMeaningId,
          targetMeaningId: sourceMeaningId,
          relationType: inverseOf(relationType),
        },
      });
    });
  }

  private async assertPartsOfSpeechInLanguage(languageId: number, posIds: number[]): Promise<void> {
    const unique = [...new Set(posIds)];
    const found = await this.prisma.partOfSpeech.count({
      where: { id: { in: unique }, languageId },
    });
    if (found !== unique.length) {
      throw new BadRequestException(
        'Both parts of speech must exist and belong to the rule language',
      );
    }
  }
}
