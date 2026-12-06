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
} from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ThesaurusRelationType } from '../generated/prisma/client';
import { CreateMeaningRelationDto } from './dto/create-meaning-relation.dto';
import { MeaningRelationsService } from './meaning-relations.service';

@ApiTags('Meaning relations')
@ApiBearerAuth()
@Controller('meaning-relations')
export class MeaningRelationsController {
  constructor(private readonly meaningRelationsService: MeaningRelationsService) {}

  @Post()
  create(@Body() dto: CreateMeaningRelationDto) {
    return this.meaningRelationsService.create(dto);
  }

  @Get()
  @ApiQuery({ name: 'meaningId', required: false, type: Number })
  findAll(@Query('meaningId') meaningId?: string) {
    return this.meaningRelationsService.findAll(meaningId ? Number(meaningId) : undefined);
  }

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
