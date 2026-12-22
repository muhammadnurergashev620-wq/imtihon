import { Controller, Get, Param, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type RequestUser } from '../../common/decorator/current-user.decorator';
import { AccessRoles } from '../../common/decorator/roles.decorator';
import { Roles } from '../../common/enum';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { QueryDuelLeaderboardDto } from './dto/query-duel-leaderboard.dto';
import { DuelResultsService } from './duel-results.service';
import { DuelWordsService } from './duel-words.service';
import { DuelStore } from './duel.store';
import { LEVEL_TITLES, LEVELS, RANKED_SETTINGS } from './duel-types';

@ApiTags('Duel (Kamonchilar dueli)')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@AccessRoles(Roles.STUDENT, Roles.TEACHER)
@Controller('duel')
export class DuelController {
  constructor(
    private readonly store: DuelStore,
    private readonly words: DuelWordsService,
    private readonly results: DuelResultsService,
  ) {}

  @ApiOperation({ summary: 'Level servers A1–C2: online and searching users (in memory), words, available' })
  @Get('servers')
  async servers() {
    const counts = this.store.counts();
    const words = await this.words.levelCounts();
    return LEVELS.map((level) => ({
      level,
      title: LEVEL_TITLES[level],
      ...counts[level],
      wordCount: words[level],
      available: words[level] >= RANKED_SETTINGS.questionCount,
    }));
  }

  @ApiOperation({ summary: 'Own trophies, wins/losses, accuracy and the last 5 duels' })
  @Get('me')
  me(@CurrentUser() actor: RequestUser) {
    return this.results.me(actor.sub);
  }

  @ApiOperation({ summary: 'Top 10 archers by trophies (week = trophies won in the last 7 days) and own place' })
  @Get('leaderboard')
  leaderboard(@CurrentUser() actor: RequestUser, @Query() query: QueryDuelLeaderboardDto) {
    return this.results.leaderboard(actor.sub, query.period ?? 'week');
  }

  @ApiOperation({ summary: 'One duel with rounds and shots (players only)' })
  @Get('matches/:id')
  match(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.results.match(actor.sub, id);
  }
}
