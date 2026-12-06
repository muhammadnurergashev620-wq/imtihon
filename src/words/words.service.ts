import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWordDto } from './dto/create-word.dto';
import { UpdateWordDto } from './dto/update-word.dto';

@Injectable()
export class WordsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateWordDto) {
    const [word] = await this.prisma.$transaction([
      this.prisma.word.create({
        data: { ...dto, normalizedValue: dto.value.trim().toLowerCase() },
      }),
      this.prisma.dictionary.update({
        where: { id: dto.dictionaryId },
        data: { wordCount: { increment: 1 } },
      }),
    ]);
    return word;
  }

  findAll() {
    return this.prisma.word.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const word = await this.prisma.word.findUnique({ where: { id } });
    if (!word) {
      throw new NotFoundException('Word not found');
    }
    return word;
  }

  async findFull(id: number) {
    const word = await this.prisma.word.findUnique({
      where: { id },
      include: {
        partOfSpeech: true,
        pronunciations: { include: { category: true } },
        meanings: {
          orderBy: { position: 'asc' },
          include: {
            translations: { orderBy: { position: 'asc' } },
            examples: true,
            collocations: { orderBy: { position: 'asc' } },
            properties: { include: { property: true } },
            domains: { include: { domain: true } },
            outgoingRelations: { include: { targetMeaning: true } },
          },
        },
      },
    });
    if (!word) {
      throw new NotFoundException('Word not found');
    }
    return word;
  }

  async update(id: number, dto: UpdateWordDto) {
    await this.findOne(id);
    return this.prisma.word.update({
      where: { id },
      data: {
        ...dto,
        normalizedValue: dto.value ? dto.value.trim().toLowerCase() : undefined,
      },
    });
  }

  async remove(id: number) {
    const word = await this.findOne(id);
    const [deleted] = await this.prisma.$transaction([
      this.prisma.word.delete({ where: { id } }),
      this.prisma.dictionary.update({
        where: { id: word.dictionaryId },
        data: { wordCount: { decrement: 1 } },
      }),
    ]);
    return deleted;
  }
}
