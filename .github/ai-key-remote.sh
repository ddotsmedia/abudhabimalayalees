#!/usr/bin/env bash
# Runs on the Docker host as deploy; AI_KEY is prepended by ai-key.yml.
# Touches only the ADM app container and its own .env. Never prints a key.
set -u
umask 077
APP_DIR=${APP_DIR:-/opt/ADM}
cd "$APP_DIR" || exit 1
old=$(mktemp) && new=$(mktemp) || exit 1
trap 'rm -f "$old" "$new"' EXIT
cp .env "$old" || exit 1
{ grep -vE '^GROQ_API_KEY=' "$old" | sed -e '$a\'; printf 'GROQ_API_KEY=%s\n' "$AI_KEY"; } > "$new"
# every other setting must still be there before the file is replaced
want=$(grep -vcE '^GROQ_API_KEY=' "$old"); have=$(grep -vcE '^GROQ_API_KEY=' "$new")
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
echo "AI is on."
