// Unstop's list is somebody else's data, so nothing from it is trusted: every record is checked here, on the server and again in the browser.
export function link(v) {
  if (typeof v !== 'string' || !v || v.length > 1024 || /[\x00-\x20\x7f\\]/.test(v)) return null;
  try { const u = new URL(v, 'https://unstop.com/'); return u.origin === 'https://unstop.com' && !u.username && !u.password && u.pathname !== '/' ? u.href : null; } catch { return null; }
}
const date = v => typeof v === 'string' && v.length < 40 && Number.isFinite(Date.parse(v)), whole = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
export const valid = i => !!i && whole(i.id, 1e12) && i.id > 0 && typeof i.title === 'string' && i.title.trim().length > 0 && i.title.length <= 300 && !/[\x00-\x1f\x7f]|[\ud800-\udfff]/u.test(i.title) && date(i.closes) && (i.opens == null || date(i.opens)) && whole(i.regs, 1e6) && Number.isFinite(i.cash) && i.cash >= 0 && i.cash <= 1e9 && !!link(i.url);
export function clean(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.items)) return null;
  return { at: date(d.at) ? d.at : null, total: whole(d.total, 1e5) ? d.total : 0, regs: whole(d.regs, 1e8) ? d.regs : 0, items: d.items.slice(0, 100).filter(valid).map(i => ({ id: i.id, title: i.title.trim(), url: link(i.url), closes: i.closes, regs: i.regs, cash: i.cash })) };
}
