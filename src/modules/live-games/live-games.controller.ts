import { Body, Controller, Get, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type RequestUser } from '../../common/decorator/current-user.decorator';
import { AccessRoles } from '../../common/decorator/roles.decorator';
import { Roles } from '../../common/enum';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { CreateLiveGameDto } from './dto/create-live-game.dto';
import { LiveGamesService } from './live-games.service';

@ApiTags('Live games')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('live-games')
export class LiveGamesController {
  constructor(private readonly liveGamesService: LiveGamesService) {}

  @ApiOperation({ summary: 'Open a lobby (TEACHER). Returns { id, code }' })
  @AccessRoles(Roles.TEACHER)
  @Post()
  create(@CurrentUser() actor: RequestUser, @Body() dto: CreateLiveGameDto) {
    return this.liveGamesService.create(actor.sub, dto);
  }

  @ApiOperation({ summary: "The teacher's past live games" })
  @AccessRoles(Roles.TEACHER)
  @Get('mine')
  mine(@CurrentUser() actor: RequestUser) {
    return this.liveGamesService.mine(actor.sub);
  }

  @ApiOperation({ summary: 'A new game with the same settings (new code)' })
  @AccessRoles(Roles.TEACHER)
  @Post(':id/replay')
  replay(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.liveGamesService.replay(actor.sub, id);
  }

  @ApiOperation({ summary: 'Results (host or a player of the game)' })
  @AccessRoles(Roles.TEACHER, Roles.STUDENT)
  @Get(':id/results')
  results(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.liveGamesService.results(actor.sub, id);
  }
}
