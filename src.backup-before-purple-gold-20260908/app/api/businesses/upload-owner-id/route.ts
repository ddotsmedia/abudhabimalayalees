import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/server/db';
import { businesses, businessOwners } from '@/server/db/schema';
import { uploadBuffer, deleteStoredFile } from '@/lib/storage';
import { runOwnerIdOcr } from '@/lib/owner-id-ocr';
import { extractOwnerIdDataWithVision } from '@/lib/ai/owner-id-vision-extractor';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';

// Business Registration Steps 5-7 — Step 5's "Drag-drop to upload ID
// copy." A dedicated route (not folded into the existing
// `/api/businesses/upload-document`) since the destination row/shape is
// genuinely different — this writes `business_owners.idDocumentUrl`/
// `idOcrExtractedData` (a personal-ID field set), never a
// `business_documents` row. Same real-upload-progress-bar-via-raw-XHR
// reasoning as that route and `upload-license`/`upload-video`, and the
// same file-signature (magic bytes) integrity check in place of a real
// antivirus engine (see that route's own comment — no ClamAV/VirusTotal
// exists on this VPS).
const MAX_ID_BYTES = 10 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
};
const MAGIC_BYTES: Record<string, number[]> = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
};

function matchesMagicBytes(buffer: Buffer, mimeType: string): boolean {
  const signature = MAGIC_BYTES[mimeType];
  if (!signature) return false;
  return signature.every((byte, i) => buffer[i] === byte);
}

const UPLOAD_LIMIT = 20;
const UPLOAD_WINDOW_SECONDS = 24 * 60 * 60;

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const rateLimit = await checkRateLimit(`businesses:owner-id-upload:user:${session.user.id}`, UPLOAD_LIMIT, UPLOAD_WINDOW_SECONDS);
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: `Too many uploads for now. Try again in about ${formatRetryAfter(rateLimit.retryAfterSeconds)}.` }, { status: 429 });
  }

  const form = await request.formData();
  const file = form.get('idDocument');
  const businessId = form.get('businessId');
  if (!(file instanceof File) || typeof businessId !== 'string') {
    return NextResponse.json({ error: 'No file or business provided.' }, { status: 400 });
  }

  const [business] = await db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (!business) return NextResponse.json({ error: 'Business not found.' }, { status: 404 });
  if (business.ownerId !== session.user.id) return NextResponse.json({ error: 'Not your business.' }, { status: 403 });

  const ext = MIME_TO_EXT[file.type];
  if (!ext) {
    return NextResponse.json({ error: 'Only JPEG or PNG files are supported.' }, { status: 400 });
  }
  if (file.size === 0) return NextResponse.json({ error: 'The file is empty.' }, { status: 400 });
  if (file.size > MAX_ID_BYTES) {
    return NextResponse.json({ error: 'File must be 10MB or smaller.' }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!matchesMagicBytes(buffer, file.type)) {
    return NextResponse.json({ error: 'File content does not match its declared type.' }, { status: 400 });
  }

  const key = `owner-id-documents/${randomUUID()}.${ext}`;
  const idDocumentUrl = await uploadBuffer(buffer, key, file.type);

  const { fields: ocrFields } = await runOwnerIdOcr(buffer);
  const vision = await extractOwnerIdDataWithVision(buffer, file.type);

  const [existing] = await db.select({ id: businessOwners.id, idDocumentUrl: businessOwners.idDocumentUrl }).from(businessOwners).where(eq(businessOwners.businessId, businessId)).limit(1);

  const idOcrExtractedData = vision?.fields ?? ocrFields;

  const [row] = existing
    ? await db
        .update(businessOwners)
        .set({ idDocumentUrl, idOcrExtractedData, idOwnerConfirmed: false, updatedAt: new Date() })
        .where(eq(businessOwners.id, existing.id))
        .returning()
    : await db
        .insert(businessOwners)
        .values({ businessId, idDocumentUrl, idOcrExtractedData })
        .returning();

  if (existing?.idDocumentUrl && existing.idDocumentUrl !== idDocumentUrl) await deleteStoredFile(existing.idDocumentUrl);

  return NextResponse.json(row);
}
