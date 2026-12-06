import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateExampleDto } from './dto/create-example.dto';
import { UpdateExampleDto } from './dto/update-example.dto';

@Injectable()
export class ExamplesService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateExampleDto) {
    return this.prisma.example.create({ data: dto });
  }

  findAll() {
    return this.prisma.example.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.example.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Example not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateExampleDto) {
    await this.findOne(id);
    return this.prisma.example.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.example.delete({ where: { id } });
  }
}
