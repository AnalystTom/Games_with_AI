// End-to-end travel, location and photography checks via the player controls.
import fs from 'node:fs';
import {resolve, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const dir=resolve('london/work/'+(process.env.SHOOT||'travel'));
fs.mkdirSync(dir,{recursive:true});
const source=process.argv.includes('--release')?'london/build/GTS7.html':'london/work/live.html';
const file=pathToFileURL(resolve(process.env.FILE||source)).href;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const requests=process.argv.slice(2).filter(v=>v!=='--release');
const sizes={desktop:[1280,800],phone:[414,824],sandbox:[512,320],wide:[1024,580],small:[320,570]};
let failed=false;
for(const device of requests.length?requests:['desktop','phone','sandbox']){
 const [width,height]=sizes[device],mobile=['phone','small'].includes(device),embedded=device==='sandbox',errors=[];
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,acceptDownloads:true});
 page.setDefaultTimeout(15000);
 page.on('pageerror',e=>{errors.push(e.message);console.error('Script',e.stack?.slice(0,660))});
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|CONTEXT_LOST/.test(m.text())){errors.push(m.text().slice(0,420));console.log(errors.at(-1))}});
 page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('Unexpected network request')});
 const shot=name=>page.screenshot({path:join(dir,device+'-'+name+'.jpg'),quality:92});
 try{
  if(embedded){const host=join(dir,'preview.html');fs.writeFileSync(host,`<!doctype html><meta charset="utf-8"><body style="margin:0"><iframe width="${width}" height="${height}" frameborder="0" sandbox="allow-scripts" src="${file}"></iframe>`);await page.goto(pathToFileURL(host).href)}else await page.goto(file);
  const f=embedded?page.frames()[1]:page.mainFrame();
  const tap=s=>mobile?f.locator(s).tap():f.locator(s).click();
  const hud=()=>f.waitForFunction(()=>!document.getElementById('hud').hidden);
  await f.waitForFunction(()=>window.ready,null,{timeout:80000});
  await shot('start');await tap('#tripsBtn');
  assert.equal(await f.locator('.destination').count(),4);
  await f.waitForFunction(()=>[...document.querySelectorAll('.destination img')].every(el=>el.complete&&el.naturalWidth));
  await shot('walks');
  const report=[];let n=0;
  for(const area of ['oxford','kings','old','hill']){
   await tap(`[data-travel="${area}"]`);await hud();
   await f.waitForFunction(area=>GTS.trip.area===area&&document.querySelector('#district').textContent===GTS.trip.tag,area);
   await page.waitForTimeout(330);await shot(area);
   if(area==='oxford'){
    assert.equal(await f.locator('#time').textContent(),'17:12');assert(await f.locator('#shopping').isVisible());
    await tap('#shopping');await shot('list');assert.equal(await f.locator('.giftRow').count(),3);
    await tap('[data-jump="0"]');await hud();
   }
   await tap('#snap');await page.waitForTimeout(210);
   const hint=await f.locator('#focusHint').textContent();report.push([area,hint]);
   await shot(area+'-photo');
   if(!hint.startsWith('◇')&&!hint.startsWith('✓'))errors.push('Missed landmark from '+area+': '+hint);
   else if(!embedded){
    const request=page.waitForEvent('download');await tap('#capture');const down=await request;
    if(device==='desktop')await down.saveAs(join(dir,'picture-'+area+'.jpg'));
    assert.equal(await f.evaluate(()=>GTS.trip.stamps.size),++n);
   }
   await tap('#exitCamera');await tap('#mapBtn');await shot(area+'-map');
   const target=new URL(await f.locator('#page input').inputValue());
   const [lat,lon]=target.searchParams.get('viewpoint').split(',').map(Number);
   assert(lat>51.50&&lat<51.55&&lon<-.07&&lon>-.18);
   assert(await f.locator('button[data-jump]').count()>=3);
   if(area==='kings'){
    await tap('[data-jump="1"]');await hud();await page.waitForTimeout(252);await shot('sheds');
    assert(await f.evaluate(()=>GTS.trip.who.z< -17));
    if(device==='desktop')await page.keyboard.press('KeyL');else {await tap('#menuBtn');await tap('#otherWalks')}
   }else await tap('#otherWalks');
  }
  console.log(device,report);await shot('book');
  if(!embedded&&!errors.length){
   assert(await f.locator('#printWalks').isEnabled());
   const wait=page.waitForEvent('download');await tap('#printWalks');const d=await wait;
   const name=join(dir,device+'-album.jpg');await d.saveAs(name);assert(fs.statSync(name).size>100000);
  }
  await tap('[data-travel="free"]');await hud();assert(await f.evaluate(()=>!GTS.trip.area&&GTS.trip.mode==='free'));
  await tap('#menuBtn');await tap('[data-mode="lost"]');await hud();await tap('#mapBtn');await tap('#otherWalks');await tap('[data-travel="oxford"]');await hud();
  assert(await f.evaluate(()=>GTS.trip.area==='oxford'&&!GTS.trip.lost&&GTS.world.away.scene.visible));
  await tap('#menuBtn');await tap('[data-mode="pier"]');await hud();assert(await f.evaluate(()=>GTS.trip.mode==='pier'&&!GTS.trip.area));
  await page.waitForTimeout(344);await shot('return');
  assert.deepEqual(errors,[]);console.log(device,'travel passed');
 }catch(e){await shot('issue').catch(()=>{});console.error(e);failed=true}finally{await page.close()}
}
await browser.close();if(failed)process.exitCode=1;
