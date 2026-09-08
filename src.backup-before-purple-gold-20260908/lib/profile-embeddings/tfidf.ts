// Profile Enhancement Phase 2.7 — a hand-rolled TF-IDF vectorizer (task's
// own "no external API needed" spec; no NLP/vector library exists
// anywhere in this repo's dependencies, checked before writing this).
// Deliberately simple: a fixed English stopword list, no stemming — good
// enough to weight distinctive occupation/skill/company terms above
// generic filler words, which is all "similar professionals" needs.

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'but', 'by',
  'for', 'from', 'had', 'has', 'have', 'he', 'her', 'his', 'i', 'if', 'in',
  'is', 'it', 'its', 'like', 'me', 'my', 'of', 'on', 'or', 'our', 'she',
  'so', 'some', 'that', 'the', 'their', 'them', 'they', 'this', 'to', 'up',
  'was', 'we', 'were', 'will', 'with', 'you', 'your', 'yours',
]);

// Splits on anything that isn't a letter/digit, lowercases, drops
// stopwords and single-character tokens (initials, stray punctuation
// remnants) — not "words," a real signal-carrying token.
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

export type TfidfCorpus = {
  vocabulary: string[];
  idf: number[];
};

// Smoothed IDF (log(N / (1 + df)) + 1, the same "+1" smoothing
// scikit-learn's TfidfVectorizer defaults to) so a term appearing in
// every document never divides down to a hard zero weight.
export function buildCorpus(documents: string[][]): TfidfCorpus {
  const docFrequency = new Map<string, number>();
  for (const tokens of documents) {
    for (const term of new Set(tokens)) {
      docFrequency.set(term, (docFrequency.get(term) ?? 0) + 1);
    }
  }

  const vocabulary = [...docFrequency.keys()].sort();
  const totalDocs = documents.length;
  const idf = vocabulary.map((term) => Math.log(totalDocs / (1 + (docFrequency.get(term) ?? 0))) + 1);

  return { vocabulary, idf };
}

// Raw term frequency (count / doc length) times this corpus's IDF —
// vector length/order always matches `corpus.vocabulary`, so any two
// vectors built from the same corpus are directly comparable.
export function vectorize(tokens: string[], corpus: TfidfCorpus): number[] {
  if (tokens.length === 0) return new Array(corpus.vocabulary.length).fill(0);

  const termCounts = new Map<string, number>();
  for (const term of tokens) {
    termCounts.set(term, (termCounts.get(term) ?? 0) + 1);
  }

  const vocabIndex = new Map(corpus.vocabulary.map((term, i) => [term, i]));
  const vector = new Array(corpus.vocabulary.length).fill(0);
  for (const [term, count] of termCounts) {
    const index = vocabIndex.get(term);
    if (index === undefined) continue; // term not in this corpus (shouldn't happen when built from the same batch)
    const tf = count / tokens.length;
    vector[index] = tf * corpus.idf[index];
  }
  return vector;
}

// Standard cosine similarity, clamped to [0, 1] — negative similarity
// can't occur with non-negative TF-IDF weights, but floating-point drift
// on a near-zero denominator (an all-empty-text profile) could otherwise
// produce a stray NaN or -0.
export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  const similarity = dot / (Math.sqrt(normA) * Math.sqrt(normB));
  return Math.max(0, Math.min(1, similarity));
}
