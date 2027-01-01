'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { formatMemberNo } from '@/lib/member-number';
import { MemberStatus, MembershipNumberSection } from '@/components/profile/membership-number';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const BOX = 'rounded-2xl border border-border bg-card p-5';
const state = (status: string) => (status === 'approved' ? 'completed' : status);

function Answer({ cardId, question, answer }: { cardId: string; question: string; answer: string }) {
  const utils = trpc.useUtils();
  const [value, setValue] = useState(answer);
  const [editing, setEditing] = useState(false);
  const save = trpc.privilegeCards.changeAnswer.useMutation({ onSuccess: async () => { await utils.privilegeCards.mine.invalidate(); setEditing(false); } });
  if (!editing) return <Button variant="outline" onClick={() => { setValue(answer); setEditing(true); }} className="min-h-11 self-start"><Pencil className="size-4" aria-hidden="true" /> Change my answer</Button>;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate({ cardId, answer: value });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label className="flex flex-col gap-1.5 text-sm font-medium">{question}<Input required maxLength={300} value={value} onChange={(e) => setValue(e.target.value)} className="h-11" /></label>
      {save.error && <p role="alert" className="text-sm text-error">{save.error.message}</p>}
      <Button type="submit" disabled={save.isPending} className="min-h-11 self-start">Save</Button>
    </form>
  );
}

function NetworkBox() {
  const utils = trpc.useUtils();
  const me = trpc.admGroupRegistrations.mine.useQuery();
  const copy = trpc.network.useRegistration.useMutation({ onSuccess: () => utils.admGroupRegistrations.mine.invalidate() });
  if (!me.data) return null;
  const n = me.data.network;
  const state = !n ? 'Not created' : n.status === 'pending' ? 'Waiting for our check' : n.status === 'rejected' ? 'Not approved' : n.visible ? 'Shown to members' : 'Hidden';
  return (
    <section aria-labelledby="network-title" className={BOX}>
      <h2 id="network-title" className="font-heading text-xl font-semibold">Professional Network</h2>
      <p className="mt-2">Profile: <b>{state}</b></p>
      {n?.differs && (
        <div className="mt-3 rounded-xl bg-[#fff0dc] p-3">
          <p className="text-sm">Your network profile has a different WhatsApp number or area from your registration.</p>
          <Button variant="outline" className="mt-2 min-h-11" disabled={copy.isPending} onClick={() => copy.mutate()}>Use my registration details</Button>
          {copy.error && <p role="alert" className="mt-2 text-sm text-error">{copy.error.message}</p>}
        </div>
      )}
      <Link href="/network/profile" className={buttonVariants({ variant: 'outline', className: 'mt-3 min-h-12 w-full' })}>{n ? 'Edit my network profile' : 'Create network profile'}</Link>
    </section>
  );
}

export function MyDetails() {
  const details = trpc.privilegeCards.myDetails.useQuery();
  const mine = trpc.privilegeCards.mine.useQuery();
  if (details.data === undefined) return <p className="text-center text-text-secondary">Loading...</p>;
  const d = details.data;
  if (!d) return <div className="mx-auto w-full max-w-xl"><MembershipNumberSection /></div>;
  const rows: [string, string][] = [
    ['Membership number', formatMemberNo(d.memberNo)],
    ['Full name', d.fullName],
    ['WhatsApp number', d.whatsappNumber],
    ['Lives in', d.uaeLocation],
    ['Home place, state and country', d.keralaLocation],
    ['Job / business', d.profession],
  ];
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <section aria-labelledby="details-title" className={BOX}>
        <h2 id="details-title" className="font-heading text-xl font-semibold">My registration</h2>
        <dl data-testid="my-details" className="mt-3 divide-y divide-border">
          {rows.map(([label, value]) => (
            <div key={label} className="py-2.5"><dt className="text-sm text-text-secondary">{label}</dt><dd className="font-semibold break-words">{value}</dd></div>
          ))}
        </dl>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span className="flex items-center gap-2">Membership <MemberStatus status={d.status} /></span>
          {d.llhStatus && <span className="flex items-center gap-2">LLH card <MemberStatus status={d.llhStatus} /></span>}
        </div>
        <Link href="/edit-registration" className={buttonVariants({ className: 'mt-4 min-h-12 w-full text-base' })}><Pencil className="size-5" aria-hidden="true" /> Edit my details</Link>
      </section>

      {mine.data && mine.data.applications.length > 0 && (
        <section aria-labelledby="applied-title" className={BOX}>
          <h2 id="applied-title" className="font-heading text-xl font-semibold">My card applications</h2>
          <ul className="mt-3 flex flex-col gap-3">
            {mine.data.applications.map((a) => (
              <li key={a.cardId} data-testid="my-application" className="flex flex-col gap-2 rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><b className="min-w-0 break-words">{a.company}</b><MemberStatus status={state(a.status)} /></div>
                {a.question && <p className="text-sm break-words"><span className="text-text-secondary">{a.question}</span> <b>{a.answer}</b></p>}
                {a.note && <p className="text-sm text-[#a11d1d]">{a.note}</p>}
                {a.question && a.status === 'pending' && <Answer cardId={a.cardId} question={a.question} answer={a.answer ?? ''} />}
              </li>
            ))}
          </ul>
        </section>
      )}
      <NetworkBox />
      <Link href="/privilege-cards" className={buttonVariants({ variant: 'outline', className: 'min-h-12' })}>See all privilege cards</Link>
    </div>
  );
}
