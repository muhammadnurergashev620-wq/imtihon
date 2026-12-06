import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createPrismaMock, PrismaMock } from '../../common/testing/prisma-mock';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthService, hashRefreshToken } from './auth.service';

describe('AuthService', () => {
  let prisma: PrismaMock;
  let service: AuthService;

  beforeEach(() => {
    prisma = createPrismaMock();
    const jwt = { signAsync: jest.fn().mockResolvedValue('access') } as unknown as JwtService;
    const config = {
      get: (key: string) => (key === 'REFRESH_TOKEN_TTL_DAYS' ? 30 : '15m'),
    } as ConfigService;
    service = new AuthService(prisma as unknown as PrismaService, jwt, config as never);
  });

  it('hashes refresh tokens deterministically without storing them raw', () => {
    expect(hashRefreshToken('abc')).toHaveLength(64);
    expect(hashRefreshToken('abc')).toBe(hashRefreshToken('abc'));
    expect(hashRefreshToken('abc')).not.toContain('abc');
  });

  it('rotates a valid refresh token', async () => {
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 1,
      userId: 7,
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: { id: 7, username: 'u' },
    });
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });
    prisma.refreshToken.create.mockResolvedValue({});
    const tokens = await service.refresh('old-token-value-123456');
    expect(tokens.accessToken).toBe('access');
    expect(tokens.refreshToken).not.toBe('old-token-value-123456');
    expect(prisma.refreshToken.create).toHaveBeenCalled();
  });

  it('revokes every session when a revoked token is reused', async () => {
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 1,
      userId: 7,
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      user: { id: 7, username: 'u' },
    });
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 3 });
    await expect(service.refresh('reused-token-1234567890')).rejects.toThrow(UnauthorizedException);
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 7, revokedAt: null } }),
    );
  });
});
