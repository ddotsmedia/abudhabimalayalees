#!/usr/bin/env bash
# Runs on the Docker host as deploy; GHCR_TOKEN/GHCR_USER/SHA/IMAGE are prepended by the workflow.
set -u
cd /opt/ADM
echo "$GHCR_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin >/dev/null 2>&1 || { echo "login failed"; exit 1; }
PREV=$(grep -E '^IMAGE_TAG=' .env | cut -d= -f2-)
[ -n "$PREV" ] && [ "$PREV" != latest ] && echo "$PREV" > .previous
sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$SHA/" .env
docker compose pull app >/dev/null 2>&1 || { echo "pull failed"; docker logout ghcr.io >/dev/null; exit 1; }
docker compose up -d --no-deps app >/dev/null 2>&1
# additive-only migrations, then health gate
# </dev/null: exec -T would otherwise swallow the rest of this script (it arrives on stdin via bash -s)
docker compose exec -T app node migrate.cjs </dev/null 2>&1 | tail -3
ok=0
for i in $(seq 1 18); do
  code=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3120/api/health || true)
  [ "$code" = 200 ] && ok=1 && break
  sleep 5
done
if [ "$ok" != 1 ]; then
  echo "health failed -> rollback"
  if [ -n "$PREV" ] && [ "$PREV" != latest ]; then
    sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$PREV/" .env
    docker compose up -d --no-deps app >/dev/null 2>&1
  fi
  docker logout ghcr.io >/dev/null; exit 1
fi
# keep only current + previous tag of THIS image (exact names, never prune)
for t in $(docker images "$IMAGE" --format '{{.Tag}}'); do
  [ "$t" = "$SHA" ] || [ "$t" = "$PREV" ] || [ "$t" = latest ] || docker rmi "$IMAGE:$t" >/dev/null 2>&1 || true
done
docker logout ghcr.io >/dev/null
echo "deployed $SHA"
