import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ROLES_KEY } from '../decorator/roles.decorator';
import { Roles } from '../enum';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const requiredRoles = this.reflector.getAllAndOverride<Roles[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) {
      return true;
    }
    const req = context.switchToHttp().getRequest<Request & { user?: { role: Roles } }>();
    const user = req.user;
    if (!user) {
      throw new ForbiddenException('User not found');
    }
    if (user.role === Roles.SUPERADMIN || requiredRoles.includes(user.role)) {
      return true;
    }
    throw new ForbiddenException('You do not have access');
  }
}
