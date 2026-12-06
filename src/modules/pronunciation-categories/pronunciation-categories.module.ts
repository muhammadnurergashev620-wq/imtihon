import { Module } from '@nestjs/common';
import { PronunciationCategoriesController } from './pronunciation-categories.controller';
import { PronunciationCategoriesService } from './pronunciation-categories.service';

@Module({
  controllers: [PronunciationCategoriesController],
  providers: [PronunciationCategoriesService],
})
export class PronunciationCategoriesModule {}
