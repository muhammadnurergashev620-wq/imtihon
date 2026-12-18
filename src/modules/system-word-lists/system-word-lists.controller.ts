import { Controller, Get, Param, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserId } from '../../common/decorator/current-user.decorator';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { QuerySystemWordListDto } from './dto/query-system-word-list.dto';
import { SystemWordListsService } from './system-word-lists.service';

/** Ready-made lists for signed-in users (any role). Managed through /word-list-categories and /word-lists. */
@ApiTags('Ready-made word lists')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('system-word-lists')
export class SystemWordListsController {
  constructor(private readonly systemWordListsService: SystemWordListsService) {}

  @Get()
  findAll(@Query() query: QuerySystemWordListDto) {
    return this.systemWordListsService.findAll(query);
  }

  @Get(':listId')
  findOne(@UserId() userId: number, @Param('listId', ParseIntPipe) listId: number) {
    return this.systemWordListsService.findOne(userId, listId);
  }
}
