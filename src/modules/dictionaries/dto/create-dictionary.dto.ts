import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateDictionaryDto {
  @ApiProperty({ example: 'English - Uzbek' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  title!: string;

  @ApiPropertyOptional({ example: 'Main dictionary' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  sourceLanguageId!: number;

  @ApiProperty({ example: 2 })
  @IsInt()
  targetLanguageId!: number;

  @ApiProperty({ example: true })
  @IsBoolean()
  isActive!: boolean;
}
