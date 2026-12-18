import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateWordDto } from './dto/create-word.dto';
import { QueryWordDto } from './dto/query-word.dto';
import { UpdateWordDto } from './dto/update-word.dto';

@Injectable()
export class WordsService {
  constructor(private readonly db: PrismaService) {}

  async create(dto: CreateWordDto) {
    const [word] = await this.db.$transaction([
      this.db.word.create({
        data: { ...dto, normalizedValue: dto.value.trim().toLowerCase() },
      }),
      this.db.dictionary.update({
        where: { id: dto.dictionaryId },
        data: { wordCount: { increment: 1 } },
      }),
    ]);
    return word;
  }

  async findAll(query: QueryWordDto) {
    const { page, limit } = query;
    const where: Prisma.WordWhereInput = {
      dictionaryId: query.dictionaryId,
      partOfSpeechId: query.partOfSpeechId,
      normalizedValue: query.search ? { contains: query.search.trim().toLowerCase() } : undefined,
      meanings: query.domainId ? { some: { domains: { some: { domainId: query.domainId } } } } : undefined,
    };
    const [data, total] = await this.db.$transaction([
      this.db.word.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: query.sort === 'newest' ? { createdAt: 'desc' } : { id: 'asc' },
      }),
      this.db.word.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.word.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Word not found');
    }
    return item;
  }

  async findFull(id: number) {
    const word = await this.db.word.findUnique({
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
    return this.db.word.update({
      where: { id },
      data: {
        ...dto,
        normalizedValue: dto.value ? dto.value.trim().toLowerCase() : undefined,
      },
    });
  }

  async remove(id: number) {
    const word = await this.findOne(id);
    const [deleted] = await this.db.$transaction([
      this.db.word.delete({ where: { id } }),
      this.db.dictionary.update({
        where: { id: word.dictionaryId },
        data: { wordCount: { decrement: 1 } },
      }),
    ]);
    return deleted;
  }
}
