import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { Prisma } from '../../generated/prisma/client';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    let statusCode = HttpStatus.BAD_REQUEST;
    let message = 'Database error';

    if (exception.code === 'P2002') {
      statusCode = HttpStatus.CONFLICT;
      message = 'This record already exists';
    } else if (exception.code === 'P2003') {
      statusCode = HttpStatus.CONFLICT;
      message = 'Related record not found or record is in use';
    } else if (exception.code === 'P2025') {
      statusCode = HttpStatus.NOT_FOUND;
      message = 'Record not found';
    }

    response.status(statusCode).json({ statusCode, message });
  }
}
