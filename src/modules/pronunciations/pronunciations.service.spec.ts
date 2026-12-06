import { BadRequestException } from '@nestjs/common';
import { createPrismaMock, makeUser, PrismaMock } from '../../common/testing/prisma-mock';
import { PrismaService } from '../../prisma/prisma.service';
import { PronunciationsService } from './pronunciations.service';

describe('PronunciationsService (rule 3)', () => {
  let prisma: PrismaMock;
  let service: PronunciationsService;
  const user = makeUser();

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new PronunciationsService(prisma as unknown as PrismaService);
    prisma.word.findFirst.mockResolvedValue({
      id: 1,
      dictionaryId: 1,
      partOfSpeechId: 1,
      dictionary: { id: 1, sourceLanguageId: 2, isActive: true },
    });
  });

  it('accepts a category in the source language', async () => {
    prisma.pronunciationCategory.findUnique.mockResolvedValue({ id: 3, languageId: 2 });
    prisma.pronunciation.create.mockResolvedValue({ id: 9 });
    await expect(service.create(user, { wordId: 1, categoryId: 3, value: '/x/' })).resolves.toEqual(
      { id: 9 },
    );
  });

  it('rejects a category of another language', async () => {
    prisma.pronunciationCategory.findUnique.mockResolvedValue({ id: 3, languageId: 5 });
    await expect(service.create(user, { wordId: 1, categoryId: 3, value: '/x/' })).rejects.toThrow(
      BadRequestException,
    );
  });
});
