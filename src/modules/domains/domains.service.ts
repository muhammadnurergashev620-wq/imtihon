import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateDomainDto } from './dto/create-domain.dto';
import { QueryDomainDto } from './dto/query-domain.dto';
import { UpdateDomainDto } from './dto/update-domain.dto';

@Injectable()
export class DomainsService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreateDomainDto) {
    return this.db.domain.create({ data: dto });
  }

  async findAll(query: QueryDomainDto) {
    const { page, limit } = query;
    const where = {
      languageId: query.languageId,
      parentId: query.parentId,
    };
    const [data, total] = await this.db.$transaction([
      this.db.domain.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.domain.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.domain.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Domain not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateDomainDto) {
    await this.findOne(id);
    return this.db.domain.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.domain.delete({ where: { id } });
  }
}
