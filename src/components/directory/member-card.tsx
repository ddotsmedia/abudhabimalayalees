import { memo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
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

// SEO Phase 7.9 -- MemberCard is rendered up to 12 times per page (`PAGE_SIZE
// = 12` in the matching router) inside a browser component whose own
// raw search-input state (see the file this card is imported into)
// re-renders on every keystroke, before the 300ms debounce ever commits
// a new query. `MemberCard` takes only a plain data prop (no function
// props from its parent to go stale), so `memo` is a safe, real win
// here -- not a blanket "wrap everything" pass.
// `index` (optional) — Animations & Real-time Phase 1's card-grid
// stagger entrance, same pattern as BusinessCard right next to this in
// the directory. See that file's own comment for the full reasoning.
function MemberCardImpl({ member, index }: { member: MemberCardData; index?: number }) {
  const style = index !== undefined ? { animationDelay: `${Math.min(index, 8) * 40}ms` } : undefined;
  return (
    <Link href={`/directory/${member.id}`}>
      <Card
        style={style}
        className="rounded-lg shadow-sm ring-border transition-transform animate-in fade-in slide-in-from-bottom-2 fill-mode-backwards duration-300 hover:-translate-y-0.5 hover:shadow-md"
      >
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
              {/* SEO Phase 5.1 -- member name is real content, not decoration; a
                  card grid is a set of independent entries, so each name is its
                  own <h2> sibling to /directory's other h2 sections (Recommended,
                  Trending), not a <p>. */}
              <h2 className="font-heading text-base font-semibold text-foreground">{member.name}</h2>
              {member.careerLevel && (
                <span className="rounded-full bg-gold px-1.5 py-0.5 text-[0.65rem] font-medium text-gold-foreground">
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

export const MemberCard = memo(MemberCardImpl);
