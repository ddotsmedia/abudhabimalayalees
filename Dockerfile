# syntax=docker/dockerfile:1.7
# Multi-stage: deps -> builder -> runner (only runner ships)
FROM node:26-alpine AS base
RUN npm install -g pnpm@12.26.0 && apk add --no-cache libc6-compat
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

FROM base AS builder
ARG NEXT_PUBLIC_APP_URL=https://abudhabimalayalees.com
ARG NEXT_PUBLIC_ALGOLIA_APP_ID
ARG NEXT_PUBLIC_ALGOLIA_SEARCH_API_KEY
ARG NEXT_PUBLIC_GA_MEASUREMENT_ID
ARG NEXT_PUBLIC_HCAPTCHA_SITE_KEY
ARG NEXT_PUBLIC_MAPBOX_TOKEN
ARG NEXT_PUBLIC_VAPID_PUBLIC_KEY
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    NEXT_PUBLIC_ALGOLIA_APP_ID=$NEXT_PUBLIC_ALGOLIA_APP_ID \
    NEXT_PUBLIC_ALGOLIA_SEARCH_API_KEY=$NEXT_PUBLIC_ALGOLIA_SEARCH_API_KEY \
    NEXT_PUBLIC_GA_MEASUREMENT_ID=$NEXT_PUBLIC_GA_MEASUREMENT_ID \
    NEXT_PUBLIC_HCAPTCHA_SITE_KEY=$NEXT_PUBLIC_HCAPTCHA_SITE_KEY \
    NEXT_PUBLIC_MAPBOX_TOKEN=$NEXT_PUBLIC_MAPBOX_TOKEN \
    NEXT_PUBLIC_VAPID_PUBLIC_KEY=$NEXT_PUBLIC_VAPID_PUBLIC_KEY \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Build-time placeholders only (module-level env checks); real values come from runtime .env
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build \
    REDIS_URL=redis://localhost:6379 \
    BETTER_AUTH_SECRET=build-time-placeholder-secret-not-used \
    BETTER_AUTH_URL=https://abudhabimalayalees.com \
    pnpm build \
 && ESB=$(ls node_modules/.pnpm/esbuild@*/node_modules/esbuild/bin/esbuild | head -1) \
 && $ESB src/server/db/migrate.ts --bundle --platform=node --format=cjs --outfile=migrate.cjs \
 && $ESB src/server/db/migrate-private-uploads.ts --bundle --platform=node --format=cjs --alias:@=./src --external:sharp --outfile=migrate-private.cjs \
 && rm -f .next/standalone/src/server/db/migrations/meta/*_snapshot.json \
 && for d in .next/standalone/node_modules/.pnpm/@img+sharp-libvips-linuxmusl-x64@*; do \
      n=$(basename "$d"); \
      cp -rL "node_modules/.pnpm/$n/node_modules/@img/sharp-libvips-linuxmusl-x64/." "$d/node_modules/@img/sharp-libvips-linuxmusl-x64/"; \
    done \
 && mkdir -p /mig && cp -r src/server/db/migrations/. /mig/ && rm -f /mig/meta/*_snapshot.json

# Runner: plain alpine + only the node binary (drops npm/yarn from the base image)
FROM alpine:3.22 AS runner
RUN apk add --no-cache libstdc++ libatomic && adduser -D -u 1000 node
COPY --from=base /usr/local/bin/node /usr/local/bin/node
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/migrate.cjs ./migrate.cjs
COPY --from=builder --chown=node:node /app/migrate-private.cjs ./migrate-private.cjs
COPY --from=builder --chown=node:node /mig ./src/server/db/migrations
RUN mkdir -p public/uploads private-uploads && chown node:node public/uploads private-uploads
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
