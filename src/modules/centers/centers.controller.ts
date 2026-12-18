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

  @Post()
  create(@Body() dto: CreateCenterDto) {
    return this.centersService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryCenterDto) {
    return this.centersService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.centersService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCenterDto,
  ) {
    return this.centersService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.centersService.remove(id);
  }

  @Get(':id/teachers')
  findTeachers(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: QueryCenterDto,
  ) {
    return this.centersService.findMembers(id, Roles.TEACHER, query);
  }

  @Get(':id/students')
  findStudents(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: QueryCenterDto,
  ) {
    return this.centersService.findMembers(id, Roles.STUDENT, query);
  }

  @Get(':id/admins')
  findAdmins(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: QueryCenterDto,
  ) {
    return this.centersService.findMembers(id, Roles.ADMIN, query);
  }
}
