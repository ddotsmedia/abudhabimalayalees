# Registration + Listing Audit

Scope: every form/flow that creates or edits data. Method: code inventory (`docs/audit/INVENTORY.md`, 35 flows), E2E in CI against a throwaway app + Postgres 16 + Redis (hCaptcha test keys, mock email), and a read-only production sweep (GET only, no submissions). CI run: https://github.com/ddotsmedia/abudhabimalayalees/actions/runs/47814703526 (artifacts: screenshots, traces, app.log).

## Production read-only sweep
All form pages return 200 on v1 and `?ui=v2`, with no horizontal overflow at 390. Only broken destination found: `/restaurants` (404; Restaurants R2 is queued). `/healthcare/doctors/<slug>` and `/healthcare/<type>/<slug>` also 404 until H4.

## Matrix (flows × checks a–k)
a render+labels · b empty submit errors · c invalid data · d valid submit → DB rows · e duplicate · f rate limit/captcha · g admin approve/reject · h IDOR/authz · i logged-out redirect · j email/notification · k consent + no Emirates ID. N/A = not applicable to the flow.

| Flow | a | b | c | d | e | f | g | h | i | j | k |
|---|---|---|---|---|---|---|---|---|---|---|---|
| adm-group | PASS | PASS | FAIL (1) | PASS | FAIL (1) | PASS | PASS | PASS | PASS | N/A | FAIL (2) |
| business-inquiry | N/A | PASS | FAIL (1) | PASS | N/A | PASS | N/A | N/A | N/A | PASS | N/A |
| business-register | FAIL (2) | FAIL (1) | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | PASS |
| business-registration | N/A | N/A | N/A | FAIL (1) | N/A | N/A | FAIL (2) | PASS | PASS | N/A | N/A |
| business-review | N/A | N/A | PASS | PASS | PASS | N/A | N/A | PASS | PASS | N/A | N/A |
| classifieds | FAIL (2) | PASS | FAIL (1) | PASS | N/A | PASS | N/A | PASS | PASS | N/A | FAIL (1) |
| contact-form | FAIL (1) | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A |
| event-submission | N/A | N/A | FAIL (1) | PASS | N/A | N/A | PASS | N/A | FAIL (1) | N/A | N/A |
| forgot-password | PASS | FAIL (1) | N/A | N/A | N/A | N/A | N/A | N/A | N/A | PASS | N/A |
| healthcare | N/A | N/A | N/A | PASS | N/A | N/A | N/A | N/A | FAIL (1) | N/A | N/A |
| job-posting | FAIL (2) | PASS | FAIL (1) | PASS | N/A | FAIL (1) | PASS | PASS | PASS | N/A | PASS |
| llh-card | PASS | PASS | FAIL (1) | PASS | PASS | PASS | PASS | PASS | PASS | N/A | FAIL (2) |
| login | PASS | PASS | N/A | PASS | N/A | N/A | N/A | N/A | N/A | N/A | N/A |
| member-profile-edit | N/A | N/A | FAIL (1) | N/A | N/A | N/A | N/A | PASS | N/A | N/A | N/A |
| news | N/A | N/A | N/A | N/A | N/A | N/A | PASS | PASS | N/A | N/A | N/A |
| newsletter | FAIL (1) | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A |
| profile-complete | FAIL (2) | FAIL (1) | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | PASS |
| register | PASS | FAIL (1) | FAIL (1) | PASS | PASS | PASS | PASS | N/A | PASS | N/A | PASS |
| wishlist | PASS | N/A | N/A | FAIL (1) | N/A | N/A | N/A | N/A | PASS | N/A | N/A |

**Checks:** 73 pass · 35 fail · 0 skipped

