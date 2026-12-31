'use client';

import { useEffect, useState } from 'react';
import { Pager } from '@/components/ui/pager';
import { keepPreviousData } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check as CheckIcon, ClipboardList, Search, Send, SlidersHorizontal, Trash2, X, Zap } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { formatMemberNo } from '@/lib/member-number';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ExportButtons } from '@/components/admin/export-buttons';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { CheckBadges, LABEL, PANEL, PhoneNumber, RejectReasons, TABS, WhatsAppLink, useReload, when, type Kind, type Status } from './registrations/shared';
import { QuickReview } from './registrations/quick-review';
import { MessageList } from './registrations/message-list';
import { Compare } from './registrations/compare';
import { Duplicates } from './registrations/duplicates';
import { Details } from './registrations/details';
import { AdvancedSearch, CHIP_LABEL, chipText, type Advanced } from './registrations/advanced-search';
import { Progress } from './registrations/progress';

type Check = '' | 'ok' | 'look';
const CHECKS: { key: Check; count: 'all' | 'ok' | 'look'; label: string }[] = [
  { key: '', count: 'all', label: 'Everyone' },
  { key: 'ok', count: 'ok', label: 'Looks right' },
  { key: 'look', count: 'look', label: 'Needs a look' },
];
type Open = { what: 'details' | 'compare'; id: string } | { what: 'reject'; ids: string[] } | { what: 'review' | 'message' } | null;
const SELECT = 'h-11 rounded-lg border border-border bg-card px-3 text-sm';

