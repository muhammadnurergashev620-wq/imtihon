import { BadRequestException } from '@nestjs/common';
import { createPrismaMock, makeUser, PrismaMock } from '../../common/testing/prisma-mock';
import { PrismaService } from '../../prisma/prisma.service';
import { inverseOf, isSymmetric } from './relation-types';
import { ThesaurusService } from './thesaurus.service';

const meaning = (id: number, pos: number, lang = 1) => ({
  id,
  wordId: id * 10,
  word: {
    id: id * 10,
    dictionaryId: 1,
    partOfSpeechId: pos,
    dictionary: { id: 1, sourceLanguageId: lang, isActive: true },
  },
});

describe('relation types', () => {
  it('maps symmetric and inverse pairs', () => {
    expect(inverseOf('synonym')).toBe('synonym');
    expect(inverseOf('hypernym')).toBe('hyponym');
    expect(inverseOf('holonym')).toBe('meronym');
    expect(isSymmetric('antonym')).toBe(true);
    expect(isSymmetric('meronym')).toBe(false);
  });
});

describe('ThesaurusService (rule 6)', () => {
  let prisma: PrismaMock;
  let service: ThesaurusService;
  const user = makeUser();

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new ThesaurusService(prisma as unknown as PrismaService);
  });

  it('rejects self relations', async () => {
    await expect(
      service.createRelation(user, 1, { targetMeaningId: 1, relationType: 'synonym' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects relations without a matching rule', async () => {
    prisma.meaning.findFirst
      .mockResolvedValueOnce(meaning(1, 5))
      .mockResolvedValueOnce(meaning(2, 6));
    prisma.relationRule.findUnique.mockResolvedValue(null);
    await expect(
      service.createRelation(user, 1, { targetMeaningId: 2, relationType: 'synonym' }),
    ).rejects.toThrow(/No relation rule/);
  });

  it('rejects relations across languages', async () => {
    prisma.meaning.findFirst
      .mockResolvedValueOnce(meaning(1, 5, 1))
      .mockResolvedValueOnce(meaning(2, 5, 2));
    await expect(
      service.createRelation(user, 1, { targetMeaningId: 2, relationType: 'synonym' }),
    ).rejects.toThrow(/same language/);
  });

  it('stores the inverse direction', async () => {
    prisma.meaning.findFirst
      .mockResolvedValueOnce(meaning(1, 5))
      .mockResolvedValueOnce(meaning(2, 5));
    prisma.relationRule.findUnique.mockResolvedValue({ id: 1 });
    prisma.meaningRelation.create.mockResolvedValue({});
    await service.createRelation(user, 1, { targetMeaningId: 2, relationType: 'hypernym' });
    expect(prisma.meaningRelation.createMany).toHaveBeenCalledWith({
      data: [{ sourceMeaningId: 2, targetMeaningId: 1, relationType: 'hyponym' }],
      skipDuplicates: true,
    });
  });
});
