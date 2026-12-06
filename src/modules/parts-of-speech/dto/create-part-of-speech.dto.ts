import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreatePartOfSpeechDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  languageId!: number;

  @ApiProperty({ example: 'noun' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  title!: string;

  @ApiPropertyOptional({ example: 'n' })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  shortTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  position?: number;
}
