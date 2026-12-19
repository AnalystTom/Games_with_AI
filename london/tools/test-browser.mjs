import {chromium} from 'playwright-core';import fs from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const dir=resolve('london/work/'+(process.env.SHOOT||'browser'));fs.mkdirSync(dir,{recursive:true});const exe=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser=await chromium.launch({headless:true,executablePath:exe,args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const file=resolve(process.env.FILE||'london/build/GTS7.html'),link=pathToFileURL(file).href;
const requested=process.argv.slice(2);let success=true;
for(let mode of (requested.length?requested:['desktop','sandbox','phone'])){
 const embedded=mode==='sandbox',phone=mode==='phone';let errors=[],network=[];
 const page=await browser.newPage({viewport:phone?{width:414,height:824}:embedded?{width:512,height:320}:{width:1280,height:800},deviceScaleFactor:1,hasTouch:phone,isMobile:phone,acceptDownloads:true});
 const shot=name=>page.screenshot({path:dir+'/'+mode+'-'+name+'.jpg',quality:92});
 page.setDefaultTimeout(15000);page.on('pageerror',e=>{errors.push(e.message);console.log('SCRIPT',e.message.slice(0,360))});page.on('console',e=>{if(e.type()==='error'||e.text().includes('GL_INVALID')){errors.push(e.text().slice(0,360));console.log(e.text().slice(0,360))}});page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url().slice(0,80))});
 try{
  if(embedded){const host=dir+'/frame.html';fs.writeFileSync(host,`<!doctype html><meta charset="utf-8"><body style="margin:0"><iframe width="512" height="320" frameborder="0" sandbox="allow-scripts" src="${link}"></iframe>`);await page.goto(pathToFileURL(host).href)}else await page.goto(link);
  const f=embedded?page.frames()[1]:page.mainFrame();await f.waitForFunction(()=>window.ready,null,{timeout:68000});
  const get=()=>f.evaluate(()=>{const {trip:t,world:w,ui}=window.GTS;return {x:t.who.x,z:t.who.z,y:t.who.y,yaw:t.yaw,visible:t.who.visible,first:t.first,time:t.time,weather:t.weather,mode:t.mode,ui:ui.getMode(),fps:w.lastInfo.frame}});
  const click=s=>f.locator(s).click({timeout:10000});
  const visiblePixels=async()=>{
   const [mean,v]=await f.evaluate(()=>{const c=document.createElement('canvas');c.width=48;c.height=30;const b=c.getContext('2d');b.drawImage(document.getElementById('screen'),0,0,48,30);const p=b.getImageData(0,0,48,30).data;
    let sum=0,ss=0;for(let i=1;i<p.length;i+=4){sum+=p[i];ss+=p[i]*p[i]}const n=p.length/4;return [sum/n,ss/n-(sum/n)**2]});
   assert(mean>9&&v>45,`Blank canvas or lost context: ${mean} ± ${v}`);
  };
  await shot('title');
  const gameOnly=await f.evaluate(()=>PACK.gameOnly);
  const downloads=[['#project','source.zip']];
  if(gameOnly){
   assert(!await f.locator('#filmsBtn').isVisible());
   assert(await f.evaluate(()=>!PACK.prompt&&!PACK.review&&!Object.keys(PACK.clips).length));
   await click('#promptBtn');assert(await f.locator('#project').isVisible());
  }else{
   await click('#filmsBtn');let films=await f.evaluate(()=>Object.keys(PACK.clips));assert(films.length>=2);
   for(let n of films){await click(`[data-clip="${n}"]`);await f.waitForFunction(()=>{const v=document.getElementById('film');return v&&v.videoWidth===1280&&v.currentTime>.25},null,{timeout:16000});let video=await f.evaluate(()=>{let el=document.getElementById('film');return [el.videoWidth,el.videoHeight,el.duration,el.currentTime,el.paused]});assert(video[2]>=9.9&&!video[4]);console.log('video',mode,n,video)}
   await shot('diary');await click('[data-tab=prompt]');assert((await f.locator('#director').textContent()).includes('The camera is the test'));
   downloads.push(['#save','prompt.md']);
  }
  if(mode==='desktop'){
   for(let [button,suffix] of downloads){
    const down=page.waitForEvent('download');await click(button);const d=await down;await d.saveAs(dir+'/'+suffix);console.log('Saved',suffix,fs.statSync(dir+'/'+suffix).size);
   }
  }
  await click('#close');await click('#enter');await page.waitForTimeout(254);let a=await get();assert.equal(a.ui,'play');await shot('play');
  if(phone){
   const b=await f.locator('#thumb').boundingBox();const client=await page.context().newCDPSession(page);const move=(type,offset)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:b.x+b.width*.5,y:b.y+b.height*offset,id:4}]});
   await move('touchStart',.47);await move('touchMove',.058);await page.waitForTimeout(878);await move('touchEnd',0);await f.locator('#camPad').tap();
  }else{await page.keyboard.down('KeyW');await page.waitForTimeout(748);await page.keyboard.up('KeyW');await page.keyboard.press('KeyV')}
  let b=await get();assert(b.x<a.x-.15);assert(b.first);console.log('walk',mode,+a.x.toFixed(1),+b.x.toFixed(1),+b.time.toFixed(1));
  await click('#light');assert.equal((await get()).weather,1);await click('#snap');assert.equal((await get()).ui,'photo');await click('#zoom');assert.equal(await f.evaluate(()=>GTS.trip.zoom),1.6);await shot('camera');
  if(mode==='desktop'){let d=page.waitForEvent('download');await click('#capture');await (await d).saveAs(dir+'/camera.jpg')}
  await click('#flip');await page.waitForTimeout(310);assert(await f.evaluate(()=>GTS.trip.selfie&&GTS.trip.who.visible));await visiblePixels();await shot('selfie');
  await click('#exitCamera');await click('#mapBtn');assert((await f.locator('#page input').inputValue()).includes('map_action=pano'));await click('[data-jump="2"]');assert((await get()).x<0);
  await click('#interact');await page.waitForTimeout(400);assert.equal((await get()).mode,'bus');await visiblePixels();await shot('bus');await f.evaluate(()=>GTS.trip.switch());await page.waitForTimeout(331);await visiblePixels();await shot('chasebus');await click('#interact');assert.equal((await get()).mode,'free');
  for(let m of ['lost','pier','free']){
   await click('#menuBtn');await click(`button[data-mode="${m}"]`);await page.waitForTimeout(600);assert.equal((await get()).mode,m);await visiblePixels();await shot(m);
   if(m==='lost'){
    await click('#field');await shot('guide');await click('#sourcesBtn');assert((await f.locator('#chronicle').textContent()).includes('Visscher'));
    await click('[data-note="3"]');assert(await f.evaluate(()=>!!GTS.trip.passage));await page.waitForTimeout(340);await visiblePixels();await shot('wherry');await click('#interact');assert(!await f.evaluate(()=>GTS.trip.passage));
   }
  }
  await f.evaluate(()=>GTS.trip.changeWeather(3));await page.waitForTimeout(865);await visiblePixels();await shot('weather');
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);console.log(mode,'passed');
 }catch(e){await shot('issue').catch(()=>{});console.error(mode,e);success=false}finally{await page.close()}
}
await browser.close();if(!success)process.exitCode=1;
