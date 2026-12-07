// Builds the flow × check matrix from Playwright's JSON report.
// Test titles must look like:  "<flow> :: <a-k> :: <what is checked>"
import fs from 'node:fs';

const [, , input, output] = process.argv;
const report = JSON.parse(fs.readFileSync(input, 'utf8'));
const CHECKS = 'abcdefghijk'.split('');
const cells = new Map(); // flow -> check -> {pass, fail, skip, notes[]}

function walk(suite) {
  for (const spec of suite.specs ?? []) {
    const m = spec.title.match(/^(.+?) :: ([a-k]) :: (.+)$/);
    if (!m) continue;
    const [, flow, check, what] = m;
    const results = spec.tests.flatMap((t) => t.results);
    const status = results.some((r) => r.status === 'failed' || r.status === 'timedOut') ? 'fail' : results.every((r) => r.status === 'skipped') ? 'skip' : 'pass';
    const row = cells.get(flow) ?? new Map();
    const cell = row.get(check) ?? { pass: 0, fail: 0, skip: 0, notes: [] };
    cell[status]++;
    if (status === 'fail') cell.notes.push(`${what}: ${(results.find((r) => r.error)?.error?.message ?? '').split('\n')[0].slice(0, 160)}`);
    row.set(check, cell);
    cells.set(flow, row);
  }
  for (const s of suite.suites ?? []) walk(s);
}
for (const s of report.suites ?? []) walk(s);

const mark = (c) => (!c ? 'N/A' : c.fail ? `FAIL (${c.fail})` : c.pass ? 'PASS' : 'SKIP');
let md = `| Flow | ${CHECKS.join(' | ')} |\n|---|${CHECKS.map(() => '---').join('|')}|\n`;
const fails = [];
for (const [flow, row] of [...cells].sort(([a], [b]) => a.localeCompare(b))) {
  md += `| ${flow} | ${CHECKS.map((k) => mark(row.get(k))).join(' | ')} |\n`;
  for (const [k, c] of row) for (const n of c.notes) fails.push(`- **${flow} (${k})** — ${n}`);
}
const totals = { pass: 0, fail: 0, skip: 0 };
for (const row of cells.values()) for (const c of row.values()) { totals.pass += c.pass; totals.fail += c.fail; totals.skip += c.skip; }
md += `\n**Checks:** ${totals.pass} pass · ${totals.fail} fail · ${totals.skip} skipped\n`;
if (fails.length) md += `\n### Failures\n${fails.join('\n')}\n`;
fs.mkdirSync(output.replace(/[^/\\]+$/, '') || '.', { recursive: true });
fs.writeFileSync(output, md);
console.log(md);
