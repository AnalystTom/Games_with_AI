// Current free-roam artwork, not part of the Day One diary. Render the real
// starting angle at both aspect ratios. No repositioning the player, clock,
// camera or props. Only the HUD is off, with the map credit printed on export.
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const url=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href+'#lab';
const dir=resolve('london/work/'+(process.env.SHOOT||'jubilee-stills'));mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
try{
 for(const [name,width,height,cap] of [['wide',1920,1080,287000],['tall',1080,1350,212000]]){
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(url);await p.waitForFunction(()=>window.ready,null,{timeout:75000});
  const shot=await p.evaluate(async cap=>{
   const {trip:t,world:w}=GTS;t.chapter('roamSquare');
   const src=document.getElementById('screen'),frame=document.createElement('canvas');frame.width=src.width;frame.height=src.height;
   const ctx=frame.getContext('2d');await document.fonts.load('600 15px Sans');
   for(let i=0;i<24;i++)t.tick(1/60);
   w.render(.016,true);ctx.drawImage(src,0,0);
   ctx.save();ctx.textAlign='right';ctx.font='600 15px Sans';ctx.fillStyle='#ffffffed';ctx.shadowColor='#120906';ctx.shadowBlur=5;
   ctx.fillText(document.getElementById('attribution').textContent,src.width-21,src.height-17);ctx.restore();
   for(let quality=.93;quality>=.67;quality-=.01){const data=frame.toDataURL('image/jpeg',quality).split(',')[1];if(data.length*.75<=cap)return {data,quality:Math.round(quality*100),tag:t.tag,weather:t.weather,width:frame.width,height:frame.height}}
   throw Error('Still image too large; review the capture before inclusion');
  },cap);
  const {data,...info}=shot;assert.equal(info.tag,'Jubilee Square');assert.equal(info.weather,4);assert.equal(info.width,width);assert.equal(info.height,height);assert.deepEqual(errors,[]);
  const jpg=Buffer.from(data,'base64');writeFileSync(`${dir}/jubilee-${name}.jpg`,jpg);console.log(name,info,jpg.length);await p.close();
 }
}finally{await browser.close()}
