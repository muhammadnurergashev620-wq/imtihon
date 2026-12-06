import { PartialType } from '@nestjs/swagger';
import { CreateRelationRuleDto } from './create-relation-rule.dto';

export class UpdateRelationRuleDto extends PartialType(CreateRelationRuleDto) {}
