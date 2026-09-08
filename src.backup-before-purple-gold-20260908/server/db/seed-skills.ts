import 'dotenv/config';
import { db } from './index';
import { skills } from './schema';
import { slugify } from '@/lib/slugify';

// pnpm db:seed:skills — NOT pnpm db:seed (forbidden by session rules).
// This is catalog/reference data (the autocomplete's suggestion list),
// not fake demo content — same category as db:seed:businesses/db:seed:jobs'
// placeholder listings, just for a lookup table instead of user-facing
// records. Idempotent via onConflictDoNothing on the real `slug` unique
// constraint (safe to re-run), matching the schema's own uniqueness
// guarantee rather than a pre-check select. See BLOCKERS.md.
const SKILLS_BY_CATEGORY: Record<string, string[]> = {
  Technology: [
    'JavaScript', 'TypeScript', 'Python', 'Java', 'React', 'Node.js',
    'SQL', 'Cloud Computing', 'Cybersecurity', 'Data Analysis',
    'Data Science', 'Machine Learning', 'DevOps', 'UI/UX Design',
    'Mobile App Development', 'Network Administration', 'IT Support',
    'Software Testing', 'Database Administration',
  ],
  'Business & Management': [
    'Project Management', 'Business Analysis', 'Operations Management',
    'Strategic Planning', 'Team Leadership', 'Supply Chain Management',
    'Change Management', 'Process Improvement', 'Risk Management',
    'Vendor Management', 'Entrepreneurship',
  ],
  'Finance & Accounting': [
    'Accounting', 'Financial Analysis', 'Auditing', 'Taxation',
    'Bookkeeping', 'Budgeting', 'Investment Management', 'Banking',
    'Payroll Management',
  ],
  Healthcare: [
    'Nursing', 'General Medicine', 'Dentistry', 'Pharmacy',
    'Physiotherapy', 'Medical Laboratory', 'Radiology', 'Nutrition',
    'Public Health', 'Patient Care',
  ],
  Education: [
    'Teaching', 'Curriculum Development', 'Tutoring',
    'Early Childhood Education', 'Special Education',
    'Academic Research', 'Training & Development',
  ],
  Legal: [
    'Corporate Law', 'Contract Drafting', 'Legal Research', 'Compliance',
    'Intellectual Property', 'Immigration Law',
  ],
  'Sales & Marketing': [
    'Digital Marketing', 'Content Writing', 'Social Media Management',
    'SEO', 'Sales', 'Business Development', 'Public Relations',
    'Brand Management', 'Market Research', 'Copywriting',
  ],
  'Creative & Design': [
    'Graphic Design', 'Photography', 'Videography', 'Video Editing',
    'Interior Design', 'Animation', 'Fashion Design',
  ],
  'Trades & Engineering': [
    'Civil Engineering', 'Mechanical Engineering', 'Electrical Engineering',
    'Architecture', 'Construction Management', 'Plumbing', 'Welding',
    'HVAC Systems', 'Quantity Surveying', 'Interior Fit-out',
  ],
  'Hospitality & Service': [
    'Customer Service', 'Hotel Management', 'Event Planning',
    'Culinary Arts', 'Travel Consulting', 'Real Estate',
  ],
  Languages: [
    'Malayalam', 'English', 'Arabic', 'Hindi', 'Tamil',
  ],
};

async function main() {
  const rows = Object.entries(SKILLS_BY_CATEGORY).flatMap(([category, names]) =>
    names.map((name) => ({ name, slug: slugify(name), category }))
  );

  const inserted = await db.insert(skills).values(rows).onConflictDoNothing({ target: skills.slug }).returning({ id: skills.id });

  console.log(`Seeded ${inserted.length} skills, skipped ${rows.length - inserted.length} already present (of ${rows.length} total).`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
