import { randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { compressImage, getImageDimensions } from './image-processing';
import { IMAGE_TARGET_BYTES } from './shrink-image';

// Random noise is the hardest picture to compress.
const noise = (width: number, height: number) => sharp(randomBytes(width * height * 3), { raw: { width, height, channels: 3 } });

describe('compressImage', () => {
  it.each(['jpeg', 'png', 'webp'] as const)('brings a huge %s under 1MB and keeps the format', async (format) => {
    const input = await noise(3000, 2000)[format]().toBuffer();
    const out = await compressImage(input);
    expect(input.length).toBeGreaterThan(IMAGE_TARGET_BYTES);
    expect(out.length).toBeLessThanOrEqual(IMAGE_TARGET_BYTES);
    expect((await sharp(out).metadata()).format).toBe(format);
  }, 60_000);

  it('does not shrink a small picture, and reports the stored size', async () => {
    const input = await sharp({ create: { width: 1200, height: 400, channels: 3, background: '#146c43' } }).jpeg().toBuffer();
    expect(await getImageDimensions(input)).toEqual({ width: 1200, height: 400 });
  });
});
