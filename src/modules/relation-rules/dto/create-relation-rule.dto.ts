import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt } from 'class-validator';
import { ThesaurusRelationType } from '../../../../generated/prisma/client';

export class CreateRelationRuleDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  languageId!: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  sourcePartOfSpeechId!: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  targetPartOfSpeechId!: number;

  @ApiProperty({ enum: ThesaurusRelationType, example: 'synonym' })
  @IsEnum(ThesaurusRelationType)
  relationType!: ThesaurusRelationType;
}
