// InteractUp's public Unstop page, as data. Unstop has no browser access, so the server asks and keeps the answer for 15 minutes.
const URL_ = 'https://unstop.com/api/public/organisation/1788161/opportunities?per_page=100';
export async function load() {
  const r = await fetch(URL_, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; website)', accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('Unstop answered ' + r.status);
  const j = await r.json(), L = Array.isArray(j.data) ? j.data : j.data.data, now = Date.now();
  const items = L.filter(x => x.type !== 'jobs' && x.status === 'LIVE').map(x => {
    const q = x.regn_requirement_one || {}, cash = (x.prizes || []).reduce((a, p) => a + (+p.cash || 0), 0);
    return { id: x.id, title: x.title, url: 'https://unstop.com/' + x.public_url, closes: q.end_regn_dt || x.end_date, opens: q.start_regn_dt, regs: x.registerCount || 0, online: x.region !== 'offline', cash };
  }).filter(x => Date.parse(x.closes) > now && !(Date.parse(x.opens) > now)).sort((a, b) => Date.parse(a.closes) - Date.parse(b.closes));
  return { at: new Date().toISOString(), total: L.length, regs: L.reduce((a, x) => a + (x.registerCount || 0), 0), views: L.reduce((a, x) => a + (x.viewsCount || 0), 0), items };
}
export default async function handler(req, res) {
  try { const d = await load(); res.setHeader('cache-control', 'public, s-maxage=900, stale-while-revalidate=86400'); res.status(200).json(d); }
  catch (e) { res.setHeader('cache-control', 'public, s-maxage=60'); res.status(502).json({ error: 'Unstop did not answer' }); }
}
