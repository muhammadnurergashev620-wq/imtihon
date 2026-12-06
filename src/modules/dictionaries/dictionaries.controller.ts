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
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { ApiPaginatedResponse } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { P } from '../access-control/permission-catalog';
import { DictionariesService } from './dictionaries.service';
import {
  CreateDictionaryDto,
  DictionaryDetailDto,
  DictionaryQueryDto,
  UpdateDictionaryDto,
} from './dto/dictionary.dto';

@ApiTags('Dictionaries')
@ApiStandardErrors()
@Controller('dictionaries')
export class DictionariesController {
  constructor(private readonly dictionaries: DictionariesService) {}

  @Get()
  @RequirePermissions(P.dictionariesRead)
  @ApiPaginatedResponse(DictionaryDetailDto)
  list(@CurrentUser() user: AuthUser, @Query() query: DictionaryQueryDto) {
    return this.dictionaries.list(user, query);
  }

  @Get(':id')
  @RequirePermissions(P.dictionariesRead)
  @ApiOkResponse({ type: DictionaryDetailDto })
  get(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.dictionaries.get(user, id);
  }

  @Post()
  @RequirePermissions(P.dictionariesCreate)
  @ApiCreatedResponse({ type: DictionaryDetailDto })
  create(@Body() dto: CreateDictionaryDto) {
    return this.dictionaries.create(dto);
  }

  @Patch(':id')
  @RequirePermissions(P.dictionariesUpdate)
  @ApiOkResponse({ type: DictionaryDetailDto })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDictionaryDto) {
    return this.dictionaries.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.dictionariesDelete)
  @ApiNoContentResponse()
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.dictionaries.delete(id);
  }
}
