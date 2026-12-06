import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { createPrismaMock, makeUser, PrismaMock } from '../../common/testing/prisma-mock';
import { PrismaService } from '../../prisma/prisma.service';
import { WordListsService } from './word-lists.service';

describe('WordListsService', () => {
  let prisma: PrismaMock;
  let service: WordListsService;
  const owner = makeUser({ id: 1 });

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new WordListsService(prisma as unknown as PrismaService);
    prisma.wordList.findUnique.mockResolvedValue({
      id: 5,
      categoryId: 8,
      wordCount: 0,
      category: { userId: 1, dictionaryId: 3 },
    });
  });

  it('rejects a word from another dictionary (rule 9)', async () => {
    prisma.word.findUnique.mockResolvedValue({ dictionaryId: 4 });
    await expect(service.addItem(owner, 5, 77)).rejects.toThrow(BadRequestException);
  });

  it('adds a word and updates list and category counters (rules 8, 9)', async () => {
    prisma.word.findUnique.mockResolvedValue({ dictionaryId: 3 });
    prisma.wordListItem.aggregate.mockResolvedValue({ _max: { position: 2 } });
    prisma.wordListItem.create.mockResolvedValue({ position: 3 });
    prisma.wordList.update.mockResolvedValue({ categoryId: 8 });
    await service.addItem(owner, 5, 77);
    expect(prisma.wordListItem.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: { wordListId: 5, wordId: 77, position: 3 } }),
    );
    expect(prisma.wordListCategory.update).toHaveBeenCalledWith({
      where: { id: 8 },
      data: { wordCount: { increment: 1 } },
    });
  });

  it("forbids touching another user's list (rule 12)", async () => {
    await expect(service.addItem(makeUser({ id: 2 }), 5, 77)).rejects.toThrow(ForbiddenException);
  });

  it('rejects a parent category of another dictionary (rule 7)', async () => {
    prisma.dictionary.findFirst.mockResolvedValue({ id: 3 });
    prisma.wordListCategory.findUnique.mockResolvedValue({ id: 2, userId: 1, dictionaryId: 9 });
    await expect(
      service.createCategory(owner, { dictionaryId: 3, parentId: 2, title: 'x' }),
    ).rejects.toThrow(BadRequestException);
  });
});
