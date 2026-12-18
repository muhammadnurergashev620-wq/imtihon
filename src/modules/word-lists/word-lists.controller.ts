import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type RequestUser } from '../../common/decorator/current-user.decorator';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { AddWordListItemDto } from './dto/add-word-list-item.dto';
import { CreateWordListDto } from './dto/create-word-list.dto';
import { OrderWordListItemsDto } from './dto/order-word-list-items.dto';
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
  create(@CurrentUser() actor: RequestUser, @Body() dto: CreateWordListDto) {
    return this.wordListsService.create(actor, dto);
  }

  @Get()
  findAll(@CurrentUser() actor: RequestUser, @Query() query: QueryWordListDto) {
    return this.wordListsService.findAll(actor, query);
  }

  @Get(':id')
  findOne(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.wordListsService.findOne(actor, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWordListDto,
  ) {
    return this.wordListsService.update(actor, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.wordListsService.remove(actor, id);
  }

  @Get(':id/items')
  findItems(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.wordListsService.findItems(actor, id);
  }

  @Post(':id/items')
  addItem(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AddWordListItemDto,
  ) {
    return this.wordListsService.addItem(actor, id, dto);
  }

  @Put(':id/order')
  orderItems(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: OrderWordListItemsDto,
  ) {
    return this.wordListsService.orderItems(actor, id, dto.wordIds);
  }

  @Post(':id/copy')
  @HttpCode(200)
  copy(@CurrentUser() actor: RequestUser, @Param('id', ParseIntPipe) id: number) {
    return this.wordListsService.copy(actor, id);
  }

  @Delete(':id/items/:wordId')
  removeItem(
    @CurrentUser() actor: RequestUser,
    @Param('id', ParseIntPipe) id: number,
    @Param('wordId', ParseIntPipe) wordId: number,
  ) {
    return this.wordListsService.removeItem(actor, id, wordId);
  }
}
