// READ-ONLY production crawl: anonymous GET only, max 2 req/s, same-origin pages, no cookies, no forms, no secrets.
// Usage: node scripts/reaudit-prod-crawl.mjs https://abudhabimalayalees.com out.json
import fs from 'node:fs';
const [base, out] = [process.argv[2], process.argv[3] ?? 'prod-crawl.json'];
if (!/^https:\/\/(www\.)?abudhabimalayalees\.com$/.test(base)) throw new Error('only the production origin is allowed');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; adm-reaudit-readonly)' };
const SKIP = /^\/(api|_next|uploads|socket\.io|private-files)(\/|$)|\.(png|jpe?g|webp|svg|ico|pdf|txt|mp4|css|js|woff2?)$/i;
const pat = (p) => p.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, ':uuid').replace(/\/[^/]*\d[^/]*(?=\/|$)/g, '/:n');
const results = []; const ext = new Map(); const seen = new Set(['/']); const queue = ['/'];
async function get(url) { await sleep(520); const hops = []; let u = url, res;
  for (let i = 0; i < 6; i++) { res = await fetch(u, { redirect: 'manual', headers: UA, signal: AbortSignal.timeout(20000) }); if (res.status >= 300 && res.status < 400 && res.headers.get('location')) { hops.push(`${res.status} ${u.replace(base, '')} -> ${res.headers.get('location').replace(base, '')}`); u = new URL(res.headers.get('location'), u).href; } else break; }
  return { res, hops, final: u }; }
const sm = await get(base + '/sitemap.xml'); const smText = await sm.res.text();
results.push({ url: '/sitemap.xml', status: sm.res.status, hops: sm.hops });
for (const m of smText.matchAll(/<loc>([^<]+)<\/loc>/g)) { const u = new URL(m[1]); const p = u.pathname + u.search; if (u.origin !== base) results.push({ url: m[1], status: 'sitemap-foreign-host' }); else if (!seen.has(p)) { seen.add(p); queue.push(p); } }
let n = 0;
while (queue.length && n++ < 200) {
  const p = queue.shift();
  try {
    const { res, hops, final } = await get(base + p); const ct = res.headers.get('content-type') ?? '';
    const row = { url: p, status: res.status, hops, final: final.replace(base, ''), problems: [] };
    if (res.status === 200 && ct.includes('text/html')) {
      const html = await res.text();
      if (/>\s*(undefined|null|NaN)\s*</.test(html)) row.problems.push('shows undefined/null/NaN');
      if (!/<title>[^<]{2,}/.test(html)) row.problems.push('no title');
      for (const m of html.matchAll(/<a\s[^>]*href="([^"]*)"/g)) {
        const h = m[1].replace(/&amp;/g, '&');
        if (h === '#' || h === '' || /^javascript:/i.test(h)) { row.problems.push(`dead anchor href="${h}"`); continue; }
        if (/^mailto:/.test(h)) { if (!/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+/.test(h)) row.problems.push('bad mailto ' + h); continue; }
        if (/^tel:/.test(h)) { if (!/^tel:\+?\d[\d\s().-]{6,}$/.test(h)) row.problems.push('bad tel ' + h); continue; }
        if (/^https?:\/\//.test(h) && !h.startsWith(base)) { if (!ext.has(h)) ext.set(h, p); continue; }
        if (h.startsWith('#')) continue;
        let q; try { const u = new URL(h, base + p); if (u.origin !== base) continue; q = (u.pathname.replace(/\/+$/, '') || '/') + u.search; } catch { continue; }
        if (SKIP.test(q.split('?')[0]) || seen.has(q)) continue;
        if ([...seen].filter((s) => pat(s.split('?')[0]) === pat(q.split('?')[0])).length >= 3) continue;
        seen.add(q); queue.push(q);
      }
    }
    results.push(row);
  } catch (e) { results.push({ url: p, status: 'ERR', problems: [String(e.message).slice(0, 80)] }); }
}
const extRes = [];
for (const [u, from] of ext) { await sleep(520); let st; try { let r = await fetch(u, { method: 'HEAD', redirect: 'follow', headers: UA, signal: AbortSignal.timeout(10000) }); if (r.status === 405 || r.status === 403) r = await fetch(u, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(10000) }); st = r.status; } catch (e) { st = 'ERR ' + String(e.message).slice(0, 50); } extRes.push({ url: u, from, status: st }); }
fs.writeFileSync(out, JSON.stringify({ results, ext: extRes }, null, 1));
console.log(`pages ${results.length}, external ${extRes.length}, non-200 ${results.filter((r) => r.status !== 200).length}`);
