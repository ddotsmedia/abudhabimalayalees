import { redirect } from 'next/navigation';

// Members are visible to admins only (see lib/member-privacy.ts), so there is no public list. Old links go to Community.
export default function Page() {
  redirect('/community');
}
