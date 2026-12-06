import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { QueryStudentDto } from './dto/query-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';

@Injectable()
export class StudentsService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreateStudentDto) {
    return this.db.student.create({ data: dto });
  }

  async findAll(query: QueryStudentDto) {
    const { page, limit } = query;
    const [data, total] = await this.db.$transaction([
      this.db.student.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { userId: 'asc' },
      }),
      this.db.student.count(),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.student.findUnique({ where: { userId: id } });
    if (!item) {
      throw new NotFoundException('Student not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateStudentDto) {
    await this.findOne(id);
    return this.db.student.update({ where: { userId: id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.student.delete({ where: { userId: id } });
  }
}
