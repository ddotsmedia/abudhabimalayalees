# Abu Dhabi Malayalees Community — Rebuild

Greenfield rebuild of abudhabimalayalees.com. **Phase 0 (scaffold) is complete.**
The old live site (Bootstrap + Express + Mongo, at `/root/abudhabi-malayalees`
on this same VPS, PM2/Docker-run on port 5060) stays live and untouched until
an explicit cutover decision is made. This project does not go live yet.

## Stack

- Next.js 16 (App Router, TypeScript strict, Turbopack)
- Tailwind CSS v4 + shadcn/ui (Base UI variant, `base-nova` preset — matches ddotsrealty)
- tRPC v11 + TanStack Query
- Drizzle ORM + PostgreSQL 16 (Docker container, isolated from other projects)
- Better Auth (email/password + Google OAuth; DB-backed sessions)
- Redis + BullMQ (Docker container; wired for future notification jobs, nothing queued yet)
- Resend for email (no API key yet — stub)
- PM2 process manager

## Paths & ports

| What | Where |
|---|---|
| App root | `/opt/abudhabimalayalees` (VPS `194.164.151.202`) |
| GitHub | `ddotsmedia/abudhabimalayalees` (private) |
| App port | 3120 (PM2 process `adm-web`) |
| Postgres | Docker container `adm_postgres`, host port 5438, db `abudhabimalayalees`, user `adm_user` |
| Redis | Docker container `adm_redis`, host port 6390 |
| Nginx | Draft only at `/etc/nginx/sites-available/abudhabimalayalees-new.conf` — **not enabled** |

Old live site (do not touch): `/root/abudhabi-malayalees`, PM2/Docker on port 5060,
served via `/etc/nginx/sites-available/abudhabimalayalees.com` (enabled).

## Session rules (standing, apply to every prompt on this project)

- No `pnpm db:seed` — never auto-seed data.
- Migrations are additive only (`db:generate` + `db:migrate`). No destructive schema changes without explicit sign-off.
- Never touch other projects on the VPS (`/root/abudhabi-malayalees`, or anything under other `/opt/*`).
- Build + commit + push + deploy (PM2 restart) after each task.
- Mobile-first layouts.
- TypeScript strict — no `any` without a documented reason.
- Keep prompts under 50 lines; one feature per prompt (see PROMPTS.md).
- Before every VPS build: `rm -rf .next` (project is a flat app, not a monorepo — no `apps/web` path here).
- On ambiguity: pick a sensible default, log it to BLOCKERS.md, and continue rather than blocking.

## Commands

```bash
pnpm dev              # next dev, port from package.json (add -p 3120 if needed locally)
pnpm build            # next build (rm -rf .next first on the VPS)
pnpm start            # next start (PM2 uses this via ecosystem.config.js)
pnpm db:generate      # drizzle-kit generate — after editing src/server/db/schema/*
pnpm db:migrate       # tsx src/server/db/migrate.ts — applies pending migrations
pnpm db:studio        # drizzle-kit studio
docker compose up -d  # start Postgres + Redis containers
pm2 restart adm-web   # after a build
```

## Schema scope (Phase 0)

Only these tables exist so far, matching the legacy Mongo collections that were
in scope for Phase 0: `user`/`session`/`account`/`verification` (Better Auth),
`posts`, `events`, `gallery_images`, `members`, `content_blocks`, `ads`,
`ads_page_content`. Legacy collections not yet ported: Business, CommitteeMember,
Connection, Conversation, Follow, Job, Message, Notification, SiteSettings.

See BLOCKERS.md for ambiguous decisions made during scaffolding and PROMPTS.md
for the phase/prompt log.
