'use client';

import Link from 'next/link';
import { Check } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';

/** The way to the LLH card and the network, with the one next thing to do. Hidden when everything is done. */
export function MemberSteps() {
  const { data } = trpc.admGroupRegistrations.mine.useQuery();
  if (data === undefined) return null;
  const joined = !!data;
  const approved = data?.status === 'completed';
  const cardApproved = data?.cardStatus === 'completed';
  const steps = [
    { title: 'Join Abudhabi Malayalees', done: joined, text: 'You get your membership number.', href: '/adm-group-registration', action: 'Join now' },
    { title: 'Membership check', done: approved, text: data?.status === 'rejected' ? 'Not approved. Please check your details.' : 'Our team checks your details. You do not have to do anything.', href: data?.status === 'rejected' ? '/edit-registration' : null, action: 'Correct my details' },
    { title: 'Apply for the LLH Privilege Card', done: !!data?.cardApplied, text: 'Free for members. You need your membership number.', href: '/adm-llh-privilege-card#register', action: 'Apply now' },
    { title: 'LLH card check', done: cardApproved, text: data?.cardStatus === 'rejected' ? 'Not approved. Please check your details.' : 'We tell you when your application is approved.', href: data?.cardStatus === 'rejected' ? '/edit-registration' : null, action: 'Correct my details' },
    { title: 'Create your network profile (optional)', done: !!data?.network, text: 'Meet other professionals. We fill in your registration details for you.', href: '/network/profile', action: 'Create profile' },
  ];
  if (steps.every((s) => s.done)) return null;
  const now = steps.findIndex((s) => !s.done);
  return (
    <section aria-labelledby="steps-title" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 id="steps-title" className="font-heading text-xl font-semibold">Your steps</h2>
      <ol className="mt-4 flex flex-col gap-4">
        {steps.map((s, i) => {
          // Applying for the card does not wait for the membership check.
          const open = !s.done && (i === now || ((i === 2 || i === 4) && joined));
          return (
            <li key={s.title} className="flex items-start gap-3">
              <span aria-hidden="true" className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold ${s.done ? 'bg-[#0b6b3a] text-white' : open ? 'bg-[#1f4fd8] text-white' : 'bg-muted text-text-secondary'}`}>{s.done ? <Check className="size-4" /> : i + 1}</span>
              <div className="min-w-0 pt-1">
                <p className={`font-semibold ${s.done || open ? '' : 'text-text-secondary'}`}>{s.title}{s.done && <span className="font-normal text-text-secondary"> (done)</span>}</p>
                {open && <p className="mt-0.5 text-[15px] text-text-secondary">{s.text}</p>}
                {open && s.href && <Link href={s.href} className="mt-2 inline-flex min-h-11 items-center rounded-xl bg-[#1f4fd8] px-5 font-semibold text-white hover:bg-[#1a43b8]">{s.action}</Link>}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
