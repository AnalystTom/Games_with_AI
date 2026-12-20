// Regression for the staged black cab. Compare oriented footprints, not
// centre distances. Use the real fleet and the same arc as its passenger.
import {pictureCar} from '../src/cabRide.mjs';
import {chromium} from 'playwright-core';
import fs from 'node:fs';import assert from 'node:assert/strict';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const file=pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href;
const chrome=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
try{
 const p=await chrome.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(file+'#lab');await p.waitForFunction(()=>window.ready,null,{timeout:60000});
 const path=[];for(let i=0;i<200;i++){const after=i*.05,car=pictureCar({phase:'won',after});if(!car)break;path.push({...car,after,length:4.61,width:1.87})}
 assert(path.length>140&&path.filter(v=>v.door>.55).length>12);
 const res=await p.evaluate(path=>{
   const {world:w,trip:t}=GTS;t.chapter('night');
   const axes=o=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw);return [[s,-c],[c,s]]};
   const rad=(A,u,v,a,b)=>(Math.abs(u[0]*a+u[1]*b)*(A.length||4.5)+Math.abs(v[0]*a+v[1]*b)*(A.width||1.8))*.5;
   const separation=(A,B)=>{const [u,v]=axes(A),[m,n]=axes(B);let gap=-Infinity;
    for(const [a,b] of [u,v,m,n])gap=Math.max(gap,Math.abs((A.x-B.x)*a+(A.z-B.z)*b)-rad(A,u,v,a,b)-rad(B,m,n,a,b));return gap};
   let overlap=0,trials=0,tests=0,min=Infinity,closest=null;const fleet=w.traffic.vehicles;
   for(let s=0;s<600;s+=.5){trials++;
    for(const car of path){w.traffic.update({time:s+car.after});
     for(const v of fleet){if(v.id==='picture-cab')continue;tests++;
      if(Math.abs(v.x-car.x)>10||Math.abs(v.z-car.z)>10)continue;
      const d=separation(v,car);if(d<min){min=d;closest=[s,car.after,car.x,car.z,v.x,v.z,v.type]}
      if(d<0)overlap++;
     }
    }
   }
   return {trials,vehicles:fleet.length,tests,overlap,min,closest};
 },path);
 console.log('Picture cab vs Old Street traffic',res);assert.equal(res.overlap,0);assert(res.min>.19&&res.tests>8000000);assert.deepEqual(errors,[]);
}finally{await chrome.close()}
