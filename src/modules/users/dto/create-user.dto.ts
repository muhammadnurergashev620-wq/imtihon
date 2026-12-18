import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Gender } from '../../../../generated/prisma/client';
import { Roles } from '../../../common/enum';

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

  @ApiPropertyOptional({ example: 'https://example.com/ali.png' })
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

  @ApiPropertyOptional({
    enum: [Roles.ADMIN, Roles.CENTER_ADMIN, Roles.TEACHER, Roles.STUDENT],
    example: Roles.TEACHER,
  })
  @IsOptional()
  @IsIn([Roles.ADMIN, Roles.CENTER_ADMIN, Roles.TEACHER, Roles.STUDENT])
  role?: Roles;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  centerId?: number;
}
