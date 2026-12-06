import { Prisma } from '../../generated/prisma/client';
import { mapPrismaError } from './all-exceptions.filter';

const known = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('x', { code, clientVersion: '7', meta: {} });

describe('mapPrismaError', () => {
  it.each([
    ['P2002', 409],
    ['P2003', 409],
    ['P2025', 404],
  ])('%s → %d', (code, status) => {
    expect(mapPrismaError(known(code))?.status).toBe(status);
  });

  it('leaves unknown codes to the generic handler', () => {
    expect(mapPrismaError(known('P9999'))).toBeNull();
  });
});
