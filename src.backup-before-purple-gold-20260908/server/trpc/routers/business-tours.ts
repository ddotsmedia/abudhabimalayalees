import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, asc, eq } from 'drizzle-orm';
import { createTRPCRouter, protectedProcedure, publicProcedure } from '@/server/trpc/trpc';
import { businesses, businessTourScenes } from '@/server/db/schema';
import { uploadBuffer, deleteStoredFile } from '@/lib/storage';

const MAX_TOUR_SCENE_BYTES = 15 * 1024 * 1024; // 55M nginx client_max_body_size already covers this comfortably
const TOUR_SCENE_MIME_TO_EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const tourSceneImageInputSchema = z.object({
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  dataBase64: z.string().min(1),
});

// FEATURE: 360° Virtual Tours — real, owner-or-admin-managed panorama
// scenes (see business-tour-scenes.ts for full scoping rationale: the
// AI-generation and Google Maps publishing paths from the literal
// brief are not built, disclosed not faked). Ownership check mirrors
// businesses.ts's own established `business.ownerId !== ctx.userId`
// inline-check pattern exactly (not extracted into a shared helper —
// that file doesn't either), with an admin override (this app's admins
// already manage business content directly, e.g. admin.verifyBusiness).
export const businessToursRouter = createTRPCRouter({
  getScenes: publicProcedure.input(z.object({ businessId: z.string().uuid() })).query(async ({ ctx, input }) => {
    return ctx.db.select().from(businessTourScenes).where(eq(businessTourScenes.businessId, input.businessId)).orderBy(asc(businessTourScenes.sortOrder));
  }),

  addScene: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        image: tourSceneImageInputSchema,
        title: z.string().trim().max(255).optional(),
        description: z.string().trim().max(2000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId && ctx.session.user.role !== 'admin') {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });
      }

      const buffer = Buffer.from(input.image.dataBase64, 'base64');
      if (buffer.length === 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Image is empty' });
      if (buffer.length > MAX_TOUR_SCENE_BYTES) {
        throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Each panorama must be 15MB or smaller' });
      }
      const ext = TOUR_SCENE_MIME_TO_EXT[input.image.contentType];
      const imageUrl = await uploadBuffer(buffer, `tour-scenes/${randomUUID()}.${ext}`, input.image.contentType);

      const [existingCount] = await ctx.db.select({ id: businessTourScenes.id }).from(businessTourScenes).where(eq(businessTourScenes.businessId, input.businessId));

      const [row] = await ctx.db
        .insert(businessTourScenes)
        .values({
          businessId: input.businessId,
          imageUrl,
          title: input.title,
          description: input.description,
          sortOrder: existingCount ? 1 : 0,
        })
        .returning();
      return row;
    }),

  reorderScenes: protectedProcedure
    .input(z.object({ businessId: z.string().uuid(), sceneIds: z.array(z.string().uuid()) }))
    .mutation(async ({ ctx, input }) => {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (business.ownerId !== ctx.userId && ctx.session.user.role !== 'admin') {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });
      }
      await Promise.all(
        input.sceneIds.map((id, index) =>
          ctx.db.update(businessTourScenes).set({ sortOrder: index }).where(and(eq(businessTourScenes.id, id), eq(businessTourScenes.businessId, input.businessId)))
        )
      );
      return { success: true };
    }),

  deleteScene: protectedProcedure.input(z.object({ businessId: z.string().uuid(), sceneId: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
    if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
    if (business.ownerId !== ctx.userId && ctx.session.user.role !== 'admin') {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });
    }
    const [row] = await ctx.db
      .delete(businessTourScenes)
      .where(and(eq(businessTourScenes.id, input.sceneId), eq(businessTourScenes.businessId, input.businessId)))
      .returning({ imageUrl: businessTourScenes.imageUrl });
    if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Scene not found' });
    await deleteStoredFile(row.imageUrl).catch(() => {});
    return { success: true };
  }),
});
