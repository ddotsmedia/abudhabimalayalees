'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { formatMemberNo, recallMember } from '@/lib/member-number';
import { formatWhatsappInput } from '@/lib/llh-validation';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function MemberNumberCard({ memberNo }: { memberNo: number }) {
  const number = formatMemberNo(memberNo);
  const [copyLabel, setCopyLabel] = useState('Copy');
  const copy = () => navigator.clipboard.writeText(number).then(() => setCopyLabel('Copied'), () => setCopyLabel('Could not copy'));
  return (
    <div className="flex w-full items-center gap-4 rounded-2xl border-[1.5px] border-[#f2c14e] bg-[linear-gradient(120deg,#04042b_0_52%,#0a2f7c_100%)] p-4 text-left text-white sm:p-5">
      <Image src="/brand-mark.webp" alt="" width={56} height={56} className="size-12 shrink-0 object-contain sm:size-14" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-[#c9d0ec]">Membership number</p>
        <p data-testid="member-number" className="text-2xl leading-tight font-bold tracking-wide text-[#f2c14e]">{number}</p>
      </div>
      <button type="button" onClick={copy} className="min-h-11 shrink-0 rounded-lg border border-white/40 px-3 text-sm font-semibold hover:bg-white/10">
        <span aria-live="polite">{copyLabel}</span>
      </button>
    </div>
  );
}

/** Has the admin team approved this person? The admins' private reason for a rejection is never shown. */
export function MemberStatus({ status }: { status: string }) {
  const [text, color] = status === 'completed' ? ['Approved', 'bg-[#e3f5ea] text-[#0b6b3a]'] : status === 'rejected' ? ['Not approved', 'bg-[#fdecec] text-[#a11d1d]'] : ['Waiting for approval', 'bg-[#fff0dc] text-[#8a4b00]'];
  return <span data-testid="member-status" className={`rounded-full px-3 py-1 text-sm font-semibold ${color}`}>{text}</span>;
}

/** Profile and dashboard: the person's own permanent number, or a way to get it. Only the signed-in person sees this. */
export function MembershipNumberSection() {
  const utils = trpc.useUtils();
  const mine = trpc.admGroupRegistrations.mine.useQuery();
  const waiting = trpc.admGroupRegistrations.linkWaiting.useQuery();
  const claim = trpc.admGroupRegistrations.claim.useMutation({ onSuccess: () => Promise.all([utils.admGroupRegistrations.mine.invalidate(), utils.admGroupRegistrations.linkWaiting.invalidate()]) });
  const [adding, setAdding] = useState(false);
  const [number, setNumber] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  // The number this phone registered or looked up, so it can be saved to a new login with one tap.
  const [remembered, setRemembered] = useState<ReturnType<typeof recallMember>>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the device's storage exists only in the browser.
  useEffect(() => setRemembered(recallMember()), []);

  if (mine.data === undefined) return null;
  if (mine.data) {
    return (
      <section aria-label="Membership number" className="flex flex-col gap-3">
        <MemberNumberCard memberNo={mine.data.memberNo} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-text-secondary">
          <span className="flex items-center gap-2">Membership <MemberStatus status={mine.data.status} /></span>
          {mine.data.cardStatus && <span className="flex items-center gap-2">LLH card <MemberStatus status={mine.data.cardStatus} /></span>}
        </div>
        {[mine.data.rejection, mine.data.cardRejection].map((note, i) => note && (
          <p key={i} data-testid="rejection-note" className="rounded-xl bg-[#fdecec] p-4 text-sm text-[#7a1616]"><strong>{i ? 'LLH card' : 'Membership'} not approved.</strong> <span lang="ml">{note}</span> <Link href="/edit-registration" className="font-semibold underline">Correct my details</Link></p>
        ))}
        {mine.data.status === 'rejected' && !mine.data.rejection && <p className="text-sm text-text-secondary">Please <Link href="/contact" className="font-semibold text-gold underline">contact us</Link> about your membership.</p>}
        <Link href="/my-card" className={buttonVariants({ className: 'min-h-11 self-start' })}>Open my digital card</Link>
        <Link href="/edit-registration" className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-gold underline">Edit my registration details</Link>
        <p className="text-sm text-text-secondary">
          This is your permanent Abudhabi Malayalees number. Only you and the admin team can see it.{' '}
          {mine.data.cardApplied ? 'You have applied for the LLH privilege card.' : <Link href="/adm-llh-privilege-card#register" className="font-semibold text-gold underline">Apply for the LLH privilege card</Link>}
        </p>
      </section>
    );
  }

  const nameTaken = claim.error?.data?.code === 'CONFLICT';
  const showForm = adding || nameTaken;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    claim.mutate({ membershipNumber: number, whatsappNumber: whatsapp });
  };
  return (
    <section aria-labelledby="membership-heading" className="rounded-2xl border-[1.5px] border-[#f2c14e] bg-card p-5">
      <h2 id="membership-heading" className="font-heading text-lg font-semibold text-foreground">Your membership number</h2>
      <p className="mt-1 text-sm text-text-secondary">One permanent number for you. You need it for the LLH privilege card.</p>
      {claim.data?.waiting || waiting.data ? (
        <p role="status" className="mt-3 rounded-xl bg-[#fff0dc] p-4 text-sm text-[#5c3200]">Waiting for approval. Our team will check with you on your WhatsApp number, then your membership appears here.</p>
      ) : claim.data?.memberNo === null ? (
        <Link href="/adm-group-registration" className={buttonVariants({ className: 'mt-4 min-h-11' })}>Fill in the short form to get it</Link>
      ) : showForm ? (
        <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
          <div>
            <Label htmlFor="claim-number" className="mb-1.5">Membership number</Label>
            <Input id="claim-number" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="ADM-00012" maxLength={20} required className="h-11" />
          </div>
          <div>
            <Label htmlFor="claim-whatsapp" className="mb-1.5">WhatsApp number used in the group registration</Label>
            <Input id="claim-whatsapp" type="tel" inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(formatWhatsappInput(e.target.value))} placeholder="+9715xxxxxxxx" required className="h-11" />
          </div>
          <Button type="submit" disabled={claim.isPending} className="min-h-11 sm:self-start">Save to my profile</Button>
        </form>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {remembered?.whatsappNumber && (
            <Button onClick={() => claim.mutate({ membershipNumber: formatMemberNo(remembered.memberNo), whatsappNumber: remembered.whatsappNumber, editKey: remembered.editToken })} disabled={claim.isPending} className="min-h-11">
              Save {formatMemberNo(remembered.memberNo)} to my account
            </Button>
          )}
          <Button onClick={() => claim.mutate(undefined)} disabled={claim.isPending} className="min-h-11">{claim.isPending ? 'Please wait...' : 'Get my membership number'}</Button>
          <Button variant="outline" onClick={() => { claim.reset(); setAdding(true); }} className="min-h-11">I already have a number</Button>
        </div>
      )}
      {claim.error && (
        <p role="alert" className="mt-3 text-sm text-error">
          {nameTaken ? 'Your mobile number already belongs to a member with another name or account. Enter the membership number you were given, or contact us.' : claim.error.message}
        </p>
      )}
    </section>
  );
}
