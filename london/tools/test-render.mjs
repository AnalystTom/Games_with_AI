// The render pipeline itself: every material compiles, stills converge, the
// jitter never leaks into gameplay, and quick changes leave no stale history.
import {chromium} from 'playwright-core';import assert from 'node:assert/strict';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const file=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
try{
 for(const [name,viewport,mobile,plain] of [['desktop',{width:1280,height:720},false],['phone',{width:390,height:844},true],['no-float',{width:800,height:450},false,true]].filter(v=>!process.argv[2]||process.argv.includes(v[0]))){
  const errors=[],page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Shader Error|feedback/i.test(m.text()))errors.push(m.text().slice(0,400))});
  if(plain)await page.addInitScript(()=>{const get=WebGL2RenderingContext.prototype.getExtension;WebGL2RenderingContext.prototype.getExtension=function(n){return n==='EXT_color_buffer_float'?null:get.call(this,n)}});
  await page.goto(file);await page.waitForFunction(()=>window.ready,null,{timeout:80000});
  const result=await page.evaluate(()=>{
   const {world,trip}=GTS,canvas=document.getElementById('screen'),small=Object.assign(document.createElement('canvas'),{width:96,height:54}),c=small.getContext('2d',{willReadFrequently:true});
   const look=()=>{c.drawImage(canvas,0,0,96,54);return c.getImageData(0,0,96,54).data};
   const diff=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)if(i%4<3)s+=Math.abs(a[i]-b[i]);return s/(a.length*.75)};
   const out={};GTS.ui.paused=true;
   const draw=(n,dt=0,force=false)=>{for(let i=0;i<n;i++)world.render(dt,force)};
   for(const area of ['free','lost','oxford','kings','old','hill','crystal','roam']){
    trip.chapter(area);draw(1,0,true);draw(10);const a=look();draw(5);const b=look();
    let mean=0,white=0;for(let i=0;i<a.length;i+=4){const l=(b[i]+b[i+1]+b[i+2])/3;mean+=l;white+=l>250}
    out[area]={still:diff(a,b),mean:mean/(a.length/4),white:white/(a.length/4)};
   }
   trip.chapter('free');draw(4,0,true);
   const m=world.camera.projectionMatrix.clone();world.camera.updateProjectionMatrix();
   out.jitter=Math.max(...m.elements.map((v,i)=>Math.abs(v-world.camera.projectionMatrix.elements[i])));
   // Night must reach the image-based light, and leave nothing behind.
   trip.changeWeather(1);draw(12,0,true);const day=look(),lit=world.scene.environment;
   trip.changeWeather(2);draw(12,0,true);out.night=diff(day,look());
   trip.changeWeather(1);draw(12,0,true);out.back=diff(day,look());out.shared=lit===world.scene.environment;
   draw(3,1/60);out.shutter=world.lens.u.shutter.value;world.reduced=true;draw(1,1/60);out.reduced=world.lens.u.shutter.value;
   return out;
  });
  for(const [area,r] of Object.entries(result).filter(([,v])=>v?.mean!==undefined)){
   assert.ok(r.mean>8&&r.mean<235,`${name} ${area} exposure ${r.mean}`);assert.ok(r.white<.3,`${name} ${area} blown out ${r.white}`);
   assert.ok(r.still<2.5,`${name} ${area} shimmers by ${r.still}`);
  }
  assert.ok(result.jitter<1e-12,'projection restored');assert.ok(result.night>12,'night changes the light');assert.ok(result.back<3,'old light lingers '+result.back);
  assert.ok(result.shared,'one environment target is reused');assert.equal(result.reduced,0,'reduced motion turns blur off');
  assert.equal(result.shutter>0,!mobile&&!plain,'motion blur is for desktop');assert.deepEqual(errors,[]);
  console.log('Render',name,JSON.stringify(result));await page.close();
 }
}finally{await browser.close()}
