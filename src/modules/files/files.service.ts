import { BadRequestException, Injectable, PayloadTooLargeException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from '../../config/env.validation';
import { detectAudio, detectImage, FileKind } from './file-signature';
import { StorageService, StoredFile } from './storage.service';

const MB = 1024 * 1024;

@Injectable()
export class FilesService {
  constructor(
    private readonly storage: StorageService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  uploadImage(file: Express.Multer.File | undefined): Promise<StoredFile> {
    return this.store(
      file,
      'images',
      detectImage,
      this.config.get('MAX_IMAGE_SIZE_MB', { infer: true }),
      'JPEG, PNG or WebP image',
    );
  }

  uploadAudio(file: Express.Multer.File | undefined): Promise<StoredFile> {
    return this.store(
      file,
      'audio',
      detectAudio,
      this.config.get('MAX_AUDIO_SIZE_MB', { infer: true }),
      'MP3, OGG, WAV, M4A or WebM audio',
    );
  }

  private async store(
    file: Express.Multer.File | undefined,
    folder: string,
    detect: (buffer: Buffer) => FileKind | null,
    maxMb: number,
    expected: string,
  ): Promise<StoredFile> {
    if (!file) throw new BadRequestException('Field "file" is required (multipart/form-data)');
    if (file.size > maxMb * MB) throw new PayloadTooLargeException(`File exceeds ${maxMb} MB`);
    const kind = detect(file.buffer);
    if (!kind) throw new BadRequestException(`Unsupported file type; expected ${expected}`);
    return this.storage.save(folder, kind.extension, file.buffer, kind.mimeType);
  }
}
