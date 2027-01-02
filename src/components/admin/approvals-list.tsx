'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { inferRouterOutputs } from '@trpc/server';
import { Briefcase, Building2, CalendarDays, Check, CircleAlert, CircleCheck, MessageCircleQuestion, MessagesSquare, Megaphone, Star, Tag, UserRound, X } from 'lucide-react';
import type { AppRouter } from '@/server/trpc/root';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';

type Post = inferRouterOutputs<AppRouter>['approvals']['list'][number];
const KINDS = {
  job: { label: 'Job', many: 'Jobs', Icon: Briefcase, tint: 'bg-[#e3f5ea] text-[#0b6b3a]' },
  listing: { label: 'Classified', many: 'Classifieds', Icon: Tag, tint: 'bg-[#e6eeff] text-[#1f4fd8]' },
  event: { label: 'Event', many: 'Events', Icon: CalendarDays, tint: 'bg-[#fff0dc] text-[#8a4b00]' },
  organisation: { label: 'Organisation', many: 'Organisations', Icon: Building2, tint: 'bg-[#ece9fb] text-[#4a3d8f]' },
  ask: { label: 'Community question', many: 'Community questions', Icon: MessagesSquare, tint: 'bg-[#e3f4f6] text-[#0b6e7a]' },
  answer: { label: 'Community answer', many: 'Community answers', Icon: MessagesSquare, tint: 'bg-[#e3f4f6] text-[#0b6e7a]' },
  notice: { label: 'Community notice', many: 'Community notices', Icon: Megaphone, tint: 'bg-[#e6eeff] text-[#1f4fd8]' },
  profile: { label: 'Network profile', many: 'Network profiles', Icon: UserRound, tint: 'bg-[#e3f4ef] text-[#0f766e]' },
  report: { label: 'Reported profile', many: 'Reported profiles', Icon: CircleAlert, tint: 'bg-[#fdecec] text-[#7a1414]' },
  post: { label: 'Network post', many: 'Network posts', Icon: MessagesSquare, tint: 'bg-[#e3f4ef] text-[#0f766e]' },
  question: { label: 'Question to a business', many: 'Business questions', Icon: MessageCircleQuestion, tint: 'bg-[#f1ebff] text-[#6d3fd6]' },
  jobReport: { label: 'Reported job', many: 'Reported jobs', Icon: CircleAlert, tint: 'bg-[#fdecec] text-[#7a1414]' },
  membership: { label: 'Member request', many: 'Member requests', Icon: UserRound, tint: 'bg-[#fff0dc] text-[#8a4b00]' },
  review: { label: 'Review', many: 'Reviews', Icon: Star, tint: 'bg-[#fdf3cf] text-[#7a5600]' },
} as const;
const when = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dubai' });

