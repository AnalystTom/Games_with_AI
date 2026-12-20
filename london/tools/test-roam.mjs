// Tests for the current city. First walk the joined map with the foot controller
// (no place(), fast travel or chapter changes). Separate, deterministic till
// trials have explicit start positions. The UI pass uses the normal build.
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {tills,points} from '../src/metroPlan.mjs';
const file=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href;
const chrome=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
const errors=[];
async function open(lab){
 const p=await chrome.newPage({viewport:{width:1136,height:692}});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'||/CONTEXT_LOST|GL_INVALID|Shader Error/.test(m.text()))errors.push(m.text().slice(-410))});
 await p.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
 await p.goto(file+(lab?'#lab':''));await p.waitForFunction(()=>window.ready,null,{timeout:80000});return p;
}
try{
 const lab=await open(true);lab.on('console',m=>{if(m.text().startsWith('Test:'))console.log(m.text())});
 const result=await lab.evaluate(({points,tills})=>{
  const {world:w,trip:t}=GTS,p=t.who;
  function check(ok,reason){if(!ok)throw Error(`${reason} / ${t.mode} at ${p.x.toFixed(2)},${p.z.toFixed(2)} / ${t.city?.phase} / ${t.ready()}`)}
  function tick(s,keys=[]){t.keys=new Set(keys);for(let i=0;i<Math.round(s*60);i++)t.tick(1/60)}
  function press(){t.keys.add('KeyE');t.action()}
  const run=['KeyW','ShiftLeft'];
  t.chapter('roamSquare');const district=w.district,city=t.city;w.render(.017,true);
  check(w.metro&&t.mode==='roam'&&!t.take&&t.weather===4,'Wrong arrival');
  for(const a of points)check(district.valid(a.x,a.z,.25)&&Number.isFinite(district.ground(a.x,a.z)),'Invalid pin '+a.name);
  const start=[p.x,p.z];t.go(0);check(city.pin===0&&start[0]===p.x&&start[1]===p.z,'Pin changed the player');
  let metres=0;const visited=[];
  function walk(x,z,stop){
   const left=()=>Math.hypot(p.x-x,p.z-z),budget=Math.ceil(left()*12+150);t.keys=new Set(run);
   for(let i=0;i<budget&&left()>.45;i++){
    t.yaw=Math.atan2(x-p.x,p.z-z);const a=p.x,b=p.z;t.tick(1/60);
    const diff=Math.hypot(p.x-a,p.z-b);check(diff<.26,'Discontinuous walk');metres+=diff;
   }
   tick(.31);check(left()<.55&&w.district===district&&city===t.city&&t.city.phase==='idle'&&!t.take,`Missed ${x},${z}`);
   if(stop){visited.push(stop);w.render(.016,true);console.log('Test: reached '+stop+' on foot')}
  }
  walk(-21.87,-340.91,'Jubilee Square');check(t.ready()==='Answer phone','No call');
  const calls=new Set();for(let k=0;k<5;k++){press();tick(.12);calls.add(city.message)}
  check(calls.size===5&&t.ready()==='Next message','Missing handset stories');
  walk(-19,-319.51);walk(-50,-319.51);walk(-50,-329.07,'Bossman’s');
  check(t.ready()==='Draw blaster'&&city.pin===-1,'First counter');walk(-50,-310);walk(28,-310);walk(28,-429);
  walk(-157,-429);walk(-157,-409.95,'Platform News');check(t.ready()==='Draw blaster','Second counter');
  walk(-157,-429);walk(-240,-429);walk(-240,-198,'Oxford Circus');walk(-288,-198);walk(-288,-217.06,'Needle Drop');
  check(t.ready()==='Draw blaster','Third counter');walk(-288,-198);walk(-240,-198);walk(-240,-92,'Piccadilly Circus');
  walk(-162,-92);walk(-162,-111.02,'Night Owl');check(t.ready()==='Draw blaster','Fourth counter');
  walk(-162,-92);walk(-115,-92);walk(-115,0,'Westminster');walk(165,0,'Westminster Bridge');walk(335,0,'South Bank');
  check(t.wallet===0&&city.stores.every(s=>s.stage==='idle'),'Walk triggered an incident');
  function reset(i){
   t.chapter('free');t.streetStores=null;t.townVisits=null;t.wallet=0;t.chapter('roam');
   const a=tills[i];if(i)t.place({x:a.x,z:a.z+a.dir*2,yaw:a.dir===1?0:Math.PI,pitch:0});
   check(w.district===district&&!t.take&&!t.hot,'Different city or old mission');
   tick(2.1,run);tick(.29);const c=t.city,s=c.stores[i],cast=[...c.officers,...c.cars];
   check(t.ready()==='Draw blaster'&&c.inside===i&&c.officers.length===6&&c.cars.length===3&&cast.every(a=>!a.responding),'Idle actors / shop');
   const anchor=[p.x,p.z];press();tick(.36,['KeyE']);
   check(c.toy.raise===1&&c.phase==='idle'&&!s.alarm&&s.stage==='idle'&&t.ready()==='Hold up shop','Draw triggered demand');
   tick(.04);press();tick(3.71,['KeyE']);
   check(c.bag===0&&c.stars===1&&s.emptied===1&&s.stage==='ready'&&t.ready()==='Hold to bag cash','Demand collected money');
   check(Math.hypot(p.x-anchor[0],p.z-anchor[1])<.05&&!t.driving,'Automated movement');
   tick(.1);press();return {a,c,s,cast};
  }
  function retained({c,cast}){
   const all=()=>[...c.officers,...c.cars];check(all().length===9&&all().every((a,k)=>a===cast[k]&&!a.responding),'Lost a patrol');
   const before=all().map(a=>[a.x,a.z]);tick(1.4);
   check(all().every(a=>Number.isFinite(a.x+a.z+a.yaw)),'Non-finite patrol');
   check(all().some((a,i)=>i<6&&Math.hypot(a.x-before[i][0],a.z-before[i][1])>.1)&&all().some((a,i)=>i>=6&&Math.hypot(a.x-before[i][0],a.z-before[i][1])>.1),'Patrol stopped');
  }
  const awards=[];
  for(const [i,till] of tills.entries()){
   const test=reset(i),{a,c,s}=test;tick(1.53,['KeyE']);
   check(s.paid===4&&c.bag===a.total&&!t.ready(),'Fourth bundle');tick(.356);
   check(s.stage==='spent'&&c.stars===3&&t.townVisits.has(i)&&!t.wallet,'Release during zip');
   t.yaw+=Math.PI;tick(1.55,run);check(c.inside===-1,'Door blocked');t.yaw=Math.PI/2;
   for(let j=0;j<38*30&&c.phase==='run';j++){
    if(p.x< -364||p.x>23)t.yaw=a.dir===1?Math.PI:0;
    t.tick(1/30);
   }
   check(c.phase==='idle'&&t.wallet===till.total&&!c.bag&&!c.stars,'Foot award '+till.name);t.stop();retained(test);awards.push(t.wallet);
  }
  const drive=reset(0),{c,s}=drive;tick(1.53,['KeyE']);tick(.356);t.yaw+=Math.PI;tick(1.55,run);t.driveCar();
  check(t.driving&&t.motor.kind==='cab'&&c.thefts===1&&c.phase==='run'&&c.bag===1600&&t.city===c&&!c.toy.out,'Car handoff');let sustained=0;
  for(let i=0;i<29*30&&c.phase==='run';i++){
   const m=t.motor;t.stick=[m.x< -192&&m.yaw>-3.06&&m.z< -230?-1:0,-1];
   const score=c.score;t.tick(1/30);
   if(c.phase==='run'&&!c.cooling&&c.score>=score)sustained++;
  }
  check(sustained>25&&c.phase==='idle'&&t.wallet===1600&&c.bag===0&&t.driving&&s.stage==='spent','Pursuit handoff and bank');
  t.stop();tick(4.3,['Space']);t.stop();t.driveCar();check(!t.driving&&c===t.city&&t.nearCar,'Park after pursuit');retained(drive);
  tick(86);check(s.stage==='idle'&&s.paid===0&&t.wallet===1600,'Restock or duplicate payment');
  const interrupted=reset(0),q=interrupted.c,store=interrupted.s;tick(.57,['KeyE']);tick(.15);
  check(q.bag===400&&store.stage==='ready'&&store.paid===1,'Partial bag');const progress=store.bagged;
  tick(.57,['KeyS']);tick(.12);check(store.bagged===progress&&q.bag===400,'Cash changed after walking away');
  tick(.75,['KeyW']);tick(.1);check(t.ready()==='Hold to bag cash','Resume unavailable');press();tick(1.35,['KeyE']);tick(.18);
  check(q.bag===1600&&store.stage==='spent','Resuming credited the wrong amount');
  tick(22);check(q.phase==='busted'&&q.lost===1600&&t.wallet===0&&!q.bag,'No arrest');const here=[p.x,p.z];
  press();tick(.1);check(q.phase==='idle'&&q===t.city&&Math.hypot(p.x-here[0],p.z-here[1])<.05,'Continue teleported');retained(interrupted);
  return {metres:Math.round(metres),visited,pins:points.length,awards,calls:calls.size,retained:interrupted.cast.length,drive:1600};
 },{tills,points});
 console.log('Continuous lap, four counter trials, partial bag, pursuit, parking, restock, arrest and recovery passed',result);await lab.close();
 const p=await open(false);
 for(const [id,key] of [['heistBtn','Space'],['driveBtn','Enter'],['squareBtn','Space'],['enter','Enter']]){
  const button=p.locator('#'+id);await button.focus();await p.keyboard.press(key);await p.waitForFunction(()=>GTS.trip.city&&GTS.ui.getMode()==='play');
  const [x,z,car,sky]=await p.evaluate(()=>{const t=GTS.trip;return [t.who.x,t.who.z,t.driving,t.weather]});
  assert.equal(!!car,id==='driveBtn');assert.equal(sky,id==='squareBtn'?4:id==='heistBtn'?2:0);assert.equal(x<0,id==='heistBtn'||id==='squareBtn');
  if(id==='heistBtn')assert(Math.abs(z+317.43)<.5);
  await p.click('#menuBtn');await p.click('#homeBtn');
 }
 assert.deepEqual(errors,[]);console.log('Keyboard launch of all four city entries, no network activity or browser errors.');
}finally{if(errors.length)console.error(errors.slice(0,3));await chrome.close()}
