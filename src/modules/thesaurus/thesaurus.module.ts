import { Module } from '@nestjs/common';
import { MeaningRelationsController, RelationRulesController } from './thesaurus.controller';
import { ThesaurusService } from './thesaurus.service';

@Module({
  controllers: [RelationRulesController, MeaningRelationsController],
  providers: [ThesaurusService],
})
export class ThesaurusModule {}
