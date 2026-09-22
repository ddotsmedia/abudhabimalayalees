-- Add business_embeddings table for AI recommendations
-- Stores vector embeddings of business profiles for semantic search

CREATE TABLE IF NOT EXISTS business_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL,
  embedding TEXT NOT NULL,
  source_text TEXT NOT NULL,
  embedding_type TEXT NOT NULL DEFAULT 'description',
  model_used TEXT NOT NULL DEFAULT 'text-embedding-3-small',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create indexes for fast queries
CREATE INDEX IF NOT EXISTS business_embeddings_business_id_idx ON business_embeddings(business_id);
CREATE INDEX IF NOT EXISTS business_embeddings_type_idx ON business_embeddings(embedding_type);

-- Enable pgvector extension for vector search (if not already enabled)
CREATE EXTENSION IF NOT EXISTS vector;

-- Optional: Create vector index for semantic similarity search
-- CREATE INDEX IF NOT EXISTS embedding_index ON business_embeddings USING hnsw (embedding vector_cosine_ops);
