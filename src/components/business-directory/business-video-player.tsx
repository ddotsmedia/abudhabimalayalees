// Registration Phase 6.3 — plain HTML5 <video>, same "no autoplay,
// controls alone requires a click to play" shape as
// ClassifiedVideoPlayer (Classifieds Phase 7). Shared by the public
// /business-directory/[id] page and /business-settings/media's owner
// view, so both render identically.
export function BusinessVideoPlayer({
  videoUrl,
  videoTitle,
  videoDescription,
  videoThumbnailUrl,
}: {
  videoUrl: string;
  videoTitle?: string | null;
  videoDescription?: string | null;
  videoThumbnailUrl?: string | null;
}) {
  return (
    <div className="flex flex-col gap-2">
      <video
        controls
        playsInline
        preload="metadata"
        poster={videoThumbnailUrl ?? undefined}
        className="aspect-video w-full rounded-lg bg-black"
      >
        <source src={videoUrl} />
        Your browser does not support embedded video.
      </video>
      {videoTitle && <p className="font-medium text-foreground">{videoTitle}</p>}
      {videoDescription && <p className="text-sm text-text-secondary">{videoDescription}</p>}
    </div>
  );
}
