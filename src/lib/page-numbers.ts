/** The page numbers to show: first, last, and the ones around the current page. `null` is a gap. */
export function pageNumbers(page: number, total: number, around = 1): (number | null)[] {
  const keep = new Set([1, total]);
  // Near an end, show as many numbers as in the middle, so the buttons do not jump about.
  const from = Math.max(1, Math.min(page - around, total - 2 * around - 2));
  const to = Math.min(total, Math.max(page + around, 2 * around + 3));
  for (let n = from; n <= to; n++) keep.add(n);
  const out: (number | null)[] = [];
  let last = 0;
  for (const n of [...keep].sort((a, b) => a - b)) {
    if (n - last === 2) out.push(n - 1);
    else if (n - last > 2) out.push(null);
    out.push(n);
    last = n;
  }
  return out;
}
