import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateTranslationDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  meaningId!: number;

  @ApiProperty({ example: 'olma' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  value!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  position?: number;
}
