import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateExampleDto } from './dto/create-example.dto';
import { QueryExampleDto } from './dto/query-example.dto';
import { UpdateExampleDto } from './dto/update-example.dto';

@Injectable()
export class ExamplesService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreateExampleDto) {
    return this.db.example.create({ data: dto });
  }

  async findAll(query: QueryExampleDto) {
    const { page, limit } = query;
    const where = {
      meaningId: query.meaningId,
    };
    const [data, total] = await this.db.$transaction([
      this.db.example.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.example.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.example.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Example not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateExampleDto) {
    await this.findOne(id);
    return this.db.example.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.example.delete({ where: { id } });
  }
}
