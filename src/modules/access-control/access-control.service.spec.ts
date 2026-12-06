import { BadRequestException } from '@nestjs/common';
import { createPrismaMock, PrismaMock } from '../../common/testing/prisma-mock';
import { PrismaService } from '../../prisma/prisma.service';
import { AccessControlService } from './access-control.service';
import { resolveEffectivePermissions } from './effective-permissions';

const perm = (
  resource: string,
  action: string,
  flags: Partial<{ t: boolean; s: boolean }> = {},
) => ({
  resource,
  action,
  isTeacherOnly: flags.t ?? false,
  isStudentOnly: flags.s ?? false,
});

describe('resolveEffectivePermissions (rule 11)', () => {
  const base = { overrides: [], isStudent: false, isTeacher: false };

  it('unions role permissions', () => {
    const result = resolveEffectivePermissions({
      ...base,
      rolePermissions: [perm('a', 'r'), perm('b', 'r')],
    });
    expect([...result].sort()).toEqual(['a:r', 'b:r']);
  });

  it('applies deny and grant overrides', () => {
    const result = resolveEffectivePermissions({
      ...base,
      rolePermissions: [perm('a', 'r'), perm('b', 'r')],
      overrides: [
        { isAllowed: false, permission: perm('a', 'r') },
        { isAllowed: true, permission: perm('c', 'w') },
      ],
    });
    expect([...result].sort()).toEqual(['b:r', 'c:w']);
  });

  it('applies teacher-only / student-only restrictions', () => {
    const rolePermissions = [perm('t', 'x', { t: true }), perm('s', 'x', { s: true })];
    expect([...resolveEffectivePermissions({ ...base, rolePermissions, isTeacher: true })]).toEqual(
      ['t:x'],
    );
    expect([...resolveEffectivePermissions({ ...base, rolePermissions, isStudent: true })]).toEqual(
      ['s:x'],
    );
    expect(resolveEffectivePermissions({ ...base, rolePermissions }).size).toBe(0);
  });
});

describe('AccessControlService', () => {
  let prisma: PrismaMock;
  let service: AccessControlService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new AccessControlService(prisma as unknown as PrismaService);
  });

  it('rejects permissions that are both teacher-only and student-only', () => {
    expect(() =>
      service.createPermission({
        resource: 'x',
        action: 'y',
        isTeacherOnly: true,
        isStudentOnly: true,
      }),
    ).toThrow(BadRequestException);
    expect(prisma.permission.create).not.toHaveBeenCalled();
  });

  it('creates a valid permission', async () => {
    prisma.permission.create.mockResolvedValue({ id: 1 });
    await expect(
      service.createPermission({ resource: 'x', action: 'y', isTeacherOnly: true }),
    ).resolves.toEqual({
      id: 1,
    });
  });

  it('loads an auth user with effective permissions', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 5,
      username: 'u',
      student: { userId: 5 },
      teacher: null,
      roles: [{ role: { permissions: [{ permission: perm('words', 'read') }] } }],
      permissions: [{ isAllowed: true, permission: perm('progress', 'manage', { s: true }) }],
    });
    const user = await service.loadAuthUser(5);
    expect(user?.isStudent).toBe(true);
    expect([...(user?.permissions ?? [])].sort()).toEqual(['progress:manage', 'words:read']);
  });
});
