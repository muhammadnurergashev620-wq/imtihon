import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { QueryProgressDto } from './dto/query-progress.dto';
import { UpdateProgressDto } from './dto/update-progress.dto';

@Injectable()
export class ProgressService {
  constructor(private readonly db: PrismaService) {}

  async findAll(userId: number, query: QueryProgressDto) {
    const { page, limit } = query;
    const where = { userId, status: query.status };
    const [data, total] = await this.db.$transaction([
      this.db.userWordProgress.findMany({
        where,
        include: { word: true },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.db.userWordProgress.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(userId: number, wordId: number) {
    const progress = await this.db.userWordProgress.findUnique({
      where: { userId_wordId: { userId, wordId } },
      include: { word: true },
    });
    if (!progress) {
      throw new NotFoundException('Progress not found');
    }
    return progress;
  }

  update(userId: number, wordId: number, dto: UpdateProgressDto) {
    return this.db.userWordProgress.upsert({
      where: { userId_wordId: { userId, wordId } },
      create: { userId, wordId, status: dto.status },
      update: { status: dto.status },
    });
  }

  async remove(userId: number, wordId: number) {
    await this.findOne(userId, wordId);
    return this.db.userWordProgress.delete({
      where: { userId_wordId: { userId, wordId } },
    });
  }
}
