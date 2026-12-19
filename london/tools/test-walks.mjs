// Exercise the shipped game, not a second collision model or a parallel scene.
// Run from the project root after `npm run preview`. FILE can point at a release.
import {chromium} from 'playwright-core';
import fs from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const areas=['oxford','kings','old','hill'];
const argv=process.argv.slice(2);
const chosen=argv.length?argv:areas;
for(const a of chosen)assert(areas.includes(a),'Unknown walk: '+a);
const folder=resolve('london/work/'+(process.env.SHOOT||'walk-qa'));
fs.mkdirSync(folder,{recursive:true});
const file=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href;
const exe=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser=await chromium.launch({headless:true,executablePath:exe,args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist','--disable-gpu-vsync']});
const faults=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.on('pageerror',e=>{faults.push(e.message);console.error('SCRIPT',e.stack?.slice(0,500))});
 page.on('request',e=>{if(/^https?:/.test(e.url()))faults.push('unexpected network request')});
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|CONTEXT_LOST/.test(m.text())){const text=m.text().slice(0,600);faults.push(text);console.error(text)}});
 await page.goto(file+'#lab');await page.waitForFunction(()=>window.ready,null,{timeout:68000});
 await page.evaluate(()=>{
  const {world:w,trip:t}=GTS;
  window.walk=points=>{
   const steps=[];
   t.stop();t.keys.add('KeyW');t.keys.add('ShiftLeft');
   for(const [x,z] of points){
    let span=0,stuck=0;
    const p=t.who;
    while(Math.hypot(p.x-x,p.z-z)>.18&&stuck<23&&span++<5400){
     t.yaw=Math.atan2(x-p.x,p.z-z);t.tick(.02);
     if(!t.valid(p.x,p.z)||!Number.isFinite(p.y))throw Error(`Invalid position on walk: ${p.x},${p.z},${p.y}`);
     stuck=p.speed<.25?stuck+1:0;
    }
    if(Math.hypot(p.x-x,p.z-z)>.19){
     const close=w.district.blockers.filter(([x,z])=>Math.hypot(p.x-x,p.z-z)<2.25);
     const solids=w.district.shapes.filter(b=>b.x0<p.x+1&&b.x1>p.x-1&&b.z0<p.z+1&&b.z1>p.z-1).map(b=>[b.x0,b.z0,b.x1,b.z1]);
     t.stop();return {ok:false,step:steps.length,to:[x,z],at:[p.x,p.z],close,solids};
    }
    steps.push(span);
   }
   t.stop();return {ok:true,waypoints:steps.length,seconds:+(steps.reduce((a,b)=>a+b,0)/50).toFixed(2)};
  };
  const screen=document.getElementById('screen');
  window.picture=()=>{
   w.render(1/30,true);
   const c=document.createElement('canvas');c.width=48;c.height=27;
   const ctx=c.getContext('2d');ctx.drawImage(screen,0,0,48,27);
   const bytes=ctx.getImageData(0,0,48,27).data;
   let sum=0,sq=0;for(let i=1;i<bytes.length;i+=4){sum+=bytes[i];sq+=bytes[i]**2}
   const mean=sum/(48*27);
   if(mean<7||sq/(48*27)-mean**2<48)throw Error('No visible street pixels');
   return screen.toDataURL('image/jpeg',.954).split(',')[1];
  };
 });
 const shot=async name=>{
  const data=await page.evaluate(()=>picture());
  if(!process.env.NO_SHOTS)fs.writeFileSync(folder+'/'+name+'.jpg',Buffer.from(data,'base64'));
 };
 for(const key of chosen){
  const arrival=await page.evaluate(k=>{
   const {world:w,trip:t}=GTS;t.chapter(k);t.time=2.33;w.render(0,true);
   const {district,art,crowd}=w.away;
   const starts=art.views.map((v,i)=>{
    t.go(i);const p=t.who;
    return {name:v.name,ok:t.valid(v.x,v.z)&&Math.hypot(v.x-p.x,v.z-p.z)<.01&&Math.abs(p.y-district.ground(p.x,p.z))<.001};
   });
   t.go(0);const [minX,minZ,maxX,maxZ]=district.extent;
   const blocked=!t.valid(minX-.1,minZ-.1)&&!t.valid(maxX+.1,maxZ+.1);
   const pop=crowd.all.filter(p=>p.visible);
   const v=w.traffic.vehicles;
   return {tag:t.tag,area:t.area,clock:t.showingTime,weather:t.weather,geo:t.geo,starts,blocked,people:pop.length,shoppers:pop.filter(p=>p.shop).length,travellers:pop.filter(p=>p.train).length,traffic:v.length,finite:v.every(p=>[p.x,p.z,p.y,p.yaw].every(Number.isFinite)),presents:w.away.presents?.length||0};
  },key);
  console.log(key,JSON.stringify(arrival));
  if(arrival.area!==key||arrival.starts.length<3||!arrival.blocked||arrival.starts.some(v=>!v.ok)||!arrival.finite||arrival.people<30||!arrival.geo.every(Number.isFinite))faults.push(key+' arrival');
  if(key==='oxford'&&(arrival.clock!=='17:12'||arrival.shoppers<90||arrival.presents!==3))faults.push('Oxford Street rush hour');
  if(key==='kings'&&arrival.travellers<15)faults.push('Station passengers');
  if(key!=='hill'&&!arrival.traffic)faults.push(key+' movement');
  for(let i=0;i<arrival.starts.length;i++){
   await page.evaluate(n=>{const t=GTS.trip;t.first=false;t.go(n)},i);await shot(key+'-'+i);
   await page.evaluate(()=>GTS.trip.switch());await shot(key+'-fp'+i);
  }
  const run=await page.evaluate(()=>{
   const {world:w,trip:t}=GTS,route=w.away.art.route;
   t.first=false;t.place({x:route[0][0],z:route[0][1],yaw:0,pitch:0});
   const fwd=walk(route);let back;
   if(fwd.ok)back=walk(route.slice().reverse());
   const bad=[];let tested=0;
   for(let i=0;i<t.views.length;i++){
    t.go(i);
    for(let j=0;j<24;j++){
     t.yaw=j*Math.PI/12;t.pitch=.94*Math.cos(j*1.2);t.camera(w.camera,1.78);const c=w.camera.position;
     if(!t.valid(c.x,c.z,.07)||c.y<w.district.ground(c.x,c.z)+.16)bad.push([i,j,c.x,c.y,c.z]);
     tested++;
    }
   }
   return {fwd,back,sweeps:tested,bad:bad.slice(0,4)};
  });
  console.log(key,'walk',JSON.stringify(run));
  if(!run.fwd.ok||!run.back?.ok||run.bad.length)faults.push(key+' traversal');
  await page.evaluate(()=>{const t=GTS.trip;t.go(0);t.changeWeather(3);t.time=4.23});await shot(key+'-rain');
  await page.evaluate(()=>GTS.trip.changeWeather(1));await shot(key+'-day');
  if(key==='oxford'){
   // Walk from the arrival to each actual shop. No direct write to gift state.
   await page.evaluate(()=>{const t=GTS.trip;t.chapter('oxford');t.action();if(t.gifts.size)throw Error('Collected a distant parcel')});
   const trail=[
    [[-51.88,-2.61]],
    [[-41.121,-3.014],[-30,-2.999],[-24,-2.51],[-14.381,-2.711],[1,-2.81],[11,-2.491],[21,-2.813],[36.673,-5.157],[42,-6.2],[41.6,-21.2]],
    [[42,-11],[42,-5.02],[69,-4.27],[73.46,-4.82]]
   ];
   for(let i=0;i<trail.length;i++){
    const result=await page.evaluate(path=>{
     const t=GTS.trip,r=walk(path);if(!r.ok)return r;
     const ready=t.ready(),item=t.shopping;
     if(!item||!ready)return {ok:false,ready,item};
     t.yaw=Math.atan2(item.x-t.who.x,t.who.z-item.z);t.pitch=-.11;t.who.yaw=t.yaw;t.first=true;
     t.action();const count=t.gifts.size;t.action();
     return {ok:t.gifts.size===count,ready,count};
    },trail[i]);
    console.log('Collect',i+1,JSON.stringify(result));
    if(!result.ok||result.count!==i+1){faults.push('shopping '+(i+1));break}
    await shot('parcel-'+(i+1));
   }
  }
 }
 const ret=await page.evaluate(checkGifts=>{
  const {world:w,trip:t}=GTS;
  if(checkGifts){t.chapter('oxford');w.render(.04,true);if(t.shopping||t.gifts.size!==3)return false}
  t.chapter('free');w.render(.04,true);t.action();t.tick(.08);
  if(!t.riding)return false;
  t.action();t.chapter('lost');w.render(.04,true);const past=t.lost&&w.then.visible;
  t.chapter('free');w.render(.04,true);
  return !t.area&&t.mode==='free'&&w.here.visible&&w.shared.visible&&!w.then.visible&&past&&t.valid(t.who.x,t.who.z);
 },chosen.includes('oxford'));
 if(!ret)faults.push('return / persistence');else await shot('home-again');
 assert.deepEqual(faults,[]);
 console.log('All selected walks, collision sweeps and return trips passed.');
}finally{await browser.close()}
