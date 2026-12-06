import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { paginate } from '../../common/dto/pagination.dto';
import { applyOrder, nextPosition } from '../../common/utils/position';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreatePartOfSpeechDto,
  CreatePropertyCategoryDto,
  CreatePropertyDto,
  PartOfSpeechQueryDto,
  PropertyCategoryQueryDto,
  PropertyQueryDto,
  ReorderByLanguageDto,
  ReorderPropertiesDto,
  UpdatePartOfSpeechDto,
  UpdatePropertyCategoryDto,
  UpdatePropertyDto,
} from './dto/grammar.dto';

@Injectable()
export class GrammarService {
  constructor(private readonly prisma: PrismaService) {}

  // ───────────── Parts of speech ─────────────

  listPartsOfSpeech(query: PartOfSpeechQueryDto) {
    const where: Prisma.PartOfSpeechWhereInput = query.languageId
      ? { languageId: query.languageId }
      : {};
    return paginate(
      query,
      (page) =>
        this.prisma.partOfSpeech.findMany({
          where,
          orderBy: [{ [query.sortBy]: query.order }, { id: 'asc' }],
          ...page,
        }),
      () => this.prisma.partOfSpeech.count({ where }),
    );
  }

  async getPartOfSpeech(id: number) {
    const pos = await this.prisma.partOfSpeech.findUnique({
      where: { id },
      include: { propertyCategories: { include: { propertyCategory: true } } },
    });
    if (!pos) throw new NotFoundException('Part of speech not found');
    const { propertyCategories, ...rest } = pos;
    return { ...rest, propertyCategories: propertyCategories.map((link) => link.propertyCategory) };
  }

  async createPartOfSpeech(dto: CreatePartOfSpeechDto) {
    await this.assertLanguageExists(dto.languageId);
    return this.prisma.$transaction(async (tx) => {
      const position = await nextPosition(() =>
        tx.partOfSpeech.aggregate({
          where: { languageId: dto.languageId },
          _max: { position: true },
        }),
      );
      return tx.partOfSpeech.create({ data: { ...dto, position } });
    });
  }

  updatePartOfSpeech(id: number, dto: UpdatePartOfSpeechDto) {
    return this.prisma.partOfSpeech.update({ where: { id }, data: dto });
  }

  /** Restricted: parts of speech used by words cannot be deleted (409). */
  async deletePartOfSpeech(id: number): Promise<void> {
    await this.prisma.partOfSpeech.delete({ where: { id } });
  }

