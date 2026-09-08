import { Headset, MapPin, ShieldCheck, Sparkles, Users } from 'lucide-react';

const POINTS = [
  { icon: ShieldCheck, label: 'Verified Listings' },
  { icon: Users, label: 'Community-Run' },
  { icon: MapPin, label: 'Abu Dhabi Focused' },
  { icon: Sparkles, label: 'Free to Join' },
  { icon: Headset, label: 'Local Support' },
];

export function TrustStrip() {
  return (
    <section className="border-y border-border bg-gold/5 px-4 py-10 sm:px-6">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-5">
        {POINTS.map(({ icon: Icon, label }) => (
          <div key={label} className="flex flex-col items-center gap-2 text-center">
            <Icon className="size-6 text-gold" strokeWidth={1.75} />
            <span className="text-sm font-medium text-foreground">{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
