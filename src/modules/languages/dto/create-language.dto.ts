import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateLanguageDto {
  @ApiProperty({ example: 'English' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  title!: string;

  @ApiProperty({ example: 'English' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  nativeTitle!: string;

  @ApiProperty({ example: 'en' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(8)
  shortCode!: string;

  @ApiProperty({ example: false })
  @IsBoolean()
  isRtl!: boolean;
}
