import { readFile } from 'node:fs/promises';
import { eq } from 'drizzle-orm';
import QRCode from 'qrcode';
import { renderToBuffer } from '@react-pdf/renderer';
import type { db as Db } from '@/server/db';
import { members, memberSkills, skills, socialLinks } from '@/server/db/schema';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';
import { isTrustedPhotoUrl, uploadDiskPath } from '@/lib/upload-url';
import { buildVCard } from '@/lib/vcard';
import { buildPersonSchema } from '@/lib/schema';
import { buildLinkedInText } from '@/lib/linkedin-export';
import { ResumeDocument, type ResumeData } from '@/lib/pdf/resume-document';

// Profile Enhancement Phase 2.3 task 1 — 4-value spec (Phase 2.2 shipped
// the first 3; 'linkedin' is new this phase).
export const EXPORT_FORMAT_VALUES = ['pdf', 'json', 'vcard', 'linkedin'] as const;
export type ExportFormat = (typeof EXPORT_FORMAT_VALUES)[number];

export type ExportedFile = {
  filename: string;
  mimeType: string;
  content: string;
  encoding: 'utf8' | 'base64';
};

// Local-storage photos live under public/uploads/ (see src/lib/
// local-storage.ts) — read directly off disk rather than looping the
// export request back through this app's own HTTP server. R2-stored
// photos (STORAGE_DRIVER=r2, not provisioned anywhere in this project —
// see BLOCKERS.md) are a real absolute URL instead; fetched over HTTP
// since there's no local file to read. Either way, a failure here
// degrades to no photo in the export rather than failing the whole
// download — a resume without a photo is still a usable resume.
async function readPhotoAsBase64(photoUrl: string | null): Promise<string | null> {
  if (!photoUrl) return null;
  try {
    // The stored address is not trusted: only files inside public/uploads, or a known photo host.
    const filePath = uploadDiskPath(photoUrl);
    if (filePath) return (await readFile(filePath)).toString('base64');
    if (!isTrustedPhotoUrl(photoUrl)) return null;
    const res = await fetch(photoUrl, { redirect: 'error' });
    if (!res.ok) return null;
    const buffer = Buffer.from(await res.arrayBuffer());
    return buffer.toString('base64');
  } catch {
    return null;
  }
}

async function buildShareUrl(db: typeof Db, memberId: string, host: string): Promise<string> {
  const [row] = await db.select({ profileHandle: members.profileHandle }).from(members).where(eq(members.id, memberId)).limit(1);
  return `https://${host}/${row?.profileHandle ?? `directory/${memberId}`}`;
}

type ExportSourceData = {
  name: string;
  photo: string | null;
  occupation: string | null;
  company: string | null;
  careerLevel: CareerLevel | null;
  email: string | null;
  phone: string | null;
  uaeArea: string | null;
  bio: string | null;
  professionalSummary: string | null;
  education: string | null;
  experience: string | null;
  skillNames: string[];
  socialLinks: { platform: string; profileUrl: string }[];
  profileUrl: string;
};

async function loadExportSourceData(db: typeof Db, memberId: string, host: string): Promise<ExportSourceData | null> {
  const [member] = await db.select().from(members).where(eq(members.id, memberId)).limit(1);
  if (!member) return null;

  const [skillRows, socialRows, profileUrl] = await Promise.all([
    db.select({ name: skills.name }).from(memberSkills).innerJoin(skills, eq(memberSkills.skillId, skills.id)).where(eq(memberSkills.memberId, memberId)),
    db.select({ platform: socialLinks.platform, profileUrl: socialLinks.profileUrl }).from(socialLinks).where(eq(socialLinks.memberId, memberId)),
    buildShareUrl(db, memberId, host),
  ]);

  return {
    name: member.name,
    photo: member.photo,
    occupation: member.occupation,
    company: member.company,
    careerLevel: member.careerLevel,
    email: member.email,
    phone: member.phone,
    uaeArea: member.uaeArea,
    bio: member.bio,
    professionalSummary: member.professionalSummary,
    education: member.education,
    experience: member.experience,
    skillNames: skillRows.map((r) => r.name),
    socialLinks: socialRows,
    profileUrl,
  };
}

