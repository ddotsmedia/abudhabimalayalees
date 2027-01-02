import { test, expect, request as pwRequest, type APIRequestContext, type BrowserContext } from '@playwright/test';
import zlib from 'node:zlib';
import { sql, createUser, loginContext, flushRateLimits, BASE, fakeIp, type TestUser, uniqMobile } from './helpers';
import { trpc } from './trpc';

// Batch 1: identity / licence / verification / vault documents are private.
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);
const b64 = (b: Buffer) => b.toString('base64');

/** Minimal stored (uncompressed) ZIP writer — enough to build docx test fixtures. */
function zip(entries: Record<string, string>): Buffer {
  const locals: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(entries)) {
    const n = Buffer.from(name);
    const data = Buffer.from(content);
    const crc = zlib.crc32(data);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(n.length, 26);
    locals.push(lh, n, data);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(n.length, 28); ch.writeUInt32LE(offset, 42);
    central.push(ch, n);
    offset += 30 + n.length + data.length;
  }
  const cd = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(Object.keys(entries).length, 8); eocd.writeUInt16LE(Object.keys(entries).length, 10);
  eocd.writeUInt32LE(cd.length, 12); eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, eocd]);
}
const DOCX_OK = zip({ '[Content_Types].xml': '<Types/>', 'word/document.xml': '<w:document/>' });
const DOCX_MACRO = zip({ '[Content_Types].xml': '<Types/>', 'word/document.xml': '<w:document/>', 'word/vbaProject.bin': 'x' });
const DOCX_FAKE = zip({ 'readme.txt': 'not a docx' });
const DOC_OLE = Buffer.concat([Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]), Buffer.alloc(64)]);
const MIME_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

let api: APIRequestContext;
let admin: TestUser, owner: TestUser, other: TestUser;
let aCtx: BrowserContext, oCtx: BrowserContext, xCtx: BrowserContext;
let signedPath = '';

test.beforeAll(async ({ browser }) => {
  api = await pwRequest.newContext();
  await flushRateLimits();
  admin = await createUser(api, 'pd-admin', 'admin');
  owner = await createUser(api, 'pd-owner');
  other = await createUser(api, 'pd-other');
  aCtx = await loginContext(browser, admin);
  oCtx = await loginContext(browser, owner);
  xCtx = await loginContext(browser, other);
  await trpc(oCtx, 'members.registerSimple', { name: 'Doc Owner', mobile: uniqMobile(), uaeArea: 'Musaffah', homeCountry: 'India', homeState: 'Kerala', homePlace: 'Kollam', memberType: 'student', consent: true });
});
test.afterAll(async () => { await aCtx?.close(); await oCtx?.close(); await xCtx?.close(); });

