import { permanentRedirect } from 'next/navigation';

// /doctors is now the Healthcare section; keep old links and query params working.
export default async function DoctorsRedirect({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) for (const x of Array.isArray(v) ? v : v == null ? [] : [v]) q.append(k, x);
  const s = q.toString();
  permanentRedirect(`/healthcare${s ? `?${s}` : ''}`);
}
