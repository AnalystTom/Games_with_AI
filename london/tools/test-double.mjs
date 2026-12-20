// Follow the live car chase, including the physical patrol poses. No wallet,
// score, mission or player coordinates are seeded by the test.
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const file=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href;
const dir='london/work/'+(process.env.SHOOT||'doubleTest');mkdirSync(dir,{recursive:true});
const chrome=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
const errors=[];
async function open(width,height,touch,lab=false){
 const p=await chrome.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
 p.on('pageerror',e=>{errors.push(e.stack?.slice(-850));console.error(e.message)});
 p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Shader Error|CONTEXT_LOST/.test(m.text()))errors.push(m.text().slice(-570))});
 await p.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
 await p.goto(file+(lab?'#lab':''));await p.waitForFunction(()=>window.ready,null,{timeout:65000});return p;
}
try{
 const lab=await open(1280,800,false,true);
 const result=await lab.evaluate(()=>{
  const {world:w,trip:t}=GTS,results=[],views={},events=[];
  const snap=id=>{w.render(.034,true);views[id]=document.getElementById('screen').toDataURL('image/jpeg',.928).split(',')[1]};
  let amount=0,near=Infinity,step=0;
  for(const [hz,stall,live] of [[60,0,true],[60,5.11,false],[60,9.28,false],[60,10.6,false],[60,12.3,false],[24,0,false],[15,0,false],[30,0,false],[100,0,false],[120,0,false]]){
   t.chapter('double');t.onAction=cue=>events.push(cue);events.length=0;
   const h=t.hot,a=h.units[0],b=h.units[1],dt=1/hz,m=t.motor;
   if(live)snap('ready');
   for(let n=0;n<54;n++)t.tick(.08);
   if(h.phase!=='ready'||h.elapsed||h.pressure)throw Error('No chance to get ready');
   t.keys.add('KeyW');let last=m.x;
   for(let i=0;i<3000&&h.phase!=='busted'&&h.phase!=='won';i++){
    if(stall&&h.elapsed>stall){t.keys.delete('KeyW');t.keys.add('Space')}
    t.tick(dt);step=Math.max(step,Math.abs(last-m.x));last=m.x;
    near=Math.min(near,a.x-m.x,b.x-a.x);
    if(!(a.x>m.x+5&&b.x>a.x+5&&Math.abs(a.z)<6.3&&Math.abs(b.z)<6.3))throw Error('Bad vehicle separation '+[h.elapsed,a.x,m.x,b.x]);
    if(live&&i%12===0){
     w.render(dt,true);const renders=[];
     w.here.traverse(o=>{if(o.name==='Westminster • police pursuit'&&o.visible)renders.push(o.position.x)});
     if(renders.length!==2||renders[0]!==a.x||renders[1]!==b.x)throw Error('Patrol draw or position');
     if(i===96)snap('dash');
     if(i===240){t.keys.add('KeyQ');snap('rear');t.keys.delete('KeyQ')}
     if(i===348)snap('gold');
     if(i===480){t.keys.add('KeyQ');snap('behind');t.keys.delete('KeyQ')}
     if(i===540){t.switch();snap('wheel');t.switch()}
     if(i===744)snap('check');
    }
   }
   // Braking in the last 36 m still carries the car over the line.
   const won=h.phase==='won';if(won!==(!stall||stall===12.3)||h.hits>3)throw Error('Wrong result '+[hz,stall,h.phase,h.hits,m.x,h.lead,h.elapsed]);
   if(won){amount+=700+h.hits*150;if(!events.includes('finish')||h.passed!==3)throw Error('Score or finish')}
   else if(h.phase!=='busted'||!events.includes('arrest')||m.speed!==0||h.earned!==0)throw Error('Arrest missing');
   for(let i=0;i<30;i++)t.tick(.055);
   if(t.wallet!==amount)throw Error('Wallet '+[t.wallet,amount]);if(live)snap('escape');
   if(stall>9){snap('stopped');t.resetCar();if(t.hot.phase!=='ready'||t.hot.stake)throw Error('Bad restart')}
   results.push([hz,stall,h.phase,h.hits,+h.elapsed.toFixed(2),h.earned]);
  }
  t.chapter('drive');w.render(0,true);if(t.hot||w.here.getObjectByName('Double Down • Westminster').visible)throw Error('Escaped patrol leaked');
  return {views,results,amount,near,step};
 });
 for(const [name,data] of Object.entries(result.views))writeFileSync(`${dir}/${name}.jpg`,Buffer.from(data,'base64'));
 delete result.views;console.log('Drive results',result);await lab.close();
 for(const mode of process.argv.slice(2)){
  const touch=mode!=='desktop',size=({desktop:[1280,800],phone:[414,824],small:[320,580],landscape:[740,375]})[mode];
  const page=await open(...size,touch),hit=id=>touch?page.locator(id).tap():page.locator(id).click(),snap=id=>page.screenshot({path:`${dir}/${mode}-${id}.jpg`,quality:92});
  const cdp=await page.context().newCDPSession(page);
  const touchAt=async(id,down)=>{const b=down?await page.locator(id).boundingBox():null;await cdp.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:b?[{x:b.x+.5*b.width,y:b.y+.5*b.height,id:2}]:[]})};
  // Double Down is now an optional arcade chapter, not a continuation of
  // a shop incident. No cab ride, saved route, cash stake or forced transfer.
  await hit('#players [data-hero=queen]');await hit('#chapters');await hit('[data-mode=double]');
  await page.waitForFunction(()=>GTS.trip.hot?.phase==='ready');
  assert(await page.evaluate(()=>GTS.trip.who.hero==='queen'&&!GTS.trip.take&&!GTS.trip.city&&!GTS.trip.hot.stake&&!GTS.trip.wallet));
  await snap('ready');
  if(touch)await touchAt('#gas',true);else await page.keyboard.down('w');
  await page.waitForFunction(()=>GTS.trip.motor.speed>2.2);
  if(touch)await touchAt('#gas',false);else await page.keyboard.up('w');
  await page.evaluate(()=>{const t=GTS.trip;t.keys.add('KeyW');for(let i=0;i<270&&t.hot.elapsed<4.13;i++)t.tick(.02)});
  if(touch)await touchAt('#rear',true);else await page.keyboard.down('q');await page.waitForFunction(()=>GTS.trip.keys.has('KeyQ'));await snap('blue');
  if(touch)await touchAt('#rear',false);else await page.keyboard.up('q');
  await page.evaluate(()=>{const t=GTS.trip;t.stop();t.keys.add('Space');for(let i=0;i<280&&t.hot.after<.93;i++)t.tick(.025)});
  await page.locator('#cashRetry').waitFor({state:'visible'});await snap('arrest');
  assert(await page.evaluate(()=>GTS.trip.hot.phase==='busted'&&GTS.trip.hot.loss===0&&!GTS.trip.wallet));
  await hit('#cashRetry');await page.waitForFunction(()=>GTS.trip.hot?.phase==='ready'&&!GTS.trip.hot.stake);
  const total=await page.evaluate(()=>{const t=GTS.trip,h=t.hot;t.keys.add('KeyW');for(let j=0;j<1400&&h.after<.74;j++)t.tick(.02);return [t.wallet,h.earned,h.phase,h.hits]});
  assert(total[0]===700+150*total[3]&&total[1]===total[0]&&total[2]==='won');
  await page.locator('#verdict').waitFor({state:'visible'});await snap('won');
  await page.evaluate(()=>{const t=GTS.trip;for(let i=0;i<120;i++)t.tick(.05);t.stop()});
  assert(await page.evaluate(()=>!GTS.trip.hot&&GTS.trip.driving));await hit('#pursueBtn');await page.waitForFunction(()=>GTS.trip.hot?.phase==='ready');
  console.log(mode,'standalone race, loss, free retry, complete payout, free drive and new chase',total);await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{if(errors.length)console.error(errors.slice(0,5));await chrome.close()}
