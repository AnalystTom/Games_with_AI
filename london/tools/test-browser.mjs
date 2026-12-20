import {chromium} from 'playwright-core';import fs from 'node:fs';import {createHash} from 'node:crypto';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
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
   await shot('diary');
   if(mode==='desktop'){
    const event=page.waitForEvent('download');await click('#saveFilm');const dl=await event,id=films.at(-1);
    const path=dir+'/'+id+'.mp4';await dl.saveAs(path);
    const digest=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
    assert.equal(digest(path),digest(resolve(`london/checks/${id}/film.mp4`)));console.log('Saved MP4',id,digest(path));
   }
   await click('#compare');
   const inspect=async()=>{
    await f.waitForFunction(()=>document.querySelector('#compareScene')?.dataset.ready==='true');
    const shot=await f.evaluate(()=>Array.from(document.querySelectorAll('#compareScene canvas'),c=>{
     const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let sum=0;
     for(let i=1;i<p.length;i+=292)sum+=p[i];return sum;
    }));assert(shot[0]>20000&&shot[1]>20000&&shot[0]!==shot[1]);return shot;
   };
   const near=await inspect();await shot('compare');
   const bar=f.locator('#wipe');await bar.press('ArrowRight');assert.equal(await bar.inputValue(),'45');
   await click('[data-mark="0"]');const far=await inspect();assert(near.every((v,i)=>v!==far[i]));
   await click('[data-mark="1"]');const mid=await inspect();assert(far.every((v,i)=>v!==mid[i]));
   if(films.length>2){
    await f.locator('#earlier').selectOption('1h');const next=await inspect();assert(next[0]!==mid[0]&&next[1]===mid[1]);
    await f.locator('#earlier').selectOption('10m');await inspect();
    await f.locator('#later').selectOption('1h');assert.equal((await inspect())[1],next[0]);
   }
   await click('#returnFilm');await f.waitForFunction(()=>document.querySelector('#film')?.currentTime>.2);
   console.log(mode,'matched film views passed');await click('[data-tab=prompt]');assert((await f.locator('#director').textContent()).includes('The camera is the test'));
   downloads.push(['#save','prompt.md'],['#still-wide','jubilee-wide.jpg'],['#still-tall','jubilee-tall.jpg']);
   await f.locator('#afterPrints').scrollIntoViewIfNeeded();await shot('prints');
  }
  if(mode==='desktop'){
   for(let [button,suffix] of downloads){
    const down=page.waitForEvent('download');await click(button);const d=await down;await d.saveAs(dir+'/'+suffix);console.log('Saved',suffix,fs.statSync(dir+'/'+suffix).size);
    if(suffix.endsWith('.jpg'))assert(fs.readFileSync(dir+'/'+suffix).equals(fs.readFileSync('london/assets/'+suffix)));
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
  await click('#exitCamera');await click('#mapBtn');
  const pos=await get();assert.equal(pos.mode,'roam');assert.equal(await f.locator('.shopPins:not(.rides) [data-pin]').count(),5);
  assert.equal(await f.locator('.rides [data-pin]').count(),12);
  await click('[data-pin="1"]');assert.equal(await f.evaluate(()=>GTS.trip.city.pin),1);assert(Math.abs((await get()).x-pos.x)<.32);
  await click('#menuBtn');await click('[data-mode="free"]');await click('#mapBtn');assert((await f.locator('#page input').inputValue()).includes('map_action=pano'));await click('[data-jump="2"]');assert((await get()).x<0);
  await click('#interact');await page.waitForTimeout(400);assert.equal((await get()).mode,'bus');await visiblePixels();await shot('bus');await f.evaluate(()=>GTS.trip.switch());await page.waitForTimeout(331);await visiblePixels();await shot('chasebus');await click('#interact');assert.equal((await get()).mode,'free');
  for(let m of ['lost','pier','free']){
   await click('#menuBtn');await click(`button[data-mode="${m}"]`);await page.waitForTimeout(600);assert.equal((await get()).mode,m);await visiblePixels();await shot(m);
   if(m==='lost'){
    await click('#field');await shot('guide');await click('#sourcesBtn');assert((await f.locator('#chronicle').textContent()).includes('Visscher'));
    await click('[data-note="3"]');assert(await f.evaluate(()=>!!GTS.trip.passage));await page.waitForTimeout(340);await visiblePixels();await shot('wherry');await click('#interact');assert(!await f.evaluate(()=>GTS.trip.passage));
   }else if(m==='pier'){
    const result=await f.evaluate(()=>{
     const t=GTS.trip,k=t.keys;
     for(const expected of ['Take the reel','Board the launch']){
      k.add('KeyW');k.add('ShiftLeft');for(let i=0;i<480&&!t.ready();i++)t.tick(.02);t.stop();
      if(t.ready()!==expected)throw Error('Missing prompt '+expected);t.action();
     }
     for(let i=0;i<2400&&t.mode==='run';i++){
      const [a,b]=t.waypoint,l=t.launch,deviation=Math.atan2(a-l.x,l.z-b)-l.yaw;
      const turn=Math.atan2(Math.sin(deviation),Math.cos(deviation));k.clear();
      if(Math.abs(turn)<.61)k.add('KeyW');if(Math.abs(turn)>.035)k.add(turn>0?'KeyD':'KeyA');t.tick(.025);
     }
     t.stop();for(let i=0;i<80;i++)t.tick(1/24);return [t.mode,t.best];
    });
    assert.equal(result[0],'finish');await f.locator('#replay').waitFor({state:'visible'});await shot('delivered');
    if(phone)await f.locator('#replay').tap();else await page.keyboard.press('b');
    await f.waitForFunction(()=>GTS.trip.playback&&GTS.trip.mode==='run'&&document.getElementById('mission').textContent.startsWith('REPLAY'));
    await f.evaluate(()=>{const t=GTS.trip;for(let i=0;i<360&&t.gate<3;i++)t.tick(1/30)});
    await page.waitForTimeout(365);await visiblePixels();await shot('replay');
    await click('#interact');assert.deepEqual(await f.evaluate(()=>[GTS.trip.mode,GTS.trip.best]),result);console.log(mode,'delivery and replay controls passed',result);
   }
  }
  await f.evaluate(()=>GTS.trip.changeWeather(3));await page.waitForTimeout(865);await visiblePixels();await shot('weather');
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);console.log(mode,'passed');
 }catch(e){await shot('issue').catch(()=>{});console.error(mode,e);success=false}finally{await page.close()}
}
await browser.close();if(!success)process.exitCode=1;
