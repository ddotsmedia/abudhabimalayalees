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
    question: 'LLH പ്രിവിലേജ് കാർഡിന് ആർക്കൊക്കെ അപേക്ഷിക്കാം?',
    answer: 'അബുദാബി റെസിഡൻസ് വിസയും സാധുവായ എമിറേറ്റ്സ് ഐഡിയും ഇൻഷുറൻസും ഉള്ള ഗ്രൂപ്പ് അംഗങ്ങൾക്ക് അപേക്ഷിക്കാം. അപേക്ഷയ്ക്ക് ഫീസില്ല.',
  },
  {
    question: 'എന്താണ് മെമ്പർഷിപ്പ് നമ്പർ?',
    answer: 'അബുദാബി മലയാളീസ് ഗ്രൂപ്പിലെ ഓരോ അംഗത്തിനും ADM-00012 പോലുള്ള ഒരു സൗജന്യ നമ്പർ ലഭിക്കും. കാർഡിന് അപേക്ഷിക്കാൻ ഈ നമ്പർ വേണം. നേരത്തെ രജിസ്റ്റർ ചെയ്തവരും നമ്പർ മറന്നുപോയവരും അതേ പേരും വാട്സ്ആപ്പ് നമ്പറും നൽകി ഗ്രൂപ്പ് രജിസ്ട്രേഷൻ ഫോം വീണ്ടും പൂരിപ്പിക്കുക. നിങ്ങളുടെ നമ്പർ കാണാം.',
  },
  {
    question: 'കാർഡിൽ എന്തൊക്കെ ഇളവുകൾ ലഭിക്കും?',
    answer: 'യുഎഇയിലെ പങ്കാളി ആശുപത്രികളിൽ LLH ആശുപത്രിയുടെ നയപ്രകാരമുള്ള ഇളവുകൾ ലഭിക്കും.',
  },
  {
    question: 'കൂടുതൽ വിവരങ്ങൾ എങ്ങനെ അറിയാം?',
    answer: 'അബുദാബി മലയാളീസ് അഡ്മിൻ ടീം പരിശോധിച്ച ശേഷം അപേക്ഷകൾ അംഗീകരിക്കും. അപേക്ഷിച്ച ശേഷം കൂടുതൽ വിവരങ്ങൾക്കായി ഞങ്ങളുടെ വാട്സ്ആപ്പ് ഗ്രൂപ്പിൽ ചേരുക.',
  },
  {
    question: 'കുടുംബാംഗങ്ങൾ ഓരോരുത്തരും അപേക്ഷിക്കണോ?',
    answer: 'വേണ്ട. ഒരു LLH പ്രിവിലേജ് കാർഡ് കുടുംബത്തിന് മുഴുവൻ ഉപയോഗിക്കാം. കുടുംബത്തിൽ ഒരാൾ മാത്രം അപേക്ഷിച്ചാൽ മതി.',
  },
  {
    question: 'നൽകിയ വിവരങ്ങളിൽ തെറ്റുണ്ടെങ്കിൽ എന്ത് ചെയ്യണം?',
    answer: 'രജിസ്റ്റർ ചെയ്ത വാട്സ്ആപ്പ് നമ്പർ സഹിതം വാട്സ്ആപ്പിൽ ഞങ്ങളെ ബന്ധപ്പെടുക. കാർഡ് നൽകുന്നതിന് മുമ്പ് വിവരങ്ങൾ തിരുത്താം.',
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
