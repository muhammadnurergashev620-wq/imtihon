import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { adminCenterId } from '../../common/access/center-scope';
import { RequestUser } from '../../common/decorator/current-user.decorator';
import { Roles } from '../../common/enum';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateCenterDto } from './dto/create-center.dto';
import { QueryCenterDto } from './dto/query-center.dto';
import { UpdateCenterDto } from './dto/update-center.dto';

@Injectable()
export class CentersService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreateCenterDto) {
    return this.db.learningCenter.create({ data: dto });
  }

  /** SUPERADMIN sees every center, an ADMIN only their own one. */
  async findAll(actor: RequestUser, query: QueryCenterDto) {
    const { page, limit } = query;
    const where: Prisma.LearningCenterWhereInput = {
      id: adminCenterId(actor),
      name: query.search ? { contains: query.search, mode: 'insensitive' } : undefined,
    };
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
    }));
    return { data, total };
  }

  async findOne(id: number) {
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
    };
  }

  async update(id: number, dto: UpdateCenterDto) {
    await this.findOne(id);
    return this.db.learningCenter.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    const users = await this.db.user.count({ where: { centerId: id } });
    if (users > 0) {
      throw new ConflictException(
        'This center has users. Remove them first or make the center inactive.',
      );
    }
    return this.db.learningCenter.delete({ where: { id } });
  }

  async findMembers(id: number, role: Roles, query: QueryCenterDto) {
    await this.findOne(id);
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
