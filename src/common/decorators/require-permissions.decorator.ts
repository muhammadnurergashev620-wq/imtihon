import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiForbiddenResponse } from '@nestjs/swagger';
import { ErrorResponseDto } from '../dto/error-response.dto';

export const PERMISSIONS_KEY = 'requiredPermissions';

/** Requires ALL listed `resource:action` permissions. */
export const RequirePermissions = (...permissions: string[]): MethodDecorator & ClassDecorator =>
  applyDecorators(
    SetMetadata(PERMISSIONS_KEY, permissions),
    ApiForbiddenResponse({
      description: `Requires permissions: ${permissions.join(', ')}`,
      type: ErrorResponseDto,
    }),
  );
