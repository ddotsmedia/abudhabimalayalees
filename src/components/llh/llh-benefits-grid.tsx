import { HeartPulse, Percent, Clock, Users, Stethoscope, Gift } from 'lucide-react';

// LLH Privilege Card Registration — Modern UI Redesign task 2's own
// "benefits grid." Copy describes the program at the same level of
// specificity as the page's own pre-existing "hospital-partnership
// program" wording — no literal benefit list was given in the brief, so
// this is illustrative program-benefit copy, not a claim sourced from a
// real LLH partnership agreement.
const BENEFITS = [
  { Icon: Percent, title: 'Discounted Consultations', description: 'Reduced fees on doctor consultations across the LLH hospital network.' },
  { Icon: Stethoscope, title: 'Lab & Diagnostics Savings', description: 'Special rates on lab tests, scans, and diagnostic services.' },
  { Icon: Gift, title: 'Pharmacy Discounts', description: 'Savings on prescription and over-the-counter medicine purchases.' },
  { Icon: Clock, title: 'Priority Appointments', description: 'Faster scheduling and shorter wait times at partner locations.' },
  { Icon: Users, title: 'Family Coverage', description: 'Every registered family member gets their own privilege card.' },
  { Icon: HeartPulse, title: 'Community Support', description: 'Backed by the Abu Dhabi Malayalees community team, every step of the way.' },
] as const;

export function LlhBenefitsGrid() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {BENEFITS.map(({ Icon, title, description }) => (
        <div key={title} className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 shadow-sm">
          <span className="flex size-10 items-center justify-center rounded-full bg-success/10">
            <Icon className="size-5 text-success" strokeWidth={1.75} />
          </span>
          <p className="font-heading font-semibold text-foreground">{title}</p>
          <p className="text-sm text-text-secondary">{description}</p>
        </div>
      ))}
    </div>
  );
}
