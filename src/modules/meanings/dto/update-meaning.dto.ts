import { PartialType } from '@nestjs/swagger';
import { CreateMeaningDto } from './create-meaning.dto';

export class UpdateMeaningDto extends PartialType(CreateMeaningDto) {}
