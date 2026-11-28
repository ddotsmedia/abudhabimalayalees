import Link from 'next/link';
import { Building2, Search, UserPlus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export function Hero() {
  return (
    <section className="bg-white px-4 py-16 sm:px-6 sm:py-24 border-b border-gray-200">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
        <h1 className="font-heading text-3xl leading-tight font-semibold sm:text-4xl md:text-5xl text-gray-900">
          Find Everything{' '}
          <span style={{ color: '#0066CC' }}>Malayalees</span>
          {' '}Need in Abu Dhabi
        </h1>
        <p className="max-w-xl text-base text-gray-600 sm:text-lg">
          Doctors, jobs, businesses, events and news &mdash; one trusted directory built for
          the Malayalee community in Abu Dhabi.
        </p>

        <form
          action="/search"
          method="get"
          role="search"
          className="mt-2 flex w-full max-w-lg flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400" />
            <Input
              type="search"
              name="q"
              aria-label="Search doctors, jobs, restaurants"
              placeholder="Search doctors, jobs, restaurants..."
              className="h-11 rounded-lg bg-white border border-gray-300 pl-9 text-sm focus:border-[#0066CC] focus:ring-2 focus:ring-[#4D99FF]/20"
            />
          </div>
          <Button
            type="submit"
            className="h-11 rounded-lg px-6 text-sm font-semibold text-white hover:opacity-90"
            style={{ backgroundColor: '#0066CC' }}
          >
            Search
          </Button>
        </form>

        {/* Business Registration CTAs */}
        <div className="flex w-full max-w-lg flex-col gap-2 sm:w-auto sm:flex-row mt-4">
          <Button
            variant="outline"
            render={<Link href="/adm-group-registration" />}
            className="h-11 w-full rounded-lg px-6 text-sm font-semibold border-2 border-[#0066CC] text-[#0066CC] hover:bg-blue-50 sm:w-auto"
          >
            <UserPlus className="size-4" />
            Join Abu Dhabi Malayalees
          </Button>
          <Button
            render={<Link href="/business-register" />}
            className="h-11 w-full rounded-lg px-6 text-sm font-semibold text-white hover:opacity-90 sm:w-auto"
            style={{ backgroundColor: '#0066CC' }}
          >
            <Building2 className="size-4" />
            Register Your Business
          </Button>
        </div>
      </div>
    </section>
  );
}
