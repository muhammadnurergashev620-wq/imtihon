import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from '../../config/env.validation';

export interface StoredFile {
  /** Public path, e.g. `/uploads/audio/<uuid>.mp3`; store this in the database. */
  path: string;
  size: number;
  mimeType: string;
}

/** Storage abstraction; swap the provider (e.g. S3) without touching callers. */
export abstract class StorageService {
  abstract save(
    folder: string,
    extension: string,
    data: Buffer,
    mimeType: string,
  ): Promise<StoredFile>;
  abstract remove(path: string): Promise<void>;
}

/** Stores files on local disk under UPLOAD_DIR, served at `/uploads`. */
@Injectable()
export class LocalStorageService extends StorageService {
  private readonly root: string;

  constructor(config: ConfigService<AppConfig, true>) {
    super();
    this.root = resolve(config.get('UPLOAD_DIR', { infer: true }));
  }

  async save(
    folder: string,
    extension: string,
    data: Buffer,
    mimeType: string,
  ): Promise<StoredFile> {
    const directory = join(this.root, folder);
    await mkdir(directory, { recursive: true });
    // Generated name: client file names never reach the file system.
    const name = `${randomUUID()}.${extension}`;
    await writeFile(join(directory, name), data, { flag: 'wx' });
    return { path: `/uploads/${folder}/${name}`, size: data.length, mimeType };
  }

  async remove(path: string): Promise<void> {
    const relative = path.replace(/^\/uploads\//, '');
    const target = resolve(this.root, relative);
    if (!target.startsWith(this.root + '/')) return;
    await unlink(target).catch(() => undefined);
  }
}
