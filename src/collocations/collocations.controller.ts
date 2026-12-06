import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CollocationsService } from './collocations.service';
import { CreateCollocationDto } from './dto/create-collocation.dto';
import { UpdateCollocationDto } from './dto/update-collocation.dto';

@ApiTags('Collocations')
@ApiBearerAuth()
@Controller('collocations')
export class CollocationsController {
  constructor(private readonly collocationsService: CollocationsService) {}

  @Post()
  create(@Body() dto: CreateCollocationDto) {
    return this.collocationsService.create(dto);
  }

  @Get()
  findAll() {
    return this.collocationsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.collocationsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCollocationDto) {
    return this.collocationsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.collocationsService.remove(id);
  }
}
