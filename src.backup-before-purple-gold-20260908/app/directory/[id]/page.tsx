import { headers } from 'next/headers';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { Briefcase, Lock, MapPin, Phone, Star, UserRound } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { Button } from '@/components/ui/button';
import { getServerCaller } from '@/lib/trpc/server';
import { auth } from '@/lib/auth';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';
import { ShareProfileButton } from '@/components/directory/share-profile-button';
import { VerificationBadges } from '@/components/directory/verification-badges';
import { VerificationLevelBadge } from '@/components/directory/verification-level-badge';
import { CoverBanner } from '@/components/directory/cover-banner';
import { SocialLinksDisplay } from '@/components/directory/social-links-display';
import { ProfileQrButton } from '@/components/directory/profile-qr-button';
import { VideoIntroAutoplayPlayer } from '@/components/directory/video-intro-autoplay-player';
import { PersonalityBadge } from '@/components/directory/personality-badge';
import { TimelineSection } from '@/components/directory/timeline-section';
import { EarnedBadges } from '@/components/directory/earned-badges';
import { SimilarProfilesSection } from '@/components/directory/similar-profiles-section';
import { TrustScoreCard } from '@/components/directory/trust-score-card';
import { RichTextContent } from '@/components/editor/rich-text-content';
import { EndorsedSkillsSection } from '@/components/directory/endorsed-skills-section';
import { AchievementsSection } from '@/components/directory/achievements-section';
import { PresenceDot } from '@/components/directory/presence-dot';
import { LiveViewCount } from '@/components/directory/live-view-count';
import { getPageMetadata, resolveContentImage } from '@/lib/metadata';
import { buildPersonSchema, safeBuildSchema, toJsonLdScriptProps } from '@/lib/schema';
import { formatDate } from '@/lib/date-utils';

// SEO Phase 1.1 — thin wrapper over the centralized getPageMetadata;
// `restricted`/`bio`/`uaeArea` pass straight through the same
// applyVisibility gate `caller.members.getById` already enforces (see
// members.ts), so a private/members-only profile's real bio/area never
// reaches a public <meta> tag, same as this page's own rendering below.
//
// SEO Phase 1.2 — `member.photo` (the same real professional photo this
// page renders as the profile picture below, NOT the separate
// `coverImageUrl` banner field — see BLOCKERS.md) resolved once here via
// `resolveContentImage` (real `sharp`-read dimensions when the file is
// reachable, `null` dims otherwise, never fabricated); falls back to the
// shared generated 1200x630 image inside getPageMetadata when the member
// has no photo at all. `og:type` uses Next's real typed `'profile'`
// value — no override needed for this page, see metadata.ts's own
// og:type reconciliation comment.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const caller = await getServerCaller();
  const member = await caller.members.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!member) return getPageMetadata({ pageType: 'notFound', entityLabel: 'Profile' });

  const image = await resolveContentImage(member.photo);
  return getPageMetadata({
    pageType: 'member',
    name: member.name,
    restricted: member.restricted,
    occupation: member.occupation,
    company: member.company,
    careerLevel: member.careerLevel,
    bio: member.bio,
    uaeArea: member.uaeArea,
    path: `/directory/${id}`,
    image,
  });
}

