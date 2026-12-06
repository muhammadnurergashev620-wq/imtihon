import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PronunciationCategoriesService } from './pronunciation-categories.service';
import { CreatePronunciationCategoryDto } from './dto/create-pronunciation-category.dto';
import { UpdatePronunciationCategoryDto } from './dto/update-pronunciation-category.dto';

@ApiTags('Pronunciation categories')
@ApiBearerAuth()
@Controller('pronunciation-categories')
export class PronunciationCategoriesController {
  constructor(private readonly pronunciationCategoriesService: PronunciationCategoriesService) {}

  @Post()
  create(@Body() dto: CreatePronunciationCategoryDto) {
    return this.pronunciationCategoriesService.create(dto);
  }

  @Get()
  findAll() {
    return this.pronunciationCategoriesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.pronunciationCategoriesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePronunciationCategoryDto) {
    return this.pronunciationCategoriesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.pronunciationCategoriesService.remove(id);
  }
}
