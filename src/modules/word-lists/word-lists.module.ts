import { Module } from '@nestjs/common';
import { WordListCategoriesController, WordListsController } from './word-lists.controller';
import { WordListsService } from './word-lists.service';

@Module({
  controllers: [WordListCategoriesController, WordListsController],
  providers: [WordListsService],
})
export class WordListsModule {}
