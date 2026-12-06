import { Module } from '@nestjs/common';
import {
  PartsOfSpeechController,
  PropertiesController,
  PropertyCategoriesController,
} from './grammar.controller';
import { GrammarService } from './grammar.service';

@Module({
  controllers: [PartsOfSpeechController, PropertyCategoriesController, PropertiesController],
  providers: [GrammarService],
  exports: [GrammarService],
})
export class GrammarModule {}
