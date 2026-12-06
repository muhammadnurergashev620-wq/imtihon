import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Put,
  Query,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiStandardErrors } from '../../common/decorators/api-errors.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { ApiPaginatedResponse } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { P } from '../access-control/permission-catalog';
import {
  ProgressDto,
  ProgressQueryDto,
  ProgressSummaryDto,
  SetProgressDto,
} from './dto/progress.dto';
import { ProgressService } from './progress.service';

@ApiTags('Progress')
@ApiStandardErrors()
@RequirePermissions(P.progressManage)
@Controller('progress')
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Get()
  @ApiOperation({ summary: 'Own learning progress' })
  @ApiPaginatedResponse(ProgressDto)
  list(@CurrentUser() user: AuthUser, @Query() query: ProgressQueryDto) {
    return this.progress.list(user, user.id, query);
  }

  @Get('summary')
  @ApiOkResponse({ type: ProgressSummaryDto })
  summary(@CurrentUser() user: AuthUser) {
    return this.progress.summary(user, user.id);
  }

  @Put(':wordId')
  @ApiOkResponse({ type: ProgressDto })
  set(
    @CurrentUser() user: AuthUser,
    @Param('wordId', ParseIntPipe) wordId: number,
    @Body() dto: SetProgressDto,
  ) {
    return this.progress.set(user, user.id, wordId, dto);
  }

  @Delete(':wordId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(@CurrentUser() user: AuthUser, @Param('wordId', ParseIntPipe) wordId: number) {
    return this.progress.remove(user, user.id, wordId);
  }
}

@ApiTags('Progress')
@ApiStandardErrors()
@RequirePermissions(P.progressManageAny)
@Controller('users/:userId/progress')
export class UserProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Get()
  @ApiOperation({ summary: "Another user's progress (progress:manage-any)" })
  @ApiPaginatedResponse(ProgressDto)
  list(
    @CurrentUser() user: AuthUser,
    @Param('userId', ParseIntPipe) userId: number,
    @Query() query: ProgressQueryDto,
  ) {
    return this.progress.list(user, userId, query);
  }

  @Put(':wordId')
  @ApiOkResponse({ type: ProgressDto })
  set(
    @CurrentUser() user: AuthUser,
    @Param('userId', ParseIntPipe) userId: number,
    @Param('wordId', ParseIntPipe) wordId: number,
    @Body() dto: SetProgressDto,
  ) {
    return this.progress.set(user, userId, wordId, dto);
  }

  @Delete(':wordId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @CurrentUser() user: AuthUser,
    @Param('userId', ParseIntPipe) userId: number,
    @Param('wordId', ParseIntPipe) wordId: number,
  ) {
    return this.progress.remove(user, userId, wordId);
  }
}
