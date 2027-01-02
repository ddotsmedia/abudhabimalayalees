'use client';

import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { formatMemberNo } from '@/lib/member-number';
import { PhoneNumber } from '@/components/admin/registrations/shared';
import { Pager } from '@/components/ui/pager';

const SITE = 'https://abudhabimalayalees.com';
const LISTS = [['login', 'No website login'], ['profile', 'No network profile']] as const;
type Show = (typeof LISTS)[number][0];

function message(show: Show, r: { fullName: string; memberNo: number; hasAccount: boolean }) {
  const hello = `നമസ്കാരം ${r.fullName}, അബുദാബി മലയാളീസിൽ നിന്നാണ്. നിങ്ങളുടെ മെമ്പർഷിപ്പ് നമ്പർ: ${formatMemberNo(r.memberNo)}.`;
  const login = `വിവരങ്ങളും കാർഡും എപ്പോഴും കാണാൻ ലോഗിൻ ഉണ്ടാക്കുക: ${SITE}/register . ശേഷം ഈ നമ്പർ ചേർക്കുക: ${SITE}/my-details`;
  if (show === 'login') return `${hello} ${login}`;
  return `${hello} ഞങ്ങളുടെ Professional Network-ൽ ചേരാം (സൗജന്യം): ${SITE}/network/profile${r.hasAccount ? '' : ` . ആദ്യം ${login}`}`;
}

/** Members to invite. WhatsApp opens with the message ready; nothing is sent until the admin presses send. */
export function InviteList() {
  const [show, setShow] = useState<Show>('login');
  const [page, setPage] = useState(1);
  const utils = trpc.useUtils();
  const list = trpc.registrationsAdmin.invites.useQuery({ show, page });
  const log = trpc.registrationsAdmin.log.useMutation({ onSuccess: () => void utils.registrationsAdmin.invites.invalidate() });
  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Invite list</h1>
      <p className="mt-1 text-sm text-text-secondary">Registered members you can invite. Send one by one from your own WhatsApp.</p>
      <div role="group" aria-label="Who to show" className="mt-4 flex flex-wrap gap-2">
        {LISTS.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={show === key} onClick={() => { setShow(key); setPage(1); }} className={`min-h-11 rounded-full border px-4 text-sm font-medium ${show === key ? 'border-[#1f4fd8] bg-[#e6eeff] text-[#1f4fd8]' : 'border-border bg-card text-text-secondary'}`}>{label}</button>
        ))}
      </div>
      {list.error ? <p role="alert" className="mt-6 text-error">Could not load the list. Please refresh the page.</p> : !list.data ? <p className="mt-6 text-text-secondary">Loading...</p> : (
        <>
          <p role="status" className="mt-4 text-sm text-text-secondary">{list.data.total} {list.data.total === 1 ? 'member' : 'members'}</p>
          <ul className="mt-2 flex flex-col gap-2">
            {list.data.items.map((r) => (
              <li key={r.id} data-testid="invite" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 text-sm">
                <span className="min-w-0">
                  <span className="block font-medium break-words text-foreground">{formatMemberNo(r.memberNo)} · {r.fullName}</span>
                  <span className="block"><PhoneNumber value={r.whatsappNumber} /></span>
                  {r.invited && <span className="rounded-full bg-[#e3f5ea] px-2 py-0.5 text-xs font-medium text-[#0b6b3a]">Invited</span>}
                </span>
                <a href={`https://wa.me/${r.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(message(show, r))}`} target="_blank" rel="noopener noreferrer" aria-label={`Invite ${r.fullName} on WhatsApp`} onClick={() => log.mutate({ kind: 'group', id: r.id, action: `invite-${show}` })} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-4 font-medium text-[#0b6b3a]">
                  <MessageCircle className="size-4" aria-hidden="true" /> Invite
                </a>
              </li>
            ))}
          </ul>
          <Pager page={page} totalPages={list.data.totalPages} onPage={setPage} />
        </>
      )}
    </div>
  );
}
