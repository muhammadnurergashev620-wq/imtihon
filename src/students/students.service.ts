import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';

@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateStudentDto) {
    return this.prisma.student.create({ data: dto });
  }

  findAll() {
    return this.prisma.student.findMany({ orderBy: { userId: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.student.findUnique({ where: { userId: id } });
    if (!item) {
      throw new NotFoundException('Student not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateStudentDto) {
    await this.findOne(id);
    return this.prisma.student.update({ where: { userId: id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.student.delete({ where: { userId: id } });
  }
}
