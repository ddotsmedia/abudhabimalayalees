import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

// Cloudflare R2 is S3-compatible. No bucket/credentials are provisioned yet
// (Phase 6) — every export here is a no-op unless all five env vars below
// are set, so callers must check isR2Configured() first rather than assume
// uploads succeed. See BLOCKERS.md Phase 6.
const {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET_NAME,
  R2_PUBLIC_URL,
} = process.env;

export function isR2Configured(): boolean {
  return !!(R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET_NAME && R2_PUBLIC_URL);
}

let client: S3Client | null = null;
function getClient(): S3Client {
  if (!client) {
    client = new S3Client({
      region: 'auto',
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: R2_ACCESS_KEY_ID!,
        secretAccessKey: R2_SECRET_ACCESS_KEY!,
      },
    });
  }
  return client;
}

// Downloads a remote image (e.g. a legacy hotlink) and re-uploads it to R2
// under `key`. Throws if R2 isn't configured — check isR2Configured() first.
export async function uploadRemoteImageToR2(sourceUrl: string, key: string): Promise<string> {
  if (!isR2Configured()) {
    throw new Error('uploadRemoteImageToR2 called without R2 credentials configured');
  }
  const res = await fetch(sourceUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${sourceUrl}: ${res.status} ${res.statusText}`);
  }
  const body = new Uint8Array(await res.arrayBuffer());
  const contentType = res.headers.get('content-type') ?? 'application/octet-stream';

  await getClient().send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );

  return `${R2_PUBLIC_URL!.replace(/\/$/, '')}/${key}`;
}

// Uploads raw bytes (e.g. an admin's browser upload) directly to R2 under
// `key`. Mirrors uploadBufferToLocal's signature (see @/lib/local-storage)
// so @/lib/storage can dispatch to either without callers caring. Added in
// Phase 7 alongside the local-disk buffer path — untouched otherwise since
// the Phase 6 storage-driver quick fix, still dormant until STORAGE_DRIVER=r2
// and real credentials are set.
export async function uploadBufferToR2(
  buffer: Buffer,
  key: string,
  contentType: string
): Promise<string> {
  if (!isR2Configured()) {
    throw new Error('uploadBufferToR2 called without R2 credentials configured');
  }

  await getClient().send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      Body: new Uint8Array(buffer),
      ContentType: contentType,
    })
  );

  return `${R2_PUBLIC_URL!.replace(/\/$/, '')}/${key}`;
}
