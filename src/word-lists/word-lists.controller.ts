import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { WordListsService } from './word-lists.service';
import { AddWordListItemDto } from './dto/add-word-list-item.dto';
import { CreateWordListDto } from './dto/create-word-list.dto';
import { UpdateWordListDto } from './dto/update-word-list.dto';

@ApiTags('Word lists')
@ApiBearerAuth()
@Controller('word-lists')
export class WordListsController {
  constructor(private readonly wordListsService: WordListsService) {}

  @Post()
  create(@Body() dto: CreateWordListDto) {
    return this.wordListsService.create(dto);
  }

  @Get()
  findAll() {
    return this.wordListsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.wordListsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateWordListDto) {
    return this.wordListsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.wordListsService.remove(id);
  }

  @Get(':id/items')
  findItems(@Param('id', ParseIntPipe) id: number) {
    return this.wordListsService.findItems(id);
  }

  @Post(':id/items')
  addItem(@Param('id', ParseIntPipe) id: number, @Body() dto: AddWordListItemDto) {
    return this.wordListsService.addItem(id, dto);
  }

  @Delete(':id/items/:wordId')
  removeItem(@Param('id', ParseIntPipe) id: number, @Param('wordId', ParseIntPipe) wordId: number) {
    return this.wordListsService.removeItem(id, wordId);
  }
}
