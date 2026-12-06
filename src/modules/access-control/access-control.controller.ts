import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { ApiStandardErrors } from '../../common/decorators/api-errors.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { ApiPaginatedResponse } from '../../common/dto/pagination.dto';
import { AccessControlService } from './access-control.service';
import {
  CreatePermissionDto,
  CreateRoleDto,
  EffectivePermissionsDto,
  PermissionDto,
  PermissionQueryDto,
  RoleDto,
  RoleQueryDto,
  RoleWithPermissionsDto,
  SetUserPermissionDto,
  UpdatePermissionDto,
  UpdateRoleDto,
  UserPermissionOverrideDto,
} from './dto/access-control.dto';
import { P } from './permission-catalog';

@ApiTags('Access control: roles')
@ApiStandardErrors()
@Controller('roles')
export class RolesController {
  constructor(private readonly service: AccessControlService) {}

  @Get()
  @RequirePermissions(P.rolesRead)
  @ApiPaginatedResponse(RoleDto)
  list(@Query() query: RoleQueryDto) {
    return this.service.listRoles(query);
  }

  @Get(':id')
  @RequirePermissions(P.rolesRead)
  @ApiOkResponse({ type: RoleWithPermissionsDto })
  get(@Param('id', ParseIntPipe) id: number) {
    return this.service.getRole(id);
  }

  @Post()
  @RequirePermissions(P.rolesCreate)
  @ApiCreatedResponse({ type: RoleDto })
  create(@Body() dto: CreateRoleDto) {
    return this.service.createRole(dto);
  }

  @Patch(':id')
  @RequirePermissions(P.rolesUpdate)
  @ApiOkResponse({ type: RoleDto })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRoleDto) {
    return this.service.updateRole(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.rolesDelete)
  @ApiNoContentResponse()
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.deleteRole(id);
  }

  @Put(':id/permissions/:permissionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.rolesUpdate)
  @ApiNoContentResponse({ description: 'Permission attached (idempotent)' })
  addPermission(
    @Param('id', ParseIntPipe) id: number,
    @Param('permissionId', ParseIntPipe) permissionId: number,
  ) {
    return this.service.addPermissionToRole(id, permissionId);
  }

  @Delete(':id/permissions/:permissionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.rolesUpdate)
  @ApiNoContentResponse()
  removePermission(
    @Param('id', ParseIntPipe) id: number,
    @Param('permissionId', ParseIntPipe) permissionId: number,
  ) {
    return this.service.removePermissionFromRole(id, permissionId);
  }
}

@ApiTags('Access control: permissions')
@ApiStandardErrors()
@Controller('permissions')
export class PermissionsController {
  constructor(private readonly service: AccessControlService) {}

  @Get()
  @RequirePermissions(P.permissionsRead)
  @ApiPaginatedResponse(PermissionDto)
  list(@Query() query: PermissionQueryDto) {
    return this.service.listPermissions(query);
  }

  @Get(':id')
  @RequirePermissions(P.permissionsRead)
  @ApiOkResponse({ type: PermissionDto })
  get(@Param('id', ParseIntPipe) id: number) {
    return this.service.getPermission(id);
  }

  @Post()
  @RequirePermissions(P.permissionsCreate)
  @ApiCreatedResponse({ type: PermissionDto })
  create(@Body() dto: CreatePermissionDto) {
    return this.service.createPermission(dto);
  }

  @Patch(':id')
  @RequirePermissions(P.permissionsUpdate)
  @ApiOkResponse({ type: PermissionDto })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePermissionDto) {
    return this.service.updatePermission(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.permissionsDelete)
  @ApiNoContentResponse()
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.deletePermission(id);
  }
}

@ApiTags('Access control: user assignments')
@ApiStandardErrors()
@Controller('users/:userId')
export class UserAccessController {
  constructor(private readonly service: AccessControlService) {}

  @Get('roles')
  @RequirePermissions(P.rolesRead)
  @ApiOkResponse({ type: [RoleDto] })
  roles(@Param('userId', ParseIntPipe) userId: number) {
    return this.service.listUserRoles(userId);
  }

  @Put('roles/:roleId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.accessAssign)
  @ApiNoContentResponse({ description: 'Role assigned (idempotent)' })
  assignRole(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('roleId', ParseIntPipe) roleId: number,
  ) {
    return this.service.assignRole(userId, roleId);
  }

  @Delete('roles/:roleId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.accessAssign)
  @ApiNoContentResponse()
  unassignRole(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('roleId', ParseIntPipe) roleId: number,
  ) {
    return this.service.unassignRole(userId, roleId);
  }

  @Get('permissions')
  @RequirePermissions(P.permissionsRead)
  @ApiOkResponse({ type: [UserPermissionOverrideDto] })
  overrides(@Param('userId', ParseIntPipe) userId: number) {
    return this.service.listUserPermissionOverrides(userId);
  }

  @Put('permissions/:permissionId')
  @RequirePermissions(P.accessAssign)
  @ApiOkResponse({ type: UserPermissionOverrideDto })
  setOverride(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('permissionId', ParseIntPipe) permissionId: number,
    @Body() dto: SetUserPermissionDto,
  ) {
    return this.service.setUserPermission(userId, permissionId, dto);
  }

  @Delete('permissions/:permissionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.accessAssign)
  @ApiNoContentResponse()
  removeOverride(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('permissionId', ParseIntPipe) permissionId: number,
  ) {
    return this.service.removeUserPermission(userId, permissionId);
  }

  @Get('effective-permissions')
  @RequirePermissions(P.permissionsRead)
  @ApiOkResponse({ type: EffectivePermissionsDto })
  async effective(@Param('userId', ParseIntPipe) userId: number): Promise<EffectivePermissionsDto> {
    return { permissions: await this.service.getEffectivePermissions(userId) };
  }
}
