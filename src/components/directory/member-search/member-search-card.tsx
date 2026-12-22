import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Star, UserRound } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';

type MemberSearchCardData = {
  id: string;
  name: string;
  photo: string | null;
  photoAltText: string | null;
  careerLevel: string | null;
  uaeArea: string | null;
  keralaDistrict: string | null;
  occupation: string | null;
  isFeatured: boolean;
  profileStrength: number;
  topSkills: { name: string; slug: string; proficiencyLevel: string | null }[];
};

// Hyper-Personalization Phase 3.2 -- a dedicated search-results card
// (photo/name/occupation/location/top-3-skills/strength bar, task 3's
// own literal list), distinct from directory/member-card.tsx's plainer
// browse card since this one needs two extra pieces of display data
// (topSkills, profileStrength) the main /directory grid never shows.
export function MemberSearchCard({ member }: { member: MemberSearchCardData }) {
  const location = [member.uaeArea, member.keralaDistrict].filter(Boolean).join(', ');
  const barColor = member.profileStrength >= 75 ? 'bg-success' : member.profileStrength >= 50 ? 'bg-blue-500' : 'bg-error';

  return (
    <Link href={`/directory/${member.id}`}>
      <Card className="h-full rounded-lg shadow-sm ring-border transition-transform hover:-translate-y-0.5 hover:shadow-md">
        <CardContent className="flex flex-col items-center gap-3 py-6 text-center">
          <div className="relative">
            <div className="relative flex size-16 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold">
              {member.photo ? (
                <Image src={member.photo} alt={member.photoAltText || member.name} fill sizes="64px" className="object-cover" />
              ) : (
                <UserRound className="size-7" strokeWidth={1.75} />
              )}
            </div>
            {member.isFeatured && (
              <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-gold text-gold-foreground">
                <Star className="size-3" fill="currentColor" strokeWidth={0} />
              </span>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <h2 className="font-heading text-base font-semibold text-gold-foreground">{member.name}</h2>
              {member.careerLevel && (
                <span className="rounded-full bg-gold px-1.5 py-0.5 text-[0.65rem] font-medium text-gold-foreground">
                  {CAREER_LEVEL_LABELS[member.careerLevel as CareerLevel]}
                </span>
              )}
            </div>
            {member.occupation && <p className="text-sm text-text-secondary">{member.occupation}</p>}
          </div>

          {location && (
            <span className="flex items-center gap-1 text-xs text-text-secondary">
              <MapPin className="size-3.5" />
              {location}
            </span>
          )}

          {member.topSkills.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1">
              {member.topSkills.map((s) => (
                <span key={s.slug} className="rounded-full bg-border/60 px-2 py-0.5 text-[0.65rem] text-text-secondary">
                  {s.name}
                </span>
              ))}
            </div>
          )}

          <div className="flex w-full flex-col gap-1">
            <div className="flex items-center justify-between text-[0.65rem] text-text-secondary">
              <span>Profile strength</span>
              <span>{member.profileStrength}%</span>
            </div>
            <div
              role="progressbar"
              aria-label="Profile strength"
              aria-valuenow={member.profileStrength}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1.5 w-full overflow-hidden rounded-full bg-border"
            >
              <div className={`h-full rounded-full ${barColor}`} style={{ width: `${member.profileStrength}%` }} />
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