  reorderPartsOfSpeech(dto: ReorderByLanguageDto) {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.partOfSpeech.findMany({
        where: { languageId: dto.languageId },
        select: { id: true, position: true },
      });
      await applyOrder(current, dto.ids, (id, position) =>
        tx.partOfSpeech.update({ where: { id }, data: { position } }),
      );
      return tx.partOfSpeech.findMany({
        where: { languageId: dto.languageId },
        orderBy: { position: 'asc' },
      });
    });
  }

  /** Links a property category to a part of speech; both must share a language. */
  async linkPropertyCategory(partOfSpeechId: number, propertyCategoryId: number): Promise<void> {
    const [pos, category] = await Promise.all([
      this.prisma.partOfSpeech.findUnique({ where: { id: partOfSpeechId } }),
      this.prisma.propertyCategory.findUnique({ where: { id: propertyCategoryId } }),
    ]);
    if (!pos) throw new NotFoundException('Part of speech not found');
    if (!category) throw new NotFoundException('Property category not found');
    if (pos.languageId !== category.languageId) {
      throw new BadRequestException(
        'Part of speech and property category belong to different languages',
      );
    }
    await this.prisma.posPropertyCategory.upsert({
      where: { partOfSpeechId_propertyCategoryId: { partOfSpeechId, propertyCategoryId } },
      create: { partOfSpeechId, propertyCategoryId },
      update: {},
    });
  }

  /** Unlinking is refused while meanings of this POS still carry properties of the category (rule 5). */
  async unlinkPropertyCategory(partOfSpeechId: number, propertyCategoryId: number): Promise<void> {
    const inUse = await this.prisma.meaningProperty.count({
      where: {
        property: { categoryId: propertyCategoryId },
        meaning: { word: { partOfSpeechId } },
      },
    });
    if (inUse > 0) {
      throw new ConflictException(
        `${inUse} meaning(s) of this part of speech use properties of this category`,
      );
    }
    await this.prisma.posPropertyCategory.delete({
      where: { partOfSpeechId_propertyCategoryId: { partOfSpeechId, propertyCategoryId } },
    });
  }

  // ───────────── Property categories ─────────────

  listPropertyCategories(query: PropertyCategoryQueryDto) {
    const where: Prisma.PropertyCategoryWhereInput = {
      ...(query.languageId ? { languageId: query.languageId } : {}),
      ...(query.partOfSpeechId
        ? { partsOfSpeech: { some: { partOfSpeechId: query.partOfSpeechId } } }
        : {}),
    };
    return paginate(
      query,
      (page) =>
        this.prisma.propertyCategory.findMany({
          where,
          orderBy: [{ [query.sortBy]: query.order }, { id: 'asc' }],
          ...page,
        }),
      () => this.prisma.propertyCategory.count({ where }),
    );
  }

  async getPropertyCategory(id: number) {
    const category = await this.prisma.propertyCategory.findUnique({
      where: { id },
      include: { properties: { orderBy: { position: 'asc' } } },
    });
    if (!category) throw new NotFoundException('Property category not found');
    return category;
  }

  async createPropertyCategory(dto: CreatePropertyCategoryDto) {
    await this.assertLanguageExists(dto.languageId);
    return this.prisma.$transaction(async (tx) => {
      const position = await nextPosition(() =>
        tx.propertyCategory.aggregate({
          where: { languageId: dto.languageId },
          _max: { position: true },
        }),
      );
      return tx.propertyCategory.create({
        data: { ...dto, isMutuallyExclusive: dto.isMutuallyExclusive ?? false, position },
      });
    });
  }

  async updatePropertyCategory(id: number, dto: UpdatePropertyCategoryDto) {
    if (dto.isMutuallyExclusive) {
      // Switching to exclusive must not leave meanings with two properties of this category.
      const violations = await this.prisma.$queryRaw<Array<{ meaning_id: number }>>`
        SELECT mp.meaning_id
        FROM meaning_properties mp
        JOIN properties p ON p.id = mp.property_id
        WHERE p.category_id = ${id}
        GROUP BY mp.meaning_id
        HAVING count(*) > 1
        LIMIT 10`;
      if (violations.length > 0) {
        throw new ConflictException({
          message: 'Some meanings already have several properties of this category',
          details: { meaningIds: violations.map((v) => v.meaning_id) },
        });
      }
    }
    return this.prisma.propertyCategory.update({ where: { id }, data: dto });
  }

  /** Restricted: a category that still has properties cannot be deleted (409). */
  async deletePropertyCategory(id: number): Promise<void> {
    await this.prisma.propertyCategory.delete({ where: { id } });
  }

  reorderPropertyCategories(dto: ReorderByLanguageDto) {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.propertyCategory.findMany({
        where: { languageId: dto.languageId },
        select: { id: true, position: true },
      });
      await applyOrder(current, dto.ids, (id, position) =>
        tx.propertyCategory.update({ where: { id }, data: { position } }),
      );
      return tx.propertyCategory.findMany({
        where: { languageId: dto.languageId },
        orderBy: { position: 'asc' },
      });
    });
  }

  // ───────────── Properties ─────────────

  listProperties(query: PropertyQueryDto) {
    const where: Prisma.PropertyWhereInput = query.categoryId
      ? { categoryId: query.categoryId }
      : {};
    return paginate(
      query,
      (page) =>
        this.prisma.property.findMany({
          where,
          orderBy: [{ [query.sortBy]: query.order }, { id: 'asc' }],
          ...page,
        }),
      () => this.prisma.property.count({ where }),
    );
  }

  async getProperty(id: number) {
    const property = await this.prisma.property.findUnique({ where: { id } });
    if (!property) throw new NotFoundException('Property not found');
    return property;
  }

  async createProperty(dto: CreatePropertyDto) {
    if (!(await this.prisma.propertyCategory.count({ where: { id: dto.categoryId } }))) {
      throw new BadRequestException('Property category does not exist');
    }
    return this.prisma.$transaction(async (tx) => {
      const position = await nextPosition(() =>
        tx.property.aggregate({ where: { categoryId: dto.categoryId }, _max: { position: true } }),
      );
      return tx.property.create({ data: { ...dto, position } });
    });
  }

  updateProperty(id: number, dto: UpdatePropertyDto) {
    return this.prisma.property.update({ where: { id }, data: dto });
  }

  /** Deleting a property also removes it from meanings (join rows cascade). */
  async deleteProperty(id: number): Promise<void> {
    await this.prisma.property.delete({ where: { id } });
  }

  reorderProperties(dto: ReorderPropertiesDto) {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.property.findMany({
        where: { categoryId: dto.categoryId },
        select: { id: true, position: true },
      });
      await applyOrder(current, dto.ids, (id, position) =>
        tx.property.update({ where: { id }, data: { position } }),
      );
      return tx.property.findMany({
        where: { categoryId: dto.categoryId },
        orderBy: { position: 'asc' },
      });
    });
  }

  private async assertLanguageExists(languageId: number): Promise<void> {
    if (!(await this.prisma.language.count({ where: { id: languageId } }))) {
      throw new BadRequestException('Language does not exist');
    }
  }
}
