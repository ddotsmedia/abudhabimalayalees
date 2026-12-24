'use client';

import Image from 'next/image';
import { QRCodeSVG } from 'qrcode.react';
import { trpc } from '@/lib/trpc/client';
import { formatMemberNo } from '@/lib/member-number';
import { MemberStatus, MembershipNumberSection } from '@/components/profile/membership-number';

export function DigitalCard() {
  const mine = trpc.admGroupRegistrations.mine.useQuery();
  if (mine.isPending) return <p className="text-center text-text-secondary">Loading your card...</p>;
  if (!mine.data) return <MembershipNumberSection />;
  const { memberNo, fullName, cardCode, since, status } = mine.data;
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <div data-testid="digital-card" className="flex flex-col items-center gap-4 rounded-3xl border-2 border-[#f2c14e] bg-[linear-gradient(160deg,#04042b_0_52%,#0a2f7c_100%)] p-6 text-center text-white">
        <Image src="/brand-emblem.webp" alt="Abudhabi Malayalees" width={150} height={105} className="h-auto w-28" priority />
        <div className="w-full min-w-0">
          <p className="text-xl font-bold break-words">{fullName}</p>
          <p className="mt-1 text-3xl font-bold tracking-wide text-[#f2c14e]">{formatMemberNo(memberNo)}</p>
          <p className="mt-1 text-sm text-[#c9d0ec]">Member since {new Date(since).getFullYear()}</p>
          <div className="mt-2 flex justify-center"><MemberStatus status={status} /></div>
        </div>
        <div className="rounded-2xl bg-white p-3">
          <QRCodeSVG value={`${window.location.origin}/card/${cardCode}`} size={184} level="M" title="QR code to check this card" />
        </div>
      </div>
      <p className="text-center text-sm text-text-secondary">A shop can scan the code. It shows only &ldquo;Valid&rdquo; or &ldquo;Not valid&rdquo;, never your details. This card is not an official ID.</p>
    </div>
  );
}
