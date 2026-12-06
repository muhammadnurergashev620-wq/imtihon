import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWordListCategoryDto } from './dto/create-word-list-category.dto';
import { UpdateWordListCategoryDto } from './dto/update-word-list-category.dto';

@Injectable()
export class WordListCategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  create(userId: number, dto: CreateWordListCategoryDto) {
    return this.prisma.wordListCategory.create({ data: { ...dto, userId } });
  }

  findAll(userId: number) {
    return this.prisma.wordListCategory.findMany({
      where: { userId },
      orderBy: { position: 'asc' },
    });
  }

  async findOne(id: number) {
    const category = await this.prisma.wordListCategory.findUnique({
      where: { id },
      include: { lists: true, children: true },
    });
    if (!category) {
      throw new NotFoundException('Word list category not found');
    }
    return category;
  }

  async update(id: number, dto: UpdateWordListCategoryDto) {
    await this.findOne(id);
    return this.prisma.wordListCategory.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.wordListCategory.delete({ where: { id } });
  }
}
