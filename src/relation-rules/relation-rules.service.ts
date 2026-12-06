import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRelationRuleDto } from './dto/create-relation-rule.dto';
import { UpdateRelationRuleDto } from './dto/update-relation-rule.dto';

@Injectable()
export class RelationRulesService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateRelationRuleDto) {
    return this.prisma.relationRule.create({ data: dto });
  }

  findAll() {
    return this.prisma.relationRule.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.relationRule.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Relation Rule not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateRelationRuleDto) {
    await this.findOne(id);
    return this.prisma.relationRule.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.relationRule.delete({ where: { id } });
  }
}
