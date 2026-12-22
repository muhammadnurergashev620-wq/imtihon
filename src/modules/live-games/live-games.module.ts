import { Module } from '@nestjs/common';
import { GamesModule } from '../games/games.module';
import { ProgressModule } from '../progress/progress.module';
import { LiveGamesController } from './live-games.controller';
import { LiveGamesGateway } from './live-games.gateway';
import { LiveGamesService } from './live-games.service';
import { LiveGamesStore } from './live-games.store';

@Module({
  imports: [GamesModule, ProgressModule],
  controllers: [LiveGamesController],
  providers: [LiveGamesService, LiveGamesStore, LiveGamesGateway],
})
export class LiveGamesModule {}
