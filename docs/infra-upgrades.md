# Infra major upgrades — PLAN ONLY (not executed)

Host: `/opt/ADM`, containers `adm-db` (`postgres:16-alpine`), `adm-redis` (`redis:7-alpine`). DB is ~14 MB, host disk 5% used, so both upgrades are fast; downtime is the real cost (est. 5–10 min each).

## PostgreSQL 16 → 18 (recommended) or 19
Latest majors: 19.0 (just released), 18.7 (mature, EOL 2030-11). Recommend **18** now, 19 after its first minors. Data directory format changes between majors → `pg_upgrade` or dump/restore into a **new volume**. We use dump/restore (DB is tiny, simplest, fully reversible).

1. Pre-checks: latest green `backup.yml` artifact; `pg_dump -Fc` fresh dump taken manually; confirm extensions used (`\dx`) exist in the target image; check release notes 17/18 for removed features (we use plain SQL via Drizzle).
2. Maintenance window: stop `adm-app` only (`docker compose stop app`); nginx keeps serving 502/maintenance page.
3. `docker exec adm-db pg_dump -Fc -U adm_user abudhabimalayalees > /opt/ADM/backups/pre-pg18.dump`; verify with `pg_restore --list`, sha256.
4. In `docker-compose.yml`: add service `db18` (`postgres:18-alpine`) with NEW volume `adm_pgdata18`, same env (user/db/password), healthcheck. Do NOT touch `adm_pgdata` (the old volume stays as rollback).
5. `pg_restore --no-owner -U adm_user -d abudhabimalayalees` into `db18`; compare row counts per table against the old DB and `SELECT count(*)` of key tables; run `node migrate.cjs` (must report 0 pending).
6. Point `DATABASE_URL` host at `db18` (service rename or env change in `/opt/ADM/.env`), `docker compose up -d app`; health 200; smoke test (/, directories, jobs, events, login, one admin page).
7. Keep old `adm-db` + volume stopped (not removed) for 7 days.

**Rollback:** `docker compose stop app`; restore `DATABASE_URL` to the old `adm-db` (volume untouched; data loss = writes since step 6, bounded by the maintenance window — if writes happened, dump from db18 and restore into old). Time to roll back: ~2 min.
**Also update:** `backup.yml` (`docker exec adm-db` → new container name if renamed; `postgres:16-alpine` used for `pg_restore --list` → matching major), `docs`/README.

## Redis 7 → 8.x (latest 8.12)
Redis is cache/queue state (BullMQ); losing it is tolerable, but jobs in flight would be lost.
1. Check licensing change: Redis 8 is RSALv2/SSPL/AGPLv3 tri-licensed (AGPL option available from 8.0); Valkey is a drop-in alternative if licensing matters — decision needed.
2. Check BullMQ/ioredis compatibility with 8 (both support it; verify `ioredis` 5.x notes).
3. Drain: wait for/inspect BullMQ queues empty (`LLEN`/BullMQ dashboard), or accept loss.
4. `BGSAVE`; copy `dump.rdb`/AOF from the `adm_redisdata` volume to `/opt/ADM/backups/`.
5. Change image to `redis:8-alpine` with the SAME volume (RDB is forward compatible 7→8); `docker compose up -d redis`; `redis-cli PING`, `INFO server`; app health + a queue job smoke test.

**Rollback:** image back to `redis:7-alpine`. RDB written by 8 may not load in 7 → restore the pre-upgrade `dump.rdb` copy (or start empty; data is cache/queues).

## Order and approval
Redis first (low risk), PostgreSQL second. Each is a separate approved change window; nothing here is executed until approved.
