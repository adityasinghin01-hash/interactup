// t.mjs <w> <h> <outprefix> <json actions>
import { chromium } from 'playwright-core'; import fs from 'fs';
const [,, w,h,out,acts='[]',url='http://localhost:5199/']=process.argv; const mob=+w<800;
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']});
const c=await b.newContext({viewport:{width:+w,height:+h},deviceScaleFactor:mob?2:1,hasTouch:mob,isMobile:mob}); const p=await c.newPage();
p.on('pageerror',e=>console.log('ERR',String(e.stack).slice(0,400))); p.on('console',m=>['error','warning'].includes(m.type())&&console.log('CON',m.text().slice(0,200)));
await p.goto(url,{waitUntil:'commit'}); fs.mkdirSync('o',{recursive:true}); let n=0;
for(const a of JSON.parse(acts)){ const [k,...v]=a;
 if(k==='wait')await p.waitForTimeout(v[0]); if(k==='shot')await p.screenshot({path:`o/${out}-${v[0]??n++}.png`}); if(k==='move')await p.mouse.move(v[0],v[1],{steps:v[2]||8});
 if(k==='down')await p.mouse.down(); if(k==='up')await p.mouse.up(); if(k==='click')await p.click(v[0]); if(k==='eval')console.log(JSON.stringify(await p.evaluate(v[0])));
 if(k==='to'){await p.evaluate(s=>{const a0=window.__app;if(typeof s==='string'&&a0.goto&&!s.includes(' ')&&document.querySelector(s+' h2')){a0.goto(s,true);return}const y=typeof s==='number'?s:document.querySelector(s).getBoundingClientRect().top+scrollY; const a=window.__app; a.lenis?a.lenis.scrollTo(y,{immediate:true,force:true}):scrollTo(0,y)},v[0]); await p.waitForTimeout(v[1]||1400)}
 if(k==='wheel'){for(let i=0;i<v[0];i++){await p.mouse.wheel(0,v[1]||100);await p.waitForTimeout(16)}} }
await b.close();
