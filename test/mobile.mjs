import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
// Real, uninstrumented bundle inside an opaque-origin iframe, including a
// WebGL-less device and a reduced-motion preference.
const html=fs.readFileSync('index.html','utf8');
const chrome=process.env.CHROME?{executablePath:process.env.CHROME}:{channel:'chrome'};
const browser=await chromium.launch({...chrome,headless:true});
try{
 for(const [fallback,dpr] of [[false,1],[true,1],[false,2]]){
   const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844},deviceScaleFactor:dpr,reducedMotion:'reduce'});
   const p=await context.newPage(),errs=[],reqs=[];p.setDefaultTimeout(8100);
   p.on('pageerror',e=>{console.error(e.stack);errs.push(e)});p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,480));errs.push(m.text())}});
   if(fallback)await p.addInitScript(()=>{const gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:gc.call(this,k,...args)}});
   await p.route('**/*',r=>{reqs.push(r.request().url());r.fulfill({contentType:'text/html; charset=utf-8',body:'<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{display:block;width:100vw;height:100dvh;border:0}</style><iframe sandbox="allow-scripts allow-downloads"></iframe>'})});
   await p.goto('https://garden.test/');await p.locator('iframe').evaluate((frame,src)=>{frame.srcdoc=src},html);
   const f=p.frameLocator('iframe'),tap=s=>f.locator(s).tap(),wait=n=>p.waitForTimeout(n);
   const snap=n=>p.screenshot({path:`test-results/mobile-${fallback?'still':'live'}${dpr}-${n}.png`,scale:'css'});
   const check=async(name)=>{
     await f.locator('body.ready:not(.changing)').waitFor();await f.locator('#english').filter({hasText:name}).waitFor({state:'attached'});await wait(260);
     // When the original volume is narrow, the vertical title is in Chinese only.
     assert(await f.locator(name==='Star Terrace'?'#han':'#english').isVisible());
     assert.equal(await f.locator('#english').textContent(),name);
     let sizes=await f.locator('body').evaluate(el=>{
       let r=id=>el.querySelector('#'+id).getBoundingClientRect(),match=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
       return {vw:innerWidth,vh:innerHeight,overlaps:match(r('signature'),r('tools')),allVisible:[...el.querySelectorAll('#pages button:not(.arrow)')].every(b=>{let r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}),font:getComputedStyle(el.querySelector('#english')).fontSize};
     });console.log(fallback?'static':'webgl',name,JSON.stringify(sizes));assert(!sizes.overlaps&&sizes.allVisible);
     if(fallback){let dim=await f.locator('#still').evaluate(im=>im.naturalWidth);assert.equal(dim,1280)}
   };
   await check('Ember Grove');assert.equal(await f.locator('#noGL').isVisible(),fallback);await snap('first');
   if(!fallback){
     await tap('#season');assert.equal(await f.locator('#season-name').textContent(),'Winter');await wait(271);
     await tap('#guide');assert.equal(await f.locator('#pause').innerText(),'Resume motion');await wait(365);await snap('help');await tap('#perform');await wait(928);
     await tap('#camera');await wait(510);assert(await f.locator('#photo').isVisible());assert(await f.locator('#print').evaluate(im=>im.naturalWidth>=innerWidth*1.5));await tap('#close-photo');
   }
   for(const [i,title] of ['Lotus Stepwell','The Laurel Temple','Four Rivers','The Sun Barque'].entries()){
      await f.locator('#pages button').nth(i+2).tap();await check(title);
   }
   await snap('fifth');await tap('#book');await wait(251);await snap('index');await tap('#entry-stars');await check('Star Terrace');
   await tap('#guide');await tap('#all-gardens');await tap('#entry-helios');await check('The Laurel Temple');
   for(let [width,height] of (dpr===1?[[320,568],[320,548],[298,424],[464,328],[845,390],[414,812]]:[[640,1136],[422,844]])){
     await p.setViewportSize({width,height});await wait(379);await check('The Laurel Temple');if(width<410)await snap(width+'-'+height);
   }
   assert.equal(errs.length,0);assert(reqs.every(u=>u.startsWith('https://garden.test/')));await context.close();
 }
}finally{await browser.close()}
