import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTeacherDto } from './dto/create-teacher.dto';
import { UpdateTeacherDto } from './dto/update-teacher.dto';

@Injectable()
export class TeachersService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateTeacherDto) {
    return this.prisma.teacher.create({ data: dto });
  }

  findAll() {
    return this.prisma.teacher.findMany({ orderBy: { userId: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.teacher.findUnique({ where: { userId: id } });
    if (!item) {
      throw new NotFoundException('Teacher not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateTeacherDto) {
    await this.findOne(id);
    return this.prisma.teacher.update({ where: { userId: id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.teacher.delete({ where: { userId: id } });
  }
}
