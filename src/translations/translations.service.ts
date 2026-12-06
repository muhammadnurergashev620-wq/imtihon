import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTranslationDto } from './dto/create-translation.dto';
import { UpdateTranslationDto } from './dto/update-translation.dto';

@Injectable()
export class TranslationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTranslationDto) {
    const meaning = await this.prisma.meaning.findUnique({
      where: { id: dto.meaningId },
      include: { word: true },
    });
    if (!meaning) {
      throw new NotFoundException('Meaning not found');
    }

    return this.prisma.translation.create({
      data: {
        ...dto,
        wordId: meaning.wordId,
        dictionaryId: meaning.word.dictionaryId,
        normalizedValue: dto.value.trim().toLowerCase(),
      },
    });
  }

  findAll() {
    return this.prisma.translation.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const translation = await this.prisma.translation.findUnique({ where: { id } });
    if (!translation) {
      throw new NotFoundException('Translation not found');
    }
    return translation;
  }

  async update(id: number, dto: UpdateTranslationDto) {
    await this.findOne(id);
    return this.prisma.translation.update({
      where: { id },
      data: {
        ...dto,
        normalizedValue: dto.value ? dto.value.trim().toLowerCase() : undefined,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.translation.delete({ where: { id } });
  }
}
