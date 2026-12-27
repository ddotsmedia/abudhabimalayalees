'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Download } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { downloadMemberCard } from '@/lib/card-image';
import { formatMemberNo } from '@/lib/member-number';
import { MemberStatus, MembershipNumberSection } from '@/components/profile/membership-number';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const BOX = 'rounded-2xl border border-border bg-card p-5';
const DAY = new Intl.DateTimeFormat('en-AE', { day: 'numeric', month: 'long', year: 'numeric' });
const state = (status: string) => (status === 'approved' ? 'completed' : status);

function Apply({ cardId, company, question }: { cardId: string; company: string; question: string | null }) {
  const utils = trpc.useUtils();
  const apply = trpc.privilegeCards.applyForCard.useMutation({ onSuccess: () => utils.privilegeCards.mine.invalidate() });
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState('');
  const [agree, setAgree] = useState(false);
  if (!open) return <Button onClick={() => setOpen(true)} className="mt-4 min-h-12 w-full text-base sm:w-auto">Apply</Button>;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (agree) apply.mutate({ cardId, answer, consent: true });
  };
  return (
    <form onSubmit={submit} className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
      {question && <label className="flex flex-col gap-1.5 text-sm font-medium">{question}<Input required maxLength={300} value={answer} onChange={(e) => setAnswer(e.target.value)} className="h-11" /></label>}
      <label className="flex min-h-11 items-start gap-3 text-sm">
        <input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-5 shrink-0" />
        <span>I agree to share my name, membership number, WhatsApp number and area with {company} for this card.</span>
      </label>
      {apply.error && <p role="alert" className="text-sm text-error">{apply.error.message}</p>}
      <Button type="submit" disabled={apply.isPending} className="min-h-12 text-base sm:self-start">Send application</Button>
    </form>
  );
}

export function PrivilegeCardList({ signedIn }: { signedIn: boolean }) {
  const list = trpc.privilegeCards.list.useQuery();
  const mine = trpc.privilegeCards.mine.useQuery(undefined, { enabled: signedIn });
  const [failed, setFailed] = useState(false);
  const member = mine.data?.member;
  const applications = mine.data?.applications ?? [];

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Link href="/my-details" className={buttonVariants({ variant: 'outline', className: 'min-h-12 text-base' })}>See and edit my registration details</Link>
      {signedIn && mine.data && !member && <MembershipNumberSection />}
      {member && applications.length > 0 && (
        <section aria-labelledby="my-cards" className={BOX}>
          <h2 id="my-cards" className="font-heading text-xl font-semibold">My cards</h2>
          <ul className="mt-3 flex flex-col gap-3">
            {applications.map((a) => (
              <li key={a.cardId} data-testid="my-card" className="flex flex-col gap-2 rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><b className="min-w-0 break-words">{a.company}</b><MemberStatus status={state(a.status)} /></div>
                <p className="text-sm break-words text-text-secondary">{a.benefit}</p>
                {a.note && <p className="text-sm text-[#a11d1d]">{a.note}</p>}
                {a.status === 'approved' && member.status !== 'rejected' && (
                  <Button variant="outline" className="min-h-11 self-start" onClick={() => { setFailed(false); downloadMemberCard(member.fullName, formatMemberNo(member.memberNo), `${a.company} privilege card`, `${formatMemberNo(member.memberNo)}-privilege-card.png`).catch(() => setFailed(true)); }}>
                    <Download className="size-4" aria-hidden="true" /> Download card
                  </Button>
                )}
              </li>
            ))}
          </ul>
          {failed && <p role="alert" className="mt-2 text-sm text-error">Could not make the picture. Please try again.</p>}
        </section>
      )}

      {list.data?.map((c) => (
        <article key={c.id} data-testid="offer-card" className={BOX}>
          <h2 className="font-heading text-xl font-semibold break-words">{c.company}</h2>
          <p className="mt-1 text-lg break-words text-[#0b6b3a]">{c.benefit}</p>
          {c.details && <p className="mt-2 text-sm break-words whitespace-pre-line text-text-secondary">{c.details}</p>}
          {c.lastDate && <p className="mt-2 text-sm font-medium">Apply before {DAY.format(new Date(c.lastDate))}</p>}
          {!signedIn ? (
            <Link href="/login?redirect=/privilege-cards" className={buttonVariants({ className: 'mt-4 min-h-12' })}>Sign in to apply</Link>
          ) : applications.some((a) => a.cardId === c.id) ? (
            <p className="mt-4 text-sm font-semibold">You have applied. See My cards above.</p>
          ) : member && member.status !== 'rejected' ? (
            <Apply cardId={c.id} company={c.company} question={c.question} />
          ) : null}
        </article>
      ))}

      <article className={BOX}>
        <h2 className="font-heading text-xl font-semibold">LLH Hospital</h2>
        <p className="mt-1 text-text-secondary">Privilege Card 2027</p>
        <Link href="/adm-llh-privilege-card" className={buttonVariants({ variant: 'outline', className: 'mt-4 min-h-12' })}>Open the LLH card page</Link>
      </article>
    </div>
  );
}
