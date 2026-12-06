import { ForbiddenException } from '@nestjs/common';
import { createPrismaMock, makeUser, PrismaMock } from '../../common/testing/prisma-mock';
import { PrismaService } from '../../prisma/prisma.service';
import { P } from '../access-control/permission-catalog';
import { ProgressService } from './progress.service';

describe('ProgressService (rule 12)', () => {
  let prisma: PrismaMock;
  let service: ProgressService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new ProgressService(prisma as unknown as PrismaService);
    prisma.word.findFirst.mockResolvedValue({ id: 1, dictionary: { sourceLanguageId: 1 } });
    prisma.userWordProgress.upsert.mockResolvedValue({ status: 'learning' });
  });

  it('sets own progress with default status "new"', async () => {
    await service.set(makeUser({ id: 1 }), 1, 1, {});
    expect(prisma.userWordProgress.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ create: { userId: 1, wordId: 1, status: 'new' } }),
    );
  });

  it("forbids changing another user's progress without permission", async () => {
    await expect(service.set(makeUser({ id: 1 }), 2, 1, { status: 'mastered' })).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('allows it with progress:manage-any', async () => {
    await expect(
      service.set(makeUser({ id: 1, permissions: [P.progressManageAny] }), 2, 1, {
        status: 'mastered',
      }),
    ).resolves.toBeDefined();
  });
});
