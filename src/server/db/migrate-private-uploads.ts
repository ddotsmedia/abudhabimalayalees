import 'dotenv/config';
import { copyFile, mkdir, readFile, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import postgres from 'postgres';
import { detectFileType } from '@/lib/private-storage';
import { decryptVaultString, encryptVaultString } from '@/lib/vault-encryption';

// One-off: moves legacy ID / licence / verification / vault files from public/uploads/<folder>/ into the private
// volume and rewrites the DB pointer to "private:<folder>/<name>". Dry-run by default; pass --apply to change anything.
//   docker compose exec -T app node migrate-private.cjs            (report only)
//   docker compose exec -T app node migrate-private.cjs --apply
const APPLY = process.argv.includes('--apply');
const PUBLIC_DIR = path.join(process.cwd(), 'public', 'uploads');
const PRIVATE_DIR = path.resolve(process.env.PRIVATE_UPLOADS_DIR ?? '');

type Target = { table: string; column: string; idCol: string; encrypted?: boolean };
const TARGETS: Target[] = [
  { table: 'business_documents', column: 'file_url', idCol: 'id' },
  { table: 'business_owners', column: 'id_document_url', idCol: 'id' },
  { table: 'verification_requests', column: 'document_url', idCol: 'id' },
  { table: 'members', column: 'resume_url', idCol: 'id' },
  { table: 'document_vault', column: 'file_url', idCol: 'id', encrypted: true },
];
const FOLDERS = new Set(['owner-id-documents', 'business-documents', 'verification', 'vault', 'resumes']);

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  if (!process.env.PRIVATE_UPLOADS_DIR) throw new Error('PRIVATE_UPLOADS_DIR is not set');
  const sql = postgres(process.env.DATABASE_URL, { max: 1 });
  const totals = { rows: 0, alreadyPrivate: 0, moved: 0, missingFile: 0, unrecognisedType: 0, notSensitive: 0 };
  console.log(APPLY ? 'APPLY mode' : 'DRY RUN (no changes) — pass --apply to migrate');

  for (const t of TARGETS) {
    const rows = await sql.unsafe(`select ${t.idCol} as id, ${t.column} as val from ${t.table} where ${t.column} is not null`);
    for (const r of rows as unknown as { id: string; val: string }[]) {
      totals.rows++;
      let value = r.val;
      if (t.encrypted) {
        try { value = decryptVaultString(r.val); } catch { totals.unrecognisedType++; continue; }
      }
      if (value.startsWith('private:')) { totals.alreadyPrivate++; continue; }
      const m = /^\/uploads\/([a-z0-9-]+)\/([A-Za-z0-9._-]+)$/.exec(value);
      if (!m || !FOLDERS.has(m[1])) { totals.notSensitive++; continue; }
      const [, folder, oldName] = m;
      const src = path.join(PUBLIC_DIR, folder, oldName);
      let buf: Buffer;
      try { await stat(src); buf = await readFile(src); } catch { totals.missingFile++; continue; }
      const type = detectFileType(buf);
      if (!type) { totals.unrecognisedType++; console.log(`unrecognised type, left in place: ${t.table}.${t.column} ${r.id}`); continue; }
      const newName = `${path.parse(oldName).name}.${type.ext}`;
      const ref = `private:${folder}/${newName}`;
      if (APPLY) {
        const dest = path.join(PRIVATE_DIR, folder, newName);
        await mkdir(path.dirname(dest), { recursive: true });
        await copyFile(src, dest);
        if ((await stat(dest)).size !== buf.length) throw new Error(`copy verification failed for ${t.table} ${r.id}`);
        const stored = t.encrypted ? encryptVaultString(ref).ciphertext : ref;
        await sql.unsafe(`update ${t.table} set ${t.column} = $1 where ${t.idCol} = $2`, [stored, r.id]);
        await unlink(src);
      }
      totals.moved++;
    }
  }
  console.log(JSON.stringify(totals));
  await sql.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
