import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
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
import { ToBoolean, Trim } from '../../../common/decorators/trim.decorator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';
import { LanguageDto } from '../../languages/dto/language.dto';

export class DictionaryDto {
  @ApiProperty() id!: number;
  @ApiProperty() title!: string;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
  @ApiProperty() sourceLanguageId!: number;
  @ApiProperty() targetLanguageId!: number;
  @ApiProperty({ description: 'Server-managed' }) wordCount!: number;
  @ApiProperty() isActive!: boolean;
}

export class DictionaryDetailDto extends DictionaryDto {
  @ApiProperty({ type: LanguageDto }) sourceLanguage!: LanguageDto;
  @ApiProperty({ type: LanguageDto }) targetLanguage!: LanguageDto;
}

export class CreateDictionaryDto {
  @ApiProperty({ maxLength: 128, example: 'English–Uzbek' })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  title!: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ApiProperty() @IsInt() @Min(1) sourceLanguageId!: number;

  @ApiProperty({ description: 'May equal sourceLanguageId for a monolingual dictionary' })
  @IsInt()
  @Min(1)
  targetLanguageId!: number;

  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() isActive?: boolean;
}

export class UpdateDictionaryDto extends PartialType(CreateDictionaryDto) {}

export class DictionaryQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() search?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sourceLanguageId?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() targetLanguageId?: number;

  @ApiPropertyOptional({ description: 'Ignored (always true) without dictionaries:read-inactive' })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ enum: ['id', 'title', 'wordCount'], default: 'id' })
  @IsOptional()
  @IsIn(['id', 'title', 'wordCount'])
  sortBy: 'id' | 'title' | 'wordCount' = 'id';
}
