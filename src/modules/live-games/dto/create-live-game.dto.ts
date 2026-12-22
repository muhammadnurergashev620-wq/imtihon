import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateLiveGameDto {
  @ApiProperty({ example: [3, 4], description: "The teacher's own word lists" })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @IsInt({ each: true })
  wordListIds!: number[];

  @ApiProperty({ example: 10, description: '0 = all words of the lists (up to 100)' })
  @IsInt()
  @Min(0)
  @Max(100)
  questionCount!: number;

  @ApiProperty({ example: 20, enum: [10, 15, 20, 30] })
  @IsIn([10, 15, 20, 30])
  secondsPerQuestion!: number;

  @ApiProperty({ example: 'en-uz', enum: ['en-uz', 'uz-en'] })
  @IsIn(['en-uz', 'uz-en'])
  direction!: 'en-uz' | 'uz-en';

  @ApiPropertyOptional({ example: '7-A sinf, hayvonlar' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  title?: string;
}
