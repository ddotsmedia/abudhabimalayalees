import { headers } from 'next/headers';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { canBrowse, listNetwork, myNetworkProfile } from '@/lib/network';
import { NETWORK_INDUSTRIES } from '@/lib/network-options';
import { Avatar } from '@/components/network/bits';

/** On a job page, for network members only: who offers referrals, in the job's industry where it matches one. */
export async function JobReferrals({ industry }: { industry: string | null }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !canBrowse(await myNetworkProfile(session.user.id), session.user.role === 'admin')) return null;
  const match = NETWORK_INDUSTRIES.find((i) => i.toLowerCase() === industry?.trim().toLowerCase());
  const { rows, total } = await listNetwork({ q: '', page: 1, area: [], industry: match ? [match] : [], help: ['helpReferral'], experience: [], language: [], district: [], status: [], viewer: session.user.id });
  if (total === 0) return null;
  return (
    <aside aria-label="Members who offer referrals" className="mx-auto mb-12 w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-border bg-card p-4">
      <h2 className="font-bold text-foreground">Members who offer job referrals{match ? ` in ${match}` : ''}</h2>
      <ul className="mt-2 flex flex-col gap-2">
        {rows.slice(0, 4).map((r) => (
          <li key={r.id}>
            <Link href={`/network/${r.id}`} className="flex min-h-11 items-center gap-3">
              <Avatar image={r.image} name={r.displayName} size="size-11 shrink-0 text-lg" />
              <span className="min-w-0 break-words"><span className="font-semibold underline">{r.displayName}</span><span className="block text-sm text-text-secondary">{r.jobTitle}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      {total > 4 && <Link href={`/network?help=helpReferral${match ? `&industry=${encodeURIComponent(match)}` : ''}`} className="inline-flex min-h-11 items-center underline">See all {total}</Link>}
    </aside>
  );
}
