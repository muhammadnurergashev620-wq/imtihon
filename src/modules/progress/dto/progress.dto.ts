import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional } from 'class-validator';
import { LearningStatus } from '../../../generated/prisma/enums';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';
import { WordDto } from '../../words/dto/words.dto';

export class ProgressDto {
  @ApiProperty() userId!: number;
  @ApiProperty() wordId!: number;
  @ApiProperty({ enum: LearningStatus, enumName: 'LearningStatus' }) status!: LearningStatus;
  @ApiProperty({ type: WordDto }) word!: WordDto;
}

export class SetProgressDto {
  @ApiPropertyOptional({
    enum: LearningStatus,
    enumName: 'LearningStatus',
    default: LearningStatus.new,
  })
  @IsOptional()
  @IsEnum(LearningStatus)
  status?: LearningStatus;
}

export class ProgressQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: LearningStatus, enumName: 'LearningStatus' })
  @IsOptional()
  @IsEnum(LearningStatus)
  status?: LearningStatus;

  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() dictionaryId?: number;

  @ApiPropertyOptional({ enum: ['wordId', 'status'], default: 'wordId' })
  @IsOptional()
  @IsIn(['wordId', 'status'])
  sortBy: 'wordId' | 'status' = 'wordId';
}

export class ProgressSummaryDto {
  @ApiProperty() new!: number;
  @ApiProperty() learning!: number;
  @ApiProperty() mastered!: number;
}
