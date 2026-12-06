import { Module } from '@nestjs/common';
import { CollocationsController } from './collocations.controller';
import { CollocationsService } from './collocations.service';

@Module({
  controllers: [CollocationsController],
  providers: [CollocationsService],
})
export class CollocationsModule {}
