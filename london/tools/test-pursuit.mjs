// Real physics, not a replay of coordinates. The page is isolated from the
// network. Exercise tap / hold, both routes, a genuine arrest and oblique view.
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {routes,lineAt} from '../src/caper.mjs';
const dir='london/work/'+(process.env.SHOOT||'patrolQA');mkdirSync(dir,{recursive:true});
const file=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href;
const chrome=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
const issues=[];
async function open(width,height,touch,lab=false){
 const p=await chrome.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
 p.on('pageerror',e=>{issues.push(e.message);console.log(e.message)});p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Shader Error|CONTEXT_LOST/.test(m.text()))issues.push(m.text().slice(-270))});
 await p.route(/^https?:/,r=>{issues.push(r.request().url());return r.abort()});
 await p.goto(file+(lab?'#lab':''));await p.waitForFunction(()=>window.ready,null,{timeout:65000});return p;
}
try{
 const p=await open(1416,834,false,true);
 const test=await p.evaluate(points=>{
  const {world:w,trip:t}=GTS,keys=t.keys,p=t.who,events=[],runs=[],views={};t.onAction=cue=>events.push(cue);
  function capture(name){w.render(.026,true);views[name]=document.querySelector('#screen').toDataURL('image/jpeg',.934).split(',')[1]}
  t.chapter('night');if(points.some(([x,z])=>!t.valid(x,z)))throw Error('Shortcut obstructed');
  let bank=0;
  for(const [path,hold,stop,slow,wait,jumps,hz] of [[0,0,0,false,0,true,60],[0,0,3.19,false,0,false,60],[1,1.55,Infinity,false,0,true,60],[1,3.4,Infinity,false,0,true,24],[1,3.4,Infinity,false,0,true,100],[0,3.4,Infinity,false,0,true,60],[0,3.45,Infinity,true,0,true,60],[0,0,Infinity,false,.83,false,60],[0,0,Infinity,false,1.51,true,60],[1,0,Infinity,false,0,false,60]]){
   t.preferredPath=path;t.retryTake();events.length=0;
   if(t.ready()!=='Rob the shop'||p.carry||t.take.officers.length||t.take.cars.length)throw Error('Dirty retry');
   keys.add('KeyE');t.action();const r=t.take;let next=null,near=Infinity,pressure=0,blue=0,panic=0,heat=0,frames=0;
   for(let i=0;i<50*hz&&r.phase!=='won'&&r.phase!=='busted';i++){
    if(i/hz>=hold)keys.delete('KeyE');
    if(r.elapsed>=wait&&r.elapsed<stop){keys.add('KeyW');if(!slow)keys.add('ShiftLeft')}else keys.delete('KeyW');
    if(jumps&&t.jumpCue&&!next)next=t.time+.237;
    if(next&&t.time>=next){next=null;t.jump()}
    t.tick(1/hz);
    if(r.phase!=='run')continue;
    if(!r.alarm||r.cash<750||r.officers.length!==r.heat||r.heat<heat)throw Error('Response lost '+[r.elapsed,r.cash,r.alarm,r.heat,heat,r.officers.length]);
    for(const a of r.officers)if(!Number.isFinite(a.x+a.y+a.z+a.yaw)||!t.valid(a.x,a.z,.17))throw Error('Officer left the city');
    heat=r.heat;near=Math.min(near,r.nearest);pressure=Math.max(pressure,r.caught);
    if(i%Math.ceil(hz*.135)===0&&hold>3&&hz===60&&!slow){
     w.render(.097,true);blue=Math.max(blue,r.cars.length);frames++;
     for(const a of w.away.crowd.all)panic=Math.max(panic,a.panic||0);
     if(r.elapsed>=4.42&&!views.backward){const yaw=t.yaw;keys.add('KeyQ');capture('backward');keys.delete('KeyQ');if(yaw!==t.yaw)throw Error('Rear view steers')}
     if(r.elapsed>12&&!views.incoming)capture('incoming');
    }
    if(!jumps&&r.lost&&!views.lost)capture('lost');
   }
   if(!events.includes('snatch')||!events.includes('alarm')||r.alarm)throw Error('No alarm or no shutoff');
   const won=r.phase==='won';if(won!==(!slow&&stop===Infinity))throw Error('Outcome '+[path,hold,stop,slow,wait,hz,r.phase]);
   if(frames&&(!blue||panic<.1))throw Error('Street never reacted');
   if(r.cash!==1200+r.packs*300-r.lost||r.value!==(won?r.cash:0))throw Error('Bad bag');
   if(won){bank+=r.value;if(jumps&&r.clean!==(path?2:3))throw Error('Clean '+r.clean)}
   else{
    if(!r.arrest||r.caught<1||!events.includes('arrest')||p.carry)throw Error('Arrest without officer');
    for(let j=0;j<90;j++)t.tick(.016);
    capture(stop===0?'shop-arrest':slow?'road-arrest':'ramp-arrest');
   }
   for(let j=0;j<30;j++)t.tick(.05);
   if((t.wallet||0)!==bank)throw Error('Wallet changed twice or money after arrest');
   runs.push([path,hold,hz,slow,r.phase,r.value,+r.elapsed.toFixed(2),heat,blue,+panic.toFixed(2),+near.toFixed(2),+pressure.toFixed(2)]);
  }
  t.chapter('free');w.render(.01,true);
  if(t.take||w.scene.getObjectByName('Night Run • Police 0')?.visible||p.carry)throw Error('Night actors leaked');
  return {runs,views,bank};
 },Array.from({length:Math.floor(routes[1].length*10)},(_,i)=>lineAt(.1*i,1)));
 for(const [name,jpg] of Object.entries(test.views))writeFileSync(`${dir}/${name}.jpg`,Buffer.from(jpg,'base64'));
 console.log('Runs: route,hold,Hz,jog,result,cash,time,heat,patrol,panic,minGap,contact',JSON.stringify(test.runs),'wallet',test.bank);await p.close();
 for(const variant of process.argv.slice(2)){
  const touch=variant!=='desktop',[width,height]=variant==='phone'?[414,824]:variant==='small'?[320,580]:variant==='landscape'?[740,375]:[1280,800];
  const page=await open(width,height,touch),shot=view=>page.screenshot({path:`${dir}/${variant}-${view}.jpg`,quality:93});
  const hit=sel=>touch?page.locator(sel).tap():page.locator(sel).click();
  const cdp=await page.context().newCDPSession(page);
  async function press(id,down){
   const b=down?await page.locator(id).boundingBox():null;
   await cdp.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:b?[{x:b.x+.5*b.width,y:b.y+.5*b.height,id:1}]:[]});
  }
  await hit('#players [data-hero=queen]');await hit('#heistBtn');await page.waitForFunction(()=>GTS.trip.area==='old');
  if(touch)await hit('#pathBtn');else await page.keyboard.press('x');
  assert.equal(await page.evaluate(()=>GTS.trip.take.path),1);
  await page.evaluate(()=>{const t=GTS.trip;t.keys.add('KeyW');for(let i=0;i<320&&!t.ready();i++)t.tick(.026);t.stop()});
  await page.locator('#interact').waitFor({state:'visible'});
  if(touch)await press('#interact',true);else await page.keyboard.down('e');
  await page.waitForFunction(()=>GTS.trip.take.packs>=2);await shot('loading');
  if(touch)await press('#interact',false);else await page.keyboard.up('e');
  await page.waitForFunction(()=>GTS.trip.take.phase==='run');
  assert(await page.evaluate(()=>GTS.trip.take.cash>=1800&&GTS.trip.take.cash<3600&&!GTS.trip.keys.has('KeyE')));
  await page.evaluate(()=>{const t=GTS.trip;t.keys.add('KeyW');t.keys.add('ShiftLeft');for(let i=0;i<500&&t.take.elapsed<2.58;i++)t.tick(.016)});
  if(touch)await press('#rear',true);else await page.keyboard.down('q');
  await page.waitForFunction(()=>GTS.trip.keys.has('KeyQ'));await shot('pursuit');
  if(touch)await press('#rear',false);else await page.keyboard.up('q');
  await page.evaluate(()=>{const t=GTS.trip;t.stop();for(let i=0;i<720&&t.take.after<.83;i++)t.tick(.02)});
  await page.waitForFunction(()=>GTS.trip.take.phase==='busted');await page.locator('#verdict').waitFor({state:'visible'});await shot('busted');
  await hit('#interact');await page.waitForFunction(()=>GTS.trip.take.phase==='find');await hit('#interact');await page.waitForFunction(()=>GTS.trip.take.phase==='run');
  assert(await page.evaluate(()=>GTS.trip.take.cash===1200&&GTS.trip.take.number===2));
  await page.evaluate(()=>{const t=GTS.trip;t.keys.add('KeyW');t.keys.add('ShiftLeft');let mark;for(let i=0;i<1500&&t.take.after<1.24;i++){
   if(t.jumpCue&&!mark)mark=t.time+.215;if(mark!=null&&t.time>=mark){t.jump();mark=null}t.tick(.02)
  }
   const r=t.take;if(r.phase!=='won')throw Error('No cab: '+[r.phase,r.elapsed,r.path,r.clean,r.off,r.cash,t.who.x,t.who.z]);
  });
  await page.waitForFunction(()=>!document.querySelector('#verdict').hidden);await shot('escaped');
  await page.evaluate(()=>{const t=GTS.trip;for(let i=0;i<100&&t.take.after<4.87;i++)t.tick(.06)});
  await hit('#buyPaint');await hit('[data-paint="3"]');assert(await page.evaluate(()=>GTS.trip.paint===3&&GTS.trip.wallet===0));
  await hit('#westDrive');await page.waitForFunction(()=>GTS.trip.driving);await shot('reward');console.log(variant,'route change, hold, rear, arrest, retry, cab and paid respray passed');await page.close();
 }
 assert.deepEqual(issues,[]);
}finally{if(issues.length)console.error(issues.slice(0,5));await chrome.close()}
