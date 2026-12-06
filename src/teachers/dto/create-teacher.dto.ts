import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString } from 'class-validator';

export class CreateTeacherDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  userId!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  resume?: string;

  @ApiProperty({ example: 3 })
  @IsInt()
  yearsOfExperience!: number;

  @ApiProperty({ example: false })
  @IsBoolean()
  isHeadTeacher!: boolean;
}
