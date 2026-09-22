import { pgTable, uuid, text, timestamp, index } from 'drizzle-orm/pg-core';

export const businessEmbeddings = pgTable(
  'business_embeddings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id').notNull(),
    embedding: text('embedding').notNull(),
    sourceText: text('source_text').notNull(),
    embeddingType: text('embedding_type').notNull().default('description'),
    modelUsed: text('model_used').notNull().default('text-embedding-3-small'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    index('business_embeddings_business_id_idx').on(table.businessId),
    index('business_embeddings_type_idx').on(table.embeddingType),
  ]
);

export type BusinessEmbedding = typeof businessEmbeddings.$inferSelect;
export type NewBusinessEmbedding = typeof businessEmbeddings.$inferInsert;
