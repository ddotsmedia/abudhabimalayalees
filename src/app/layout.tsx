import type { Metadata, Viewport } from 'next';
import { AutoShrinkUploads } from '@/components/auto-shrink-uploads';
import { Toaster } from 'sonner';
import { Playfair_Display, Inter } from 'next/font/google';
import { TRPCProvider } from '@/lib/trpc/client';
import { LocaleProvider } from '@/lib/i18n/context';
import { getServerLocale, dirForLocale } from '@/lib/i18n/server';
import { SkipToContentLink } from '@/components/skip-to-content-link';
import { ThemeProvider } from '@/components/theme-provider';
import { WebVitalsReporter } from '@/components/web-vitals-reporter';
import { VisitCounter } from '@/components/visit-counter';
import { PwaInstallTracker } from '@/components/pwa/pwa-install-tracker';
import { getPageMetadata } from '@/lib/metadata';
import { getSetting } from '@/lib/settings';
import { verificationCode } from '@/lib/site-verification';
import { v2FontVars } from '@/components/v2/fonts';
import { SiteNoticeBar } from '@/components/site-notice-bar';
import './globals.css';

const playfair = Playfair_Display({
  variable: '--font-playfair',
  subsets: ['latin'],
});

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

// SEO Phase 1.1 task 4 — homepage metadata is static (no dynamic
// content on `/`, since it has no page.tsx-level override — this root
// layout's own metadata is what Next serves for it), so no
// `generateMetadata` is needed here, just this existing object refined
// through the same centralized getPageMetadata (real character-limit
// enforcement, real community content — no business name invented for
// what is a community homepage, not a business page).
// PWA & Rich Text Phase 3 — `manifest`/`icons` set once here, at the
// root layout, apply to every route by Next's own metadata inheritance
// (a child page's own `generateMetadata` would need to explicitly
// override them to lose them, and none does). `theme_color` lives in
// `viewport` below, not here — Next 13.4+ moved it out of the
// `Metadata` type entirely; setting it on `metadata` is a silent no-op
// in this Next version.
// The homepage's canonical and og:url are left out here and set in app/page.tsx. Every page without its own
// metadata inherits this object, so keeping them would tell search engines and link previews that those pages
// are copies of the homepage.
const siteMetadata = getPageMetadata({ pageType: 'homepage' });

const baseMetadata: Metadata = {
  ...siteMetadata,
  alternates: undefined,
  openGraph: { ...siteMetadata.openGraph, url: undefined },
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const read = (key: string) => getSetting(key).then(verificationCode, () => null);
  const [google, bing] = await Promise.all([read('site_config:google_verification'), read('site_config:bing_verification')]);
  return { ...baseMetadata, verification: { ...(google ? { google } : {}), ...(bing ? { other: { 'msvalidate.01': bing } } : {}) } };
}

// This app's real `--gold` brand token (#0066CC, see globals.css), not
// the brief's own literal `#0EA5A5` teal placeholder — same "use the
// real brand color" correction Registration Phase 6.2 made for the
// gold-not-teal call on the signature pad ink color.
export const viewport: Viewport = {
  themeColor: '#0066CC',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getServerLocale();

  return (
    <html
      lang={locale}
      dir={dirForLocale(locale)}
      data-ui="v2"
      className={`${playfair.variable} ${inter.variable} ${v2FontVars} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background">
        <ThemeProvider forcedTheme="light">
          <TRPCProvider>
            <LocaleProvider initialLocale={locale}>
              <link rel="alternate" type="application/rss+xml" title="Abudhabi Malayalees news and events" href="/feed.xml" />
              <SkipToContentLink />
              <SiteNoticeBar />
              <AutoShrinkUploads />
              <Toaster position="top-center" richColors />
              {children}
              <WebVitalsReporter />
              <VisitCounter />
              <PwaInstallTracker />
            </LocaleProvider>
          </TRPCProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
