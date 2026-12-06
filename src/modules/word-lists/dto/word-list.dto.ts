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
  ValidateIf,
} from 'class-validator';
import { ToBoolean, Trim } from '../../../common/decorators/trim.decorator';
import { ReorderDto } from '../../../common/dto/common.dto';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';
import { WordDto } from '../../words/dto/words.dto';

// ───────────── Categories ─────────────

export class WordListCategoryDto {
  @ApiProperty() id!: number;
  @ApiProperty() userId!: number;
  @ApiProperty() dictionaryId!: number;
  @ApiProperty({ nullable: true, type: Number }) parentId!: number | null;
  @ApiProperty() title!: string;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
  @ApiProperty({ description: 'Number of direct lists (server-managed)' }) listCount!: number;
  @ApiProperty({ description: 'Words in direct lists (server-managed)' }) wordCount!: number;
  @ApiProperty() position!: number;
}

export class WordListCategoryTreeDto extends WordListCategoryDto {
  @ApiProperty({ type: () => [WordListCategoryTreeDto] }) children!: WordListCategoryTreeDto[];
}

export class CreateWordListCategoryDto {
  @ApiProperty({ description: 'Immutable after creation' }) @IsInt() @Min(1) dictionaryId!: number;

  @ApiPropertyOptional({
    nullable: true,
    type: Number,
    description: 'Parent of the same user and dictionary',
  })
  @IsOptional()
  @ValidateIf((_o, value) => value !== null)
  @IsInt()
  @Min(1)
  parentId?: number | null;

  @ApiProperty({ maxLength: 128 }) @Trim() @IsString() @MinLength(1) @MaxLength(128) title!: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(10_000)
  description?: string | null;
}

export class UpdateWordListCategoryDto extends PartialType(
  OmitType(CreateWordListCategoryDto, ['dictionaryId'] as const),
) {}

export class OwnerQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: "Another user's data (requires word-lists:manage-any); default: self",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  userId?: number;
}

export class WordListCategoryQueryDto extends OwnerQueryDto {
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() dictionaryId?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() parentId?: number;
  @ApiPropertyOptional() @IsOptional() @ToBoolean() @IsBoolean() rootOnly?: boolean;

  @ApiPropertyOptional({ enum: ['position', 'id', 'title', 'wordCount'], default: 'position' })
  @IsOptional()
  @IsIn(['position', 'id', 'title', 'wordCount'])
  sortBy: 'position' | 'id' | 'title' | 'wordCount' = 'position';
}

export class WordListCategoryTreeQueryDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) dictionaryId!: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() userId?: number;
}

export class ReorderWordListCategoriesDto extends ReorderDto {
  @ApiProperty() @IsInt() @Min(1) dictionaryId!: number;

  @ApiProperty({ nullable: true, type: Number })
  @ValidateIf((_o, value) => value !== null)
  @IsInt()
  @Min(1)
  parentId!: number | null;

  @ApiPropertyOptional({ description: 'Owner (default: self)' })
  @IsOptional()
  @IsInt()
  userId?: number;
}

// ───────────── Lists ─────────────

export class WordListDto {
  @ApiProperty() id!: number;
  @ApiProperty() categoryId!: number;
  @ApiProperty() title!: string;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
  @ApiProperty({ description: 'Server-managed' }) wordCount!: number;
  @ApiProperty() position!: number;
}

export class CreateWordListDto {
  @ApiProperty() @IsInt() @Min(1) categoryId!: number;
  @ApiProperty({ maxLength: 128 }) @Trim() @IsString() @MinLength(1) @MaxLength(128) title!: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(10_000)
  description?: string | null;
}

export class UpdateWordListDto extends PartialType(CreateWordListDto) {}

export class WordListQueryDto extends OwnerQueryDto {
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() categoryId?: number;

  @ApiPropertyOptional({ enum: ['position', 'id', 'title', 'wordCount'], default: 'position' })
  @IsOptional()
  @IsIn(['position', 'id', 'title', 'wordCount'])
  sortBy: 'position' | 'id' | 'title' | 'wordCount' = 'position';
}

export class ReorderWordListsDto extends ReorderDto {
  @ApiProperty() @IsInt() @Min(1) categoryId!: number;
}

// ───────────── Items ─────────────

export class AddWordListItemDto {
  @ApiProperty({ description: "Must belong to the category's dictionary" })
  @IsInt()
  @Min(1)
  wordId!: number;
}

export class WordListItemDto {
  @ApiProperty() wordListId!: number;
  @ApiProperty() wordId!: number;
  @ApiProperty() position!: number;
  @ApiProperty({ type: WordDto }) word!: WordDto;
}

export class ReorderItemsDto extends ReorderDto {
  @ApiProperty({ type: [Number], description: 'Word ids in the new order' }) declare ids: number[];
}
