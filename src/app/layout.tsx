import type { Metadata } from 'next';
import { Playfair_Display, Inter } from 'next/font/google';
import { TRPCProvider } from '@/lib/trpc/client';
import { LocaleProvider } from '@/lib/i18n/context';
import { getServerLocale, dirForLocale } from '@/lib/i18n/server';
import { SkipToContentLink } from '@/components/skip-to-content-link';
import { ThemeProvider } from '@/components/theme-provider';
import { WebVitalsReporter } from '@/components/web-vitals-reporter';
import './globals.css';

const playfair = Playfair_Display({
  variable: '--font-playfair',
  subsets: ['latin'],
});

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Abu Dhabi Malayalees Community',
  description: 'Find everything Malayalees need in Abu Dhabi.',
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
      className={`${playfair.variable} ${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background">
        <ThemeProvider>
          <TRPCProvider>
            <LocaleProvider initialLocale={locale}>
              <SkipToContentLink />
              {children}
              <WebVitalsReporter />
            </LocaleProvider>
          </TRPCProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
