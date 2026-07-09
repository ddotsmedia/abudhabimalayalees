# Prompt log

One feature per prompt, under 50 lines each (per CLAUDE.md session rules).
Each entry: date, what was asked, what shipped.

## Phase 0 — Scaffold (2026-07-09)

Greenfield scaffold of the rebuild stack. Not deployed live — PM2 on port
3120 for review only, nginx config drafted but not enabled.

Shipped:
- Next.js 16 app (TS strict, Tailwind v4, App Router, Turbopack, pnpm) at `/opt/abudhabimalayalees`
- shadcn/ui initialized (Base UI, `base-nova` preset, neutral base color)
- tRPC v11 wired end-to-end: context (Better Auth session) -> `health.check` router -> fetch adapter route -> client provider in root layout -> server caller used on the homepage
- Drizzle schema (8 tables + Better Auth's 4 core tables) with FKs; initial migration generated and applied
- Docker Compose: isolated Postgres 16 (port 5438) + Redis 7 (port 6390), containers/volumes namespaced `adm_*`
- Better Auth: email/password enabled, Google OAuth provider stubbed (no credentials yet)
- Brand tokens in Tailwind theme: `brand-ivory`, `brand-gold`, `brand-maroon`, `brand-teal`
- PM2 ecosystem config (`adm-web`, port 3120)
- Draft nginx config at `sites-available/abudhabimalayalees-new.conf` (not enabled)
- Placeholder homepage confirming the whole stack boots (renders brand tokens, calls tRPC health check which hits Postgres via Drizzle)
- `.env.example` (committed) + `.env` (gitignored, real secret generated)
- CLAUDE.md, this file, BLOCKERS.md

Next candidate prompts (not started):
- Auth UI: sign-in/sign-up pages wired to `authClient`
- Public homepage design (replace placeholder) — needs the approved Canva design, including the exact brand-teal hex (see BLOCKERS.md)
- Posts/events CRUD via tRPC routers + admin UI
- Members directory page
- Ads + ads_page_content admin editor
- Data migration script: legacy Mongo (`/root/abudhabi-malayalees`) -> new Postgres schema
- Remaining legacy collections (Business, CommitteeMember, Connection, Conversation, Follow, Job, Message, Notification, SiteSettings) — schema + routers
