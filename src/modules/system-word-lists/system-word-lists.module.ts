import { Module } from '@nestjs/common';
import { SystemWordListsController } from './system-word-lists.controller';
import { SystemWordListsService } from './system-word-lists.service';

@Module({
  controllers: [SystemWordListsController],
  providers: [SystemWordListsService],
})
export class SystemWordListsModule {}
