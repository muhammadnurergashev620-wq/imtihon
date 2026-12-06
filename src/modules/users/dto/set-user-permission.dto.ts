import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class SetUserPermissionDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  isAllowed!: boolean;
}
