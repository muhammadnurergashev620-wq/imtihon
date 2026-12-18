import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { RequestUser } from '../../common/decorator/current-user.decorator';
import { Roles } from '../../common/enum';
import { PrismaService } from '../../config/database/prisma.service';
import { Crypt } from '../../infrastructure/lib/Crypt';
import { CreateUserDto } from './dto/create-user.dto';
import { QueryUserDto } from './dto/query-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

const CENTER_ROLES = [Roles.TEACHER, Roles.STUDENT];

@Injectable()
export class UsersService {
  constructor(private readonly db: PrismaService) {}

  async create(actor: RequestUser, dto: CreateUserDto) {
    const role = dto.role ?? Roles.STUDENT;
    let centerId = dto.centerId ?? null;

    if (actor.role === Roles.CENTER_ADMIN) {
      if (!CENTER_ROLES.includes(role)) {
        throw new ForbiddenException('Center admin can create only teachers and students');
      }
      centerId = actor.centerId;
    }
    if (role === Roles.CENTER_ADMIN && !centerId) {
      throw new BadRequestException('centerId is required for a center admin');
    }

    const exists = await this.db.user.findUnique({ where: { username: dto.username } });
    if (exists) {
      throw new ConflictException('Username is already taken');
    }

    return this.db.user.create({
      data: {
        ...dto,
        role,
        centerId,
        birthDate: new Date(dto.birthDate),
        password: await Crypt.hash(dto.password),
        student: role === Roles.STUDENT ? { create: { rating: 0 } } : undefined,
        teacher:
          role === Roles.TEACHER
            ? { create: { yearsOfExperience: 0, isHeadTeacher: false } }
            : undefined,
      },
    });
  }

  async findAll(actor: RequestUser, query: QueryUserDto) {
    const { page, limit } = query;
    const where: Prisma.UserWhereInput = {
      role: query.role,
      centerId: query.centerId,
      ...this.scope(actor),
    };
    if (query.search) {
      where.OR = [
        { username: { contains: query.search, mode: 'insensitive' } },
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    const [data, total] = await this.db.$transaction([
      this.db.user.findMany({
        where,
        include: { center: { select: { id: true, name: true } } },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.user.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(actor: RequestUser, id: number) {
    const user = await this.db.user.findFirst({
      where: { id, ...this.scope(actor) },
      include: { phoneNumbers: true, student: true, teacher: true, center: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async update(actor: RequestUser, id: number, dto: UpdateUserDto) {
    const user = await this.findOne(actor, id);
    this.checkCanChange(actor, user.role);

    let centerId = dto.centerId;
    if (actor.role === Roles.CENTER_ADMIN) {
      if (dto.role && !CENTER_ROLES.includes(dto.role)) {
        throw new ForbiddenException('Center admin can set only teacher or student role');
      }
      centerId = undefined;
    }

    return this.db.user.update({
      where: { id },
      data: {
        ...dto,
        centerId,
        birthDate: dto.birthDate ? new Date(dto.birthDate) : undefined,
        password: dto.password ? await Crypt.hash(dto.password) : undefined,
      },
    });
  }

  async setActive(actor: RequestUser, id: number, isActive: boolean) {
    const user = await this.findOne(actor, id);
    this.checkCanChange(actor, user.role);
    if (id === actor.sub) {
      throw new BadRequestException('You cannot block yourself');
    }
    return this.db.user.update({ where: { id }, data: { isActive } });
  }

  async resetPassword(actor: RequestUser, id: number, newPassword: string) {
    const user = await this.findOne(actor, id);
    this.checkCanChange(actor, user.role);
    await this.db.user.update({
      where: { id },
      data: { password: await Crypt.hash(newPassword) },
    });
    return { message: 'Password reset' };
  }

  async remove(actor: RequestUser, id: number) {
    const user = await this.findOne(actor, id);
    this.checkCanChange(actor, user.role);
    if (id === actor.sub) {
      throw new BadRequestException('You cannot delete yourself');
    }
    return this.db.user.delete({ where: { id } });
  }

  async findRoles(actor: RequestUser, userId: number) {
    await this.findOne(actor, userId);
    return this.db.userRole.findMany({ where: { userId }, include: { role: true } });
  }

  async addRole(actor: RequestUser, userId: number, roleId: number) {
    await this.findOne(actor, userId);
    return this.db.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      create: { userId, roleId },
      update: {},
    });
  }

  removeRole(userId: number, roleId: number) {
    return this.db.userRole.delete({ where: { userId_roleId: { userId, roleId } } });
  }

  async findPermissions(actor: RequestUser, userId: number) {
    await this.findOne(actor, userId);
    return this.db.userPermission.findMany({ where: { userId }, include: { permission: true } });
  }

  async setPermission(actor: RequestUser, userId: number, permissionId: number, isAllowed: boolean) {
    await this.findOne(actor, userId);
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

  private scope(actor: RequestUser): Prisma.UserWhereInput {
    if (actor.role === Roles.CENTER_ADMIN) {
      return { centerId: actor.centerId ?? -1, role: { in: CENTER_ROLES } };
    }
    return {};
  }

  private checkCanChange(actor: RequestUser, targetRole: string) {
    if (targetRole === String(Roles.SUPERADMIN) && actor.role !== Roles.SUPERADMIN) {
      throw new ForbiddenException('Only a super admin can change a super admin');
    }
  }
}
