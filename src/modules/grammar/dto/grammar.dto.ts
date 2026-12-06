import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';
import { ReorderDto } from '../../../common/dto/common.dto';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

// ───────────── Parts of speech ─────────────

export class PartOfSpeechDto {
  @ApiProperty() id!: number;
  @ApiProperty() languageId!: number;
  @ApiProperty({ example: 'noun' }) title!: string;
  @ApiProperty({ nullable: true, type: String, example: 'n.' }) shortTitle!: string | null;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
  @ApiProperty() position!: number;
}

export class CreatePartOfSpeechDto {
  @ApiProperty({ description: 'Immutable after creation' }) @IsInt() @Min(1) languageId!: number;

  @ApiProperty({ maxLength: 64 }) @Trim() @IsString() @MinLength(1) @MaxLength(64) title!: string;

  @ApiPropertyOptional({ maxLength: 16, nullable: true })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(16)
  shortTitle?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(10_000)
  description?: string | null;
}

export class UpdatePartOfSpeechDto extends PartialType(
  OmitType(CreatePartOfSpeechDto, ['languageId'] as const),
) {}

export class PartOfSpeechQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() languageId?: number;

  @ApiPropertyOptional({ enum: ['position', 'id', 'title'], default: 'position' })
  @IsOptional()
  @IsIn(['position', 'id', 'title'])
  sortBy: 'position' | 'id' | 'title' = 'position';
}

export class ReorderByLanguageDto extends ReorderDto {
  @ApiProperty() @IsInt() @Min(1) languageId!: number;
}

// ───────────── Property categories ─────────────

export class PropertyCategoryDto {
  @ApiProperty() id!: number;
  @ApiProperty() languageId!: number;
  @ApiProperty({ example: 'countability' }) title!: string;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
  @ApiProperty() isMutuallyExclusive!: boolean;
  @ApiProperty() position!: number;
}

export class CreatePropertyCategoryDto {
  @ApiProperty({ description: 'Immutable after creation' }) @IsInt() @Min(1) languageId!: number;

  @ApiProperty({ maxLength: 64 }) @Trim() @IsString() @MinLength(1) @MaxLength(64) title!: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(10_000)
  description?: string | null;

  @ApiPropertyOptional({
    default: false,
    description: 'At most one property of this category per meaning',
  })
  @IsOptional()
  @IsBoolean()
  isMutuallyExclusive?: boolean;
}

export class UpdatePropertyCategoryDto extends PartialType(
  OmitType(CreatePropertyCategoryDto, ['languageId'] as const),
) {}

export class PropertyCategoryQueryDto extends PartOfSpeechQueryDto {
  @ApiPropertyOptional({ description: 'Only categories linked to this part of speech' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  partOfSpeechId?: number;
}

// ───────────── Properties ─────────────

export class PropertyDto {
  @ApiProperty() id!: number;
  @ApiProperty() categoryId!: number;
  @ApiProperty({ example: 'countable' }) value!: string;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
  @ApiProperty() position!: number;
}

export class CreatePropertyDto {
  @ApiProperty({ description: 'Immutable after creation' }) @IsInt() @Min(1) categoryId!: number;

  @ApiProperty({ maxLength: 64 }) @Trim() @IsString() @MinLength(1) @MaxLength(64) value!: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(10_000)
  description?: string | null;
}

export class UpdatePropertyDto extends PartialType(
  OmitType(CreatePropertyDto, ['categoryId'] as const),
) {}

export class PropertyQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() categoryId?: number;

  @ApiPropertyOptional({ enum: ['position', 'id', 'value'], default: 'position' })
  @IsOptional()
  @IsIn(['position', 'id', 'value'])
  sortBy: 'position' | 'id' | 'value' = 'position';
}

export class ReorderPropertiesDto extends ReorderDto {
  @ApiProperty() @IsInt() @Min(1) categoryId!: number;
}
