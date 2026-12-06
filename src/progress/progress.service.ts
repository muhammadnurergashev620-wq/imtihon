import { Injectable } from '@nestjs/common';
import { LearningStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(userId: number) {
    return this.prisma.userWordProgress.findMany({
      where: { userId },
      include: { word: true },
    });
  }

  update(userId: number, wordId: number, status: LearningStatus) {
    return this.prisma.userWordProgress.upsert({
      where: { userId_wordId: { userId, wordId } },
      create: { userId, wordId, status },
      update: { status },
    });
  }

  remove(userId: number, wordId: number) {
    return this.prisma.userWordProgress.delete({
      where: { userId_wordId: { userId, wordId } },
    });
  }
}
