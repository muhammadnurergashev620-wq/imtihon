import { Controller, Get, Param, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type RequestUser } from '../../common/decorator/current-user.decorator';
import { AccessRoles } from '../../common/decorator/roles.decorator';
import { Roles } from '../../common/enum';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { QueryStatsDto } from './dto/query-stats.dto';
import { StatsService } from './stats.service';

@ApiTags('Statistics')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @AccessRoles(Roles.ADMIN, Roles.CENTER_ADMIN)
  @Get('overview')
  overview(@CurrentUser() actor: RequestUser, @Query() query: QueryStatsDto) {
    return this.statsService.overview(actor, query);
  }

  @AccessRoles(Roles.ADMIN, Roles.CENTER_ADMIN)
  @Get('centers/:id')
  centerStats(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Query() query: QueryStatsDto,
  ) {
    return this.statsService.centerStats(actor, id, query);
  }

  @Get('me')
  me(@CurrentUser() actor: RequestUser) {
    return this.statsService.me(actor.sub);
  }

  @AccessRoles(Roles.TEACHER)
  @Get('teachers/me')
  teacherStats(@CurrentUser() actor: RequestUser) {
    return this.statsService.teacherStats(actor);
  }

  @AccessRoles(Roles.TEACHER)
  @Get('teachers/me/students')
  teacherStudents(@CurrentUser() actor: RequestUser) {
    return this.statsService.teacherStudents(actor);
  }

  @AccessRoles(Roles.ADMIN, Roles.CENTER_ADMIN, Roles.TEACHER)
  @Get('students/:id')
  studentById(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.statsService.studentById(actor, id);
  }
}
