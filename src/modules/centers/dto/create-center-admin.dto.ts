import { OmitType } from '@nestjs/swagger';
import { CreateUserDto } from '../../users/dto/create-user.dto';

export class CreateCenterAdminDto extends OmitType(CreateUserDto, [
  'role',
  'centerId',
  'profileImage',
] as const) {}
