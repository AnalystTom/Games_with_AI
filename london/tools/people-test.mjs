// Run from anywhere: node london/tools/people-test.mjs. No network, DOM or renderer.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {buildPeople} from '../src/people.mjs';
const read=k=>fs.readFileSync(new URL('../assets/'+k,import.meta.url));
const data=read('people-kit.bin');
const size=data.length+read('peopleFolds.webp').length+read('peopleWardrobe.webp').length;
assert(size<6e6);
const ctx={bytes:k=>{assert.equal(k,'people-kit');return data.buffer.slice(data.byteOffset,data.byteOffset+data.length)},tex:()=>new T.Texture()};
const s=new T.Scene(),camera=new T.PerspectiveCamera(65,1.8,.09,200);camera.position.set(0,1.6,7);camera.lookAt(0,1,0);
const update=await buildPeople(s,ctx),player={x:0,y:0,z:0,yaw:0,speed:0,visible:true};
let time=0;
function tick(dt,peds=[]){time+=dt;update({dt,time,camera,player,peds});s.updateMatrixWorld(true)}
tick(0);const mesh=s.getObjectByName('London • Player');assert(mesh.castShadow&&mesh.receiveShadow);
const b=mesh.skeleton.bones;
for(const yaw of [0,Math.PI/2,-.6]){
  player.yaw=yaw;tick(0);const forward=new T.Vector3(0,0,1).applyQuaternion(mesh.quaternion);
  assert(forward.distanceTo(new T.Vector3(Math.sin(yaw),0,-Math.cos(yaw)))<1e-6);
}
player.yaw=0;
for(const speed of [1.1,1.55,2.262,3.5,5.8]){
  time+=1;player.speed=speed;
  const dt=1/180, lock=[null,null], count=[0,0];let worst=0;let air=0;
  for(let i=0;i<360;i++){
    player.z-=speed*dt;tick(dt);let flying=true;
    for(let j=0;j<2;j++){
      const ankle=b[6+6*j],p=ankle.position;
      assert(Number.isFinite(p.length()));
      const pitch=ankle.rotation.x,cs=Math.cos(pitch),sn=Math.sin(pitch);
      const support=.09*cs+Math.max(-.009*sn,-.0335*sn-.0015*cs,-.058*sn-.00645*cs,
        .1573*sn,.175*sn-.00268*cs,.1914*sn-.00616*cs,.204*sn-.01091*cs);
      assert(p.y>=support-.0005);
      if(p.y-support<.0005)flying=false;
      if(Math.abs(ankle.rotation.x)<1e-7 && Math.abs(p.y-.09)<1e-6){
        const world=mesh.localToWorld(p.clone());
        if(!lock[j]){lock[j]=world;count[j]++}
        worst=Math.max(worst,world.distanceTo(lock[j]));
      }else lock[j]=null;
    }
    air+=Number(flying);
  }
  assert(count.every(n=>n>0));assert(worst<.001);
  if(speed>3)assert(air>0);else assert.equal(air,0);
  console.log(speed,'m/s: flat stance drift',Math.round(worst*1e6)/1000,'mm; plants',count,'air samples',air);
}
Object.assign(player,{x:0,z:0,speed:0});
const peds=Array.from({length:80},(_,i)=>({...player,x:(i%10-4.5)*.83,z:-Math.floor(i/10)*1.18,speed:1.42}));
for(const n of [20,80]){
  tick(.016,peds.slice(0,n));let draws=0,tris=0;
  let rigged=0;
  s.traverseVisible(m=>{
    if(!m.isMesh)return;
    const instances=m.isInstancedMesh?m.count:1;
    const vertices=m.geometry.index?.count??m.geometry.attributes.position.count;
    assert(Number.isFinite(vertices)&&vertices>0&&vertices%3===0);
    if(m.isSkinnedMesh)rigged++;
    draws++;tris+=vertices/3*instances;
  });
  // The Westminster cast leases 48 visible slots. Shadows and the phones
  // are extra batches, not actors, and some props have unindexed triangles.
  console.log(n,'pedestrians plus hero:',rigged,'actors',draws,'draws',tris,'triangles');
  assert.equal(rigged,1+Math.min(48,n));assert(draws<=rigged+5);assert(tris<200000);
}
player.visible=false;tick(.016,[{...player,visible:true,z:25},{...player,visible:true,z:-150}]);
s.traverseVisible(m=>assert(!m.isMesh,'hidden player/cull left a visible mesh'));
console.log('Heading, visibility and culling OK;',size,'bytes');
