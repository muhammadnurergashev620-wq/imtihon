import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { Roles } from '../../common/enum';
import { Crypt } from '../../infrastructure/lib/Crypt';
import { Token } from '../../infrastructure/lib/Token';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';

@Injectable()
export class AuthService {
  constructor(private readonly db: PrismaService) {}

  async signUp(dto: SignUpDto) {
    const exists = await this.db.user.findUnique({ where: { username: dto.username } });
    if (exists) {
      throw new ConflictException('Username is already taken');
    }
    const user = await this.db.user.create({
      data: {
        ...dto,
        birthDate: new Date(dto.birthDate),
        password: await Crypt.hash(dto.password),
        role: Roles.STUDENT,
        student: { create: { rating: 0 } },
      },
    });
    const accessToken = await Token.sign({ sub: user.id, role: user.role });
    return { accessToken };
  }

  async signIn(dto: SignInDto) {
    const user = await this.db.user.findUnique({
      where: { username: dto.username },
      omit: { password: false },
    });
    const isMatch = await Crypt.compare(dto.password, user ? user.password : '');
    if (!user || !isMatch) {
      throw new BadRequestException('Username or password is wrong');
    }
    const accessToken = await Token.sign({ sub: user.id, role: user.role });
    return { accessToken };
  }

  async me(userId: number) {
    const user = await this.db.user.findUnique({
      where: { id: userId },
      include: { student: true, teacher: true, phoneNumbers: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }
}
