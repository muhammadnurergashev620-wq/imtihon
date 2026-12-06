import { Module } from '@nestjs/common';
import { RelationRulesController } from './relation-rules.controller';
import { RelationRulesService } from './relation-rules.service';

@Module({
  controllers: [RelationRulesController],
  providers: [RelationRulesService],
})
export class RelationRulesModule {}
