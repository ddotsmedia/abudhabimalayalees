import { headers } from 'next/headers';
import { createCaller } from '@/server/trpc/root';
import { createTRPCContext } from '@/server/trpc/trpc';

export async function getServerCaller() {
  const ctx = await createTRPCContext({ headers: await headers() });
  return createCaller(ctx);
}
