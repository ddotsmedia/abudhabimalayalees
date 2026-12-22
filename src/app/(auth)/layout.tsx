import Link from 'next/link';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { BrandTile } from '@/components/v2/v2-brand';
import { getUiVersion } from '@/lib/ui-version';

// Registration Phase 8.3 task 1 — this layout has no `SiteHeader` (no
// top nav at all on login/register/verify-*/2fa/forgot-reset-password),
// so the theme toggle that lives in `SiteHeader` for every other page
// never reached `/login`/`/register` — the exact two of this task's own
// four named pages that route through here. Placed top-end rather than
// inline with the centered logo so it doesn't disturb that layout.
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const v2 = (await getUiVersion()) === 'v2';
  return (
    <main id="main-content" tabIndex={-1} className="relative flex flex-1 flex-col items-center justify-center gap-8 bg-background px-4 py-12 sm:px-6 outline-none">
      {!v2 && (
        <div className="absolute top-4 end-4">
          <ThemeToggle />
        </div>
      )}
      <Link href="/" className="flex items-center gap-3">
        {v2 ? (
          <>
            <BrandTile className="size-14 rounded-2xl" />
            <span className="v2-head text-xl leading-tight font-bold">Abu Dhabi<br />Malayalees</span>
          </>
        ) : (
          <Logo />
        )}
      </Link>
      {children}
    </main>
  );
}
