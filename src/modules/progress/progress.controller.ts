import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserId } from '../../common/decorator/current-user.decorator';
import { AuthGuard } from '../../common/guard/jwt-auth.guard';
import { RolesGuard } from '../../common/guard/roles.guard';
import { QueryProgressDto } from './dto/query-progress.dto';
import { UpdateProgressDto } from './dto/update-progress.dto';
import { ProgressService } from './progress.service';

@ApiTags('Progress')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller('progress')
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Get()
  findAll(@UserId() userId: number, @Query() query: QueryProgressDto) {
    return this.progressService.findAll(userId, query);
  }

  @Get(':wordId')
  findOne(@UserId() userId: number, @Param('wordId', ParseIntPipe) wordId: number) {
    return this.progressService.findOne(userId, wordId);
  }

  @Put(':wordId')
  update(
    @UserId() userId: number,
    @Param('wordId', ParseIntPipe) wordId: number,
    @Body() dto: UpdateProgressDto,
  ) {
    return this.progressService.update(userId, wordId, dto);
  }

  @Delete(':wordId')
  remove(@UserId() userId: number, @Param('wordId', ParseIntPipe) wordId: number) {
    return this.progressService.remove(userId, wordId);
  }
}
