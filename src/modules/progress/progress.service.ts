import { Injectable, NotFoundException } from '@nestjs/common';
import { LearningStatus } from '../../../generated/prisma/client';
import { PrismaService } from '../../config/database/prisma.service';
import { QueryProgressDto } from './dto/query-progress.dto';
import { UpdateProgressDto } from './dto/update-progress.dto';

const POINTS: Record<LearningStatus, number> = {
  new: 0,
  learning: 2,
  mastered: 10,
};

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

  async update(userId: number, wordId: number, dto: UpdateProgressDto) {
    const word = await this.db.word.findUnique({ where: { id: wordId } });
    if (!word) {
      throw new NotFoundException('Word not found');
    }
    const old = await this.db.userWordProgress.findUnique({
      where: { userId_wordId: { userId, wordId } },
    });
    if (old && old.status === dto.status) {
      return old;
    }

    const points = await this.getPoints(userId, wordId, dto.status);

    const [progress] = await this.db.$transaction([
      this.db.userWordProgress.upsert({
        where: { userId_wordId: { userId, wordId } },
        create: { userId, wordId, status: dto.status },
        update: { status: dto.status },
      }),
      this.db.studyEvent.create({
        data: { userId, wordId, fromStatus: old ? old.status : null, toStatus: dto.status },
      }),
      this.db.student.updateMany({
        where: { userId },
        data: { rating: { increment: points } },
      }),
    ]);
    return progress;
  }

  private async getPoints(userId: number, wordId: number, status: LearningStatus) {
    const points = POINTS[status];
    if (!points) {
      return 0;
    }
    const before = await this.db.studyEvent.findFirst({
      where: { userId, wordId, toStatus: status },
    });
    return before ? 0 : points;
  }

  async remove(userId: number, wordId: number) {
    await this.findOne(userId, wordId);
    return this.db.userWordProgress.delete({
      where: { userId_wordId: { userId, wordId } },
    });
  }
}
