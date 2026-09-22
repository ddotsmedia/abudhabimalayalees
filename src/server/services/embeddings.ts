import { OpenAI } from 'openai';
import { db } from '@/server/db';
import { businessEmbeddings } from '@/server/db/schema/business-embeddings';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function generateBusinessEmbedding(
  businessId: string,
  text: string,
  embeddingType: 'description' | 'reviews' | 'profile_summary' = 'description'
) {
  try {
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
    });

    const embedding = response.data[0].embedding;

    await db.insert(businessEmbeddings).values({
      businessId,
      embedding: JSON.stringify(embedding),
      sourceText: text,
      embeddingType,
      modelUsed: 'text-embedding-3-small',
    });

    console.log('✅ Embedding generated for business:', businessId);
    return embedding;
  } catch (error) {
    console.error('Error generating embedding:', error);
    throw error;
  }
}

export function calculateSimilarity(vec1: number[], vec2: number[]): number {
  if (vec1.length !== vec2.length) return 0;
  let dotProduct = 0;
  let norm1 = 0;
  let norm2 = 0;
  for (let i = 0; i < vec1.length; i++) {
    dotProduct += vec1[i] * vec2[i];
    norm1 += vec1[i] * vec1[i];
    norm2 += vec2[i] * vec2[i];
  }
  const denominator = Math.sqrt(norm1) * Math.sqrt(norm2);
  return denominator === 0 ? 0 : dotProduct / denominator;
}
