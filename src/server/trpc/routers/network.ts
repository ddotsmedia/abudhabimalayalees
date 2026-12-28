import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import { adminProcedure, createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { networkProfiles as profiles } from '@/server/db/schema';
import { NETWORK_AREAS, NETWORK_EXPERIENCE, NETWORK_INDUSTRIES } from '@/lib/network-options';
import { contactDetails } from '@/lib/ask-topics';
import { checkRateLimit } from '@/lib/rate-limit';
import { stripTags } from '@/lib/strip-tags';

const text = (min: number, max: number) => z.string().max(max + 1000).transform(stripTags).pipe(z.string().trim().min(min).max(max));
const input = z.object({
  displayName: text(2, 80), jobTitle: text(2, 100), skills: text(0, 300),
  industry: z.enum(NETWORK_INDUSTRIES), area: z.enum(NETWORK_AREAS), experience: z.enum(NETWORK_EXPERIENCE),
  lookingForWork: z.boolean(), hiring: z.boolean(), helpCv: z.boolean(), helpMentoring: z.boolean(), helpCareer: z.boolean(), visible: z.boolean(),
});
/** Only these are read by an admin. Changing a tick box does not need a new check. */
const CHECKED = ['displayName', 'jobTitle', 'skills'] as const;

export const networkRouter = createTRPCRouter({
  save: protectedProcedure.input(input).mutation(async ({ ctx, input: v }) => {
    if (contactDetails(CHECKED.map((k) => v[k]).join('\n'))) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Please remove phone numbers, email addresses and web addresses.' });
    const limit = await checkRateLimit(`network:user:${ctx.userId}`, 10, 24 * 60 * 60);
    if (!limit.allowed) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: 'Too many changes today. Please try again tomorrow.' });
    const [old] = await ctx.db.select().from(profiles).where(eq(profiles.userId, ctx.userId)).limit(1);
    const recheck = !old || old.status === 'rejected' || CHECKED.some((k) => old[k] !== v[k]);
    const row = { ...v, updatedAt: new Date(), ...(recheck ? { status: 'pending', note: null } : {}) };
    await ctx.db.insert(profiles).values({ ...row, userId: ctx.userId }).onConflictDoUpdate({ target: profiles.userId, set: row });
    return { pending: recheck || old?.status === 'pending' };
  }),
  remove: protectedProcedure.mutation(async ({ ctx }) => {
    await ctx.db.delete(profiles).where(eq(profiles.userId, ctx.userId));
    return { ok: true as const };
  }),
  /** Takes a profile out of the network. The member sees that it was removed and may send it again. */
  adminHide: adminProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input: { id } }) => {
    const [gone] = await ctx.db.update(profiles).set({ status: 'rejected', approvedAt: null, note: 'Removed by our team.', updatedAt: new Date() }).where(eq(profiles.id, id)).returning({ id: profiles.id });
    if (!gone) throw new TRPCError({ code: 'NOT_FOUND', message: 'Not found' });
    return { ok: true as const };
  }),
});
