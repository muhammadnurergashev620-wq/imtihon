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
import {
  AddWordListItemDto,
  CreateWordListCategoryDto,
  CreateWordListDto,
  ReorderItemsDto,
  ReorderWordListCategoriesDto,
  ReorderWordListsDto,
  UpdateWordListCategoryDto,
  UpdateWordListDto,
  WordListCategoryDto,
  WordListCategoryQueryDto,
  WordListCategoryTreeDto,
  WordListCategoryTreeQueryDto,
  WordListDto,
  WordListItemDto,
  WordListQueryDto,
} from './dto/word-list.dto';
import { WordListsService } from './word-lists.service';

@ApiTags('Word list categories')
@ApiStandardErrors()
@RequirePermissions(P.wordListsManage)
@Controller('word-list-categories')
export class WordListCategoriesController {
  constructor(private readonly service: WordListsService) {}

  @Get()
  @ApiPaginatedResponse(WordListCategoryDto)
  list(@CurrentUser() user: AuthUser, @Query() query: WordListCategoryQueryDto) {
    return this.service.listCategories(user, query);
  }

  @Get('tree')
  @ApiOkResponse({ type: [WordListCategoryTreeDto] })
  tree(@CurrentUser() user: AuthUser, @Query() query: WordListCategoryTreeQueryDto) {
    return this.service.categoryTree(user, query.dictionaryId, query.userId);
  }

  @Post('reorder')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: [WordListCategoryDto] })
  reorder(@CurrentUser() user: AuthUser, @Body() dto: ReorderWordListCategoriesDto) {
    return this.service.reorderCategories(user, dto);
  }

  @Get(':id')
  @ApiOkResponse({ type: WordListCategoryDto })
  get(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.service.getCategory(user, id);
  }

  @Post()
  @ApiCreatedResponse({ type: WordListCategoryDto })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateWordListCategoryDto) {
    return this.service.createCategory(user, dto);
  }

  @Patch(':id')
  @ApiOkResponse({ type: WordListCategoryDto })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWordListCategoryDto,
  ) {
    return this.service.updateCategory(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Deletes sub-categories, lists and items too' })
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.service.deleteCategory(user, id);
  }
}

@ApiTags('Word lists')
@ApiStandardErrors()
@RequirePermissions(P.wordListsManage)
@Controller('word-lists')
export class WordListsController {
  constructor(private readonly service: WordListsService) {}

  @Get()
  @ApiPaginatedResponse(WordListDto)
  list(@CurrentUser() user: AuthUser, @Query() query: WordListQueryDto) {
    return this.service.listLists(user, query);
  }

  @Post('reorder')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: [WordListDto] })
  reorder(@CurrentUser() user: AuthUser, @Body() dto: ReorderWordListsDto) {
    return this.service.reorderLists(user, dto.categoryId, dto.ids);
  }

  @Get(':id')
  @ApiOkResponse({ type: WordListDto })
  async get(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    const { category: _category, ...list } = await this.service.getList(user, id);
    return list;
  }

  @Post()
  @ApiCreatedResponse({ type: WordListDto })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateWordListDto) {
    return this.service.createList(user, dto);
  }

  @Patch(':id')
  @ApiOkResponse({ type: WordListDto })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWordListDto,
  ) {
    return this.service.updateList(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.service.deleteList(user, id);
  }

  // ───────────── Items ─────────────

  @Get(':id/items')
  @ApiOkResponse({ type: [WordListItemDto] })
  items(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.service.listItems(user, id);
  }

  @Post(':id/items')
  @ApiCreatedResponse({ type: WordListItemDto })
  addItem(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AddWordListItemDto,
  ) {
    return this.service.addItem(user, id, dto.wordId);
  }

  @Post(':id/items/reorder')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: [WordListItemDto] })
  reorderItems(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReorderItemsDto,
  ) {
    return this.service.reorderItems(user, id, dto.ids);
  }

  @Delete(':id/items/:wordId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  removeItem(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Param('wordId', ParseIntPipe) wordId: number,
  ) {
    return this.service.removeItem(user, id, wordId);
  }
}
