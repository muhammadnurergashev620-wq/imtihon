import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { LearningStatus } from '../../generated/prisma/enums';
import { paginate } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { assertOwnerOrPermission } from '../../common/utils/access';
import { PrismaService } from '../../prisma/prisma.service';
import { P } from '../access-control/permission-catalog';
import { findWordContext } from '../words/word-context';
import { ProgressQueryDto, SetProgressDto } from './dto/progress.dto';

@Injectable()
export class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  /** Rule 12: own progress, or anyone's with progress:manage-any. */
  list(actor: AuthUser, userId: number, query: ProgressQueryDto) {
    assertOwnerOrPermission(actor, userId, P.progressManageAny);
    const where: Prisma.UserWordProgressWhereInput = {
      userId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.dictionaryId ? { word: { dictionaryId: query.dictionaryId } } : {}),
    };
    return paginate(
      query,
      (page) =>
        this.prisma.userWordProgress.findMany({
          where,
          include: { word: true },
          orderBy: [{ [query.sortBy]: query.order }, { wordId: 'asc' }],
          ...page,
        }),
      () => this.prisma.userWordProgress.count({ where }),
    );
  }

  async summary(actor: AuthUser, userId: number) {
    assertOwnerOrPermission(actor, userId, P.progressManageAny);
    const groups = await this.prisma.userWordProgress.groupBy({
      by: ['status'],
      where: { userId },
      _count: { _all: true },
    });
    const result: Record<LearningStatus, number> = { new: 0, learning: 0, mastered: 0 };
    for (const group of groups) result[group.status] = group._count._all;
    return result;
  }

  async set(actor: AuthUser, userId: number, wordId: number, dto: SetProgressDto) {
    assertOwnerOrPermission(actor, userId, P.progressManageAny);
    await findWordContext(this.prisma, actor, wordId);
    const status = dto.status ?? LearningStatus.new;
    return this.prisma.userWordProgress.upsert({
      where: { userId_wordId: { userId, wordId } },
      create: { userId, wordId, status },
      update: { status },
      include: { word: true },
    });
  }

  async remove(actor: AuthUser, userId: number, wordId: number): Promise<void> {
    assertOwnerOrPermission(actor, userId, P.progressManageAny);
    await this.prisma.userWordProgress.delete({ where: { userId_wordId: { userId, wordId } } });
  }
}
