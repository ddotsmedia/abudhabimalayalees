import { pgTable, pgEnum, uuid, text, varchar, boolean, integer, smallint, date, doublePrecision, jsonb, timestamp, primaryKey, index, uniqueIndex, check } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { user } from './auth';

// Healthcare directory (H1) — all new tables, additive only. Patient data lives ONLY in appointment_requests.
export const facilityTypeEnum = pgEnum('healthcare_facility_type', ['hospital', 'clinic', 'pharmacy', 'lab']);
export const doctorTitleEnum = pgEnum('doctor_title', ['gp', 'specialist', 'consultant']);
export const healthcareStatusEnum = pgEnum('healthcare_status', ['draft', 'published']);
export const appointmentModeEnum = pgEnum('appointment_mode', ['clinic', 'video']);
export const appointmentStatusEnum = pgEnum('appointment_status', ['new', 'confirmed', 'declined', 'done']);
export const healthcareReviewTargetEnum = pgEnum('healthcare_review_target', ['doctor', 'facility']);
export const healthcareReviewStatusEnum = pgEnum('healthcare_review_status', ['pending', 'approved']);

export const specialties = pgTable('specialties', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: varchar('slug', { length: 80 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  icon: varchar('icon', { length: 40 }),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const insurers = pgTable('insurers', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: varchar('slug', { length: 80 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
});

export const healthcareFacilities = pgTable(
  'healthcare_facilities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: varchar('slug', { length: 160 }).notNull().unique(),
    type: facilityTypeEnum('type').notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    area: varchar('area', { length: 120 }),
    address: text('address'),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    phone: varchar('phone', { length: 30 }),
    whatsapp: varchar('whatsapp', { length: 30 }),
    emergency24h: boolean('emergency_24h').notNull().default(false),
    services: text('services').array(),
    insurers: text('insurers').array(), // insurer slugs
    hours: jsonb('hours'),
    dohLicenceNo: varchar('doh_licence_no', { length: 60 }),
    verifiedAt: timestamp('verified_at'),
    verifiedByAdminId: text('verified_by_admin_id'),
    ownerUserId: text('owner_user_id').references(() => user.id, { onDelete: 'set null' }),
    status: healthcareStatusEnum('status').notNull().default('draft'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [index('healthcare_facilities_type_status_idx').on(t.type, t.status), index('healthcare_facilities_area_idx').on(t.area)]
);

export const doctors = pgTable(
  'doctors',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: varchar('slug', { length: 160 }).notNull().unique(),
    name: varchar('name', { length: 255 }).notNull(),
    photo: text('photo'),
    gender: varchar('gender', { length: 10 }),
    title: doctorTitleEnum('title').notNull().default('gp'),
    specialtyId: uuid('specialty_id').references(() => specialties.id, { onDelete: 'set null' }),
    subSpecialties: text('sub_specialties').array(),
    qualifications: text('qualifications'),
    yearsExp: integer('years_exp'),
    languages: text('languages').array(),
    dohLicenceNo: varchar('doh_licence_no', { length: 60 }),
    dohLicenceExpiry: date('doh_licence_expiry'),
    verifiedAt: timestamp('verified_at'),
    verifiedByAdminId: text('verified_by_admin_id'),
    videoConsult: boolean('video_consult').notNull().default(false),
    homeVisit: boolean('home_visit').notNull().default(false),
    feeFrom: integer('fee_from'), // AED
    about: text('about'),
    status: healthcareStatusEnum('status').notNull().default('draft'),
    userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [index('doctors_specialty_status_idx').on(t.specialtyId, t.status)]
);

export const doctorFacilities = pgTable(
  'doctor_facilities',
  {
    doctorId: uuid('doctor_id').notNull().references(() => doctors.id, { onDelete: 'cascade' }),
    facilityId: uuid('facility_id').notNull().references(() => healthcareFacilities.id, { onDelete: 'cascade' }),
    schedule: jsonb('schedule'), // { mon: [{from:'09:00',to:'13:00'}], ... } — slots are derived from this, never invented
  },
  (t) => [primaryKey({ columns: [t.doctorId, t.facilityId] }), index('doctor_facilities_facility_idx').on(t.facilityId)]
);

export const appointmentRequests = pgTable(
  'appointment_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    doctorId: uuid('doctor_id').references(() => doctors.id, { onDelete: 'set null' }),
    facilityId: uuid('facility_id').references(() => healthcareFacilities.id, { onDelete: 'set null' }),
    mode: appointmentModeEnum('mode').notNull().default('clinic'),
    preferredDate: date('preferred_date'),
    preferredSlot: varchar('preferred_slot', { length: 40 }),
    patientName: varchar('patient_name', { length: 255 }).notNull(),
    patientPhone: varchar('patient_phone', { length: 30 }).notNull(),
    patientEmail: varchar('patient_email', { length: 255 }),
    note: text('note'),
    status: appointmentStatusEnum('status').notNull().default('new'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('appointment_requests_status_idx').on(t.status, t.createdAt), check('appointment_requests_target_chk', sql`${t.doctorId} is not null or ${t.facilityId} is not null`)]
);

export const healthcareReviews = pgTable(
  'healthcare_reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    targetType: healthcareReviewTargetEnum('target_type').notNull(),
    targetId: uuid('target_id').notNull(), // doctors.id or healthcare_facilities.id (polymorphic, no FK)
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    ratingOverall: smallint('rating_overall').notNull(),
    ratingClarity: smallint('rating_clarity'),
    ratingWait: smallint('rating_wait'),
    ratingStaff: smallint('rating_staff'),
    ratingValue: smallint('rating_value'),
    text: text('text'),
    status: healthcareReviewStatusEnum('status').notNull().default('pending'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('healthcare_reviews_one_per_target').on(t.targetType, t.targetId, t.userId),
    index('healthcare_reviews_target_idx').on(t.targetType, t.targetId, t.status),
    check('healthcare_reviews_rating_chk', sql`${t.ratingOverall} between 1 and 5`),
  ]
);
