import { Module } from '@nestjs/common';
import { WordListCategoriesController } from './word-list-categories.controller';
import { WordListCategoriesService } from './word-list-categories.service';

@Module({
  controllers: [WordListCategoriesController],
  providers: [WordListCategoriesService],
})
export class WordListCategoriesModule {}
