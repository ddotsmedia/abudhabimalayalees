import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, adminProcedure } from '@/server/trpc/trpc';
import { siteSettings } from '@/server/db/schema';
import { setSetting } from '@/lib/settings';
import { SETTINGS_MANIFEST } from '@/lib/settings-manifest';
import { redis } from '@/lib/redis';
import { revalidatePath } from 'next/cache';

// Admin Panel Upgrade — /admin/settings. Every editable key is fixed
// (SETTINGS_MANIFEST), not an arbitrary-key editor, so `updateSetting`
// rejects any key not on that list rather than letting an admin create
// dead settings nothing reads.
export const adminSettingsRouter = createTRPCRouter({
  getAll: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.select({ key: siteSettings.key, value: siteSettings.value, updatedAt: siteSettings.updatedAt }).from(siteSettings);
    const overrides = new Map(rows.map((r) => [r.key, r]));

    return SETTINGS_MANIFEST.map((def) => {
      const override = overrides.get(def.key);
      return {
        ...def,
        value: override?.value ?? def.default,
        isOverridden: !!override,
        updatedAt: override?.updatedAt ?? null,
      };
    });
  }),

  updateSetting: adminProcedure.input(z.object({ key: z.string(), value: z.string().max(20000) })).mutation(async ({ ctx, input }) => {
    const def = SETTINGS_MANIFEST.find((d) => d.key === input.key);
    if (!def) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Unknown setting key.' });

    if (def.type === 'boolean' && input.value !== 'true' && input.value !== 'false') {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Boolean setting must be "true" or "false".' });
    }
    if (def.type === 'rate_limit') {
      try {
        const parsed = JSON.parse(input.value) as { limit?: unknown; windowSeconds?: unknown };
        if (typeof parsed.limit !== 'number' || parsed.limit <= 0 || typeof parsed.windowSeconds !== 'number' || parsed.windowSeconds <= 0) {
          throw new Error('invalid shape');
        }
      } catch {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Rate limit must be valid JSON: {"limit": number, "windowSeconds": number}.' });
      }
    }

    if (def.type === 'select' && !def.options?.some((o) => o.value === input.value)) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid option.' });
    }

    await setSetting(def.key, input.value, def.category, ctx.userId);
    if (def.key === 'site_config:ui_version') revalidatePath('/', 'layout');
    return { success: true };
  }),

  resetSetting: adminProcedure.input(z.object({ key: z.string() })).mutation(async ({ ctx, input }) => {
    const def = SETTINGS_MANIFEST.find((d) => d.key === input.key);
    if (!def) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Unknown setting key.' });

    await ctx.db.delete(siteSettings).where(eq(siteSettings.key, input.key));
    await redis.del(`site-setting:${input.key}`);
    if (def.key === 'site_config:ui_version') revalidatePath('/', 'layout');
    return { success: true };
  }),
});
