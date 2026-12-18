import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { Roles } from '../enum';

export type RequestUser = { sub: number; role: Roles; centerId: number | null };

function getUser(ctx: ExecutionContext) {
  const req = ctx.switchToHttp().getRequest<Request & { user?: RequestUser }>();
  if (!req.user) {
    throw new UnauthorizedException('User not found');
  }
  return req.user;
}

export const UserId = createParamDecorator((data: unknown, ctx: ExecutionContext) => {
  return getUser(ctx).sub;
});

export const CurrentUser = createParamDecorator((data: unknown, ctx: ExecutionContext) => {
  return getUser(ctx);
});
