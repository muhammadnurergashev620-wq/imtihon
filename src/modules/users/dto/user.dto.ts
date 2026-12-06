import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxDate,
  MaxLength,
  Min,
  MinDate,
  MinLength,
} from 'class-validator';
import { Gender } from '../../../generated/prisma/enums';
import { ToBoolean, Trim } from '../../../common/decorators/trim.decorator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

// ───────────── Responses ─────────────

export class StudentDto {
  @ApiProperty() userId!: number;
  @ApiProperty() rating!: number;
}

export class TeacherDto {
  @ApiProperty() userId!: number;
  @ApiProperty({ nullable: true, type: String }) resume!: string | null;
  @ApiProperty() yearsOfExperience!: number;
  @ApiProperty() isHeadTeacher!: boolean;
}

/** Public user representation — never contains the password hash (rule 13). */
export class UserDto {
  @ApiProperty() id!: number;
  @ApiProperty() username!: string;
  @ApiProperty() firstName!: string;
  @ApiProperty() lastName!: string;
  @ApiProperty({ nullable: true, type: String }) profileImage!: string | null;
  @ApiProperty({ enum: Gender, enumName: 'Gender' }) gender!: Gender;
  @ApiProperty({ type: String, format: 'date' }) birthDate!: Date;
}

export class UserDetailDto extends UserDto {
  @ApiProperty({ type: StudentDto, nullable: true }) student!: StudentDto | null;
  @ApiProperty({ type: TeacherDto, nullable: true }) teacher!: TeacherDto | null;
}

export class PhoneNumberDto {
  @ApiProperty() id!: number;
  @ApiProperty() userId!: number;
  @ApiProperty({ example: '+998901234567' }) phoneNumber!: string;
}

// ───────────── Users ─────────────

export const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,64}$/;

export class CreateUserDto {
  @ApiProperty({ example: 'alisher_n', pattern: USERNAME_PATTERN.source })
  @Trim()
  @IsString()
  @Matches(USERNAME_PATTERN, {
    message: 'username may contain letters, digits, _ . - (3-64 chars)',
  })
  username!: string;

  @ApiProperty({ maxLength: 32, example: 'Alisher' })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  firstName!: string;

  @ApiProperty({ maxLength: 32, example: 'Navoiy' })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  lastName!: string;

  @ApiProperty({ enum: Gender, enumName: 'Gender' })
  @IsEnum(Gender)
  gender!: Gender;

  @ApiProperty({ type: String, format: 'date', example: '2001-02-09' })
  @Type(() => Date)
  @IsDate()
  @MinDate(new Date('1900-01-01'))
  @MaxDate(() => new Date())
  birthDate!: Date;

  @ApiPropertyOptional({
    maxLength: 256,
    nullable: true,
    description: 'Path returned by POST /files/images',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\/uploads\/images\/[A-Za-z0-9_-]+\.(jpg|png|webp)$/, {
    message: 'profileImage must be a path returned by POST /files/images',
  })
  @MaxLength(256)
  profileImage?: string | null;

  @ApiProperty({ minLength: 8, maxLength: 128, example: 'Str0ng-pass' })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}

export class UpdateUserDto extends PartialType(OmitType(CreateUserDto, ['password'] as const)) {}

export class UserQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Substring of username, first or last name' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: Gender, enumName: 'Gender' })
  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @ApiPropertyOptional({
    enum: ['id', 'username', 'firstName', 'lastName', 'birthDate'],
    default: 'id',
  })
  @IsOptional()
  @IsIn(['id', 'username', 'firstName', 'lastName', 'birthDate'])
  sortBy: 'id' | 'username' | 'firstName' | 'lastName' | 'birthDate' = 'id';
}

// ───────────── Phone numbers ─────────────

export class PhoneNumberInputDto {
  @ApiProperty({ example: '+998901234567' })
  @Trim()
  @IsString()
  @Matches(/^\+?[0-9 ()-]{5,32}$/, {
    message: 'phoneNumber must contain digits, spaces, ( ) - and an optional +',
  })
  @MaxLength(32)
  phoneNumber!: string;
}

// ───────────── Students & teachers ─────────────

export class CreateStudentDto {
  @ApiProperty() @IsInt() @Min(1) userId!: number;
  @ApiPropertyOptional({ default: 0 }) @IsOptional() @IsInt() @Min(0) rating?: number;
}

export class UpdateStudentDto {
  @ApiProperty() @IsInt() @Min(0) rating!: number;
}

export class CreateTeacherDto {
  @ApiProperty() @IsInt() @Min(1) userId!: number;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(20_000)
  resume?: string | null;

  @ApiProperty() @IsInt() @Min(0) yearsOfExperience!: number;

  @ApiPropertyOptional({ default: false }) @IsOptional() @IsBoolean() isHeadTeacher?: boolean;
}

export class UpdateTeacherDto extends PartialType(
  OmitType(CreateTeacherDto, ['userId'] as const),
) {}

export class StudentQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ['userId', 'rating'], default: 'userId' })
  @IsOptional()
  @IsIn(['userId', 'rating'])
  sortBy: 'userId' | 'rating' = 'userId';
}

export class TeacherQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @ToBoolean() @IsBoolean() isHeadTeacher?: boolean;

  @ApiPropertyOptional({ enum: ['userId', 'yearsOfExperience'], default: 'userId' })
  @IsOptional()
  @IsIn(['userId', 'yearsOfExperience'])
  sortBy: 'userId' | 'yearsOfExperience' = 'userId';
}
