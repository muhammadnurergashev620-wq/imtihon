import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString } from 'class-validator';

export class CreateExampleDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  meaningId!: number;

  @ApiProperty({ example: 'I eat an apple every day.' })
  @IsString()
  @IsNotEmpty()
  value!: string;

  @ApiProperty({ example: 'everyday' })
  @IsString()
  @IsNotEmpty()
  usage!: string;
}
