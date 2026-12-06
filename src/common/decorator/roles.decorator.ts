import { SetMetadata } from '@nestjs/common';
import { Roles } from '../enum';

export const ROLES_KEY = 'roles';

export const AccessRoles = (...roles: Roles[]) => SetMetadata(ROLES_KEY, roles);
