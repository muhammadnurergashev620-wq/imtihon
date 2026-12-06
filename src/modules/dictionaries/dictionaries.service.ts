import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateDictionaryDto } from './dto/create-dictionary.dto';
import { QueryDictionaryDto } from './dto/query-dictionary.dto';
import { UpdateDictionaryDto } from './dto/update-dictionary.dto';

@Injectable()
export class DictionariesService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreateDictionaryDto) {
    return this.db.dictionary.create({ data: dto });
  }

  async findAll(query: QueryDictionaryDto) {
    const { page, limit } = query;
    const where = {
      sourceLanguageId: query.sourceLanguageId,
      targetLanguageId: query.targetLanguageId,
    };
    const [data, total] = await this.db.$transaction([
      this.db.dictionary.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.dictionary.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.dictionary.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Dictionary not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateDictionaryDto) {
    await this.findOne(id);
    return this.db.dictionary.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.dictionary.delete({ where: { id } });
  }
}