### Failures
- **adm-group (c)** — too-long and script-tag input is rejected or neutralised: Error: script tag stored verbatim (not rejected, not stripped)
- **adm-group (e)** — submitting the same details twice gives a friendly message or is de-duplicated: Error: duplicate accepted: 3 identical rows, second call ok=true
- **adm-group (k)** — no Emirates ID field and a consent checkbox linking /privacy: Error: consent checkbox=0, /privacy link=2
- **adm-group (k)** — consent checkbox linking /privacy and no Emirates ID field: Error: consent checkbox=0, /privacy link=2
- **business-inquiry (c)** — bad email, huge message and script tags rejected or neutralised: Error: script stored verbatim
- **business-register (a)** — renders at desktop with labelled fields and no horizontal overflow: Error: unlabelled controls
- **business-register (a)** — renders at 390 with labelled fields and no horizontal overflow: Error: unlabelled controls
- **business-register (b)** — empty submit shows field errors (client side): Error: no visible validation evidence ({"alerts":0,"nativeInvalid":0})
- **business-registration (d)** — the live /business-register form has a working submit endpoint: Error: /api/business/register (the form's target) is missing
- **business-registration (g)** — admin approve actually publishes the business on the public directory: Error: approved business is still draft — it never appears publicly
- **business-registration (g)** — admin-imported businesses can be published from a mounted admin screen: Error: no "Publish" control on /admin/businesses
- **classifieds (c)** — bad phone, bad area, script tag and long text rejected or neutralised: Error: script stored verbatim
- **classifieds (a)** — renders at desktop with labelled fields and no horizontal overflow: Error: unlabelled controls
- **classifieds (a)** — renders at 390 with labelled fields and no horizontal overflow: Error: unlabelled controls
- **classifieds (k)** — consent checkbox linking /privacy and no Emirates ID field: Error: consent checkbox=0, /privacy link=1
- **contact-form (a)** — /contact offers a working contact form: Error: /contact has no form (mailto/tel links only)
- **event-submission (i)** — a public "submit an event" page exists for members: Error: /events/new is a 404 — members have no way to submit an event
- **event-submission (c)** — end before start, script tag and non-admin publish are rejected: Error: end date before start accepted
- **forgot-password (b)** — empty submit shows field errors (client side): Error: no visible validation evidence ({"alerts":0,"nativeInvalid":0})
- **healthcare (i)** — doctor and facility profile routes exist (links from /healthcare must not 404): Error: doctor profile route is a 404
- **job-posting (c)** — bad email/url, script tags and too-long text rejected or neutralised: Error: javascript: applyUrl accepted
- **job-posting (f)** — posting is rate limited (spam control): Error: no TOO_MANY_REQUESTS after 12 posts
- **job-posting (a)** — renders at desktop with labelled fields and no horizontal overflow: Error: unlabelled controls
- **job-posting (a)** — renders at 390 with labelled fields and no horizontal overflow: Error: unlabelled controls
- **llh-card (c)** — too-long and script-tag input is rejected or neutralised: Error: script tag stored verbatim (not rejected, not stripped)
- **llh-card (k)** — no Emirates ID field and a consent checkbox linking /privacy: Error: Emirates ID field still present
- **llh-card (k)** — consent checkbox linking /privacy and no Emirates ID field: Error: Emirates ID collected
- **member-profile-edit (c)** — phone/whatsapp on profile save are validated like registration (UAE format): Error: free-text phone accepted by updateOwnProfile
- **newsletter (a)** — a public newsletter subscribe form exists: Error: no public newsletter/subscribe form
- **profile-complete (a)** — renders at desktop with labelled fields and no horizontal overflow: Error: unlabelled controls
- **profile-complete (a)** — renders at 390 with labelled fields and no horizontal overflow: Error: unlabelled controls
- **profile-complete (b)** — empty submit shows field errors (client side): Error: no visible validation evidence ({"alerts":0,"nativeInvalid":0})
- **register (b)** — empty submit shows field errors (client side): Error: no visible validation evidence ({"alerts":0,"nativeInvalid":0})
- **register (c)** — phone formats 05X / +971 / 00971 accepted, junk rejected (server): Error: script stored verbatim
- **wishlist (d)** — adding a business to the wishlist works: Error: wishlist.add failed: 500 Cannot read properties of undefined (reading 'create')

Notes: "script stored verbatim" = value is saved unescaped; rendering is output-encoded so this is P3 unless a sink is unencoded. The healthcare directory (d) check passed in run 3 (earlier timeout was a test-harness artefact). Authorization (h) passed on every flow tested: non-admins/anonymous cannot list/update/delete leads, non-owners cannot edit or delete jobs, classifieds, news, businesses.

## Findings

### P1 — data loss, security, broken submit
1. **/business-register submits to a missing endpoint** (`/api/business/register`, 404): every business registration from the live form is lost. The full wizard (`business-register-form.tsx`) is unmounted.
2. **Admin "approve business" never publishes**: sets only `verification_status`; `status` stays `draft`. Admin-imported businesses stay draft and `/admin/businesses` has no Publish control; pending tab filters `unverified` vs `pending`.
3. **Client-chosen file extension** in `verification.submitRequest` (verification.ts:63) and `vault.uploadDocument` (vault.ts:105): arbitrary file types (e.g. .html/.svg) served from public `/uploads` → stored XSS / file hosting.
4. **Identity/licence documents and vault files are stored under public `/uploads`** (guessable-URL privacy exposure).
5. **Emirates ID still collected**: LLH form field, `llh_registrations.emirates_id_number` NOT NULL UNIQUE, `business_owners.emirates_id`, admin CSV (confirmed by CI, k). Removal requires your "delete Emirates ID data" go-ahead.
6. **Wishlist is entirely broken**: router uses nonexistent `db.wishlists` / `ctx.user`; every call 500s (CI d).

### P2 — wrong state, missing admin step, UX blocker
- No consent checkbox on adm-group, LLH card, classifieds (only a /privacy link) — PDPL consent not recorded.
- adm-group accepts duplicate submissions (3 identical rows); no friendly message.
- `jobs.create`: no rate limit, publishes immediately, accepts `javascript:` applyUrl; `bulkCreate` skips fraud checks.
- Events: `/events/new` is 404 (no member submission page); end-before-start accepted.
- `members.updateOwnProfile` accepts free-text phone/WhatsApp (registration validates UAE formats).
- Unlabelled controls on business-register, job-posting, classifieds, profile-complete (accessibility, screen readers).
- No inline validation errors: /register, /complete-profile, /business-register, /forgot-password (register submit stays disabled until captcha solved, no explanation).
- No public contact form and no newsletter subscribe form (mailto/tel only).
- No report/flag UI; no job-application backend.
- Unrate-limited AI endpoints; `checkEmailAvailability` enables account enumeration; SSRF risk via `pwa.subscribe` endpoint; REST admin routes bypass audit log; CSV export formula injection.
- Healthcare doctor/facility profile links 404 (H4 pending; known).

### P3 — polish
- Script/HTML tags stored verbatim in adm-group, LLH, business inquiry, classifieds, member name (output-encoded today; sanitise at input for defence in depth).
- Weak phone validation on several lead forms; no max-length on some free-text fields.

## FIX-PLAN (one PR each, WAIT POINT after each; proposed order)
1. **FIX-1 Business registration end-to-end**: mount a working submit (tRPC `registerBusiness`), draft→pending, admin approve sets `status='published'`, Publish control + import publish, pending-tab filter fix, labels + inline errors.
2. **FIX-2 Upload hardening**: server-derived extension from validated MIME/magic bytes, allow-list, private storage + signed access for ID/licence/vault docs.
3. **FIX-3 Wishlist repair** (correct table + session, tests).
4. **FIX-4 Consent + Emirates ID** (consent checkboxes recorded; ID removal report, then WAIT for "delete Emirates ID data").
5. **FIX-5 Listing abuse controls**: jobs rate limit + moderation + URL scheme allow-list, bulkCreate fraud checks, event date validation + `/events/new`, adm-group de-dupe, input sanitising/max lengths, phone validation in profile edits.
6. **FIX-6 Forms UX**: labels, inline validation errors, captcha hint, contact + newsletter forms, report buttons.
7. **FIX-7 Security P2**: AI endpoint rate limits, email-enumeration, pwa.subscribe SSRF, admin REST audit-log, CSV formula escaping.
Healthcare profile 404s are covered by H4; /restaurants by R2.

## Re-running
`gh workflow run audit-e2e.yml` (optionally `-f grep=<regex>`). The suite refuses non-local base URLs and databases; production is never touched.
