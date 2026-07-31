import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/server/db';
import { businesses, businessDocuments } from '@/server/db/schema';
import { BUSINESS_DOCUMENT_TYPE_VALUES } from '@/server/db/schema/enums';
import { uploadBuffer } from '@/lib/storage';
import { runLicenseOcr, type LicenseFileContentType } from '@/lib/ocr';
import { extractDocumentDataWithVision } from '@/lib/ai/document-vision-extractor';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';

// Business Registration Steps 3-4 — Step 4's unified multi-type document
// manager. Generalizes `/api/businesses/upload-license` (kept untouched
// and still used by the pre-existing `LicenseUploadSection`) to any of
// the 7 `BUSINESS_DOCUMENT_TYPE_VALUES`, adding: a lightweight file-
// signature check ("Document Security... Scan passed"), AI Vision
// extraction layered on top of the existing Tesseract OCR path, and a
// per-document `verificationId` receipt. Raw multipart route (not tRPC)
// for the same real-upload-progress-bar reason as upload-license/
// upload-video's own comments.
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'application/pdf': 'pdf',
};

// "Document Security... Virus scan status." No ClamAV/VirusTotal or any
// other real antivirus engine exists on this VPS (checked before writing
// this) — rather than fabricate a "Scan passed" result that does nothing,
// this is a real, if minimal, integrity check: the file's own magic
// bytes must match its declared MIME type, which catches a mismatched/
// disguised file (e.g. an executable renamed to .jpg) even though it's
// not a substitute for real malware signature scanning. Disclosed
// plainly in the UI copy, not presented as a full AV engine.
const MAGIC_BYTES: Record<string, number[]> = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
  'application/pdf': [0x25, 0x50, 0x44, 0x46],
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

  const rateLimit = await checkRateLimit(`businesses:document-upload:user:${session.user.id}`, UPLOAD_LIMIT, UPLOAD_WINDOW_SECONDS);
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: `Too many document uploads for now. Try again in about ${formatRetryAfter(rateLimit.retryAfterSeconds)}.` }, { status: 429 });
  }

  const form = await request.formData();
  const file = form.get('document');
  const businessId = form.get('businessId');
  const documentTypeRaw = form.get('documentType');
  if (!(file instanceof File) || typeof businessId !== 'string' || typeof documentTypeRaw !== 'string') {
    return NextResponse.json({ error: 'No file, business, or document type provided.' }, { status: 400 });
  }
  if (!(BUSINESS_DOCUMENT_TYPE_VALUES as readonly string[]).includes(documentTypeRaw)) {
    return NextResponse.json({ error: 'Unrecognized document type.' }, { status: 400 });
  }
  const documentType = documentTypeRaw as (typeof BUSINESS_DOCUMENT_TYPE_VALUES)[number];

  const [business] = await db.select({ ownerId: businesses.ownerId, name: businesses.name, emirate: businesses.emirate }).from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (!business) return NextResponse.json({ error: 'Business not found.' }, { status: 404 });
  if (business.ownerId !== session.user.id) return NextResponse.json({ error: 'Not your business.' }, { status: 403 });

  const ext = MIME_TO_EXT[file.type];
  if (!ext) {
    return NextResponse.json({ error: 'Only JPEG, PNG, or PDF files are supported.' }, { status: 400 });
  }
  if (file.size === 0) return NextResponse.json({ error: 'The file is empty.' }, { status: 400 });
  if (file.size > MAX_DOCUMENT_BYTES) {
    return NextResponse.json({ error: 'File must be 10MB or smaller.' }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!matchesMagicBytes(buffer, file.type)) {
    return NextResponse.json({ error: 'File content does not match its declared type.' }, { status: 400 });
  }

  const key = `business-documents/${randomUUID()}.${ext}`;
  const fileUrl = await uploadBuffer(buffer, key, file.type);

  // Tesseract/pdf-parse first (works for every content type this route
  // accepts) — the baseline result whether or not Claude Vision is
  // configured.
  const { fields: ocrFields } = await runLicenseOcr(buffer, file.type as LicenseFileContentType);

  // Claude Vision layered on top for image uploads only (see that lib's
  // own comment on why PDFs are skipped) — when configured, its richer,
  // document-type-aware reading replaces the plain regex-based OCR
  // fields, and its own `detectedType` guess is stored separately.
  const vision = await extractDocumentDataWithVision(buffer, file.type, documentType, business.name, business.emirate);

  const id = randomUUID();
  const verificationId = `Doc-${new Date().getFullYear()}-${id.replace(/-/g, '').slice(0, 6).toUpperCase()}`;

  const [document] = await db
    .insert(businessDocuments)
    .values({
      id,
      businessId,
      documentType,
      fileUrl,
      ocrExtractedData: vision?.fields ?? ocrFields,
      verificationId,
      aiDetectedType: vision?.detectedType ?? null,
      aiConfidence: vision?.fields.confidence ?? null,
    })
    .returning();

  return NextResponse.json(document);
}
