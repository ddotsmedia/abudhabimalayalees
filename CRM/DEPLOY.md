# DEPLOY.md — Production Deployment

## Steps

1. git checkout main && git merge feat/crm-v2 && git push origin main
2. cd /opt/CRM && git pull origin main
3. pnpm install --frozen-lockfile
4. npx prisma migrate deploy
5. pnpm build && pm2 restart wa-crm-web --update-env

## Rollout

Day 1: FF_AUTO_LOGGING, FF_QUALITY_MONITOR
Day 2: FF_MCP_SERVER, FF_COEXISTENCE
Day 3+: FF_CALLING, FF_VOICE_AGENT, FF_DEAL_SCORING
