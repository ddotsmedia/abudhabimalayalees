import { db } from '@/server/db';
import { adminAuditLogs } from '@/server/db/schema';

// Admin Panel Upgrade — called from adminProcedure's own middleware
// (src/server/trpc/trpc.ts) after every successful admin *mutation*, so
// coverage is automatic and total rather than hand-instrumented per
// procedure. `path` is the tRPC path, e.g. "businesses.adminVerifyLicense" —
// `entityType` is just its router segment (the part before the first
// dot); good enough to filter/group by in the audit log UI without a
// per-procedure label table.
function entityTypeFromPath(path: string): string {
  return path.split('.')[0] ?? path;
}

// Best-effort entity id: the first common id-shaped key found in the raw
// input. Not exhaustive — some mutations take a bare id-shaped scalar
// input (or none at all), which this returns null for rather than
// guessing wrong.
const ID_KEYS = ['id', 'businessId', 'memberId', 'userId', 'listingId', 'reviewId', 'campaignId', 'subscriberId', 'jobId', 'licenseId', 'badgeId'];

function entityIdFromInput(input: unknown): string | null {
  if (!input || typeof input !== 'object') return null;
  for (const key of ID_KEYS) {
    const value = (input as Record<string, unknown>)[key];
    if (typeof value === 'string') return value;
  }
  return null;
}

// Redacts anything that looks like an inline file payload (base64
// blobs from photo/license/video/resume uploads routed through a
// mutation input) and caps total size, so a single audit row can never
// balloon to megabytes. This is a snapshot of the *request*, not a
// real before/after diff — this app has no generic row-versioning to
// diff against.
const REDACT_KEY_PATTERN = /photo|image|video|license|document|resume|file|base64|avatar|cover/i;
const MAX_STRING_LENGTH = 500;
const MAX_JSON_LENGTH = 4000;

function sanitize(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[truncated: too deep]';
  if (typeof value === 'string') {
    return value.length > MAX_STRING_LENGTH ? `${value.slice(0, MAX_STRING_LENGTH)}…[truncated]` : value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitize(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      out[key] = REDACT_KEY_PATTERN.test(key) ? '[redacted]' : sanitize(val, depth + 1);
    }
    return out;
  }
  return value;
}

export async function logAdminAction(params: { adminId: string; path: string; input: unknown; ipAddress: string | null }): Promise<void> {
  try {
    const sanitized = sanitize(params.input);
    const json = JSON.stringify(sanitized);
    const changes = json.length > MAX_JSON_LENGTH ? { note: 'input too large to store in full', preview: json.slice(0, MAX_JSON_LENGTH) } : sanitized;

    await db.insert(adminAuditLogs).values({
      adminId: params.adminId,
      action: params.path,
      entityType: entityTypeFromPath(params.path),
      entityId: entityIdFromInput(params.input),
      changes: changes as object,
      ipAddress: params.ipAddress,
    });
  } catch (err) {
    // Never let audit logging break the admin action it's logging.
    console.error('[admin-audit] failed to write audit log row', err);
  }
}
