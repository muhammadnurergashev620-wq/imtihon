import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreatePropertyCategoryDto } from './dto/create-property-category.dto';
import { QueryPropertyCategoryDto } from './dto/query-property-category.dto';
import { UpdatePropertyCategoryDto } from './dto/update-property-category.dto';

@Injectable()
export class PropertyCategoriesService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreatePropertyCategoryDto) {
    return this.db.propertyCategory.create({ data: dto });
  }

  async findAll(query: QueryPropertyCategoryDto) {
    const { page, limit } = query;
    const where = {
      languageId: query.languageId,
    };
    const [data, total] = await this.db.$transaction([
      this.db.propertyCategory.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.propertyCategory.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.propertyCategory.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Property Category not found');
    }
    return item;
  }

  async update(id: number, dto: UpdatePropertyCategoryDto) {
    await this.findOne(id);
    return this.db.propertyCategory.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.propertyCategory.delete({ where: { id } });
  }
}
