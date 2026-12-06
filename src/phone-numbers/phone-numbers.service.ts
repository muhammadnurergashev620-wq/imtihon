import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePhoneNumberDto } from './dto/create-phone-number.dto';
import { UpdatePhoneNumberDto } from './dto/update-phone-number.dto';

@Injectable()
export class PhoneNumbersService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreatePhoneNumberDto) {
    return this.prisma.phoneNumber.create({ data: dto });
  }

  findAll() {
    return this.prisma.phoneNumber.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const item = await this.prisma.phoneNumber.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Phone Number not found');
    }
    return item;
  }

  async update(id: number, dto: UpdatePhoneNumberDto) {
    await this.findOne(id);
    return this.prisma.phoneNumber.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.phoneNumber.delete({ where: { id } });
  }
}
