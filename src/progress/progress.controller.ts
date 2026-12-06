import { Body, Controller, Delete, Get, Param, ParseIntPipe, Put, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UpdateProgressDto } from './dto/update-progress.dto';
import { ProgressService } from './progress.service';

@ApiTags('Progress')
@ApiBearerAuth()
@Controller('progress')
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Get()
  findAll(@Req() req: { user: { sub: number } }) {
    return this.progressService.findAll(req.user.sub);
  }

  @Put(':wordId')
  update(
    @Req() req: { user: { sub: number } },
    @Param('wordId', ParseIntPipe) wordId: number,
    @Body() dto: UpdateProgressDto,
  ) {
    return this.progressService.update(req.user.sub, wordId, dto.status);
  }

  @Delete(':wordId')
  remove(@Req() req: { user: { sub: number } }, @Param('wordId', ParseIntPipe) wordId: number) {
    return this.progressService.remove(req.user.sub, wordId);
  }
}
