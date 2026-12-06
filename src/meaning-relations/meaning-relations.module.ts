import { Module } from '@nestjs/common';
import { MeaningRelationsController } from './meaning-relations.controller';
import { MeaningRelationsService } from './meaning-relations.service';

@Module({
  controllers: [MeaningRelationsController],
  providers: [MeaningRelationsService],
})
export class MeaningRelationsModule {}
