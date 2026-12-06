import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { AddWordListItemDto } from './dto/add-word-list-item.dto';
import { CreateWordListDto } from './dto/create-word-list.dto';
import { QueryWordListDto } from './dto/query-word-list.dto';
import { UpdateWordListDto } from './dto/update-word-list.dto';

@Injectable()
export class WordListsService {
  constructor(private readonly db: PrismaService) {}

  async create(userId: number, dto: CreateWordListDto) {
    const category = await this.db.wordListCategory.findFirst({
      where: { id: dto.categoryId, userId },
    });
    if (!category) {
      throw new NotFoundException('Word list category not found');
    }
    const [wordList] = await this.db.$transaction([
      this.db.wordList.create({ data: dto }),
      this.db.wordListCategory.update({
        where: { id: dto.categoryId },
        data: { listCount: { increment: 1 } },
      }),
    ]);
    return wordList;
  }

  async findAll(userId: number, query: QueryWordListDto) {
    const { page, limit } = query;
    const where = { categoryId: query.categoryId, category: { userId } };
    const [data, total] = await this.db.$transaction([
      this.db.wordList.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { position: 'asc' },
      }),
      this.db.wordList.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(userId: number, id: number) {
    const wordList = await this.db.wordList.findFirst({
      where: { id, category: { userId } },
    });
    if (!wordList) {
      throw new NotFoundException('Word list not found');
    }
    return wordList;
  }

  async update(userId: number, id: number, dto: UpdateWordListDto) {
    await this.findOne(userId, id);
    return this.db.wordList.update({ where: { id }, data: dto });
  }

  async remove(userId: number, id: number) {
    const wordList = await this.findOne(userId, id);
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

  async findItems(userId: number, id: number) {
    await this.findOne(userId, id);
    return this.db.wordListItem.findMany({
      where: { wordListId: id },
      include: { word: true },
      orderBy: { position: 'asc' },
    });
  }

  async addItem(userId: number, id: number, dto: AddWordListItemDto) {
    const wordList = await this.findOne(userId, id);
    const [item] = await this.db.$transaction([
      this.db.wordListItem.create({ data: { ...dto, wordListId: id } }),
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

  async removeItem(userId: number, id: number, wordId: number) {
    const wordList = await this.findOne(userId, id);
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
}
