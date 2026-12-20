// Offscreen photos of the six real player meshes. Capture from the game,
// including cloth, lighting and the sky. No separate painted likenesses.
import {chromium} from 'playwright-core';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const file=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href;
const dir=resolve('london/work/'+(process.env.SHOOT||'portraits'));fs.mkdirSync(dir,{recursive:true});
const chrome=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
try{
 const page=await chrome.newPage({viewport:{width:648,height:744}});const errors=[];
 page.on('pageerror',e=>{console.warn(e.message);errors.push(e.message)});page.on('console',m=>{if(m.type()==='error'){const e=m.text().slice(-470);console.error(e);errors.push(e)}});
 await page.goto(file+'#lab');await page.waitForFunction(()=>window.ready||document.getElementById('progress').textContent.startsWith('Could not'),null,{timeout:50000});
 const results=await page.evaluate(({study})=>{
  const {world:w,trip:t}=window.GTS,c=w.camera,shots={};
  const ids=['local','queen','freddie','amy','will','charlie'];
  function capture(label){w.render(.018,true,true);shots[label]=document.querySelector('#screen').toDataURL('image/jpeg',.968).split(',')[1]}
  function shoot(i,turn,weather,prefix){
   t.weather=weather;t.time=4.428;t.who.visible=true;
   const p=t.who,id=ids[i];p.hero=id;
   const aim=turn+(i%2?.346:-.294);p.yaw=turn;const height=[1.55,1.535,1.522,1.588,1.576,1.518][i];
   const distance=[1.203,1.208,1.295,1.275,1.271,1.255][i];
   c.position.set(p.x+Math.sin(aim)*distance,p.y+height+.058,p.z-Math.cos(aim)*distance);
   c.lookAt(p.x,p.y+height,p.z);c.fov=41.5;c.updateProjectionMatrix();
   for(let k=0;k<2;k++)w.render(.043,true,true);
   capture(prefix+id);
  }
  t.chapter('free');
  for(const i of [0,1,2,3,4,5])shoot(i,1.54,0,'');
  if(study){
   for(const i of [0,1,2,3,4,5])shoot(i,-1.69,0,'river-');
   for(const i of [0,1,2,3,4,5])shoot(i,1.76,2,'blue-');
   t.chapter('night');t.retryTake();
   for(const i of [0,1,2,3,4,5])shoot(i,2.973,2,'shop-');
   for(const id of ids){
    t.retryTake();t.who.hero=id;t.action();t.keys.add('KeyE');
    for(let n=0;n<28;n++)t.tick(.0167);w.render(.016,true);shots['hold-'+id]=document.querySelector('#screen').toDataURL('image/jpeg',.927).split(',')[1];
   }
   t.chapter('drive');t.keys.add('KeyW');for(let n=0;n<145;n++){
    t.tick(.0167);if(n%17===0)w.render(.016,true);
   }
   w.render(.016,true);shots['drive']=document.querySelector('#screen').toDataURL('image/jpeg',.927).split(',')[1];
  }
  return shots;
 },{study:!!process.env.STUDY});
 for(const [name,data] of Object.entries(results))fs.writeFileSync(join(dir,name+'.jpg'),Buffer.from(data,'base64'));
 console.log('Player portraits',Object.keys(results));assert.deepEqual(errors,[]);
}finally{await chrome.close()}
