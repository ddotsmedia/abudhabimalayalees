import Link from 'next/link';
import { MapPin, Star, UserRound } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';

type MemberCardData = {
  id: string;
  name: string;
  photo: string | null;
  photoAltText: string | null;
  careerLevel: string | null;
  uaeArea: string | null;
  occupation: string | null;
  isFeatured: boolean;
};

export function MemberCard({ member }: { member: MemberCardData }) {
  return (
    <Link href={`/directory/${member.id}`}>
      <Card className="rounded-lg shadow-sm ring-border transition-transform hover:-translate-y-0.5 hover:shadow-md">
        <CardContent className="flex flex-col items-center gap-3 py-6 text-center">
          <div className="relative">
            <div className="flex size-16 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold">
              {member.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={member.photo} alt={member.photoAltText || member.name} className="size-full object-cover" />
              ) : (
                <UserRound className="size-7" strokeWidth={1.75} />
              )}
            </div>
            {member.isFeatured && (
              <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-gold text-foreground">
                <Star className="size-3" fill="currentColor" strokeWidth={0} />
              </span>
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <p className="font-heading text-base font-semibold text-foreground">{member.name}</p>
              {member.careerLevel && (
                <span className="rounded-full bg-gold px-1.5 py-0.5 text-[0.65rem] font-medium text-foreground">
                  {CAREER_LEVEL_LABELS[member.careerLevel as CareerLevel]}
                </span>
              )}
            </div>
            {member.occupation && <p className="text-sm text-text-secondary">{member.occupation}</p>}
          </div>
          {member.uaeArea && (
            <span className="flex items-center gap-1 text-xs text-text-secondary">
              <MapPin className="size-3.5" />
              {member.uaeArea}
            </span>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
