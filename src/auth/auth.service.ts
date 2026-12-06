import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { username: dto.username } });
    if (exists) {
      throw new ConflictException('Username is already taken');
    }

    const user = await this.prisma.user.create({
      data: {
        ...dto,
        birthDate: new Date(dto.birthDate),
        password: await argon2.hash(dto.password),
        student: { create: { rating: 0 } },
      },
    });
    return this.createToken(user.id, user.username);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { username: dto.username },
      omit: { password: false },
    });
    if (!user || !(await argon2.verify(user.password, dto.password))) {
      throw new UnauthorizedException('Username or password is wrong');
    }
    return this.createToken(user.id, user.username);
  }

  me(userId: number) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      include: { student: true, teacher: true, roles: { include: { role: true } } },
    });
  }

  private async createToken(userId: number, username: string) {
    const accessToken = await this.jwtService.signAsync({ sub: userId, username });
    return { accessToken };
  }
}
