// The security headers. `--write` puts them in vercel.json; without it, the build stops if they no longer match the page that was just built.
import fs from 'node:fs'; import crypto from 'node:crypto';
const at = p => new URL('../' + p, import.meta.url), html = fs.readFileSync(at('dist/index.html'), 'utf8'), sha = s => `'sha256-${crypto.createHash('sha256').update(s).digest('base64')}'`;
const js = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => sha(m[1])), css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => sha(m[1]));
if (/\son\w+\s*=\s*["']/i.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) throw new Error('an inline event handler got into the page');
const csp = ["default-src 'none'", "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'", "frame-src 'none'", "form-action 'self'", `script-src 'self' ${js.join(' ')}`, "script-src-attr 'none'", `style-src 'self' ${css.join(' ')}`, "style-src-attr 'unsafe-inline'", "img-src 'self' data:", "font-src 'self'", "media-src 'self'", "connect-src 'self'", "worker-src 'none'", "manifest-src 'none'", 'upgrade-insecure-requests'].join('; ');
const h = o => Object.entries(o).map(([key, value]) => ({ key, value }));
const want = JSON.stringify({ framework: 'vite', rewrites: [{ source: '/(colleges|brands)', destination: '/index.html' }], headers: [
  { source: '/(assets|fonts)/(.*)', headers: h({ 'cache-control': 'public, max-age=31536000, immutable' }) },
  { source: '/(people|posters|audio|rooms)/(.*)', headers: h({ 'cache-control': 'public, max-age=86400, stale-while-revalidate=604800' }) },
  { source: '/(.*)', headers: h({ 'content-security-policy': csp, 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'strict-transport-security': 'max-age=63072000; includeSubDomains; preload', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-resource-policy': 'same-origin', 'permissions-policy': 'microphone=(self), web-share=(self), camera=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), hid=(), midi=(), display-capture=(), publickey-credentials-get=()' }) },
  { source: '/share.png', headers: h({ 'cross-origin-resource-policy': 'cross-origin' }) } // the link preview picture may be shown anywhere
] }, null, 2) + '\n';
if (process.argv.includes('--write')) { fs.writeFileSync(at('vercel.json'), want); console.log('vercel.json written'); }
else { // Vercel gives the build its own formatted copy of vercel.json, so the rules are compared, not the text: same rules, same order, same values
  const flat = t => JSON.parse(t).headers.flatMap(r => r.headers.map(x => `${r.source} ${x.key}: ${x.value}`)), A = flat(want), B = flat(fs.readFileSync(at('vercel.json'), 'utf8')), i = A.findIndex((x, k) => x !== B[k]);
  if (i >= 0 || A.length !== B.length) { console.error(`Security headers do not match this build. Run: npm run headers\n  the page needs ${A[i]}\n  vercel.json has ${B[i]}`); process.exit(1); } console.log('security headers match the build');
}
