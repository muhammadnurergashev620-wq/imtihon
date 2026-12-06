import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateTranslationDto } from './create-translation.dto';

export class UpdateTranslationDto extends PartialType(
  OmitType(CreateTranslationDto, ['meaningId'] as const),
) {}
