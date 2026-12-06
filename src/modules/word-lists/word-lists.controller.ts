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
import { AddWordListItemDto } from './dto/add-word-list-item.dto';
import { CreateWordListDto } from './dto/create-word-list.dto';
import { QueryWordListDto } from './dto/query-word-list.dto';
import { UpdateWordListDto } from './dto/update-word-list.dto';
import { WordListsService } from './word-lists.service';

@ApiTags('Word lists')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('word-lists')
export class WordListsController {
  constructor(private readonly wordListsService: WordListsService) {}

  @Post()
  create(@UserId() userId: number, @Body() dto: CreateWordListDto) {
    return this.wordListsService.create(userId, dto);
  }

  @Get()
  findAll(@UserId() userId: number, @Query() query: QueryWordListDto) {
    return this.wordListsService.findAll(userId, query);
  }

  @Get(':id')
  findOne(@UserId() userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.wordListsService.findOne(userId, id);
  }

  @Patch(':id')
  update(
    @UserId() userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWordListDto,
  ) {
    return this.wordListsService.update(userId, id, dto);
  }

  @Delete(':id')
  remove(@UserId() userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.wordListsService.remove(userId, id);
  }

  @Get(':id/items')
  findItems(@UserId() userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.wordListsService.findItems(userId, id);
  }

  @Post(':id/items')
  addItem(
    @UserId() userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AddWordListItemDto,
  ) {
    return this.wordListsService.addItem(userId, id, dto);
  }

  @Delete(':id/items/:wordId')
  removeItem(
    @UserId() userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Param('wordId', ParseIntPipe) wordId: number,
  ) {
    return this.wordListsService.removeItem(userId, id, wordId);
  }
}
