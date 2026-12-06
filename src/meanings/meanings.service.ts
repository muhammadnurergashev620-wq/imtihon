import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMeaningDto } from './dto/create-meaning.dto';
import { UpdateMeaningDto } from './dto/update-meaning.dto';

@Injectable()
export class MeaningsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateMeaningDto) {
    return this.prisma.meaning.create({
      data: { ...dto, normalizedValue: dto.value.trim().toLowerCase() },
    });
  }

  findAll() {
    return this.prisma.meaning.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.meaning.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Meaning not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateMeaningDto) {
    await this.findOne(id);
    return this.prisma.meaning.update({
      where: { id },
      data: {
        ...dto,
        normalizedValue: dto.value ? dto.value.trim().toLowerCase() : undefined,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.meaning.delete({ where: { id } });
  }

  async findProperties(id: number) {
    await this.findOne(id);
    return this.prisma.meaningProperty.findMany({ where: { meaningId: id } });
  }

  async addProperty(id: number, propertyId: number) {
    await this.findOne(id);
    return this.prisma.meaningProperty.upsert({
      where: { meaningId_propertyId: { meaningId: id, propertyId } },
      create: { meaningId: id, propertyId },
      update: {},
    });
  }

  removeProperty(id: number, propertyId: number) {
    return this.prisma.meaningProperty.delete({
      where: { meaningId_propertyId: { meaningId: id, propertyId } },
    });
  }

  async findDomains(id: number) {
    await this.findOne(id);
    return this.prisma.meaningDomain.findMany({ where: { meaningId: id } });
  }

  async addDomain(id: number, domainId: number) {
    await this.findOne(id);
    return this.prisma.meaningDomain.upsert({
      where: { meaningId_domainId: { meaningId: id, domainId } },
      create: { meaningId: id, domainId },
      update: {},
    });
  }

  removeDomain(id: number, domainId: number) {
    return this.prisma.meaningDomain.delete({
      where: { meaningId_domainId: { meaningId: id, domainId } },
    });
  }
}
