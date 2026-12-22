import { Module } from '@nestjs/common';
import { GamesModule } from '../games/games.module';
import { ProgressModule } from '../progress/progress.module';
import { DuelController } from './duel.controller';
import { DuelGateway } from './duel.gateway';
import { DuelResultsService } from './duel-results.service';
import { DuelWordsService } from './duel-words.service';
import { DuelStore } from './duel.store';

@Module({
  imports: [GamesModule, ProgressModule],
  controllers: [DuelController],
  providers: [DuelStore, DuelGateway, DuelResultsService, DuelWordsService],
})
export class DuelModule {}
