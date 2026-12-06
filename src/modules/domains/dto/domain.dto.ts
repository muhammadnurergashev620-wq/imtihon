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

export class DomainDto {
  @ApiProperty() id!: number;
  @ApiProperty() languageId!: number;
  @ApiProperty({ nullable: true, type: Number }) parentId!: number | null;
  @ApiProperty({ example: 'Medicine' }) title!: string;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
  @ApiProperty() position!: number;
}

export class DomainTreeNodeDto extends DomainDto {
  @ApiProperty({ type: () => [DomainTreeNodeDto] }) children!: DomainTreeNodeDto[];
}

export class CreateDomainDto {
  @ApiProperty({ description: 'Immutable after creation' }) @IsInt() @Min(1) languageId!: number;

  @ApiPropertyOptional({ nullable: true, type: Number, description: 'Parent in the same language' })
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

export class UpdateDomainDto extends PartialType(
  OmitType(CreateDomainDto, ['languageId'] as const),
) {}

export class DomainQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() languageId?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() parentId?: number;

  @ApiPropertyOptional({ description: 'Only top-level domains' })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  rootOnly?: boolean;

  @ApiPropertyOptional({ enum: ['position', 'id', 'title'], default: 'position' })
  @IsOptional()
  @IsIn(['position', 'id', 'title'])
  sortBy: 'position' | 'id' | 'title' = 'position';
}

export class DomainTreeQueryDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) languageId!: number;
}

export class ReorderDomainsDto extends ReorderDto {
  @ApiProperty() @IsInt() @Min(1) languageId!: number;

  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'Siblings under this parent (null = roots)',
  })
  @ValidateIf((_o, value) => value !== null)
  @IsInt()
  @Min(1)
  parentId!: number | null;
}
