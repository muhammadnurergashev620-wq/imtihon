import { ForbiddenException } from '@nestjs/common';
import { AuthUser } from '../types/auth-user';
import { assertOwnerOrPermission } from './access';

const user = (permissions: string[] = []): AuthUser => ({
  id: 1,
  username: 'u',
  permissions: new Set(permissions),
  isStudent: true,
  isTeacher: false,
});

describe('assertOwnerOrPermission (rule 12)', () => {
  it('allows the owner', () => {
    expect(() => assertOwnerOrPermission(user(), 1, 'x:any')).not.toThrow();
  });

  it('allows others with the explicit permission', () => {
    expect(() => assertOwnerOrPermission(user(['x:any']), 2, 'x:any')).not.toThrow();
  });

  it('rejects others without it', () => {
    expect(() => assertOwnerOrPermission(user(), 2, 'x:any')).toThrow(ForbiddenException);
  });
});
