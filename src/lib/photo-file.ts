import { shrinkImage } from '@/lib/shrink-image';

/** A chosen picture, shrunk if needed, in the shape the upload calls take. */
export async function photoFile(file: File) {
  const small = await shrinkImage(file);
  const contentType = small.type as 'image/jpeg' | 'image/png';
  if (contentType !== 'image/jpeg' && contentType !== 'image/png') throw new Error('Please choose a JPG or PNG picture.');
  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('Could not read this picture.'));
    reader.readAsDataURL(small);
  });
  return { filename: small.name.slice(-120) || 'photo.jpg', contentType, dataBase64 };
}

export const MAX_GALLERY_PHOTOS = 8;
