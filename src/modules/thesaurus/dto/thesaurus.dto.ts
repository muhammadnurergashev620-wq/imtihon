import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { ThesaurusRelationType } from '../../../generated/prisma/enums';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

export class RelationRuleDto {
  @ApiProperty() id!: number;
  @ApiProperty() languageId!: number;
  @ApiProperty() sourcePartOfSpeechId!: number;
  @ApiProperty() targetPartOfSpeechId!: number;
  @ApiProperty({ enum: ThesaurusRelationType, enumName: 'ThesaurusRelationType' })
  relationType!: ThesaurusRelationType;
}

export class CreateRelationRuleDto {
  @ApiProperty() @IsInt() @Min(1) languageId!: number;
  @ApiProperty() @IsInt() @Min(1) sourcePartOfSpeechId!: number;
  @ApiProperty() @IsInt() @Min(1) targetPartOfSpeechId!: number;

  @ApiProperty({ enum: ThesaurusRelationType, enumName: 'ThesaurusRelationType' })
  @IsEnum(ThesaurusRelationType)
  relationType!: ThesaurusRelationType;
}

export class UpdateRelationRuleDto {
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) sourcePartOfSpeechId?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) targetPartOfSpeechId?: number;

  @ApiPropertyOptional({ enum: ThesaurusRelationType, enumName: 'ThesaurusRelationType' })
  @IsOptional()
  @IsEnum(ThesaurusRelationType)
  relationType?: ThesaurusRelationType;
}

export class RelationRuleQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() languageId?: number;

  @ApiPropertyOptional({ enum: ThesaurusRelationType, enumName: 'ThesaurusRelationType' })
  @IsOptional()
  @IsEnum(ThesaurusRelationType)
  relationType?: ThesaurusRelationType;

  @ApiPropertyOptional({ enum: ['id', 'relationType'], default: 'id' })
  @IsOptional()
  @IsIn(['id', 'relationType'])
  sortBy: 'id' | 'relationType' = 'id';
}

export class CreateMeaningRelationDto {
  @ApiProperty() @IsInt() @Min(1) targetMeaningId!: number;

  @ApiProperty({ enum: ThesaurusRelationType, enumName: 'ThesaurusRelationType' })
  @IsEnum(ThesaurusRelationType)
  relationType!: ThesaurusRelationType;
}

export class RelatedMeaningDto {
  @ApiProperty() id!: number;
  @ApiProperty() value!: string;
  @ApiProperty({ nullable: true, type: String }) shortValue!: string | null;
  @ApiProperty({ type: Object, example: { id: 1, value: 'big' } }) word!: {
    id: number;
    value: string;
  };
}

export class MeaningRelationDto {
  @ApiProperty() sourceMeaningId!: number;
  @ApiProperty() targetMeaningId!: number;
  @ApiProperty({ enum: ThesaurusRelationType, enumName: 'ThesaurusRelationType' })
  relationType!: ThesaurusRelationType;
  @ApiProperty({ type: RelatedMeaningDto }) targetMeaning!: RelatedMeaningDto;
}
