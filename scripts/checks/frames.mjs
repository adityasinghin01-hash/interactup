import { chromium } from 'playwright-core';
const [,,w,h,url='http://localhost:5199/',thr='1']=process.argv; const mob=+w<800;
const b=await chromium.launch({channel:'chrome',headless:false,args:['--window-position=40,40','--disable-frame-rate-limit','--disable-gpu-vsync']});
const c=await b.newContext({viewport:{width:+w,height:+h},deviceScaleFactor:2,hasTouch:mob,isMobile:mob}); const p=await c.newPage(); const cdp=await c.newCDPSession(p); if(+thr>1)await cdp.send('Emulation.setCPUThrottlingRate',{rate:+thr});
await p.addInitScript(()=>{const o=window.requestAnimationFrame.bind(window);window.C=[];window.requestAnimationFrame=f=>o(t=>{const a=performance.now();f(t);window.C.push(performance.now()-a)})});await p.goto(url); await p.waitForTimeout(5000);
await p.evaluate(()=>{window.F=[];let l=performance.now();const f=t=>{F.push([t-l,scrollY]);l=t;requestAnimationFrame(f)};requestAnimationFrame(f)});
const max=await p.evaluate(()=>document.documentElement.scrollHeight); 
if(mob){for(let y=0;y<max;y+=700){await cdp.send('Input.synthesizeScrollGesture',{x:200,y:500,yDistance:-700,speed:1800,gestureSourceType:'touch'})}} else {await p.mouse.move(+w/2,+h/2); for(let i=0;i<max/90;i++){await p.mouse.wheel(0,110);await p.waitForTimeout(16)}}
await p.waitForTimeout(800);
console.log(await p.evaluate(()=>{const cc=C.slice(-1500).sort((a,b)=>a-b);const d=F.slice(5).map(x=>x[0]).sort((a,b)=>a-b),q=k=>d[Math.floor(d.length*k)].toFixed(1);const bad=F.slice(5).filter(x=>x[0]>34).map(x=>[Math.round(x[0]),Math.round(x[1])]);return JSON.stringify({jsMedian:cc[cc.length>>1].toFixed(1),jsP95:cc[cc.length*.95|0].toFixed(1),jsMax:cc.at(-1).toFixed(0),frames:d.length,median:q(.5),p95:q(.95),p99:q(.99),max:d.at(-1).toFixed(0),over34:bad.length,where:bad.slice(0,25)})}));
await b.close();
