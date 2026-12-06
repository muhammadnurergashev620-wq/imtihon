import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SearchQueryDto } from './dto/search-query.dto';

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: SearchQueryDto) {
    const text = query.q.trim().toLowerCase();

    const words = await this.prisma.word.findMany({
      where: {
        normalizedValue: { contains: text },
        dictionaryId: query.dictionaryId,
      },
      take: 20,
    });

    const translations = await this.prisma.translation.findMany({
      where: {
        normalizedValue: { contains: text },
        dictionaryId: query.dictionaryId,
      },
      include: { word: true },
      take: 20,
    });

    return { words, translations };
  }
}
