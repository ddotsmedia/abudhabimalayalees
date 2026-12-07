import type { APIRequestContext, BrowserContext } from '@playwright/test';
import { BASE, fakeIp } from './helpers';

export type TrpcResult = { status: number; ok: boolean; data?: unknown; code?: string; message?: string };

type Caller = APIRequestContext | BrowserContext;
const req = (c: Caller): APIRequestContext => ('request' in c ? (c as BrowserContext).request : (c as APIRequestContext));

/** Calls a tRPC procedure over plain HTTP (superjson envelope), as the real client does. */
export async function trpc(c: Caller, proc: string, input: unknown, opts: { query?: boolean; ip?: string } = {}): Promise<TrpcResult> {
  const headers = { origin: BASE, 'x-real-ip': opts.ip ?? fakeIp(), 'content-type': 'application/json' };
  const res = opts.query
    ? await req(c).get(`${BASE}/api/trpc/${proc}?input=${encodeURIComponent(JSON.stringify({ json: input }))}`, { headers })
    : await req(c).post(`${BASE}/api/trpc/${proc}`, { headers, data: { json: input } });
  let body: { result?: { data?: { json?: unknown } }; error?: { json?: { message?: string; data?: { code?: string } } } } = {};
  try { body = await res.json(); } catch { /* non-JSON error page */ }
  const err = body.error?.json;
  return { status: res.status(), ok: res.ok() && !err, data: body.result?.data?.json, code: err?.data?.code, message: err?.message };
}
