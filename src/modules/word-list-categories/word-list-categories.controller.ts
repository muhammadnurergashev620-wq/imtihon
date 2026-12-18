import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type RequestUser } from '../../common/decorator/current-user.decorator';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { CreateWordListCategoryDto } from './dto/create-word-list-category.dto';
import { QueryWordListCategoryDto } from './dto/query-word-list-category.dto';
import { UpdateWordListCategoryDto } from './dto/update-word-list-category.dto';
import { WordListCategoriesService } from './word-list-categories.service';

@ApiTags('Word list categories')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('word-list-categories')
export class WordListCategoriesController {
  constructor(private readonly wordListCategoriesService: WordListCategoriesService) {}

  @Post()
  create(@CurrentUser() actor: RequestUser, @Body() dto: CreateWordListCategoryDto) {
    return this.wordListCategoriesService.create(actor, dto);
  }

  @Get()
  findAll(@CurrentUser() actor: RequestUser, @Query() query: QueryWordListCategoryDto) {
    return this.wordListCategoriesService.findAll(actor, query);
  }

  @Get(':id')
  findOne(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.wordListCategoriesService.findOne(actor, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWordListCategoryDto,
  ) {
    return this.wordListCategoriesService.update(actor, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.wordListCategoriesService.remove(actor, id);
  }
}
