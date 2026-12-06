import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt } from 'class-validator';
import { ThesaurusRelationType } from '../../../../generated/prisma/client';

export class CreateMeaningRelationDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  sourceMeaningId!: number;

  @ApiProperty({ example: 2 })
  @IsInt()
  targetMeaningId!: number;

  @ApiProperty({ enum: ThesaurusRelationType, example: 'synonym' })
  @IsEnum(ThesaurusRelationType)
  relationType!: ThesaurusRelationType;
}
