import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePronunciationCategoryDto } from './dto/create-pronunciation-category.dto';
import { UpdatePronunciationCategoryDto } from './dto/update-pronunciation-category.dto';

@Injectable()
export class PronunciationCategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreatePronunciationCategoryDto) {
    return this.prisma.pronunciationCategory.create({ data: dto });
  }

  findAll() {
    return this.prisma.pronunciationCategory.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.pronunciationCategory.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Pronunciation Category not found');
    }
    return item;
  }

  async update(id: number, dto: UpdatePronunciationCategoryDto) {
    await this.findOne(id);
    return this.prisma.pronunciationCategory.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.pronunciationCategory.delete({ where: { id } });
  }
}
