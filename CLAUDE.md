# Abu Dhabi Malayalees Community — Rebuild

Greenfield rebuild of abudhabimalayalees.com. **Phase 0 (scaffold) is complete.**

**LIVE as of 2026-07-10.** Nginx now proxies `abudhabimalayalees.com`
(apex + www) to this app on port 3120 — confirmed by curling the domain
directly and by the Nginx config's `proxy_pass` target. This cutover was
done outside of any recorded session (no session performed it — every
session's standing rule is "do not touch Nginx"; discovered already-done
during a pre-cutover confirmation pass — see BLOCKERS.md #71). Treat this
as real production from now on: outages, data loss, and broken auth are
real user-facing incidents, not preview-app inconveniences. The old site
(Bootstrap + Express + Mongo, at `/root/abudhabi-malayalees`, PM2/Docker-run
on port 5060) is still running but no longer publicly reachable via the
main domain — still off-limits, per the standing "never touch other
projects" rule.

Two preview hostnames are also still live-routed to this same app
(port 3120), not decommissioned: `preview.abudhabimalayalees.com` and
`194-164-151-202.sslip.io` (an sslip.io host tied to the VPS's IP). Both
need to stay in Better Auth's `trustedOrigins` (via the `EXTRA_TRUSTED_ORIGINS`
env var, not hardcoded) as long as they're live — see BLOCKERS.md #72/#73.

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
| Nginx | `abudhabimalayalees.com` (apex + www) → this app, port 3120. Also: `preview.abudhabimalayalees.com` and `194-164-151-202.sslip.io`, both → port 3120 too. |

Old site (still do not touch): `/root/abudhabi-malayalees`, was PM2/Docker
on port 5060. As of 2026-07-10 its Docker containers are gone entirely
(`docker ps -a` shows nothing) and port 5060 refuses connections — someone/
some process is decommissioning it outside of any recorded session, same
as the Nginx cutover above. See BLOCKERS.md #74.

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
