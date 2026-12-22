import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

export class QueryDuelLeaderboardDto {
  @ApiPropertyOptional({ enum: ['week', 'all'], default: 'week' })
  @IsOptional()
  @IsIn(['week', 'all'])
  period?: 'week' | 'all';
}
