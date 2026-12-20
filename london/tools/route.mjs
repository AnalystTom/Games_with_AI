import {chromium} from 'playwright-core';import fs from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
import {course,gates,through} from '../src/sim.mjs';
import {sampleTide} from '../src/tideRide.mjs';import {starlings} from '../src/estuary.mjs';
for(const g of gates.slice(0,-1)){
 const {x,z,dx,dz,width:w}=g;
 assert(through(g,x-dz,z+dx,x+dz,z-dx));
 assert(!through(g,x-2*dz,z+2*dx,x-dz,z+dx));
 for(const side of [-1,1]){
  const a=x+side*(w+.12)*dx,b=z+side*(w+.12)*dz;
  assert(!through(g,a-dz,b+dx,a+dz,b-dx));
 }
}
let nearest=Infinity,count=0,lastX=-1000,entry=0,inWater=false;
for(let i=0;i<=2270;i++){
 const r=sampleTide({},i/100);assert(r.x>lastX);lastX=r.x;
 if(!inWater&&r.stroke>.4)entry++;inWater=r.stroke>.4;
 if(Math.abs(r.x)>15)continue;
 for(const side of [-1,1]){
  const x=-1.553+Math.sin(r.sweep)*2.07*Math.cos(r.dip),z=side*(.709+Math.cos(r.sweep)*2.07*Math.cos(r.dip));
  const tip=r.z+z*Math.sin(r.yaw)-x*Math.cos(r.yaw);
  for(const [centre,w] of starlings)nearest=Math.min(nearest,Math.abs(tip-centre)-w);
  count++;
 }
}
assert(nearest>.45&&entry>=6);console.log('Scull centreline checks',count,'minimum clearance',nearest.toFixed(3),'m, strokes',entry);
const exe=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',browser=await chromium.launch({headless:true,executablePath:exe,args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist','--disable-gpu-vsync']});
const folder=resolve('london/work/'+(process.env.SHOOT||'route'));fs.mkdirSync(folder,{recursive:true});
const file=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href;
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});let errors=[];
 page.on('pageerror',e=>{console.log('SCRIPT',String(e));errors.push(e.message)});page.on('console',e=>{if(e.type()==='error'||e.text().includes('GL_INVALID')){console.log(e.text().slice(0,540));errors.push(e.text().slice(0,340))}});
 await page.goto(file+'#lab');await page.waitForFunction(()=>window.ready,null,{timeout:54000});
 const status=await page.evaluate((course)=>{
   const {world,trip,views}=GTS,d=world.district;window.ph=()=>{world.render(1/24,true);return document.getElementById('screen').toDataURL('image/jpeg',.922).split(',')[1]};
   window.loc=()=>[+trip.who.x.toFixed(2),+trip.who.z.toFixed(2)];
   window.walk=(x,z)=>{
    let dist=0;trip.stop();trip.keys.add('KeyW');trip.keys.add('ShiftLeft');let elapsed=0,stuck=0;let samples=0;
    for(let k=0;k<8000;k++){
     let p=trip.who;trip.yaw=Math.atan2(x-p.x,p.z-z);dist=Math.hypot(x-p.x,z-p.z);if(dist<.185||stuck>12)break;
     trip.tick(1/50);elapsed+=.02;samples++;if(p.speed<.33)stuck++;else stuck=0;
    }
    trip.stop();return {to:[x,z],at:loc(),ok:dist<.19,t:+elapsed.toFixed(1)};
   };
   window.track=course;
   return {keys:Object.keys(world.artists),starts:views.map((p,i)=>({name:p.name,ok:trip.valid(p.x,p.z),pos:(trip.go(i),loc()),valid:trip.valid(...loc())})),stops:world.traffic.vehicles.filter(t=>t.type==='bus').map(({x,z,yaw})=>[+x.toFixed(1),+z.toFixed(1),+yaw.toFixed(2)])};
 },course);
 console.log(status);let fail=[];
 async function shot(n){if(process.env.NO_SHOTS)return;let b=await page.evaluate(()=>ph());fs.writeFileSync(folder+'/'+n+'.jpg',Buffer.from(b,'base64'))}
 await page.evaluate(()=>{GTS.trip.go(0);GTS.world.render(1/60,true)});await shot('start');
 const run=async(name,pts)=>{
  const ret=await page.evaluate(ps=>{let results=[];for(let point of ps){let r=walk(...point);results.push(r);if(!r.ok){let [x,z]=r.at,d=GTS.world.district;r.near=d.blockers.filter(b=>Math.hypot(b[0]-x,b[1]-z)<2);r.rect=d.shapes.filter(b=>b.x0<x+1&&b.x1>x-1&&b.z0<z+1&&b.z1>z-1).map(b=>[b.x0,b.z0,b.x1,b.z1]);break;}}return results},pts);let last=ret.at(-1);console.log(name,last.ok?'PASS':'FAIL',JSON.stringify(last),ret.length+' waypoints');if(!last.ok)fail.push(name);return last.ok;
 };
 const leg=[[-157,46],[-125,38],[-113,14],[-94,10.71],[-64,10.62],[-23,10.63],[23,10.621],[59,10.623],[240,10.617],[326,10.6],[326,7],[324.9,-9],[325.1,-26],[328,-37],[328,-96],[326,-118],[331,-160],[336,-191],[341,-236],[347,-246],[348,-261],[352,-265],[352,-283],[352,-299]];
 await page.evaluate(()=>GTS.trip.go(1));const outward=await run('Walk to the Eye',leg);await shot('eyehead');if(outward)await run('Return to Parliament Square',[...leg].reverse());
 await page.evaluate(()=>{let {trip:t,world:w}=GTS;t.go(0);t.time=2.33;w.render(0,true);t.action();t.tick(.087)});await shot('upstairs');await page.evaluate(()=>GTS.trip.switch());await shot('riding');
 const bus=await page.evaluate(()=>{let {trip:t}=GTS;const result=[t.mode];t.tick(.01);result.push(loc());t.action();result.push(t.mode,loc(),t.valid(...loc()));return result});console.log('Bus trip',bus);if(bus[0]!=='bus'||bus[2]!=='free'||!bus[4])fail.push('bus');
 await page.evaluate(()=>GTS.trip.chapter('lost'));await shot('past');await page.evaluate(()=>GTS.trip.switch());await shot('costume');await run('Old London Bridge',[[0,9],[0,-150],[0,0],[0,155],[0,55]]);
 await page.evaluate(()=>{const t=GTS.trip;t.action();if(!t.passage)t.action();t.stop()});
 for(let i=0;i<8;i++){
  const ride=await page.evaluate(i=>{const t=GTS.trip;if(i===4)t.switch();if(i>0)for(let j=0;j<[0,46,42,44,53,64,79,89][i];j++)t.tick(.038);const a=t.passage;return a&&[a.x,a.y,a.z]},i);
  if(!ride||!ride.every(Number.isFinite)||ride[2]<18||ride[2]>24)fail.push('Wherry clearance');await shot('tide'+i);
 }
 const logbook=await page.evaluate(()=>{const t=GTS.trip;t.action();return [t.mode,!t.passage,t.found.size,...loc()]});console.log('Wherry and field book',logbook);if(logbook[0]!=='lost'||!logbook[1]||logbook[2]!==4)fail.push('Historic trail');
 await page.evaluate(()=>GTS.trip.chapter('pier'));await shot('landing');
 const toAction=()=>page.evaluate(()=>{let {trip:t}=GTS;t.keys.add('KeyW');t.keys.add('ShiftLeft');let steps=0;while(!t.ready()&&steps++<450)t.tick(1/50);t.stop();return [t.ready(),loc(),steps,t.who.y]});
 const dock=await toAction();console.log('Find dock holding W+Shift',dock);if(dock[0]!=='Take the reel')fail.push('landing');await shot('collect');
 await page.evaluate(()=>GTS.trip.action());await shot('ramp');const ramp=await run('Halfway down the gangway',[[302,60]]);await shot('gangway');
 await page.evaluate(()=>GTS.trip.yaw=-Math.PI/2);const board=await toAction();console.log('Board from the pontoon',board);if(board[0]!=='Board the launch'||Math.abs(board[3]+7.53)>.12)fail.push('boarding');
 await shot('board');const entryTimes=await page.evaluate(()=>{const t=GTS.trip;t.action();return t.boardFrom});
 for(const [n,sec] of [['deck',entryTimes.run-.045],['aboard',entryTimes.run+.224],['seat',entryTimes.land+.096],['turn',entryTimes.release+.575],['chase',entryTimes.end+.023]]){
  await page.evaluate(to=>{const t=GTS.trip;while(t.intro<to-.00001)t.tick(Math.min(.022,to-t.intro))},sec);await shot(n);
 }
 await page.evaluate(()=>GTS.trip.switch());await shot('helm');await page.evaluate(()=>GTS.trip.switch());
 const drive=()=>page.evaluate(()=>{
  const {trip:t}=GTS,k=t.keys;let n=t.gate,start=n,l=t.launch,last=[l.x,l.z],elapsed=0;
  for(let j=0;j<950&&t.mode==='run'&&t.gate===start;j++){
   const [a,b]=window.track[n],angle=Math.atan2(a-l.x,l.z-b);let err=Math.atan2(Math.sin(angle-l.yaw),Math.cos(angle-l.yaw));
   k.clear();if(Math.abs(err)<.61)k.add('KeyW');if(err>.035)k.add('KeyD');if(err<-.035)k.add('KeyA');t.tick(1/40);elapsed+=.025;
  }
  return {mode:t.mode,i:t.gate,x:Math.round(l.x),z:Math.round(l.z),sec:+t.mission.toFixed(2),v:l.speed.toFixed(1)};
 });
 let lap=[];if(board[0])for(let i=0;i<course.length;i++){const r=await drive();lap.push(r);if([1,2,3,6,8].includes(i))await shot('gate'+(i+1));if(r.i===i||r.mode!=='run')break}
 console.log('Getaway',JSON.stringify(lap));if(lap.at(-1)?.mode!=='finish')fail.push('getaway');
 if(lap.at(-1)?.mode==='finish'){
  for(let [name,n] of [['berth',10],['reach',8],['throw',7],['flight',6],['catch',6],['celebrate',24],['after',21]]){
   await page.evaluate(n=>{for(let k=0;k<n;k++)GTS.trip.tick(1/24)},n);await shot(name);
  }
  // Replay the inputs at a different tick rate. Also render the approach
  // continuously, so the wake has history rather than isolated stills.
  const tape=await page.evaluate(()=>{
   const {trip:t,world:w}=GTS,save=JSON.stringify(t.boatState()),champ=JSON.stringify(t.champion),steps=t.tape?.steps;
   if(!t.canReplay||!steps?.length)return {ok:false};
   t.watchRun();t.tick(.056);t.action();if(t.playback||JSON.stringify(t.boatState())!==save)return {ok:false,reason:'early exit'};
   t.watchRun();let correct=false,i=0,seen=0;const pictures={};
   while(t.playback&&i++<1450){
    t.tick(1/24);
    if(t.mode==='finish'&&t.playback)correct=t.mission===t.best&&JSON.stringify(t.splits)===champ;
    const crossing=seen!==t.gate;
    if(t.playback&&(crossing||i%4===0)){
     w.render(1/6,true);
     if(crossing&&[2,3,4,6,8].includes(t.gate))pictures[t.gate]=document.getElementById('screen').toDataURL('image/jpeg',.93).split(',')[1];
    }
    seen=t.gate;
   }
   const ok=correct&&i<1450&&!t.playback&&save===JSON.stringify(t.boatState())&&JSON.stringify(t.champion)===champ;
   return {ok,pictures,steps:steps.length/3,ticks:i,score:t.mission};
  });
  if(!process.env.NO_SHOTS)for(const [key,b] of Object.entries(tape.pictures||{}))fs.writeFileSync(`${folder}/replay${key}.jpg`,Buffer.from(b,'base64'));
  delete tape.pictures;console.log('Input replay and return to finish',tape);if(!tape.ok)fail.push('Replay');
  const status=await page.evaluate(()=>{const t=GTS.trip,first=t.best;t.action();const reset=[t.mode,t.gate,t.mission];t.atPier=t.hasFilm=true;t.place({x:287,z:60,yaw:0,pitch:0});t.action();t.mission=t.limit-.012;t.tick(.02);const lost=t.mode;t.action();return {reset,lost,retry:t.mode,best:t.best===first&&first>25}});
  console.log('Deadline and retry',status);if(status.lost!=='miss'||status.retry!=='pier'||!status.best||status.reset.join(':')!=='pier:0:0')fail.push('Deadline / best');
 }
 if(status.keys.includes('buildTerraces')){
  const check=await page.evaluate(()=>{
   const {trip:t,world:w}=GTS;t.chapter('free');
   const foot=[[-232.8,0],[-233.8,20],[-232.25,36]],height=(x,z)=>w.district.ground(x,z);
   let samples=0;
   for(let i=1;i<foot.length;i++)for(let j=0;j<=100;j++){
    const [x,z]=foot[i-1].map((v,k)=>v+(foot[i][k]-v)*j/100);
    if(!t.valid(x,z)||height(x,z)!==0||height(x+2,z)>-.12)return {ok:false,samples,x,z};
    samples++;
   }
   const traverse=p=>{const [x,z]=p[0];t.place({x,z,yaw:0,pitch:0});return p.slice(1).map(q=>walk(...q)).every(r=>r.ok)};
   const pavement=traverse(foot)&&traverse([...foot].reverse());
   const arch=traverse([[-105,-121],[-145,-123.3]]);
   return {ok:pavement&&arch,pavement,arch,samples,end:loc()};
  });
  console.log('Little George Street and King Charles Street',check);if(!check.ok)fail.push('Terrace access');
 }
 if(status.starts.some(p=>!p.valid))fail.push('blocked spawn');
 if(errors.length)fail.push(errors);if(fail.length){console.error('Failed tests',fail);process.exitCode=1}else console.log('All route tests passed');
}finally{await browser.close()}
