import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ example: 'newSecret123' })
  @IsString()
  @MinLength(6)
  @MaxLength(64)
  newPassword!: string;
}
