'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

// LLH Privilege Card Registration — Modern UI Redesign task 2's own "FAQ
// section." No accordion primitive exists anywhere in this codebase yet
// (checked src/components/ui first) — a plain useState-toggle disclosure
// is a one-page need, not worth a new shared component/dependency for,
// same "don't add an abstraction for a single use" reasoning as this
// app's other one-off interactive bits (e.g. photo-crop-modal's plain
// canvas instead of a library).
const FAQ_ITEMS = [
  {
    question: 'Who is eligible for the LLH Privilege Card?',
    answer: 'Any Abu Dhabi resident visa holder with a valid Emirates ID and valid insurance can register. There is no fee to apply.',
  },
  {
    question: 'What is the membership number?',
    answer: 'Every Abudhabi Malayalees group member gets a free number, such as ADM-00012. You need it to apply for the card. If you registered before or lost your number, fill in the group registration form again with the same name and WhatsApp number, and it will show your number.',
  },
  {
    question: 'What discounts does the card offer?',
    answer: 'Discounts are applied as per LLH hospital policy across the partner hospital network in the UAE.',
  },
  {
    question: 'How will I get updates?',
    answer: 'Applications will be approved after verification by Abudhabi Malayalees admin team. Join our WhatsApp group after you register for further updates.',
  },
  {
    question: 'Do I need to register each family member separately?',
    answer: 'No — one LLH Privilege Card covers your entire family. Only one family member needs to complete this registration; there\'s no need to submit individual registrations for everyone.',
  },
  {
    question: 'What if I entered something incorrectly?',
    answer: 'Contact our community team on WhatsApp with your registered WhatsApp number and we\'ll help correct your details before the card is issued.',
  },
] as const;

export function LlhFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-card shadow-sm">
      {FAQ_ITEMS.map((item, i) => {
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
            {isOpen && <p className="px-5 pb-4 text-sm text-text-secondary">{item.answer}</p>}
          </div>
        );
      })}
    </div>
  );
}
