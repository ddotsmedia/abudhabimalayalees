import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { db } from './index';
import { businesses } from './schema';

// pnpm db:seed:businesses — NOT pnpm db:seed (forbidden by session rules).
// The legacy MongoDB's `businesses` collection is genuinely empty (0
// documents, confirmed via the same read-only docker exec used for the
// Phase 3 members migration — see BLOCKERS.md Phase 4 #26), so there is no
// real data to port. These are clearly-fictional placeholder listings,
// idempotent by name (safe to re-run).
const PLACEHOLDER_BUSINESSES = [
  {
    name: 'Malabar Spice Kitchen',
    category: 'restaurant' as const,
    description: 'Authentic Kerala home-style cooking — appam, fish curry and biryani, dine-in or delivery.',
    phone: '+971-50-100-1001',
    whatsapp: '+971-50-100-1001',
    email: 'hello@malabarspicekitchen.example.com',
    website: 'https://malabarspicekitchen.example.com',
    area: 'Musaffah',
    address: 'Shop 4, Musaffah Industrial Area M-9',
    isFeatured: true,
  },
  {
    name: 'Kerala Fresh Grocery',
    category: 'grocery' as const,
    description: 'Kerala groceries, spices and fresh produce imported weekly.',
    phone: '+971-50-100-1002',
    whatsapp: '+971-50-100-1002',
    email: null,
    website: null,
    area: 'Khalifa City',
    address: 'Al Reef Downtown, Khalifa City',
    isFeatured: false,
  },
  {
    name: 'Dr. Thomas Family Clinic',
    category: 'medical' as const,
    description: 'General practice and family medicine, Malayalam and English spoken.',
    phone: '+971-2-100-1003',
    whatsapp: null,
    email: 'clinic@drthomas.example.com',
    website: null,
    area: 'Abu Dhabi City',
    address: 'Electra Street, Abu Dhabi',
    isFeatured: true,
  },
  {
    name: 'Gulf Kerala Travels',
    category: 'travel' as const,
    description: 'Flight bookings, visa assistance and holiday packages to Kerala and beyond.',
    phone: '+971-50-100-1004',
    whatsapp: '+971-50-100-1004',
    email: 'bookings@gulfkeralatravels.example.com',
    website: 'https://gulfkeralatravels.example.com',
    area: 'Abu Dhabi City',
    address: 'Hamdan Street, Abu Dhabi',
    isFeatured: false,
  },
  {
    name: 'Coral Salon & Spa',
    category: 'salon' as const,
    description: 'Ladies salon offering haircare, bridal makeup and spa treatments.',
    phone: null,
    whatsapp: '+971-50-100-1005',
    email: null,
    website: null,
    area: 'Mohammed Bin Zayed City',
    address: 'MBZ City, Zone 8',
    isFeatured: false,
  },
  {
    name: 'Nambiar Typing & Documents',
    category: 'typing' as const,
    description: 'Typing centre for visa, labour and government document services.',
    phone: '+971-50-100-1006',
    whatsapp: '+971-50-100-1006',
    email: 'info@nambiartyping.example.com',
    website: null,
    area: 'Al Ain',
    address: 'Al Ain City Centre area',
    isFeatured: false,
  },
];

async function main() {
  let inserted = 0;
  let skipped = 0;

  for (const b of PLACEHOLDER_BUSINESSES) {
    const [existing] = await db
      .select({ id: businesses.id })
      .from(businesses)
      .where(eq(businesses.name, b.name))
      .limit(1);

    if (existing) {
      skipped++;
      continue;
    }

    await db.insert(businesses).values(b);
    inserted++;
  }

  console.log(`Seeded ${inserted} placeholder businesses, skipped ${skipped} already present.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
