#!/usr/bin/env bash
# Runs on the Docker host as deploy; GOOGLE_ID/GOOGLE_SECRET are prepended by google-login.yml.
# Touches only the ADM app container and its own .env. Never prints a key.
set -u
umask 077
APP_DIR=${APP_DIR:-/opt/ADM}
cd "$APP_DIR" || exit 1
old=$(mktemp) && new=$(mktemp) || exit 1
trap 'rm -f "$old" "$new"' EXIT
cp .env "$old" || exit 1
{ grep -vE '^GOOGLE_CLIENT_(ID|SECRET)=' "$old" | sed -e '$a\'; printf 'GOOGLE_CLIENT_ID=%s\nGOOGLE_CLIENT_SECRET=%s\n' "$GOOGLE_ID" "$GOOGLE_SECRET"; } > "$new"
# every other setting must still be there before the file is replaced
want=$(grep -vcE '^GOOGLE_CLIENT_(ID|SECRET)=' "$old"); have=$(grep -vcE '^GOOGLE_CLIENT_(ID|SECRET)=' "$new")
[ "$want" -gt 0 ] && [ "$want" = "$have" ] || { echo "settings check failed; nothing changed"; exit 1; }

restart() {
  docker compose up -d --no-deps app >/dev/null 2>&1 || return 1
  for _ in $(seq 1 "${TRIES:-18}"); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3120/api/health)" = 200 ] && return 0
    sleep "${WAIT:-5}"
  done
  return 1
}
cat "$new" > .env # keeps the file's owner and permissions
if ! restart; then
  echo "site did not become healthy -> restoring the previous settings"
  cat "$old" > .env; restart && echo "restored"; exit 1
fi
origin=$(grep -E '^BETTER_AUTH_URL=' .env | tail -1 | cut -d= -f2- | tr -d "\"'\r")
res=$(curl -s -X POST -H "Origin: $origin" -H 'Content-Type: application/json' -d '{"provider":"google","callbackURL":"/"}' http://127.0.0.1:3120/api/auth/sign-in/social)
echo "$res" | grep -q 'accounts.google.com' || { echo "site is healthy, but Google sign-in did not start"; exit 1; }
echo "Google sign-in is on. Google must list this exact redirect address: ${origin%/}/api/auth/callback/google"
