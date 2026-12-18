import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type RequestUser } from '../../common/decorator/current-user.decorator';
import { AccessRoles } from '../../common/decorator/roles.decorator';
import { Roles } from '../../common/enum';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { CentersService } from './centers.service';
import { CreateCenterAdminDto } from './dto/create-center-admin.dto';
import { CreateCenterDto } from './dto/create-center.dto';
import { QueryCenterDto } from './dto/query-center.dto';
import { UpdateCenterDto } from './dto/update-center.dto';

@ApiTags('Learning centers')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@AccessRoles(Roles.ADMIN)
@Controller('centers')
export class CentersController {
  constructor(private readonly centersService: CentersService) {}

  @Post()
  create(@Body() dto: CreateCenterDto) {
    return this.centersService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryCenterDto) {
    return this.centersService.findAll(query);
  }

  @AccessRoles(Roles.ADMIN, Roles.CENTER_ADMIN)
  @Get(':id')
  findOne(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.centersService.findOne(actor, id);
  }

  @AccessRoles(Roles.ADMIN, Roles.CENTER_ADMIN)
  @Patch(':id')
  update(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCenterDto,
  ) {
    return this.centersService.update(actor, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.centersService.remove(actor, id);
  }

  @Get(':id/admins')
  findAdmins(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.centersService.findAdmins(actor, id);
  }

  @Post(':id/admins')
  createAdmin(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateCenterAdminDto,
  ) {
    return this.centersService.createAdmin(actor, id, dto);
  }

  @Delete(':id/admins/:userId')
  removeAdmin(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.centersService.removeAdmin(actor, id, userId);
  }

  @AccessRoles(Roles.ADMIN, Roles.CENTER_ADMIN)
  @Get(':id/teachers')
  findTeachers(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Query() query: QueryCenterDto,
  ) {
    return this.centersService.findMembers(actor, id, Roles.TEACHER, query);
  }

  @AccessRoles(Roles.ADMIN, Roles.CENTER_ADMIN)
  @Get(':id/students')
  findStudents(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Query() query: QueryCenterDto,
  ) {
    return this.centersService.findMembers(actor, id, Roles.STUDENT, query);
  }
}
