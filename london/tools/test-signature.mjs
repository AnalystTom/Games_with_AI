// Regression for the independent playtest: idle on release at the till,
// never cut through the costume; earn a real reprieve, not immunity.
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const dir='london/work/'+(process.env.SHOOT||'signTest');mkdirSync(dir,{recursive:true});
const file=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href;
const chrome=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
const errors=[];
try{
 for(const mode of process.argv.slice(2)){
  const touch=mode!=='desktop',[width,height]=({desktop:[1366,804],phone:[414,824],small:[320,580],landscape:[740,375]})[mode];
  const page=await chrome.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|CONTEXT_LOST/.test(m.text()))errors.push(m.text().slice(-490))});
  await page.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
  await page.goto(file);await page.waitForFunction(()=>window.ready,null,{timeout:61000});
  const hit=s=>touch?page.locator(s).tap():page.locator(s).click(),shot=n=>page.screenshot({path:`${dir}/${mode}-${n}.jpg`,quality:93});
  await hit('#players [data-hero=queen]');await hit('#heistBtn');await page.waitForFunction(()=>!!GTS.trip.take);
  const probes=await page.evaluate(()=>{
   const {trip:t,world:w}=GTS,c=w.camera,stats=[];
   for(const id of ['local','queen','amy','freddie','will','charlie']){
    t.who.hero=id;t.retryTake();const p=t.who;t.keys.add('KeyE');t.action();
    for(let i=0;i<300&&t.take.phase==='lift';i++){t.tick(1/60);t.camera(c,innerWidth/innerHeight)}
    t.stop();let frames=0,distance=Infinity;
    for(let i=0;i<860&&t.take.phase!=='busted';i++){
     t.tick(1/80);t.camera(c,innerWidth/innerHeight);
     const d=Math.hypot(c.position.x-p.x,c.position.z-p.z);distance=Math.min(d,distance);frames++;
     if(!p.visible||d<.91)throw Error('Camera cut through '+id+' at '+[d,i,p.x,p.z,p.visible]);
    }
    if(t.take.phase!=='busted'||t.take.value!==0||t.take.cash!==3600)throw Error('Idle runner not arrested');
    stats.push([id,frames,+distance.toFixed(2)]);
   }
   t.who.hero='queen';t.retryTake();t.keys.add('KeyE');t.action();for(let i=0;i<235;i++)t.tick(1/60);t.stop();return stats;
  });
  await page.waitForFunction(()=>GTS.trip.take?.phase==='run');await shot('till');
  await page.waitForFunction(()=>GTS.trip.take?.nearest<3.4);await shot('danger');
  if(touch)await hit('#encore');else await page.keyboard.press('h');
  await page.waitForFunction(()=>GTS.trip.take?.heroBeat>.65);await shot('salute');
  const pause=await page.evaluate(()=>{
   const {trip:t}=GTS,r=t.take,a=r.officers[0],t0=r.encore,start=[a.x,a.z],dt=1/60;
   GTS.ui.tick(0);for(let i=0;i<8;i++)t.tick(dt);
   return [!!r.closeUp,Math.hypot(a.x-start[0],a.z-start[1]),r.encore===t0,r.caught,document.getElementById('encore').hidden];
  });assert.deepEqual(pause,[true,0,true,0,true]);
  await page.waitForFunction(()=>GTS.trip.take?.phase==='busted'&&GTS.trip.take.after>1.23);await shot('arrest');
  await hit('#swapBusted');await hit('#headshots [data-hero=amy]');await hit('#interact');await page.waitForFunction(()=>GTS.trip.take?.phase==='find'&&GTS.trip.who.hero==='amy');
  assert(await page.evaluate(()=>GTS.trip.take.encore==null&&!GTS.trip.who.carry));
  console.log(mode,'idle clearance',JSON.stringify(probes),'one-shot reaction, loss, cast change, retry OK');await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{if(errors.length)console.error(errors.slice(0,4));await chrome.close()}
