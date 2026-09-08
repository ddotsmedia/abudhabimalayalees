import 'dotenv/config';
import { db } from './index';
import { professions } from './schema';

// pnpm db:seed:professions — NOT pnpm db:seed (forbidden by session
// rules). Default profession catalog for the registration-time picker
// (task's own literal list, grouped by category). Idempotent via
// onConflictDoUpdate on the real `(name, category)` composite unique
// constraint (not `name` alone — this list reuses "Other" across 4
// categories, see professions.ts's own schema comment), same
// upsert-by-real-constraint pattern as db:seed:badges/db:seed:skills —
// safe to re-run after editing an icon/description below, and
// reactivates (deletedAt: null, isActive: true) a row an admin had
// previously soft-deleted/deactivated through /admin/professions, since
// re-running this script is an explicit "restore the defaults" action,
// not a background sync.
const DEFAULT_PROFESSIONS: { name: string; category: (typeof professions.$inferInsert)['category']; icon: string; description: string }[] = [
  // job_seeker — career-level tiers.
  { name: 'Entry Level', category: 'job_seeker', icon: '🌱', description: '0-2 years of experience, starting out in a field.' },
  { name: 'Mid-level', category: 'job_seeker', icon: '📈', description: '2-5 years of experience, established individual contributor.' },
  { name: 'Senior', category: 'job_seeker', icon: '🎯', description: '5+ years of experience, deep expertise in a field.' },
  { name: 'Executive', category: 'job_seeker', icon: '👔', description: 'Director level and above.' },

  // freelancer — service types.
  { name: 'Developer', category: 'freelancer', icon: '💻', description: 'Software, web, or app development services.' },
  { name: 'Designer', category: 'freelancer', icon: '🎨', description: 'Graphic, UI/UX, or product design services.' },
  { name: 'Writer', category: 'freelancer', icon: '✍️', description: 'Content, copywriting, or editorial services.' },
  { name: 'Consultant', category: 'freelancer', icon: '💼', description: 'Business, strategy, or management consulting.' },
  { name: 'Marketer', category: 'freelancer', icon: '📊', description: 'Digital marketing, SEO, or social media services.' },
  { name: 'Other', category: 'freelancer', icon: '🧩', description: 'Any other freelance service type.' },

  // business — business types.
  { name: 'Restaurant', category: 'business', icon: '🍽️', description: 'Food and beverage establishments.' },
  { name: 'Retail', category: 'business', icon: '🛍️', description: 'Shops and consumer goods retailers.' },
  { name: 'Service', category: 'business', icon: '🔧', description: 'Professional or personal service businesses.' },
  { name: 'Manufacturing', category: 'business', icon: '🏭', description: 'Production and manufacturing businesses.' },
  { name: 'Online', category: 'business', icon: '🌐', description: 'E-commerce and online-only businesses.' },
  { name: 'Other', category: 'business', icon: '🏢', description: 'Any other business type.' },

  // educator — teaching roles.
  { name: 'Teacher', category: 'educator', icon: '👨‍🏫', description: 'K-12 or subject-specific teaching.' },
  { name: 'Coach', category: 'educator', icon: '🏆', description: 'Sports, life, or performance coaching.' },
  { name: 'Trainer', category: 'educator', icon: '🎤', description: 'Corporate or skills training.' },
  { name: 'Tutor', category: 'educator', icon: '📚', description: 'One-on-one or small group tutoring.' },
  { name: 'Instructor', category: 'educator', icon: '🎓', description: 'Course or workshop instruction.' },
  { name: 'Other', category: 'educator', icon: '🧑‍🏫', description: 'Any other educator role.' },

  // recruiter — recruiting roles.
  { name: 'HR Manager', category: 'recruiter', icon: '🧑‍💼', description: 'In-house human resources management.' },
  { name: 'Recruitment Agency', category: 'recruiter', icon: '🏬', description: 'Third-party recruitment agency staff.' },
  { name: 'Talent Scout', category: 'recruiter', icon: '🔍', description: 'Sourcing and identifying candidates.' },
  { name: 'Other', category: 'recruiter', icon: '🗂️', description: 'Any other recruiting role.' },
];

async function main() {
  for (const def of DEFAULT_PROFESSIONS) {
    await db
      .insert(professions)
      .values({ name: def.name, category: def.category, icon: def.icon, description: def.description })
      .onConflictDoUpdate({
        target: [professions.name, professions.category],
        set: { icon: def.icon, description: def.description, deletedAt: null, isActive: true },
      });
  }

  console.log(`Seeded ${DEFAULT_PROFESSIONS.length} professions (upserted by name; safe to re-run).`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
