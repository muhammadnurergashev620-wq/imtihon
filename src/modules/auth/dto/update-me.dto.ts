import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Gender } from '../../../../generated/prisma/client';

export class UpdateMeDto {
  @ApiPropertyOptional({ example: 'Ali' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  firstName?: string;

  @ApiPropertyOptional({ example: 'Valiyev' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  lastName?: string;

  @ApiPropertyOptional({ example: 'https://example.com/ali.png' })
  @IsOptional()
  @IsString()
  @MaxLength(256)
  profileImage?: string;

  @ApiPropertyOptional({ enum: Gender, example: 'male' })
  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;
}
