'use client';

import { useEffect, useState } from 'react';
import { keepPreviousData } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check, ClipboardList, MessageCircle, Search, Trash2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { formatMemberNo } from '@/lib/member-number';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ExportButtons } from '@/components/admin/export-buttons';

type Kind = 'group' | 'llh';
type Status = 'pending' | 'contacted' | 'completed' | 'rejected';
const TABS: { key: Status; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'completed', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];
const LABEL = Object.fromEntries(TABS.map((t) => [t.key, t.label])) as Record<Status, string>;
const SELECT = 'h-11 rounded-lg border border-border bg-card px-3 text-sm';
const when = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dubai' });

/** Opens WhatsApp with a message ready. Nothing is sent until the admin presses send there. */
function whatsappLink(kind: Kind, r: { fullName: string; whatsappNumber: string; memberNo: number | null; status: string }) {
  let text = `നമസ്കാരം ${r.fullName}, അബുദാബി മലയാളീസിൽ നിന്നാണ്.`;
  if (r.status === 'completed' && kind === 'llh') text += ' നിങ്ങളുടെ LLH പ്രിവിലേജ് കാർഡ് അപേക്ഷ അംഗീകരിച്ചു.';
  if (r.status === 'completed' && kind === 'group' && r.memberNo) text += ` നിങ്ങളുടെ രജിസ്ട്രേഷൻ അംഗീകരിച്ചു. മെമ്പർഷിപ്പ് നമ്പർ: ${formatMemberNo(r.memberNo)}`;
  return `https://wa.me/${r.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}

export function RegistrationsManager({ kind }: { kind: Kind }) {
  const utils = trpc.useUtils();
  const [tab, setTab] = useState<Status>('pending');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [days, setDays] = useState<0 | 1 | 7 | 30>(0);
  const [repeated, setRepeated] = useState(false);
  const [oldestFirst, setOldestFirst] = useState(false);
  const [page, setPage] = useState(1);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  // A different list or filter starts at page 1 with nothing chosen, so nobody off screen is moved by accident.
  const restart = () => {
    setPage(1);
    setChosen(new Set());
  };

  useEffect(() => {
    const id = setTimeout(() => {
      if (searchInput.trim() === search) return;
      setSearch(searchInput.trim());
      setPage(1);
      setChosen(new Set());
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput, search]);

  const filters = { search: search || undefined, days: days || undefined, repeated: repeated || undefined };
  const list = trpc.registrationsAdmin.list.useQuery({ kind, status: tab, page, oldestFirst, ...filters }, { placeholderData: keepPreviousData });
  const data = list.data;
  const refresh = () => {
    setChosen(new Set());
    void utils.registrationsAdmin.invalidate();
    void utils.adminDashboard.invalidate();
  };
  const move = trpc.registrationsAdmin.move.useMutation({ onSettled: refresh, onError: () => toast.error('Could not save. Please try again.') });
  const removeGroup = trpc.admGroupRegistrations.adminDelete.useMutation({ onSettled: refresh });
  const removeLlh = trpc.llhRegistrations.adminDelete.useMutation({ onSettled: refresh });
  const remove = kind === 'group' ? removeGroup : removeLlh;
  const busy = move.isPending || remove.isPending || list.isPlaceholderData;

  type Target = Parameters<typeof move.mutate>[0]['target'];
  const moveTo = (to: Status, target: Target) => {
    const from = tab;
    move.mutate(
      { kind, to, target },
      {
        onSuccess: ({ count, ids }) =>
          toast.success(`${count} moved to ${LABEL[to]}`, {
            duration: 10_000,
            action: ids?.length ? { label: 'Undo', onClick: () => move.mutate({ kind, to: from, target: { ids } }) } : undefined,
          }),
      }
    );
  };

  const items = data?.items ?? [];
  const allOnPage = items.length > 0 && items.every((r) => chosen.has(r.id));
  const others = TABS.filter((t) => t.key !== tab);
  const filtered = !!(search || days || repeated);

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">{kind === 'group' ? 'Group Members' : 'LLH Privilege Card'}</h1>
          <p className="mt-1 text-sm text-text-secondary">{data ? `${Object.values(data.counts).reduce((a, b) => a + b, 0)} ${filtered ? 'match' : 'total'}` : 'Loading...'}</p>
        </div>
        <ExportButtons list={kind === 'group' ? 'group-members' : 'llh-card'} status={tab} statusLabel={LABEL[tab]} />
      </div>

      <div role="tablist" aria-label="Registration lists" className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => { setTab(t.key); restart(); }}
            className={`flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-semibold ${tab === t.key ? 'border-[#1f4fd8] text-[#1f4fd8]' : 'border-transparent text-text-secondary hover:text-foreground'}`}
          >
            {t.label}
            <span className={`rounded-full px-2 py-0.5 text-xs ${tab === t.key ? 'bg-[#e6eeff]' : 'bg-muted'}`}>{data?.counts[t.key] ?? '–'}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
          <Input type="search" aria-label="Search" placeholder="Name, WhatsApp, place or ADM number..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} className="h-11 rounded-lg bg-card pl-9 text-sm" />
        </div>
        <select aria-label="Registered" value={days} onChange={(e) => { setDays(Number(e.target.value) as typeof days); restart(); }} className={SELECT}>
          <option value={0}>Any date</option>
          <option value={1}>Last 24 hours</option>
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
        </select>
        <select aria-label="Order" value={oldestFirst ? 'old' : 'new'} onChange={(e) => { setOldestFirst(e.target.value === 'old'); restart(); }} className={SELECT}>
          <option value="new">Newest first</option>
          <option value="old">Oldest first</option>
        </select>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="size-5" checked={repeated} onChange={(e) => { setRepeated(e.target.checked); restart(); }} /> Possible duplicates only
        </label>
      </div>

      {items.length > 0 && data && (
        <div className="sticky top-0 z-10 mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3 shadow-sm">
          <label className="mr-2 flex min-h-11 items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="size-5" checked={allOnPage} disabled={busy} onChange={() => setChosen(allOnPage ? new Set() : new Set(items.map((r) => r.id)))} />
            {chosen.size > 0 ? `${chosen.size} chosen` : 'Choose this page'}
          </label>
          {chosen.size > 0 ? (
            others.map((t) => (
              <Button key={t.key} variant={t.key === 'completed' ? 'default' : 'outline'} className="min-h-11" disabled={busy} onClick={() => moveTo(t.key, { ids: [...chosen] })}>
                {t.key === 'completed' ? 'Approve' : t.key === 'rejected' ? 'Reject' : `Move to ${t.label}`}
              </Button>
            ))
          ) : tab === 'pending' ? (
            <Button
              variant="outline"
              className="min-h-11"
              disabled={busy}
              onClick={() => {
                if (confirm(`Approve all ${data.total} pending ${filtered ? 'people that match your search' : 'people'}?`)) moveTo('completed', { from: tab, filters, asOf: data.asOf });
              }}
            >
              Approve all {data.total}
            </Button>
          ) : null}
        </div>
      )}

      {list.error ? (
        <p role="alert" className="mt-10 text-center text-error">Could not load the list. Please refresh the page.</p>
      ) : !data ? (
        <div className="mt-4 flex flex-col gap-2">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}</div>
      ) : items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <ClipboardList className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">{filtered ? 'Nobody matches.' : tab === 'pending' ? 'Nobody is waiting.' : `Nobody in ${LABEL[tab]}.`}</p>
        </div>
      ) : (
        <ul className={`mt-3 flex flex-col gap-2 ${list.isPlaceholderData ? 'opacity-60' : ''}`}>
          {items.map((r) => (
            <li key={r.id} data-testid="registration" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 lg:flex-row lg:items-center lg:justify-between">
              <label className="flex min-w-0 cursor-pointer gap-3">
                <input
                  type="checkbox"
                  aria-label={`Choose ${r.fullName}`}
                  className="mt-0.5 size-5 shrink-0"
                  checked={chosen.has(r.id)}
                  disabled={busy}
                  onChange={() => {
                    const next = new Set(chosen);
                    if (!next.delete(r.id)) next.add(r.id);
                    setChosen(next);
                  }}
                />
                <span className="min-w-0 text-sm text-text-secondary">
                  <span className="block font-medium break-words text-foreground">{r.memberNo ? `${formatMemberNo(r.memberNo)} · ` : ''}{r.fullName}</span>
                  <span className="block break-words">{r.profession ? `${r.profession} · ` : ''}{r.whatsappNumber}</span>
                  <span className="block text-xs break-words">UAE: {r.uaeLocation} · Kerala: {r.keralaLocation}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                    Registered {when.format(new Date(r.at))}
                    {r.sameName && <span className="rounded-full bg-[#fdecec] px-2 py-0.5 font-medium text-[#a11d1d]">Same name twice</span>}
                    {r.samePhone && <span className="rounded-full bg-[#fdecec] px-2 py-0.5 font-medium text-[#a11d1d]">Same WhatsApp twice</span>}
                    {kind === 'group' && r.other && <span className="rounded-full bg-[#e6eeff] px-2 py-0.5 font-medium text-[#1f4fd8]">LLH card: {LABEL[r.other as Status]}</span>}
                    {kind === 'llh' && <span className="rounded-full bg-[#e6eeff] px-2 py-0.5 font-medium text-[#1f4fd8]">{r.other ? `Member: ${LABEL[r.other as Status]}` : 'No member number'}</span>}
                  </span>
                </span>
              </label>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {tab !== 'completed' && (
                  <Button className="min-h-11" disabled={busy} onClick={() => moveTo('completed', { ids: [r.id] })}>
                    <Check className="size-4" /> Approve
                  </Button>
                )}
                {tab !== 'rejected' && <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => moveTo('rejected', { ids: [r.id] })}>Reject</Button>}
                {(tab === 'completed' || tab === 'rejected') && <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => moveTo('pending', { ids: [r.id] })}>Back to Pending</Button>}
                <a href={whatsappLink(kind, r)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${r.fullName}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-medium text-[#0b6b3a]">
                  <MessageCircle className="size-4" aria-hidden="true" /> WhatsApp
                </a>
                {tab === 'rejected' && (
                  <Button variant="destructive" className="min-h-11" disabled={busy} onClick={() => { if (confirm(`Delete "${r.fullName}" for good? This cannot be undone.`)) remove.mutate({ id: r.id }); }}>
                    <Trash2 className="size-4" /> Delete
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {data && data.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="outline" className="min-h-11" disabled={page <= 1 || busy} onClick={() => { setPage(page - 1); setChosen(new Set()); }}>Previous</Button>
          <span className="text-sm text-text-secondary">Page {page} of {data.totalPages}</span>
          <Button variant="outline" className="min-h-11" disabled={page >= data.totalPages || busy} onClick={() => { setPage(page + 1); setChosen(new Set()); }}>Next</Button>
        </div>
      )}
    </div>
  );
}
