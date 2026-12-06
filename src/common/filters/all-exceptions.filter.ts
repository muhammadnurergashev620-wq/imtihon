import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Prisma } from '../../generated/prisma/client';
import { ErrorResponseDto } from '../dto/error-response.dto';

interface Mapped {
  status: number;
  message: string;
  details?: unknown;
}

/** Maps Prisma known request errors to HTTP errors (P2002/P2003 → 409, P2025 → 404). */
export function mapPrismaError(error: Prisma.PrismaClientKnownRequestError): Mapped | null {
  const meta = error.meta ?? {};
  switch (error.code) {
    case 'P2002':
      return {
        status: HttpStatus.CONFLICT,
        message: 'A record with the same unique value already exists',
        details: { target: meta.target ?? extractAdapterFields(meta) },
      };
    case 'P2003':
      return {
        status: HttpStatus.CONFLICT,
        message:
          'The operation violates a reference: the record is in use or a referenced record does not exist',
        details: { field: meta.field_name ?? meta.constraint ?? null },
      };
    case 'P2025':
      return {
        status: HttpStatus.NOT_FOUND,
        message: typeof meta.cause === 'string' ? meta.cause : 'Record not found',
      };
    case 'P2000':
      return { status: HttpStatus.BAD_REQUEST, message: 'A value is too long for its column' };
    default:
      return null;
  }
}

function extractAdapterFields(meta: Record<string, unknown>): unknown {
  // Driver adapters report constraint info under `driverAdapterError`.
  const cause = (
    meta.driverAdapterError as { cause?: { constraint?: { fields?: string[] } } } | undefined
  )?.cause;
  return cause?.constraint?.fields ?? null;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const { status, message, details } = this.resolve(exception);
    if (status >= 500) {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }

    const body: ErrorResponseDto = {
      statusCode: status,
      error: httpErrorName(status),
      message,
      ...(details === undefined ? {} : { details }),
      path: request.originalUrl ?? request.url,
      timestamp: new Date().toISOString(),
    };
    response.status(status).json(body);
  }

  private resolve(exception: unknown): Mapped {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') return { status, message: res };
      const obj = res as { message?: unknown; details?: unknown };
      if (Array.isArray(obj.message)) {
        // class-validator errors from ValidationPipe
        return { status, message: 'Validation failed', details: obj.message };
      }
      return {
        status,
        message: typeof obj.message === 'string' ? obj.message : exception.message,
        details: obj.details,
      };
    }
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const mapped = mapPrismaError(exception);
      if (mapped) return mapped;
    }
    if (exception instanceof Prisma.PrismaClientValidationError) {
      return { status: HttpStatus.BAD_REQUEST, message: 'Invalid query arguments' };
    }
    return { status: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Internal server error' };
  }
}

function httpErrorName(status: number): string {
  const name = HttpStatus[status] as string | undefined;
  if (!name) return 'Error';
  return name
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
