import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PronunciationsService } from './pronunciations.service';
import { CreatePronunciationDto } from './dto/create-pronunciation.dto';
import { UpdatePronunciationDto } from './dto/update-pronunciation.dto';

@ApiTags('Pronunciations')
@ApiBearerAuth()
@Controller('pronunciations')
export class PronunciationsController {
  constructor(private readonly pronunciationsService: PronunciationsService) {}

  @Post()
  create(@Body() dto: CreatePronunciationDto) {
    return this.pronunciationsService.create(dto);
  }

  @Get()
  findAll() {
    return this.pronunciationsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.pronunciationsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePronunciationDto) {
    return this.pronunciationsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.pronunciationsService.remove(id);
  }
}
