import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class SaveMistakesDto {
  @ApiProperty({ example: "Blitz xatolari 19.12" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  title!: string;

  @ApiProperty({ example: [1, 2, 3] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @IsInt({ each: true })
  wordIds!: number[];
}
