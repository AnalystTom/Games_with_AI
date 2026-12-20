// Actual desktop and coarse-pointer controls: rendering and UI interactions
// are live, only the long straight for the bridge trial is stepped offscreen.
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const dir='london/work/'+(process.env.SHOOT||'castQA');mkdirSync(dir,{recursive:true});
const url=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href;
const chrome=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
const sizes={desktop:[1366,835],phone:[414,824],small:[320,580],landscape:[740,375],sandbox:[512,320]};
const errors=[];
try{
 for(const mode of process.argv.slice(2)){
  const [width,height]=sizes[mode],touch=mode!=='desktop'&&mode!=='sandbox';
  const p=await chrome.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|CONTEXT_LOST/.test(m.text()))errors.push(m.text().slice(-450))});
  await p.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
  await p.goto(url);await p.waitForFunction(()=>window.ready,null,{timeout:59000});
  const hit=sel=>touch?p.locator(sel).tap():p.locator(sel).click(),shot=id=>p.screenshot({path:`${dir}/${mode}-${id}.jpg`,quality:94});
  async function usable(tag,selector){
   const bad=await p.evaluate(selector=>Array.from(document.querySelectorAll(selector)).map(b=>{
    const r=b.getBoundingClientRect();if(!r.width||!r.height||b.disabled)return null;
    const target=document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5);
    return r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||!b.contains(target)?[b.id||b.dataset.hero,[r.left,r.top,r.width,r.height].map(Math.round),target?.id||target?.tagName]:null;
   }).filter(Boolean),selector);
   if(bad.length){console.error(mode,tag,bad);errors.push([mode,tag,bad])}
  }
  await shot('home');await usable('title','#home button');
  await hit('#players [data-hero=queen]');await hit('#enter');await p.waitForFunction(()=>GTS.trip.who.hero==='queen'&&GTS.trip.nearCar);await shot('walk');
  if(!touch&&mode==='desktop'){
   const sizes=new Set();
   for(const id of ['queen','freddie','amy','will','charlie','local']){
    await p.keyboard.press('z');await p.locator('#headshots').waitFor({state:'visible'});
    if(id==='freddie')await shot('switch');await hit('#headshots [data-hero='+id+']');
    await p.keyboard.press('h');await p.waitForFunction(()=>GTS.trip.who.poseAge>.82);await shot(id);
    const r=await p.evaluate(()=>{const {trip:t,world:w}=GTS;return [t.who.hero,w.scene.getObjectByName('London • Player').geometry.index.count]});assert(r[0]===id);sizes.add(r[1]);
    await p.keyboard.down('w');await p.waitForFunction(()=>GTS.trip.who.poseAge==null);await p.keyboard.up('w');
   }
   assert.equal(sizes.size,6);console.log('Unique live player meshes',Array.from(sizes));
  }else{
   await hit('#brand');await shot('switch');await hit('#headshots [data-hero=freddie]');
   assert(await p.evaluate(()=>GTS.trip.who.hero==='freddie'));
  }
  await hit('#menuBtn');await hit('#homeBtn');await hit('#driveBtn');await p.waitForFunction(()=>GTS.trip.driving&&!document.getElementById('speedo').hidden);
  await shot('car');await usable('car','#hud button');
  const cdp=touch?await p.context().newCDPSession(p):null;
  async function hold(sel,key,condition){
   const b=await p.locator(sel).boundingBox();
   if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width*.5,y:b.y+b.height*.5,id:8}]});else await p.keyboard.down(key);
   await p.waitForFunction(condition,null,{timeout:7800});
   if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await p.keyboard.up(key);
  }
  await hold('#gas','w',()=>GTS.trip.motor.speed>2.5);await shot('gas');
  if(touch){await hit('#wheelCam');await hit('#radioBtn')}else {await p.keyboard.press('v');await p.keyboard.press('j')}
  await p.waitForFunction(()=>GTS.trip.first&&GTS.trip.radio===1);await shot('inside');
  const best=await p.evaluate(()=>{const t=GTS.trip;t.resetCar();t.keys.add('KeyW');for(let i=0;i<1100&&!t.bridgeBest;i++)t.tick(1/60);t.stop();return [t.bridgeBest,t.wallet,t.motor.x]});
  console.log(mode,'bridge',best);assert(best[0]>5&&best[0]<12&&best[1]===250);
  await hold('#drift','Space',()=>Math.abs(GTS.trip.motor.speed)<.3);
  if(touch)await hit('#garageBtn');else await p.keyboard.press('k');await shot('garage');
  assert(await p.locator('[data-paint="3"]').isDisabled());await hit('[data-paint="1"]');await hit('#westDrive');await shot('green');
  await hit('#carBtn');assert(await p.evaluate(()=>!GTS.trip.driving&&GTS.trip.nearCar));
  await hit('#carBtn');assert(await p.evaluate(()=>GTS.trip.driving));
  await hit('#menuBtn');await hit('#homeBtn');await hit('#heistBtn');await p.waitForFunction(()=>GTS.trip.city&&GTS.trip.nearCar);
  await hit('#carBtn');await p.waitForFunction(()=>GTS.trip.driving&&GTS.trip.mode==='roam');await shot('old');
  await hit('#carBtn');await p.waitForFunction(()=>!GTS.trip.driving&&GTS.trip.nearCar);await shot('parked');
  console.log(mode,'home cast, switcher, gas, cockpit, radio, brakes, garage and both car exits OK');await p.close();
 }
 assert.deepEqual(errors,[]);
}finally{if(errors.length)console.error(errors.slice(0,6));await chrome.close()}
