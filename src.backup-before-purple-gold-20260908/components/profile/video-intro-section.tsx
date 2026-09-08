'use client';

import Link from 'next/link';
import { Clapperboard } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';
import { VideoIntroPlayer } from '@/components/profile/video-intro-player';

// Profile Enhancement Phase 2.1 task 5's own "/profile shows video with
// play button" — display-only here; uploading/replacing/removing stays
// on /complete-profile's VideoIntroUpload (task 5's own separate
// "/complete-profile has 'Add Video Intro' button" placement), same
// division of labor as every other "manage on /complete-profile,
// display on /profile" field in this app (e.g. skills).
export function VideoIntroSection() {
  const { data: profile, isLoading } = trpc.members.getOwnProfile.useQuery();

  if (isLoading) return <Skeleton className="h-48 rounded-lg" />;
  if (!profile) return null;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-2">
        <Clapperboard className="size-5 text-gold" />
        <h2 className="font-heading text-lg font-semibold text-foreground">Video Intro</h2>
      </div>
      {profile.videoIntroUrl ? (
        <>
          <VideoIntroPlayer videoUrl={profile.videoIntroUrl} videoThumbnailUrl={profile.videoIntroThumbnailUrl} />
          <Link href="/complete-profile#video-intro" className="self-start text-sm text-gold-text underline">
            Replace or remove
          </Link>
        </>
      ) : (
        <p className="text-sm text-text-secondary">
          You haven&apos;t added a video intro yet.{' '}
          <Link href="/complete-profile#video-intro" className="text-gold-text underline">
            Add a 30-60 second intro
          </Link>{' '}
          so other members can see and hear you.
        </p>
      )}
    </div>
  );
}
