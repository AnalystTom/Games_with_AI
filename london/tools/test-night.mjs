// Run from project root. Use real controls and the actual WebGL renderer;
// advancing the input clock avoids tying the checks to a particular GPU.
import {chromium} from 'playwright-core';import fs from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
import {route,lineAt,pathLength} from '../src/caper.mjs';
const dir='london/work/'+(process.env.SHOOT||'nightTest');fs.mkdirSync(dir,{recursive:true});
const file=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href;
const chrome=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
const errors=[];function observe(p){p.on('pageerror',e=>errors.push(e.stack?.slice(0,1050)));p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text().slice(-1450))});p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})}
async function ready(p){await p.waitForFunction(()=>window.ready||document.getElementById('progress').textContent.startsWith('Could not'),null,{timeout:71000});assert(await p.evaluate(()=>!!window.GTS),'Game did not load')}
try{
 const page=await chrome.newPage({viewport:{width:1280,height:720}});observe(page);await page.goto(file+'#lab');await ready(page);
 const valid=await page.evaluate(samples=>{
  let {world:w,trip:t}=GTS;t.chapter('night');let bad=[];
  samples.forEach(([x,z],i)=>{if(!t.valid(x,z))bad.push(i)});
  return {bad:bad.slice(0,11),sampled:samples.length,seller:!!w.away.shop,atDoor:t.valid(t.who.x,t.who.z)};
 },Array.from({length:Math.floor(pathLength*10)},(_,i)=>lineAt(.1*i)));console.log('Route clearance',valid);assert(valid.seller&&valid.atDoor&&!valid.bad.length);
 const checks=await page.evaluate(()=>{
  const {world:w,trip:t}=GTS,p=t.who;
  function test(edgeDelay){t.chapter('night');t.place({x:-43.847,z:-40.25,yaw:Math.PI/2,pitch:0});p.y=p.jump.ground=1.018;t.vx=5.92;t.keys.add('KeyW');t.keys.add('ShiftLeft');
   let i=0;while(!p.jump.air&&i++<30)t.tick(.005);
   const off=[p.jump.air,p.jump.grace];for(let j=0;j<edgeDelay;j++)t.tick(.005);t.jump();t.tick(.01);
   return {off,vy:p.jump.vy,air:p.jump.air};
  }
  const early=test(16),late=test(28);
  t.chapter('night');let snaps=0;const fire=t.onAction,events=[];t.onAction=e=>{events.push(e);fire(e)};
  t.jump();for(let i=0;i<61;i++)t.tick(.01);t.jump();for(let i=0;i<26;i++){t.tick(.01);if(t.motion.flash)snaps++;if(t.motion.flash)w.render(.01,true)}
  const buffer={air:p.jump.air,vy:p.jump.vy,jumps:events.filter(s=>s==='jump').length,flashes:snaps,landed:events.includes('touchdown')};
  function drop(reduce){w.reduced=reduce;t.chapter('night');t.place({x:-43.89,z:-40.25,yaw:0,pitch:0});p.y=p.jump.ground=1.018;t.keys.add('KeyW');t.keys.add('ShiftLeft');t.jump();let snaps=0,hold=0,trauma=0;
    for(let i=0;i<124;i++){t.tick(.01);if(t.motion.flash){snaps++;w.render(.01,true)}hold=Math.max(hold,t.motion.hold);trauma=Math.max(trauma,t.motion.trauma)}return {snaps,hold,trauma}}
  const heavy=drop(false),quiet=drop(true);w.reduced=false;t.onAction=fire;
  return {early,late,buffer,heavy,quiet};
 });console.log('Jump timing',checks);assert(checks.early.vy>5&&checks.late.vy<0);assert(checks.buffer.air&&checks.buffer.jumps===2&&checks.buffer.landed&&checks.buffer.flashes===0);assert(checks.heavy.snaps===1&&checks.heavy.trauma>.4&&checks.heavy.hold>.024);assert.deepEqual(checks.quiet,{snaps:0,hold:0,trauma:0});
 const play=async(hz,sprint,capture=false)=>page.evaluate(({hz,sprint,capture})=>{
  const {trip:t,world:w}=GTS,dt=Math.min(.095,1/hz),p=t.who,k=t.keys;
  t.chapter('night');t.time=2.36;const shots={},marks=[],used=new Set();let jump=0,apex=0,landing=0,far=0,high=0;
  const draw=(name)=>{if(!capture||shots[name])return;w.render(dt,true);shots[name]=document.querySelector('#screen').toDataURL('image/jpeg',.95).split(',')[1]};
  draw('shop');k.add('KeyW');k.add('ShiftLeft');for(let i=0;i<9*hz&&!t.ready();i++){t.tick(dt);if(p.z< -49)draw('aisle')}
  if(!t.ready())throw Error('No prompt in centre aisle at '+p.z);draw('counter');t.stop();t.action();k.add('KeyW');if(sprint)k.add('ShiftLeft');
  const r=t.take;
  for(let i=0;i<hz*46&&!['won','busted'].includes(r.phase);i++){
   const phase=r.phase,leg=r.leg;
   if(phase==='run'){
    const hop=(id)=>{if(used.has(id))return;used.add(id);jump=id+1;t.jump()};
    if(p.x>-44.74&&p.x<-42.5&&Math.abs(p.z+40.25)<1.78)hop(0);
    if(p.z>-29.34&&p.z<-25&&p.x>-19.85&&p.x< -14)hop(1);
    if(p.x>9.91&&p.x<12.6&&p.z>-4.5&&p.z<1.12)hop(2);
   }
   t.tick(dt);if(capture&&i%Math.ceil(hz/7)===0)w.render(dt,true);
   if(p.grab>.14&&p.grab<.18)draw('reach');if(p.grab>.211&&p.grab<.35)draw('grab');if(p.grab>.38&&p.grab<.47)draw('lift');if(phase!==r.phase&&r.phase==='run')draw('turn');
   if(r.phase==='run'){
    if(r.elapsed>1)draw('exit');if(r.along>17)draw('approach');if(r.along>23)draw('ramp');
    if(p.jump.air&&p.jump.age>.272&&jump>apex){apex=jump;draw('jump'+jump)}
    if(!p.jump.air&&p.jump.land<.08&&landing<jump){landing=jump;draw('land'+jump)}
    if(r.along>54)draw('city');if(r.along>88)draw('roundel');if(r.along>119)draw('arcade');if(r.along>167)draw('dash');
    high=Math.max(high,p.y);far=Math.max(far,r.off);
   }
   if(r.leg!==leg)marks.push([leg,+p.x.toFixed(1),+p.z.toFixed(1)]);
  }
  if(r.medal!==(sprint?'Gold':'Silver'))throw Error('Medal '+r.medal+' for '+[r.clean,r.elapsed]);
  t.stop();draw('cab');for(let i=0;i<Math.ceil(hz*4.67);i++){
   t.tick(dt);if(r.after>.4)draw('boarding');if(r.after>.633)draw('enter');if(r.after>.93)draw('start');if(r.after>1.99)draw('ride');if(r.after>3.04)draw('out');if(r.after>4.061)draw('leave');
  }
  draw('after');if(!t.valid(p.x,p.z))throw Error('Invalid arrival after the cab');const result={hz,sprint,phase:r.phase,n:r.clean,score:r.value,time:+r.elapsed.toFixed(3),splits:r.splits.map(s=>+s.toFixed(2)),far:+far.toFixed(3),high:+high.toFixed(3),next:t.ready(),at:[p.x,p.z],shots};
  const old=t.topScore;t.action();if(!t.ready())throw Error('R did not return to the counter');let dur=0;while(!t.ready()&&dur<9){t.keys.add('KeyW');t.tick(.04);dur+=.04}t.action();for(let i=0;i<540;i++)t.tick(.09);result.fail=t.take?.phase;t.action();result.reset=t.take?.phase==='find'&&old===t.topScore&&!p.carry;
  return result;
 },{hz,sprint,capture});
 for(const [hz,sprint,grab] of [[40,true,true],[15,false],[24,true],[30,false],[60,true],[120,true]]){
   const result=await play(hz,sprint,grab&&!process.env.NO_SHOTS);for(const [name,bytes] of Object.entries(result.shots))fs.writeFileSync(dir+'/'+name+'.jpg',Buffer.from(bytes,'base64'));delete result.shots;
   console.log(JSON.stringify(result));assert.equal(result.phase,'won');assert.equal(result.n,3);assert(result.score===1200&&result.splits.length===5&&result.next==='Try again'&&result.fail==='busted'&&result.reset);
 }
 const reactions=await page.evaluate(()=>{
   const {trip:t,world:w}=GTS,res=[];
   for(const hz of [24,60,100])for(const input of ['keyboard','sprint','stick'])for(const ms of [0,50,150,250,400,Infinity]){
    const dt=1/hz;t.chapter('night');t.retryTake();t.action();const r=t.take,p=t.who;
    if(input==='stick')t.stick=[0,-1];else t.keys.add('KeyW');if(input==='sprint')t.keys.add('ShiftLeft');
    let due=null,stalls=0,hidden=0,calls=0,prev=false;
    for(let i=0;i<hz*46&&!['won','busted'].includes(r.phase);i++){
     if(t.jumpCue&&!prev&&due===null)due=t.time+ms*.001;
     prev=!!t.jumpCue;
     if(due!==null&&t.time+1e-7>=due){t.jump();calls++;due=null}
     t.tick(dt);if(r.phase!=='run')continue;
     if(r.elapsed<1.4){t.camera(w.camera,16/9);if(!p.visible)hidden++}
     if(r.elapsed>.5&&p.speed<.54&&!t.motion.hold)stalls++;
    }
    res.push({input,ms,hz,ok:r.phase==='won',calls,n:r.clean,time:+r.elapsed.toFixed(2),stalls,hidden});
   }return res;
 });
 const failed=reactions.filter(a=>!a.ok||a.stalls||a.hidden||a.n!==(a.ms===Infinity?0:3));
 console.log('Reaction-time tests',reactions.length,'0 / 50 / 150 / 250 / 400 ms & no press · failures',failed,'first',reactions.slice(0,4));assert.deepEqual(failed,[]);
 await page.close();
 for(const mode of process.argv.slice(2)){
  const phone=mode==='phone'||mode==='small',isSmall=mode==='small';const p=await chrome.newPage({viewport:phone?isSmall?{width:320,height:580}:{width:414,height:824}:{width:1280,height:812},isMobile:phone,hasTouch:phone});observe(p);
  await p.goto(file);await ready(p);const shoot=async s=>p.screenshot({path:dir+'/'+mode+'-'+s+'.jpg',quality:91});const click=sel=>phone?p.locator(sel).tap():p.locator(sel).click();
  await click('#heistBtn');await p.waitForFunction(()=>GTS.trip.take?.phase==='find'&&!document.getElementById('nightHUD').hidden);await shoot('shop');
  if(phone)await click('#jumpPad');else await p.keyboard.press('Space');await p.waitForFunction(()=>GTS.trip.who.jump.air);await p.waitForFunction(()=>!GTS.trip.who.jump.air);
  await p.evaluate(()=>{const t=GTS.trip;t.keys.add('KeyW');for(let i=0;i<270&&!t.ready();i++)t.tick(.033);t.stop()});await p.locator('#interact').waitFor({state:'visible'});await shoot('counter');
  if(phone)await click('#interact');else await p.keyboard.press('e');
  await p.waitForFunction(()=>GTS.trip.take?.phase==='run');
  await p.evaluate(()=>{const t=GTS.trip;t.keys.add('KeyW');for(let i=0;i<190&&t.take.along<21.4;i++)t.tick(.025);t.stop()});
  await p.waitForTimeout(255);await shoot('ramp');await click('#mapBtn');await shoot('map');await click('#close');
  await p.evaluate(()=>{const t=GTS.trip;t.keys.add('KeyW');for(let i=0;i<2100&&t.take.phase==='run';i++){const v=t.who;if(v.speed<.43&&!v.jump.air)t.jump();t.tick(.025)}t.stop()});
  await p.waitForTimeout(416);await shoot('score');const won=await p.evaluate(()=>[GTS.trip.take.phase,GTS.trip.take.elapsed]);assert.equal(won[0],'won');
  if(phone){await p.locator('#interact').waitFor({state:'visible'});await click('#interact')}else await p.keyboard.press('r');
  await p.waitForFunction(()=>GTS.trip.take?.phase==='find');assert(await p.evaluate(()=>!!GTS.trip.ready()));
  await click('#interact');await p.waitForFunction(()=>GTS.trip.take?.number===2);
  await p.evaluate(()=>{const t=GTS.trip;t.keys.add('KeyW');t.keys.add('ShiftLeft');for(let i=0;i<1800&&t.take.after<4.79;i++)t.tick(.025);t.stop()});
  await p.locator('#deliverCut').waitFor({state:'visible'});await shoot('package');
  if(phone)await click('#deliverCut');else await p.keyboard.press('b');
  await p.waitForFunction(()=>GTS.trip.mode==='pier'&&GTS.trip.haul?.number===2);await shoot('courier');
  await click('#menuBtn');await click('[data-mode="free"]');await p.waitForFunction(()=>!GTS.trip.take&&!GTS.trip.haul&&!GTS.trip.who.carry);console.log(mode,'UI jump, grab, finish, retry, delivery link and chapter change passed',won);await p.close();
 }
 assert.deepEqual(errors,[]);console.log('All night runs passed');
}finally{if(errors.length)console.error(errors.slice(0,5));await chrome.close()}
