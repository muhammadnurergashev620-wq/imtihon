import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateWordDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  dictionaryId!: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  partOfSpeechId!: number;

  @ApiProperty({ example: 'apple' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  value!: string;
}
