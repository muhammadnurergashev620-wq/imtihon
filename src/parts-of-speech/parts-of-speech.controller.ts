import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PartsOfSpeechService } from './parts-of-speech.service';
import { CreatePartOfSpeechDto } from './dto/create-part-of-speech.dto';
import { UpdatePartOfSpeechDto } from './dto/update-part-of-speech.dto';

@ApiTags('Parts of speech')
@ApiBearerAuth()
@Controller('parts-of-speech')
export class PartsOfSpeechController {
  constructor(private readonly partsOfSpeechService: PartsOfSpeechService) {}

  @Post()
  create(@Body() dto: CreatePartOfSpeechDto) {
    return this.partsOfSpeechService.create(dto);
  }

  @Get()
  findAll() {
    return this.partsOfSpeechService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.partsOfSpeechService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePartOfSpeechDto) {
    return this.partsOfSpeechService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.partsOfSpeechService.remove(id);
  }

  @Get(':id/property-categories')
  findPropertyCategories(@Param('id', ParseIntPipe) id: number) {
    return this.partsOfSpeechService.findPropertyCategories(id);
  }

  @Put(':id/property-categories/:categoryId')
  addPropertyCategory(
    @Param('id', ParseIntPipe) id: number,
    @Param('categoryId', ParseIntPipe) categoryId: number,
  ) {
    return this.partsOfSpeechService.addPropertyCategory(id, categoryId);
  }

  @Delete(':id/property-categories/:categoryId')
  removePropertyCategory(
    @Param('id', ParseIntPipe) id: number,
    @Param('categoryId', ParseIntPipe) categoryId: number,
  ) {
    return this.partsOfSpeechService.removePropertyCategory(id, categoryId);
  }
}
