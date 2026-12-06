import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { paginate, Paginated } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreatePermissionDto,
  CreateRoleDto,
  PermissionQueryDto,
  RoleQueryDto,
  SetUserPermissionDto,
  UpdatePermissionDto,
  UpdateRoleDto,
} from './dto/access-control.dto';
import { resolveEffectivePermissions } from './effective-permissions';

const permissionFactsSelect = {
  resource: true,
  action: true,
  isTeacherOnly: true,
  isStudentOnly: true,
} satisfies Prisma.PermissionSelect;

@Injectable()
export class AccessControlService {
  constructor(private readonly prisma: PrismaService) {}

  // ───────────── Effective permissions ─────────────

  /** Loads the principal with effective permissions in one query; null if the user is gone. */
  async loadAuthUser(userId: number): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        student: { select: { userId: true } },
        teacher: { select: { userId: true } },
        roles: {
          select: {
            role: {
              select: {
                permissions: { select: { permission: { select: permissionFactsSelect } } },
              },
            },
          },
        },
        permissions: { select: { isAllowed: true, permission: { select: permissionFactsSelect } } },
      },
    });
    if (!user) return null;

    const isStudent = user.student !== null;
    const isTeacher = user.teacher !== null;
    const permissions = resolveEffectivePermissions({
      rolePermissions: user.roles.flatMap((ur) => ur.role.permissions.map((rp) => rp.permission)),
      overrides: user.permissions,
      isStudent,
      isTeacher,
    });
    return { id: user.id, username: user.username, permissions, isStudent, isTeacher };
  }

  async getEffectivePermissions(userId: number): Promise<string[]> {
    const user = await this.loadAuthUser(userId);
    if (!user) throw new NotFoundException('User not found');
    return [...user.permissions].sort();
  }

  // ───────────── Roles ─────────────

  listRoles(query: RoleQueryDto): Promise<Paginated<Prisma.RoleGetPayload<object>>> {
    const where: Prisma.RoleWhereInput = query.search
      ? { title: { contains: query.search, mode: 'insensitive' } }
      : {};
    return paginate(
      query,
      (page) =>
        this.prisma.role.findMany({ where, orderBy: { [query.sortBy]: query.order }, ...page }),
      () => this.prisma.role.count({ where }),
    );
  }

  async getRole(id: number) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: { permissions: { include: { permission: true }, orderBy: { permissionId: 'asc' } } },
    });
    if (!role) throw new NotFoundException('Role not found');
    return { ...role, permissions: role.permissions.map((rp) => rp.permission) };
  }

  createRole(dto: CreateRoleDto) {
    return this.prisma.role.create({ data: dto });
  }

  updateRole(id: number, dto: UpdateRoleDto) {
    return this.prisma.role.update({ where: { id }, data: dto });
  }

  async deleteRole(id: number): Promise<void> {
    await this.prisma.role.delete({ where: { id } });
  }

  async addPermissionToRole(roleId: number, permissionId: number): Promise<void> {
    await this.prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId, permissionId } },
      create: { roleId, permissionId },
      update: {},
    });
  }

  async removePermissionFromRole(roleId: number, permissionId: number): Promise<void> {
    await this.prisma.rolePermission.delete({
      where: { roleId_permissionId: { roleId, permissionId } },
    });
  }

  // ───────────── Permissions ─────────────

  listPermissions(query: PermissionQueryDto) {
    const where: Prisma.PermissionWhereInput = {
      ...(query.resource ? { resource: query.resource } : {}),
      ...(query.action ? { action: query.action } : {}),
    };
    return paginate(
      query,
      (page) =>
        this.prisma.permission.findMany({
          where,
          orderBy: [{ [query.sortBy]: query.order }, { id: 'asc' }],
          ...page,
        }),
      () => this.prisma.permission.count({ where }),
    );
  }

  async getPermission(id: number) {
    const permission = await this.prisma.permission.findUnique({ where: { id } });
    if (!permission) throw new NotFoundException('Permission not found');
    return permission;
  }

  createPermission(dto: CreatePermissionDto) {
    assertProfileFlags(dto.isTeacherOnly ?? false, dto.isStudentOnly ?? false);
    return this.prisma.permission.create({
      data: {
        ...dto,
        isTeacherOnly: dto.isTeacherOnly ?? false,
        isStudentOnly: dto.isStudentOnly ?? false,
      },
    });
  }

  async updatePermission(id: number, dto: UpdatePermissionDto) {
    const current = await this.getPermission(id);
    assertProfileFlags(
      dto.isTeacherOnly ?? current.isTeacherOnly,
      dto.isStudentOnly ?? current.isStudentOnly,
    );
    return this.prisma.permission.update({ where: { id }, data: dto });
  }

  async deletePermission(id: number): Promise<void> {
    await this.prisma.permission.delete({ where: { id } });
  }

  // ───────────── User assignments ─────────────

  async listUserRoles(userId: number) {
    await this.assertUserExists(userId);
    const rows = await this.prisma.userRole.findMany({
      where: { userId },
      include: { role: true },
      orderBy: { roleId: 'asc' },
    });
    return rows.map((row) => row.role);
  }

  async assignRole(userId: number, roleId: number): Promise<void> {
    await this.prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      create: { userId, roleId },
      update: {},
    });
  }

  async unassignRole(userId: number, roleId: number): Promise<void> {
    await this.prisma.userRole.delete({ where: { userId_roleId: { userId, roleId } } });
  }

  async listUserPermissionOverrides(userId: number) {
    await this.assertUserExists(userId);
    return this.prisma.userPermission.findMany({
      where: { userId },
      include: { permission: true },
      orderBy: { permissionId: 'asc' },
    });
  }

  setUserPermission(userId: number, permissionId: number, dto: SetUserPermissionDto) {
    return this.prisma.userPermission.upsert({
      where: { userId_permissionId: { userId, permissionId } },
      create: { userId, permissionId, isAllowed: dto.isAllowed },
      update: { isAllowed: dto.isAllowed },
      include: { permission: true },
    });
  }

  async removeUserPermission(userId: number, permissionId: number): Promise<void> {
    await this.prisma.userPermission.delete({
      where: { userId_permissionId: { userId, permissionId } },
    });
  }

  private async assertUserExists(userId: number): Promise<void> {
    const exists = await this.prisma.user.count({ where: { id: userId } });
    if (!exists) throw new NotFoundException('User not found');
  }
}

/** Business rule 11: a permission cannot be both teacher-only and student-only. */
export function assertProfileFlags(isTeacherOnly: boolean, isStudentOnly: boolean): void {
  if (isTeacherOnly && isStudentOnly) {
    throw new BadRequestException('A permission cannot be both teacher-only and student-only');
  }
}
