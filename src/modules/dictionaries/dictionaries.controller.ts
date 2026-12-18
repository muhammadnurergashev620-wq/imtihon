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
import { Public } from '../../common/decorator/public.decorator';
import { AccessRoles } from '../../common/decorator/roles.decorator';
import { Roles } from '../../common/enum';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { CreateDictionaryDto } from './dto/create-dictionary.dto';
import { QueryDictionaryDto } from './dto/query-dictionary.dto';
import { UpdateDictionaryDto } from './dto/update-dictionary.dto';
import { DictionariesService } from './dictionaries.service';

@ApiTags('Dictionaries')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('dictionaries')
export class DictionariesController {
  constructor(private readonly dictionariesService: DictionariesService) {}

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Post()
  create(@Body() dto: CreateDictionaryDto) {
    return this.dictionariesService.create(dto);
  }

  @Public()
  @Get()
  findAll(@Query() query: QueryDictionaryDto) {
    return this.dictionariesService.findAll(query);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.dictionariesService.findOne(id);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDictionaryDto) {
    return this.dictionariesService.update(id, dto);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.dictionariesService.remove(id);
  }
}
