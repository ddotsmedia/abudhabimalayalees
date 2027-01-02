'use client';

import Link from 'next/link';
import { Video } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BusinessVideoPlayer } from '@/components/business-directory/business-video-player';

type MyBusiness = {
  id: string;
  name: string;
  videoUrl: string | null;
  videoTitle: string | null;
  videoDescription: string | null;
  videoThumbnailUrl: string | null;
};

// Registration Phase 6.3 task 3 — "/business-settings/media shows video
// player + remove button." Deliberately view/remove only, no upload
// control here — uploading lives on /business-register (task 3's other
// listed location), alongside the rest of that business's setup fields;
// this page is a lean review/management surface, not a second way to
// upload the same field. See BLOCKERS.md.
export function BusinessVideoManager() {
  const utils = trpc.useUtils();
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();
  const removeVideo = trpc.businesses.removeVideo.useMutation({
    onSuccess: () => utils.businesses.getMyBusinesses.invalidate(),
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-48 rounded-lg" />
      </div>
    );
  }

  const businesses = (myBusinesses as MyBusiness[] | undefined) ?? [];

  if (businesses.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <Video className="size-8 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">You don&apos;t have any registered businesses yet.</p>
        <Button render={<Link href="/business-register" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
          Register a business
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {businesses.map((business) => (
        <div key={business.id} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>
          {business.videoUrl ? (
            <>
              <BusinessVideoPlayer
                videoUrl={business.videoUrl}
                videoTitle={business.videoTitle}
                videoDescription={business.videoDescription}
                videoThumbnailUrl={business.videoThumbnailUrl}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => removeVideo.mutate({ businessId: business.id })}
                disabled={removeVideo.isPending}
                className="self-start"
              >
                {removeVideo.isPending ? 'Removing...' : 'Remove video'}
              </Button>
            </>
          ) : (
            <p className="text-sm text-text-secondary">
              No video uploaded yet.{' '}
              <Link href="/business-register" className="text-gold hover:underline">
                Add one from your business page
              </Link>
              .
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
