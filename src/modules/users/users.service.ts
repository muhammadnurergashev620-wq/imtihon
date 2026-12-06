import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { paginate } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { assertOwnerOrPermission } from '../../common/utils/access';
import { hashPassword } from '../../common/utils/password';
import { PrismaService } from '../../prisma/prisma.service';
import { P } from '../access-control/permission-catalog';
import {
  CreateStudentDto,
  CreateTeacherDto,
  CreateUserDto,
  PhoneNumberInputDto,
  StudentQueryDto,
  TeacherQueryDto,
  UpdateStudentDto,
  UpdateTeacherDto,
  UpdateUserDto,
  UserQueryDto,
} from './dto/user.dto';

const userDetailInclude = { student: true, teacher: true } satisfies Prisma.UserInclude;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // ───────────── Users ─────────────

  list(query: UserQueryDto) {
    const where: Prisma.UserWhereInput = {
      ...(query.gender ? { gender: query.gender } : {}),
      ...(query.search
        ? {
            OR: (['username', 'firstName', 'lastName'] as const).map((field) => ({
              [field]: { contains: query.search, mode: 'insensitive' as const },
            })),
          }
        : {}),
    };
    return paginate(
      query,
      (page) =>
        this.prisma.user.findMany({ where, orderBy: { [query.sortBy]: query.order }, ...page }),
      () => this.prisma.user.count({ where }),
    );
  }

  async get(actor: AuthUser, id: number) {
    assertOwnerOrPermission(actor, id, P.usersRead);
    const user = await this.prisma.user.findUnique({ where: { id }, include: userDetailInclude });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async create(dto: CreateUserDto) {
    const { password, ...data } = dto;
    return this.prisma.user.create({
      data: { ...data, password: await hashPassword(password) },
      include: userDetailInclude,
    });
  }

  async update(actor: AuthUser, id: number, dto: UpdateUserDto) {
    assertOwnerOrPermission(actor, id, P.usersUpdate);
    return this.prisma.user.update({ where: { id }, data: dto, include: userDetailInclude });
  }

  async delete(actor: AuthUser, id: number): Promise<void> {
    if (actor.id === id) throw new BadRequestException('You cannot delete your own account here');
    await this.prisma.user.delete({ where: { id } });
  }

  // ───────────── Phone numbers (owned) ─────────────

  async listPhones(actor: AuthUser, userId: number) {
    assertOwnerOrPermission(actor, userId, P.usersRead);
    await this.assertUserExists(userId);
    return this.prisma.phoneNumber.findMany({ where: { userId }, orderBy: { id: 'asc' } });
  }

  async addPhone(actor: AuthUser, userId: number, dto: PhoneNumberInputDto) {
    assertOwnerOrPermission(actor, userId, P.usersUpdate);
    await this.assertUserExists(userId);
    return this.prisma.phoneNumber.create({ data: { userId, phoneNumber: dto.phoneNumber } });
  }

  async updatePhone(actor: AuthUser, userId: number, id: number, dto: PhoneNumberInputDto) {
    assertOwnerOrPermission(actor, userId, P.usersUpdate);
    await this.findOwnedPhone(userId, id);
    return this.prisma.phoneNumber.update({
      where: { id },
      data: { phoneNumber: dto.phoneNumber },
    });
  }

  async deletePhone(actor: AuthUser, userId: number, id: number): Promise<void> {
    assertOwnerOrPermission(actor, userId, P.usersUpdate);
    await this.findOwnedPhone(userId, id);
    await this.prisma.phoneNumber.delete({ where: { id } });
  }

  /** The phone must belong to the user in the URL — prevents IDOR via mismatched ids. */
  private async findOwnedPhone(userId: number, id: number) {
    const phone = await this.prisma.phoneNumber.findFirst({ where: { id, userId } });
    if (!phone) throw new NotFoundException('Phone number not found');
    return phone;
  }

  // ───────────── Students ─────────────

  listStudents(query: StudentQueryDto) {
    return paginate(
      query,
      (page) =>
        this.prisma.student.findMany({
          orderBy: { [query.sortBy]: query.order },
          include: { user: true },
          ...page,
        }),
      () => this.prisma.student.count(),
    );
  }

  async getStudent(userId: number) {
    const student = await this.prisma.student.findUnique({
      where: { userId },
      include: { user: true },
    });
    if (!student) throw new NotFoundException('Student profile not found');
    return student;
  }

  createStudent(dto: CreateStudentDto) {
    return this.prisma.student.create({
      data: { userId: dto.userId, rating: dto.rating ?? 0 },
      include: { user: true },
    });
  }

  updateStudent(userId: number, dto: UpdateStudentDto) {
    return this.prisma.student.update({ where: { userId }, data: dto, include: { user: true } });
  }

  async deleteStudent(userId: number): Promise<void> {
    await this.prisma.student.delete({ where: { userId } });
  }

  // ───────────── Teachers ─────────────

  listTeachers(query: TeacherQueryDto) {
    const where: Prisma.TeacherWhereInput =
      query.isHeadTeacher === undefined ? {} : { isHeadTeacher: query.isHeadTeacher };
    return paginate(
      query,
      (page) =>
        this.prisma.teacher.findMany({
          where,
          orderBy: { [query.sortBy]: query.order },
          include: { user: true },
          ...page,
        }),
      () => this.prisma.teacher.count({ where }),
    );
  }

  async getTeacher(userId: number) {
    const teacher = await this.prisma.teacher.findUnique({
      where: { userId },
      include: { user: true },
    });
    if (!teacher) throw new NotFoundException('Teacher profile not found');
    return teacher;
  }

  createTeacher(dto: CreateTeacherDto) {
    return this.prisma.teacher.create({
      data: {
        userId: dto.userId,
        resume: dto.resume ?? null,
        yearsOfExperience: dto.yearsOfExperience,
        isHeadTeacher: dto.isHeadTeacher ?? false,
      },
      include: { user: true },
    });
  }

  updateTeacher(userId: number, dto: UpdateTeacherDto) {
    return this.prisma.teacher.update({ where: { userId }, data: dto, include: { user: true } });
  }

  async deleteTeacher(userId: number): Promise<void> {
    await this.prisma.teacher.delete({ where: { userId } });
  }

  private async assertUserExists(userId: number): Promise<void> {
    if (!(await this.prisma.user.count({ where: { id: userId } }))) {
      throw new NotFoundException('User not found');
    }
  }
}
