import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateLanguageDto } from './dto/create-language.dto';
import { QueryLanguageDto } from './dto/query-language.dto';
import { UpdateLanguageDto } from './dto/update-language.dto';

@Injectable()
export class LanguagesService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreateLanguageDto) {
    return this.db.language.create({ data: dto });
  }

  async findAll(query: QueryLanguageDto) {
    const { page, limit } = query;
    const [data, total] = await this.db.$transaction([
      this.db.language.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.language.count(),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.language.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Language not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateLanguageDto) {
    await this.findOne(id);
    return this.db.language.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.language.delete({ where: { id } });
  }
}
