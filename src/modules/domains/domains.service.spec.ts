import { BadRequestException } from '@nestjs/common';
import { createPrismaMock, makeUser, PrismaMock } from '../../common/testing/prisma-mock';
import { PrismaService } from '../../prisma/prisma.service';
import { DomainsService } from './domains.service';

describe('DomainsService', () => {
  let prisma: PrismaMock;
  let service: DomainsService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new DomainsService(prisma as unknown as PrismaService);
    prisma.language.count.mockResolvedValue(1);
  });

  it('rejects a parent from another language (rule 7)', async () => {
    prisma.domain.findUnique.mockResolvedValue({ languageId: 9 });
    await expect(service.create({ languageId: 1, parentId: 4, title: 'x' })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('creates a child under a parent of the same language', async () => {
    prisma.domain.findUnique.mockResolvedValue({ languageId: 1 });
    prisma.domain.aggregate.mockResolvedValue({ _max: { position: 2 } });
    prisma.domain.create.mockImplementation(({ data }: { data: unknown }) => Promise.resolve(data));
    await expect(service.create({ languageId: 1, parentId: 4, title: 'x' })).resolves.toMatchObject(
      { parentId: 4, position: 3 },
    );
  });

  it("rejects a domain outside the dictionary's source language (rule 3)", async () => {
    prisma.meaning.findFirst.mockResolvedValue({
      id: 1,
      wordId: 1,
      word: { dictionary: { sourceLanguageId: 2 } },
    });
    prisma.domain.findUnique.mockResolvedValue({ id: 5, languageId: 3 });
    await expect(service.assignMeaningDomain(makeUser(), 1, 5)).rejects.toThrow(
      BadRequestException,
    );
  });
});
