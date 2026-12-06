import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateWordListCategoryDto } from './dto/create-word-list-category.dto';
import { QueryWordListCategoryDto } from './dto/query-word-list-category.dto';
import { UpdateWordListCategoryDto } from './dto/update-word-list-category.dto';

@Injectable()
export class WordListCategoriesService {
  constructor(private readonly db: PrismaService) {}

  create(userId: number, dto: CreateWordListCategoryDto) {
    return this.db.wordListCategory.create({ data: { ...dto, userId } });
  }

  async findAll(userId: number, query: QueryWordListCategoryDto) {
    const { page, limit } = query;
    const where = { userId, dictionaryId: query.dictionaryId };
    const [data, total] = await this.db.$transaction([
      this.db.wordListCategory.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { position: 'asc' },
      }),
      this.db.wordListCategory.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(userId: number, id: number) {
    const category = await this.db.wordListCategory.findFirst({
      where: { id, userId },
      include: { lists: true, children: true },
    });
    if (!category) {
      throw new NotFoundException('Word list category not found');
    }
    return category;
  }

  async update(userId: number, id: number, dto: UpdateWordListCategoryDto) {
    await this.findOne(userId, id);
    return this.db.wordListCategory.update({ where: { id }, data: dto });
  }

  async remove(userId: number, id: number) {
    await this.findOne(userId, id);
    return this.db.wordListCategory.delete({ where: { id } });
  }
}
