import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../config/database/prisma.service';
import { Roles } from '../../common/enum';
import { Crypt } from '../../infrastructure/lib/Crypt';
import { Token } from '../../infrastructure/lib/Token';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UpdateMeDto } from './dto/update-me.dto';

const USER_PANEL_ROLES: string[] = [Roles.STUDENT, Roles.TEACHER];
const ADMIN_PANEL_ROLES: string[] = [Roles.SUPERADMIN, Roles.ADMIN, Roles.CENTER_ADMIN, Roles.TEACHER];

@Injectable()
export class AuthService {
  constructor(private readonly db: PrismaService) {}

  async register(dto: RegisterDto) {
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
        lastLoginAt: new Date(),
        student: { create: { rating: 0 } },
      },
    });
    return this.createResponse(user);
  }

  login(dto: LoginDto) {
    return this.checkAndLogin(dto, USER_PANEL_ROLES, 'Admin accounts must sign in to the admin panel');
  }

  adminLogin(dto: LoginDto) {
    return this.checkAndLogin(dto, ADMIN_PANEL_ROLES, 'Student accounts cannot sign in to the admin panel');
  }

  async me(userId: number) {
    const user = await this.db.user.findUnique({
      where: { id: userId },
      include: { student: true, teacher: true, phoneNumbers: true, center: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  updateMe(userId: number, dto: UpdateMeDto) {
    return this.db.user.update({ where: { id: userId }, data: dto });
  }

  async changePassword(userId: number, dto: ChangePasswordDto) {
    const user = await this.db.user.findUnique({
      where: { id: userId },
      omit: { password: false },
    });
    if (!user || !(await Crypt.compare(dto.oldPassword, user.password))) {
      throw new BadRequestException('Old password is wrong');
    }
    await this.db.user.update({
      where: { id: userId },
      data: { password: await Crypt.hash(dto.newPassword) },
    });
    return { message: 'Password changed' };
  }

  private async checkAndLogin(dto: LoginDto, allowedRoles: string[], roleMessage: string) {
    const user = await this.db.user.findUnique({
      where: { username: dto.username },
      omit: { password: false },
    });
    const isMatch = await Crypt.compare(dto.password, user ? user.password : '');
    if (!user || !isMatch) {
      throw new BadRequestException('Username or password is wrong');
    }
    if (!user.isActive) {
      throw new ForbiddenException('Account is blocked');
    }
    if (!allowedRoles.includes(user.role)) {
      throw new ForbiddenException(roleMessage);
    }
    const updated = await this.db.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
    return this.createResponse(updated);
  }

  private async createResponse(user: {
    id: number;
    username: string;
    firstName: string;
    lastName: string;
    role: string;
    centerId: number | null;
  }) {
    const accessToken = await Token.sign({ sub: user.id, role: user.role, centerId: user.centerId });
    return {
      accessToken,
      user: {
        id: user.id,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        centerId: user.centerId,
      },
    };
  }
}
