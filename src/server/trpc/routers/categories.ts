import { z } from 'zod';
import { asc, eq } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import { productCategories } from '@/server/db/schema';

// Business Directory Phase 10.2 — a genuinely new dedicated router, same
// precedent as `quotes`/`booking` (Business Directory Phase 9.2/2.3):
// no `categories` namespace exists anywhere in root.ts. Backs the new
// hierarchical (Level 1/2/3) product category taxonomy seeded directly
// in migration 0056 (see that file's own header comment, and
// BLOCKERS.md #157, for the "reference data via migration INSERT, not
// `pnpm db:seed`" reconciliation).

export type CategoryNode = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  iconUrl: string | null;
  level: number;
  children: CategoryNode[];
};

export const categoriesRouter = createTRPCRouter({
  // Task 2's "categories.getHierarchy (public, returns tree
  // structure)." Fetches every row in one query (170 seeded rows is a
  // trivial payload — no pagination concept anywhere else in this
  // schema's own reference-data tables either, e.g. `certifications`'s
  // own category list) and assembles the 3-level tree in memory rather
  // than three separate round trips or a recursive CTE — simplest
  // correct approach for a table this size that never changes at
  // request time.
  getHierarchy: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        id: productCategories.id,
        name: productCategories.name,
        slug: productCategories.slug,
        description: productCategories.description,
        iconUrl: productCategories.iconUrl,
        level: productCategories.level,
        parentId: productCategories.parentId,
      })
      .from(productCategories)
      .orderBy(asc(productCategories.level), asc(productCategories.name));

    const nodeById = new Map<string, CategoryNode>();
    for (const row of rows) {
      nodeById.set(row.id, {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        iconUrl: row.iconUrl,
        level: row.level,
        children: [],
      });
    }
    const roots: CategoryNode[] = [];
    for (const row of rows) {
      const node = nodeById.get(row.id)!;
      if (row.parentId) {
        const parent = nodeById.get(row.parentId);
        // A parent missing from `nodeById` would mean a dangling
        // parent_id — impossible given the FK constraint, but this
        // guard keeps a partially-seeded/edge-case row from silently
        // vanishing instead of crashing the whole tree assembly.
        if (parent) parent.children.push(node);
        else roots.push(node);
      } else {
        roots.push(node);
      }
    }
    return roots;
  }),

  // Task 2's "categories.getCategoriesByLevel (takes level, returns
  // leaf categories for product assignment)." Every Level 1/2 node in
  // this phase's own seeded taxonomy always has at least one child (10
  // Level 1 rows each with exactly 4 Level 2 children, each of those
  // with exactly 3 Level 3 children — confirmed directly against the
  // seeded data, see this phase's own verification notes) — so "level:
  // 3 returns leaf categories" is a safe invariant for this taxonomy
  // as built, and `addProduct`/`updateProduct` (businesses.ts) only
  // ever accept a Level 3 `categoryId`. A plain `WHERE level = ?`
  // query, not special-cased "childless Level 1/2 node" leaf detection
  // — there is no such node in this seed, and this table has no
  // add/edit UI this phase that could introduce one.
  getCategoriesByLevel: publicProcedure
    .input(z.object({ level: z.union([z.literal(1), z.literal(2), z.literal(3)]) }))
    .query(async ({ ctx, input }) => {
      return ctx.db
        .select({
          id: productCategories.id,
          name: productCategories.name,
          slug: productCategories.slug,
          description: productCategories.description,
          iconUrl: productCategories.iconUrl,
          level: productCategories.level,
          parentId: productCategories.parentId,
        })
        .from(productCategories)
        .where(eq(productCategories.level, input.level))
        .orderBy(asc(productCategories.name));
    }),

  // Unbriefed but necessary — task 4's `/categories/[slug]` needs to
  // resolve a slug to a category (name/breadcrumb) and, separately,
  // collect every descendant id (see below) to aggregate products.
  // Public, same posture as `getHierarchy`/`getCategoriesByLevel`.
  getBySlug: publicProcedure
    .input(z.object({ slug: z.string().trim().min(1).max(160) }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db.select().from(productCategories).where(eq(productCategories.slug, input.slug)).limit(1);
      return row ?? null;
    }),

  // Unbriefed but necessary — task 4's own "resolve the slug ...
  // recursively collect all descendant category IDs (including
  // itself)" requirement, extracted into its own procedure rather than
  // inlined in the `/categories/[slug]` page so the same descendant-
  // collection logic (walking the whole tree once, same approach as
  // `getHierarchy`) isn't duplicated if another surface ever needs it.
  // Returns `[]` for an unknown slug rather than throwing — the page
  // itself decides whether that's a 404.
  getDescendantIds: publicProcedure
    .input(z.object({ slug: z.string().trim().min(1).max(160) }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db
        .select({ id: productCategories.id, slug: productCategories.slug, parentId: productCategories.parentId })
        .from(productCategories);
      const target = rows.find((r) => r.slug === input.slug);
      if (!target) return [];

      const childrenByParent = new Map<string, string[]>();
      for (const r of rows) {
        if (!r.parentId) continue;
        const list = childrenByParent.get(r.parentId) ?? [];
        list.push(r.id);
        childrenByParent.set(r.parentId, list);
      }

      const collected: string[] = [];
      const stack = [target.id];
      while (stack.length > 0) {
        const id = stack.pop()!;
        collected.push(id);
        for (const childId of childrenByParent.get(id) ?? []) stack.push(childId);
      }
      return collected;
    }),

  // Unbriefed but necessary — task 4's own `/categories/[slug]` needs
  // the resolved category itself, its breadcrumb (ancestor chain, top
  // -> self), its direct children (task 4's own "subcategory links"),
  // and every descendant id (for the product aggregation) all at once.
  // Consolidated into one round trip rather than the page separately
  // calling `getBySlug` + `getHierarchy` + `getDescendantIds` — those
  // three stay as their own independent procedures above (each a real,
  // separately useful capability — e.g. `getDescendantIds` is exactly
  // what this phase's own verification script exercises directly), but
  // the page itself only ever needs this one combined shape. Returns
  // `null` for an unknown slug — the page decides whether that's a 404.
  getCategoryPage: publicProcedure
    .input(z.object({ slug: z.string().trim().min(1).max(160) }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db.select().from(productCategories);
      const target = rows.find((r) => r.slug === input.slug);
      if (!target) return null;

      const byId = new Map(rows.map((r) => [r.id, r]));
      const childrenByParent = new Map<string, typeof rows>();
      for (const r of rows) {
        if (!r.parentId) continue;
        const list = childrenByParent.get(r.parentId) ?? [];
        list.push(r);
        childrenByParent.set(r.parentId, list);
      }

      const breadcrumb: (typeof rows)[number][] = [];
      let cursor = target.parentId ? byId.get(target.parentId) : undefined;
      while (cursor) {
        breadcrumb.unshift(cursor);
        cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
      }

      const descendantIds: string[] = [];
      const stack = [target.id];
      while (stack.length > 0) {
        const id = stack.pop()!;
        descendantIds.push(id);
        for (const child of childrenByParent.get(id) ?? []) stack.push(child.id);
      }

      return {
        category: target,
        breadcrumb,
        children: (childrenByParent.get(target.id) ?? []).sort((a, b) => a.name.localeCompare(b.name)),
        descendantIds,
      };
    }),
});
