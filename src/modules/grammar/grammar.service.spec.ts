import { BadRequestException, ConflictException } from '@nestjs/common';
import { createPrismaMock, PrismaMock } from '../../common/testing/prisma-mock';
import { PrismaService } from '../../prisma/prisma.service';
import { GrammarService } from './grammar.service';

describe('GrammarService', () => {
  let prisma: PrismaMock;
  let service: GrammarService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new GrammarService(prisma as unknown as PrismaService);
  });

  it('appends a new part of speech at the end', async () => {
    prisma.language.count.mockResolvedValue(1);
    prisma.partOfSpeech.aggregate.mockResolvedValue({ _max: { position: 4 } });
    prisma.partOfSpeech.create.mockImplementation(({ data }: { data: unknown }) =>
      Promise.resolve(data),
    );
    await expect(
      service.createPartOfSpeech({ languageId: 1, title: 'noun' }),
    ).resolves.toMatchObject({ position: 5 });
  });

  it('refuses to link a category of another language', async () => {
    prisma.partOfSpeech.findUnique.mockResolvedValue({ id: 1, languageId: 1 });
    prisma.propertyCategory.findUnique.mockResolvedValue({ id: 2, languageId: 2 });
    await expect(service.linkPropertyCategory(1, 2)).rejects.toThrow(BadRequestException);
  });

  it('refuses to unlink a category still used by meanings', async () => {
    prisma.meaningProperty.count.mockResolvedValue(2);
    await expect(service.unlinkPropertyCategory(1, 2)).rejects.toThrow(ConflictException);
  });

  it('refuses to make a category exclusive when meanings have several of its properties', async () => {
    prisma.$queryRaw.mockResolvedValue([{ meaning_id: 3 }]);
    await expect(service.updatePropertyCategory(1, { isMutuallyExclusive: true })).rejects.toThrow(
      ConflictException,
    );
  });
});
