import { Injectable, NotFoundException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    return this.prisma.user.create({
      data: {
        ...dto,
        birthDate: new Date(dto.birthDate),
        password: await argon2.hash(dto.password),
      },
    });
  }

  findAll() {
    return this.prisma.user.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { phoneNumbers: true, student: true, teacher: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async update(id: number, dto: UpdateUserDto) {
    await this.findOne(id);
    return this.prisma.user.update({
      where: { id },
      data: {
        ...dto,
        birthDate: dto.birthDate ? new Date(dto.birthDate) : undefined,
        password: dto.password ? await argon2.hash(dto.password) : undefined,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.user.delete({ where: { id } });
  }

  async findRoles(userId: number) {
    await this.findOne(userId);
    return this.prisma.userRole.findMany({ where: { userId }, include: { role: true } });
  }

  async addRole(userId: number, roleId: number) {
    await this.findOne(userId);
    return this.prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      create: { userId, roleId },
      update: {},
    });
  }

  removeRole(userId: number, roleId: number) {
    return this.prisma.userRole.delete({ where: { userId_roleId: { userId, roleId } } });
  }

  async findPermissions(userId: number) {
    await this.findOne(userId);
    return this.prisma.userPermission.findMany({
      where: { userId },
      include: { permission: true },
    });
  }

  async setPermission(userId: number, permissionId: number, isAllowed: boolean) {
    await this.findOne(userId);
    return this.prisma.userPermission.upsert({
      where: { userId_permissionId: { userId, permissionId } },
      create: { userId, permissionId, isAllowed },
      update: { isAllowed },
    });
  }

  removePermission(userId: number, permissionId: number) {
    return this.prisma.userPermission.delete({
      where: { userId_permissionId: { userId, permissionId } },
    });
  }
}
