# Blockers / ambiguous decisions

Per the "pick a sensible default, log it, continue" rule — nothing here blocked
Phase 0 from completing, but these decisions were made without explicit
instruction and may need revisiting.

1. **GitHub repo visibility** — created `ddotsmedia/abudhabimalayalees` as
   **private**. Not specified in the task; private is the safer default for a
   pre-launch client rebuild. Flip to public later if desired.

2. **"rm -rf apps/web/.next" session rule** — the task spec puts the app
   directly at `/opt/abudhabimalayalees` (flat, not a monorepo), matching the
   sibling ddotsrealty project's structure (no `apps/web`). Interpreted the
   rule as "clean the Next.js build cache before every build" and applied it
   as `rm -rf .next` at the project root instead. If a monorepo layout was
   actually intended, this needs a restructure.

3. **Brand teal hex** — spec says "soft teal accent (from approved Canva
   design)" but no Canva file/ID was provided or accessible. Used a
   placeholder `#4FA8A0` (`--brand-teal` in `src/app/globals.css`). **Swap
   this for the real value** once the Canva design is shared — it's the one
   brand token not sourced from the spec directly (ivory/gold/maroon hexes
   were given explicitly and used as-is).

4. **`ads_page_content` modeled as JSONB singleton**, not fully normalized.
   The legacy Mongo document has 10+ nested arrays (hero stats, benefits,
   packages, features, FAQs, testimonials, ad formats). Phase 0 is scaffolding
   only ("no design work"), so a single `content jsonb` column mirrors the
   legacy shape and keeps migration straightforward. Normalize later if an
   admin editor needs relational queries over individual packages/FAQs/etc.

5. **`gallery_images` is a flat table**, no separate "galleries/albums"
   wrapper. The task's table list says `gallery_images` specifically (not
   `galleries`); images optionally reference an `event_id` to group by event
   instead of a dedicated album entity. Revisit if album-level metadata
   (cover photo, album title distinct from event title) turns out to matter.

6. **DB/Redis passwords are `changeme`** in `docker-compose.yml`/`.env` —
   this matches the established convention across other projects on this VPS
   (e.g. ddotsrealty), which is safe only because the containers aren't
   internet-exposed. Rotate before this ever carries real user data.

7. **Google OAuth is a true stub** — `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`
   are empty in `.env`. Better Auth is configured to accept them but sign-in
   with Google will not work until real Google Cloud OAuth credentials are
   issued and added.

8. **Scope of Phase 0 schema** — only the 8 tables the task explicitly listed
   plus Better Auth's 4 core tables. The other 9 legacy Mongo collections
   (Business, CommitteeMember, Connection, Conversation, Follow, Job, Message,
   Notification, SiteSettings) are intentionally not yet ported — listed as
   candidate future prompts in PROMPTS.md.

## Phase 1 additions (2026-07-09)

9. **Canva mockup link unreachable** — `https://www.canva.com/d/fJ6ZU9Kv2tK6zKz`
   does not resolve (Canva MCP `resolve-shortlink` returned an unexpected
   redirect / invalid design). Built the homepage from the written section
   spec (6 sections, exact copy/content given in the prompt) and the explicit
   design tokens instead of the visual mockup. If the link is fixed later,
   worth a visual diff pass against the real mockup.

10. **Logo is a placeholder** — user confirmed (asked directly) to proceed
    without the real brand asset for now. Built a lucide `Heart` glyph in a
    gold circular badge + "ABU DHABI MALAYALEES" wordmark
    (`src/components/logo.tsx`), used in both Nav and Footer. Swap the icon
    mark for the real gold heart-family emblem file once provided — should be
    a single-component change.
