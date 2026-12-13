import { defineConfig } from 'vite';
import fs from 'node:fs';
const logo = JSON.parse(fs.readFileSync(new URL('./src/data/logo.json', import.meta.url)));
const dots = [[859.5, 881], [975.5, 882], [1091, 881]];
const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<path id="lg-grey" d="${logo.grey}"/><path id="lg-bub" fill-rule="evenodd" d="${logo.bub}"/><path id="lg-pod" fill-rule="evenodd" d="${logo.pod}"/><path id="lg-text" fill-rule="evenodd" d="${logo.text}"/><path id="vb" d="M-102 88.2A142.5 126.3 0 1 1 -64 112.8C-82 126 -104 137 -129 137C-116 123 -106 108 -102 88.2Z"/>
</defs></svg>`;
const mark = (cls, live) => `<svg class="${cls}" viewBox="260 340 1484 1510" role="img" aria-label="InteractUp"><g class="lg-g" transform="scale(2)"><use href="#lg-grey" fill="rgb(38 34 35/.08)" fill-rule="evenodd"/></g><g class="lg-k"><use href="#lg-text"/></g><g class="lg-p"><use href="#lg-pod"/></g><g class="lg-b"><use href="#lg-bub"/><g class="lg-d">${dots.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="35" style="--i:${i}"/>`).join('')}</g></g></svg>`;
const feed = async (q, r) => { try { const { load } = await import('./api/open.js'); const d = await load(); r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(d)); } catch { r.statusCode = 502; r.end('{}'); } };
export default defineConfig({
  build: { target: 'es2022', assetsInlineLimit: 2048, cssMinify: true },
  plugins: [{
    name: 'live-feed', // the same live Unstop feed on localhost
    configureServer(s) { s.middlewares.use('/api/open', feed); }, configurePreviewServer(s) { s.middlewares.use('/api/open', feed); }
  }, {
    name: 'logo', transformIndexHtml: { order: 'pre', handler: h => h.replace('<!--LOGO-DEFS-->', defs).replace(/<!--LOGO:([\w -]+)-->/g, (_, c) => mark(c)) }
  }]
});
