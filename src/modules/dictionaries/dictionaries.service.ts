import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { paginate } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateDictionaryDto, DictionaryQueryDto, UpdateDictionaryDto } from './dto/dictionary.dto';
import { canSeeInactive, findVisibleDictionary } from './dictionary-access';

const detailInclude = {
  sourceLanguage: true,
  targetLanguage: true,
} satisfies Prisma.DictionaryInclude;

@Injectable()
export class DictionariesService {
  constructor(private readonly prisma: PrismaService) {}

  list(user: AuthUser, query: DictionaryQueryDto) {
    const where: Prisma.DictionaryWhereInput = {
      ...(query.search ? { title: { contains: query.search, mode: 'insensitive' } } : {}),
      ...(query.sourceLanguageId ? { sourceLanguageId: query.sourceLanguageId } : {}),
      ...(query.targetLanguageId ? { targetLanguageId: query.targetLanguageId } : {}),
      ...(canSeeInactive(user)
        ? query.isActive === undefined
          ? {}
          : { isActive: query.isActive }
        : { isActive: true }),
    };
    return paginate(
      query,
      (page) =>
        this.prisma.dictionary.findMany({
          where,
          orderBy: { [query.sortBy]: query.order },
          include: detailInclude,
          ...page,
        }),
      () => this.prisma.dictionary.count({ where }),
    );
  }

  async get(user: AuthUser, id: number) {
    await findVisibleDictionary(this.prisma, user, id);
    return this.prisma.dictionary.findUniqueOrThrow({ where: { id }, include: detailInclude });
  }

  /** Business rule 2: both languages must exist; source may equal target (monolingual). */
  async create(dto: CreateDictionaryDto) {
    await this.assertLanguagesExist([dto.sourceLanguageId, dto.targetLanguageId]);
    return this.prisma.dictionary.create({
      data: { ...dto, wordCount: 0, isActive: dto.isActive ?? true },
      include: detailInclude,
    });
  }

  async update(id: number, dto: UpdateDictionaryDto) {
    const current = await this.prisma.dictionary.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Dictionary not found');
    const languageIds = [dto.sourceLanguageId, dto.targetLanguageId].filter(
      (v): v is number => v !== undefined,
    );
    await this.assertLanguagesExist(languageIds);
    // Rule 3 depends on the source language: it cannot change once words exist.
    if (
      dto.sourceLanguageId !== undefined &&
      dto.sourceLanguageId !== current.sourceLanguageId &&
      (await this.prisma.word.count({ where: { dictionaryId: id } })) > 0
    ) {
      throw new ConflictException(
        'Cannot change the source language of a dictionary that contains words',
      );
    }
    return this.prisma.dictionary.update({ where: { id }, data: dto, include: detailInclude });
  }

  /** Restricted: a dictionary that contains words or word list categories cannot be deleted (409). */
  async delete(id: number): Promise<void> {
    await this.prisma.dictionary.delete({ where: { id } });
  }

  private async assertLanguagesExist(ids: number[]): Promise<void> {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return;
    const found = await this.prisma.language.count({ where: { id: { in: unique } } });
    if (found !== unique.length)
      throw new BadRequestException('Source or target language does not exist');
  }
}
