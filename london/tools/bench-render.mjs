// Stills and frame times for the renderer. Run the same poses against two
// builds (FILE=…) to compare them. CHROME and CHROME_ARGS select the browser.
import {chromium} from 'playwright-core';import fs from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const out=resolve('london/work/'+(process.env.SHOOT||'render')),w=Number(process.env.W||1920),h=Number(process.env.H||1080);
const frames=Number(process.env.FRAMES||60),only=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
 args:(process.env.CHROME_ARGS||'--enable-gpu --use-angle=metal --ignore-gpu-blocklist').split(' ')});
const poses={
 bridge:{view:0,first:false},morning:{view:0,first:false,weather:1},storm:{view:0,first:false,weather:3},night:{view:0,first:false,weather:2},
 square:{view:1,first:false},eye:{view:5,first:false},aerial:{x:196,z:-118,y:101,at:[10,19,38]},lost:{view:0,lost:true},
 oxford:{area:'oxford',view:0,weather:2},kings:{area:'kings',view:0},old:{area:'old',view:0,weather:3},hill:{area:'hill',view:0},crystal:{area:'crystal',view:0},
 roam:{area:'roam'},jubilee:{area:'roam',weather:4}
};
let failed=false;const seen=new Set();
try{
 const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
 const bad=text=>{failed=true;const s=text.replace(/\d+:\d+/g,'').slice(0,700);if(seen.size<3&&!seen.has(s)){seen.add(s);console.log('ERROR',s)}};
 page.on('pageerror',e=>bad(e.stack||String(e)));page.on('console',m=>{if(m.type()==='error'||/THREE\.|GL_INVALID|shader/i.test(m.text())&&m.type()==='warning')bad(m.text())});
 await page.goto(pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href+'#lab');
 await page.waitForFunction(()=>window.ready,null,{timeout:90000});
 console.log(await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}));
 for(const [name,p] of Object.entries(poses)){
  if(only.length&&!only.includes(name))continue;
  if(failed)break;
  const r=await page.evaluate(async ([p,N])=>{
   const {world,trip}=GTS,gl=document.querySelector('canvas').getContext('webgl2'),pixel=new Uint8Array(4);
   const area=p.area||(p.lost?'lost':'free');trip.chapter(area);const loc=p.view===undefined?null:trip.views[p.view];
   if(p.weather!==undefined)trip.weather=p.weather;
   if(p.at)GTS.pose({...p,time:13.16});else if(loc)GTS.pose({...loc,player:{},area:area==='free'||area==='lost'?undefined:area,...p,time:13.16});
   const draw=(dt,force)=>{trip.time+=dt;world.render(dt,force,!!p.at);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)};
   for(let i=0;i<24;i++)draw(1/60,i<2);
   // GPU time comes from timer queries, CPU time from submission alone. Lower
   // quartiles are steadier than means when the machine has other work to do.
   const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2'),cpu=[],gpu=[],image=document.querySelector('canvas').toDataURL('image/jpeg',.95).split(',')[1];
   world.lens.full=false;
   for(let i=0;i<N;i++){
    const q=ext&&gl.createQuery();if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
    trip.time+=1/60;const t=performance.now();world.render(1/60,false,!!p.at);cpu.push(performance.now()-t);
    if(q)gl.endQuery(ext.TIME_ELAPSED_EXT);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    if(q){for(let k=0;k<50&&!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE);k++)await new Promise(r=>setTimeout(r,1));
     if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)&&!gl.getParameter(ext.GPU_DISJOINT_EXT))gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q)}
   }
   world.lens.full=true;const low=a=>a.length?a.sort((x,y)=>x-y)[a.length>>2]:NaN;
   return {cpu:low(cpu),gpu:low(gpu),info:world.lastInfo,image};
  },[p,frames]);
  fs.writeFileSync(`${out}/${name}.jpg`,Buffer.from(r.image,'base64'));
  console.log(name.padEnd(9),`cpu ${r.cpu.toFixed(1)}ms  gpu ${r.gpu.toFixed(1)}ms  ${r.info.calls} calls  ${Math.round(r.info.triangles/1e3)}k tris`);
 }
}finally{await browser.close()}
if(failed)process.exitCode=1;
