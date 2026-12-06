import { Module } from '@nestjs/common';
import { WordContentService } from './word-content.service';
import {
  CollocationsController,
  ExamplesController,
  MeaningsController,
  TranslationsController,
  WordsController,
} from './words.controller';
import { WordsService } from './words.service';

@Module({
  controllers: [
    WordsController,
    MeaningsController,
    TranslationsController,
    ExamplesController,
    CollocationsController,
  ],
  providers: [WordsService, WordContentService],
  exports: [WordsService],
})
export class WordsModule {}
