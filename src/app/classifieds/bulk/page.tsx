import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BulkUploadForm } from '@/components/classifieds/bulk-upload-form';

export const metadata: Metadata = { title: 'Bulk Upload Classifieds | Abu Dhabi Malayalees' };

export default function BulkUploadPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background px-4 py-12 sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Bulk Upload</h1>
          <p className="mt-1 mb-6 text-text-secondary">
            Post multiple classifieds at once from a CSV or JSON file. Listings expire automatically after 30 days, same as a single post.
          </p>
          <BulkUploadForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
