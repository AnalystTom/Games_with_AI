// Private, in-memory test of the court module in the existing lab; no change to the parent build.
import {chromium} from 'playwright-core';
import * as fs from 'node:fs';
import {build} from 'esbuild';
import {resolve} from 'node:path';
const root=resolve('london'), out=root+'/work/court/', read=p=>fs.readFileSync(root+'/'+p,'utf8');
fs.mkdirSync(out,{recursive:true});
const artists=['court','trees','horizon','palace','square','southbank','bridge','boats','traffic','furniture','people'];
const draw=artists.map((s,i)=>`import * as a${i} from './${s}.mjs'`).join(';')+`;import {start} from './main.mjs';const artists=Object.assign({},${artists.map((s,i)=>`a${i}`)});start(artists).catch(e=>window.fail(e));`;
const result=await build({stdin:{resolveDir:root+'/src',contents:draw},bundle:true,write:false,format:'iife',target:'es2022'});
const resources={};for(const f of fs.readdirSync(root+'/assets')){if(!f.match(/\.(jpg|png|webp|glb|bin)$/))continue;const [name,ext]=f.split('.');resources[name]=[ext,fs.readFileSync(root+'/assets/'+f).toString('base64')]}
const css=read('src/style.css').replace(/__FONT_(\w+)__/g,(_,key)=>fs.readFileSync(root+'/assets/'+key+'.woff2').toString('base64'));
const str=read('src/index.html').replace('/*CSS*/',()=>css).replace('/*DATA*/',()=>`window.PACK=${JSON.stringify({resources})};`).replace('/*APP*/',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
try{
 const width=+(process.env.W||1440);const page=await browser.newPage({viewport:{width,height:Math.round(width*9/16)}});
 let errors=0;
 page.on('pageerror',e=>console.error(e));page.on('console',e=>{if(['warning','error'].includes(e.type())&&errors++<7)console.log(e.text().slice(0,1750))});
 await page.route('**/*',route=>route.request().resourceType()==='document'?route.fulfill({contentType:'text/html',body:str}):route.abort());
 await page.goto('http://court.test/#lab');await page.waitForFunction(()=>window.ready||document.getElementById('progress').textContent.startsWith('Could not'),null,{timeout:35000});
 console.log(await page.evaluate(()=>{if(!window.GTS)return document.getElementById('progress').textContent;let a={};GTS.world.here.traverse(o=>{if(o.name.startsWith('Crown'))a[o.name]=o.geometry.index.count/3});return a}));
 const shots={
  matched:[318,11,-461,19,26,-523,20,0], blue:[227,8,-405,7,25,-509,26,2],
  flag:[117,42,-231,-15,26,-349,39,1], fifty:[208,9,-330,23,20,-487,28,0],
  roofline:[160,14,-396,15,26,-510,28,0], street:[44,8,-400,-5,16,-461,52,1],
  facade:[271,11,-476,21,27,-524,25,1], lanterns:[136,36,-461,13,35,-509,30,1],
  gable:[82,5,-416,5,25,-464,53,1],boat:[201,-4,-333,6,20,-494,39,0],
  garden:[68,2,-485,14,23,-508,69,1],club:[114,12,-649,15,23,-564,48,1],
  west:[340,106,-420,-10,15,-363,47,1],lateral:[220,34,-492,7,24,-526,30,1],
  fromEye:[310,77,-248,-14,18,-401,44,0], entrance:[-26,3,-227,-42,17,-266,54,1],
  end:[34,7,-421,-7,23,-458,54,1],sign:[49,3.8,-200,19,7,-200,42,1],
  portrait:[129,14,-363,13,27,-483,29,0], mosaic:[145,83,-477,6,20,-520,46,1],
  causeway:[280,113,-317,-26,19,-323,55,0], guard:[-51,14,-410,-68,18,-503,58,1],
  parade:[119,8,-164,7,14,-142,40,0],riverside:[184,8,-350,-6,16,-393,53,1],
  sign2:[43,2,-194,27,6,-200,48,1],room:[95,9,-453,6,26,-497,61,2],
  avenue:[50,4,-403,-69,19,-488,45,1],river:[172,3,-12,7,22,-252,37,0],
  night:[254,11,-436,6,24,-504,34,2], air:[253,140,-311,-16,10,-408,56,1],
  eye:[339,105,-293,-4,10,-326,47,0],bridge:[174,2.1,-10.85,19,15,-233,34,1],
  ministry:[182,6,-286,-32,13,-337,35,1],
  yard:[85,4,-189,6,12,-202,37,1],shaw:[170,7,-102,3,15,-117,28,1],
  shawAir:[132,86,-171,3,13,-119,43,1],yardroad:[44,2,-60,19,13,-132,52,1],
  office:[72,68,-335,-74,17,-497,38,1],hotel:[93,50,-686,-27,16,-599,45,1],
  review:[392,64,-368,-22,14,-366,40,1],north:[136,14,-154,8,21,-461,24,0],
  dusk:[305,15,-218,-4,14,-310,43,2],quito:[232,39,-124,14,19,-395,31,1],
 };
 for(const k of process.argv.slice(2)){
  const [x,y,z,u,v,w,fov,weather]=shots[k]||JSON.parse(k);
  const img=await page.evaluate(p=>{GTS.pose(p);return document.querySelector('canvas').toDataURL('image/jpeg',.96).split(',')[1]}, {x,y,z,at:[u,v,w],fov,weather});
  fs.writeFileSync(out+(k.startsWith('[')?'extra':k)+'.jpg',Buffer.from(img,'base64'));
 }
}finally{await browser.close()}
