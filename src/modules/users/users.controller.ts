import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type RequestUser } from '../../common/decorator/current-user.decorator';
import { AccessRoles } from '../../common/decorator/roles.decorator';
import { Roles } from '../../common/enum';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { CreateUserDto } from './dto/create-user.dto';
import { QueryUserDto } from './dto/query-user.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { SetActiveDto } from './dto/set-active.dto';
import { SetUserPermissionDto } from './dto/set-user-permission.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@AccessRoles(Roles.ADMIN, Roles.CENTER_ADMIN)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  create(@CurrentUser() actor: RequestUser, @Body() dto: CreateUserDto) {
    return this.usersService.create(actor, dto);
  }

  @Get()
  findAll(@CurrentUser() actor: RequestUser, @Query() query: QueryUserDto) {
    return this.usersService.findAll(actor, query);
  }

  @Get(':id')
  findOne(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne(actor, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.update(actor, id, dto);
  }

  @Patch(':id/active')
  setActive(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SetActiveDto,
  ) {
    return this.usersService.setActive(actor, id, dto.isActive);
  }

  @Post(':id/reset-password')
  @HttpCode(200)
  resetPassword(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ResetPasswordDto,
  ) {
    return this.usersService.resetPassword(actor, id, dto.newPassword);
  }

  @Delete(':id')
  remove(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.usersService.remove(actor, id);
  }

  @AccessRoles(Roles.ADMIN)
  @Get(':id/roles')
  findRoles(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.usersService.findRoles(actor, id);
  }

  @AccessRoles(Roles.ADMIN)
  @Put(':id/roles/:roleId')
  addRole(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Param('roleId', ParseIntPipe) roleId: number,
  ) {
    return this.usersService.addRole(actor, id, roleId);
  }

  @AccessRoles(Roles.ADMIN)
  @Delete(':id/roles/:roleId')
  removeRole(@Param('id', ParseIntPipe) id: number, @Param('roleId', ParseIntPipe) roleId: number) {
    return this.usersService.removeRole(id, roleId);
  }

  @AccessRoles(Roles.ADMIN)
  @Get(':id/permissions')
  findPermissions(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.usersService.findPermissions(actor, id);
  }

  @AccessRoles(Roles.ADMIN)
  @Put(':id/permissions/:permissionId')
  setPermission(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Param('permissionId', ParseIntPipe) permissionId: number,
    @Body() dto: SetUserPermissionDto,
  ) {
    return this.usersService.setPermission(actor, id, permissionId, dto.isAllowed);
  }

  @AccessRoles(Roles.ADMIN)
  @Delete(':id/permissions/:permissionId')
  removePermission(
    @Param('id', ParseIntPipe) id: number,
    @Param('permissionId', ParseIntPipe) permissionId: number,
  ) {
    return this.usersService.removePermission(id, permissionId);
  }
}
