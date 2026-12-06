import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { LearningStatus } from '../../../../generated/prisma/client';

export class UpdateProgressDto {
  @ApiProperty({ enum: LearningStatus, example: 'learning' })
  @IsEnum(LearningStatus)
  status!: LearningStatus;
}
