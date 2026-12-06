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
import { MeaningsService } from './meanings.service';
import { CreateMeaningDto } from './dto/create-meaning.dto';
import { UpdateMeaningDto } from './dto/update-meaning.dto';

@ApiTags('Meanings')
@ApiBearerAuth()
@Controller('meanings')
export class MeaningsController {
  constructor(private readonly meaningsService: MeaningsService) {}

  @Post()
  create(@Body() dto: CreateMeaningDto) {
    return this.meaningsService.create(dto);
  }

  @Get()
  findAll() {
    return this.meaningsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.meaningsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateMeaningDto) {
    return this.meaningsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.meaningsService.remove(id);
  }

  @Get(':id/properties')
  findProperties(@Param('id', ParseIntPipe) id: number) {
    return this.meaningsService.findProperties(id);
  }

  @Put(':id/properties/:propertyId')
  addProperty(
    @Param('id', ParseIntPipe) id: number,
    @Param('propertyId', ParseIntPipe) propertyId: number,
  ) {
    return this.meaningsService.addProperty(id, propertyId);
  }

  @Delete(':id/properties/:propertyId')
  removeProperty(
    @Param('id', ParseIntPipe) id: number,
    @Param('propertyId', ParseIntPipe) propertyId: number,
  ) {
    return this.meaningsService.removeProperty(id, propertyId);
  }

  @Get(':id/domains')
  findDomains(@Param('id', ParseIntPipe) id: number) {
    return this.meaningsService.findDomains(id);
  }

  @Put(':id/domains/:domainId')
  addDomain(
    @Param('id', ParseIntPipe) id: number,
    @Param('domainId', ParseIntPipe) domainId: number,
  ) {
    return this.meaningsService.addDomain(id, domainId);
  }

  @Delete(':id/domains/:domainId')
  removeDomain(
    @Param('id', ParseIntPipe) id: number,
    @Param('domainId', ParseIntPipe) domainId: number,
  ) {
    return this.meaningsService.removeDomain(id, domainId);
  }
}
