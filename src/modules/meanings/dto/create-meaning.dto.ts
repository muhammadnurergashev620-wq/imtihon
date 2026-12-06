import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { CefrLevel } from '../../../../generated/prisma/client';

export class CreateMeaningDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  wordId!: number;

  @ApiPropertyOptional({ example: 'fruit' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  shortValue?: string;

  @ApiProperty({ example: 'A round fruit with red or green skin' })
  @IsString()
  @IsNotEmpty()
  value!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ enum: CefrLevel, example: 'a1' })
  @IsOptional()
  @IsEnum(CefrLevel)
  cefrLevel?: CefrLevel;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  position?: number;
}
