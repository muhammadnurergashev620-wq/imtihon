import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCollocationDto } from './dto/create-collocation.dto';
import { UpdateCollocationDto } from './dto/update-collocation.dto';

@Injectable()
export class CollocationsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateCollocationDto) {
    return this.prisma.collocation.create({
      data: { ...dto, normalizedValue: dto.value.trim().toLowerCase() },
    });
  }

  findAll() {
    return this.prisma.collocation.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.collocation.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Collocation not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateCollocationDto) {
    await this.findOne(id);
    return this.prisma.collocation.update({
      where: { id },
      data: {
        ...dto,
        normalizedValue: dto.value ? dto.value.trim().toLowerCase() : undefined,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.collocation.delete({ where: { id } });
  }
}
