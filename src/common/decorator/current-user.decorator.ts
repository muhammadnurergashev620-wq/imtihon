import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';

export const UserId = createParamDecorator((data: unknown, ctx: ExecutionContext) => {
  const req = ctx.switchToHttp().getRequest<Request & { user?: { sub: number } }>();
  if (!req.user) {
    throw new UnauthorizedException('User not found');
  }
  return req.user.sub;
});
