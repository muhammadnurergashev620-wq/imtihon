import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ThesaurusRelationType } from '../../generated/prisma/enums';
import { ApiStandardErrors } from '../../common/decorators/api-errors.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { ApiPaginatedResponse } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { P } from '../access-control/permission-catalog';
import {
  CreateMeaningRelationDto,
  CreateRelationRuleDto,
  MeaningRelationDto,
  RelationRuleDto,
  RelationRuleQueryDto,
  UpdateRelationRuleDto,
} from './dto/thesaurus.dto';
import { ThesaurusService } from './thesaurus.service';

@ApiTags('Thesaurus: relation rules')
@ApiStandardErrors()
@Controller('relation-rules')
export class RelationRulesController {
  constructor(private readonly thesaurus: ThesaurusService) {}

  @Get()
  @RequirePermissions(P.thesaurusRead)
  @ApiPaginatedResponse(RelationRuleDto)
  list(@Query() query: RelationRuleQueryDto) {
    return this.thesaurus.listRules(query);
  }

  @Get(':id')
  @RequirePermissions(P.thesaurusRead)
  @ApiOkResponse({ type: RelationRuleDto })
  get(@Param('id', ParseIntPipe) id: number) {
    return this.thesaurus.getRule(id);
  }

  @Post()
  @RequirePermissions(P.thesaurusCreate)
  @ApiCreatedResponse({ type: RelationRuleDto })
  create(@Body() dto: CreateRelationRuleDto) {
    return this.thesaurus.createRule(dto);
  }

  @Patch(':id')
  @RequirePermissions(P.thesaurusUpdate)
  @ApiOkResponse({ type: RelationRuleDto })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRelationRuleDto) {
    return this.thesaurus.updateRule(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.thesaurusDelete)
  @ApiNoContentResponse()
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.thesaurus.deleteRule(id);
  }
}

@ApiTags('Thesaurus: meaning relations')
@ApiStandardErrors()
@Controller('meanings/:meaningId/relations')
export class MeaningRelationsController {
  constructor(private readonly thesaurus: ThesaurusService) {}

  @Get()
  @RequirePermissions(P.thesaurusRead)
  @ApiOkResponse({ type: [MeaningRelationDto] })
  list(@CurrentUser() user: AuthUser, @Param('meaningId', ParseIntPipe) meaningId: number) {
    return this.thesaurus.listRelations(user, meaningId);
  }

  @Post()
  @RequirePermissions(P.thesaurusCreate)
  @ApiOperation({
    summary: 'Create a relation (the inverse direction is maintained automatically)',
  })
  @ApiCreatedResponse({ type: MeaningRelationDto })
  create(
    @CurrentUser() user: AuthUser,
    @Param('meaningId', ParseIntPipe) meaningId: number,
    @Body() dto: CreateMeaningRelationDto,
  ) {
    return this.thesaurus.createRelation(user, meaningId, dto);
  }

  @Delete(':targetMeaningId/:relationType')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.thesaurusDelete)
  @ApiParam({
    name: 'relationType',
    enum: ThesaurusRelationType,
    enumName: 'ThesaurusRelationType',
  })
  @ApiNoContentResponse({ description: 'Relation and its inverse removed' })
  remove(
    @CurrentUser() user: AuthUser,
    @Param('meaningId', ParseIntPipe) meaningId: number,
    @Param('targetMeaningId', ParseIntPipe) targetMeaningId: number,
    @Param('relationType', new ParseEnumPipe(ThesaurusRelationType))
    relationType: ThesaurusRelationType,
  ) {
    return this.thesaurus.deleteRelation(user, meaningId, targetMeaningId, relationType);
  }
}
