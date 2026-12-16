# Work queue — abudhabimalayalees.com

Last updated: 2026-12-08. Everything still pending, in order. Do not start an item until the one above it is merged and verified.

## Rules
- One merge at a time. Every PR is a **WAIT POINT**: I open it, you merge it and reply "merged", then I verify the deploy.
- Always check real PR state (`gh pr view N --json state`) before acting; merges are often done before the message arrives.
- v1 stays the default UI until you say **"enable v2"**.
- After each deploy: live image tag = main HEAD, `/api/health` 200, 0 restarts, Playwright at 1440 and 390.
- `tsc` must stay ≤ `.github/tsc-baseline` (16). Migrations are additive only. No secrets in commits or output.
- Never POST/submit on production; nothing that sends email, WhatsApp or SMS; no real personal data in reports (counts only).
- Old server (194.164.151.202) is read-only until Phase 3 sign-off.
- Report per PR: files, how verified, screenshots (UI) — under 150 words.

## Open PRs
| PR | What | State |
|---|---|---|
| #68 | Full `/healthcare` directory + compare page (H3) | merged — production verification pending |

Merged recently: #58–#68 (Jobs/Events, Community, registration, healthcare schema H1, `/healthcare` move, deploy-order guard).

## Queue
0. **AUDIT FIX BATCHES** (approved order; one PR each, WAIT POINT each; audit-e2e is NON-BLOCKING until batch 7, then becomes required — see docs/REGISTRATION-AUDIT.md):
   1. Upload hardening + private documents (URGENT) — private volume /opt/ADM/private-uploads, authenticated signed URLs, magic-byte checks, migrate existing files, nginx exposure review.
   2. Business registration end-to-end — working /business-register endpoint, admin approve → status='published', Publish/Unpublish (single + bulk incl. imported drafts), E2E submit → admin → directory.
   3. Consent + Emirates ID — consent on adm-group/LLH/classifieds; remove Emirates ID from LLH form/APIs/CSV/admin; report columns + counts, then WAIT for "delete Emirates ID data" before the purge migration.
   4. Wishlist — rewrite on Drizzle wishlists table; E2E add/remove/list.
   5. Security P2 — email enumeration, pwa.subscribe SSRF allowlist, admin REST routes → audit log.
   6. Listing abuse controls — rate limits (jobs/classifieds/events/reviews), http/https-only URLs, adm-group duplicate check, event end ≥ start, /events/new, profile phone normalisation.
   7. Forms UX — labels, inline errors (validate before captcha), contact form; then make audit-e2e required.
   8. **Job applications backend + employer resume access** (NEW, after batch 7) — apply form + `job_applications` table; resumes stay private; visible to the owner, admins, and the employer ONLY for applications made to their own job (signed-URL route, scoped by application).
   Done so far: #71 (batch 1, private documents + migration; legacy test files moved to private-uploads/_legacy-orphans).
   9. **Enable hCaptcha** (keys pending from owner): site key -> GitHub secret NEXT_PUBLIC_HCAPTCHA_SITE_KEY, secret -> /opt/ADM/.env HCAPTCHA_SECRET; then make server verification FAIL-CLOSED in production and log a startup warning when keys are missing. (Today both are empty in production: captcha is off; behaviour intentionally unchanged until keys exist.)
   Batch 3 follow-up: **Emirates ID purge migration** (separate PR, only after the owner says "delete Emirates ID data" and a verified age-encrypted pg_dump exists): drop llh_registrations.emirates_id_number (+unique constraint), business_owners.emirates_id / id_document_url / id_ocr_extracted_data, business_documents.ocr_extracted_data.
   **RE-AUDIT FIX BATCHES (docs/REAUDIT-2026-12-07.md, proposed — start only after you approve; after #78 and batch 7 unless you say otherwise):**
   - R0 (P0): #78 (`/events/new`) merged and deployed. No other P0.
   - R1 (P1, DONE #81): legal pages — 308 `/privacy-policy` → `/privacy`, `/terms-of-service` → `/terms`; remove the "placeholder policy" pages (decide which copy is final).
   - R2 (P1, PR #82): `/directory/[id]` invalid id → 404 (currently 500); skip link target `id="main-content"` in the shared layout.
   - R3 (P1, DONE #80 except admin hang, see below): `/api/auth/get-session` 429 + browser `load` hang after ~10 admin page loads — measure session calls per page, tune the Better Auth limit, dedupe `useSession`; re-run the admin sweep.
   - STATUS 2026-12-08: R0 (#78), R3 (#80), R1 (#81) merged and deployed; R2 = PR #82. R3 outcome: get-session limiter exempted (the 100/10 s per-IP bucket was real, proven by a burst test that fails on old code with 50 × 429), but the ADMIN BROWSER HANG IS NOT FIXED in CI (7/56 admin pages load in one tab).
   - ADMIN-HANG (P2, CI-only unless a real admin reports a freeze): diagnostic result — in one Playwright tab, after ~7 admin navigations Chromium holds 6/6 HTTP/1.1 sockets to the app (the per-host limit) and a script chunk waits for a socket forever; the server stays healthy (fresh client gets /api/health 200 while the tab is stuck). A fresh tab per navigation never hangs (14/14). Blocking /api/admin/live did not help, so the SSE stream is not the only holder; which request keeps the sockets busy is NOT identified. Production sits behind nginx (HTTP/2 not verified), so it may not occur there. Parked; revisit only on a real admin freeze report.
   - CONFIG (next batch, report first): docs/CONFIG-RECONCILIATION.md — next.config.js shadows next.config.ts, so the .ts settings are not applied in production.
   - CONFIG DONE (PR: fix/config-reconcile): next.config.js is the sole config (+ /llh-registration 301); next.config.ts and its backups removed.
   - ADMIN-HANG UPDATE: production serves HTTP/2 (ALPN h2; checked from the VPS), so the 6-connection-per-host HTTP/1.1 limit does not apply to real users; the CI tab stall (direct HTTP/1.1 to `next start`) is a CI artifact. Keep parked.
   - P3 (postponed until real content exists): image `deviceSizes` [400,800,1200], AVIF output, cache headers (`public` on /directory, /business-directory, /classifieds — unsafe, pages are per-viewer; only with a `private`/viewer-independent redesign), `private, no-cache` trio, `outputFileTracingRoot`. Details in docs/CONFIG-RECONCILIATION.md.
   - R4 (P1): labels on remaining controls (`/categories/*`, search boxes, `/search`, `/news`, `/profile`, `/complete-profile`) — fold into batch 7.
   - R5 (P2): `/settings/notifications` render, industries zero-state, no-results messages, event search, external-link + Maps/hCaptcha re-checks.
   - R6: re-run the re-audit once real content exists (detail pages).
   Then continue with item 1 below.
1. **H3 production verification** (#68 merged) — empty state on production (desktop + 390), `/doctors` → `/healthcare`, live image = main HEAD.
2. **AUDIT — all registration + listing functions** (report first, fixes after as separate PRs, WAIT POINT each; no submissions/accounts/uploads on production). Output: `docs/REGISTRATION-AUDIT.md` (flow × checks a–k matrix, findings P1/P2/P3, FIX-PLAN batches) from (1) code inventory `docs/audit/INVENTORY.md`, (2) E2E in CI `audit-e2e.yml` on Postgres + Redis service containers (never against production), (3) production read-only page/link sweep. **STOP after the report — you approve the fix order.**
3. **Restaurants section** (NEW, v2, per `design-v2/Restaurants.dc.html`) — each PR: tsc ≤ baseline, WAIT POINT, Playwright desktop + 390 vs design.
   - R1 schema (additive, new tables only; SQL shown in the PR): `restaurant_details` (business_id FK unique, cuisines[], price_level 1–3, dine_in, delivery, takeaway, catering, breakfast, lunch_meals, dinner, late_night, veg_only, family_seating, parking, sadya_preorder, delivery_min, delivery_max, whatsapp_order_number), `menu_items` (business_id, category, name, description, price_aed, is_veg, is_popular, photo_url, sort, status), `restaurant_offers` (business_id, title, description, valid_from, valid_until, status), `catering_requests` (name, phone, email, event_date, guests, area, menu_notes, status, created_at). Seed cuisines: Kerala meals, Biryani, Seafood, Thattukada, Bakery & snacks, Vegetarian, Arabic, Chinese.
   - R2 page `/restaurants`: hero search (name/dish/cuisine, incl. menu_items), area, URL-synced cuisine tiles, Today's offers (active, not expired only), full filters (hidden when no data), sort, Grid/Map (mapbox), cards (open-now from hours, delivery time, price level, popular dishes, WhatsApp order link with prefilled text), catering + list-your-restaurant banners, empty states. Home "Kerala restaurants" chip + Restaurants tile → `/restaurants`; `/business-directory?category=restaurant` → 308 `/restaurants`.
   - R3 profile `/restaurants/[slug]`: business-profile layout + full menu (categories, veg marks, prices), offers, hours, WhatsApp order, catering request button.
   - R4 admin + owner: admin CRUD for restaurant details, menu, offers; catering-request inbox (email forward + WhatsApp link to matching caterers); CSV import for menu items; owner self-service for menu/offers when Improvements item 9 lands.
4. **H4 profiles** — `/healthcare/doctors/[slug]` and `/healthcare/[type]/[slug]` per `DoctorProfile.dc.html`: booking panel from the real schedule (never invented); "Request appointment" → `appointment_requests`, notify facility (Resend if configured + WhatsApp click-to-chat), confirmation screen, rate-limited + hCaptcha; reviews for logged-in members only, one per target, moderated; medical disclaimer + 998 on every page.
5. **H2 admin + import** — CRUD for facilities, doctors, doctor↔facility links, specialties, insurers; review moderation; appointment-request inbox; CSV bulk import for facilities and doctors (templates in `import\`); "verified" toggle records `verified_at` + admin id.
6. **H5 owner self-service** — claim profile, edit details/schedule, view requests. Patient request data visible only to admin + facility owner; no patient data in logs/analytics.
7. **UI v2 PR 5 — Members**
   - 5a: additive migrations (member_experience, member_connections, contact_requests, member_privacy, member_availability, member_languages, member_education_licences; reuse existing skills tables), per-field server-side privacy (phone/email hidden by default), directory.
   - 5b: profile, connect/contact, notifications, vCard/QR, report.
   - 5c: edit profile.
8. **IMPROVEMENTS — FULL PLAN**
   - P1 Privacy & Safety
     1. Emirates ID: stop collecting everywhere (forms, API, DB, admin, exports, email, logs) → read-only report of tables/columns + row counts → **WAIT for your "delete Emirates ID data"** → then NULL values + drop column migration.
     2. "Download my data" (JSON), "Delete my account" (soft delete + 30-day purge), consent text on every personal-data form linking `/privacy`.
     3. Report buttons + admin moderation queue; rate limits on public forms; jobs auto-expire after 30 days with owner renew.
   - P2 Reliability
     4. GlitchTip at errors.abudhabimalayalees.com + `@sentry/nextjs` (needs your DNS record + alert email sender).
     5. Zero-downtime deploys (second app container + nginx upstream switch + auto-revert).
     6. Playwright E2E in CI, gating deploy.
   - P3 Growth
     7. WhatsApp OTP login via Twilio Verify — report pricing first.
     8. Community registration auto-links the member profile.
     9. Business self-service claim / owner dashboard.
     10. Weekly digest Friday 09:00 Dubai + admin "WhatsApp post".
     11. Share buttons (WhatsApp + copy link).
   - P4 (only after "enable v2")
     12. Enable v2 for all; after 14 days remove the v1/v2 switch, ISR, delete v1, Lighthouse ≥ 90.
     13. TypeScript 16 → 0 with a strict gate; merge the two category systems (additive migration).
   - Out of scope: staging site, SEO/JSON-LD/Google Jobs/OG-for-SEO.
9. **Enable v2 decision** — only on your word; then P4.

## Also queued
- Remaining major dependency upgrades, one group per PR.
- FIX-PLAN.md P2/P3 batches and the original typecheck plan items.
- UI v2 Step 6 live verification; 10-minute watch after each deploy.
- Registration follow-up: Playwright check of the production `/register` field list and validation messages (no submit); you check the admin members list.
- **Phase 3 (decommission old VPS): only with your explicit sign-off.**
