import Link from 'next/link';
import Image from 'next/image';
import { UserRound } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';

export type SimilarProfileData = {
  id: string;
  name: string;
  photo: string | null;
  photoAltText: string | null;
  occupation: string | null;
  careerLevel: string | null;
  uaeArea: string | null;
  profileHandle: string | null;
  similarityScore: number;
};

// Profile Enhancement Phase 2.7 task 5 — "4-6 profile cards," but
// findSimilarProfiles returns up to 10 (task 4's own literal cap) since
// that procedure is meant to be reusable beyond this one section; this
// component itself applies the 4-6 display cap so the two limits don't
// have to be the same number. Same "sibling <h2>" landmark reasoning as
// MemberCard (SEO Phase 5.1) — a distinct section on the page, not a
// continuation of the profile card above it.
const DISPLAY_COUNT = 6;

export function SimilarProfilesSection({ profiles }: { profiles: SimilarProfileData[] }) {
  if (profiles.length === 0) return null;

  const shown = profiles.slice(0, DISPLAY_COUNT);

  return (
    <div className="mt-6 w-full rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">Similar Professionals</h2>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((profile) => (
          <SimilarProfileCard key={profile.id} profile={profile} />
        ))}
      </div>
    </div>
  );
}

function SimilarProfileCard({ profile }: { profile: SimilarProfileData }) {
  const href = profile.profileHandle ? `/${profile.profileHandle}` : `/directory/${profile.id}`;

  return (
    <Card className="rounded-lg shadow-sm ring-border">
      <CardContent className="flex flex-col items-center gap-2 py-5 text-center">
        <div className="relative flex size-14 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold">
          {profile.photo ? (
            <Image src={profile.photo} alt={profile.photoAltText || profile.name} fill sizes="56px" className="object-cover" />
          ) : (
            <UserRound className="size-6" strokeWidth={1.75} />
          )}
        </div>
        <div>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <h3 className="font-heading text-sm font-semibold text-foreground">{profile.name}</h3>
            {profile.careerLevel && (
              <span className="rounded-full bg-gold px-1.5 py-0.5 text-[0.6rem] font-medium text-gold-foreground">
                {CAREER_LEVEL_LABELS[profile.careerLevel as CareerLevel]}
              </span>
            )}
          </div>
          {profile.occupation && <p className="text-xs text-text-secondary">{profile.occupation}</p>}
        </div>
        <span className="rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 text-[0.65rem] font-medium text-foreground/90">
          {profile.similarityScore}% match
        </span>
        <Link href={href} className="inline-flex min-h-11 items-center text-xs font-medium text-gold hover:underline">
          View Profile
        </Link>
      </CardContent>
    </Card>
  );
}
