import { Module } from '@nestjs/common';
import { MeaningsController } from './meanings.controller';
import { MeaningsService } from './meanings.service';

@Module({
  controllers: [MeaningsController],
  providers: [MeaningsService],
})
export class MeaningsModule {}
