import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AddWordListItemDto } from './dto/add-word-list-item.dto';
import { CreateWordListDto } from './dto/create-word-list.dto';
import { UpdateWordListDto } from './dto/update-word-list.dto';

@Injectable()
export class WordListsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateWordListDto) {
    const [wordList] = await this.prisma.$transaction([
      this.prisma.wordList.create({ data: dto }),
      this.prisma.wordListCategory.update({
        where: { id: dto.categoryId },
        data: { listCount: { increment: 1 } },
      }),
    ]);
    return wordList;
  }

  findAll() {
    return this.prisma.wordList.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const wordList = await this.prisma.wordList.findUnique({ where: { id } });
    if (!wordList) {
      throw new NotFoundException('Word list not found');
    }
    return wordList;
  }

  async update(id: number, dto: UpdateWordListDto) {
    await this.findOne(id);
    return this.prisma.wordList.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    const wordList = await this.findOne(id);
    const [deleted] = await this.prisma.$transaction([
      this.prisma.wordList.delete({ where: { id } }),
      this.prisma.wordListCategory.update({
        where: { id: wordList.categoryId },
        data: {
          listCount: { decrement: 1 },
          wordCount: { decrement: wordList.wordCount },
        },
      }),
    ]);
    return deleted;
  }

  async findItems(id: number) {
    await this.findOne(id);
    return this.prisma.wordListItem.findMany({
      where: { wordListId: id },
      include: { word: true },
      orderBy: { position: 'asc' },
    });
  }

  async addItem(id: number, dto: AddWordListItemDto) {
    const wordList = await this.findOne(id);
    const [item] = await this.prisma.$transaction([
      this.prisma.wordListItem.create({ data: { ...dto, wordListId: id } }),
      this.prisma.wordList.update({
        where: { id },
        data: { wordCount: { increment: 1 } },
      }),
      this.prisma.wordListCategory.update({
        where: { id: wordList.categoryId },
        data: { wordCount: { increment: 1 } },
      }),
    ]);
    return item;
  }

  async removeItem(id: number, wordId: number) {
    const wordList = await this.findOne(id);
    const [item] = await this.prisma.$transaction([
      this.prisma.wordListItem.delete({
        where: { wordListId_wordId: { wordListId: id, wordId } },
      }),
      this.prisma.wordList.update({
        where: { id },
        data: { wordCount: { decrement: 1 } },
      }),
      this.prisma.wordListCategory.update({
        where: { id: wordList.categoryId },
        data: { wordCount: { decrement: 1 } },
      }),
    ]);
    return item;
  }
}
