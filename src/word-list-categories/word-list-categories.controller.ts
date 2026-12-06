import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { WordListCategoriesService } from './word-list-categories.service';
import { CreateWordListCategoryDto } from './dto/create-word-list-category.dto';
import { UpdateWordListCategoryDto } from './dto/update-word-list-category.dto';

@ApiTags('Word list categories')
@ApiBearerAuth()
@Controller('word-list-categories')
export class WordListCategoriesController {
  constructor(private readonly wordListCategoriesService: WordListCategoriesService) {}

  @Post()
  create(@Req() req: { user: { sub: number } }, @Body() dto: CreateWordListCategoryDto) {
    return this.wordListCategoriesService.create(req.user.sub, dto);
  }

  @Get()
  findAll(@Req() req: { user: { sub: number } }) {
    return this.wordListCategoriesService.findAll(req.user.sub);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.wordListCategoriesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateWordListCategoryDto) {
    return this.wordListCategoriesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.wordListCategoriesService.remove(id);
  }
}