// Profile Enhancement Phase 2.3 task 3 — "export full profile as
// structured JSON-LD (Person schema) for portability." Reconciled with
// Phase 2.2's own JSON export, which shipped a flat, plain-English-key
// shape explicitly for ATS/LinkedIn-importer consumption — that shape
// doesn't validate as schema.org Person (no `@context`/`@type`), which
// is this phase's own literal verification requirement, so it's
// replaced here rather than kept alongside a 5th format. See
// BLOCKERS.md.
async function buildJsonExport(source: ExportSourceData): Promise<ExportedFile> {
  const schema = buildPersonSchema({
    name: source.name,
    photoUrl: source.photo,
    occupation: source.occupation,
    company: source.company,
    email: source.email,
    phone: source.phone,
    uaeArea: source.uaeArea,
    summary: source.professionalSummary || source.bio,
    skillNames: source.skillNames,
    socialLinks: source.socialLinks,
    profileUrl: source.profileUrl,
  });
  return { filename: 'profile.json', mimeType: 'application/ld+json', content: JSON.stringify(schema, null, 2), encoding: 'utf8' };
}

async function buildLinkedInExport(source: ExportSourceData): Promise<ExportedFile> {
  const content = buildLinkedInText({
    name: source.name,
    occupation: source.occupation,
    company: source.company,
    summary: source.professionalSummary || source.bio,
    experience: source.experience,
    education: source.education,
    skillNames: source.skillNames,
    email: source.email,
    phone: source.phone,
    profileUrl: source.profileUrl,
    socialLinks: source.socialLinks,
  });
  return { filename: 'linkedin-profile.txt', mimeType: 'text/plain', content, encoding: 'utf8' };
}

async function buildVCardExport(source: ExportSourceData): Promise<ExportedFile> {
  const photoBase64 = await readPhotoAsBase64(source.photo);
  const content = buildVCard({
    name: source.name,
    occupation: source.occupation,
    company: source.company,
    phone: source.phone,
    email: source.email,
    profileUrl: source.profileUrl,
    photoBase64,
  });
  return { filename: 'profile.vcf', mimeType: 'text/vcard', content, encoding: 'utf8' };
}

async function buildPdfExport(source: ExportSourceData): Promise<ExportedFile> {
  const [photoDataUri, qrCodeDataUri] = await Promise.all([
    readPhotoAsBase64(source.photo).then((b64) => (b64 ? `data:image/jpeg;base64,${b64}` : null)),
    QRCode.toDataURL(source.profileUrl, { margin: 1, width: 200 }),
  ]);

  const data: ResumeData = {
    name: source.name,
    photoDataUri,
    occupation: source.occupation,
    company: source.company,
    careerLevelLabel: source.careerLevel ? CAREER_LEVEL_LABELS[source.careerLevel] : null,
    email: source.email,
    phone: source.phone,
    location: source.uaeArea,
    summary: source.professionalSummary || source.bio,
    skills: source.skillNames,
    experience: source.experience,
    education: source.education,
    socialLinks: source.socialLinks,
    profileUrl: source.profileUrl,
    qrCodeDataUri,
  };

  const buffer = await renderToBuffer(ResumeDocument({ data }));
  return { filename: 'resume.pdf', mimeType: 'application/pdf', content: buffer.toString('base64'), encoding: 'base64' };
}

// Profile Enhancement Phase 2.2 task 1 — single entry point dispatching
// to the 3 format builders. Returns the file CONTENT (base64 for
// binary/PDF, plain text otherwise) rather than writing anywhere or
// streaming a raw HTTP response — a single-page resume PDF is small
// enough (well under a megabyte) to round-trip through a normal tRPC
// query response, unlike Phase 2.1's video uploads, which needed a
// dedicated raw route specifically because of their size in the
// opposite direction (large client->server payload, not a small
// server->client one). The client base64-decodes when `encoding ===
// 'base64'` and triggers a Blob download — see export-profile-dropdown.tsx.
export async function exportProfile(db: typeof Db, memberId: string, format: ExportFormat, host: string): Promise<ExportedFile | null> {
  const source = await loadExportSourceData(db, memberId, host);
  if (!source) return null;

  if (format === 'json') return buildJsonExport(source);
  if (format === 'vcard') return buildVCardExport(source);
  if (format === 'linkedin') return buildLinkedInExport(source);
  return buildPdfExport(source);
}
