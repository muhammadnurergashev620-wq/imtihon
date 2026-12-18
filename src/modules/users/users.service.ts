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

@Injectable()
export class UsersService {
  constructor(private readonly db: PrismaService) {}

  async create(actor: RequestUser, dto: CreateUserDto) {
    const role = dto.role ?? Roles.STUDENT;
    const centerId = dto.centerId ?? null;
    this.checkCanSetRole(actor, role);
    if (role === Roles.ADMIN) {
      await this.checkAdminCenter(centerId);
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
      where: { id },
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

    if (dto.role) {
      this.checkCanSetRole(actor, dto.role);
    }
    const isAdmin = (dto.role ?? user.role) === Roles.ADMIN;
    if (isAdmin && dto.centerId !== undefined && actor.role !== Roles.SUPERADMIN) {
      throw new ForbiddenException('Only a super admin can attach an admin to a learning center');
    }
    if (isAdmin && (dto.role !== undefined || dto.centerId !== undefined)) {
      await this.checkAdminCenter(dto.centerId !== undefined ? dto.centerId : user.centerId);
    }

    return this.db.user.update({
      where: { id },
      data: {
        ...dto,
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

  private checkCanSetRole(actor: RequestUser, role: Roles) {
    if (role === Roles.ADMIN && actor.role !== Roles.SUPERADMIN) {
      throw new ForbiddenException('Only a super admin can create admins');
    }
  }

  /** An ADMIN always belongs to one learning center: its statistics are all the admin sees. */
  private async checkAdminCenter(centerId: number | null | undefined) {
    if (!centerId) {
      throw new BadRequestException('Choose a learning center for the admin');
    }
    const center = await this.db.learningCenter.findUnique({ where: { id: centerId } });
    if (!center) {
      throw new BadRequestException('Learning center not found');
    }
  }

  private checkCanChange(actor: RequestUser, targetRole: string) {
    if (targetRole === String(Roles.SUPERADMIN) && actor.role !== Roles.SUPERADMIN) {
      throw new ForbiddenException('Only a super admin can change a super admin');
    }
    if (targetRole === String(Roles.ADMIN) && actor.role !== Roles.SUPERADMIN) {
      throw new ForbiddenException('Only a super admin can change an admin');
    }
  }
}