test.describe('private-documents', () => {
  test('private-documents :: c :: type is detected from bytes: HTML/SVG/macro-docx/fake-docx rejected even with an image or office content type', async () => {
    const html = Buffer.from('<html><script>alert(1)</script></html>');
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    for (const [label, buf, ct] of [['html as png', html, 'image/png'], ['svg as png', svg, 'image/png'], ['macro docx', DOCX_MACRO, MIME_DOCX], ['fake docx', DOCX_FAKE, MIME_DOCX]] as const) {
      const r = await trpc(oCtx, 'vault.uploadDocument', { target: 'member', documentType: 'other', file: { filename: 'x.png', contentType: ct, dataBase64: b64(buf) } });
      expect(r.ok, `${label} accepted`).toBe(false);
    }
  });

  test('private-documents :: d :: valid PNG/DOCX/DOC are accepted, stored as private refs with a server-chosen extension', async () => {
    for (const [buf, ct, ext] of [[PNG, 'image/png', 'png'], [DOCX_OK, MIME_DOCX, 'docx'], [DOC_OLE, 'application/msword', 'doc']] as const) {
      const r = await trpc(oCtx, 'vault.uploadDocument', { target: 'member', documentType: 'other', file: { filename: 'evil.html', contentType: ct, dataBase64: b64(buf) } });
      expect(r.ok, `${ext}: ${r.message}`).toBe(true);
    }
    const rows = await sql`select file_url from document_vault`;
    expect(rows.length).toBeGreaterThan(0);
    // pointer is encrypted; the verification path below checks the plain private ref shape.
    const sub = await trpc(oCtx, 'verification.submitRequest', { verificationType: 'professional', file: { filename: 'a.html', contentType: 'image/png', dataBase64: b64(PNG) } });
    expect(sub.ok, sub.message).toBe(true);
    // identity-document verification was removed: the server must reject that type
    const idDoc = await trpc(oCtx, 'verification.submitRequest', { verificationType: 'document', file: { filename: 'a.png', contentType: 'image/png', dataBase64: b64(PNG) } });
    expect(idDoc.ok).toBe(false);
    const [v] = await sql`select document_url from verification_requests order by created_at desc limit 1`;
    expect(v.document_url).toMatch(/^private:verification\/[0-9a-f-]{36}\.png$/);
  });

  test('private-documents :: h :: admin gets a signed URL (200); anonymous 401; other user 403; owner 200 via vault link', async () => {
    const q = await trpc(aCtx, 'admin.getPendingVerifications', { status: 'pending', sort: 'newest', page: 1 }, { query: true });
    expect(q.ok, q.message).toBe(true);
    const items = (q.data as { items: { documentUrl: string | null }[] }).items;
    const url = items.find((i) => i.documentUrl)?.documentUrl;
    expect(url, 'admin queue returned no signed document url').toBeTruthy();
    expect(url).toMatch(/^\/api\/private-files\/verification\/.+\?exp=\d+&sig=[0-9a-f]+$/);
    signedPath = url as string;

    expect((await aCtx.request.get(BASE + signedPath)).status(), 'admin').toBe(200);
    expect((await aCtx.request.get(BASE + signedPath)).headers()['cache-control']).toContain('no-store');
    expect((await api.get(BASE + signedPath)).status(), 'anonymous').toBe(401);
    expect((await xCtx.request.get(BASE + signedPath)).status(), 'other user with a leaked link').toBe(403);

    const docs = await trpc(oCtx, 'vault.getDocuments', undefined, { query: true });
    const vurl = (docs.data as { fileUrl: string }[]).find((d) => d.fileUrl.includes('/api/private-files/vault/'))?.fileUrl;
    expect(vurl, 'owner got no signed vault link').toBeTruthy();
    expect((await oCtx.request.get(BASE + vurl!)).status(), 'owner').toBe(200);
    expect((await xCtx.request.get(BASE + vurl!)).status(), 'other user on owner vault link').toBe(403);
  });

  test('private-documents :: h :: expired, tampered or unsigned links are refused', async () => {
    expect(signedPath, 'previous test must have produced a link').toBeTruthy();
    const u = new URL(BASE + signedPath);
    const past = new URL(u); past.searchParams.set('exp', String(Math.floor(Date.now() / 1000) - 60));
    expect((await aCtx.request.get(past.toString())).status(), 'expired (exp in the past, sig no longer matches)').toBe(403);
    const bad = new URL(u); bad.searchParams.set('sig', '0'.repeat(64));
    expect((await aCtx.request.get(bad.toString())).status(), 'bad signature').toBe(403);
    expect((await aCtx.request.get(u.origin + u.pathname)).status(), 'no signature').toBe(403);
  });

  test('private-documents :: h :: documents are not reachable through the public /uploads route or a static path', async () => {
    const ip = fakeIp();
    for (const p of ['/uploads/verification/anything.png', '/uploads/vault/anything.png', '/uploads/owner-id-documents/a.jpg', '/uploads/business-documents/a.pdf', '/uploads/resumes/a.pdf', '/private-uploads/verification/a.png']) {
      const r = await api.get(BASE + p, { headers: { 'x-real-ip': ip } });
      expect(r.status(), p).toBe(404);
    }
  });

  test('private-documents :: h :: a non-owner cannot upload business documents for someone else\'s business or download another user\'s vault file', async () => {
    const [b] = await sql`insert into businesses (name, owner_id, status) values ('PD Biz', ${owner.id}, 'published') returning id`;
    // the REST upload-license route was removed with OCR; the tRPC path must refuse a non-owner
    const r = await trpc(xCtx, 'businesses.requestVerification', { businessId: b.id, documents: [{ documentType: 'other', file: { filename: 'l.png', contentType: 'image/png', dataBase64: b64(PNG) } }] });
    expect(r.ok, 'non-owner uploaded a business document').toBe(false);
    const [d] = await sql`select id from document_vault order by uploaded_at desc limit 1`;
    expect((await trpc(xCtx, 'vault.downloadDocument', { documentId: d.id })).ok, 'other user downloaded vault doc').toBe(false);
  });

  test('private-documents :: d :: business documents (non-licence, so no OCR) are stored privately; html-as-png rejected', async () => {
    // NOTE: the REST upload routes run tesseract OCR, which crashes under the production bundler ("Cannot find module /ROOT/.../tesseract.js")
    // in CI — tracked as a separate audit finding. This test therefore uses the OCR-free tRPC path.
    const [b] = await sql`insert into businesses (name, owner_id, status) values ('PD Biz 2', ${owner.id}, 'published') returning id`;
    const bad = await trpc(oCtx, 'businesses.requestVerification', { businessId: b.id, documents: [{ documentType: 'other', file: { filename: 'l.png', contentType: 'image/png', dataBase64: b64(Buffer.from('<script>alert(1)</script>')) } }] });
    expect(bad.ok, 'html masquerading as png accepted').toBe(false);
    const ok = await trpc(oCtx, 'businesses.requestVerification', { businessId: b.id, documents: [{ documentType: 'other', file: { filename: 'l.html', contentType: 'image/png', dataBase64: b64(PNG) } }] });
    expect(ok.ok, ok.message).toBe(true);
    const [row] = await sql`select file_url from business_documents where business_id = ${b.id}`;
    expect(row.file_url).toMatch(/^private:business-documents\/[0-9a-f-]{36}\.png$/);
  });
});
