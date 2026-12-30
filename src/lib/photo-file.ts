/** Shrinks a picture in the browser (phone photos are often too big to send) and returns it as a JPEG. */
export async function photoFile(file: File, maxSide = 1600) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Could not read this picture.');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { filename: `${file.name.replace(/\.\w+$/, '').slice(-100) || 'photo'}.jpg`, contentType: 'image/jpeg' as const, dataBase64: canvas.toDataURL('image/jpeg', 0.85).split(',')[1] };
}

export const MAX_GALLERY_PHOTOS = 8;
