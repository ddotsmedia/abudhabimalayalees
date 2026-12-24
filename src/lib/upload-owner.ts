import { TRPCError } from '@trpc/server';
import { redis } from '@/lib/redis';

// A video is uploaded first and its address sent back with the form. This remembers who uploaded it, so nobody can
// attach (and later delete) someone else's file.
const KEEP_SECONDS = 24 * 60 * 60;

export async function rememberUpload(userId: string, ...urls: (string | null)[]): Promise<void> {
  for (const url of urls) if (url) await redis.set(`upload-owner:${url}`, userId, 'EX', KEEP_SECONDS);
}

/** `current` is what is already saved on the person's own record; sending it again is fine. */
export async function assertMyUpload(userId: string, url: string | null | undefined, current?: string | null): Promise<void> {
  if (!url || url === current) return;
  if ((await redis.get(`upload-owner:${url}`)) !== userId) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Please upload the file again.' });
}
