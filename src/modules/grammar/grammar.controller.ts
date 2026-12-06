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
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import { ApiStandardErrors } from '../../common/decorators/api-errors.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { ApiPaginatedResponse } from '../../common/dto/pagination.dto';
import { P } from '../access-control/permission-catalog';
import {
  CreatePartOfSpeechDto,
  CreatePropertyCategoryDto,
  CreatePropertyDto,
  PartOfSpeechDto,
  PartOfSpeechQueryDto,
  PropertyCategoryDto,
  PropertyCategoryQueryDto,
  PropertyDto,
  PropertyQueryDto,
  ReorderByLanguageDto,
  ReorderPropertiesDto,
  UpdatePartOfSpeechDto,
  UpdatePropertyCategoryDto,
  UpdatePropertyDto,
} from './dto/grammar.dto';
import { GrammarService } from './grammar.service';

class PartOfSpeechDetailDto extends PartOfSpeechDto {
  @ApiProperty({ type: [PropertyCategoryDto] }) propertyCategories!: PropertyCategoryDto[];
}

class PropertyCategoryDetailDto extends PropertyCategoryDto {
  @ApiProperty({ type: [PropertyDto] }) properties!: PropertyDto[];
}

@ApiTags('Grammar: parts of speech')
@ApiStandardErrors()
@Controller('parts-of-speech')
export class PartsOfSpeechController {
  constructor(private readonly grammar: GrammarService) {}

  @Get()
  @RequirePermissions(P.grammarRead)
  @ApiPaginatedResponse(PartOfSpeechDto)
  list(@Query() query: PartOfSpeechQueryDto) {
    return this.grammar.listPartsOfSpeech(query);
  }

  @Post('reorder')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(P.grammarUpdate)
  @ApiOkResponse({ type: [PartOfSpeechDto] })
  reorder(@Body() dto: ReorderByLanguageDto) {
    return this.grammar.reorderPartsOfSpeech(dto);
  }

  @Get(':id')
  @RequirePermissions(P.grammarRead)
  @ApiOkResponse({ type: PartOfSpeechDetailDto })
  get(@Param('id', ParseIntPipe) id: number) {
    return this.grammar.getPartOfSpeech(id);
  }

  @Post()
  @RequirePermissions(P.grammarCreate)
  @ApiCreatedResponse({ type: PartOfSpeechDto })
  create(@Body() dto: CreatePartOfSpeechDto) {
    return this.grammar.createPartOfSpeech(dto);
  }

  @Patch(':id')
  @RequirePermissions(P.grammarUpdate)
  @ApiOkResponse({ type: PartOfSpeechDto })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePartOfSpeechDto) {
    return this.grammar.updatePartOfSpeech(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.grammarDelete)
  @ApiNoContentResponse()
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.grammar.deletePartOfSpeech(id);
  }

  @Put(':id/property-categories/:categoryId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.grammarUpdate)
  @ApiNoContentResponse({ description: 'Linked (idempotent)' })
  link(
    @Param('id', ParseIntPipe) id: number,
    @Param('categoryId', ParseIntPipe) categoryId: number,
  ) {
    return this.grammar.linkPropertyCategory(id, categoryId);
  }

  @Delete(':id/property-categories/:categoryId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.grammarUpdate)
  @ApiNoContentResponse()
  unlink(
    @Param('id', ParseIntPipe) id: number,
    @Param('categoryId', ParseIntPipe) categoryId: number,
  ) {
    return this.grammar.unlinkPropertyCategory(id, categoryId);
  }
}

@ApiTags('Grammar: property categories')
@ApiStandardErrors()
@Controller('property-categories')
export class PropertyCategoriesController {
  constructor(private readonly grammar: GrammarService) {}

  @Get()
  @RequirePermissions(P.grammarRead)
  @ApiPaginatedResponse(PropertyCategoryDto)
  list(@Query() query: PropertyCategoryQueryDto) {
    return this.grammar.listPropertyCategories(query);
  }

  @Post('reorder')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(P.grammarUpdate)
  @ApiOkResponse({ type: [PropertyCategoryDto] })
  reorder(@Body() dto: ReorderByLanguageDto) {
    return this.grammar.reorderPropertyCategories(dto);
  }

  @Get(':id')
  @RequirePermissions(P.grammarRead)
  @ApiOkResponse({ type: PropertyCategoryDetailDto })
  get(@Param('id', ParseIntPipe) id: number) {
    return this.grammar.getPropertyCategory(id);
  }

  @Post()
  @RequirePermissions(P.grammarCreate)
  @ApiCreatedResponse({ type: PropertyCategoryDto })
  create(@Body() dto: CreatePropertyCategoryDto) {
    return this.grammar.createPropertyCategory(dto);
  }

  @Patch(':id')
  @RequirePermissions(P.grammarUpdate)
  @ApiOkResponse({ type: PropertyCategoryDto })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePropertyCategoryDto) {
    return this.grammar.updatePropertyCategory(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.grammarDelete)
  @ApiNoContentResponse()
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.grammar.deletePropertyCategory(id);
  }
}

@ApiTags('Grammar: properties')
@ApiStandardErrors()
@Controller('properties')
export class PropertiesController {
  constructor(private readonly grammar: GrammarService) {}

  @Get()
  @RequirePermissions(P.grammarRead)
  @ApiPaginatedResponse(PropertyDto)
  list(@Query() query: PropertyQueryDto) {
    return this.grammar.listProperties(query);
  }

  @Post('reorder')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(P.grammarUpdate)
  @ApiOkResponse({ type: [PropertyDto] })
  reorder(@Body() dto: ReorderPropertiesDto) {
    return this.grammar.reorderProperties(dto);
  }

  @Get(':id')
  @RequirePermissions(P.grammarRead)
  @ApiOkResponse({ type: PropertyDto })
  get(@Param('id', ParseIntPipe) id: number) {
    return this.grammar.getProperty(id);
  }

  @Post()
  @RequirePermissions(P.grammarCreate)
  @ApiCreatedResponse({ type: PropertyDto })
  create(@Body() dto: CreatePropertyDto) {
    return this.grammar.createProperty(dto);
  }

  @Patch(':id')
  @RequirePermissions(P.grammarUpdate)
  @ApiOkResponse({ type: PropertyDto })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePropertyDto) {
    return this.grammar.updateProperty(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.grammarDelete)
  @ApiNoContentResponse()
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.grammar.deleteProperty(id);
  }
}
