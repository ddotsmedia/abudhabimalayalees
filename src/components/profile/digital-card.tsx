'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Download } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { formatMemberNo } from '@/lib/member-number';
import { drawMemberCard } from '@/lib/card-image';
import { Button } from '@/components/ui/button';
import { MemberStatus, MembershipNumberSection } from '@/components/profile/membership-number';

export function DigitalCard() {
  const mine = trpc.admGroupRegistrations.mine.useQuery();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (mine.isPending) return <p className="text-center text-text-secondary">Loading your card...</p>;
  if (!mine.data) return <MembershipNumberSection />;
  const { memberNo, fullName, status } = mine.data;
  const number = formatMemberNo(memberNo);

  const download = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const url = URL.createObjectURL(await drawMemberCard(fullName, number));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${number}-membership-card.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  };

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <div data-testid="digital-card" className="flex flex-col items-center gap-4 rounded-3xl border-2 border-[#f2c14e] bg-[linear-gradient(160deg,#04042b_0_52%,#0a2f7c_100%)] p-8 text-center text-white">
        <Image src="/brand-emblem.webp" alt="Abudhabi Malayalees" width={150} height={105} className="h-auto w-36" priority />
        <div className="w-full min-w-0">
          <p className="text-[#c9d0ec]">Member</p>
          <p className="mt-1 text-2xl font-bold break-words">{fullName}</p>
          <p className="mt-3 text-4xl font-bold tracking-wide text-[#f2c14e]">{number}</p>
        </div>
      </div>
      <div className="flex justify-center"><MemberStatus status={status} /></div>
      {status !== 'rejected' && (
        <Button onClick={download} disabled={busy} className="min-h-12 text-base">
          <Download className="size-5" aria-hidden="true" /> {busy ? 'Please wait...' : 'Download my card'}
        </Button>
      )}
      {failed && <p role="alert" className="text-center text-sm text-error">Could not make the picture. Please take a screenshot of the card instead.</p>}
      <p className="text-center text-sm text-text-secondary">Sign in any time to download it again. This card is not an official ID.</p>
    </div>
  );
}
