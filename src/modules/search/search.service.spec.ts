import { createPrismaMock, makeUser, PrismaMock } from '../../common/testing/prisma-mock';
import { PrismaService } from '../../prisma/prisma.service';
import { SearchService } from './search.service';

describe('SearchService', () => {
  let prisma: PrismaMock;
  let service: SearchService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new SearchService(prisma as unknown as PrismaService);
  });

  it('normalizes the query and labels match types', async () => {
    prisma.$queryRaw
      .mockResolvedValueOnce([{ id: 1, value: 'Oʻrik', rank: 0, score: 1 }])
      .mockResolvedValueOnce([{ id: 2, value: 'oʻrikzor', rank: 1, score: 0.5 }]);
    const result = await service.search(makeUser(), { q: '  OʻRIK ', limit: 20 });
    expect(result.query).toBe("o'rik");
    expect(result.words[0]).toMatchObject({ id: 1, match: 'exact' });
    expect(result.translations[0]).toMatchObject({ id: 2, match: 'prefix' });
    expect(result.words[0]).not.toHaveProperty('rank');
  });
});
