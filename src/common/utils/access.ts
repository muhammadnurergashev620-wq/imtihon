import { ForbiddenException } from '@nestjs/common';
import { AuthUser } from '../types/auth-user';

export function hasPermission(user: AuthUser, permission: string): boolean {
  return user.permissions.has(permission);
}

/**
 * Business rule 12: a user may act on a resource they own; acting on someone
 * else's resource requires an explicit permission.
 */
export function assertOwnerOrPermission(user: AuthUser, ownerId: number, permission: string): void {
  if (user.id !== ownerId && !hasPermission(user, permission)) {
    throw new ForbiddenException(`Not the owner; requires permission ${permission}`);
  }
}
