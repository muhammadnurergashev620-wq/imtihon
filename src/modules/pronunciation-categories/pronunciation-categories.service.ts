import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreatePronunciationCategoryDto } from './dto/create-pronunciation-category.dto';
import { QueryPronunciationCategoryDto } from './dto/query-pronunciation-category.dto';
import { UpdatePronunciationCategoryDto } from './dto/update-pronunciation-category.dto';

@Injectable()
export class PronunciationCategoriesService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreatePronunciationCategoryDto) {
    return this.db.pronunciationCategory.create({ data: dto });
  }

  async findAll(query: QueryPronunciationCategoryDto) {
    const { page, limit } = query;
    const where = {
      languageId: query.languageId,
    };
    const [data, total] = await this.db.$transaction([
      this.db.pronunciationCategory.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.pronunciationCategory.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.pronunciationCategory.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Pronunciation Category not found');
    }
    return item;
  }

  async update(id: number, dto: UpdatePronunciationCategoryDto) {
    await this.findOne(id);
    return this.db.pronunciationCategory.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.pronunciationCategory.delete({ where: { id } });
  }
}
