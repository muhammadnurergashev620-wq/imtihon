import { Module } from '@nestjs/common';
import { ProgressController, UserProgressController } from './progress.controller';
import { ProgressService } from './progress.service';

@Module({
  controllers: [ProgressController, UserProgressController],
  providers: [ProgressService],
})
export class ProgressModule {}
