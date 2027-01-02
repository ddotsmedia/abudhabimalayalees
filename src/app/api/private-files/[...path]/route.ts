import { auth } from '@/lib/auth';
import { readPrivateFile, resolvePrivatePath, verifySignature, PRIVATE_PREFIX } from '@/lib/private-storage';

// Authenticated delivery of private documents. Requires a signed-in session AND a valid short-lived
// signature that was minted for that same user after an owner/admin check. Never publicly cacheable.
export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const rel = segments.join('/');
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) return new Response('Sign in required', { status: 401 });

  const url = new URL(request.url);
  const exp = Number(url.searchParams.get('exp'));
  const sig = url.searchParams.get('sig') ?? '';
  if (!resolvePrivatePath(rel) || !verifySignature(rel, session.user.id, exp, sig)) return new Response('Forbidden', { status: 403 });

  const file = await readPrivateFile(PRIVATE_PREFIX + rel);
  if (!file) return new Response('Not found', { status: 404 });

  return new Response(new Uint8Array(file.data), {
    headers: {
      'Content-Type': file.type.mime,
      'Content-Length': String(file.data.length),
      'Content-Disposition': file.type.mime.startsWith('image/') || file.type.mime === 'application/pdf' ? 'inline' : `attachment; filename="document.${file.type.ext}"`,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      'Cache-Control': 'private, no-store',
    },
  });
}
