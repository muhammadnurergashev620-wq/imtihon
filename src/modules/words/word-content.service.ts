import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthUser } from '../../common/types/auth-user';
import { normalize, normalizeNullable } from '../../common/utils/normalize';
import { applyOrder, nextPosition } from '../../common/utils/position';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateCollocationDto,
  CreateExampleDto,
  CreateMeaningDto,
  CreateTranslationDto,
  UpdateCollocationDto,
  UpdateExampleDto,
  UpdateMeaningDto,
  UpdateTranslationDto,
} from './dto/words.dto';
import { findMeaningContext, findWordContext } from './word-context';

/**
 * Meanings and everything hanging off a meaning: translations, examples,
 * collocations and meaning properties.
 */
@Injectable()
export class WordContentService {
  constructor(private readonly prisma: PrismaService) {}

  // ───────────── Meanings ─────────────

  async listMeanings(user: AuthUser, wordId: number) {
    await findWordContext(this.prisma, user, wordId);
    return this.prisma.meaning.findMany({ where: { wordId }, orderBy: { position: 'asc' } });
  }

  async getMeaning(user: AuthUser, id: number) {
    await findMeaningContext(this.prisma, user, id);
    return this.prisma.meaning.findUniqueOrThrow({ where: { id } });
  }

  async createMeaning(user: AuthUser, wordId: number, dto: CreateMeaningDto) {
    await findWordContext(this.prisma, user, wordId);
    return this.prisma.$transaction(async (tx) => {
      const position = await nextPosition(() =>
        tx.meaning.aggregate({ where: { wordId }, _max: { position: true } }),
      );
      return tx.meaning.create({
        data: { ...dto, wordId, normalizedValue: normalize(dto.value), position },
      });
    });
  }

