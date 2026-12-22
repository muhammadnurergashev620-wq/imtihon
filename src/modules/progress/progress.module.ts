import { Module } from '@nestjs/common';
import { ProgressController } from './progress.controller';
import { LearningService } from './learning.service';
import { ProgressService } from './progress.service';

@Module({
  controllers: [ProgressController],
  providers: [ProgressService, LearningService],
  exports: [LearningService],
})
export class ProgressModule {}
