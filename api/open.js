// InteractUp's public Unstop page, as data. Unstop has no browser access, so the server asks and keeps the answer for 15 minutes.
// The address is fixed, nothing the visitor sends is used, and nothing Unstop sends is trusted until it has been checked.
import { link, valid } from '../src/feed.js';
const FROM = 'https://unstop.com/api/public/organisation/1788161/opportunities?per_page=100', CAP = 2 * 1024 * 1024;
async function read(r) {
  if (!r.ok || !r.body || !/^application\/json\b/i.test(r.headers.get('content-type') || '') || +r.headers.get('content-length') > CAP) throw new Error('bad answer');
  let n = 0; const parts = []; for await (const c of r.body) { n += c.byteLength; if (n > CAP) throw new Error('too big'); parts.push(c); }
  const { data } = JSON.parse(Buffer.concat(parts).toString('utf8')), rows = Array.isArray(data) ? data : data?.data; if (!Array.isArray(rows)) throw new Error('not a list');
  return rows.slice(0, 100).filter(x => x && typeof x === 'object' && !Array.isArray(x));
}
const count = v => (Number.isSafeInteger(+v) && +v >= 0 ? +v : 0);
export async function load() {
  const L = await read(await fetch(FROM, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; website)', accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(8000) })), now = Date.now();
  const items = L.filter(x => x.type !== 'jobs' && x.status === 'LIVE').map(x => {
    const q = x.regn_requirement_one || {}, cash = (Array.isArray(x.prizes) ? x.prizes : []).reduce((a, p) => a + count(p?.cash), 0);
    return { id: x.id, title: x.title, url: link(x.public_url), closes: q.end_regn_dt || x.end_date, opens: q.start_regn_dt, regs: count(x.registerCount), cash };
  }).filter(x => valid(x) && Date.parse(x.closes) > now && !(Date.parse(x.opens) > now)).map(({ opens, ...x }) => x).sort((a, b) => Date.parse(a.closes) - Date.parse(b.closes));
  return { at: new Date().toISOString(), total: L.length, regs: L.reduce((a, x) => a + count(x.registerCount), 0), items };
}
export default async function handler(req, res) {
  res.setHeader('content-type', 'application/json; charset=utf-8'); res.setHeader('cache-control', 'no-store');
  const send = (code, d) => { res.statusCode = code; res.end(req.method === 'HEAD' ? undefined : JSON.stringify(d)); };
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.setHeader('allow', 'GET, HEAD'); return send(405, { error: 'Method not allowed' }); }
  if ((req.url || '').includes('?')) return send(400, { error: 'No parameters' }); // or anybody could get past the 15-minute memory by adding ?1, ?2, ?3
  try { const d = await load(); res.setHeader('cache-control', 'public, max-age=0, s-maxage=900, stale-while-revalidate=86400'); return send(200, d); } catch { return send(502, { error: 'Unstop did not answer' }); }
}
