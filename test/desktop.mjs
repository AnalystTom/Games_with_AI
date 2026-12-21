import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright-core';
// Only the test page has an observation hook. All input goes through DOM events.
const source=fs.readFileSync('index.html','utf8');
const probe=`start();
window.inspectArt=()=>{
 const project=p=>{const v=vec(p).project(camera);return [(1+v.x)*.5*width,(1-v.y)*.5*height]};
 const model=garden,boat=model.mobiles.find(m=>m.mesh.userData.tag==='barque')?.mesh;
 return {book:PLANS===SHORES?'shores':'classic',hasGL,mode,season,title:model.title,phase:model.trigger,clock,actionAt,openingAt,food:!!food,angle,zoom,pitch,panX,paused,muted,audio:audio?.state,
  pos:project(model.at),boat:boat?project(boat.position.toArray().map((x,i)=>i===1?x+1.25:x)):null,
  moving:model.sailing,progress:model.crossing,visible:solids.children.filter(q=>q.visible).length,jet:model.mobiles[0]?.mesh.scale.y,
  night:U.uNight.value,contexts:renderer.getContext().isContextLost(),graphics:renderer.info.memory};
};
window.pickAt=([x,y])=>{let k=hitAt(x,y);return {point:k.p,mat:Object.keys(K).find(name=>K[name]===k.kind),tag:k.tag}};`;
const html=source.replace('start();\n\n})();',()=>probe+'\n})();');
const chrome=process.env.CHROME?{executablePath:process.env.CHROME}:{channel:'chrome'};
const browser=await chromium.launch({...chrome,headless:true,args:['--enable-webgl','--no-first-run','--disable-background-timer-throttling']});
const page=await browser.newPage({viewport:{width:1366,height:810},deviceScaleFactor:1.5,acceptDownloads:true});
const errors=[],external=[];page.setDefaultTimeout(9500);
page.on('pageerror',e=>{console.error(e.stack);errors.push(e.stack)});
page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,680));errors.push(m.text())}});
await page.route('**/*',r=>{let url=new URL(r.request().url());if(url.hostname!=='shore.test')external.push(url.hostname);return r.fulfill(url.pathname==='/favicon.ico'?{status:204}:{contentType:'text/html; charset=utf-8',body:html})});
const stat=()=>page.evaluate(()=>window.inspectArt());
const wait=n=>page.waitForTimeout(n),snap=n=>page.screenshot({path:`test-results/desktop-${n}.png`,scale:'css'});
const click=s=>page.locator(s).click(),key=k=>page.keyboard.press(k),tap=async(p)=>{let k=await page.evaluate(p=>window.pickAt(p),p);console.log('tap',p.map(Math.round),k.mat,k.tag||'-');await page.mouse.click(...p)};
const ready=async (title)=>{
 await page.waitForFunction(name=>document.body.classList.contains('ready')&&!document.body.classList.contains('changing')&&document.getElementById('english').textContent===name,title);
 await wait(439);const r=await stat();assert.equal(r.title,title);assert(r.hasGL&&!r.contexts);assert.equal(await page.locator('#pages [aria-current=true]').count(),1);
 assert.equal(await page.locator('#books [aria-current=true]').count(),1);console.log(r.book,r.title,'memory',r.graphics);return r;
};
const until=async(fn,ms=7400)=>page.waitForFunction(fn,null,{timeout:ms});
const choice=async(i,name)=>{await page.locator('#pages button').nth(i+1).click();return ready(name)};
const special=async(target)=>{
 const t=(await stat()).actionAt;await tap(target);
 await page.waitForFunction(t=>window.inspectArt().actionAt>t,t,{timeout:2660});await wait(520);
};
try{
 await page.goto('https://shore.test/',{waitUntil:'load'});let s=await ready('Ember Grove');
 assert.equal(s.season,2);assert(s.muted);assert((await page.url()).endsWith('#ember'));
 await wait(1030);await snap('start');await click('#sound');s=await stat();assert(!s.muted&&s.audio==='running');
 await special(s.pos);await until(()=>window.inspectArt().visible>=9);await snap('wreaths');
 await tap([388,161]);await until(()=>window.inspectArt().season===3);await wait(1598);await snap('winter');
 await tap([151,534]);await until(()=>window.inspectArt().food);await wait(521);
 s=await stat();await page.mouse.move(850,338);await page.mouse.down();await page.mouse.move(637,466,{steps:9});await page.mouse.up();await wait(621);
 let q=await stat();assert(q.angle>s.angle+.49&&q.pitch>s.pitch+.11);await page.mouse.wheel(0,-230);await wait(713);assert((await stat()).zoom>1.18);await snap('orbit');
 await key('r');await wait(978);assert(Math.abs((await stat()).zoom-1)<.015);
 await click('#hide');await wait(558);assert(await page.locator('body.clean').count());await key('Escape');await wait(850);assert(!(await page.locator('body.clean').count()));
 await click('#camera');await until(()=>document.getElementById('print').naturalWidth>2000);await wait(440);await snap('capture');
 let [download]=await Promise.all([page.waitForEvent('download'),click('#save')]);assert.equal(await download.failure(),null);assert.equal(download.suggestedFilename(),'ember-winter.png');console.log('saved',download.suggestedFilename(),fs.statSync(await download.path()).size,'bytes');await click('#close-photo');
 s=await choice(1,'Lotus Stepwell');await special(s.pos);await until(()=>window.inspectArt().night>.754);await wait(425);await snap('lamps');
 s=await choice(2,'The Laurel Temple');await special(s.pos);await until(()=>window.inspectArt().visible>=13);await wait(508);await snap('doves');
 s=await choice(3,'Four Rivers');await special(s.pos);await until(()=>window.inspectArt().jet>1);await wait(1697);await snap('jets');
 s=await choice(4,'The Sun Barque');await special(s.boat);assert.equal((await stat()).moving,1);await until(()=>window.inspectArt().progress>.337);await snap('boat');
 s=await stat();await special(s.boat);assert.equal((await stat()).moving,0);await until(()=>window.inspectArt().progress<.026,9600);
 await key('ArrowRight');s=await ready('Ember Grove');assert.equal(s.mode,0);await key('3');s=await ready('The Laurel Temple');
 await click('#guide');await wait(550);assert(await page.locator('#help').isVisible());await click('#pause');assert((await stat()).paused);
 await wait(250);let before=(await stat()).clock;await wait(374);assert.equal((await stat()).clock,before);await click('#guide');await click('#pause');assert(!(await stat()).paused);
 await click('#guide');await click('#all-gardens');assert(await page.locator('#library').isVisible());await click('#entry-jade');s=await ready('Jade Belt Bridge');assert(s.book==='classic');
 await special(s.pos);assert.equal((await stat()).moving,1);await snap('original');
 for(let [id,name] of ['Cloudbell Pagoda','Jade Belt Bridge','The Tea Mill','The Moon Gate','Star Terrace'].entries()){
   await key(String(id+1));s=await ready(name);assert.equal(s.book,'classic');await click('#guide');await click('#perform');await until(()=>window.inspectArt().phase<1.7);
 }
 await key('b');await click('#entry-barque');s=await ready('The Sun Barque');assert.equal(s.book,'shores');
 await click('#sound');assert((await stat()).muted);await page.evaluate(()=>location.hash='#stars');s=await ready('Star Terrace');assert.equal(s.book,'classic');
 await page.evaluate(()=>location.hash='#rivers');s=await ready('Four Rivers');assert.equal(s.book,'shores');
 await page.locator('#art').focus();await key('Enter');await until(()=>window.inspectArt().jet>1.05);await key('s');await until(()=>window.inspectArt().season===1);
 console.log('network',external,'errors',errors.length);assert(!errors.length&&!external.length);
}finally{await browser.close()}
