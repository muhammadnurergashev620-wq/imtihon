import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../dto/error-response.dto';

/** Documents the shared error responses on a protected controller. */
export const ApiStandardErrors = (): ClassDecorator & MethodDecorator =>
  applyDecorators(
    ApiBearerAuth(),
    ApiBadRequestResponse({
      description: 'Validation or business rule failed',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'Missing or invalid access token',
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'Missing permission or not the owner',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({ description: 'Resource not found', type: ErrorResponseDto }),
    ApiConflictResponse({ description: 'Unique or reference conflict', type: ErrorResponseDto }),
    ApiTooManyRequestsResponse({ description: 'Rate limit exceeded', type: ErrorResponseDto }),
  );
