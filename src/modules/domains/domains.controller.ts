import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { ApiStandardErrors } from '../../common/decorators/api-errors.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { ApiPaginatedResponse } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { P } from '../access-control/permission-catalog';
import { DomainsService } from './domains.service';
import {
  CreateDomainDto,
  DomainDto,
  DomainQueryDto,
  DomainTreeNodeDto,
  DomainTreeQueryDto,
  ReorderDomainsDto,
  UpdateDomainDto,
} from './dto/domain.dto';

@ApiTags('Domains')
@ApiStandardErrors()
@Controller('domains')
export class DomainsController {
  constructor(private readonly domains: DomainsService) {}

  @Get()
  @RequirePermissions(P.domainsRead)
  @ApiPaginatedResponse(DomainDto)
  list(@Query() query: DomainQueryDto) {
    return this.domains.list(query);
  }

  @Get('tree')
  @RequirePermissions(P.domainsRead)
  @ApiOkResponse({ type: [DomainTreeNodeDto] })
  tree(@Query() query: DomainTreeQueryDto) {
    return this.domains.tree(query.languageId);
  }

  @Post('reorder')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(P.domainsUpdate)
  @ApiOkResponse({ type: [DomainDto] })
  reorder(@Body() dto: ReorderDomainsDto) {
    return this.domains.reorder(dto);
  }

  @Get(':id')
  @RequirePermissions(P.domainsRead)
  @ApiOkResponse({ type: DomainDto })
  get(@Param('id', ParseIntPipe) id: number) {
    return this.domains.get(id);
  }

  @Post()
  @RequirePermissions(P.domainsCreate)
  @ApiCreatedResponse({ type: DomainDto })
  create(@Body() dto: CreateDomainDto) {
    return this.domains.create(dto);
  }

  @Patch(':id')
  @RequirePermissions(P.domainsUpdate)
  @ApiOkResponse({ type: DomainDto })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDomainDto) {
    return this.domains.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.domainsDelete)
  @ApiNoContentResponse()
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.domains.delete(id);
  }
}

@ApiTags('Domains')
@ApiStandardErrors()
@Controller('meanings/:meaningId/domains')
export class MeaningDomainsController {
  constructor(private readonly domains: DomainsService) {}

  @Get()
  @RequirePermissions(P.wordsRead)
  @ApiOkResponse({ type: [DomainDto] })
  list(@CurrentUser() user: AuthUser, @Param('meaningId', ParseIntPipe) meaningId: number) {
    return this.domains.listMeaningDomains(user, meaningId);
  }

  @Put(':domainId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.wordsUpdate)
  @ApiNoContentResponse({ description: 'Assigned (idempotent)' })
  assign(
    @CurrentUser() user: AuthUser,
    @Param('meaningId', ParseIntPipe) meaningId: number,
    @Param('domainId', ParseIntPipe) domainId: number,
  ) {
    return this.domains.assignMeaningDomain(user, meaningId, domainId);
  }

  @Delete(':domainId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.wordsUpdate)
  @ApiNoContentResponse()
  remove(
    @CurrentUser() user: AuthUser,
    @Param('meaningId', ParseIntPipe) meaningId: number,
    @Param('domainId', ParseIntPipe) domainId: number,
  ) {
    return this.domains.removeMeaningDomain(user, meaningId, domainId);
  }
}
