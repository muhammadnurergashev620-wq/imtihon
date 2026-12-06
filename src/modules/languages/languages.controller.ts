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
  Query,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { ApiStandardErrors } from '../../common/decorators/api-errors.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { ApiPaginatedResponse } from '../../common/dto/pagination.dto';
import { P } from '../access-control/permission-catalog';
import {
  CreateLanguageDto,
  LanguageDto,
  LanguageQueryDto,
  UpdateLanguageDto,
} from './dto/language.dto';
import { LanguagesService } from './languages.service';

@ApiTags('Languages')
@ApiStandardErrors()
@Controller('languages')
export class LanguagesController {
  constructor(private readonly languages: LanguagesService) {}

  @Get()
  @RequirePermissions(P.languagesRead)
  @ApiPaginatedResponse(LanguageDto)
  list(@Query() query: LanguageQueryDto) {
    return this.languages.list(query);
  }

  @Get(':id')
  @RequirePermissions(P.languagesRead)
  @ApiOkResponse({ type: LanguageDto })
  get(@Param('id', ParseIntPipe) id: number) {
    return this.languages.get(id);
  }

  @Post()
  @RequirePermissions(P.languagesCreate)
  @ApiCreatedResponse({ type: LanguageDto })
  create(@Body() dto: CreateLanguageDto) {
    return this.languages.create(dto);
  }

  @Patch(':id')
  @RequirePermissions(P.languagesUpdate)
  @ApiOkResponse({ type: LanguageDto })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateLanguageDto) {
    return this.languages.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.languagesDelete)
  @ApiNoContentResponse()
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.languages.delete(id);
  }
}
