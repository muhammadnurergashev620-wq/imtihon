import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { RequestUser } from '../../common/decorator/current-user.decorator';
import { PrismaService } from '../../config/database/prisma.service';
import { categoryAccess, isListAdmin } from '../word-lists/list-access';
import { CreateWordListCategoryDto } from './dto/create-word-list-category.dto';
import { QueryWordListCategoryDto } from './dto/query-word-list-category.dto';
import { UpdateWordListCategoryDto } from './dto/update-word-list-category.dto';

@Injectable()
export class WordListCategoriesService {
  constructor(private readonly db: PrismaService) {}

  create(actor: RequestUser, dto: CreateWordListCategoryDto) {
    if (dto.isSystem) {
      this.checkAdmin(actor);
      return this.db.wordListCategory.create({ data: { ...dto, isSystem: true, userId: null } });
    }
    const { slug: _slug, cefrLevel: _cefrLevel, ...data } = dto;
    return this.db.wordListCategory.create({ data: { ...data, isSystem: false, userId: actor.sub } });
  }

  async findAll(actor: RequestUser, query: QueryWordListCategoryDto) {
    const { page, limit } = query;
    if (query.isSystem) {
      this.checkAdmin(actor);
    }
    const where: Prisma.WordListCategoryWhereInput = query.isSystem
      ? { isSystem: true, dictionaryId: query.dictionaryId }
      : { userId: actor.sub, isSystem: false, dictionaryId: query.dictionaryId };
    const [data, total] = await this.db.$transaction([
      this.db.wordListCategory.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ position: 'asc' }, { id: 'asc' }],
      }),
      this.db.wordListCategory.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(actor: RequestUser, id: number) {
    const category = await this.db.wordListCategory.findFirst({
      where: { id, ...categoryAccess(actor) },
      include: { lists: { orderBy: [{ position: 'asc' }, { id: 'asc' }] }, children: true },
    });
    if (!category) {
      throw new NotFoundException('Word list category not found');
    }
    return category;
  }

  async update(actor: RequestUser, id: number, dto: UpdateWordListCategoryDto) {
    const category = await this.findOne(actor, id);
    const data = category.isSystem ? dto : { ...dto, slug: undefined, cefrLevel: undefined };
    return this.db.wordListCategory.update({ where: { id }, data });
  }

  async remove(actor: RequestUser, id: number) {
    await this.findOne(actor, id);
    return this.db.wordListCategory.delete({ where: { id } });
  }

  private checkAdmin(actor: RequestUser) {
    if (!isListAdmin(actor)) {
      throw new ForbiddenException('Only SUPERADMIN and ADMIN can manage ready-made lists');
    }
  }
}
