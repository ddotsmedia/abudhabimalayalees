'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { LLH_FAQ } from '@/content/llh-faq';

// LLH Privilege Card Registration — Modern UI Redesign task 2's own "FAQ
// section." No accordion primitive exists anywhere in this codebase yet
// (checked src/components/ui first) — a plain useState-toggle disclosure
// is a one-page need, not worth a new shared component/dependency for,
// same "don't add an abstraction for a single use" reasoning as this
// app's other one-off interactive bits (e.g. photo-crop-modal's plain
// canvas instead of a library).

export function LlhFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-card shadow-sm">
      {LLH_FAQ.map((item, i) => {
        const isOpen = openIndex === i;
        return (
          <div key={item.question}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : i)}
              className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
            >
              <span className="font-medium text-foreground">{item.question}</span>
              <ChevronDown className={`size-4 shrink-0 text-[#0b4da2] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {/* always in the page, so search engines can read the closed answers too */}
            <p hidden={!isOpen} className="px-5 pb-4 text-sm text-text-secondary">{item.answer}</p>
          </div>
        );
      })}
    </div>
  );
}
