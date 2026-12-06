import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLanguageDto } from './dto/create-language.dto';
import { UpdateLanguageDto } from './dto/update-language.dto';

@Injectable()
export class LanguagesService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateLanguageDto) {
    return this.prisma.language.create({ data: dto });
  }

  findAll() {
    return this.prisma.language.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.language.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Language not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateLanguageDto) {
    await this.findOne(id);
    return this.prisma.language.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.language.delete({ where: { id } });
  }
}
