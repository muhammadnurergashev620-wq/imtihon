import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiParam, ApiTags } from '@nestjs/swagger';
import { ThesaurusRelationType } from '../../../generated/prisma/client';
import { AccessRoles } from '../../common/decorator/roles.decorator';
import { Roles } from '../../common/enum';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { CreateMeaningRelationDto } from './dto/create-meaning-relation.dto';
import { QueryMeaningRelationDto } from './dto/query-meaning-relation.dto';
import { MeaningRelationsService } from './meaning-relations.service';

@ApiTags('Meaning relations')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('meaning-relations')
export class MeaningRelationsController {
  constructor(private readonly meaningRelationsService: MeaningRelationsService) {}

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Post()
  create(@Body() dto: CreateMeaningRelationDto) {
    return this.meaningRelationsService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryMeaningRelationDto) {
    return this.meaningRelationsService.findAll(query);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @ApiParam({ name: 'relationType', enum: ThesaurusRelationType })
  @Delete(':sourceMeaningId/:targetMeaningId/:relationType')
  remove(
    @Param('sourceMeaningId', ParseIntPipe) sourceMeaningId: number,
    @Param('targetMeaningId', ParseIntPipe) targetMeaningId: number,
    @Param('relationType', new ParseEnumPipe(ThesaurusRelationType))
    relationType: ThesaurusRelationType,
  ) {
    return this.meaningRelationsService.remove(sourceMeaningId, targetMeaningId, relationType);
  }
}
