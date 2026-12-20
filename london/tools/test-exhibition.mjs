// Exercise actual on-foot movement, exhibit controls and browser exports.
// Run from project root with FILE=.../GTS7.html for a release, otherwise preview.
import {chromium} from 'playwright-core';
import fs from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const dir='london/work/'+(process.env.SHOOT||'hallTest');fs.mkdirSync(dir,{recursive:true});
const file=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href;
const chrome=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
const errors=[];
function observe(p){p.on('pageerror',e=>{errors.push(e.stack?.slice(0,1090));console.log('JS',e.message)});p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text().slice(-1539))});p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})}
async function ready(p){await p.waitForFunction(()=>window.ready||document.getElementById('progress').textContent.startsWith('Could not'),null,{timeout:71000});assert(await p.evaluate(()=>!!window.GTS),'Game did not load')}
const path=[[-18,80],[-18,82.22],[0,82.22],[0,65],[0,56],[0,40],[0,27],[1.12,17.24],[0,9.35,'glass'],[7.3,6.4],[10,.64],[25.52,-.816,'stereo'],[46.78,-.73,'clock'],[11,-.494],[6.95,-5.96],[0,-6.87],[-7,-6.09],[-11,-1.18],[-42.14,.12,'loom'],[-24.38,-.71,'press'],[-12,-.71],[-6.75,-5.81],[0,-7.94],[0,-25],[.1,-42],[.21,-55]];
const ascent=[[-2.9,39.9],[-8.95,39.25],[-8.95,35.4],[-8.95,29.412],[-8.95,23.84],[-8.95,19.128],[-12.95,19.12],[-13.118,13.46],[-36.11,13.41],[-56.167,13.43],[-56.12,8.95],[-61.71,8.95],[-69.67,8.95],[-74.29,8.95],[-74.24,1.42]];
try{
 const pg=await chrome.newPage({viewport:{width:1280,height:720}});observe(pg);await pg.goto(file+'#lab');await ready(pg);
 const base=await pg.evaluate(({path,ascent})=>{
  const {trip:t,world:w}=GTS;t.chapter('crystal');const p=t.who;
  const bad=[],drift=[],invalid=[],shots={},proof=[];let count=0,walk=0,high=0,peak=0;
  const snap=name=>{const c=w.render(.025,true);peak=Math.max(peak,c.triangles);shots[name]=document.querySelector('#screen').toDataURL('image/jpeg',.948).split(',')[1]};
  const paths=[path,ascent];
  for(const [x,z,y] of [[-18,80,0],[-42.1,66.45,0],[-8.95,19,7.3152],[-56.18,8.9,7.3152],[0,71,0],[0,20,0]])if(Math.abs(w.district.ground(x,z)-y)>.01)invalid.push([x,z]);
  for(const [i,a] of t.views.entries()){
   t.go(i);t.first=false;if(!t.valid(a.x,a.z))bad.push([i,a.name]);
   snap('view'+i);
   const start=t.yaw;
   for(let j=0;j<20;j++){t.yaw=start+j*.314159265;t.camera(w.camera,16/9);const v=w.camera.position;if(!t.valid(v.x,v.z,.053)||v.y<w.district.ground(v.x,v.z)+.387)drift.push([i,j,v.x,v.y,v.z])}
  }
  for(const [n,row] of paths.entries())for(const reverse of [false,true]){
   const list=reverse?[...row].reverse():row;
   for(let k=1;k<list.length;k++){
    const [a,b]=list[k-1],[x,z]=list[k],N=Math.ceil(Math.hypot(x-a,z-b)*17);
    let floor=w.district.ground(a,b);
    for(let j=0;j<=N;j++){
     const px=a+(x-a)*j/N,pz=b+(z-b)*j/N,h=w.district.ground(px,pz);count++;high=Math.max(high,h);
     if((!t.valid(px,pz,.356)||Math.abs(h-floor)>.09)&&bad.length<14)bad.push([n,reverse,k,+px.toFixed(2),+pz.toFixed(2),h]);floor=h;
    }
   }
   t.place({x:list[0][0],z:list[0][1],yaw:0,pitch:-.052});t.first=false;
   for(const [i,[x,z,id]] of list.entries()){
    let j=0;
    while(Math.hypot(x-p.x,z-p.z)>.162&&j++<380){
     t.yaw=Math.atan2(x-p.x,p.z-z);t.keys.add('KeyW');t.keys.add('ShiftLeft');t.tick(.025);walk++;
     if(!t.valid(p.x,p.z))invalid.push([p.x,p.z]);
    }
    if(j>=380)throw Error('Stuck on '+JSON.stringify({i,n,reverse,x,z,px:p.x,pz:p.z}));
    t.stop();t.vx=t.vz=p.speed=0;
    for(let j=0;j<13;j++)t.tick(.024);
    if(Math.abs(p.y-w.district.ground(p.x,p.z))>.018)invalid.push([p.x,p.z,p.y]);
    if(!reverse&&id){
     const prompt=t.ready();t.action();t.tick(.025);if(t.demo?.id!==id)throw Error('No demo '+id+' / '+prompt);
     for(let f=0;f<92;f++){t.tick(.025);if(f%8===0)w.render(.025,true);if(f===43)snap(id);if(f===81&&id==='press')snap('ink')}
     proof.push({id,prompt});
    }
    if(n===1&&[2,3,5,7,8,10,11,12].includes(i))snap((reverse?'back':'walk')+i);
   }
  }
  const stamps=[...t.impressions],printed=t.handbill,regs=[];
  for(let i=0;i<3;i++){
   t.chapter('old');w.render(.045,true);t.chapter('crystal');w.render(.045,true);t.go(1);t.changeWeather(3);w.render(.045,true);if(!i)snap('shower');
   t.go(0);w.render(.045,true);t.changeWeather(1);w.render(.045,true);regs.push({...w.lens.renderer.info.memory});
  }
  return {bad,invalid:invalid.slice(0,7),drift:drift.slice(0,6),shots,count,walk,high,peak,proof,stamps,printed,regs};
 },{path,ascent});
 for(const [id,bytes] of Object.entries(base.shots))fs.writeFileSync(dir+'/'+id+'.jpg',Buffer.from(bytes,'base64'));delete base.shots;console.log('Exhibition',JSON.stringify(base));
 assert.deepEqual([...base.bad,...base.invalid,...base.drift],[]);assert.equal(base.stamps.length,4);assert(base.printed);assert.deepEqual(base.regs[1],base.regs[2]);await pg.close();
 for(const mode of process.argv.slice(2)){
  const small=mode==='small',phone=mode==='phone'||small,wide=mode==='landscape';
  const p=await chrome.newPage({viewport:phone?small?{width:320,height:590}:{width:414,height:816}:wide?{width:740,height:350}:{width:1280,height:812},isMobile:phone||wide,hasTouch:phone||wide,acceptDownloads:true});observe(p);await p.goto(file);await ready(p);
  const snap=async s=>p.screenshot({path:dir+'/'+mode+'-'+s+'.jpg',quality:92});
  const click=sel=>phone||wide?p.locator(sel).tap():p.locator(sel).click();
  const wait=ms=>p.waitForTimeout(ms);
  async function framed(sel){
   const a=await p.evaluate(selector=>{
    const el=document.querySelector(selector),box=el.getBoundingClientRect(),page=document.querySelector('#page'),r=page.getBoundingClientRect();
    return [box.top>=r.top-.5,box.bottom<=Math.min(innerHeight,r.bottom)+.5,box.right<=innerWidth+.5,page.scrollTop===0,getComputedStyle(document.querySelector('#attribution')).display==='none'];
   },sel);assert(a.every(Boolean),`${mode}: ${sel} obscured ${a}`);
  }
  const download=async (sel,name)=>{const [d]=await Promise.all([p.waitForEvent('download'),click(sel)]);assert(d.suggestedFilename().endsWith('.jpg'));await d.saveAs(dir+'/'+mode+'-'+name+'.jpg');assert(fs.statSync(dir+'/'+mode+'-'+name+'.jpg').size>12000)};
  await snap('home');await click('#glassBtn');await p.locator('#field.guide').waitFor({state:'visible'});await snap('start');await click('#mapBtn');await snap('map');assert.equal(await p.locator('a[href*="google.com/maps"]').count(),0);await click('#guideBook');await snap('guide');await click('#sources1851');assert((await p.locator('#history1851').textContent()).includes('Royal Parks'));await click('[data-pin="loom"]');await p.waitForFunction(()=>GTS.trip.pinExhibit==='loom');
  for(const [v,id] of [[7,'press'],[3,'glass'],[5,'stereo'],[6,'clock'],[4,'loom'],[7,'press']]){
   await click('#mapBtn');await click(`[data-jump="${v}"]`);await p.locator('#interact').waitFor({state:'visible'});
   await p.waitForFunction(()=>document.querySelector('#interact span').textContent===GTS.trip.ready());
   const before=await p.locator('#interact').innerText();if(id==='clock')await snap('ready');
   if(phone||wide)await click('#interact');else await p.keyboard.press('e');
   await p.waitForFunction(id=>GTS.trip.demo?.id===id&&GTS.trip.time-GTS.trip.demo.start>1.58,id);
   if(id==='stereo'){
    await click('#interact');await p.locator('#stereoCard').waitFor();await snap('optics');
    const pair=await p.evaluate(()=>{const [a,b]=GTS.trip.pair.map(c=>c.getContext('2d').getImageData(0,0,700,700).data);let d=0;for(let i=0;i<a.length;i+=4)d+=Math.abs(a[i]-b[i]);return d/490000});assert(pair>.46&&pair<65,'stereo '+pair);console.log(mode,'stereo eye difference',pair);
    await click('[data-glass="red"]');await wait(220);await framed('#keepCard');assert.equal(await p.locator('.plates [aria-pressed=true]').count(),1);await snap('red');await download('#keepCard','stereo');await click('#again');
   }else if(id==='press'&&before.includes('Print')){
    await click('#interact');await p.locator('#saveSheet').waitFor();await framed('#saveSheet');await snap('handbill');
    const tint=()=>p.evaluate(()=>{const c=document.querySelector('#sheet canvas'),v=c.getContext('2d').getImageData(150,446,472,331).data;let n=0;for(let i=0;i<v.length;i+=16)n+=v[i]-v[i+1];return n});
    const first=await tint();await click('[data-ink=red]');await wait(182);assert(await tint()>first+100000);await snap('carmine');await click('[data-ink=umber]');await click('[data-ink=blue]');assert.equal(await tint(),first);
    await download('#saveSheet','paper');await click('#again');
   }else if(id==='clock'){
    const covered=await p.evaluate(()=>['#notify','#field','#thumb','#mapBtn'].filter(sel=>{
     const b=document.querySelector(sel),r=b.getBoundingClientRect();return !b.hidden&&r.right>=innerWidth*.33&&r.left<=innerWidth*.67&&r.top<=innerHeight*.77&&r.bottom>=innerHeight*.23;
    }));await snap('chime');assert.deepEqual(covered,[],mode+' · clock covered by '+covered.join(', '));
   }
   console.log(mode,id,before.replace(/\s+/g,' '));
  }
  const tally=await p.evaluate(()=>[GTS.trip.plates.size,GTS.trip.impressions.size,GTS.trip.handbill,GTS.trip.stamps.size]);assert.deepEqual(tally,[4,4,true,0]);
  await click('#snap');await wait(150);await click('#flip');await wait(230);assert.equal(await p.locator('#flip').innerText(),'Hall');await snap('selfie');await click('#exitCamera');
  await click('#mapBtn');await click('[data-jump="8"]');await p.waitForFunction(()=>document.querySelector('#interact span').textContent.includes('opera glass'));
  await click('#interact');await p.locator('#cameraHUD.opera').waitFor();await wait(250);await snap('opera');await p.keyboard.press('v');assert.equal(await p.evaluate(()=>GTS.trip.selfie),false);
  await download('#capture','engraving');await click('#exitCamera');
  await click('#menuBtn');await click('[data-mode="roam"]');await p.waitForFunction(()=>GTS.trip.city&&GTS.trip.mode==='roam');await click('#menuBtn');await click('[data-mode="crystal"]');await click('#field');await p.locator('#saveSheet').waitFor({state:'visible'});await click('#again');console.log(mode,'gallery controls, visit, optics, handbill and transfer OK');await p.close();
 }
 assert.deepEqual(errors,[]);console.log('All exhibition tests passed');
}finally{if(errors.length)console.error(errors.slice(0,5));await chrome.close()}
