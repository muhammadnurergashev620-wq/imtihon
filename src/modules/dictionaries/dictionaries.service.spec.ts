import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { createPrismaMock, makeUser, PrismaMock } from '../../common/testing/prisma-mock';
import { PrismaService } from '../../prisma/prisma.service';
import { DictionariesService } from './dictionaries.service';

describe('DictionariesService (rule 2)', () => {
  let prisma: PrismaMock;
  let service: DictionariesService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new DictionariesService(prisma as unknown as PrismaService);
  });

  it('allows a monolingual dictionary', async () => {
    prisma.language.count.mockResolvedValue(1);
    prisma.dictionary.create.mockResolvedValue({ id: 1 });
    await service.create({ title: 'Izohli', sourceLanguageId: 3, targetLanguageId: 3 });
    expect(prisma.dictionary.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ wordCount: 0, isActive: true }) }),
    );
  });

  it('rejects unknown languages', async () => {
    prisma.language.count.mockResolvedValue(1);
    await expect(
      service.create({ title: 'X', sourceLanguageId: 1, targetLanguageId: 99 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('refuses to change the source language once words exist', async () => {
    prisma.dictionary.findUnique.mockResolvedValue({ id: 1, sourceLanguageId: 1 });
    prisma.language.count.mockResolvedValue(1);
    prisma.word.count.mockResolvedValue(4);
    await expect(service.update(1, { sourceLanguageId: 2 })).rejects.toThrow(ConflictException);
  });

  it('hides inactive dictionaries from readers', async () => {
    prisma.dictionary.findFirst.mockResolvedValue(null);
    await expect(service.get(makeUser(), 1)).rejects.toThrow(NotFoundException);
    expect(prisma.dictionary.findFirst).toHaveBeenCalledWith({ where: { id: 1, isActive: true } });
  });
});
