import { IMAGE_MAX_SIDE, IMAGE_TARGET_BYTES } from '@/lib/shrink-image';

// Every stored picture: at most IMAGE_TARGET_BYTES, keeping as much quality as fits. The browser already
// shrinks large uploads (see AutoShrinkUploads); this is the guarantee for anything that arrives anyway.
// The format is never changed, so the file name keeps matching its content. The type is read from the
// file's own bytes, not from what the sender declared. Animated GIFs are left alone.
export async function compressImage(buffer: Buffer, maxSide = IMAGE_MAX_SIDE): Promise<Buffer> {
  try {
    // Loaded here so that scripts bundled without the image library (see Dockerfile) still start.
    const { default: sharp } = await import('sharp');
    const { format, width = 0, height = 0 } = await sharp(buffer, { failOn: 'none' }).metadata();
    if (format !== 'jpeg' && format !== 'png' && format !== 'webp') return buffer;

    let side = Math.min(maxSide, Math.max(width, height));
    let quality = 85;
    for (;;) {
      // `.rotate()` applies the phone's orientation tag, then drops it with the rest of the metadata.
      const pipeline = sharp(buffer, { failOn: 'none' }).rotate().resize({ width: side, height: side, fit: 'inside', withoutEnlargement: true });
      const out =
        format === 'png'
          ? await pipeline.png(quality < 85 ? { palette: true, quality } : { compressionLevel: 9 }).toBuffer()
          : await pipeline[format]({ quality }).toBuffer();
      if (out.length <= IMAGE_TARGET_BYTES || side < 320) return out;
      if (quality > 75) quality -= 5;
      else side = Math.round(side * 0.8);
    }
  } catch {
    // Unreadable bytes: keep the upload rather than fail it over compression.
    return buffer;
  }
}

export function isCompressibleImage(contentType: string): boolean {
  return contentType.startsWith('image/') && contentType !== 'image/svg+xml';
}

// The gallery layout needs the stored picture's real width and height, so measure what will be stored.
export async function getImageDimensions(buffer: Buffer): Promise<{ width: number; height: number } | null> {
  try {
    const { default: sharp } = await import('sharp');
    const { width, height } = await sharp(await compressImage(buffer), { failOn: 'none' }).metadata();
    return width && height ? { width, height } : null;
  } catch {
    return null;
  }
}
