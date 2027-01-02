'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

// Compare selection lives in this browser only (no account, nothing sent anywhere): up to 3 doctor slugs.
const KEY = 'hc_compare';
const EVT = 'hc-compare-change';
const MAX = 3;
let cache = '[]';
const read = () => {
  try { cache = localStorage.getItem(KEY) ?? '[]'; } catch { /* storage blocked: selection just won't persist */ }
  return cache;
};
const subscribe = (cb: () => void) => {
  window.addEventListener(EVT, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener('storage', cb); };
};
function useSelection(): string[] {
  const raw = useSyncExternalStore(subscribe, read, () => '[]');
  try { const v = JSON.parse(raw); return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, MAX) : []; } catch { return []; }
}
function write(list: string[]) {
  cache = JSON.stringify(list);
  try { localStorage.setItem(KEY, cache); } catch { /* ignore */ }
  window.dispatchEvent(new Event(EVT));
}

export function CompareToggle({ slug, name }: { slug: string; name: string }) {
  const sel = useSelection();
  const on = sel.includes(slug);
  const full = !on && sel.length >= MAX;
  return (
    <label className={`flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-[#cbd3e3] px-2 text-[13px] ${full ? 'opacity-50' : 'cursor-pointer'}`}>
      <input type="checkbox" checked={on} disabled={full} aria-label={`Compare ${name}`} className="size-4 accent-[#0b6e7a]"
        onChange={() => write(on ? sel.filter((s) => s !== slug) : [...sel, slug])} />
      Compare
    </label>
  );
}

export function CompareBar() {
  const sel = useSelection();
  if (sel.length === 0) return null;
  return (
    <div role="region" aria-label="Compare doctors" className="sticky bottom-[calc(1rem+var(--bottom-bar))] z-10 flex items-center gap-3 self-center rounded-full bg-v2-ink py-2.5 pl-5 pr-3 text-sm text-white shadow-[0_8px_24px_rgba(15,23,42,.25)]">
      <span>{sel.length} of {MAX} selected{sel.length < 2 ? ' · pick one more' : ''}</span>
      {sel.length >= 2 && <Link href={`/healthcare/compare?d=${sel.join(',')}`} className="inline-flex min-h-9 items-center rounded-full bg-white px-4 font-bold text-v2-ink">Compare</Link>}
      <button type="button" onClick={() => write([])} className="min-h-9 rounded-full px-3 text-[#c7d0e6] underline">Clear</button>
    </div>
  );
}

// "Nearest" needs the visitor's position; ask only when they choose it, and keep it in the URL (never stored).
export function NearestPrompt() {
  const router = useRouter();
  const sp = useSearchParams();
  const [msg, setMsg] = useState<string | null>(null);
  const sort = sp.get('sort');
  const has = sp.get('lat') && sp.get('lng');
  const ask = useCallback(() => {
    if (!navigator.geolocation) { setMsg('Your browser cannot share its location.'); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const q = new URLSearchParams(sp.toString());
        q.set('lat', pos.coords.latitude.toFixed(3)); q.set('lng', pos.coords.longitude.toFixed(3)); q.delete('page');
        router.push(`/healthcare?${q.toString()}`);
      },
      () => setMsg('Location is off, so results cannot be sorted by distance.'),
      { maximumAge: 600000, timeout: 8000 }
    );
  }, [router, sp]);
  useEffect(() => { setMsg(null); }, [sort]);
  if (sort !== 'nearest' || has) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl bg-v2-teal-tint px-4 py-3 text-sm text-[#1f3b42]">
      <span>{msg ?? 'Share your location to sort by distance. It is used only for this search.'}</span>
      <button type="button" onClick={ask} className="min-h-11 rounded-[10px] bg-v2-teal px-4 font-semibold text-white">Use my location</button>
    </div>
  );
}
