import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateRoleDto) {
    return this.prisma.role.create({ data: dto });
  }

  findAll() {
    return this.prisma.role.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.role.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Role not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateRoleDto) {
    await this.findOne(id);
    return this.prisma.role.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.role.delete({ where: { id } });
  }

  async findPermissions(id: number) {
    await this.findOne(id);
    return this.prisma.rolePermission.findMany({ where: { roleId: id } });
  }

  async addPermission(id: number, permissionId: number) {
    await this.findOne(id);
    return this.prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: id, permissionId } },
      create: { roleId: id, permissionId },
      update: {},
    });
  }

  removePermission(id: number, permissionId: number) {
    return this.prisma.rolePermission.delete({
      where: { roleId_permissionId: { roleId: id, permissionId } },
    });
  }
}
