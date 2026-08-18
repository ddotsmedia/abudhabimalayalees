import Link from 'next/link';
import { Building2, Search, UserPlus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export function Hero() {
  return (
    <section className="bg-background px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
        <h1 className="font-heading text-3xl leading-tight font-semibold text-foreground sm:text-4xl md:text-5xl">
          Find Everything <span className="text-gold">Malayalees</span> Need in Abu Dhabi
        </h1>
        <p className="max-w-xl text-base text-text-secondary sm:text-lg">
          Doctors, jobs, businesses, events and news &mdash; one trusted directory built for
          the Malayalee community in Abu Dhabi.
        </p>

        <div className="mt-2 flex w-full max-w-lg flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
            <Input
              type="search"
              placeholder="Search doctors, jobs, restaurants..."
              className="h-11 rounded-lg bg-card pl-9 text-sm"
            />
          </div>
          <Button className="h-11 rounded-lg bg-gold px-6 text-sm font-semibold text-foreground hover:bg-gold/85">
            Search
          </Button>
        </div>

        {/* Expose Business Registration — mobile-first stack, side by
            side once there's room (sm:flex-row), same pattern as the
            search row above. Real gold brand color, not the brief's
            literal teal — this app has no teal token and every other
            primary CTA on this page already uses --gold. */}
        <div className="flex w-full max-w-lg flex-col gap-2 sm:w-auto sm:flex-row">
          <Button
            variant="outline"
            render={<Link href="/adm-group-registration" />}
            className="h-11 w-full rounded-lg px-6 text-sm font-semibold sm:w-auto"
          >
            <UserPlus className="size-4" />
            Join Abu Dhabi Malayalees
          </Button>
          <Button
            render={<Link href="/business-register" />}
            className="h-11 w-full rounded-lg bg-gold px-6 text-sm font-semibold text-gold-foreground hover:bg-gold/85 sm:w-auto"
          >
            <Building2 className="size-4" />
            Register Your Business
          </Button>
        </div>
      </div>
    </section>
  );
}
