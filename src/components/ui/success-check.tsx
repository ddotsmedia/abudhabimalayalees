// Animations & Real-time Phase 1 — "success-checkmark animation." A
// small stroke-dasharray SVG draw-on (the `.animate-checkmark` keyframe
// in globals.css), for the existing "saved"/"submitted" confirmation
// moments this app already has — not a new confirmation UX, just an
// animated version of the checkmark those moments already imply.
export function SuccessCheck({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`animate-checkmark size-4 ${className ?? ''}`} aria-hidden="true">
      <path d="M4 12.5l5 5L20 6" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
