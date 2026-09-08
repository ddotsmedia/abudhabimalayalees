import Link from 'next/link';
import { Camera, MessageCircle, Share2, Video } from 'lucide-react';
import { Logo } from '@/components/logo';
import { getSetting } from '@/lib/settings';
// SEO Phase 7.5 — this literal now lives in schema.ts as
// `DEFAULT_ORGANIZATION_TAGLINE` (exported from there so the homepage's
// Organization JSON-LD and this footer share exactly one real fallback
// string, never two independently-maintained copies); imported back
// here under its original local name so this file's own render logic
// below is unchanged.
import { DEFAULT_ORGANIZATION_TAGLINE as DEFAULT_TAGLINE } from '@/lib/schema';

const COLUMNS = [
  {
    title: 'Explore',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Directory', href: '/directory' },
      { label: 'Events', href: '/events' },
      { label: 'News', href: '/news' },
    ],
  },
  {
    title: 'Community',
    links: [
      { label: 'About Us', href: '/about' },
      { label: 'Membership', href: '/membership' },
      { label: 'Advertise', href: '/advertise' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Service', href: '/terms' },
    ],
  },
  {
    // Expose Business Registration — real routes only: /business-register
    // is the self-service signup form (Registration Phase 3.1),
    // /business-directory the existing browse page, /jobs/new the real
    // job-posting form (confirmed in src/app/jobs/new/page.tsx) rather
    // than an invented "post a job from the business side" flow.
    title: 'Business',
    links: [
      { label: 'Register Your Business', href: '/business-register' },
      { label: 'Browse Businesses', href: '/business-directory' },
      { label: 'Post a Job', href: '/jobs/new' },
    ],
  },
];

const SOCIALS = [
  { label: 'Facebook', icon: Share2, href: '#' },
  { label: 'Instagram', icon: Camera, href: '#' },
  { label: 'Twitter', icon: MessageCircle, href: '#' },
  { label: 'YouTube', icon: Video, href: '#' },
];

// Admin Panel Upgrade — tagline/contact email/contact phone are now
// admin-editable (/admin/settings' "Site Config" section) rather than
// hardcoded here. Falls back to this file's own pre-existing copy when
// no override has been set, so every page using this component today
// renders identically until an admin actually changes something.
export async function SiteFooter() {
  const [tagline, contactEmail, contactPhone] = await Promise.all([
    getSetting('site_config:tagline'),
    getSetting('site_config:contact_email'),
    getSetting('site_config:contact_phone'),
  ]);

  return (
    <footer className="bg-card px-4 pt-12 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* Mobile-first: 1 block/row on the smallest screens, growing to
            fit the new 5th (Business) block only once there's room —
            was md:grid-cols-4 for exactly 4 blocks (logo/contact +
            Explore + Community + Legal); now 5. */}
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          <div className="flex flex-col gap-3">
            <Logo />
            <p className="max-w-xs text-sm text-text-secondary">{tagline ?? DEFAULT_TAGLINE}</p>
            {(contactEmail || contactPhone) && (
              <div className="flex flex-col gap-1 text-sm text-text-secondary">
                {contactEmail && <a href={`mailto:${contactEmail}`} className="hover:text-gold">{contactEmail}</a>}
                {contactPhone && <a href={`tel:${contactPhone}`} className="hover:text-gold">{contactPhone}</a>}
              </div>
            )}
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title} className="flex flex-col gap-2.5">
              <span className="text-sm font-semibold text-foreground">{col.title}</span>
              {col.links.map((link) => (
                // Issue #252 — footer renders on every page and its 10
                // links all sat in the viewport-prefetch default, so
                // scrolling (or even a tall viewport) fired a burst of
                // concurrent Next.js Link prefetch requests that twice
                // crashed headless Chromium outright on this shared VPS
                // (see e2e/account-lifecycle.spec.ts's own comment on
                // the same crash). Below-the-fold nav doesn't need
                // instant-navigation prefetch, so it's disabled here.
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  className="text-sm text-text-secondary transition-colors hover:text-gold"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          ))}
        </div>

        <div className="my-8 h-px bg-gold/30" />

        <div className="flex flex-col items-center gap-4 pb-8 sm:flex-row sm:justify-between">
          <p className="text-xs text-text-secondary">
            &copy; {new Date().getFullYear()} Abu Dhabi Malayalees Community. All rights reserved.
          </p>
          <div className="flex items-center gap-3">
            {SOCIALS.map(({ label, icon: Icon, href }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                // SEO Phase 6.2 task 4 -- was size-8 (32px), on every
                // page's footer.
                className="flex size-12 items-center justify-center rounded-full border border-border text-text-secondary transition-colors hover:border-gold hover:text-gold"
              >
                <Icon className="size-4" strokeWidth={1.75} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
