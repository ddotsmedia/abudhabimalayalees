This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Docker standards
- Multi-stage `deps → builder → runner`; only runner ships. Base `node:22-alpine` (pinned; `-slim` only if a native module fails on musl).
- `output: 'standalone'` (in `next.config.js`, the file Next loads). Runner copies only `.next/standalone`, `.next/static`, `public/` (+ bundled `migrate.cjs`, migrations).
- `pnpm install --frozen-lockfile`, BuildKit cache mount for the pnpm store; no devDependencies in runner.
- `.dockerignore` excludes node_modules, .next, .git, .github, .env*, archives/dumps/logs, `*.bak`/`*.old`, `src.backup-*`, `public/uploads`.
- Runner: non-root, no curl/git/build tools, node-based HEALTHCHECK (`/api/health`). Uploads live in a bind-mounted volume, never in the image.
- sharp: linux musl binary from the standalone trace only. Build `linux/amd64`.
- CI prints image size and FAILS above 400 MB (top layers via `docker history`).
- Server keeps only the current + `.previous` tag of this image; older tags are removed by exact name. Never prune.

## Secrets (names only; values live in `/opt/ADM/.env`, chmod 600)
DATABASE_URL, REDIS_URL, POSTGRES_PASSWORD, REDIS_PASSWORD, IMAGE_TAG, BETTER_AUTH_SECRET, BETTER_AUTH_URL, GOOGLE_*, LINKEDIN_*, APPLE_*, TWILIO_*, RESEND_API_KEY, VAULT_ENCRYPTION_KEY, HCAPTCHA_SECRET, VAPID_*, STORAGE_DRIVER, EXTRA_TRUSTED_ORIGINS.
GitHub secrets: VPS_HOST, VPS_USER, VPS_PORT, VPS_SSH_KEY, NEXT_PUBLIC_* build values.

## Deploy / rollback
- Push to `main` → build → GHCR `:<sha>` → SSH deploy to `/opt/ADM` (health-gated; auto-reverts to `.previous` on failure).
- Manual rollback: on the host, `cd /opt/ADM && sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$(cat .previous)/" .env && docker compose up -d --no-deps app`.
- PRs only build and size-check.

## Ops workflows
- `backup.yml` (03:00 Dubai): pg_dump + uploads, verified, age-encrypted, artifact `adm-backup-<date>` (30 days). `monitor.yml` (15 min): health/home/redirects/cert, one `ops` issue. `rollback.yml`: Actions → Rollback → tag (empty = `.previous`).

### Restore
1. Download artifact `adm-backup-<date>` (Actions → run → Artifacts); unzip.
2. Decrypt with the private key (kept off-repo): `age -d -i age-backup.key -o db.dump db.dump.age` (same for `uploads.tar.gz.age`, `checksums.txt.age`); check `sha256sum -c checksums.txt`.
3. DB: `docker exec -i adm-db pg_restore -U adm_user -d abudhabimalayalees --clean --if-exists < db.dump`. Uploads: `tar -xzf uploads.tar.gz -C /opt/ADM`.

## UI v2
v1 stays the default until v2 is enabled. All v2 code is additive under `src/components/v2/`; existing pages only gain a version check.
- **Resolve order:** cookie `ui_preview` (set by `?ui=v1` / `?ui=v2` on any URL, 7 days) → admin setting `site_config:ui_version` → env `UI_VERSION` → `v1` (`src/lib/ui-version.ts`).
- **Enable/disable:** Admin → Settings → Site design (Current design v1 / New design v2). Immediate, no deploy.
- **Revert options:** (1) Admin → Settings → Site design → v1. (2) Image rollback: Actions → Rollback with the tag recorded in the PR ("Rollback tag"). (3) `git revert` the v2 merge commit via PR; tag `pre-ui-v2` marks the pre-v2 state.
