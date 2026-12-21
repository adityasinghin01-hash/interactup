// One-off tool: run `npm i --no-save potrace` first (kept out of the project because of a known flaw in one of its parts).
import sharp from 'sharp'; import potrace from 'potrace'; import fs from 'node:fs';
const L=process.argv[2];
const trace=(b,o)=>new Promise((r,j)=>potrace.trace(b,o,(e,s)=>e?j(e):r(s.match(/ d="([^"]+)"/)[1])));
const base=sharp(L).flatten({background:'#fff'});
const big=await base.clone().resize(2000,2000,{kernel:'lanczos3'}).greyscale().png().toBuffer();
const black=await trace(big,{threshold:120,turdSize:20,optTolerance:.5});
const g=await base.clone().resize(1000,1000,{kernel:'lanczos3'}).greyscale().median(5).blur(1.2).png().toBuffer();
const grey=await trace(g,{threshold:243,turdSize:400,optTolerance:1,alphaMax:1.2});
const split=d=>d.split(/(?=M)/).map(s=>s.trim()).filter(Boolean).map(s=>{const n=s.match(/-?\d+(\.\d+)?/g).map(Number);let a=1e9,b=1e9,c=-1e9,e=-1e9;for(let i=0;i+1<n.length;i+=2){a=Math.min(a,n[i]);c=Math.max(c,n[i]);b=Math.min(b,n[i+1]);e=Math.max(e,n[i+1])}return{d:s,box:[a,b,c,e].map(Math.round)}});
const B=split(black),G=split(grey);
B.forEach((p,i)=>console.log('B',i,p.box,p.d.length)); console.log('grey',grey.length); G.forEach((p,i)=>console.log('G',i,p.box,p.d.length));
fs.writeFileSync('scripts/logo-trace.json',JSON.stringify({B,G}));
