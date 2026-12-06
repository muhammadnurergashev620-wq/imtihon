import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreatePartOfSpeechDto } from './dto/create-part-of-speech.dto';
import { QueryPartOfSpeechDto } from './dto/query-part-of-speech.dto';
import { UpdatePartOfSpeechDto } from './dto/update-part-of-speech.dto';

@Injectable()
export class PartsOfSpeechService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreatePartOfSpeechDto) {
    return this.db.partOfSpeech.create({ data: dto });
  }

  async findAll(query: QueryPartOfSpeechDto) {
    const { page, limit } = query;
    const where = {
      languageId: query.languageId,
    };
    const [data, total] = await this.db.$transaction([
      this.db.partOfSpeech.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.partOfSpeech.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.partOfSpeech.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Part Of Speech not found');
    }
    return item;
  }

  async update(id: number, dto: UpdatePartOfSpeechDto) {
    await this.findOne(id);
    return this.db.partOfSpeech.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.partOfSpeech.delete({ where: { id } });
  }

  async findPropertyCategories(id: number) {
    await this.findOne(id);
    return this.db.posPropertyCategory.findMany({
      where: { partOfSpeechId: id },
      include: { propertyCategory: true },
    });
  }

  async addPropertyCategory(id: number, categoryId: number) {
    await this.findOne(id);
    return this.db.posPropertyCategory.upsert({
      where: {
        partOfSpeechId_propertyCategoryId: { partOfSpeechId: id, propertyCategoryId: categoryId },
      },
      create: { partOfSpeechId: id, propertyCategoryId: categoryId },
      update: {},
    });
  }

  removePropertyCategory(id: number, categoryId: number) {
    return this.db.posPropertyCategory.delete({
      where: {
        partOfSpeechId_propertyCategoryId: { partOfSpeechId: id, propertyCategoryId: categoryId },
      },
    });
  }
}
