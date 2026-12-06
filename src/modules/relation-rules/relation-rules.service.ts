import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateRelationRuleDto } from './dto/create-relation-rule.dto';
import { QueryRelationRuleDto } from './dto/query-relation-rule.dto';
import { UpdateRelationRuleDto } from './dto/update-relation-rule.dto';

@Injectable()
export class RelationRulesService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreateRelationRuleDto) {
    return this.db.relationRule.create({ data: dto });
  }

  async findAll(query: QueryRelationRuleDto) {
    const { page, limit } = query;
    const where = {
      languageId: query.languageId,
    };
    const [data, total] = await this.db.$transaction([
      this.db.relationRule.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.relationRule.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.relationRule.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Relation Rule not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateRelationRuleDto) {
    await this.findOne(id);
    return this.db.relationRule.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.relationRule.delete({ where: { id } });
  }
}
