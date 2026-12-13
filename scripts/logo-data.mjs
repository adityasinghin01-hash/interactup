import fs from 'node:fs';
const {B,G}=JSON.parse(fs.readFileSync('scripts/logo-trace.json'));
const r=(d,k=0)=>d.replace(/-?\d+\.\d+/g,n=>(+n).toFixed(k).replace(/\.0+$/,''));
fs.writeFileSync('src/data/logo.json',JSON.stringify({grey:r(G.map(p=>p.d).join(' '),1),bub:r(B.slice(0,3).map(p=>p.d).join(' ')),b1:r(B[1].d),dots:[3,4,5].map(i=>({x:(B[i].box[0]+B[i].box[2])/2,y:(B[i].box[1]+B[i].box[3])/2})),rest:r(B.slice(6).map(p=>p.d).join(' '))}));
