import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePronunciationDto } from './dto/create-pronunciation.dto';
import { UpdatePronunciationDto } from './dto/update-pronunciation.dto';

@Injectable()
export class PronunciationsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreatePronunciationDto) {
    return this.prisma.pronunciation.create({ data: dto });
  }

  findAll() {
    return this.prisma.pronunciation.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.pronunciation.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Pronunciation not found');
    }
    return item;
  }

  async update(id: number, dto: UpdatePronunciationDto) {
    await this.findOne(id);
    return this.prisma.pronunciation.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.pronunciation.delete({ where: { id } });
  }
}
