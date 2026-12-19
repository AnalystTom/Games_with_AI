import {chromium} from 'playwright-core';import fs from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const exe=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', browser=await chromium.launch({headless:true,executablePath:exe,args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist','--disable-gpu-vsync','--disable-frame-rate-limit']});
const list=process.argv.slice(2),out=resolve('london/work/'+(process.env.SHOOT||'shots')),w=Number(process.env.W||1280),h=Number(process.env.H||Math.round(w*9/16));
const file=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href;
fs.mkdirSync(out,{recursive:true});let printed=0,error=false;
const start=Date.now();
try{
 const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:!!process.env.MOBILE,hasTouch:!!process.env.MOBILE});
 page.on('pageerror',e=>{console.log('SCRIPT',e.stack?.slice(0,1200));error=true});page.on('console',e=>{if(['warning','error'].includes(e.type())&&printed++<10)console.log(e.type(),e.text().slice(0,1800));if(e.type()==='error')error=true});
 const run=async(c)=>{await page.goto(file+c);await page.waitForFunction(()=>window.ready||document.getElementById('progress').textContent.startsWith('Could not'),null,{timeout:60000}).catch(()=>{});if(!await page.evaluate(()=>window.ready))throw Error(await page.locator('#progress').textContent());console.log('Loaded in',Date.now()-start,await page.evaluate(()=>GTS.stats))};
 if(process.env.UI){await run('');await page.waitForTimeout(530);await page.screenshot({path:out+'/title.jpg',quality:94});await page.locator('#enter').click();await page.waitForTimeout(573);await page.screenshot({path:out+'/play.jpg',quality:94});console.log(await page.evaluate(()=>({info:GTS.world.lastInfo,t:GTS.trip.time})));await page.keyboard.press('KeyM');await page.screenshot({path:out+'/menu.jpg',quality:91})}
 else{
 await run('#lab');let i=0;
 const poses={
   opening:{view:0,first:false,time:0},bridge:{view:0,first:true},morning:{view:0,first:false,weather:1},square:{view:1,first:false},station:{view:2},clock:{view:3},shore:{view:4},eye:{view:5,first:false},county:{view:6},abbey:{view:7},walk:{x:90,z:10.63,yaw:-1.58,pitch:.094,first:false,player:{speed:2.4,yaw:-1.57}},
   reverse:{x:176,z:-10.92,yaw:1.313,pitch:.091,first:false,player:{}},aerial:{diary:0},cut:{diary:.423},end:{diary:1},night:{view:0,weather:2},storm:{view:0,weather:3},lost:{view:0,lost:true},nonsuch:{view:1,lost:true},chapel:{view:2,lost:true},thames:{view:3,lost:true},launch:{x:174,z:77,y:-4,at:[174,6,0],time:3},quay:{x:307,z:10.96,y:1.57,at:[0,31,145]},high:{x:196,z:-118,y:101,at:[10,19,38]},village:{x:133,z:148,y:18,at:[0,11,8],lost:true},iron:{x:160,z:11,y:1.68,at:[225,4,65]},blues:{x:329,z:-105,y:1.64,at:[132,19,102],weather:2},skyline:{x:178,z:-10.9,y:2.5,at:[284,43,-251]},port:{x:8,z:10.59,y:1.61,at:[-26,6,-15]},perch:{x:119,z:-10.8,y:1.57,at:[0,24,18]},yard:{x:-47,z:11.42,y:1.69,at:[29,6,9]},lostnight:{view:0,lost:true,weather:2}
 };
 for(let name of (list.length?list:['opening','aerial','eye','walk','quay','station','night','lost'])){
  if(!poses[name]&&!name.startsWith('{'))throw Error(name);
  const desc=poses[name]||JSON.parse(name);
  const result=await page.evaluate(p=>{
   const {world,trip,views}=GTS,begin=performance.now();let info;
   if(p.diary!==undefined)info=window.draw(p.diary);
   else if(p.view!==undefined){if(!!p.lost!==trip.lost)trip.chapter(p.lost?'lost':'free');const loc=trip.views[p.view];info=GTS.pose({...loc,player:{},...p});}
   else info=GTS.pose(p);
   const b=document.querySelector('canvas').toDataURL('image/jpeg',.953).split(',')[1];return {b,info,ms:Math.round(performance.now()-begin)};
  },desc);if(name.startsWith('{'))name='extra'+i;let img=Buffer.from(result.b,'base64');fs.writeFileSync(`${out}/${name}.jpg`,img);console.log(name,result.ms+'ms',result.info.calls+'calls',Math.round(result.info.triangles/1e3)+'k',img.length);i++;
 }
 }
 console.log('Done in',(Date.now()-start)/1000,'seconds');
 if(error)process.exitCode=1;
}finally{await browser.close()}
