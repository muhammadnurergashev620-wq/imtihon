import { PartialType } from '@nestjs/swagger';
import { CreateCollocationDto } from './create-collocation.dto';

export class UpdateCollocationDto extends PartialType(CreateCollocationDto) {}
