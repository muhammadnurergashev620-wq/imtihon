import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { Crypt } from '../../infrastructure/lib/Crypt';
import { CreateUserDto } from './dto/create-user.dto';
import { QueryUserDto } from './dto/query-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly db: PrismaService) {}

  async create(dto: CreateUserDto) {
    const exists = await this.db.user.findUnique({ where: { username: dto.username } });
    if (exists) {
      throw new ConflictException('Username is already taken');
    }
    return this.db.user.create({
      data: {
        ...dto,
        birthDate: new Date(dto.birthDate),
        password: await Crypt.hash(dto.password),
      },
    });
  }

  async findAll(query: QueryUserDto) {
    const { page, limit } = query;
    const where = { role: query.role };
    const [data, total] = await this.db.$transaction([
      this.db.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.user.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const user = await this.db.user.findUnique({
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
    return this.db.user.update({
      where: { id },
      data: {
        ...dto,
        birthDate: dto.birthDate ? new Date(dto.birthDate) : undefined,
        password: dto.password ? await Crypt.hash(dto.password) : undefined,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.user.delete({ where: { id } });
  }

  async findRoles(userId: number) {
    await this.findOne(userId);
    return this.db.userRole.findMany({ where: { userId }, include: { role: true } });
  }

  async addRole(userId: number, roleId: number) {
    await this.findOne(userId);
    return this.db.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      create: { userId, roleId },
      update: {},
    });
  }

  removeRole(userId: number, roleId: number) {
    return this.db.userRole.delete({ where: { userId_roleId: { userId, roleId } } });
  }

  async findPermissions(userId: number) {
    await this.findOne(userId);
    return this.db.userPermission.findMany({ where: { userId }, include: { permission: true } });
  }

  async setPermission(userId: number, permissionId: number, isAllowed: boolean) {
    await this.findOne(userId);
    return this.db.userPermission.upsert({
      where: { userId_permissionId: { userId, permissionId } },
      create: { userId, permissionId, isAllowed },
      update: { isAllowed },
    });
  }

  removePermission(userId: number, permissionId: number) {
    return this.db.userPermission.delete({
      where: { userId_permissionId: { userId, permissionId } },
    });
  }
}
