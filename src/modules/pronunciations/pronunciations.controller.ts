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
  Query,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { ApiStandardErrors } from '../../common/decorators/api-errors.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { ApiPaginatedResponse } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { P } from '../access-control/permission-catalog';
import { ReorderByLanguageDto } from '../grammar/dto/grammar.dto';
import {
  CreatePronunciationCategoryDto,
  CreatePronunciationDto,
  PronunciationCategoryDto,
  PronunciationCategoryQueryDto,
  PronunciationQueryDto,
  PronunciationWithCategoryDto,
  UpdatePronunciationCategoryDto,
  UpdatePronunciationDto,
} from './dto/pronunciation.dto';
import { PronunciationsService } from './pronunciations.service';

@ApiTags('Pronunciation categories')
@ApiStandardErrors()
@Controller('pronunciation-categories')
export class PronunciationCategoriesController {
  constructor(private readonly service: PronunciationsService) {}

  @Get()
  @RequirePermissions(P.pronunciationsRead)
  @ApiPaginatedResponse(PronunciationCategoryDto)
  list(@Query() query: PronunciationCategoryQueryDto) {
    return this.service.listCategories(query);
  }

  @Post('reorder')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(P.pronunciationsUpdate)
  @ApiOkResponse({ type: [PronunciationCategoryDto] })
  reorder(@Body() dto: ReorderByLanguageDto) {
    return this.service.reorderCategories(dto);
  }

  @Get(':id')
  @RequirePermissions(P.pronunciationsRead)
  @ApiOkResponse({ type: PronunciationCategoryDto })
  get(@Param('id', ParseIntPipe) id: number) {
    return this.service.getCategory(id);
  }

  @Post()
  @RequirePermissions(P.pronunciationsCreate)
  @ApiCreatedResponse({ type: PronunciationCategoryDto })
  create(@Body() dto: CreatePronunciationCategoryDto) {
    return this.service.createCategory(dto);
  }

  @Patch(':id')
  @RequirePermissions(P.pronunciationsUpdate)
  @ApiOkResponse({ type: PronunciationCategoryDto })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePronunciationCategoryDto) {
    return this.service.updateCategory(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.pronunciationsDelete)
  @ApiNoContentResponse()
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.deleteCategory(id);
  }
}

@ApiTags('Pronunciations')
@ApiStandardErrors()
@Controller('pronunciations')
export class PronunciationsController {
  constructor(private readonly service: PronunciationsService) {}

  @Get()
  @RequirePermissions(P.pronunciationsRead)
  @ApiPaginatedResponse(PronunciationWithCategoryDto)
  list(@CurrentUser() user: AuthUser, @Query() query: PronunciationQueryDto) {
    return this.service.list(user, query);
  }

  @Get(':id')
  @RequirePermissions(P.pronunciationsRead)
  @ApiOkResponse({ type: PronunciationWithCategoryDto })
  get(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.service.get(user, id);
  }

  @Post()
  @RequirePermissions(P.pronunciationsCreate)
  @ApiCreatedResponse({ type: PronunciationWithCategoryDto })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreatePronunciationDto) {
    return this.service.create(user, dto);
  }

  @Patch(':id')
  @RequirePermissions(P.pronunciationsUpdate)
  @ApiOkResponse({ type: PronunciationWithCategoryDto })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePronunciationDto,
  ) {
    return this.service.update(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.pronunciationsDelete)
  @ApiNoContentResponse()
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.service.delete(user, id);
  }
}
