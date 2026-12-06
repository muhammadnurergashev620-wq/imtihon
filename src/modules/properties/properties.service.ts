import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { QueryPropertyDto } from './dto/query-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';

@Injectable()
export class PropertiesService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreatePropertyDto) {
    return this.db.property.create({ data: dto });
  }

  async findAll(query: QueryPropertyDto) {
    const { page, limit } = query;
    const where = {
      categoryId: query.categoryId,
    };
    const [data, total] = await this.db.$transaction([
      this.db.property.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.property.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.property.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Property not found');
    }
    return item;
  }

  async update(id: number, dto: UpdatePropertyDto) {
    await this.findOne(id);
    return this.db.property.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.property.delete({ where: { id } });
  }
}
