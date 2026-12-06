export interface FileKind {
  mimeType: string;
  extension: string;
}

const startsWith = (buf: Buffer, bytes: number[], offset = 0): boolean =>
  buf.length >= offset + bytes.length && bytes.every((byte, i) => buf[offset + i] === byte);

const ascii = (buf: Buffer, text: string, offset = 0): boolean =>
  startsWith(buf, [...Buffer.from(text, 'ascii')], offset);

/** Detects the real image type from magic bytes (the client MIME type is not trusted). */
export function detectImage(buf: Buffer): FileKind | null {
  if (startsWith(buf, [0xff, 0xd8, 0xff])) return { mimeType: 'image/jpeg', extension: 'jpg' };
  if (startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return { mimeType: 'image/png', extension: 'png' };
  if (ascii(buf, 'RIFF') && ascii(buf, 'WEBP', 8))
    return { mimeType: 'image/webp', extension: 'webp' };
  return null;
}

/** Detects the real audio type from magic bytes. */
export function detectAudio(buf: Buffer): FileKind | null {
  if (ascii(buf, 'ID3') || (buf.length > 1 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) {
    return { mimeType: 'audio/mpeg', extension: 'mp3' };
  }
  if (ascii(buf, 'OggS')) return { mimeType: 'audio/ogg', extension: 'ogg' };
  if (ascii(buf, 'RIFF') && ascii(buf, 'WAVE', 8))
    return { mimeType: 'audio/wav', extension: 'wav' };
  if (ascii(buf, 'ftyp', 4)) return { mimeType: 'audio/mp4', extension: 'm4a' };
  if (startsWith(buf, [0x1a, 0x45, 0xdf, 0xa3]))
    return { mimeType: 'audio/webm', extension: 'webm' };
  return null;
}
