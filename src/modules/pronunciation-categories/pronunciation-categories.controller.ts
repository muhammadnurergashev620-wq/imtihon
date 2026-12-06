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
import { CreatePronunciationCategoryDto } from './dto/create-pronunciation-category.dto';
import { QueryPronunciationCategoryDto } from './dto/query-pronunciation-category.dto';
import { UpdatePronunciationCategoryDto } from './dto/update-pronunciation-category.dto';
import { PronunciationCategoriesService } from './pronunciation-categories.service';

@ApiTags('Pronunciation categories')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('pronunciation-categories')
export class PronunciationCategoriesController {
  constructor(private readonly pronunciationCategoriesService: PronunciationCategoriesService) {}

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Post()
  create(@Body() dto: CreatePronunciationCategoryDto) {
    return this.pronunciationCategoriesService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryPronunciationCategoryDto) {
    return this.pronunciationCategoriesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.pronunciationCategoriesService.findOne(id);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePronunciationCategoryDto) {
    return this.pronunciationCategoriesService.update(id, dto);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.pronunciationCategoriesService.remove(id);
  }
}
