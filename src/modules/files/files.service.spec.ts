import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { detectAudio, detectImage } from './file-signature';
import { FilesService } from './files.service';

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const file = (buffer: Buffer) => ({ buffer, size: buffer.length }) as Express.Multer.File;

describe('file signatures', () => {
  it('detects images and audio by magic bytes', () => {
    expect(detectImage(png)?.extension).toBe('png');
    expect(detectImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))?.extension).toBe('jpg');
    expect(detectAudio(Buffer.from('ID3\x04\x00'))?.extension).toBe('mp3');
    expect(detectAudio(Buffer.from('OggS\x00'))?.extension).toBe('ogg');
    expect(detectImage(Buffer.from('<?php echo 1;'))).toBeNull();
  });
});

describe('FilesService', () => {
  const storage = {
    save: jest.fn().mockResolvedValue({ path: '/uploads/images/x.png' }),
    remove: jest.fn(),
  };
  const config = { get: () => 1 } as unknown as ConfigService;
  const service = new FilesService(storage, config as never);

  it('stores a valid image under a generated name', async () => {
    await expect(service.uploadImage(file(png))).resolves.toEqual({
      path: '/uploads/images/x.png',
    });
    expect(storage.save).toHaveBeenCalledWith('images', 'png', png, 'image/png');
  });

  it('rejects a file whose content is not an image', async () => {
    await expect(service.uploadImage(file(Buffer.from('GIF89a')))).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects files over the size limit', async () => {
    await expect(
      service.uploadAudio({ buffer: png, size: 5 * 1024 * 1024 } as Express.Multer.File),
    ).rejects.toThrow(PayloadTooLargeException);
  });

  it('requires a file', async () => {
    await expect(service.uploadImage(undefined)).rejects.toThrow(BadRequestException);
  });
});
