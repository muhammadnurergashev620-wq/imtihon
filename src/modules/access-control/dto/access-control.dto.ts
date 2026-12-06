import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';
import { Trim } from '../../../common/decorators/trim.decorator';

// ───────────── Responses ─────────────

export class RoleDto {
  @ApiProperty() id!: number;
  @ApiProperty() title!: string;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
}

export class PermissionDto {
  @ApiProperty() id!: number;
  @ApiProperty({ example: 'words' }) resource!: string;
  @ApiProperty({ example: 'create' }) action!: string;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
  @ApiProperty() isTeacherOnly!: boolean;
  @ApiProperty() isStudentOnly!: boolean;
}

export class RoleWithPermissionsDto extends RoleDto {
  @ApiProperty({ type: [PermissionDto] }) permissions!: PermissionDto[];
}

export class UserPermissionOverrideDto {
  @ApiProperty() userId!: number;
  @ApiProperty() permissionId!: number;
  @ApiProperty({ description: 'false denies, true grants' }) isAllowed!: boolean;
  @ApiProperty({ type: PermissionDto }) permission!: PermissionDto;
}

export class EffectivePermissionsDto {
  @ApiProperty({ type: [String], example: ['words:read', 'word-lists:manage'] })
  permissions!: string[];
}

// ───────────── Roles ─────────────

export class CreateRoleDto {
  @ApiProperty({ maxLength: 128, example: 'editor' })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  title!: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string | null;
}

export class UpdateRoleDto extends PartialType(CreateRoleDto) {}

export class RoleQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Case-insensitive substring of the title' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: ['id', 'title'], default: 'id' })
  @IsOptional()
  @IsIn(['id', 'title'])
  sortBy: 'id' | 'title' = 'id';
}

// ───────────── Permissions ─────────────

const SLUG = /^[a-z][a-z0-9-]*$/;

export class CreatePermissionDto {
  @ApiProperty({ maxLength: 32, example: 'words' })
  @IsString()
  @Matches(SLUG, { message: 'resource must be a lowercase slug' })
  @MaxLength(32)
  resource!: string;

  @ApiProperty({ maxLength: 32, example: 'create' })
  @IsString()
  @Matches(SLUG, { message: 'action must be a lowercase slug' })
  @MaxLength(32)
  action!: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isTeacherOnly?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isStudentOnly?: boolean;
}

export class UpdatePermissionDto extends PartialType(CreatePermissionDto) {}

export class PermissionQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() resource?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() action?: string;

  @ApiPropertyOptional({ enum: ['id', 'resource', 'action'], default: 'resource' })
  @IsOptional()
  @IsIn(['id', 'resource', 'action'])
  sortBy: 'id' | 'resource' | 'action' = 'resource';
}

export class SetUserPermissionDto {
  @ApiProperty({ description: 'true grants the permission, false denies it regardless of roles' })
  @IsBoolean()
  isAllowed!: boolean;
}
