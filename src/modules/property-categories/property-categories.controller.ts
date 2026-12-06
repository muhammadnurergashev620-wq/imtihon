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
import { AccessRoles } from '../../common/decorator/roles.decorator';
import { Roles } from '../../common/enum';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { CreatePropertyCategoryDto } from './dto/create-property-category.dto';
import { QueryPropertyCategoryDto } from './dto/query-property-category.dto';
import { UpdatePropertyCategoryDto } from './dto/update-property-category.dto';
import { PropertyCategoriesService } from './property-categories.service';

@ApiTags('Property categories')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('property-categories')
export class PropertyCategoriesController {
  constructor(private readonly propertyCategoriesService: PropertyCategoriesService) {}

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Post()
  create(@Body() dto: CreatePropertyCategoryDto) {
    return this.propertyCategoriesService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryPropertyCategoryDto) {
    return this.propertyCategoriesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.propertyCategoriesService.findOne(id);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePropertyCategoryDto) {
    return this.propertyCategoriesService.update(id, dto);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.propertyCategoriesService.remove(id);
  }
}
