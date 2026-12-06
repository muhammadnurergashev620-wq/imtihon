import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiStandardErrors } from '../../common/decorators/api-errors.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { ReorderDto } from '../../common/dto/common.dto';
import { ApiPaginatedResponse } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { P } from '../access-control/permission-catalog';
import { PropertyDto } from '../grammar/dto/grammar.dto';
import {
  CollocationDto,
  CreateCollocationDto,
  CreateExampleDto,
  CreateMeaningDto,
  CreateTranslationDto,
  CreateWordDto,
  ExampleDto,
  MeaningDto,
  TranslationDto,
  UpdateCollocationDto,
  UpdateExampleDto,
  UpdateMeaningDto,
  UpdateTranslationDto,
  UpdateWordDto,
  WordDto,
  WordQueryDto,
} from './dto/words.dto';
import { FullWordDto } from './dto/full-word.dto';
import { WordContentService } from './word-content.service';
import { WordsService } from './words.service';

@ApiTags('Words')
@ApiStandardErrors()
@Controller('words')
export class WordsController {
  constructor(
    private readonly words: WordsService,
    private readonly content: WordContentService,
  ) {}

  @Get()
  @RequirePermissions(P.wordsRead)
  @ApiPaginatedResponse(WordDto)
  list(@CurrentUser() user: AuthUser, @Query() query: WordQueryDto) {
    return this.words.list(user, query);
  }

  @Get(':id')
  @RequirePermissions(P.wordsRead)
  @ApiOkResponse({ type: WordDto })
  get(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.words.get(user, id);
  }

  @Get(':id/full')
  @RequirePermissions(P.wordsRead)
  @ApiOperation({
    summary:
      'Word with meanings, translations, examples, collocations, pronunciations, properties, domains, relations',
  })
  @ApiOkResponse({ type: FullWordDto })
  full(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.words.full(user, id);
  }

  @Post()
  @RequirePermissions(P.wordsCreate)
  @ApiCreatedResponse({ type: WordDto })
  create(@Body() dto: CreateWordDto) {
    return this.words.create(dto);
  }

  @Patch(':id')
  @RequirePermissions(P.wordsUpdate)
  @ApiOkResponse({ type: WordDto })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateWordDto) {
    return this.words.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.wordsDelete)
  @ApiNoContentResponse()
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.words.delete(id);
  }

  // ───────────── Meanings of a word ─────────────

  @Get(':wordId/meanings')
  @RequirePermissions(P.wordsRead)
  @ApiOkResponse({ type: [MeaningDto] })
  listMeanings(@CurrentUser() user: AuthUser, @Param('wordId', ParseIntPipe) wordId: number) {
    return this.content.listMeanings(user, wordId);
  }

  @Post(':wordId/meanings')
  @RequirePermissions(P.wordsCreate)
  @ApiCreatedResponse({ type: MeaningDto })
  createMeaning(
    @CurrentUser() user: AuthUser,
    @Param('wordId', ParseIntPipe) wordId: number,
    @Body() dto: CreateMeaningDto,
  ) {
    return this.content.createMeaning(user, wordId, dto);
  }

  @Post(':wordId/meanings/reorder')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(P.wordsUpdate)
  @ApiOkResponse({ type: [MeaningDto] })
  reorderMeanings(
    @CurrentUser() user: AuthUser,
    @Param('wordId', ParseIntPipe) wordId: number,
    @Body() dto: ReorderDto,
  ) {
    return this.content.reorderMeanings(user, wordId, dto.ids);
  }
}

@ApiTags('Meanings')
@ApiStandardErrors()
@Controller('meanings')
export class MeaningsController {
  constructor(private readonly content: WordContentService) {}

  @Get(':id')
  @RequirePermissions(P.wordsRead)
  @ApiOkResponse({ type: MeaningDto })
  get(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.content.getMeaning(user, id);
  }

