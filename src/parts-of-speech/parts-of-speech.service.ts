import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePartOfSpeechDto } from './dto/create-part-of-speech.dto';
import { UpdatePartOfSpeechDto } from './dto/update-part-of-speech.dto';

@Injectable()
export class PartsOfSpeechService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreatePartOfSpeechDto) {
    return this.prisma.partOfSpeech.create({ data: dto });
  }

  findAll() {
    return this.prisma.partOfSpeech.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.partOfSpeech.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Part Of Speech not found');
    }
    return item;
  }

  async update(id: number, dto: UpdatePartOfSpeechDto) {
    await this.findOne(id);
    return this.prisma.partOfSpeech.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.partOfSpeech.delete({ where: { id } });
  }

  async findPropertyCategories(id: number) {
    await this.findOne(id);
    return this.prisma.posPropertyCategory.findMany({ where: { partOfSpeechId: id } });
  }

  async addPropertyCategory(id: number, categoryId: number) {
    await this.findOne(id);
    return this.prisma.posPropertyCategory.upsert({
      where: {
        partOfSpeechId_propertyCategoryId: { partOfSpeechId: id, propertyCategoryId: categoryId },
      },
      create: { partOfSpeechId: id, propertyCategoryId: categoryId },
      update: {},
    });
  }

  removePropertyCategory(id: number, categoryId: number) {
    return this.prisma.posPropertyCategory.delete({
      where: {
        partOfSpeechId_propertyCategoryId: { partOfSpeechId: id, propertyCategoryId: categoryId },
      },
    });
  }
}
