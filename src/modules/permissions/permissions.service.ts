import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { QueryPermissionDto } from './dto/query-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';

@Injectable()
export class PermissionsService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreatePermissionDto) {
    return this.db.permission.create({ data: dto });
  }

  async findAll(query: QueryPermissionDto) {
    const { page, limit } = query;
    const [data, total] = await this.db.$transaction([
      this.db.permission.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.permission.count(),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.permission.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Permission not found');
    }
    return item;
  }

  async update(id: number, dto: UpdatePermissionDto) {
    await this.findOne(id);
    return this.db.permission.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.permission.delete({ where: { id } });
  }
}
