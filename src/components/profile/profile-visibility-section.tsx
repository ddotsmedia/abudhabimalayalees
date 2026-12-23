import { Lock } from 'lucide-react';

/** Members are visible to admins only (lib/member-privacy.ts), so there is nothing to choose here. */
export function ProfileVisibilitySection() {
  return (
    <section className="flex items-start gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <Lock className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />
      <div>
        <h2 className="font-heading text-lg font-semibold text-foreground">Your profile is private</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Only you and the Abu Dhabi Malayalees admin team can see it. It is not listed on the website. If you post an ad or a job, the contact details you put in it are public.
        </p>
      </div>
    </section>
  );
}
