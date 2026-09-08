import sharp from 'sharp';

// Optimization Phase 2 — task 1's own literal spec: JPEG at 80% quality,
// capped at 800px width. PNG is kept as PNG (reduced to an 8-bit
// palette), not force-converted to JPEG, so a transparent PNG upload
// doesn't silently lose its alpha channel. WebP inputs stay WebP.
// Deliberately doesn't also pre-generate a separate WebP copy at upload
// time — the "convert to WebP if the browser supports it" half of task 1
// is handled at *serve* time instead, by Next's own built-in image
// optimizer (see next.config.ts's `images.formats` and the next/image
// migration across the components this phase touches), which already
// does real per-request Accept-header content negotiation. Storing a
// second WebP file per upload here would just duplicate that.
const MAX_WIDTH_PX = 800;
const JPEG_QUALITY = 80;

// Detects the real format from the file's own bytes (magic numbers via
// sharp's metadata), not the caller-declared `contentType` string — a
// mismatched declaration (rare, but the fetch-a-remote-URL path has no
// reliable declared type at all) should never silently corrupt output.
export async function compressImage(buffer: Buffer): Promise<Buffer> {
  try {
    const image = sharp(buffer, { failOn: 'none' });
    const metadata = await image.metadata();

    // Animated GIFs lose their animation through sharp's default
    // single-frame pipeline — left untouched rather than silently
    // flattening an animated upload into one static frame.
    if (metadata.format === 'gif') return buffer;

    // `.rotate()` with no args applies the EXIF orientation tag then
    // strips it, so a photo taken sideways on a phone doesn't render
    // sideways once EXIF-unaware code (or a browser cache) drops the
    // orientation metadata later. `withoutEnlargement` never upscales a
    // source already smaller than 800px — task 1 says "max 800px width,"
    // not "resize every upload to exactly 800px."
    const pipeline = image.rotate().resize({ width: MAX_WIDTH_PX, withoutEnlargement: true });

    if (metadata.format === 'png') {
      return await pipeline.png({ palette: true, quality: JPEG_QUALITY }).toBuffer();
    }
    if (metadata.format === 'webp') {
      return await pipeline.webp({ quality: JPEG_QUALITY }).toBuffer();
    }
    return await pipeline.jpeg({ quality: JPEG_QUALITY }).toBuffer();
  } catch {
    // Malformed/undecodable bytes, or a format sharp can't parse at all
    // (shouldn't happen — every upload path validates contentType
    // against a fixed jpeg/png/gif/webp enum first) — let the original
    // buffer through rather than hard-failing an upload over a
    // compression nicety.
    return buffer;
  }
}

export function isCompressibleImage(contentType: string): boolean {
  return contentType.startsWith('image/') && contentType !== 'image/svg+xml';
}

// Optimization Phase 2 task 3 — the gallery's masonry layout needs each
// image's real final width/height to render via `next/image` without
// layout shift (see gallery.ts schema comment). `uploadBuffer` only ever
// returns a URL, not the processed bytes, so rather than change that
// shared signature for every caller, this computes what `compressImage`
// above will actually produce — same resize rule (cap at 800px wide,
// never upscale), applied to the *original* buffer's own metadata,
// which is mathematically identical to measuring the compressed output.
export async function getImageDimensions(buffer: Buffer): Promise<{ width: number; height: number } | null> {
  try {
    const metadata = await sharp(buffer, { failOn: 'none' }).metadata();
    if (!metadata.width || !metadata.height) return null;

    // EXIF orientations 5-8 are the 90°/270° rotations, where the
    // visually-correct (post `.rotate()`) width/height are swapped
    // relative to the raw stored values — same auto-orient step
    // `compressImage` applies before resizing.
    const swapped = !!metadata.orientation && metadata.orientation >= 5;
    const width = swapped ? metadata.height : metadata.width;
    const height = swapped ? metadata.width : metadata.height;

    if (width <= MAX_WIDTH_PX) return { width, height };
    return { width: MAX_WIDTH_PX, height: Math.round((height / width) * MAX_WIDTH_PX) };
  } catch {
    return null;
  }
}
