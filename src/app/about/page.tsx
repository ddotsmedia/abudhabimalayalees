import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { V2About } from '@/components/v2/v2-about';

export const metadata = pageMetadata({
  title: 'About Us',
  description: 'Abu Dhabi Malayalees is a free community website for Malayalees in Abu Dhabi. What we do, how to join, and answers to common questions.',
  path: '/about',
});

export default async function AboutPage() {
  return (
    <>
      <SiteHeader />
      <V2About />
      <SiteFooter />
    </>
  );
}
