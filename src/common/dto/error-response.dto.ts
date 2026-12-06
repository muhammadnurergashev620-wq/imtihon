import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** The single error format returned by every endpoint. */
export class ErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode!: number;

  @ApiProperty({ example: 'Bad Request' })
  error!: string;

  @ApiProperty({ example: 'Validation failed' })
  message!: string;

  @ApiPropertyOptional({
    description: 'Extra structured information (validation errors, conflicting fields, ...)',
  })
  details?: unknown;

  @ApiProperty({ example: '/api/v1/words' })
  path!: string;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  timestamp!: string;
}
