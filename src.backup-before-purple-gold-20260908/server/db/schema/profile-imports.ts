import { pgTable, uuid, varchar, text, jsonb, timestamp, unique, index } from 'drizzle-orm/pg-core';
import { members } from './members';
import { profileImportStatusEnum } from './enums';

// Advanced Security Phase 4, re-prompted — Feature 2. One row per
// (member, platform) — re-importing the same platform overwrites the
// prior suggestions rather than growing a history, same "current
// snapshot" shape as career_suggestions. `importedData` holds Claude's
// raw suggestion JSON (profileSummarySuggestion/skillAdditions/
// timelineSuggestions/missingInfo/improvementPriority — see
// src/lib/ai/linkedin-import.ts).
export type LinkedInImportSuggestions = {
  profileSummarySuggestion: string;
  skillAdditions: string[];
  timelineSuggestions: { title: string; company: string; description: string }[];
  missingInfo: string[];
  improvementPriority: string;
};

export const profileImports = pgTable(
  'profile_imports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    platform: varchar('platform', { length: 50 }).notNull(),
    importUrl: text('import_url').notNull(),
    importedData: jsonb('imported_data').$type<LinkedInImportSuggestions>(),
    status: profileImportStatusEnum('status').notNull().default('pending'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    unique('profile_imports_member_platform_unique').on(table.memberId, table.platform),
    index('profile_imports_member_id_idx').on(table.memberId),
    index('profile_imports_created_at_idx').on(table.createdAt),
  ]
);
