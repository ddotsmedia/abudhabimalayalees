'use client';

import { useRef, useState } from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';

// Profile Enhancement Phase 2.1 task 5 — "autoplay on mute when viewing
// profile," the actual LinkedIn-style behavior the task's own framing
// names. Implemented on the PUBLIC directory page
// (/directory/[id], a visitor viewing someone else's profile), not on
// /profile (that route in this app is exclusively the owner's own
// self-edit page — see BLOCKERS.md for why autoplaying muted video on
// your own settings page every time you open it isn't what "like
// LinkedIn" means; that page gets the plain click-to-play
// VideoIntroPlayer instead). `muted` is required for `autoPlay` to be
// honored by any browser at all; a manual play button covers the real
// case where autoplay is still blocked (e.g. data-saver mode), and a
// mute toggle lets a visitor opt into audio.
export function VideoIntroAutoplayPlayer({ videoUrl, videoThumbnailUrl }: { videoUrl: string; videoThumbnailUrl?: string | null }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  return (
    <div className="relative aspect-video w-full max-w-md overflow-hidden rounded-lg bg-black">
      <video
        ref={videoRef}
        autoPlay
        muted={muted}
        loop
        playsInline
        preload="metadata"
        poster={videoThumbnailUrl ?? undefined}
        className="size-full object-cover"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        <source src={videoUrl} />
      </video>

      {!playing && (
        <button
          type="button"
          aria-label="Play video"
          onClick={() => videoRef.current?.play()}
          className="absolute inset-0 flex items-center justify-center bg-black/30 text-white transition-colors hover:bg-black/40"
        >
          <Play className="size-10" fill="currentColor" />
        </button>
      )}

      <button
        type="button"
        aria-label={muted ? 'Unmute video' : 'Mute video'}
        onClick={() => setMuted((m) => !m)}
        className="absolute bottom-2 right-2 flex size-8 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
      >
        {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
      </button>
    </div>
  );
}
