import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { paginate } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { applyOrder, nextPosition } from '../../common/utils/position';
import { PrismaService } from '../../prisma/prisma.service';
import { visibleDictionaryWhere } from '../dictionaries/dictionary-access';
import { ReorderByLanguageDto } from '../grammar/dto/grammar.dto';
import { findWordContext } from '../words/word-context';
import {
  CreatePronunciationCategoryDto,
  CreatePronunciationDto,
  PronunciationCategoryQueryDto,
  PronunciationQueryDto,
  UpdatePronunciationCategoryDto,
  UpdatePronunciationDto,
} from './dto/pronunciation.dto';

@Injectable()
export class PronunciationsService {
  constructor(private readonly prisma: PrismaService) {}

  // ───────────── Categories ─────────────

  listCategories(query: PronunciationCategoryQueryDto) {
    const where: Prisma.PronunciationCategoryWhereInput = query.languageId
      ? { languageId: query.languageId }
      : {};
    return paginate(
      query,
      (page) =>
        this.prisma.pronunciationCategory.findMany({
          where,
          orderBy: [{ [query.sortBy]: query.order }, { id: 'asc' }],
          ...page,
        }),
      () => this.prisma.pronunciationCategory.count({ where }),
    );
  }

  async getCategory(id: number) {
    const category = await this.prisma.pronunciationCategory.findUnique({ where: { id } });
    if (!category) throw new NotFoundException('Pronunciation category not found');
    return category;
  }

  async createCategory(dto: CreatePronunciationCategoryDto) {
    if (!(await this.prisma.language.count({ where: { id: dto.languageId } }))) {
      throw new BadRequestException('Language does not exist');
    }
    return this.prisma.$transaction(async (tx) => {
      const position = await nextPosition(() =>
        tx.pronunciationCategory.aggregate({
          where: { languageId: dto.languageId },
          _max: { position: true },
        }),
      );
      return tx.pronunciationCategory.create({ data: { ...dto, position } });
    });
  }

  updateCategory(id: number, dto: UpdatePronunciationCategoryDto) {
    return this.prisma.pronunciationCategory.update({ where: { id }, data: dto });
  }

  /** Restricted: categories used by pronunciations cannot be deleted (409). */
  async deleteCategory(id: number): Promise<void> {
    await this.prisma.pronunciationCategory.delete({ where: { id } });
  }

  reorderCategories(dto: ReorderByLanguageDto) {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.pronunciationCategory.findMany({
        where: { languageId: dto.languageId },
        select: { id: true, position: true },
      });
      await applyOrder(current, dto.ids, (id, position) =>
        tx.pronunciationCategory.update({ where: { id }, data: { position } }),
      );
      return tx.pronunciationCategory.findMany({
        where: { languageId: dto.languageId },
        orderBy: { position: 'asc' },
      });
    });
  }

  // ───────────── Pronunciations ─────────────

  list(user: AuthUser, query: PronunciationQueryDto) {
    const where: Prisma.PronunciationWhereInput = {
      word: { dictionary: visibleDictionaryWhere(user) },
      ...(query.wordId ? { wordId: query.wordId } : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    };
    return paginate(
      query,
      (page) =>
        this.prisma.pronunciation.findMany({
          where,
          include: { category: true },
          orderBy: [{ [query.sortBy]: query.order }, { id: 'asc' }],
          ...page,
        }),
      () => this.prisma.pronunciation.count({ where }),
    );
  }

  async get(user: AuthUser, id: number) {
    const pronunciation = await this.prisma.pronunciation.findFirst({
      where: { id, word: { dictionary: visibleDictionaryWhere(user) } },
      include: { category: true },
    });
    if (!pronunciation) throw new NotFoundException('Pronunciation not found');
    return pronunciation;
  }

  async create(user: AuthUser, dto: CreatePronunciationDto) {
    const word = await findWordContext(this.prisma, user, dto.wordId);
    await this.assertCategoryLanguage(dto.categoryId, word.dictionary.sourceLanguageId);
    return this.prisma.pronunciation.create({
      data: {
        wordId: dto.wordId,
        categoryId: dto.categoryId,
        value: dto.value,
        audio: dto.audio ?? null,
      },
      include: { category: true },
    });
  }

  async update(user: AuthUser, id: number, dto: UpdatePronunciationDto) {
    const current = await this.get(user, id);
    if (dto.categoryId !== undefined && dto.categoryId !== current.categoryId) {
      const word = await findWordContext(this.prisma, user, current.wordId);
      await this.assertCategoryLanguage(dto.categoryId, word.dictionary.sourceLanguageId);
    }
    return this.prisma.pronunciation.update({
      where: { id },
      data: dto,
      include: { category: true },
    });
  }

  async delete(user: AuthUser, id: number): Promise<void> {
    await this.get(user, id);
    await this.prisma.pronunciation.delete({ where: { id } });
  }

  /** Rule 3: the pronunciation category must be in the dictionary's source language. */
  private async assertCategoryLanguage(categoryId: number, languageId: number): Promise<void> {
    const category = await this.prisma.pronunciationCategory.findUnique({
      where: { id: categoryId },
    });
    if (!category) throw new BadRequestException('Pronunciation category does not exist');
    if (category.languageId !== languageId) {
      throw new BadRequestException(
        "Pronunciation category does not belong to the dictionary's source language",
      );
    }
  }
}
