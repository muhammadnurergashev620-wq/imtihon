import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateTeacherDto } from './dto/create-teacher.dto';
import { QueryTeacherDto } from './dto/query-teacher.dto';
import { UpdateTeacherDto } from './dto/update-teacher.dto';

@Injectable()
export class TeachersService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreateTeacherDto) {
    return this.db.teacher.create({ data: dto });
  }

  async findAll(query: QueryTeacherDto) {
    const { page, limit } = query;
    const [data, total] = await this.db.$transaction([
      this.db.teacher.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { userId: 'asc' },
      }),
      this.db.teacher.count(),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.teacher.findUnique({ where: { userId: id } });
    if (!item) {
      throw new NotFoundException('Teacher not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateTeacherDto) {
    await this.findOne(id);
    return this.db.teacher.update({ where: { userId: id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.teacher.delete({ where: { userId: id } });
  }
}
