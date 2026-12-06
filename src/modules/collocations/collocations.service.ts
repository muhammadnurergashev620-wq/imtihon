import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateCollocationDto } from './dto/create-collocation.dto';
import { QueryCollocationDto } from './dto/query-collocation.dto';
import { UpdateCollocationDto } from './dto/update-collocation.dto';

@Injectable()
export class CollocationsService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreateCollocationDto) {
    return this.db.collocation.create({
      data: { ...dto, normalizedValue: dto.value.trim().toLowerCase() },
    });
  }

  async findAll(query: QueryCollocationDto) {
    const { page, limit } = query;
    const where = {
      meaningId: query.meaningId,
    };
    const [data, total] = await this.db.$transaction([
      this.db.collocation.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.collocation.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.collocation.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Collocation not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateCollocationDto) {
    await this.findOne(id);
    return this.db.collocation.update({
      where: { id },
      data: {
        ...dto,
        normalizedValue: dto.value ? dto.value.trim().toLowerCase() : undefined,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.collocation.delete({ where: { id } });
  }
}
