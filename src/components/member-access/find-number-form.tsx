'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Download } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { formatWhatsappInput, normalizeUaeWhatsapp } from '@/lib/llh-validation';
import { formatMemberNo, rememberMember } from '@/lib/member-number';
import { downloadMemberCard } from '@/lib/card-image';
import { MemberNumberCard, MemberStatus } from '@/components/profile/membership-number';
import { FIELD, FIELD_LABEL, PANEL, PRIMARY, WHATSAPP_ERROR, WhatsappField, serverError } from '@/components/registration/fields';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

const NO_MATCH = 'This name and WhatsApp number do not match our records. Use the same name you registered with.';

export function FindNumberForm() {
  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [failed, setFailed] = useState(false);
  const find = trpc.admGroupRegistrations.findNumber.useMutation({
    onSuccess: (d) => rememberMember(d.memberNo, normalizeUaeWhatsapp(whatsapp) ?? ''),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const phone = normalizeUaeWhatsapp(whatsapp);
    setPhoneError(phone ? '' : WHATSAPP_ERROR);
    if (phone) find.mutate({ fullName: fullName.trim(), whatsappNumber: phone });
  };

  if (find.data) {
    const { memberNo, fullName: name, status } = find.data;
    return (
      <div className={cn(PANEL, 'flex flex-col gap-4 px-[18px] py-[22px] md:p-8')}>
        <p className="text-lg font-semibold break-words">{name}</p>
        <MemberNumberCard memberNo={memberNo} />
        <div><MemberStatus status={status} /></div>
        {status !== 'rejected' && (
          <Button onClick={() => { setFailed(false); downloadMemberCard(name, formatMemberNo(memberNo)).catch(() => setFailed(true)); }} className="min-h-12 text-base">
            <Download className="size-5" aria-hidden="true" /> Download my card
          </Button>
        )}
        {failed && <p role="alert" className="text-sm text-error">Could not make the picture. Please take a screenshot instead.</p>}
        <Link href="/register" className="inline-flex min-h-11 items-center font-semibold text-[#0b4da2] underline">Create your login</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={cn(PANEL, 'flex flex-col gap-4 px-[18px] py-[22px] md:p-8')} noValidate>
      <div>
        <Label htmlFor="find-name" className={FIELD_LABEL}>Full name</Label>
        <Input id="find-name" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required maxLength={200} className={FIELD} />
      </div>
      <WhatsappField value={whatsapp} onChange={(v) => setWhatsapp(formatWhatsappInput(v))} error={phoneError} hint="The number you registered with" />
      {find.error && <p role="alert" className="text-sm text-error">{find.error.data?.code === 'NOT_FOUND' ? NO_MATCH : serverError(find.error.data?.code)}</p>}
      <Button type="submit" disabled={find.isPending || fullName.trim().length < 2} className={PRIMARY}>{find.isPending ? 'Please wait…' : 'Show my number'}</Button>
    </form>
  );
}
