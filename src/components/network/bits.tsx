import Link from 'next/link';

const TABS = [['/network', 'Members'], ['/network/mentors', 'Mentors'], ['/network/help', 'Help board'], ['/network/meetups', 'Meetups'], ['/network?saved=1', 'Saved'], ['/network/connections', 'My connections'], ['/network/profile', 'My profile']] as const;

export function NetworkTabs({ current, waiting = 0 }: { current: (typeof TABS)[number][1]; waiting?: number }) {
  return (
    <nav aria-label="Professional Network" className="flex flex-wrap gap-2">
      {TABS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={label === current ? 'page' : undefined} className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${label === current ? 'bg-[#0f766e] text-white' : 'border border-[#cbd5e1] bg-white text-[#0f172a]'}`}>
          {label}
          {label === 'My connections' && waiting > 0 && <span className="ml-2 rounded-full bg-[#a11d1d] px-2 text-xs text-white">{waiting}</span>}
        </Link>
      ))}
    </nav>
  );
}

export function Avatar({ image, name, size = 'size-24 text-3xl' }: { image: string | null; name: string; size?: string }) {
  return image ? (
    // eslint-disable-next-line @next/next/no-img-element -- members-only photo, must not go through the public image optimiser
    <img src={image} alt="" referrerPolicy="no-referrer" className={`${size} rounded-full border-4 border-white bg-white object-cover`} />
  ) : (
    <span aria-hidden="true" className={`${size} flex items-center justify-center rounded-full border-4 border-white bg-[#e3f4ef] font-bold text-[#115e59]`}>{name.charAt(0).toUpperCase()}</span>
  );
}

export const skillList = (skills: string) => skills.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean).slice(0, 8);
