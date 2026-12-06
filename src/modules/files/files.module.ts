import { Module } from '@nestjs/common';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';
import { LocalStorageService, StorageService } from './storage.service';

@Module({
  controllers: [FilesController],
  providers: [FilesService, { provide: StorageService, useClass: LocalStorageService }],
  exports: [StorageService],
})
export class FilesModule {}
