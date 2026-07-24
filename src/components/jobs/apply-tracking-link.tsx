'use client';

import type { ReactNode } from 'react';
import { trpc } from '@/lib/trpc/client';

// Profile Enhancement Phase 1.5 — the job detail page is a Server
// Component with plain `<a>`/`mailto:` links (no JS involved at all
// before this phase, confirmed by reading /jobs/[id]/page.tsx). This is
// the minimal client wrapper needed to fire a fire-and-forget
// trackApplyClick call without turning the whole page into a Client
// Component or blocking/altering the existing navigation in any way —
// the mutation is not awaited and its result is ignored; a tracking
// failure must never stop a real applicant from reaching the job.
export function ApplyTrackingLink({
  jobId,
  href,
  target,
  rel,
  className,
  children,
}: {
  jobId: string;
  href: string;
  target?: string;
  rel?: string;
  className?: string;
  // Optional here even though it's always present at runtime — Base
  // UI's `render` prop clones this element and injects the Button's own
  // children via cloneElement, same as the plain `<a>`/`<Link>` this
  // replaced; TS type-checks the JSX literal as written, which never
  // passes children explicitly, so a required prop would fail here the
  // same way it never needed to for a native `<a>`.
  children?: ReactNode;
}) {
  const trackClick = trpc.jobs.trackApplyClick.useMutation();

  return (
    <a href={href} target={target} rel={rel} className={className} onClick={() => trackClick.mutate({ jobId })}>
      {children}
    </a>
  );
}
