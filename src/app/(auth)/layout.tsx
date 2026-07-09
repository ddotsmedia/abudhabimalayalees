import Link from 'next/link';
import { Logo } from '@/components/logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 bg-background px-4 py-12 sm:px-6">
      <Link href="/">
        <Logo />
      </Link>
      {children}
    </main>
  );
}
