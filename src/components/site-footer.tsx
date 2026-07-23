import Link from 'next/link';
import { Camera, MessageCircle, Share2, Video } from 'lucide-react';
import { Logo } from '@/components/logo';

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
];

const SOCIALS = [
  { label: 'Facebook', icon: Share2, href: '#' },
  { label: 'Instagram', icon: Camera, href: '#' },
  { label: 'Twitter', icon: MessageCircle, href: '#' },
  { label: 'YouTube', icon: Video, href: '#' },
];

export function SiteFooter() {
  return (
    <footer className="bg-card px-4 pt-12 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
          <div className="flex flex-col gap-3">
            <Logo />
            <p className="max-w-xs text-sm text-text-secondary">
              A trusted directory and community hub for Malayalees living in Abu Dhabi.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title} className="flex flex-col gap-2.5">
              <span className="text-sm font-semibold text-foreground">{col.title}</span>
              {col.links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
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
