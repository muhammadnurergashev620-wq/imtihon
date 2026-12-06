import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDictionaryDto } from './dto/create-dictionary.dto';
import { UpdateDictionaryDto } from './dto/update-dictionary.dto';

@Injectable()
export class DictionariesService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateDictionaryDto) {
    return this.prisma.dictionary.create({ data: dto });
  }

  findAll() {
    return this.prisma.dictionary.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.dictionary.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Dictionary not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateDictionaryDto) {
    await this.findOne(id);
    return this.prisma.dictionary.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.dictionary.delete({ where: { id } });
  }
}
