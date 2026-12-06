import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RelationRulesService } from './relation-rules.service';
import { CreateRelationRuleDto } from './dto/create-relation-rule.dto';
import { UpdateRelationRuleDto } from './dto/update-relation-rule.dto';

@ApiTags('Relation rules')
@ApiBearerAuth()
@Controller('relation-rules')
export class RelationRulesController {
  constructor(private readonly relationRulesService: RelationRulesService) {}

  @Post()
  create(@Body() dto: CreateRelationRuleDto) {
    return this.relationRulesService.create(dto);
  }

  @Get()
  findAll() {
    return this.relationRulesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.relationRulesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRelationRuleDto) {
    return this.relationRulesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.relationRulesService.remove(id);
  }
}
