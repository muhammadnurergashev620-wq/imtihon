import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';

export class SearchQueryDto {
  @ApiProperty({
    example: 'olma',
    description: 'Normalized server-side (case, apostrophes, spaces)',
  })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  q!: string;

  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(1) dictionaryId?: number;

  @ApiPropertyOptional({ default: 20, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}

export type MatchType = 'exact' | 'prefix' | 'fuzzy';

export class WordHitDto {
  @ApiProperty() id!: number;
  @ApiProperty() dictionaryId!: number;
  @ApiProperty() partOfSpeechId!: number;
  @ApiProperty() value!: string;
  @ApiProperty() normalizedValue!: string;
  @ApiProperty({ enum: ['exact', 'prefix', 'fuzzy'] }) match!: MatchType;
  @ApiProperty({ description: 'Trigram similarity 0..1' }) score!: number;
}

export class TranslationHitDto {
  @ApiProperty() id!: number;
  @ApiProperty() dictionaryId!: number;
  @ApiProperty() wordId!: number;
  @ApiProperty() meaningId!: number;
  @ApiProperty() value!: string;
  @ApiProperty() wordValue!: string;
  @ApiProperty({ enum: ['exact', 'prefix', 'fuzzy'] }) match!: MatchType;
  @ApiProperty() score!: number;
}

export class SearchResultDto {
  @ApiProperty({ example: 'olma' }) query!: string;
  @ApiProperty({ type: [WordHitDto] }) words!: WordHitDto[];
  @ApiProperty({ type: [TranslationHitDto] }) translations!: TranslationHitDto[];
}
