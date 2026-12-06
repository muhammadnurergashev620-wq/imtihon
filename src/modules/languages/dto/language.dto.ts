import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

export class LanguageDto {
  @ApiProperty() id!: number;
  @ApiProperty({ example: 'Uzbek' }) title!: string;
  @ApiProperty({ example: 'Oʻzbekcha' }) nativeTitle!: string;
  @ApiProperty({ example: 'uz' }) shortCode!: string;
  @ApiProperty() isRtl!: boolean;
}

export class CreateLanguageDto {
  @ApiProperty({ maxLength: 64, example: 'Uzbek' })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  title!: string;

  @ApiProperty({ maxLength: 64, example: 'Oʻzbekcha' })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  nativeTitle!: string;

  @ApiProperty({ maxLength: 8, example: 'uz', description: 'BCP 47-like code' })
  @Trim()
  @IsString()
  @Matches(/^[a-z]{2,3}(-[A-Za-z0-9]{2,4})?$/, {
    message: 'shortCode must look like uz, en, uz-Cyrl',
  })
  @MaxLength(8)
  shortCode!: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isRtl?: boolean;
}

export class UpdateLanguageDto extends PartialType(CreateLanguageDto) {}

export class LanguageQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Substring of title, native title or code' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: ['id', 'title', 'shortCode'], default: 'title' })
  @IsOptional()
  @IsIn(['id', 'title', 'shortCode'])
  sortBy: 'id' | 'title' | 'shortCode' = 'title';
}
