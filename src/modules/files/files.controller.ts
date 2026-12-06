import { Controller, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiPayloadTooLargeResponse,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { ApiStandardErrors } from '../../common/decorators/api-errors.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { ErrorResponseDto } from '../../common/dto/error-response.dto';
import { P } from '../access-control/permission-catalog';
import { FilesService } from './files.service';

/** Hard cap enforced while streaming; the per-type limits from env are checked afterwards. */
const HARD_LIMIT_BYTES = 50 * 1024 * 1024;
const upload = FileInterceptor('file', {
  storage: memoryStorage(),
  limits: { fileSize: HARD_LIMIT_BYTES, files: 1 },
});

class StoredFileDto {
  @ApiProperty({ example: '/uploads/audio/2b0c6a8e-0c1f-4c39-9a52-1d2b3f2e8c4a.mp3' })
  path!: string;
  @ApiProperty() size!: number;
  @ApiProperty({ example: 'audio/mpeg' }) mimeType!: string;
}

const fileBody = {
  schema: {
    type: 'object',
    required: ['file'],
    properties: { file: { type: 'string', format: 'binary' } },
  },
};

@ApiTags('Files')
@ApiStandardErrors()
@ApiPayloadTooLargeResponse({ type: ErrorResponseDto })
@Controller('files')
export class FilesController {
  constructor(private readonly files: FilesService) {}

  @Post('images')
  @RequirePermissions(P.filesUploadImage)
  @UseInterceptors(upload)
  @ApiConsumes('multipart/form-data')
  @ApiBody(fileBody)
  @ApiCreatedResponse({ type: StoredFileDto, description: 'Use `path` as users.profileImage' })
  image(@UploadedFile() file?: Express.Multer.File) {
    return this.files.uploadImage(file);
  }

  @Post('audio')
  @RequirePermissions(P.filesUploadAudio)
  @UseInterceptors(upload)
  @ApiConsumes('multipart/form-data')
  @ApiBody(fileBody)
  @ApiCreatedResponse({ type: StoredFileDto, description: 'Use `path` as pronunciations.audio' })
  audio(@UploadedFile() file?: Express.Multer.File) {
    return this.files.uploadAudio(file);
  }
}