function PostCard({ post }: { post: Post }) {
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const decide = trpc.approvals.decide.useMutation({
    onSuccess: (_, { approve }) => {
      toast.success(post.kind === 'jobReport' ? (approve ? 'Job removed.' : 'Report closed. The job stays.') : post.kind === 'report' ? (approve ? 'Profile removed.' : 'Report closed. The profile stays.') : post.kind === 'membership' ? (approve ? 'Approved and saved.' : 'Rejected. Nothing was changed.') : approve ? 'Approved. It is on the website now.' : 'Rejected. It is not public.');
      void utils.approvals.invalidate();
      void utils.adminDashboard.invalidate();
    },
    onError: (err) => {
      toast.error(err.data?.code === 'CONFLICT' ? err.message : 'Could not save. Please try again.');
      if (err.data?.code === 'CONFLICT') void utils.approvals.invalidate();
    },
  });
  const { label, Icon, tint } = KINDS[post.kind];
  const long = post.text.length > 280;
  const act = (approve: boolean) => decide.mutate({ kind: post.kind, id: post.id, approve, note: note?.trim() || undefined, seen: new Date(post.at) });
  return (
    <li data-testid="approval" className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${tint}`}><Icon className="size-3.5" aria-hidden="true" /> {label}</span>
        <span>{post.by}, {when.format(new Date(post.at))}</span>
      </div>
      <h2 className="mt-2 text-lg font-bold break-words text-foreground">{post.title}</h2>
      {post.facts.length > 0 && <p className="mt-1 text-sm font-medium break-words text-foreground">{post.facts.join(' · ')}</p>}
      {post.warning && <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-[#a11d1d]"><CircleAlert className="size-4 shrink-0" aria-hidden="true" /> {post.warning}</p>}
      <p className="mt-2 text-sm break-words whitespace-pre-line text-text-secondary">{long && !open ? `${post.text.slice(0, 280)}...` : post.text}</p>
      {long && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-11 text-sm font-semibold text-[#1f4fd8] underline">{open ? 'Show less' : 'Read all'}</button>}
      {post.photos.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {post.photos.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- a member's uploaded photo of any size, seen only by admins
            <a key={src} href={src} target="_blank" rel="noopener noreferrer"><img src={src} alt={`Photo ${i + 1} of ${post.title}`} className="size-24 rounded-lg border border-border object-cover" /></a>
          ))}
        </div>
      )}
      {post.kind === 'jobReport' ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="destructive" className="min-h-11" disabled={decide.isPending} onClick={() => { if (window.confirm('Remove this job from the website?')) act(true); }}>Remove the job</Button>
          <Button variant="outline" className="min-h-11" disabled={decide.isPending} onClick={() => act(false)}>Keep the job</Button>
        </div>
      ) : post.kind === 'report' ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="destructive" className="min-h-11" disabled={decide.isPending} onClick={() => { if (window.confirm('Remove this profile from the network?')) act(true); }}>Remove the profile</Button>
          <Button variant="outline" className="min-h-11" disabled={decide.isPending} onClick={() => act(false)}>Keep the profile</Button>
        </div>
      ) : note === null ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button className="min-h-11 bg-[#0b6b3a] text-white hover:bg-[#095730]" disabled={decide.isPending} onClick={() => act(true)}><Check className="size-4" /> Approve</Button>
          <Button variant="outline" className="min-h-11" disabled={decide.isPending} onClick={() => setNote('')}><X className="size-4" /> Reject</Button>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-2">
          <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
            Note to {post.by} (optional, they will read this)
            <textarea rows={2} maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} className="rounded-lg border border-border bg-card p-3 text-sm font-normal" />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button variant="destructive" className="min-h-11" disabled={decide.isPending} onClick={() => act(false)}>Reject this post</Button>
            <Button variant="ghost" className="min-h-11" onClick={() => setNote(null)}>Cancel</Button>
          </div>
        </div>
      )}
    </li>
  );
}

/** Everything members posted that is not public yet, oldest first. */
export function ApprovalsList() {
  const { data, error } = trpc.approvals.list.useQuery();
  const [kind, setKind] = useState<Post['kind'] | ''>('');
  const posts = data ?? [];
  const shown = posts.filter((p) => !kind || p.kind === kind);
  const chip = (key: typeof kind, label: string, n: number) => (
    <button key={label} type="button" aria-pressed={kind === key} onClick={() => setKind(key)} className={`min-h-11 rounded-full border px-4 text-sm font-medium ${kind === key ? 'border-[#1f4fd8] bg-[#e6eeff] text-[#1f4fd8]' : 'border-border bg-card text-text-secondary hover:text-foreground'}`}>{label} {n}</button>
  );
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Approvals</h1>
      <p className="mt-1 text-sm text-text-secondary">Posts by members. Nobody else sees them until you approve. The person is told on the website.</p>
      {posts.length > 0 && (
        <div role="group" aria-label="Kind of post" className="mt-5 flex flex-wrap gap-2">
          {chip('', 'All', posts.length)}
          {(Object.keys(KINDS) as Post['kind'][]).map((k) => { const n = posts.filter((p) => p.kind === k).length; return n > 0 || kind === k ? chip(k, KINDS[k].many, n) : null; })}
        </div>
      )}
      {error ? (
        <p role="alert" className="mt-8 text-error">Could not load. Please refresh the page.</p>
      ) : !data ? (
        <p className="mt-8 text-text-secondary">Loading...</p>
      ) : shown.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-border bg-card py-14 text-center">
          <CircleCheck className="size-10 text-[#0b6b3a]" strokeWidth={1.5} aria-hidden="true" />
          <p className="font-medium text-foreground">Nothing is waiting.</p>
        </div>
      ) : (
        <ul className="mt-5 flex flex-col gap-3">{shown.map((p) => <PostCard key={p.kind + p.id} post={p} />)}</ul>
      )}
    </div>
  );
}
