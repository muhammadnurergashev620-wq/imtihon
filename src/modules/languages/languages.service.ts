import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { paginate } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateLanguageDto, LanguageQueryDto, UpdateLanguageDto } from './dto/language.dto';

@Injectable()
export class LanguagesService {
  constructor(private readonly prisma: PrismaService) {}

  list(query: LanguageQueryDto) {
    const where: Prisma.LanguageWhereInput = query.search
      ? {
          OR: (['title', 'nativeTitle', 'shortCode'] as const).map((field) => ({
            [field]: { contains: query.search, mode: 'insensitive' as const },
          })),
        }
      : {};
    return paginate(
      query,
      (page) =>
        this.prisma.language.findMany({ where, orderBy: { [query.sortBy]: query.order }, ...page }),
      () => this.prisma.language.count({ where }),
    );
  }

  async get(id: number) {
    const language = await this.prisma.language.findUnique({ where: { id } });
    if (!language) throw new NotFoundException('Language not found');
    return language;
  }

  create(dto: CreateLanguageDto) {
    return this.prisma.language.create({ data: { ...dto, isRtl: dto.isRtl ?? false } });
  }

  update(id: number, dto: UpdateLanguageDto) {
    return this.prisma.language.update({ where: { id }, data: dto });
  }

  /** Restricted by FKs: a language used by dictionaries or grammar cannot be deleted (409). */
  async delete(id: number): Promise<void> {
    await this.prisma.language.delete({ where: { id } });
  }
}
