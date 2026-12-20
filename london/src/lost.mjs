// Lost London · London Bridge before the fire of 1633. See tools/lost-notes.md.
import {bake} from './lostLight.mjs';
import {buildWherry} from './tideRide.mjs';
import {shopkeepers} from './lostResidents.mjs';
import {workshop,dice} from './lostMesh.mjs';
import {makeMaterials} from './lostMaterials.mjs';
import {row,links} from './lostHouses.mjs';
import {chapel,nonsuch,gate} from './lostLandmarks.mjs';
import {riverside} from './lostShore.mjs';
import {bridge,gaps,linksAt} from './lostBridge.mjs';

// The centre band allows for expanded player radius, projecting counters and
// stacks of merchandise. Openings extend right up to the riverside rails.
function walk(x,z) {
  const a=Math.abs(x),Z=Math.abs(z);
  if(!(Z<=166 && a<12))return false;
  if(Z>142)return a<2.026;
  if(Math.abs(z-115)<4.43)return a<1.407;
  if(Math.abs(z-41.5)<4.45)return a<1.606;
  if(a<1.425)return true;
  if(x>0 && Math.abs(z+14)<=3.56)return x<1.76;
  for(const [s,lo,hi,center,half,reach] of gaps) {
    if(s*x<0 || z<lo+.63 || z>hi-.63)continue;
    if(a<3.098)return true;
    if(a>=reach-.376 || Math.abs(z-center)>half-.457)continue;
    const u=center-z,v=(x-s*(3.56+reach)/2),D=(reach-3.56)/2;
    if(u<-half+1.93 && v>D-1.377)return false;
    if(s>0 && Math.abs(u-half+.88)<.675 && Math.abs(v)<.694*D+.27)return false;
    return true;
  }
  return false;
}
export function buildLost(scene,ctx) {
  const M=makeMaterials(),work=workshop(scene,M),f=work.frame(),r=dice(16301209);
  const wheel=bridge(work,r);
  chapel(f);work.flush('Chapel House');
  nonsuch(f,r);work.flush('Nonsuch');
  gate(f,r);work.flush('Stone Gate');
  const tenements=[
    [[-1,-141,-107,6,1],[1,-141,-107,6,8]],
    [[-1,-107,-72,7,4],[1,-107,-72,7,5]],
    [[-1,-57,-22,7,2],[1,-57,-17.24,8,0]],
    [[-1,-6,37.39,8,3],[1,-4,37.39,8,7]],
    [[-1,64,111.12,9,1],[1,64,111.12,9,12]],
    [[-1,118.88,141,4,11],[1,118.88,141,4,6]]
  ];
  for(const pair of tenements) {
    for(const [s,lo,hi,count,i] of pair)row(f,r,s,lo,hi,count,i);
    work.flush(`Bridge Row ${pair[0][1]}`);
  }
  links(f,r,linksAt);work.flush('Cross houses');
  const tide=riverside(work,dice(1616));
  const spawn={x:.432,z:72.41,yaw:-.063,pitch:.135};
  const views=[
    {...spawn,name:'At the sign of the Shippe'},
    {x:.81,z:62.98,yaw:-.045,pitch:.281,name:'Nonsuch House'},
    {x:-8.67,z:-16.517,yaw:1.847,pitch:.427,name:'Chapel House'},
    {x:11.08,z:53.9,yaw:.765,pitch:-.136,name:'The Pool of London'},
    {x:-9.21,z:-14.8,yaw:-.627,pitch:-.11,name:'The City reaches'},
    {x:-.825,z:3.82,yaw:.198,pitch:.149,name:'The Starre and the Blue Glove'},
    {x:.84,z:129.49,yaw:-.081,pitch:.179,name:'Stone Gate'},
    {x:-1.12,z:-93.14,yaw:.124,pitch:.135,name:'The cross houses'},
    {x:1.09,z:-62.727,yaw:-.18,pitch:.079,name:'Fish Street Hill'},
    {x:-4.916,z:54.873,yaw:-.869,pitch:-.249,name:'Waterman’s landing'}
  ];
  const path=Array.from({length:81},(_,i)=>[.24*Math.sin(i*.652),160-i*4]);
  shopkeepers(work);
  const lighting=bake(work,M),wherry=buildWherry(work,ctx);
  const update=({time=0,night=0,wet,passage})=>{
    wherry(passage);
    const n=Math.min(1,Math.max(night,0));
    lighting(n,time,wet);
    M.lit.emissiveIntensity=.172+1.847*n;
    M.glow.opacity=.034+.319*n;
    M.wick.emissiveIntensity=1.02+n*(2.31+.105*Math.sin(time*8.61));
    wheel(time);tide(time);
  };
  update({});return {spawn,path,views,walk,update};
}