  async updateMeaning(user: AuthUser, id: number, dto: UpdateMeaningDto) {
    await findMeaningContext(this.prisma, user, id);
    return this.prisma.meaning.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.value !== undefined ? { normalizedValue: normalizeNullable(dto.value) } : {}),
      },
    });
  }

  async deleteMeaning(user: AuthUser, id: number): Promise<void> {
    await findMeaningContext(this.prisma, user, id);
    await this.prisma.meaning.delete({ where: { id } });
  }

  async reorderMeanings(user: AuthUser, wordId: number, ids: number[]) {
    await findWordContext(this.prisma, user, wordId);
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.meaning.findMany({
        where: { wordId },
        select: { id: true, position: true },
      });
      await applyOrder(current, ids, (id, position) =>
        tx.meaning.update({ where: { id }, data: { position } }),
      );
      return tx.meaning.findMany({ where: { wordId }, orderBy: { position: 'asc' } });
    });
  }

  // ───────────── Translations (rule 4) ─────────────

  async listTranslations(user: AuthUser, meaningId: number) {
    await findMeaningContext(this.prisma, user, meaningId);
    return this.prisma.translation.findMany({ where: { meaningId }, orderBy: { position: 'asc' } });
  }

  async getTranslation(user: AuthUser, id: number) {
    const translation = await this.prisma.translation.findUnique({ where: { id } });
    if (!translation) throw new NotFoundException('Translation not found');
    await findMeaningContext(this.prisma, user, translation.meaningId);
    return translation;
  }

  /** Rule 4: word and dictionary are derived from the meaning, never taken from the client. */
  async createTranslation(user: AuthUser, meaningId: number, dto: CreateTranslationDto) {
    const meaning = await findMeaningContext(this.prisma, user, meaningId);
    return this.prisma.$transaction(async (tx) => {
      const position = await nextPosition(() =>
        tx.translation.aggregate({ where: { meaningId }, _max: { position: true } }),
      );
      return tx.translation.create({
        data: {
          meaningId,
          wordId: meaning.wordId,
          dictionaryId: meaning.word.dictionaryId,
          value: dto.value,
          normalizedValue: normalize(dto.value),
          notes: dto.notes ?? null,
          position,
        },
      });
    });
  }

  async updateTranslation(user: AuthUser, id: number, dto: UpdateTranslationDto) {
    await this.getTranslation(user, id);
    return this.prisma.translation.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.value !== undefined ? { normalizedValue: normalize(dto.value) } : {}),
      },
    });
  }

  async deleteTranslation(user: AuthUser, id: number): Promise<void> {
    await this.getTranslation(user, id);
    await this.prisma.translation.delete({ where: { id } });
  }

  async reorderTranslations(user: AuthUser, meaningId: number, ids: number[]) {
    await findMeaningContext(this.prisma, user, meaningId);
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.translation.findMany({
        where: { meaningId },
        select: { id: true, position: true },
      });
      await applyOrder(current, ids, (id, position) =>
        tx.translation.update({ where: { id }, data: { position } }),
      );
      return tx.translation.findMany({ where: { meaningId }, orderBy: { position: 'asc' } });
    });
  }

  // ───────────── Examples ─────────────

  async listExamples(user: AuthUser, meaningId: number) {
    await findMeaningContext(this.prisma, user, meaningId);
    return this.prisma.example.findMany({ where: { meaningId }, orderBy: { id: 'asc' } });
  }

  async getExample(user: AuthUser, id: number) {
    const example = await this.prisma.example.findUnique({ where: { id } });
    if (!example) throw new NotFoundException('Example not found');
    await findMeaningContext(this.prisma, user, example.meaningId);
    return example;
  }

  async createExample(user: AuthUser, meaningId: number, dto: CreateExampleDto) {
    await findMeaningContext(this.prisma, user, meaningId);
    return this.prisma.example.create({ data: { ...dto, meaningId } });
  }

  async updateExample(user: AuthUser, id: number, dto: UpdateExampleDto) {
    await this.getExample(user, id);
    return this.prisma.example.update({ where: { id }, data: dto });
  }

  async deleteExample(user: AuthUser, id: number): Promise<void> {
    await this.getExample(user, id);
    await this.prisma.example.delete({ where: { id } });
  }

  // ───────────── Collocations ─────────────

  async listCollocations(user: AuthUser, meaningId: number) {
    await findMeaningContext(this.prisma, user, meaningId);
    return this.prisma.collocation.findMany({ where: { meaningId }, orderBy: { position: 'asc' } });
  }

  async getCollocation(user: AuthUser, id: number) {
    const collocation = await this.prisma.collocation.findUnique({ where: { id } });
    if (!collocation) throw new NotFoundException('Collocation not found');
    await findMeaningContext(this.prisma, user, collocation.meaningId);
    return collocation;
  }

  async createCollocation(user: AuthUser, meaningId: number, dto: CreateCollocationDto) {
    await findMeaningContext(this.prisma, user, meaningId);
    return this.prisma.$transaction(async (tx) => {
      const position = await nextPosition(() =>
        tx.collocation.aggregate({ where: { meaningId }, _max: { position: true } }),
      );
      return tx.collocation.create({
        data: {
          meaningId,
          value: dto.value,
          normalizedValue: normalize(dto.value),
          notes: dto.notes ?? null,
          position,
        },
      });
    });
  }

  async updateCollocation(user: AuthUser, id: number, dto: UpdateCollocationDto) {
    await this.getCollocation(user, id);
    return this.prisma.collocation.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.value !== undefined ? { normalizedValue: normalize(dto.value) } : {}),
      },
    });
  }

  async deleteCollocation(user: AuthUser, id: number): Promise<void> {
    await this.getCollocation(user, id);
    await this.prisma.collocation.delete({ where: { id } });
  }

  async reorderCollocations(user: AuthUser, meaningId: number, ids: number[]) {
    await findMeaningContext(this.prisma, user, meaningId);
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.collocation.findMany({
        where: { meaningId },
        select: { id: true, position: true },
      });
      await applyOrder(current, ids, (id, position) =>
        tx.collocation.update({ where: { id }, data: { position } }),
      );
      return tx.collocation.findMany({ where: { meaningId }, orderBy: { position: 'asc' } });
    });
  }

  // ───────────── Meaning properties (rules 3, 5) ─────────────

  async listMeaningProperties(user: AuthUser, meaningId: number) {
    await findMeaningContext(this.prisma, user, meaningId);
    const rows = await this.prisma.meaningProperty.findMany({
      where: { meaningId },
      include: { property: { include: { category: true } } },
      orderBy: { propertyId: 'asc' },
    });
    return rows.map((row) => row.property);
  }

  /**
   * Rule 5: the property's category must be linked to the word's part of speech
   * (which also guarantees the same language, rule 3); a mutually exclusive
   * category allows only one property per meaning.
   */
  async assignMeaningProperty(
    user: AuthUser,
    meaningId: number,
    propertyId: number,
  ): Promise<void> {
    const meaning = await findMeaningContext(this.prisma, user, meaningId);
    await this.prisma.$transaction(async (tx) => {
      const property = await tx.property.findUnique({
        where: { id: propertyId },
        include: { category: true },
      });
      if (!property) throw new NotFoundException('Property not found');
      if (property.category.languageId !== meaning.word.dictionary.sourceLanguageId) {
        throw new BadRequestException(
          "Property category does not belong to the dictionary's source language",
        );
      }
      const linked = await tx.posPropertyCategory.count({
        where: {
          partOfSpeechId: meaning.word.partOfSpeechId,
          propertyCategoryId: property.categoryId,
        },
      });
      if (!linked) {
        throw new BadRequestException(
          "Property category is not linked to the word's part of speech",
        );
      }
      if (property.category.isMutuallyExclusive) {
        // Lock the meaning row so concurrent assignments cannot both pass the check.
        await tx.$queryRaw`SELECT id FROM meanings WHERE id = ${meaningId} FOR UPDATE`;
        const other = await tx.meaningProperty.findFirst({
          where: {
            meaningId,
            propertyId: { not: propertyId },
            property: { categoryId: property.categoryId },
          },
        });
        if (other) {
          throw new ConflictException({
            message: `Category "${property.category.title}" is mutually exclusive; the meaning already has property ${other.propertyId}`,
            details: { existingPropertyId: other.propertyId },
          });
        }
      }
      await tx.meaningProperty.upsert({
        where: { meaningId_propertyId: { meaningId, propertyId } },
        create: { meaningId, propertyId },
        update: {},
      });
    });
  }

  async removeMeaningProperty(
    user: AuthUser,
    meaningId: number,
    propertyId: number,
  ): Promise<void> {
    await findMeaningContext(this.prisma, user, meaningId);
    await this.prisma.meaningProperty.delete({
      where: { meaningId_propertyId: { meaningId, propertyId } },
    });
  }
}
