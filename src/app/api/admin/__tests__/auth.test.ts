import { describe, it, expect, vi } from 'vitest';

// Unauthenticated / non-admin callers must be rejected before any DB access or body parsing.
let session: { user: { role: string } } | null = null;
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('@/lib/auth', () => ({ auth: { api: { getSession: async () => session } } }));
vi.mock('@/server/db', () => ({ db: new Proxy({}, { get() { throw new Error('DB touched before auth'); } }) }));
vi.mock('@/services/email-service', () => ({ sendApprovalNotification: vi.fn(), sendRejectionNotification: vi.fn() }));

const get = async (p: string) => (await import(p)).GET(new Request('http://x/') as never);
const post = async (p: string) => (await import(p)).POST(new Request('http://x/', { method: 'POST', body: '{}' }) as never);

describe.each([
  ['community/registrations', get],
  ['business/registrations', get],
  ['community/approve', post],
  ['business/approve', post],
] as const)('/api/admin/%s', (name, call) => {
  const path = `../${name}/route`;
  it('401 without session', async () => {
    session = null;
    expect((await call(path)).status).toBe(401);
  });
  it('403 for non-admin', async () => {
    session = { user: { role: 'user' } };
    expect((await call(path)).status).toBe(403);
  });
});
