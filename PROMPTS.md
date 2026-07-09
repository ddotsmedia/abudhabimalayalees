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

## Phase 1 — Homepage build (2026-07-09)

Built the real homepage (`app/page.tsx`), replacing the Phase 0 stack-boot
placeholder. Stays on port 3120 for review; nginx still not enabled, old site
untouched.

Shipped:
- Design tokens (bg/card/muted, gold/gold-secondary, text/text-secondary,
  border, success/error) remapped directly onto the shadcn theme variables
  in `globals.css` (`--background`, `--primary`, `--muted`, etc.) so plain
  `<Button>`, `<Card>`, `<Input>` pick up the brand look with no
  per-instance overrides for color. Radius set to 14px (within the 12-16px
  spec range).
- Playfair Display (headings) + Inter (body) via `next/font/google`,
  replacing the Phase 0 Geist fonts.
- Six homepage sections as components: `SiteHeader` (responsive nav with a
  working mobile menu), `Hero`, `PopularCategories` (7 cards),
  `FeaturedListings` (3 cards), `TrustStrip` (5 points), `SiteFooter`.
- Placeholder `Logo` component (gold circular mark + wordmark) used in nav
  and footer &mdash; real brand asset not yet provided, see BLOCKERS.md.
- Added shadcn `Card` and `Input` components.

Verified: `tsc --noEmit` and `eslint` clean, production build succeeds
(homepage is now fully static), PM2 `adm-web` restarted and serving 200,
rendered HTML spot-checked for all section headings/content over curl (no
browser screenshot taken in this session &mdash; worth a manual look at
:3120 before the next phase).

Next candidate prompts:
- Wire the real logo asset once provided
- Directory/Events/News pages (currently 404 — nav links point to routes that don't exist yet)
- Auth UI (sign-in/sign-up) wired to `authClient`
- Replace static Popular Categories / Featured Listings with live data via tRPC once posts/events/members data exists
