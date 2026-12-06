import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Gender } from '../../generated/prisma/client';

export class CreateUserDto {
  @ApiProperty({ example: 'ali' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  username!: string;

  @ApiProperty({ example: 'Ali' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  firstName!: string;

  @ApiProperty({ example: 'Valiyev' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  lastName!: string;

  @ApiPropertyOptional({ example: '/uploads/ali.png' })
  @IsOptional()
  @IsString()
  @MaxLength(256)
  profileImage?: string;

  @ApiProperty({ enum: Gender, example: 'male' })
  @IsEnum(Gender)
  gender!: Gender;

  @ApiProperty({ example: '2000-01-31' })
  @IsDateString()
  birthDate!: string;

  @ApiProperty({ example: 'secret123' })
  @IsString()
  @MinLength(6)
  @MaxLength(64)
  password!: string;
}
