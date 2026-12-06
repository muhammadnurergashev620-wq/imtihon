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
import { UserId } from '../../common/decorator/current-user.decorator';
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
  create(@UserId() userId: number, @Body() dto: CreateWordListCategoryDto) {
    return this.wordListCategoriesService.create(userId, dto);
  }

  @Get()
  findAll(@UserId() userId: number, @Query() query: QueryWordListCategoryDto) {
    return this.wordListCategoriesService.findAll(userId, query);
  }

  @Get(':id')
  findOne(@UserId() userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.wordListCategoriesService.findOne(userId, id);
  }

  @Patch(':id')
  update(
    @UserId() userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWordListCategoryDto,
  ) {
    return this.wordListCategoriesService.update(userId, id, dto);
  }

  @Delete(':id')
  remove(@UserId() userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.wordListCategoriesService.remove(userId, id);
  }
}
