import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

export const AUDIO_PATH_PATTERN = /^\/uploads\/audio\/[A-Za-z0-9_-]+\.(mp3|ogg|wav|m4a|webm)$/;

export class PronunciationCategoryDto {
  @ApiProperty() id!: number;
  @ApiProperty() languageId!: number;
  @ApiProperty({ example: 'British English' }) title!: string;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
  @ApiProperty() position!: number;
}

export class CreatePronunciationCategoryDto {
  @ApiProperty({ description: 'Immutable after creation' }) @IsInt() @Min(1) languageId!: number;
  @ApiProperty({ maxLength: 128 }) @Trim() @IsString() @MinLength(1) @MaxLength(128) title!: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;
}

export class UpdatePronunciationCategoryDto extends PartialType(
  OmitType(CreatePronunciationCategoryDto, ['languageId'] as const),
) {}

export class PronunciationCategoryQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() languageId?: number;

  @ApiPropertyOptional({ enum: ['position', 'id', 'title'], default: 'position' })
  @IsOptional()
  @IsIn(['position', 'id', 'title'])
  sortBy: 'position' | 'id' | 'title' = 'position';
}

export class PronunciationDto {
  @ApiProperty() id!: number;
  @ApiProperty() wordId!: number;
  @ApiProperty() categoryId!: number;
  @ApiProperty({ example: '/ˈæp.əl/' }) value!: string;
  @ApiProperty({ nullable: true, type: String, example: '/uploads/audio/3f2a.mp3' }) audio!:
    string | null;
}

export class PronunciationWithCategoryDto extends PronunciationDto {
  @ApiProperty({ type: PronunciationCategoryDto }) category!: PronunciationCategoryDto;
}

export class CreatePronunciationDto {
  @ApiProperty({ description: 'Immutable after creation' }) @IsInt() @Min(1) wordId!: number;

  @ApiProperty({ description: "Must belong to the dictionary's source language" })
  @IsInt()
  @Min(1)
  categoryId!: number;

  @ApiProperty({ maxLength: 128, example: '/ˈæp.əl/' })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  value!: string;

  @ApiPropertyOptional({ nullable: true, description: 'Path returned by POST /files/audio' })
  @IsOptional()
  @IsString()
  @Matches(AUDIO_PATH_PATTERN, { message: 'audio must be a path returned by POST /files/audio' })
  @MaxLength(256)
  audio?: string | null;
}

export class UpdatePronunciationDto extends PartialType(
  OmitType(CreatePronunciationDto, ['wordId'] as const),
) {}

export class PronunciationQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() wordId?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() categoryId?: number;

  @ApiPropertyOptional({ enum: ['id', 'value'], default: 'id' })
  @IsOptional()
  @IsIn(['id', 'value'])
  sortBy: 'id' | 'value' = 'id';
}
