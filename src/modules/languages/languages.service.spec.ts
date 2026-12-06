import { NotFoundException } from '@nestjs/common';
import { createPrismaMock, PrismaMock } from '../../common/testing/prisma-mock';
import { PrismaService } from '../../prisma/prisma.service';
import { LanguagesService } from './languages.service';

describe('LanguagesService', () => {
  let prisma: PrismaMock;
  let service: LanguagesService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new LanguagesService(prisma as unknown as PrismaService);
  });

  it('defaults isRtl to false', async () => {
    prisma.language.create.mockImplementation(({ data }: { data: unknown }) =>
      Promise.resolve(data),
    );
    await expect(
      service.create({ title: 'Uzbek', nativeTitle: 'Oʻzbekcha', shortCode: 'uz' }),
    ).resolves.toMatchObject({
      isRtl: false,
    });
  });

  it('returns 404 for a missing language', async () => {
    prisma.language.findUnique.mockResolvedValue(null);
    await expect(service.get(1)).rejects.toThrow(NotFoundException);
  });
});
