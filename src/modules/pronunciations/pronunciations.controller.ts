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
import { CreatePronunciationDto } from './dto/create-pronunciation.dto';
import { QueryPronunciationDto } from './dto/query-pronunciation.dto';
import { UpdatePronunciationDto } from './dto/update-pronunciation.dto';
import { PronunciationsService } from './pronunciations.service';

@ApiTags('Pronunciations')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('pronunciations')
export class PronunciationsController {
  constructor(private readonly pronunciationsService: PronunciationsService) {}

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Post()
  create(@Body() dto: CreatePronunciationDto) {
    return this.pronunciationsService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryPronunciationDto) {
    return this.pronunciationsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.pronunciationsService.findOne(id);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePronunciationDto) {
    return this.pronunciationsService.update(id, dto);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.pronunciationsService.remove(id);
  }
}
