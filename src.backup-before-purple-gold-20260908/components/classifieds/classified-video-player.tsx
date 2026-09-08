// Classifieds Phase 7 — plain HTML5 <video>, no autoplay. `controls` with
// no `autoPlay` already means nothing plays until the visitor presses the
// native play button, which satisfies the brief's "require click to play"
// on its own — no custom overlay/play-button component needed.
export function ClassifiedVideoPlayer({ videoUrl }: { videoUrl: string }) {
  return (
    <video
      controls
      playsInline
      preload="metadata"
      className="aspect-video w-full rounded-lg bg-black"
    >
      <source src={videoUrl} />
      Your browser does not support embedded video.
    </video>
  );
}
