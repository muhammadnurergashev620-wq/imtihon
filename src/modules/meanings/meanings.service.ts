import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateMeaningDto } from './dto/create-meaning.dto';
import { QueryMeaningDto } from './dto/query-meaning.dto';
import { UpdateMeaningDto } from './dto/update-meaning.dto';

@Injectable()
export class MeaningsService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreateMeaningDto) {
    return this.db.meaning.create({
      data: { ...dto, normalizedValue: dto.value.trim().toLowerCase() },
    });
  }

  async findAll(query: QueryMeaningDto) {
    const { page, limit } = query;
    const where = {
      wordId: query.wordId,
    };
    const [data, total] = await this.db.$transaction([
      this.db.meaning.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.meaning.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.meaning.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Meaning not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateMeaningDto) {
    await this.findOne(id);
    return this.db.meaning.update({
      where: { id },
      data: {
        ...dto,
        normalizedValue: dto.value ? dto.value.trim().toLowerCase() : undefined,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.meaning.delete({ where: { id } });
  }

  async findProperties(id: number) {
    await this.findOne(id);
    return this.db.meaningProperty.findMany({
      where: { meaningId: id },
      include: { property: true },
    });
  }

  async addProperty(id: number, propertyId: number) {
    await this.findOne(id);
    return this.db.meaningProperty.upsert({
      where: { meaningId_propertyId: { meaningId: id, propertyId: propertyId } },
      create: { meaningId: id, propertyId: propertyId },
      update: {},
    });
  }

  removeProperty(id: number, propertyId: number) {
    return this.db.meaningProperty.delete({
      where: { meaningId_propertyId: { meaningId: id, propertyId: propertyId } },
    });
  }

  async findDomains(id: number) {
    await this.findOne(id);
    return this.db.meaningDomain.findMany({ where: { meaningId: id }, include: { domain: true } });
  }

  async addDomain(id: number, domainId: number) {
    await this.findOne(id);
    return this.db.meaningDomain.upsert({
      where: { meaningId_domainId: { meaningId: id, domainId: domainId } },
      create: { meaningId: id, domainId: domainId },
      update: {},
    });
  }

  removeDomain(id: number, domainId: number) {
    return this.db.meaningDomain.delete({
      where: { meaningId_domainId: { meaningId: id, domainId: domainId } },
    });
  }
}
