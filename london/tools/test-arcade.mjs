// The lab drives the normal trip, colliders and cameras. Browser controls
// below run on the normal page without the lab hooks or network access.
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {points} from '../src/metroPlan.mjs';
import {tokens as sevens} from '../src/arcade.mjs';
const file=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href;
const chrome=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
const dir=resolve('london/work',process.env.SHOOT||'arcadeQA');mkdirSync(dir,{recursive:true});
const sizes={lab:[1024,600],desktop:[1366,768],sandbox:[512,320],phone:[390,844],small:[320,568],landscape:[724,344]};
const errors=[];
async function trial(p){
 p.on('console',m=>{if(m.text().startsWith('Fleet:'))console.log(m.text())});
 const result=await p.evaluate(({base,sevens})=>{
  const {world:w,trip:t}=GTS,p=t.who;
  const check=(ok,msg)=>{if(!ok)throw Error(msg+' @ '+[p.x,p.z,t.city?.phase,t.motor?.kind,t.ready()].join(' '))};
  const tick=(s,keys=[])=>{t.keys=new Set(keys);for(let i=0;i<Math.round(s*60);i++)t.tick(1/60)};
  const render=()=>w.render(.016,true);
  const start=(entry='roam')=>{t.chapter('free');t.wallet=0;t.clearedSevens=null;t.chapter(entry);tick(.2);return t.city};
  const here=m=>Math.hypot(m.x-p.x,m.z-p.z),d=(m,v)=>Math.hypot(m.x-v.x,m.z-v.z);
  let c=start();check(c.rides.length===12&&c.fleet.length===13&&c.fleet[0]===t.motor,'Fleet size');
  const types={},failed=[];
  for(let i=1;i<=12;i++){
   p.hero=['local','queen','amy','charlie','will','freddie'][i%6];
   c=start();const m=c.fleet[i],q={...m},personal={...c.fleet[0]};
   const u=Math.cos(m.yaw),v=Math.sin(m.yaw),by=[1,-1].map(s=>({x:m.x+u*2.8*s,z:m.z+v*2.8*s,yaw:m.yaw-s*Math.PI/2,pitch:-.15}));
   t.go(i+base);check(c.pin===i+base&&here(m)>3,'Could not pin a car');
   const stop=by.find(a=>t.valid(a.x,a.z,.32));check(stop,'Unreachable bay '+i);
   t.place(stop);tick(.06);render();check(c.pin===-1&&t.nearCar,'Not selectable '+i);
   const actor=w.scene.getObjectByName('London • Player'),height=actor.scale.y;
   t.draw();tick(.38);render();t.driveCar();tick(.16);render();
   const riding=()=>actor.visible&&actor.skeleton.boneMatrices.every(Number.isFinite)&&p.hero&&d(actor.position,m)<1.9;
   check(riding(),'Missing or broken driver on entry');
   check(t.motor===m&&m.active&&m.taken&&c.thefts===1&&c.stars===2&&!c.toy.out&&c.phase==='run'&&m.door>.9,'Steal '+i);
   t.draw();t.fire();t.resetCar();check(!c.toy.out&&!c.toy.shots.length&&d(m,q)<.001,'Driving controls');
   tick(.97,['KeyW']);render();const travelled=d(m,q);
   check(riding()&&d(actor.position,m)<.9,'Driver did not settle');
   if(travelled<1.4||m.y>=-.09||!Number.isFinite(m.yaw+m.rpm+m.y)||m.door)failed.push([i,m.district,travelled,m.y,q.x,q.z]);
   console.log('Fleet:',i,m.district,m.kind,travelled.toFixed(2),'m',m.y.toFixed(3));
   types[m.kind]=(types[m.kind]||0)+1;
   if(travelled>1.4){t.driveCar();check(t.driving,'Opened door at speed');t.switch();tick(.04);render();check(t.first&&!actor.visible,'Inside camera');t.switch()}
   t.keys=new Set(['KeyS']);for(let k=0;k<60&&m.speed>.1;k++)t.tick(1/60);
   tick(.05,['Space']);t.stop();check(Math.abs(m.speed)<.1,'Parking brake');
   t.driveCar();tick(.17);render();check(!m.active&&m.door>.83&&t.nearCar&&t.valid(p.x,p.z,.27)&&here(m)>1.2,'Exit '+i);
   tick(.45);render();check(!actor.visible||actor.scale.y===height,'Driver scale on exit');
   const parking={...m};t.driveCar();check(t.driving&&t.motor===m&&c.thefts===1&&c.stars===2&&d(m,parking)<.001,'Re-entry created a second incident');
   check(d(c.fleet[0],personal)===0&&c.fleet[0].taken&&c.fleet.filter(k=>k.active).length===1,'Duplicated a vehicle');
  }
  check(!failed.length,'Blocked bays '+JSON.stringify(failed));
  for(let i=1;i<=12;i++){
   c=start();const m=c.fleet[i];
   t.place({x:m.x+2.7*Math.cos(m.yaw),z:m.z+2.7*Math.sin(m.yaw),yaw:m.yaw,pitch:0});tick(.15);t.driveCar();
   check(m.active&&c.phase==='run','Stationary theft '+i);
   for(let j=0;j<70*30&&c.phase==='run';j++)t.tick(1/30);
   check(c.phase==='busted'&&m.speed===0,'Pursuit stuck in '+m.district);
   tick(.78);t.action();tick(.12);check(c.phase==='idle'&&!c.stars&&t.motor===m,'Recovery from parked arrest');
  }
  // Each token has a real, unobstructed approach. Walk up to a clear point
  // on one of 16 spokes and use that first-person projection for the click.
  p.hero='local';c=start();t.first=true;t.draw();tick(.4);
  for(const [i,[x,z]] of sevens.entries()){
   check(t.valid(x,z,.28),'Bad prize '+i);
   let chosen;
   for(let k=0;k<16&&!chosen;k++){
    const yaw=k*Math.PI/8,u=Math.sin(yaw),v=Math.cos(yaw);
    const view={x:x-7*u,z:z+7*v,yaw,pitch:0};
    if(c.fleet.some(m=>d(m,view)<3.25))continue;
    let open=true;for(let j=1;j<=28;j++)if(!t.valid(x-.25*j*u,z+.25*j*v,.24))open=false;
    if(open)chosen=view;
   }
   check(chosen,'No approach to prize '+i);t.place(chosen);tick(.1);render();
   let ndc;w.scene.getObjectByName('London • penny arcade').traverseVisible(obj=>{
    if(obj.name==='Gold 7'&&d(obj.position,{x,z})<.01)ndc=obj.position.clone().project(w.camera);
   });
   check(ndc&&Math.max(Math.abs(ndc.x),Math.abs(ndc.y))<1,'Prize off screen '+i);
   t.fire(ndc.x,ndc.y);tick(.42);check(c.toy.cleared.has(i)&&t.wallet===(i+1)*100,'Prize not playable '+i);
  }
  c=start();const a=c.toy,origin={...p};render();t.fire();check(!a.shots.length,'Fired when stowed');
  t.draw();tick(.125);render();check(a.raise>0&&a.raise<.6&&!t.ready()&&a.tip,'Missing draw');
  t.fire();tick(.275);render();check(a.shots.length===1&&!a.shots[0].kind,'Queued pop');
  t.fire();check(a.serial===1&&!a.shots.some(s=>s.token!==-1),'Cooldown');
  tick(.5);t.draw(true);tick(.15);render();check(a.raise<.4,'No changeover');
  tick(.42);render();check(a.kind===1&&a.raise===1&&a.tip&&d(origin,p)<.01,'Swap moved the player');
  t.fire(.85,.4);tick(.32);render();check(a.serial===2&&a.shots.at(-1).kind===1&&!t.wallet&&c.phase==='idle'&&!c.stars,'Free burst changed the world');
  t.draw();tick(2.11);render();check(!a.raise&&!a.shots.length&&!w.scene.getObjectByName('London • penny arcade').visible,'Stale effect');
  t.driveCar();tick(.32);t.driveCar();tick(.3);check(!t.driving&&c.stars===2,'Car switch lost pursuit');
  // Project the three-dimensional prize itself, not a fixed cursor location.
  t.place({x:-50,z:-316.9,yaw:Math.PI,pitch:.045});t.draw();tick(.56);render();
  const prize=w.scene.getObjectByName('Gold 7'),pt=prize.position.clone().project(w.camera);
  check(prize.visible&&Math.abs(pt.x)<1&&Math.abs(pt.y)<1,'Missing getaway prize');
  t.fire(pt.x,pt.y);tick(.45);render();check(a.cleared.has(0)&&c.stars===1&&!t.wallet,'Prize during pursuit');
  t.fire(pt.x,pt.y);tick(.46);check(c.stars===1&&!t.wallet&&a.cleared.size===1,'Duplicate prize');
  const tokens=a.cleared;t.chapter('free');t.chapter('roamSquare');tick(.28);check(t.city.toy.cleared===tokens&&!t.city.stars,'Session prizes');
  return {types,bays:12,parkedArrests:12,bursts:a.serial,prizes:sevens.length,chasePrizes:tokens.size};
 },{base:points.length,sevens});
 console.log('All bays, parking, swap, door animation, first person, arcade pop and score passed',result);
}
async function controls(p,mode,touch){
 const go=s=>touch?p.locator(s).tap({timeout:5000}):p.locator(s).click({timeout:5000});
 const wait=fn=>p.waitForFunction(fn,null,{timeout:14000});
 const key=k=>p.keyboard.press(k);
 const shot=async name=>{
  await p.screenshot({path:`${dir}/${mode}-${name}.jpg`,quality:91});
  const blocked=await p.evaluate(()=>[...document.querySelectorAll('#hud button,#thumb')].flatMap(b=>{
   const r=b.getBoundingClientRect();if(!r.width||!r.height||b.disabled)return [];
   const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   if(r.x>=-.5&&r.y>=-.5&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5&&b.contains(top))return [];
   return [[b.id,top?.closest('[id]')?.id,[r.x,r.y,r.width,r.height].map(Math.round)]];
  }));
  if(blocked.length){console.log('Blocked',mode,name,blocked);errors.push({mode,name,blocked})}
 };
 await go('#squareBtn');await wait(()=>GTS.trip.city&&GTS.ui.getMode()==='play');
 await (touch?go('#popDraw'):key('g'));await wait(()=>GTS.trip.city.toy.raise===1&&GTS.trip.city.toy.tip);
 await shot('token');
 const [x,y,owner]=await p.evaluate(()=>{
  const w=GTS.world,p=w.scene.getObjectByName('Gold 7').position.clone().project(w.camera),x=(.5+p.x*.5)*innerWidth,y=(.5-p.y*.5)*innerHeight;
  return [x,y,document.elementFromPoint(x,y)?.id];
 });assert.equal(owner,'screen');
 if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
 await wait(()=>GTS.trip.wallet===100&&GTS.trip.city.toy.cleared.has(4));
 await (touch?go('#popSwap'):key('b'));await wait(()=>GTS.trip.city.toy.kind===1&&GTS.trip.city.toy.raise===1);
 await (touch?go('#popFire'):key('Enter'));await wait(()=>GTS.trip.city.toy.serial===2);
 await shot('bubble');
 await go('#popDraw');await wait(()=>!GTS.trip.city.toy.raise);await go('#menuBtn');await go('#homeBtn');
 await go('#heistBtn');await wait(()=>GTS.trip.city&&GTS.trip.nearCar);await shot('front');
 await go('#mapBtn');assert.equal(await p.locator('.rides [data-pin]').count(),12);
 await go('.rides [data-pin="18"]');await wait(()=>GTS.trip.city.pin===18);await go('#popDraw');
 await wait(()=>GTS.trip.city.toy.raise===1);await shot('car');
 await go('#carBtn');await wait(()=>GTS.trip.driving&&GTS.trip.city.stars===2);await shot('stolen');
 assert(await p.evaluate(()=>GTS.trip.motor.kind==='cab'&&!GTS.trip.city.toy.out&&document.getElementById('popDock').hidden));
 await go('#carBtn');await wait(()=>!GTS.trip.driving);await go('#popDraw');await wait(()=>GTS.trip.city.toy.raise===1);await shot('outside');
 console.log(mode,'real gold 7 tap, swap, burst, stow, map, steal and exit passed');
}
try{
 const list=process.argv.slice(2);
 for(const mode of list.length?list:Object.keys(sizes)){
  const [width,height]=sizes[mode],touch=['phone','small','landscape'].includes(mode);
  const p=await chrome.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'||/CONTEXT_LOST|GL_INVALID|Shader Error/.test(m.text()))errors.push(m.text().slice(-490))});
  await p.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
  await p.goto(file+(mode==='lab'?'#lab':''));await p.waitForFunction(()=>window.ready,null,{timeout:80000});
  try{if(mode==='lab')await trial(p);else await controls(p,mode,touch)}catch(e){await p.screenshot({path:`${dir}/${mode}-fail.jpg`});throw e}
  await p.close();
 }
 assert.deepEqual(errors,[]);
}finally{if(errors.length)console.error(errors.slice(0,5));await chrome.close()}
