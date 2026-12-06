import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { CefrLevel } from '../../../generated/prisma/enums';
import { Trim } from '../../../common/decorators/trim.decorator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

// ───────────── Words ─────────────

export class WordDto {
  @ApiProperty() id!: number;
  @ApiProperty() dictionaryId!: number;
  @ApiProperty() partOfSpeechId!: number;
  @ApiProperty({ example: 'Apple' }) value!: string;
  @ApiProperty({ example: 'apple', description: 'Server-computed' }) normalizedValue!: string;
}

export class CreateWordDto {
  @ApiProperty({ description: 'Immutable after creation' }) @IsInt() @Min(1) dictionaryId!: number;

  @ApiProperty({ description: 'Must belong to the dictionary source language' })
  @IsInt()
  @Min(1)
  partOfSpeechId!: number;

  @ApiProperty({ maxLength: 128, example: 'apple' })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  value!: string;
}

export class UpdateWordDto extends PartialType(
  OmitType(CreateWordDto, ['dictionaryId'] as const),
) {}

export class WordQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() dictionaryId?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() partOfSpeechId?: number;

  @ApiPropertyOptional({ description: 'Prefix of the normalized value' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  startsWith?: string;

  @ApiPropertyOptional({ enum: ['id', 'normalizedValue'], default: 'normalizedValue' })
  @IsOptional()
  @IsIn(['id', 'normalizedValue'])
  sortBy: 'id' | 'normalizedValue' = 'normalizedValue';
}

// ───────────── Meanings ─────────────

export class MeaningDto {
  @ApiProperty() id!: number;
  @ApiProperty() wordId!: number;
  @ApiProperty({ nullable: true, type: String }) shortValue!: string | null;
  @ApiProperty() value!: string;
  @ApiProperty({ nullable: true, type: String }) normalizedValue!: string | null;
  @ApiProperty({ nullable: true, type: String }) notes!: string | null;
  @ApiProperty({ enum: CefrLevel, enumName: 'CefrLevel', nullable: true })
  cefrLevel!: CefrLevel | null;
  @ApiProperty() position!: number;
}

export class CreateMeaningDto {
  @ApiPropertyOptional({ maxLength: 128, nullable: true })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(128)
  shortValue?: string | null;

  @ApiProperty({ example: 'the round fruit of a tree of the rose family' })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  value!: string;

  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(10_000) notes?:
    string | null;

  @ApiPropertyOptional({ enum: CefrLevel, enumName: 'CefrLevel', nullable: true })
  @IsOptional()
  @IsEnum(CefrLevel)
  cefrLevel?: CefrLevel | null;
}

export class UpdateMeaningDto extends PartialType(CreateMeaningDto) {}

// ───────────── Translations ─────────────

export class TranslationDto {
  @ApiProperty() id!: number;
  @ApiProperty({ description: 'Derived from the meaning' }) dictionaryId!: number;
  @ApiProperty({ description: 'Derived from the meaning' }) wordId!: number;
  @ApiProperty() meaningId!: number;
  @ApiProperty({ example: 'olma' }) value!: string;
  @ApiProperty() normalizedValue!: string;
  @ApiProperty({ nullable: true, type: String }) notes!: string | null;
  @ApiProperty() position!: number;
}

export class CreateTranslationDto {
  @ApiProperty({ maxLength: 512, example: 'olma' })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(512)
  value!: string;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(10_000) notes?:
    string | null;
}

export class UpdateTranslationDto extends PartialType(CreateTranslationDto) {}

// ───────────── Examples ─────────────

export class ExampleDto {
  @ApiProperty() id!: number;
  @ApiProperty() meaningId!: number;
  @ApiProperty({ example: 'She ate an apple.' }) value!: string;
  @ApiProperty({ example: 'everyday', description: 'Usage label / register' }) usage!: string;
}

export class CreateExampleDto {
  @ApiProperty() @Trim() @IsString() @MinLength(1) @MaxLength(5000) value!: string;
  @ApiProperty({ example: 'everyday' })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  usage!: string;
}

export class UpdateExampleDto extends PartialType(CreateExampleDto) {}

// ───────────── Collocations ─────────────

export class CollocationDto {
  @ApiProperty() id!: number;
  @ApiProperty() meaningId!: number;
  @ApiProperty({ example: 'apple pie' }) value!: string;
  @ApiProperty() normalizedValue!: string;
  @ApiProperty({ nullable: true, type: String }) notes!: string | null;
  @ApiProperty() position!: number;
}

export class CreateCollocationDto {
  @ApiProperty({ maxLength: 256 }) @Trim() @IsString() @MinLength(1) @MaxLength(256) value!: string;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsString() @MaxLength(10_000) notes?:
    string | null;
}

export class UpdateCollocationDto extends PartialType(CreateCollocationDto) {}
