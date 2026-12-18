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
import { checkCenterAccess } from '../../common/access/center-scope';
import { CurrentUser, type RequestUser } from '../../common/decorator/current-user.decorator';
import { AccessRoles } from '../../common/decorator/roles.decorator';
import { Roles } from '../../common/enum';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { CentersService } from './centers.service';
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

  @AccessRoles(Roles.SUPERADMIN)
  @Post()
  create(@Body() dto: CreateCenterDto) {
    return this.centersService.create(dto);
  }

  @Get()
  findAll(@CurrentUser() actor: RequestUser, @Query() query: QueryCenterDto) {
    return this.centersService.findAll(actor, query);
  }

  @Get(':id')
  findOne(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    checkCenterAccess(actor, id);
    return this.centersService.findOne(id);
  }

  @AccessRoles(Roles.SUPERADMIN)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCenterDto,
  ) {
    return this.centersService.update(id, dto);
  }

  @AccessRoles(Roles.SUPERADMIN)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.centersService.remove(id);
  }

  @Get(':id/teachers')
  findTeachers(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Query() query: QueryCenterDto,
  ) {
    checkCenterAccess(actor, id);
    return this.centersService.findMembers(id, Roles.TEACHER, query);
  }

  @Get(':id/students')
  findStudents(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Query() query: QueryCenterDto,
  ) {
    checkCenterAccess(actor, id);
    return this.centersService.findMembers(id, Roles.STUDENT, query);
  }

  @Get(':id/admins')
  findAdmins(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Query() query: QueryCenterDto,
  ) {
    checkCenterAccess(actor, id);
    return this.centersService.findMembers(id, Roles.ADMIN, query);
  }
}
