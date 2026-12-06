import { Module } from '@nestjs/common';
import {
  PronunciationCategoriesController,
  PronunciationsController,
} from './pronunciations.controller';
import { PronunciationsService } from './pronunciations.service';

@Module({
  controllers: [PronunciationCategoriesController, PronunciationsController],
  providers: [PronunciationsService],
})
export class PronunciationsModule {}
