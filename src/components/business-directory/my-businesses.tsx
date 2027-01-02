'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { normalizeUaeMobile } from '@/lib/uae-phone';
import { trpc } from '@/lib/trpc/client';

// Listings made before the number was required can add it here.
function WhatsappEditor({ id, name, current }: { id: string; name: string; current: string | null }) {
  const [value, setValue] = useState(current ?? '');
  const [invalid, setInvalid] = useState(false);
  const utils = trpc.useUtils();
  const save = trpc.businesses.updateMyBusiness.useMutation({ onSuccess: () => utils.businesses.getMyBusinesses.invalidate() });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const number = normalizeUaeMobile(value);
    setInvalid(!number);
    if (number) save.mutate({ id, whatsapp: number });
  }

  return (
    <form onSubmit={onSubmit} className="flex w-full flex-wrap items-center gap-2">
      <input type="tel" inputMode="tel" aria-label={`WhatsApp number for ${name}`} value={value} onChange={(e) => { setValue(e.target.value); save.reset(); }} placeholder="WhatsApp number" className="min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-base" />
      <button type="submit" disabled={save.isPending} className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold">Save</button>
      {invalid && <p role="alert" className="w-full text-sm text-error">Enter a UAE mobile number, such as 050 123 4567.</p>}
      {save.error && <p role="alert" className="w-full text-sm text-error">{save.error.message}</p>}
      {save.isSuccess && <p role="status" className="w-full text-sm text-success">Saved.</p>}
    </form>
  );
}

// The member's own listings, so they can see whether each one is approved yet.
export function MyBusinesses() {
  const { data } = trpc.businesses.getMyBusinesses.useQuery();
  if (!data?.length) return null;
  return (
    <section aria-labelledby="my-businesses" className="rounded-xl border border-border p-4 sm:p-6">
      <h2 id="my-businesses" className="font-heading text-lg font-semibold">My businesses</h2>
      <ul className="mt-2 divide-y divide-border">
        {data.map((b) => {
          const published = b.status === 'published';
          const status = published ? 'Published' : b.verificationStatus === 'rejected' ? 'Not approved' : 'Waiting for approval';
          return (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                <span className="block font-medium">{b.name}</span>
                <span className="text-sm text-text-secondary">{status}</span>
              </span>
              <span className="flex gap-4 text-sm">
                {published && <Link href={`/business-directory/${b.id}`} className="inline-flex min-h-11 items-center underline">View</Link>}
                <Link href="/business-settings" className="inline-flex min-h-11 items-center underline">Edit</Link>
              </span>
              <WhatsappEditor id={b.id} name={b.name} current={b.whatsapp} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
