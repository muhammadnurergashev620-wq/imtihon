import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { paginate } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { assertOwnerOrPermission } from '../../common/utils/access';
import { adjustCategoryForList, adjustWordListWordCount } from '../../common/utils/counters';
import { applyOrder, nextPosition } from '../../common/utils/position';
import { assertNoCycle, buildTree } from '../../common/utils/tree';
import type { Db } from '../../prisma/prisma.service';
import { PrismaService } from '../../prisma/prisma.service';
import { P } from '../access-control/permission-catalog';
import { findVisibleDictionary } from '../dictionaries/dictionary-access';
import {
  CreateWordListCategoryDto,
  CreateWordListDto,
  ReorderWordListCategoriesDto,
  UpdateWordListCategoryDto,
  UpdateWordListDto,
  WordListCategoryQueryDto,
  WordListQueryDto,
} from './dto/word-list.dto';

const MANAGE_ANY = P.wordListsManageAny;

@Injectable()
export class WordListsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Rule 12: resolves whose data is requested; other users need word-lists:manage-any. */
  private ownerOf(user: AuthUser, requested?: number): number {
    const ownerId = requested ?? user.id;
    assertOwnerOrPermission(user, ownerId, MANAGE_ANY);
    return ownerId;
  }

  // ───────────── Categories ─────────────

  listCategories(user: AuthUser, query: WordListCategoryQueryDto) {
    const where: Prisma.WordListCategoryWhereInput = {
      userId: this.ownerOf(user, query.userId),
      ...(query.dictionaryId ? { dictionaryId: query.dictionaryId } : {}),
      ...(query.parentId ? { parentId: query.parentId } : {}),
      ...(query.rootOnly ? { parentId: null } : {}),
    };
    return paginate(
      query,
      (page) =>
        this.prisma.wordListCategory.findMany({
          where,
          orderBy: [{ [query.sortBy]: query.order }, { id: 'asc' }],
          ...page,
        }),
      () => this.prisma.wordListCategory.count({ where }),
    );
  }

  async categoryTree(user: AuthUser, dictionaryId: number, userId?: number) {
    const rows = await this.prisma.wordListCategory.findMany({
      where: { userId: this.ownerOf(user, userId), dictionaryId },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
    });
    return buildTree(rows);
  }

  async getCategory(user: AuthUser, id: number, db: Db = this.prisma) {
    const category = await db.wordListCategory.findUnique({ where: { id } });
    if (!category) throw new NotFoundException('Word list category not found');
    assertOwnerOrPermission(user, category.userId, MANAGE_ANY);
    return category;
  }

  /** Categories are always created for the caller. */
  async createCategory(user: AuthUser, dto: CreateWordListCategoryDto) {
    await findVisibleDictionary(this.prisma, user, dto.dictionaryId);
    const parentId = dto.parentId ?? null;
    return this.prisma.$transaction(async (tx) => {
      await assertCategoryParent(tx, parentId, user.id, dto.dictionaryId);
      const position = await nextPosition(() =>
        tx.wordListCategory.aggregate({
          where: { userId: user.id, dictionaryId: dto.dictionaryId, parentId },
          _max: { position: true },
        }),
      );
      return tx.wordListCategory.create({
        data: { ...dto, parentId, userId: user.id, listCount: 0, wordCount: 0, position },
      });
    });
  }

  /** Rule 7: the new parent must have the same owner and dictionary, and no cycles. */
  async updateCategory(user: AuthUser, id: number, dto: UpdateWordListCategoryDto) {
    return this.prisma.$transaction(async (tx) => {
      const category = await this.getCategory(user, id, tx);
      const data: Prisma.WordListCategoryUncheckedUpdateInput = {
        title: dto.title,
        description: dto.description,
      };
      if (dto.parentId !== undefined && dto.parentId !== category.parentId) {
        const parentId = dto.parentId;
        await assertCategoryParent(tx, parentId, category.userId, category.dictionaryId);
        await assertNoCycle(id, parentId, async (nodeId) => {
          const node = await tx.wordListCategory.findUnique({
            where: { id: nodeId },
            select: { parentId: true },
          });
          return node?.parentId ?? null;
        });
        data.parentId = parentId;
        data.position = await nextPosition(() =>
          tx.wordListCategory.aggregate({
            where: { userId: category.userId, dictionaryId: category.dictionaryId, parentId },
            _max: { position: true },
          }),
        );
      }
      return tx.wordListCategory.update({ where: { id }, data });
    });
  }

  /** Cascades to sub-categories, their lists and items; parent counters are unaffected (direct lists only). */
  async deleteCategory(user: AuthUser, id: number): Promise<void> {
    await this.getCategory(user, id);
    await this.prisma.wordListCategory.delete({ where: { id } });
  }

  reorderCategories(user: AuthUser, dto: ReorderWordListCategoriesDto) {
    const userId = this.ownerOf(user, dto.userId);
    return this.prisma.$transaction(async (tx) => {
      const where = { userId, dictionaryId: dto.dictionaryId, parentId: dto.parentId };
      const current = await tx.wordListCategory.findMany({
        where,
        select: { id: true, position: true },
      });
      await applyOrder(current, dto.ids, (id, position) =>
        tx.wordListCategory.update({ where: { id }, data: { position } }),
      );
      return tx.wordListCategory.findMany({ where, orderBy: { position: 'asc' } });
    });
  }

  // ───────────── Lists ─────────────

  listLists(user: AuthUser, query: WordListQueryDto) {
    const where: Prisma.WordListWhereInput = {
      category: { userId: this.ownerOf(user, query.userId) },
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    };
    return paginate(
      query,
      (page) =>
        this.prisma.wordList.findMany({
          where,
          orderBy: [{ [query.sortBy]: query.order }, { id: 'asc' }],
          ...page,
        }),
      () => this.prisma.wordList.count({ where }),
    );
  }

  async getList(user: AuthUser, id: number, db: Db = this.prisma) {
    const list = await db.wordList.findUnique({ where: { id }, include: { category: true } });
    if (!list) throw new NotFoundException('Word list not found');
    assertOwnerOrPermission(user, list.category.userId, MANAGE_ANY);
    return list;
  }

  async createList(user: AuthUser, dto: CreateWordListDto) {
    return this.prisma.$transaction(async (tx) => {
      await this.getCategory(user, dto.categoryId, tx);
      const position = await nextPosition(() =>
        tx.wordList.aggregate({ where: { categoryId: dto.categoryId }, _max: { position: true } }),
      );
      const list = await tx.wordList.create({ data: { ...dto, wordCount: 0, position } });
      await adjustCategoryForList(tx, dto.categoryId, 0, 1);
      return list;
    });
  }

  /** Moving a list keeps owner and dictionary (rule 9) and moves its counters (rule 8). */
  async updateList(user: AuthUser, id: number, dto: UpdateWordListDto) {
    return this.prisma.$transaction(async (tx) => {
      const list = await this.getList(user, id, tx);
      const data: Prisma.WordListUncheckedUpdateInput = {
        title: dto.title,
        description: dto.description,
      };
      if (dto.categoryId !== undefined && dto.categoryId !== list.categoryId) {
        const target = await this.getCategory(user, dto.categoryId, tx);
        if (
          target.userId !== list.category.userId ||
          target.dictionaryId !== list.category.dictionaryId
        ) {
          throw new BadRequestException(
            'A list can only move to a category of the same owner and dictionary',
          );
        }
        await adjustCategoryForList(tx, list.categoryId, list.wordCount, -1);
        await adjustCategoryForList(tx, target.id, list.wordCount, 1);
        data.categoryId = target.id;
        data.position = await nextPosition(() =>
          tx.wordList.aggregate({ where: { categoryId: target.id }, _max: { position: true } }),
        );
      }
      return tx.wordList.update({ where: { id }, data });
    });
  }

  async deleteList(user: AuthUser, id: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const list = await this.getList(user, id, tx);
      await tx.wordList.delete({ where: { id } });
      await adjustCategoryForList(tx, list.categoryId, list.wordCount, -1);
    });
  }

  async reorderLists(user: AuthUser, categoryId: number, ids: number[]) {
    await this.getCategory(user, categoryId);
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.wordList.findMany({
        where: { categoryId },
        select: { id: true, position: true },
      });
      await applyOrder(current, ids, (id, position) =>
        tx.wordList.update({ where: { id }, data: { position } }),
      );
      return tx.wordList.findMany({ where: { categoryId }, orderBy: { position: 'asc' } });
    });
  }

  // ───────────── Items ─────────────

  async listItems(user: AuthUser, wordListId: number) {
    await this.getList(user, wordListId);
    return this.prisma.wordListItem.findMany({
      where: { wordListId },
      include: { word: true },
      orderBy: { position: 'asc' },
    });
  }

  /** Rule 9: the word must belong to the category's dictionary. */
  async addItem(user: AuthUser, wordListId: number, wordId: number) {
    return this.prisma.$transaction(async (tx) => {
      const list = await this.getList(user, wordListId, tx);
      const word = await tx.word.findUnique({
        where: { id: wordId },
        select: { dictionaryId: true },
      });
      if (!word) throw new NotFoundException('Word not found');
      if (word.dictionaryId !== list.category.dictionaryId) {
        throw new BadRequestException("Word does not belong to the category's dictionary");
      }
      const position = await nextPosition(() =>
        tx.wordListItem.aggregate({ where: { wordListId }, _max: { position: true } }),
      );
      const item = await tx.wordListItem.create({
        data: { wordListId, wordId, position },
        include: { word: true },
      });
      await adjustWordListWordCount(tx, wordListId, 1);
      return item;
    });
  }

  async removeItem(user: AuthUser, wordListId: number, wordId: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.getList(user, wordListId, tx);
      await tx.wordListItem.delete({ where: { wordListId_wordId: { wordListId, wordId } } });
      await adjustWordListWordCount(tx, wordListId, -1);
    });
  }

  async reorderItems(user: AuthUser, wordListId: number, wordIds: number[]) {
    await this.getList(user, wordListId);
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.wordListItem.findMany({
        where: { wordListId },
        select: { wordId: true, position: true },
      });
      await applyOrder(
        rows.map((row) => ({ id: row.wordId, position: row.position })),
        wordIds,
        (wordId, position) =>
          tx.wordListItem.update({
            where: { wordListId_wordId: { wordListId, wordId } },
            data: { position },
          }),
      );
      return tx.wordListItem.findMany({
        where: { wordListId },
        include: { word: true },
        orderBy: { position: 'asc' },
      });
    });
  }
}

async function assertCategoryParent(
  db: Db,
  parentId: number | null,
  userId: number,
  dictionaryId: number,
) {
  if (parentId === null) return;
  const parent = await db.wordListCategory.findUnique({ where: { id: parentId } });
  if (!parent) throw new BadRequestException('Parent category does not exist');
  if (parent.userId !== userId || parent.dictionaryId !== dictionaryId) {
    throw new BadRequestException('Parent category must have the same owner and dictionary');
  }
}