export default async function MemberDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const requestHeaders = await headers();
  const [caller, session] = await Promise.all([getServerCaller(), auth.api.getSession({ headers: requestHeaders })]);

  const member = await caller.members.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });

  if (!member) notFound();
  const hasSession = !!session?.user;
  // Empty for a restricted profile the viewer can't see (getProfileSkills
  // itself enforces that gate) — no separate "restricted" branch needed
  // here the way bio/contact info have one, since an empty skills list
  // renders as nothing either way.
  const skills = member.restricted ? [] : await caller.members.getProfileSkills({ memberId: member.id });
  // Registration Phase 4.1 — badges key off `member.userId` (the linked
  // auth account), not the member row itself: email/phone/linkedin
  // verification lives on `user`/`account`, which `members` doesn't
  // duplicate. Empty for a member with no linked account (userId can be
  // null — see members.ts schema) and for a restricted profile the
  // viewer can't see, same reasoning as skills above.
  const badges = member.restricted || !member.userId ? [] : await caller.profile.getVerifications({ userId: member.userId });
  // Registration Phase 6.4 — same "empty for a restricted profile" gate
  // as skills/badges above; social links are identity-level display, not
  // gated by profile_visibility itself, but a restricted viewer shouldn't
  // see anything past the top-level card at all.
  const socialLinks = member.restricted ? [] : await caller.profile.getSocialLinks({ memberId: member.id });
  // Profile Enhancement Phase 2.4 — same "empty for a restricted
  // profile" gate as skills/badges/socialLinks above.
  const personalityProfile = member.restricted ? null : await caller.profile.getPersonalityProfile({ memberId: member.id });
  // Profile Enhancement Phase 2.5 — same "empty for a restricted
  // profile" gate as skills/badges/socialLinks/personalityProfile above.
  const timelineEntries = member.restricted ? [] : await caller.profile.getTimeline({ memberId: member.id });
  // Profile Enhancement Phase 2.6 — same "empty for a restricted
  // profile" gate as every other section above.
  const earnedBadges = member.restricted ? [] : await caller.profile.getBadges({ memberId: member.id });
  // Profile Enhancement Phase 2.7 — same "empty for a restricted
  // profile" gate as every other section above; findSimilarProfiles
  // itself already excludes non-public candidates, but the *viewer*
  // shouldn't see this section on a profile they can't otherwise view
  // either.
  const similarProfiles = member.restricted ? [] : await caller.members.findSimilarProfiles({ memberId: member.id });
  // Host, not a hardcoded domain — this app is still live-routed on
  // preview.abudhabimalayalees.com and an sslip.io host too (see
  // CLAUDE.md's own note on this, and classifieds/[id]/page.tsx for the
  // same pattern). Prefers the short /[handle] URL once claimed
  // (Registration Phase 2.4); falls back to this page's own /directory/id
  // URL for members who haven't claimed one yet.
  const host = requestHeaders.get('host') ?? 'abudhabimalayalees.com';
  const shareUrl = `https://${host}/${member.profileHandle ?? `directory/${member.id}`}`;

  // SEO Phase 7.5 — Person schema, honestly mirroring exactly what this
  // page itself renders, not a second independently-gated copy.
  // `member.phone`/`member.email`/`member.uaeArea` are already
  // per-field-visibility-gated to `null` by `applyVisibility`
  // (members.ts) before this page ever sees them, same as every other
  // real render on this page — never re-derived or bypassed here.
  // `bio`/`skills`/`socialLinks` reuse the exact same `!member.restricted`
  // gate (and, for skills/socialLinks, the exact same already-fetched
  // `[]` for a restricted profile) this page's own JSX already applies
  // just below — so a restricted profile's JSON-LD carries the same
  // reduced "name/photo/occupation only" shape the visible page does,
  // never more.
  const jsonLd = safeBuildSchema(() =>
    buildPersonSchema({
      name: member.name,
      photoUrl: member.photo,
      occupation: member.occupation,
      company: member.company,
      email: member.email,
      phone: member.phone,
      uaeArea: member.uaeArea,
      summary: member.restricted ? null : member.bio,
      skillNames: skills.map((s) => s.name),
      socialLinks: socialLinks.map((s) => ({ platform: s.platform, profileUrl: s.profileUrl })),
      profileUrl: shareUrl,
    })
  );

  return (
    <>
      <SiteHeader />
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(jsonLd)} />}
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
          <div className="flex items-center justify-between">
            <Link href="/directory" className="text-sm text-gold hover:underline">
              &larr; Back to directory
            </Link>
            <ProfileQrButton target={{ memberId: member.id }} label={member.name} />
          </div>

          <CoverBanner coverImageUrl={member.coverImageUrl} coverImageAttribution={member.coverImageAttribution} alt={`${member.name}'s cover photo`} />

          <div className="mt-4 flex flex-col items-center gap-4 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
            <div className="relative">
              <div className="relative flex size-24 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold">
                {member.photo ? (
                  // SEO Phase 6.1 task 2 -- when there's no cover photo,
                  // this is the real LCP candidate on this page (the
                  // gradient-only cover-banner fallback has no <Image> at
                  // all). `priority` only when there's no cover photo --
                  // marking two images priority on the same page would
                  // just compete for the same preload budget.
                  <Image
                    src={member.photo}
                    alt={member.photoAltText || member.name}
                    fill
                    sizes="96px"
                    priority={!member.coverImageUrl}
                    className="object-cover"
                  />
                ) : (
                  <UserRound className="size-10" strokeWidth={1.5} />
                )}
              </div>
              {member.isFeatured && (
                <span className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-gold text-foreground">
                  <Star className="size-3.5" fill="currentColor" strokeWidth={0} />
                </span>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <h1 className="font-heading text-2xl font-semibold text-foreground">{member.name}</h1>
                {member.careerLevel && (
                  <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-medium text-foreground">
                    {CAREER_LEVEL_LABELS[member.careerLevel as CareerLevel]}
                  </span>
                )}
                <VerificationLevelBadge level={member.verificationLevel} />
              </div>
              {member.occupation && (
                <p className="mt-1 flex items-center justify-center gap-1.5 text-text-secondary">
                  <Briefcase className="size-4" />
                  {member.occupation}
                  {member.company ? ` at ${member.company}` : ''}
                </p>
              )}
              <div className="mt-1.5 flex items-center justify-center gap-3">
                <PresenceDot kind="member" id={member.id} />
                <LiveViewCount kind="member" id={member.id} initialViews={member.views} />
              </div>
              {badges.length > 0 && (
                <div className="mt-2">
                  <VerificationBadges badges={badges} />
                </div>
              )}
              {personalityProfile && (
                <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                  <PersonalityBadge workStyle={personalityProfile.workStyle} communicationStyle={personalityProfile.communicationStyle} />
                </div>
              )}
              {earnedBadges.length > 0 && (
                <div className="mt-2">
                  <EarnedBadges badges={earnedBadges} />
                </div>
              )}
              <TrustScoreCard memberId={member.id} />
            </div>

            {!member.restricted && (
              <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-text-secondary">
                {member.uaeArea && (
                  <span className="flex items-center gap-1">
                    <MapPin className="size-4" />
                    {member.uaeArea}
                  </span>
                )}
                {member.keralaDistrict && <span>&middot; {member.keralaDistrict}</span>}
                {/* Top 5 Priority Technologies session -- `joinedYear`
                    (a free-text, self-reported "year I joined the
                    community" field) stays the primary line when a
                    member has filled it in; the real app-registration
                    `member.createdAt` (always present, never masked by
                    applyVisibility) is a genuine fallback for the many
                    members who never set it, using the new date-fns
                    `formatDate` util rather than a fresh
                    `toLocaleDateString` call. */}
                {member.joinedYear ? (
                  <span>&middot; Member since {member.joinedYear}</span>
                ) : (
                  member.createdAt && <span>&middot; Member since {formatDate(member.createdAt, 'MMM yyyy')}</span>
                )}
              </div>
            )}

            {/* SEO Phase 5.3 task 4 -- "/directory/[id] shows 'See all
                [category]' link." Members have no closed "category" enum
                the way businesses do; `uaeArea` is the closest real,
                already-filterable grouping (`members.list`'s own `area`
                input, now deep-linkable via `/directory?area=`, same
                `?skill=` precedent Phase 7.4 established). See
                BLOCKERS.md. */}
            {!member.restricted && member.uaeArea && (
              <Link
                href={`/directory?area=${encodeURIComponent(member.uaeArea)}`}
                className="text-sm font-medium text-gold hover:underline"
              >
                See all members in {member.uaeArea}
              </Link>
            )}

            {!member.restricted && member.bioHtml ? (
              <RichTextContent html={member.bioHtml} className="max-w-md text-sm text-foreground/90" />
            ) : (
              !member.restricted && member.bio && <p className="max-w-md text-sm text-foreground/90">{member.bio}</p>
            )}

            {!member.restricted && member.videoIntroUrl && (
              <VideoIntroAutoplayPlayer videoUrl={member.videoIntroUrl} videoThumbnailUrl={member.videoIntroThumbnailUrl} />
            )}

            {skills.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {skills.map((s) => (
                  <span
                    key={s.skillId}
                    className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-1 text-xs font-medium text-foreground/90"
                  >
                    {s.name}
                    {s.proficiencyLevel && <span className="text-text-secondary"> &middot; {s.proficiencyLevel}</span>}
                  </span>
                ))}
              </div>
            )}

            <ShareProfileButton url={shareUrl} />
            <SocialLinksDisplay links={socialLinks} />

            {!member.restricted && skills.length > 0 && (
              <EndorsedSkillsSection memberId={member.id} isOwnProfile={session?.user?.id === member.userId} memberSkillNames={skills.map((s) => s.name)} />
            )}

            {!member.restricted && <AchievementsSection memberId={member.id} limit={5} showViewAll />}

            <div className="w-full border-t border-border pt-4">
              {member.restricted ? (
                <div className="flex flex-col items-center gap-2 text-sm text-text-secondary">
                  <span className="flex items-center gap-1.5">
                    <Lock className="size-4" />
                    {member.restrictedReason === 'private'
                      ? 'This profile is private.'
                      : 'This profile is only visible to signed-in members.'}
                  </span>
                  {!hasSession && (
                    <Button render={<Link href={`/login?redirect=/directory/${member.id}`} />} className="bg-gold text-foreground hover:bg-gold/85">
                      Sign in
                    </Button>
                  )}
                </div>
              ) : member.contactInfoVisible ? (
                member.phone || member.email ? (
                  <div className="flex flex-col items-center gap-1 text-sm">
                    {member.phone && (
                      <span className="flex items-center gap-1.5 text-foreground">
                        <Phone className="size-4 text-gold" />
                        {member.phone}
                      </span>
                    )}
                    {member.email && <span className="text-text-secondary">{member.email}</span>}
                  </div>
                ) : (
                  <p className="text-sm text-text-secondary">No contact information on file.</p>
                )
              ) : (
                <div className="flex flex-col items-center gap-2 text-sm text-text-secondary">
                  <span className="flex items-center gap-1.5">
                    <Lock className="size-4" />
                    Sign in to view contact information
                  </span>
                  <Button render={<Link href={`/login?redirect=/directory/${member.id}`} />} className="bg-gold text-foreground hover:bg-gold/85">
                    Sign in
                  </Button>
                </div>
              )}
            </div>
          </div>

          {!member.restricted && <TimelineSection memberId={member.id} entries={timelineEntries} />}
          {!member.restricted && <SimilarProfilesSection profiles={similarProfiles} />}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
