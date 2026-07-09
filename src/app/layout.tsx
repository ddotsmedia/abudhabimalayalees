import type { Metadata } from 'next';
import { Playfair_Display, Inter } from 'next/font/google';
import { TRPCProvider } from '@/lib/trpc/client';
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background">
        <TRPCProvider>{children}</TRPCProvider>
      </body>
    </html>
  );
}
