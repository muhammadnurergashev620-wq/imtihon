import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiStandardErrors } from '../../common/decorators/api-errors.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { AuthUser } from '../../common/types/auth-user';
import { P } from '../access-control/permission-catalog';
import { SearchQueryDto, SearchResultDto } from './dto/search.dto';
import { SearchService } from './search.service';

@ApiTags('Search')
@ApiStandardErrors()
@Controller('search')
export class SearchController {
  constructor(private readonly search: SearchService) {}

  @Get()
  @RequirePermissions(P.wordsRead)
  @ApiOperation({
    summary: 'Search words and translations: exact, then prefix, then trigram similarity',
  })
  @ApiOkResponse({ type: SearchResultDto })
  find(@CurrentUser() user: AuthUser, @Query() query: SearchQueryDto) {
    return this.search.search(user, query);
  }
}
