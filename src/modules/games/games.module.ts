import { Module } from '@nestjs/common';
import { ProgressModule } from '../progress/progress.module';
import { GameWordsService } from './game-words.service';
import { GamesController } from './games.controller';
import { GamesService } from './games.service';

@Module({
  imports: [ProgressModule],
  controllers: [GamesController],
  providers: [GamesService, GameWordsService],
  exports: [GameWordsService],
})
export class GamesModule {}
