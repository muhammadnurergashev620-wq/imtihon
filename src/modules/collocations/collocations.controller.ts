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
import { CreateCollocationDto } from './dto/create-collocation.dto';
import { QueryCollocationDto } from './dto/query-collocation.dto';
import { UpdateCollocationDto } from './dto/update-collocation.dto';
import { CollocationsService } from './collocations.service';

@ApiTags('Collocations')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('collocations')
export class CollocationsController {
  constructor(private readonly collocationsService: CollocationsService) {}

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Post()
  create(@Body() dto: CreateCollocationDto) {
    return this.collocationsService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryCollocationDto) {
    return this.collocationsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.collocationsService.findOne(id);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCollocationDto) {
    return this.collocationsService.update(id, dto);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.collocationsService.remove(id);
  }
}
