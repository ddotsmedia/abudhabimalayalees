import 'dotenv/config';
import { and, eq } from 'drizzle-orm';
import { db } from './index';
import { jobs, user } from './schema';

// pnpm db:seed:jobs — NOT pnpm db:seed (forbidden by session rules). The
// legacy MongoDB's `jobs` collection is genuinely empty (0 documents,
// confirmed via the same read-only docker exec used for Phase 3/4 — see
// BLOCKERS.md Phase 5), so there is no real data to port. These are
// clearly-fictional placeholder listings, idempotent by title+company
// (safe to re-run). Posted by the Phase 2 seeded admin account.
const SEED_ADMIN_EMAIL = 'admin@abudhabimalayalees.com';

const PLACEHOLDER_JOBS = [
  {
    title: 'Registered Nurse',
    company: 'Burjeel Hospital',
    area: 'Musaffah',
    employmentType: 'full_time' as const,
    remoteType: 'onsite' as const,
    industry: 'Healthcare',
    experienceLevel: 'mid' as const,
    skills: ['Patient Care', 'ICU', 'DOH License'],
    description: 'Seeking a licensed Registered Nurse for our critical care unit. DOH license required, Malayalam speakers preferred for patient communication.',
    salaryMin: 6000,
    salaryMax: 9000,
    salaryVisible: true,
    applyMethod: 'email' as const,
    applyEmail: 'careers@burjeel.example.com',
  },
  {
    title: 'Accountant',
    company: 'Gulf Kerala Travels',
    area: 'Abu Dhabi City',
    employmentType: 'full_time' as const,
    remoteType: 'onsite' as const,
    industry: 'Finance',
    experienceLevel: 'mid' as const,
    skills: ['Tally', 'VAT Filing', 'Excel'],
    description: 'Handle day-to-day bookkeeping, VAT filing and payroll for a growing travel agency. 3+ years UAE accounting experience preferred.',
    salaryMin: null,
    salaryMax: null,
    salaryVisible: false,
    applyMethod: 'internal' as const,
  },
  {
    title: 'Software Engineer (Frontend)',
    company: 'ADNOC Digital',
    area: 'Abu Dhabi City',
    employmentType: 'full_time' as const,
    remoteType: 'hybrid' as const,
    industry: 'Technology',
    experienceLevel: 'senior' as const,
    skills: ['React', 'TypeScript', 'Next.js'],
    description: 'Build internal dashboards and public-facing tools. Hybrid role, 3 days on-site. Strong React/TypeScript background required.',
    salaryMin: 15000,
    salaryMax: 22000,
    salaryVisible: true,
    applyMethod: 'external_url' as const,
    applyUrl: 'https://careers.adnoc-digital.example.com/jobs/frontend-engineer',
  },
  {
    title: 'Delivery Driver',
    company: 'Kerala Fresh Grocery',
    area: 'Khalifa City',
    employmentType: 'part_time' as const,
    remoteType: 'onsite' as const,
    industry: 'Retail',
    experienceLevel: 'entry' as const,
    skills: ['UAE Driving License'],
    description: 'Part-time delivery driver for grocery orders across Khalifa City. Valid UAE light vehicle license required.',
    salaryMin: 2500,
    salaryMax: 3000,
    salaryVisible: true,
    applyMethod: 'internal' as const,
  },
  {
    title: 'Salon Stylist',
    company: 'Coral Salon & Spa',
    area: 'Mohammed Bin Zayed City',
    employmentType: 'full_time' as const,
    remoteType: 'onsite' as const,
    industry: 'Beauty & Wellness',
    experienceLevel: 'mid' as const,
    skills: ['Hair Styling', 'Bridal Makeup'],
    description: 'Experienced stylist wanted for a busy ladies salon. Bridal makeup experience a strong plus.',
    salaryMin: null,
    salaryMax: null,
    salaryVisible: false,
    applyMethod: 'email' as const,
    applyEmail: 'jobs@coralsalon.example.com',
  },
  {
    title: 'Marketing Intern',
    company: 'Abu Dhabi Malayalees Community',
    area: 'Abu Dhabi City',
    employmentType: 'internship' as const,
    remoteType: 'remote' as const,
    industry: 'Marketing',
    experienceLevel: 'entry' as const,
    skills: ['Social Media', 'Content Writing'],
    description: 'Support our community outreach and social media presence. Great opportunity for students or recent graduates.',
    salaryMin: null,
    salaryMax: null,
    salaryVisible: false,
    applyMethod: 'internal' as const,
  },
];

async function main() {
  const [admin] = await db.select({ id: user.id }).from(user).where(eq(user.email, SEED_ADMIN_EMAIL)).limit(1);
  if (!admin) {
    console.error(`Seed admin ${SEED_ADMIN_EMAIL} not found. Run pnpm db:seed:demo first.`);
    process.exit(1);
  }

  let inserted = 0;
  let skipped = 0;

  for (const j of PLACEHOLDER_JOBS) {
    const [existing] = await db
      .select({ id: jobs.id })
      .from(jobs)
      .where(and(eq(jobs.title, j.title), eq(jobs.company, j.company)))
      .limit(1);

    if (existing) {
      skipped++;
      continue;
    }

    await db.insert(jobs).values({ ...j, posterId: admin.id });
    inserted++;
  }

  console.log(`Seeded ${inserted} placeholder jobs, skipped ${skipped} already present.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
