import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateTranslationDto } from './dto/create-translation.dto';
import { QueryTranslationDto } from './dto/query-translation.dto';
import { UpdateTranslationDto } from './dto/update-translation.dto';

@Injectable()
export class TranslationsService {
  constructor(private readonly db: PrismaService) {}

  async create(dto: CreateTranslationDto) {
    const meaning = await this.db.meaning.findUnique({
      where: { id: dto.meaningId },
      include: { word: true },
    });
    if (!meaning) {
      throw new NotFoundException('Meaning not found');
    }
    return this.db.translation.create({
      data: {
        ...dto,
        wordId: meaning.wordId,
        dictionaryId: meaning.word.dictionaryId,
        normalizedValue: dto.value.trim().toLowerCase(),
      },
    });
  }

  async findAll(query: QueryTranslationDto) {
    const { page, limit } = query;
    const where = {
      meaningId: query.meaningId,
    };
    const [data, total] = await this.db.$transaction([
      this.db.translation.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.translation.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.translation.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Translation not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateTranslationDto) {
    await this.findOne(id);
    return this.db.translation.update({
      where: { id },
      data: {
        ...dto,
        normalizedValue: dto.value ? dto.value.trim().toLowerCase() : undefined,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.translation.delete({ where: { id } });
  }
}
