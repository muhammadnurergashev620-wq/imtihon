import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDomainDto } from './dto/create-domain.dto';
import { UpdateDomainDto } from './dto/update-domain.dto';

@Injectable()
export class DomainsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateDomainDto) {
    return this.prisma.domain.create({ data: dto });
  }

  findAll() {
    return this.prisma.domain.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.domain.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Domain not found');
    }
    return item;
  }

  async update(id: number, dto: UpdateDomainDto) {
    await this.findOne(id);
    return this.prisma.domain.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.domain.delete({ where: { id } });
  }
}
