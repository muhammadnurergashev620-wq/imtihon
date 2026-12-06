import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { QueryRoleDto } from './dto/query-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Injectable()
export class RolesService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreateRoleDto) {
    return this.db.role.create({ data: dto });
  }

  async findAll(query: QueryRoleDto) {
    const { page, limit } = query;
    const [data, total] = await this.db.$transaction([
      this.db.role.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.role.count(),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.role.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Role not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateRoleDto) {
    await this.findOne(id);
    return this.db.role.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.role.delete({ where: { id } });
  }

  async findPermissions(id: number) {
    await this.findOne(id);
    return this.db.rolePermission.findMany({
      where: { roleId: id },
      include: { permission: true },
    });
  }

  async addPermission(id: number, permissionId: number) {
    await this.findOne(id);
    return this.db.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: id, permissionId: permissionId } },
      create: { roleId: id, permissionId: permissionId },
      update: {},
    });
  }

  removePermission(id: number, permissionId: number) {
    return this.db.rolePermission.delete({
      where: { roleId_permissionId: { roleId: id, permissionId: permissionId } },
    });
  }
}
