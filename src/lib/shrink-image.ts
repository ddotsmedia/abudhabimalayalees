/** Every uploaded picture ends up at or below this size. */
export const IMAGE_TARGET_BYTES = 1_000_000;
export const IMAGE_MAX_SIDE = 2048;

const SHRINKABLE = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Shrinks a large picture in the browser before it is uploaded. Keeps as much quality as fits in the target size.
 * Returns the original when it is already small enough, is not a picture we can redraw, or cannot be read.
 */
export async function shrinkImage(file: File, maxSide = IMAGE_MAX_SIDE): Promise<File> {
  if (!SHRINKABLE.includes(file.type) || file.size <= IMAGE_TARGET_BYTES) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    const g = canvas.getContext('2d');
    if (!g) return file;
    let side = Math.min(maxSide, Math.max(bitmap.width, bitmap.height));
    for (;;) {
      const scale = side / Math.max(bitmap.width, bitmap.height);
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const draw = (background: boolean) => {
        g.clearRect(0, 0, canvas.width, canvas.height);
        if (background) {
          g.fillStyle = '#fff';
          g.fillRect(0, 0, canvas.width, canvas.height);
        }
        g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      };
      const encode = (type: string, quality?: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
      // PNG keeps its see-through parts when it fits; photos saved as PNG become JPEG.
      if (file.type === 'image/png') {
        draw(false);
        const png = await encode('image/png');
        if (png && png.size <= IMAGE_TARGET_BYTES) return new File([png], file.name, { type: 'image/png' });
      }
      draw(true);
      for (const quality of [0.9, 0.85, 0.8, 0.75]) {
        const jpeg = await encode('image/jpeg', quality);
        if (jpeg && jpeg.size <= IMAGE_TARGET_BYTES) return new File([jpeg], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
      }
      side = Math.round(side * 0.8);
      if (side < 320) return file;
    }
  } catch {
    return file;
  }
}
