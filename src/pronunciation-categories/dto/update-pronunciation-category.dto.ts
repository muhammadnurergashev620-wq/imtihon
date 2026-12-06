import { PartialType } from '@nestjs/swagger';
import { CreatePronunciationCategoryDto } from './create-pronunciation-category.dto';

export class UpdatePronunciationCategoryDto extends PartialType(CreatePronunciationCategoryDto) {}
