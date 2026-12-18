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
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorator/public.decorator';
import { AccessRoles } from '../../common/decorator/roles.decorator';
import { Roles } from '../../common/enum';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { CreatePartOfSpeechDto } from './dto/create-part-of-speech.dto';
import { QueryPartOfSpeechDto } from './dto/query-part-of-speech.dto';
import { UpdatePartOfSpeechDto } from './dto/update-part-of-speech.dto';
import { PartsOfSpeechService } from './parts-of-speech.service';

@ApiTags('Parts of speech')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('parts-of-speech')
export class PartsOfSpeechController {
  constructor(private readonly partsOfSpeechService: PartsOfSpeechService) {}

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Post()
  create(@Body() dto: CreatePartOfSpeechDto) {
    return this.partsOfSpeechService.create(dto);
  }

  @Public()
  @Get()
  findAll(@Query() query: QueryPartOfSpeechDto) {
    return this.partsOfSpeechService.findAll(query);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.partsOfSpeechService.findOne(id);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePartOfSpeechDto) {
    return this.partsOfSpeechService.update(id, dto);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.partsOfSpeechService.remove(id);
  }

  @Get(':id/property-categories')
  findPropertyCategories(@Param('id', ParseIntPipe) id: number) {
    return this.partsOfSpeechService.findPropertyCategories(id);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Put(':id/property-categories/:categoryId')
  addPropertyCategory(
    @Param('id', ParseIntPipe) id: number,
    @Param('categoryId', ParseIntPipe) categoryId: number,
  ) {
    return this.partsOfSpeechService.addPropertyCategory(id, categoryId);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Delete(':id/property-categories/:categoryId')
  removePropertyCategory(
    @Param('id', ParseIntPipe) id: number,
    @Param('categoryId', ParseIntPipe) categoryId: number,
  ) {
    return this.partsOfSpeechService.removePropertyCategory(id, categoryId);
  }
}
