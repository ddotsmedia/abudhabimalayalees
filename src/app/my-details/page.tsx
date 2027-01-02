import { headers } from 'next/headers';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { StaticPage } from '@/components/static-page';
import { MyDetails } from '@/components/privilege/my-details';
import { buttonVariants } from '@/components/ui/button';

export const metadata = { title: 'My details | Abudhabi Malayalees', robots: { index: false, follow: false } };

export default async function MyDetailsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  return (
    <StaticPage title="My details">
      {session ? (
        <MyDetails />
      ) : (
        <div className="mx-auto flex w-full max-w-sm flex-col gap-3 text-center">
          <p className="text-text-secondary">Sign in to see everything you gave us.</p>
          <Link href="/login?redirect=/my-details" className={buttonVariants({ className: 'min-h-12' })}>Sign in</Link>
          <Link href="/register" className={buttonVariants({ variant: 'outline', className: 'min-h-12' })}>Create a login</Link>
          <p className="mt-3 text-sm text-text-secondary">No login? You can still correct your details with your membership number.</p>
          <Link href="/edit-registration" className="inline-flex min-h-11 items-center justify-center font-semibold text-[#0b4da2] underline">Edit my details</Link>
          <Link href="/find-my-number" className="inline-flex min-h-11 items-center justify-center font-semibold text-[#0b4da2] underline">Forgot my number</Link>
        </div>
      )}
    </StaticPage>
  );
}
