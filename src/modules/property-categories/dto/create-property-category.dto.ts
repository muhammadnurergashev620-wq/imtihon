import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreatePropertyCategoryDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  languageId!: number;

  @ApiProperty({ example: 'number' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  isMutuallyExclusive!: boolean;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  position?: number;
}
