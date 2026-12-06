import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { CreatePhoneNumberDto } from './dto/create-phone-number.dto';
import { QueryPhoneNumberDto } from './dto/query-phone-number.dto';
import { UpdatePhoneNumberDto } from './dto/update-phone-number.dto';

@Injectable()
export class PhoneNumbersService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreatePhoneNumberDto) {
    return this.db.phoneNumber.create({ data: dto });
  }

  async findAll(query: QueryPhoneNumberDto) {
    const { page, limit } = query;
    const where = {
      userId: query.userId,
    };
    const [data, total] = await this.db.$transaction([
      this.db.phoneNumber.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.db.phoneNumber.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: number) {
    const item = await this.db.phoneNumber.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Phone Number not found');
    }
    return item;
  }

  async update(id: number, dto: UpdatePhoneNumberDto) {
    await this.findOne(id);
    return this.db.phoneNumber.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.phoneNumber.delete({ where: { id } });
  }
}
