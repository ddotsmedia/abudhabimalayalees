import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/server/db';
import { businesses, businessDocuments } from '@/server/db/schema';
import { uploadBuffer } from '@/lib/storage';
import { runLicenseOcr, type LicenseFileContentType } from '@/lib/ocr';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';

// Advanced Business Registration Form — same "raw multipart route for a
// real upload-progress bar" reasoning as `/api/businesses/upload-video`
// (see that route's own comment): `fetch`/tRPC give no byte-level
// progress events, only XHR against a raw route does (see
// `business-register-form.tsx`'s own `uploadLicenseWithProgress`).
// Supersedes the old `businesses.uploadLicense` tRPC mutation — same
// ownership check, OCR call, and `businessDocuments` insert, just with
// multipart transport and (new) PDF support.
const MAX_LICENSE_BYTES = 10 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'application/pdf': 'pdf',
};

const UPLOAD_LIMIT = 10;
const UPLOAD_WINDOW_SECONDS = 24 * 60 * 60;

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const rateLimit = await checkRateLimit(`businesses:license-upload:user:${session.user.id}`, UPLOAD_LIMIT, UPLOAD_WINDOW_SECONDS);
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: `Too many license uploads for now. Try again in about ${formatRetryAfter(rateLimit.retryAfterSeconds)}.` }, { status: 429 });
  }

  const form = await request.formData();
  const file = form.get('license');
  const businessId = form.get('businessId');
  if (!(file instanceof File) || typeof businessId !== 'string') {
    return NextResponse.json({ error: 'No file or business provided.' }, { status: 400 });
  }

  const [business] = await db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (!business) return NextResponse.json({ error: 'Business not found.' }, { status: 404 });
  if (business.ownerId !== session.user.id) return NextResponse.json({ error: 'Not your business.' }, { status: 403 });

  const ext = MIME_TO_EXT[file.type];
  if (!ext) {
    return NextResponse.json({ error: 'Only JPEG, PNG, or PDF files are supported.' }, { status: 400 });
  }
  if (file.size === 0) return NextResponse.json({ error: 'The file is empty.' }, { status: 400 });
  if (file.size > MAX_LICENSE_BYTES) {
    return NextResponse.json({ error: 'File must be 10MB or smaller.' }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const key = `business-documents/${randomUUID()}.${ext}`;
  const fileUrl = await uploadBuffer(buffer, key, file.type);

  const { fields } = await runLicenseOcr(buffer, file.type as LicenseFileContentType);

  const [document] = await db
    .insert(businessDocuments)
    .values({ businessId, documentType: 'license', fileUrl, ocrExtractedData: fields })
    .returning();

  return NextResponse.json(document);
}
