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
import { CreateRelationRuleDto } from './dto/create-relation-rule.dto';
import { QueryRelationRuleDto } from './dto/query-relation-rule.dto';
import { UpdateRelationRuleDto } from './dto/update-relation-rule.dto';
import { RelationRulesService } from './relation-rules.service';

@ApiTags('Relation rules')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('relation-rules')
export class RelationRulesController {
  constructor(private readonly relationRulesService: RelationRulesService) {}

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Post()
  create(@Body() dto: CreateRelationRuleDto) {
    return this.relationRulesService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryRelationRuleDto) {
    return this.relationRulesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.relationRulesService.findOne(id);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRelationRuleDto) {
    return this.relationRulesService.update(id, dto);
  }

  @AccessRoles(Roles.ADMIN, Roles.TEACHER)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.relationRulesService.remove(id);
  }
}
