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
import { AccessRoles } from '../../common/decorator/roles.decorator';
import { Roles } from '../../common/enum';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { CreateMeaningDto } from './dto/create-meaning.dto';
import { QueryMeaningDto } from './dto/query-meaning.dto';
import { UpdateMeaningDto } from './dto/update-meaning.dto';
import { MeaningsService } from './meanings.service';

@ApiTags('Meanings')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('meanings')
export class MeaningsController {
  constructor(private readonly meaningsService: MeaningsService) {}

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Post()
  create(@Body() dto: CreateMeaningDto) {
    return this.meaningsService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryMeaningDto) {
    return this.meaningsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.meaningsService.findOne(id);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateMeaningDto) {
    return this.meaningsService.update(id, dto);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.meaningsService.remove(id);
  }

  @Get(':id/properties')
  findProperties(@Param('id', ParseIntPipe) id: number) {
    return this.meaningsService.findProperties(id);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Put(':id/properties/:propertyId')
  addProperty(
    @Param('id', ParseIntPipe) id: number,
    @Param('propertyId', ParseIntPipe) propertyId: number,
  ) {
    return this.meaningsService.addProperty(id, propertyId);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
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

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Put(':id/domains/:domainId')
  addDomain(
    @Param('id', ParseIntPipe) id: number,
    @Param('domainId', ParseIntPipe) domainId: number,
  ) {
    return this.meaningsService.addDomain(id, domainId);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Delete(':id/domains/:domainId')
  removeDomain(
    @Param('id', ParseIntPipe) id: number,
    @Param('domainId', ParseIntPipe) domainId: number,
  ) {
    return this.meaningsService.removeDomain(id, domainId);
  }
}
