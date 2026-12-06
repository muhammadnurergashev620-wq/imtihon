import { Global, Module } from '@nestjs/common';
import {
  PermissionsController,
  RolesController,
  UserAccessController,
} from './access-control.controller';
import { AccessControlService } from './access-control.service';

@Global()
@Module({
  controllers: [RolesController, PermissionsController, UserAccessController],
  providers: [AccessControlService],
  exports: [AccessControlService],
})
export class AccessControlModule {}
