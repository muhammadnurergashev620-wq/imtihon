import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { createPrismaMock, makeUser, PrismaMock } from '../../common/testing/prisma-mock';
import { PrismaService } from '../../prisma/prisma.service';
import { P } from '../access-control/permission-catalog';
import { UsersService } from './users.service';

describe('UsersService (rule 12)', () => {
  let prisma: PrismaMock;
  let service: UsersService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new UsersService(prisma as unknown as PrismaService);
  });

  it('lets a user read their own profile', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 1 });
    await expect(service.get(makeUser({ id: 1 }), 1)).resolves.toEqual({ id: 1 });
  });

  it("forbids reading someone else's profile without users:read", async () => {
    await expect(service.get(makeUser({ id: 1 }), 2)).rejects.toThrow(ForbiddenException);
  });

  it('allows it with users:read', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 2 });
    await expect(service.get(makeUser({ id: 1, permissions: [P.usersRead] }), 2)).resolves.toEqual({
      id: 2,
    });
  });

  it('does not touch a phone that belongs to another user (IDOR)', async () => {
    prisma.phoneNumber.findFirst.mockResolvedValue(null);
    await expect(service.deletePhone(makeUser({ id: 1 }), 1, 99)).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.phoneNumber.delete).not.toHaveBeenCalled();
  });

  it('refuses self-deletion', async () => {
    await expect(service.delete(makeUser({ id: 3 }), 3)).rejects.toThrow(BadRequestException);
  });
});
