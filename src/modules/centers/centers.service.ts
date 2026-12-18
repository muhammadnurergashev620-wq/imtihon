import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { RequestUser } from '../../common/decorator/current-user.decorator';
import { Roles } from '../../common/enum';
import { PrismaService } from '../../config/database/prisma.service';
import { Crypt } from '../../infrastructure/lib/Crypt';
import { CreateCenterAdminDto } from './dto/create-center-admin.dto';
import { CreateCenterDto } from './dto/create-center.dto';
import { QueryCenterDto } from './dto/query-center.dto';
import { UpdateCenterDto } from './dto/update-center.dto';

@Injectable()
export class CentersService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreateCenterDto) {
    return this.db.learningCenter.create({ data: dto });
  }

  async findAll(query: QueryCenterDto) {
    const { page, limit } = query;
    const where: Prisma.LearningCenterWhereInput = query.search
      ? { name: { contains: query.search, mode: 'insensitive' } }
      : {};
    const [centers, total] = await this.db.$transaction([
      this.db.learningCenter.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.learningCenter.count({ where }),
    ]);

    const counts = await this.db.user.groupBy({
      by: ['centerId', 'role'],
      where: { centerId: { in: centers.map((center) => center.id) } },
      _count: { _all: true },
    });
    const data = centers.map((center) => ({
      ...center,
      students: this.countRole(counts, center.id, Roles.STUDENT),
      teachers: this.countRole(counts, center.id, Roles.TEACHER),
      admins: this.countRole(counts, center.id, Roles.CENTER_ADMIN),
    }));
    return { data, total };
  }

  async findOne(actor: RequestUser, id: number) {
    if (actor.role === Roles.CENTER_ADMIN && actor.centerId !== id) {
      throw new NotFoundException('Center not found');
    }
    const center = await this.db.learningCenter.findUnique({ where: { id } });
    if (!center) {
      throw new NotFoundException('Center not found');
    }
    const counts = await this.db.user.groupBy({
      by: ['centerId', 'role'],
      where: { centerId: id },
      _count: { _all: true },
    });
    return {
      ...center,
      students: this.countRole(counts, id, Roles.STUDENT),
      teachers: this.countRole(counts, id, Roles.TEACHER),
      admins: this.countRole(counts, id, Roles.CENTER_ADMIN),
    };
  }

  async update(actor: RequestUser, id: number, dto: UpdateCenterDto) {
    await this.findOne(actor, id);
    const data = { ...dto };
    if (actor.role === Roles.CENTER_ADMIN) {
      delete data.isActive;
    }
    return this.db.learningCenter.update({ where: { id }, data });
  }

  async remove(actor: RequestUser, id: number) {
    await this.findOne(actor, id);
    const users = await this.db.user.count({ where: { centerId: id } });
    if (users > 0) {
      throw new ConflictException(
        'This center has users. Remove them first or make the center inactive.',
      );
    }
    return this.db.learningCenter.delete({ where: { id } });
  }

  async findAdmins(actor: RequestUser, id: number) {
    await this.findOne(actor, id);
    return this.db.user.findMany({
      where: { centerId: id, role: Roles.CENTER_ADMIN },
      orderBy: { id: 'asc' },
    });
  }

  async createAdmin(actor: RequestUser, id: number, dto: CreateCenterAdminDto) {
    await this.findOne(actor, id);
    const exists = await this.db.user.findUnique({ where: { username: dto.username } });
    if (exists) {
      throw new ConflictException('Username is already taken');
    }
    return this.db.user.create({
      data: {
        ...dto,
        birthDate: new Date(dto.birthDate),
        password: await Crypt.hash(dto.password),
        role: Roles.CENTER_ADMIN,
        centerId: id,
      },
    });
  }

  async removeAdmin(actor: RequestUser, id: number, userId: number) {
    await this.findOne(actor, id);
    const admin = await this.db.user.findFirst({
      where: { id: userId, centerId: id, role: Roles.CENTER_ADMIN },
    });
    if (!admin) {
      throw new NotFoundException('Center admin not found');
    }
    return this.db.user.delete({ where: { id: userId } });
  }

  async findMembers(actor: RequestUser, id: number, role: Roles, query: QueryCenterDto) {
    await this.findOne(actor, id);
    const { page, limit } = query;
    const where: Prisma.UserWhereInput = { centerId: id, role };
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
        include: { student: true, teacher: true },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.user.count({ where }),
    ]);
    return { data, total };
  }

  private countRole(
    counts: { centerId: number | null; role: string; _count: { _all: number } }[],
    centerId: number,
    role: string,
  ) {
    const row = counts.find((item) => item.centerId === centerId && item.role === role);
    return row ? row._count._all : 0;
  }
}
