'use client';

import { useState } from 'react';

/** For actions that cannot be undone by the same person: closed by default, and the word must be typed. */
export function ConfirmDelete({ title, warning, word, button, busy, onConfirm }: { title: string; warning: string; word: 'DELETE' | 'REMOVE'; button: string; busy: boolean; onConfirm: () => void }) {
  const [typed, setTyped] = useState('');
  return (
    <details className="rounded-xl border border-[#e4e8f1]" onToggle={() => setTyped('')}>
      <summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm text-[#475569]">{title}</summary>
      <div className="flex flex-col gap-3 px-4 pb-4">
        <p className="text-sm">{warning}</p>
        <label className="text-sm font-semibold">Type {word} to confirm
          <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" className="mt-1 min-h-11 w-full rounded-xl border border-[#cbd5e1] px-3 font-normal" />
        </label>
        <button type="button" disabled={busy || typed.trim().toUpperCase() !== word} onClick={onConfirm} className="min-h-11 rounded-xl bg-[#a11d1d] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#e2e8f0] disabled:text-[#64748b]">{button}</button>
      </div>
    </details>
  );
}
