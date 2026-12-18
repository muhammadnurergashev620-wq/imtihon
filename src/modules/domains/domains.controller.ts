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
import { CreateDomainDto } from './dto/create-domain.dto';
import { QueryDomainDto } from './dto/query-domain.dto';
import { UpdateDomainDto } from './dto/update-domain.dto';
import { DomainsService } from './domains.service';

@ApiTags('Domains')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('domains')
export class DomainsController {
  constructor(private readonly domainsService: DomainsService) {}

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Post()
  create(@Body() dto: CreateDomainDto) {
    return this.domainsService.create(dto);
  }

  @Public()
  @Get()
  findAll(@Query() query: QueryDomainDto) {
    return this.domainsService.findAll(query);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.domainsService.findOne(id);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDomainDto) {
    return this.domainsService.update(id, dto);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.domainsService.remove(id);
  }
}
