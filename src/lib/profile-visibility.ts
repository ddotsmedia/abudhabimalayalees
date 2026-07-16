// Registration Phase 1.5 — shared profile-privacy logic. Pure functions,
// no server-only imports, so this is safe to use from both the members
// tRPC router and client components (e.g. a live visibility preview in
// the profile edit form).
import type { PROFILE_VISIBILITY_VALUES } from '@/server/db/schema/enums';

export type VisibilityTier = (typeof PROFILE_VISIBILITY_VALUES)[number];

// Least to most restrictive — canView()/effectiveFieldTier() below both
// depend on this exact ordering.
export const VISIBILITY_RANK: Record<VisibilityTier, number> = {
  public: 0,
  members_only: 1,
  private: 2,
};

export const VISIBILITY_TIER_LABELS: Record<VisibilityTier, string> = {
  public: 'Public',
  members_only: 'Members only',
  private: 'Private',
};

// The fields task 3's "Hide specific fields" checkboxes cover. `location`
// covers both `uaeArea` and `keralaDistrict` together — the directory
// list/detail views have only ever shown them as one combined location,
// never separately.
export type VisibilityField = 'email' | 'phone' | 'whatsapp' | 'location';
export type VisibilityRules = Partial<Record<VisibilityField, VisibilityTier>>;

// Contact fields default to "members only" even on an otherwise-public
// profile — this matches the pre-existing behavior from before this
// phase (`contactInfoVisible`, Phase 3 task 5: phone/email/whatsapp were
// already hidden from signed-out visitors unconditionally). `location`
// had no prior restriction, so it defaults to fully public. A member's
// own explicit rule always overrides this default, in either direction.
const FIELD_DEFAULT_TIER: Record<VisibilityField, VisibilityTier> = {
  email: 'members_only',
  phone: 'members_only',
  whatsapp: 'members_only',
  location: 'public',
};

export type Relationship = 'owner' | 'member' | 'anonymous';

const RELATIONSHIP_RANK: Record<Relationship, number> = {
  anonymous: 0,
  member: 1,
  owner: 2,
};

// No "connections/following" concept exists in this app yet (the legacy
// Mongo `Connection`/`Follow` collections were never ported — see the
// project's own schema-scope notes), so "relationship" per task 2 is
// just: is this the profile's own owner, any other signed-in member, or
// an anonymous visitor.
export function getRelationship(viewerUserId: string | null, targetUserId: string | null): Relationship {
  if (viewerUserId && targetUserId && viewerUserId === targetUserId) return 'owner';
  return viewerUserId ? 'member' : 'anonymous';
}

export function canView(tier: VisibilityTier, relationship: Relationship): boolean {
  return RELATIONSHIP_RANK[relationship] >= VISIBILITY_RANK[tier];
}

export function effectiveFieldTier(rules: VisibilityRules | null | undefined, field: VisibilityField): VisibilityTier {
  return rules?.[field] ?? FIELD_DEFAULT_TIER[field];
}
