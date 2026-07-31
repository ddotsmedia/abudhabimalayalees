// Advanced Business Registration Form, round 2 — Step 2's 3-tier name
// check ("green available / orange similar name exists / red already
// registered"). This codebase's own established precedent (SEO Phase
// 4.1 task 1, see BLOCKERS.md #185) deliberately rejected a general
// fuzzy-matching engine for duplicate detection, using an exact-after-
// normalization check instead — but that was for a different feature
// (silently flagging likely-duplicate rows in an admin audit) where a
// false positive is a real cost. Here, "similar" is a disclosed,
// explicit UI hint the user themselves reacts to (not an automated
// flag), and the task's own worked example is explicitly a near-miss
// case a plain exact match can't catch — so a small, bounded edit-
// distance check is the right-sized tool for this one case, not a
// general "fuzzy matching engine." Deliberately simple (classic DP
// Levenshtein, O(n*m)) and only ever run over a short, already-`ilike`-
// prefiltered candidate set (see businesses.ts's own comment on
// `checkNameAvailability`) — never a full-table scan.
export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prevRow = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const currRow = [i];
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      currRow[j] = Math.min(currRow[j - 1] + 1, prevRow[j] + 1, prevRow[j - 1] + cost);
    }
    prevRow = currRow;
  }
  return prevRow[n];
}

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

// A name is "similar" (not identical, not unrelated) when its edit
// distance is small relative to length — a fixed ratio rather than a
// fixed absolute distance, so "Al Noor Cafe" vs "Al Noor Café" (short
// strings, 1-char diff) and "International Trading Company LLC" vs a
// 1-word-off variant (long strings) are both judged sensibly instead of
// one fixed threshold being too strict for long names and too loose for
// short ones.
export function isSimilarName(a: string, b: string): boolean {
  const na = normalize(a);
  const nb = normalize(b);
  if (na === nb) return false; // exact match is "taken," not "similar"
  const distance = levenshteinDistance(na, nb);
  const maxLen = Math.max(na.length, nb.length);
  if (maxLen === 0) return false;
  return distance / maxLen <= 0.25;
}

export function isExactName(a: string, b: string): boolean {
  return normalize(a) === normalize(b);
}
