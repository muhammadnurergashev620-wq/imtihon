import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateCollocationDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  meaningId!: number;

  @ApiProperty({ example: 'apple pie' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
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
