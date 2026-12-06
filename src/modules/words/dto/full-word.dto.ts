import { ApiProperty } from '@nestjs/swagger';
import { ThesaurusRelationType } from '../../../generated/prisma/enums';
import { DictionaryDto } from '../../dictionaries/dto/dictionary.dto';
import { DomainDto } from '../../domains/dto/domain.dto';
import { PartOfSpeechDto, PropertyCategoryDto, PropertyDto } from '../../grammar/dto/grammar.dto';
import { PronunciationWithCategoryDto } from '../../pronunciations/dto/pronunciation.dto';
import { RelatedMeaningDto } from '../../thesaurus/dto/thesaurus.dto';
import { CollocationDto, ExampleDto, MeaningDto, TranslationDto, WordDto } from './words.dto';

export class PropertyWithCategoryDto extends PropertyDto {
  @ApiProperty({ type: PropertyCategoryDto }) category!: PropertyCategoryDto;
}

export class FullRelationDto {
  @ApiProperty({ enum: ThesaurusRelationType, enumName: 'ThesaurusRelationType' })
  relationType!: ThesaurusRelationType;
  @ApiProperty({ type: RelatedMeaningDto }) targetMeaning!: RelatedMeaningDto;
}

export class FullMeaningDto extends MeaningDto {
  @ApiProperty({ type: [TranslationDto] }) translations!: TranslationDto[];
  @ApiProperty({ type: [ExampleDto] }) examples!: ExampleDto[];
  @ApiProperty({ type: [CollocationDto] }) collocations!: CollocationDto[];
  @ApiProperty({ type: [PropertyWithCategoryDto] }) properties!: PropertyWithCategoryDto[];
  @ApiProperty({ type: [DomainDto] }) domains!: DomainDto[];
  @ApiProperty({ type: [FullRelationDto] }) relations!: FullRelationDto[];
}

export class FullWordDto extends WordDto {
  @ApiProperty({ type: DictionaryDto }) dictionary!: DictionaryDto;
  @ApiProperty({ type: PartOfSpeechDto }) partOfSpeech!: PartOfSpeechDto;
  @ApiProperty({ type: [PronunciationWithCategoryDto] })
  pronunciations!: PronunciationWithCategoryDto[];
  @ApiProperty({ type: [FullMeaningDto] }) meanings!: FullMeaningDto[];
}
