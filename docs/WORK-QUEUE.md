# Work queue — abudhabimalayalees.com

Last updated: 2026-12-07. Everything still pending, in order. Do not start an item until the one above it is merged and verified.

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
| H3 (this branch, `feat/healthcare-directory`) | Full `/healthcare` directory + compare page | opening now — **merge next** |

Merged recently: #58–#67 (Jobs/Events, Community, registration, healthcare schema H1, `/healthcare` move, deploy-order guard).

## Queue
1. **H3 merge** — then verify empty state on production (desktop + 390) and `/doctors` → `/healthcare`.
2. **H4 profiles** — `/healthcare/doctors/[slug]` and `/healthcare/[type]/[slug]` per `DoctorProfile.dc.html`: booking panel from the real schedule (never invented); "Request appointment" → `appointment_requests`, notify facility (Resend if configured + WhatsApp click-to-chat), confirmation screen, rate-limited + hCaptcha; reviews for logged-in members only, one per target, moderated; medical disclaimer + 998 on every page.
3. **H2 admin + import** — CRUD for facilities, doctors, doctor↔facility links, specialties, insurers; review moderation; appointment-request inbox; CSV bulk import for facilities and doctors (templates in `import\`); "verified" toggle records `verified_at` + admin id.
4. **H5 owner self-service** — claim profile, edit details/schedule, view requests. Patient request data visible only to admin + facility owner; no patient data in logs/analytics.
5. **UI v2 PR 5 — Members**
   - 5a: additive migrations (member_experience, member_connections, contact_requests, member_privacy, member_availability, member_languages, member_education_licences; reuse existing skills tables), per-field server-side privacy (phone/email hidden by default), directory.
   - 5b: profile, connect/contact, notifications, vCard/QR, report.
   - 5c: edit profile.
6. **IMPROVEMENTS — FULL PLAN**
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
7. **Enable v2 decision** — only on your word; then P4.

## Also queued
- Remaining major dependency upgrades, one group per PR.
- FIX-PLAN.md P2/P3 batches and the original typecheck plan items.
- UI v2 Step 6 live verification; 10-minute watch after each deploy.
- Registration follow-up: Playwright check of the production `/register` field list and validation messages (no submit); you check the admin members list.
- **Phase 3 (decommission old VPS): only with your explicit sign-off.**
