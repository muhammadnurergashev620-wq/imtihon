import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { createPrismaMock, makeUser, PrismaMock } from '../../common/testing/prisma-mock';
import { PrismaService } from '../../prisma/prisma.service';
import { WordContentService } from './word-content.service';
import { WordsService } from './words.service';

const wordContext = {
  id: 10,
  dictionaryId: 1,
  partOfSpeechId: 5,
  dictionary: { id: 1, sourceLanguageId: 2, isActive: true },
};

describe('WordsService', () => {
  let prisma: PrismaMock;
  let service: WordsService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new WordsService(prisma as unknown as PrismaService);
    prisma.dictionary.findUnique.mockResolvedValue({ id: 1, sourceLanguageId: 2 });
  });

  it('normalizes the value and increments the dictionary counter (rules 1, 8)', async () => {
    prisma.partOfSpeech.findUnique.mockResolvedValue({ languageId: 2 });
    prisma.word.create.mockImplementation(({ data }: { data: unknown }) => Promise.resolve(data));
    const word = await service.create({ dictionaryId: 1, partOfSpeechId: 5, value: '  Oʻrik ' });
    expect(word).toMatchObject({ normalizedValue: "o'rik" });
    expect(prisma.dictionary.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { wordCount: { increment: 1 } },
    });
  });

  it('rejects a part of speech from another language (rule 3)', async () => {
    prisma.partOfSpeech.findUnique.mockResolvedValue({ languageId: 9 });
    await expect(
      service.create({ dictionaryId: 1, partOfSpeechId: 5, value: 'x' }),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.word.create).not.toHaveBeenCalled();
  });

  it('refuses a POS change while meanings carry properties', async () => {
    prisma.word.findUnique.mockResolvedValue({
      id: 10,
      partOfSpeechId: 5,
      dictionary: { sourceLanguageId: 2 },
    });
    prisma.partOfSpeech.findUnique.mockResolvedValue({ languageId: 2 });
    prisma.meaningProperty.count.mockResolvedValue(1);
    prisma.meaningRelation.count.mockResolvedValue(0);
    await expect(service.update(10, { partOfSpeechId: 6 })).rejects.toThrow(ConflictException);
  });

  it('releases list counters before deleting a word (rule 8)', async () => {
    prisma.word.findUnique.mockResolvedValue({ dictionaryId: 1 });
    prisma.wordListItem.groupBy.mockResolvedValue([{ wordListId: 4, _count: { _all: 1 } }]);
    prisma.wordList.update.mockResolvedValue({ categoryId: 8 });
    await service.delete(10);
    expect(prisma.wordList.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { wordCount: { increment: -1 } } }),
    );
    expect(prisma.wordListCategory.update).toHaveBeenCalledWith({
      where: { id: 8 },
      data: { wordCount: { increment: -1 } },
    });
    expect(prisma.dictionary.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { wordCount: { increment: -1 } },
    });
  });
});

describe('WordContentService', () => {
  let prisma: PrismaMock;
  let service: WordContentService;
  const user = makeUser({ permissions: ['dictionaries:read-inactive'] });

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new WordContentService(prisma as unknown as PrismaService);
    prisma.meaning.findFirst.mockResolvedValue({ id: 20, wordId: 10, word: wordContext });
  });

  it('derives word and dictionary of a translation from the meaning (rule 4)', async () => {
    prisma.translation.aggregate.mockResolvedValue({ _max: { position: null } });
    prisma.translation.create.mockImplementation(({ data }: { data: unknown }) =>
      Promise.resolve(data),
    );
    await expect(service.createTranslation(user, 20, { value: 'Olma' })).resolves.toMatchObject({
      meaningId: 20,
      wordId: 10,
      dictionaryId: 1,
      normalizedValue: 'olma',
      position: 1,
    });
  });

  it('returns 404 for a meaning that does not exist (rule 4)', async () => {
    prisma.meaning.findFirst.mockResolvedValue(null);
    await expect(service.createTranslation(user, 999, { value: 'x' })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('rejects a property whose category is not linked to the POS (rule 5)', async () => {
    prisma.property.findUnique.mockResolvedValue({
      id: 3,
      categoryId: 7,
      category: { languageId: 2, isMutuallyExclusive: false },
    });
    prisma.posPropertyCategory.count.mockResolvedValue(0);
    await expect(service.assignMeaningProperty(user, 20, 3)).rejects.toThrow(BadRequestException);
  });

  it('rejects a second property of a mutually exclusive category (rule 5)', async () => {
    prisma.property.findUnique.mockResolvedValue({
      id: 3,
      categoryId: 7,
      category: { languageId: 2, isMutuallyExclusive: true, title: 'countability' },
    });
    prisma.posPropertyCategory.count.mockResolvedValue(1);
    prisma.meaningProperty.findFirst.mockResolvedValue({ meaningId: 20, propertyId: 4 });
    await expect(service.assignMeaningProperty(user, 20, 3)).rejects.toThrow(ConflictException);
  });

  it('assigns a valid property (rule 5)', async () => {
    prisma.property.findUnique.mockResolvedValue({
      id: 3,
      categoryId: 7,
      category: { languageId: 2, isMutuallyExclusive: true },
    });
    prisma.posPropertyCategory.count.mockResolvedValue(1);
    prisma.meaningProperty.findFirst.mockResolvedValue(null);
    await service.assignMeaningProperty(user, 20, 3);
    expect(prisma.meaningProperty.upsert).toHaveBeenCalled();
  });
});
