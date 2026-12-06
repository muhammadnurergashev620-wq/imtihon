import { Module } from '@nestjs/common';
import { StudentsController, TeachersController, UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController, StudentsController, TeachersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
