'use client';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { XIcon } from 'lucide-react';
import { DialogPortal, DialogBackdrop, DialogTitle } from '@/components/ui/dialog';

// Hyper-Personalization Phase 3.2 task 3's own literal "mobile: slide-out
// drawer" -- ui/dialog.tsx's shared DialogContent is a centered modal
// (fixed top-1/2 left-1/2 translate), so this is a dedicated variant
// built directly on the same @base-ui/react/dialog primitive with a
// side-anchored popup instead, rather than fighting DialogContent's
// hardcoded centering classes. Left-anchored to match this app's LTR
// default; RTL (Registration Phase 8.1's Arabic locale) isn't
// special-cased here since no other drawer/sheet precedent exists yet
// in this codebase to match against -- flagged as a follow-up, not
// silently "handled." See BLOCKERS.md.
export function MemberSearchFilterDrawer({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <DialogPrimitive.Popup className="fixed inset-y-0 left-0 z-50 h-full w-[85vw] max-w-xs overflow-y-auto bg-card p-5 shadow-xl duration-200 data-open:animate-in data-open:slide-in-from-left data-closed:animate-out data-closed:slide-out-to-left">
          <div className="mb-4 flex items-center justify-between">
            <DialogTitle>Filters</DialogTitle>
            <DialogPrimitive.Close
              aria-label="Close filters"
              className="rounded-full p-1.5 text-text-secondary hover:bg-border/60 hover:text-foreground"
            >
              <XIcon className="size-5" />
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Popup>
      </DialogPortal>
    </DialogPrimitive.Root>
  );
}
