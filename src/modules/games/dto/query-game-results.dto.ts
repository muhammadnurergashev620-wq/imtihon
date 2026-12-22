import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional } from 'class-validator';
import { GameKind } from '../../../../generated/prisma/client';

export class QueryGameResultsDto {
  @ApiPropertyOptional({ enum: GameKind })
  @IsOptional()
  @IsEnum(GameKind)
  game?: GameKind;
}

export class QueryLeaderboardDto {
  @ApiPropertyOptional({ enum: GameKind, description: 'Empty: all games together' })
  @IsOptional()
  @IsEnum(GameKind)
  game?: GameKind;

  @ApiPropertyOptional({ enum: ['week', 'all'], default: 'week' })
  @IsOptional()
  @IsIn(['week', 'all'])
  period: 'week' | 'all' = 'week';
}
