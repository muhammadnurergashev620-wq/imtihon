import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreatePermissionDto {
  @ApiProperty({ example: 'words' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  resource!: string;

  @ApiProperty({ example: 'create' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  action!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: false })
  @IsBoolean()
  isTeacherOnly!: boolean;

  @ApiProperty({ example: false })
  @IsBoolean()
  isStudentOnly!: boolean;
}
