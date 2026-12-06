import { createHash, randomBytes } from 'node:crypto';
import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AppConfig } from '../../config/env.validation';
import { AuthUser, JwtPayload } from '../../common/types/auth-user';
import { hashPassword, verifyPassword } from '../../common/utils/password';
import { PrismaService } from '../../prisma/prisma.service';
import { ChangePasswordDto, LoginDto, RegisterDto, TokenPairDto } from './dto/auth.dto';

export const STUDENT_ROLE = 'student';

/** Refresh tokens are 256-bit random strings; only their SHA-256 is stored. */
export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** A real argon2id hash of a random string, used to equalize timing for unknown usernames. */
let dummyHash: Promise<string> | undefined;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  /** Self-registration always creates a student (spec section 6). */
  async register(dto: RegisterDto) {
    const { password, ...profile } = dto;
    const passwordHash = await hashPassword(password);
    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: { ...profile, password: passwordHash, student: { create: { rating: 0 } } },
        include: { student: true, teacher: true },
      });
      const studentRole = await tx.role.findUnique({ where: { title: STUDENT_ROLE } });
      if (studentRole) {
        await tx.userRole.create({ data: { userId: created.id, roleId: studentRole.id } });
      } else {
        this.logger.warn(`Role "${STUDENT_ROLE}" not found; registered user has no role`);
      }
      return created;
    });
    return { ...(await this.issueTokens(user.id, user.username)), user };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { username: dto.username },
      omit: { password: false },
      include: { student: true, teacher: true },
    });
    if (!user) {
      dummyHash ??= hashPassword(randomBytes(16).toString('hex'));
      await verifyPassword(await dummyHash, dto.password);
      throw new UnauthorizedException('Invalid username or password');
    }
    if (!(await verifyPassword(user.password, dto.password))) {
      throw new UnauthorizedException('Invalid username or password');
    }
    const { password: _password, ...safeUser } = user;
    return { ...(await this.issueTokens(user.id, user.username)), user: safeUser };
  }

  /**
   * Rotates a refresh token. Presenting an already revoked token is treated as
   * theft: every active token of that user is revoked.
   */
  async refresh(refreshToken: string): Promise<TokenPairDto> {
    const tokenHash = hashRefreshToken(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, username: true } } },
    });
    if (!stored) throw new UnauthorizedException('Invalid refresh token');

    if (stored.revokedAt) {
      await this.revokeAll(stored.userId);
      this.logger.warn(
        `Refresh token reuse detected for user ${stored.userId}; all sessions revoked`,
      );
      throw new UnauthorizedException('Refresh token has been revoked');
    }
    if (stored.expiresAt <= new Date()) throw new UnauthorizedException('Refresh token expired');

    // Conditional update makes concurrent refreshes with the same token safe: only one wins.
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (count === 0) throw new UnauthorizedException('Refresh token has been revoked');

    return this.issueTokens(stored.user.id, stored.user.username);
  }

  /** Revokes the given refresh token if it belongs to the caller. Idempotent. */
  async logout(userId: number, refreshToken: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: hashRefreshToken(refreshToken), userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async me(actor: AuthUser) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: actor.id },
      include: { student: true, teacher: true, roles: { include: { role: true } } },
    });
    const { roles, ...rest } = user;
    return {
      ...rest,
      roles: roles.map((r) => r.role.title).sort(),
      permissions: [...actor.permissions].sort(),
    };
  }

  /** Changes the password and signs out every session. */
  async changePassword(userId: number, dto: ChangePasswordDto): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      omit: { password: false },
    });
    if (!(await verifyPassword(user.password, dto.currentPassword))) {
      throw new BadRequestException('Current password is incorrect');
    }
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password must differ from the current one');
    }
    const password = await hashPassword(dto.newPassword);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { password } }),
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
  }

  private async revokeAll(userId: number): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issueTokens(userId: number, username: string): Promise<TokenPairDto> {
    const payload: JwtPayload = { sub: userId, username };
    const accessToken = await this.jwt.signAsync(payload);
    const refreshToken = randomBytes(32).toString('base64url');
    const ttlDays = this.config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true });
    const refreshTokenExpiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);
    await this.prisma.refreshToken.create({
      data: { userId, tokenHash: hashRefreshToken(refreshToken), expiresAt: refreshTokenExpiresAt },
    });
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get('JWT_ACCESS_TTL', { infer: true }),
      refreshToken,
      refreshTokenExpiresAt,
    };
  }
}
