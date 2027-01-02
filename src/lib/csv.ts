// CSV export helpers. Every CSV this app generates goes through these so
// that spreadsheet formula injection is handled in one place: a cell whose
// first character is = + - @ tab or CR is executed as a formula by Excel /
// Sheets, so it is prefixed with a single quote (the spreadsheet then shows
// it as text). Quoting/escaping of commas, quotes and newlines is handled
// too, so the helpers are safe to use for every cell.

const FORMULA_TRIGGER = /^[=+\-@\t\r]/;
// "+" and digits only is a phone number: it cannot run anything, and a quote in front would break the number.
const PHONE = /^\+\d{7,15}$/;

// Neutralise a raw string for use as a spreadsheet cell. Does not add CSV
// quoting — use with a CSV library (e.g. Papa.unparse) or `escapeCsvCell`.
export function neutralizeCsvFormula(value: string): string {
  return FORMULA_TRIGGER.test(value) && !PHONE.test(value) ? `'${value}` : value;
}

// One CSV cell: null/undefined become empty, Dates become ISO strings,
// formula triggers are neutralised, and the result is quoted when it
// contains a comma, quote or line break (or always, with quoteAll).
export function escapeCsvCell(value: unknown, options: { quoteAll?: boolean } = {}): string {
  const raw = value == null ? '' : value instanceof Date ? value.toISOString() : String(value);
  const safe = neutralizeCsvFormula(raw);
  if (options.quoteAll || /[",\r\n]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
  return safe;
}

// Full CSV document: header row plus data rows, joined with \n.
export function toCsv(headers: readonly string[], rows: readonly (readonly unknown[])[], options: { quoteAll?: boolean } = {}): string {
  const lines = [headers.map((h) => escapeCsvCell(h, options)).join(',')];
  for (const row of rows) lines.push(row.map((cell) => escapeCsvCell(cell, options)).join(','));
  return lines.join('\n');
}
