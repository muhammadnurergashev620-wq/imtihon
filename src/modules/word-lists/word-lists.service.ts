import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { RequestUser } from '../../common/decorator/current-user.decorator';
import { PrismaService } from '../../config/database/prisma.service';
import { AddWordListItemDto } from './dto/add-word-list-item.dto';
import { CreateWordListDto } from './dto/create-word-list.dto';
import { QueryWordListDto } from './dto/query-word-list.dto';
import { UpdateWordListDto } from './dto/update-word-list.dto';
import { categoryAccess, READY_LISTS_CATEGORY_TITLE } from './list-access';

@Injectable()
export class WordListsService {
  constructor(private readonly db: PrismaService) {}

  async create(actor: RequestUser, dto: CreateWordListDto) {
    const category = await this.db.wordListCategory.findFirst({
      where: { id: dto.categoryId, ...categoryAccess(actor) },
    });
    if (!category) {
      throw new NotFoundException('Word list category not found');
    }
    const data = category.isSystem ? dto : { ...dto, slug: undefined, isPublished: true };
    const [wordList] = await this.db.$transaction([
      this.db.wordList.create({ data }),
      this.db.wordListCategory.update({
        where: { id: dto.categoryId },
        data: { listCount: { increment: 1 } },
      }),
    ]);
    return wordList;
  }

  async findAll(actor: RequestUser, query: QueryWordListDto) {
    const { page, limit } = query;
    // Without a category only the user's own lists; system lists have their own endpoint.
    const where: Prisma.WordListWhereInput = query.categoryId
      ? { categoryId: query.categoryId, category: categoryAccess(actor) }
      : { category: { userId: actor.sub, isSystem: false } };
    const [data, total] = await this.db.$transaction([
      this.db.wordList.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ position: 'asc' }, { id: 'asc' }],
      }),
      this.db.wordList.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(actor: RequestUser, id: number) {
    const wordList = await this.db.wordList.findFirst({
      where: { id, category: categoryAccess(actor) },
      include: { category: { select: { isSystem: true } } },
    });
    if (!wordList) {
      throw new NotFoundException('Word list not found');
    }
    return wordList;
  }

  async update(actor: RequestUser, id: number, dto: UpdateWordListDto) {
    const wordList = await this.findOne(actor, id);
    const data = wordList.category.isSystem ? dto : { ...dto, slug: undefined, isPublished: undefined };
    return this.db.wordList.update({ where: { id }, data });
  }

  async remove(actor: RequestUser, id: number) {
    const wordList = await this.findOne(actor, id);
    const [deleted] = await this.db.$transaction([
      this.db.wordList.delete({ where: { id } }),
      this.db.wordListCategory.update({
        where: { id: wordList.categoryId },
        data: {
          listCount: { decrement: 1 },
          wordCount: { decrement: wordList.wordCount },
        },
      }),
    ]);
    return deleted;
  }

  async findItems(actor: RequestUser, id: number) {
    await this.findOne(actor, id);
    return this.db.wordListItem.findMany({
      where: { wordListId: id },
      include: { word: { include: { partOfSpeech: true } } },
      orderBy: [{ position: 'asc' }, { wordId: 'asc' }],
    });
  }

  async addItem(actor: RequestUser, id: number, dto: AddWordListItemDto) {
    const wordList = await this.findOne(actor, id);
    const last = await this.db.wordListItem.aggregate({
      where: { wordListId: id },
      _max: { position: true },
    });
    const position = dto.position ?? (last._max.position ?? 0) + 1;
    const [item] = await this.db.$transaction([
      this.db.wordListItem.create({ data: { wordId: dto.wordId, position, wordListId: id } }),
      this.db.wordList.update({
        where: { id },
        data: { wordCount: { increment: 1 } },
      }),
      this.db.wordListCategory.update({
        where: { id: wordList.categoryId },
        data: { wordCount: { increment: 1 } },
      }),
    ]);
    return item;
  }

  async orderItems(actor: RequestUser, id: number, wordIds: number[]) {
    await this.findOne(actor, id);
    await this.db.$transaction(
      wordIds.map((wordId, index) =>
        this.db.wordListItem.updateMany({
          where: { wordListId: id, wordId },
          data: { position: index + 1 },
        }),
      ),
    );
    return this.findItems(actor, id);
  }

  async removeItem(actor: RequestUser, id: number, wordId: number) {
    const wordList = await this.findOne(actor, id);
    const [item] = await this.db.$transaction([
      this.db.wordListItem.delete({
        where: { wordListId_wordId: { wordListId: id, wordId } },
      }),
      this.db.wordList.update({
        where: { id },
        data: { wordCount: { decrement: 1 } },
      }),
      this.db.wordListCategory.update({
        where: { id: wordList.categoryId },
        data: { wordCount: { decrement: 1 } },
      }),
    ]);
    return item;
  }

  /** Copies a published system list into the user's own "Tayyor ro'yxatlardan" category. */
  async copy(actor: RequestUser, listId: number) {
    const source = await this.db.wordList.findFirst({
      where: { id: listId, isPublished: true, category: { isSystem: true } },
      include: { category: true, items: { orderBy: { position: 'asc' } } },
    });
    if (!source) {
      throw new NotFoundException('Word list not found');
    }
    const existing = await this.db.wordList.findFirst({
      where: { sourceListId: listId, category: { userId: actor.sub, isSystem: false } },
    });
    if (existing) {
      return existing;
    }
    const categoryId = await this.readyCategoryId(actor.sub, source.category.dictionaryId);
    const items = source.items.map((item) => ({ wordId: item.wordId, position: item.position }));
    const [copy] = await this.db.$transaction([
      this.db.wordList.create({
        data: {
          categoryId,
          sourceListId: source.id,
          title: source.title,
          description: source.description,
          wordCount: items.length,
          items: { create: items },
        },
      }),
      this.db.wordListCategory.update({
        where: { id: categoryId },
        data: { listCount: { increment: 1 }, wordCount: { increment: items.length } },
      }),
    ]);
    return copy;
  }

  private async readyCategoryId(userId: number, dictionaryId: number) {
    const where = { userId, dictionaryId, isSystem: false, title: READY_LISTS_CATEGORY_TITLE };
    const category = await this.db.wordListCategory.findFirst({ where });
    if (category) {
      return category.id;
    }
    const created = await this.db.wordListCategory.create({ data: where });
    return created.id;
  }
}