  @Patch(':id')
  @RequirePermissions(P.wordsUpdate)
  @ApiOkResponse({ type: MeaningDto })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMeaningDto,
  ) {
    return this.content.updateMeaning(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.wordsDelete)
  @ApiNoContentResponse()
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.content.deleteMeaning(user, id);
  }

  // ── translations ──

  @Get(':meaningId/translations')
  @RequirePermissions(P.wordsRead)
  @ApiOkResponse({ type: [TranslationDto] })
  listTranslations(
    @CurrentUser() user: AuthUser,
    @Param('meaningId', ParseIntPipe) meaningId: number,
  ) {
    return this.content.listTranslations(user, meaningId);
  }

  @Post(':meaningId/translations')
  @RequirePermissions(P.wordsCreate)
  @ApiOperation({ summary: 'Add a translation; word and dictionary are derived from the meaning' })
  @ApiCreatedResponse({ type: TranslationDto })
  createTranslation(
    @CurrentUser() user: AuthUser,
    @Param('meaningId', ParseIntPipe) meaningId: number,
    @Body() dto: CreateTranslationDto,
  ) {
    return this.content.createTranslation(user, meaningId, dto);
  }

  @Post(':meaningId/translations/reorder')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(P.wordsUpdate)
  @ApiOkResponse({ type: [TranslationDto] })
  reorderTranslations(
    @CurrentUser() user: AuthUser,
    @Param('meaningId', ParseIntPipe) meaningId: number,
    @Body() dto: ReorderDto,
  ) {
    return this.content.reorderTranslations(user, meaningId, dto.ids);
  }

  // ── examples ──

  @Get(':meaningId/examples')
  @RequirePermissions(P.wordsRead)
  @ApiOkResponse({ type: [ExampleDto] })
  listExamples(@CurrentUser() user: AuthUser, @Param('meaningId', ParseIntPipe) meaningId: number) {
    return this.content.listExamples(user, meaningId);
  }

  @Post(':meaningId/examples')
  @RequirePermissions(P.wordsCreate)
  @ApiCreatedResponse({ type: ExampleDto })
  createExample(
    @CurrentUser() user: AuthUser,
    @Param('meaningId', ParseIntPipe) meaningId: number,
    @Body() dto: CreateExampleDto,
  ) {
    return this.content.createExample(user, meaningId, dto);
  }

  // ── collocations ──

  @Get(':meaningId/collocations')
  @RequirePermissions(P.wordsRead)
  @ApiOkResponse({ type: [CollocationDto] })
  listCollocations(
    @CurrentUser() user: AuthUser,
    @Param('meaningId', ParseIntPipe) meaningId: number,
  ) {
    return this.content.listCollocations(user, meaningId);
  }

  @Post(':meaningId/collocations')
  @RequirePermissions(P.wordsCreate)
  @ApiCreatedResponse({ type: CollocationDto })
  createCollocation(
    @CurrentUser() user: AuthUser,
    @Param('meaningId', ParseIntPipe) meaningId: number,
    @Body() dto: CreateCollocationDto,
  ) {
    return this.content.createCollocation(user, meaningId, dto);
  }

  @Post(':meaningId/collocations/reorder')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(P.wordsUpdate)
  @ApiOkResponse({ type: [CollocationDto] })
  reorderCollocations(
    @CurrentUser() user: AuthUser,
    @Param('meaningId', ParseIntPipe) meaningId: number,
    @Body() dto: ReorderDto,
  ) {
    return this.content.reorderCollocations(user, meaningId, dto.ids);
  }

  // ── properties ──

  @Get(':meaningId/properties')
  @RequirePermissions(P.wordsRead)
  @ApiOkResponse({ type: [PropertyDto] })
  listProperties(
    @CurrentUser() user: AuthUser,
    @Param('meaningId', ParseIntPipe) meaningId: number,
  ) {
    return this.content.listMeaningProperties(user, meaningId);
  }

  @Put(':meaningId/properties/:propertyId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.wordsUpdate)
  @ApiOperation({
    summary: "Assign a property; its category must be linked to the word's part of speech",
  })
  @ApiNoContentResponse({ description: 'Assigned (idempotent)' })
  assignProperty(
    @CurrentUser() user: AuthUser,
    @Param('meaningId', ParseIntPipe) meaningId: number,
    @Param('propertyId', ParseIntPipe) propertyId: number,
  ) {
    return this.content.assignMeaningProperty(user, meaningId, propertyId);
  }

  @Delete(':meaningId/properties/:propertyId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.wordsUpdate)
  @ApiNoContentResponse()
  removeProperty(
    @CurrentUser() user: AuthUser,
    @Param('meaningId', ParseIntPipe) meaningId: number,
    @Param('propertyId', ParseIntPipe) propertyId: number,
  ) {
    return this.content.removeMeaningProperty(user, meaningId, propertyId);
  }
}

@ApiTags('Translations')
@ApiStandardErrors()
@Controller('translations')
export class TranslationsController {
  constructor(private readonly content: WordContentService) {}

  @Get(':id')
  @RequirePermissions(P.wordsRead)
  @ApiOkResponse({ type: TranslationDto })
  get(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.content.getTranslation(user, id);
  }

  @Patch(':id')
  @RequirePermissions(P.wordsUpdate)
  @ApiOkResponse({ type: TranslationDto })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTranslationDto,
  ) {
    return this.content.updateTranslation(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.wordsDelete)
  @ApiNoContentResponse()
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.content.deleteTranslation(user, id);
  }
}

@ApiTags('Examples')
@ApiStandardErrors()
@Controller('examples')
export class ExamplesController {
  constructor(private readonly content: WordContentService) {}

  @Get(':id')
  @RequirePermissions(P.wordsRead)
  @ApiOkResponse({ type: ExampleDto })
  get(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.content.getExample(user, id);
  }

  @Patch(':id')
  @RequirePermissions(P.wordsUpdate)
  @ApiOkResponse({ type: ExampleDto })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateExampleDto,
  ) {
    return this.content.updateExample(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.wordsDelete)
  @ApiNoContentResponse()
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.content.deleteExample(user, id);
  }
}

@ApiTags('Collocations')
@ApiStandardErrors()
@Controller('collocations')
export class CollocationsController {
  constructor(private readonly content: WordContentService) {}

  @Get(':id')
  @RequirePermissions(P.wordsRead)
  @ApiOkResponse({ type: CollocationDto })
  get(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.content.getCollocation(user, id);
  }

  @Patch(':id')
  @RequirePermissions(P.wordsUpdate)
  @ApiOkResponse({ type: CollocationDto })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCollocationDto,
  ) {
    return this.content.updateCollocation(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.wordsDelete)
  @ApiNoContentResponse()
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.content.deleteCollocation(user, id);
  }
}
