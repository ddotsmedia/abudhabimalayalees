// Profile Enhancement Phase 2.1 — plain HTML5 <video>, same "no
// autoplay, controls alone requires a click to play" shape as
// BusinessVideoPlayer (Registration Phase 6.3). Used on /profile (the
// owner's own settings page) and inside VideoIntroUpload's own preview
// — the public-facing autoplay-muted behavior task 5 asks for lives on
// the public directory page instead (VideoIntroAutoplayPlayer), not
// here: auto-blasting video on every visit to your OWN settings page
// would be poor UX, not what "like LinkedIn" actually means. See
// BLOCKERS.md.
export function VideoIntroPlayer({ videoUrl, videoThumbnailUrl }: { videoUrl: string; videoThumbnailUrl?: string | null }) {
  return (
    <video controls playsInline preload="metadata" poster={videoThumbnailUrl ?? undefined} className="aspect-video w-full rounded-lg bg-black">
      <source src={videoUrl} />
      Your browser does not support embedded video.
    </video>
  );
}
