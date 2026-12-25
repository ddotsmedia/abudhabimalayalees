'use client';

import { useEffect, useState } from 'react';

const ITEMS = [
  'Passport, valid for the whole trip and the way back',
  'UAE residence visa is valid, and will be when you return',
  'Emirates ID',
  'Ticket, and web check-in done',
  'Bag weight checked against the ticket',
  'Medicine in its box, with the prescription',
  'Gold bills, and declaration if you carry more than the limit',
  'Cash declared on Afseh if it is more than AED 60,000',
  'Power bank and batteries in the hand bag, not in the big bag',
  'Leave approved by your employer',
  'Water, gas and AC switched off at home',
];
const KEY = 'adm-travel-checklist';

/** Ticks stay on this device only. */
export function TravelChecklist() {
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    // Read after the first render, so the server and the browser draw the same list. Blocked storage means an empty list.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); if (Array.isArray(v)) setDone(v.filter((x) => ITEMS.includes(x))); } catch { /* nothing saved */ }
  }, []);
  const save = (next: string[]) => {
    setDone(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* works until the page closes */ }
  };
  return (
    <section aria-labelledby="checklist-title" className="rounded-3xl border border-border bg-card p-5 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="checklist-title" className="font-heading text-2xl font-semibold">Checklist before you fly</h2>
          <p aria-live="polite" className="mt-1 text-text-secondary">{done.length} of {ITEMS.length} ready. Your ticks stay on this phone or computer.</p>
        </div>
        {done.length > 0 && <button type="button" onClick={() => save([])} className="min-h-11 font-semibold text-[#1f4fd8] underline">Start again</button>}
      </div>
      <ul className="mt-4 grid gap-x-6 sm:grid-cols-2">
        {ITEMS.map((item) => (
          <li key={item}>
            <label className="flex min-h-12 items-center gap-3 py-1.5">
              <input type="checkbox" checked={done.includes(item)} onChange={(e) => save(e.target.checked ? [...done, item] : done.filter((x) => x !== item))} className="size-5 shrink-0 accent-[#0b6b3a]" />
              <span className={done.includes(item) ? 'text-text-secondary line-through' : ''}>{item}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