export function RegistrationsManager({ kind }: { kind: Kind }) {
  const reload = useReload();
  const [tab, setTab] = useState<Status>('pending');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [days, setDays] = useState<0 | 1 | 7 | 30>(0);
  const [advanced, setAdvanced] = useState<Advanced>({});
  const [panel, setPanel] = useState(false);
  const [check, setCheck] = useState<Check>('');
  const [open, setOpen] = useState<Open>(null);
  const [duplicates, setDuplicates] = useState(false);
  const [oldestFirst, setOldestFirst] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<25 | 50 | 100>(50);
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

  const filters = { search: search || undefined, days: days || undefined, check: check || undefined, ...advanced };
  const used = Object.keys(advanced) as (keyof Advanced)[];
  const list = trpc.registrationsAdmin.list.useQuery({ kind, status: tab, page, pageSize, oldestFirst, ...filters }, { placeholderData: keepPreviousData });
  const data = list.data;
  const groups = trpc.registrationsAdmin.duplicateGroups.useQuery({ kind });
  const refresh = () => {
    setChosen(new Set());
    reload();
  };
  const move = trpc.registrationsAdmin.move.useMutation({ onSettled: refresh, onError: () => toast.error('Could not save. Please try again.') });
  const removeGroup = trpc.admGroupRegistrations.adminDelete.useMutation({ onSettled: refresh });
  const removeLlh = trpc.llhRegistrations.adminDelete.useMutation({ onSettled: refresh });
  const remove = kind === 'group' ? removeGroup : removeLlh;
  const busy = move.isPending || remove.isPending || list.isPlaceholderData;

  type Target = Parameters<typeof move.mutate>[0]['target'];
  const moveTo = (to: Status, target: Target, reason?: string, message?: string) => {
    const from = tab;
    move.mutate(
      { kind, to, target, reason, message },
      {
        onSuccess: ({ count, ids }) =>
          toast.success(`${count} moved to ${LABEL[to]}`, {
            duration: 10_000,
            action: ids?.length ? { label: 'Undo', onClick: () => move.mutate({ kind, to: from, target: { ids } }) } : undefined,
          }),
      }
    );
  };

  /** Rejecting asks for a reason first. */
  const start = (to: Status, ids: string[]) => {
    if (to === 'rejected') return setOpen({ what: 'reject', ids });
    setOpen(null);
    moveTo(to, { ids });
  };
  const toMessage = trpc.registrationsAdmin.toMessage.useQuery({ kind, status: tab === 'rejected' ? 'rejected' : 'completed' }, { enabled: tab === 'completed' || tab === 'rejected' });

  const items = data?.items ?? [];
  const allOnPage = items.length > 0 && items.every((r) => chosen.has(r.id));
  const others = TABS.filter((t) => t.key !== tab);
  const filtered = !!(search || days || check || used.length);

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">{kind === 'group' ? 'Group Members' : 'LLH Privilege Card'}</h1>
          <p className="mt-1 text-sm text-text-secondary">{data ? `${Object.values(data.counts).reduce((a, b) => a + b, 0)} ${filtered ? 'match' : 'total'}` : 'Loading...'}</p>
        </div>
        <ExportButtons list={kind === 'group' ? 'group-members' : 'llh-card'} status={tab} statusLabel={LABEL[tab]} />
      </div>

      <Progress kind={kind} />

      <div role="tablist" aria-label="Registration lists" className="mt-6 flex flex-wrap gap-1 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={!duplicates && tab === t.key}
            onClick={() => { setDuplicates(false); setTab(t.key); if (t.key === 'completed' || t.key === 'rejected') setCheck(''); restart(); }}
            className={`flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-semibold ${!duplicates && tab === t.key ? 'border-[#1f4fd8] text-[#1f4fd8]' : 'border-transparent text-text-secondary hover:text-foreground'}`}
          >
            {t.label}
            <span className={`rounded-full px-2 py-0.5 text-xs ${!duplicates && tab === t.key ? 'bg-[#e6eeff]' : 'bg-muted'}`}>{data?.counts[t.key] ?? '–'}</span>
          </button>
        ))}
        <button type="button" role="tab" aria-selected={duplicates} onClick={() => { setDuplicates(true); setChosen(new Set()); }} className={`flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-semibold ${duplicates ? 'border-[#1f4fd8] text-[#1f4fd8]' : 'border-transparent text-text-secondary hover:text-foreground'}`}>
          Duplicates
          <span className={`rounded-full px-2 py-0.5 text-xs ${groups.data?.length ? 'bg-[#fff0dc] text-[#8a4b00]' : 'bg-muted'}`}>{groups.data?.length ?? '–'}</span>
        </button>
      </div>

      {duplicates ? <Duplicates kind={kind} groups={groups.data} failed={!!groups.error} onDetails={(id) => setOpen({ what: 'details', id })} /> : <>

      <div className="mt-4 flex flex-wrap gap-3">
        <div className="relative w-full sm:w-96">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
          <Input type="search" aria-label="Search" placeholder="Name, number, place, job or ADM number" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} className="h-11 rounded-lg bg-card pl-9 text-base" />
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
        <Button type="button" variant="outline" className="min-h-11" aria-expanded={panel} aria-controls="advanced-search" onClick={() => setPanel(!panel)}><SlidersHorizontal className="size-4" /> Advanced search{used.length ? ` (${used.length})` : ''}</Button>
      </div>
      {panel && <AdvancedSearch key={JSON.stringify(advanced)} kind={kind} value={advanced} onSearch={(v) => { setAdvanced(v); restart(); }} />}
      {used.length > 0 && (
        <ul aria-label="Search in use" className="mt-3 flex flex-wrap items-center gap-2">
          {used.map((k) => (
            <li key={k}><button type="button" onClick={() => { setAdvanced(Object.fromEntries(Object.entries(advanced).filter(([x]) => x !== k))); restart(); }} aria-label={`Remove ${CHIP_LABEL[k]}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#e6eeff] px-4 text-sm font-medium text-[#1f4fd8]"><span>{CHIP_LABEL[k]}: <b>{chipText(k, advanced)}</b></span><X className="size-4" aria-hidden="true" /></button></li>
          ))}
          <li><button type="button" onClick={() => { setAdvanced({}); restart(); }} className="min-h-11 px-2 text-sm font-semibold text-[#1f4fd8] underline">Clear all</button></li>
        </ul>
      )}

      {(tab === 'pending' || tab === 'contacted') && (
        <div role="group" aria-label="Automatic check" className="mt-3 flex flex-wrap gap-2">
          {CHECKS.map((c) => (
            <button key={c.label} type="button" aria-pressed={check === c.key} onClick={() => { setCheck(c.key); restart(); }} className={`min-h-11 rounded-full border px-4 text-sm font-medium ${check === c.key ? 'border-[#1f4fd8] bg-[#e6eeff] text-[#1f4fd8]' : 'border-border bg-card text-text-secondary hover:text-foreground'}`}>
              {c.label} {data?.byCheck[c.count] ?? ''}
            </button>
          ))}
        </div>
      )}
      {(tab === 'completed' || tab === 'rejected') && !!toMessage.data?.total && (
        <Button className="mt-3 min-h-11" onClick={() => setOpen({ what: 'message' })}><Send className="size-4" /> {tab === 'completed' ? 'Message approved people' : 'Tell rejected people on WhatsApp'} ({toMessage.data.total})</Button>
      )}

      {items.length > 0 && data && (
        <div className="sticky top-0 z-10 mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3 shadow-sm">
          <label className="mr-2 flex min-h-11 items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="size-5" checked={allOnPage} disabled={busy} onChange={() => setChosen(allOnPage ? new Set() : new Set(items.map((r) => r.id)))} />
            {chosen.size > 0 ? `${chosen.size} chosen` : 'Choose this page'}
          </label>
          {chosen.size > 0 ? (
            others.map((t) => (
              <Button key={t.key} variant={t.key === 'completed' ? 'default' : 'outline'} className="min-h-11" disabled={busy} onClick={() => start(t.key, [...chosen])}>
                {t.key === 'completed' ? 'Approve' : t.key === 'rejected' ? 'Reject' : `Move to ${t.label}`}
              </Button>
            ))
          ) : tab === 'pending' ? (
            <>
              <Button className="min-h-11" disabled={busy} onClick={() => setOpen({ what: 'review' })}><Zap className="size-4" /> Quick review</Button>
              <Button
                variant="outline"
                className="min-h-11"
                disabled={busy}
                onClick={() => {
                  if (confirm(`Approve all ${data.total} pending ${filtered ? 'people that match your search' : 'people'}?`)) moveTo('completed', { from: tab, filters, asOf: data.asOf });
                }}
              >
                Approve all {data.total}{check === 'ok' ? ' that look right' : ''}
              </Button>
            </>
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
          {/* The person is often in another list. */}
          {filtered && others.some((t) => data.counts[t.key] > 0) && (
            <div className="flex flex-wrap justify-center gap-2">
              {others.filter((t) => data.counts[t.key] > 0).map((t) => <Button key={t.key} variant="outline" className="min-h-11" onClick={() => { setTab(t.key); restart(); }}>Found in {t.label}: {data.counts[t.key]}</Button>)}
            </div>
          )}
        </div>
      ) : (
        <ul className={`mt-3 flex flex-col gap-2 ${list.isPlaceholderData ? 'opacity-60' : ''}`}>
          {items.map((r) => (
            <li key={r.id} data-testid="registration" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 gap-3">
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
                  <span className="block font-medium break-words text-foreground">{r.memberNo ? `${formatMemberNo(r.memberNo)} · ` : ''}<button type="button" onClick={() => setOpen({ what: 'details', id: r.id })} className="text-left underline decoration-border max-lg:min-h-11 underline-offset-4 hover:text-[#1f4fd8]">{r.fullName}</button></span>
                  <span className="block"><PhoneNumber value={r.whatsappNumber} /></span>
                  <span className="block text-xs break-words">{r.profession ? `${r.profession} · ` : ''}UAE: {r.uaeLocation} · Kerala: {r.keralaLocation}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                    Registered {when.format(new Date(r.at))}
                    <CheckBadges r={r} />
                    {tab !== 'rejected' && r.issues.some((i) => i === 'sameName' || i === 'samePhone') && <button type="button" onClick={() => setOpen({ what: 'compare', id: r.id })} className="min-h-8 rounded-full border border-[#8a4b00] px-3 font-semibold text-[#8a4b00]">Compare</button>}
                    {r.reason && <span className="rounded-full bg-[#fdecec] px-2 py-0.5 font-medium text-[#a11d1d]">{r.reason}</span>}
                    {r.rejection && <span className="basis-full break-words">Note to the member: {r.rejection}</span>}
                    {(tab === 'completed' || tab === 'rejected') && r.messaged && <span className="rounded-full bg-[#e3f5ea] px-2 py-0.5 font-medium text-[#0b6b3a]">Messaged</span>}
                    {kind === 'group' && r.other && <span className="rounded-full bg-[#e6eeff] px-2 py-0.5 font-medium text-[#1f4fd8]">LLH card: {LABEL[r.other]}</span>}
                    {kind === 'llh' && <span className="rounded-full bg-[#e6eeff] px-2 py-0.5 font-medium text-[#1f4fd8]">{r.other ? `Member: ${LABEL[r.other]}` : 'No member number'}</span>}
                  </span>
                </span>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {tab !== 'completed' && (
                  <Button className="min-h-11" disabled={busy} onClick={() => start('completed', [r.id])}>
                    <CheckIcon className="size-4" /> Approve
                  </Button>
                )}
                {tab !== 'rejected' && <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => start('rejected', [r.id])}>Reject</Button>}
                {(tab === 'completed' || tab === 'rejected') && <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => start('pending', [r.id])}>Back to Pending</Button>}
                <WhatsAppLink kind={kind} r={r} />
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

      {data && <Pager page={page} totalPages={data.totalPages} onPage={(n) => { setPage(n); setChosen(new Set()); }} disabled={busy} />}
      {data && data.total > 25 && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-text-secondary">
          <span>{((page - 1) * pageSize + 1).toLocaleString('en-US')} to {Math.min(page * pageSize, data.total).toLocaleString('en-US')} of {data.total.toLocaleString('en-US')}</span>
          <label className="flex items-center gap-2">People on a page
            <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value) as typeof pageSize); restart(); }} className="h-11 rounded-[10px] border border-border bg-card px-3 text-base text-foreground">
              {[25, 50, 100].map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
        </div>
      )}

      </>}

      {open?.what === 'review' && <QuickReview kind={kind} filters={filters} total={data?.total ?? 0} onClose={() => { setOpen(null); restart(); }} />}
      {open?.what === 'message' && <MessageList kind={kind} status={tab === 'rejected' ? 'rejected' : 'completed'} total={toMessage.data?.total ?? 0} onClose={() => setOpen(null)} />}
      {open?.what === 'compare' && <Compare kind={kind} id={open.id} onClose={() => { setOpen(null); setChosen(new Set()); }} />}
      {open?.what === 'details' && <Details kind={kind} id={open.id} onClose={() => setOpen(null)} onMove={(to) => start(to, [open.id])} />}
      {open?.what === 'reject' && (
        <Dialog open onOpenChange={(o) => !o && setOpen(null)}>
          <DialogContent className={`${PANEL} gap-3 sm:max-w-md`}>
            <DialogTitle className="pr-10">Reject {open.ids.length === 1 ? 'this person' : `${open.ids.length} people`}</DialogTitle>
            <RejectReasons busy={busy} onPick={(reason, message) => { moveTo('rejected', { ids: open.ids }, reason, message); setOpen(null); }} onCancel={() => setOpen(null)} />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
