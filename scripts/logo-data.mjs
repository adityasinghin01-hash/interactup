import fs from 'node:fs';
const {B,G}=JSON.parse(fs.readFileSync('scripts/logo-trace.json'));
const r=(d,k=0)=>d.replace(/-?\d+\.\d+/g,n=>(+n).toFixed(k).replace(/\.0+$/,''));
fs.writeFileSync('src/data/logo.json',JSON.stringify({grey:r(G.map(p=>p.d).join(' '),1),bub:r(B.slice(0,3).map(p=>p.d).join(' ')),dots:[3,4,5].map(i=>({x:(B[i].box[0]+B[i].box[2])/2,y:(B[i].box[1]+B[i].box[3])/2})),pod:r(B.slice(6,8).map(p=>p.d).join(' ')),text:r(B.slice(8).map(p=>p.d).join(' '))}));
