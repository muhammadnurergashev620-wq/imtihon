import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreatePronunciationDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  wordId!: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  categoryId!: number;

  @ApiProperty({ example: '/ˈæp.əl/' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  value!: string;

  @ApiPropertyOptional({ example: 'https://example.com/apple.mp3' })
  @IsOptional()
  @IsString()
  @MaxLength(256)
  audio?: string;
}
