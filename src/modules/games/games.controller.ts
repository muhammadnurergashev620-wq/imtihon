import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type RequestUser } from '../../common/decorator/current-user.decorator';
import { AccessRoles } from '../../common/decorator/roles.decorator';
import { Roles } from '../../common/enum';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { QueryGameResultsDto, QueryLeaderboardDto } from './dto/query-game-results.dto';
import { QueryGameWordsDto } from './dto/query-game-words.dto';
import { SaveGameResultDto } from './dto/save-game-result.dto';
import { SaveMistakesDto } from './dto/save-mistakes.dto';
import { GamesService } from './games.service';

@ApiTags('Games')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@AccessRoles(Roles.STUDENT, Roles.TEACHER)
@Controller('games')
export class GamesController {
  constructor(private readonly gamesService: GamesService) {}

  @ApiOperation({ summary: 'Word sources: ready lists, own lists and "Xatolarim"' })
  @Get('sources')
  sources(@CurrentUser() actor: RequestUser) {
    return this.gamesService.sources(actor.sub);
  }

  @ApiOperation({ summary: 'Words of a game (listIds or levels) and extra words for wrong options' })
  @Get('words')
  words(@CurrentUser() actor: RequestUser, @Query() query: QueryGameWordsDto) {
    return this.gamesService.gameWords(actor.sub, query);
  }

  @ApiOperation({ summary: 'How many words the source has' })
  @Get('pool-size')
  poolSize(@CurrentUser() actor: RequestUser, @Query() query: QueryGameWordsDto) {
    return this.gamesService.poolSize(actor.sub, query);
  }

  @ApiOperation({ summary: 'Save a finished game (Blitz, Men kimman?)' })
  @Post('results')
  saveResult(@CurrentUser() actor: RequestUser, @Body() dto: SaveGameResultDto) {
    return this.gamesService.saveResult(actor.sub, dto);
  }

  @Get('results/me')
  myResults(@CurrentUser() actor: RequestUser, @Query() query: QueryGameResultsDto) {
    return this.gamesService.myResults(actor.sub, query.game);
  }

  @Get('leaderboard')
  leaderboard(@CurrentUser() actor: RequestUser, @Query() query: QueryLeaderboardDto) {
    return this.gamesService.leaderboard(actor, query);
  }

  @Get('mistakes')
  mistakes(@CurrentUser() actor: RequestUser) {
    return this.gamesService.mistakes(actor.sub);
  }

  @ApiOperation({ summary: 'Save mistakes of a game as a new own list' })
  @Post('mistakes/save')
  saveMistakes(@CurrentUser() actor: RequestUser, @Body() dto: SaveMistakesDto) {
    return this.gamesService.saveMistakes(actor.sub, dto);
  }
}
