import { UnauthorizedException } from '@nestjs/common';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { env } from '../../config';

type TokenPayload = { sub: number; role: string; centerId: number | null };

export class Token {
  private static readonly jwt = new JwtService();

  static async sign(payload: TokenPayload) {
    return this.jwt.signAsync(payload, {
      secret: env.TOKEN.ACCESS_KEY,
      expiresIn: env.TOKEN.ACCESS_TIME as JwtSignOptions['expiresIn'],
    });
  }

  static async verify(token: string): Promise<TokenPayload> {
    try {
      return await this.jwt.verifyAsync(token, { secret: env.TOKEN.ACCESS_KEY });
    } catch {
      throw new UnauthorizedException('Token is invalid or expired');
    }
  }
}
