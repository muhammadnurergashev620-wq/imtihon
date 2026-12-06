import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePropertyCategoryDto } from './dto/create-property-category.dto';
import { UpdatePropertyCategoryDto } from './dto/update-property-category.dto';

@Injectable()
export class PropertyCategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreatePropertyCategoryDto) {
    return this.prisma.propertyCategory.create({ data: dto });
  }

  findAll() {
    return this.prisma.propertyCategory.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.propertyCategory.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Property Category not found');
    }
    return item;
  }

  async update(id: number, dto: UpdatePropertyCategoryDto) {
    await this.findOne(id);
    return this.prisma.propertyCategory.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.propertyCategory.delete({ where: { id } });
  }
}
