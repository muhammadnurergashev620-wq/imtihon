import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PropertyCategoriesService } from './property-categories.service';
import { CreatePropertyCategoryDto } from './dto/create-property-category.dto';
import { UpdatePropertyCategoryDto } from './dto/update-property-category.dto';

@ApiTags('Property categories')
@ApiBearerAuth()
@Controller('property-categories')
export class PropertyCategoriesController {
  constructor(private readonly propertyCategoriesService: PropertyCategoriesService) {}

  @Post()
  create(@Body() dto: CreatePropertyCategoryDto) {
    return this.propertyCategoriesService.create(dto);
  }

  @Get()
  findAll() {
    return this.propertyCategoriesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.propertyCategoriesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePropertyCategoryDto) {
    return this.propertyCategoriesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.propertyCategoriesService.remove(id);
  }
}
