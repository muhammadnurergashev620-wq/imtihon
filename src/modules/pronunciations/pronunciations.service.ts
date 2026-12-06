import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreatePronunciationDto } from './dto/create-pronunciation.dto';
import { QueryPronunciationDto } from './dto/query-pronunciation.dto';
import { UpdatePronunciationDto } from './dto/update-pronunciation.dto';

@Injectable()
export class PronunciationsService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreatePronunciationDto) {
    return this.db.pronunciation.create({ data: dto });
  }

  async findAll(query: QueryPronunciationDto) {
    const { page, limit } = query;
    const where = {
      wordId: query.wordId,
    };
    const [data, total] = await this.db.$transaction([
      this.db.pronunciation.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.pronunciation.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.pronunciation.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Pronunciation not found');
    }
    return item;
  }

  async update(id: number, dto: UpdatePronunciationDto) {
    await this.findOne(id);
    return this.db.pronunciation.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.pronunciation.delete({ where: { id } });
  }
}
