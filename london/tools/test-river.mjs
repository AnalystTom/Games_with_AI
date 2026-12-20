// Exercise the same input recorder and collision shapes without a GPU. The
// Chrome route test also checks the corresponding geometry and actual images.
import fs from 'node:fs';import zlib from 'node:zlib';import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {Trip} from '../src/sim.mjs';import {District} from '../src/city.mjs';
import {pierSpace,rotation,baseX,baseZ,pontoons} from '../src/waterloo.mjs';
import {boardingPose,stepAboard,unmoor,exchange,received} from '../src/embark.mjs';
const {abs,PI,sin,cos,min,max,atan2}=Math;
const data=JSON.parse(zlib.inflateSync(fs.readFileSync('london/assets/borough.bin')));
const world={camera:new PerspectiveCamera(),setArea(){},lens:{},district:new District(data),reduced:false};
const ratios=[16/9,320/590,740/350];
let minBoom=500,minHull=500,poses=0,hulls=0,approach=0,advances=0;
const point=(u,v)=>[baseX+u*cos(rotation)-v*sin(rotation),baseZ+u*sin(rotation)+v*cos(rotation)];
for(const [u,v,w,h] of pontoons){
 assert(pierSpace(...point(u,v))===0);
 for(const x of [u-w/2,u+w/2])for(const z of [v-h/2,v+h/2])assert(pierSpace(...point(x,z))<1e-5);
 assert(abs(pierSpace(...point(u-w/2-2.5,v))-2.5)<1e-5);
}
// Actual side position of the aft corners as the vessel leaves the mooring.
for(const [x,z] of [[290.24,60],[287.82,60],[286,61.5],[289,58.1]]){
 const b=stepAboard({x,z}),l={};let previous;
 for(let i=0;i<=600;i++){
  const intro=i*b.end/600;unmoor(l,b,intro);
  const p=boardingPose({boardFrom:b,intro,mode:'run'});
  if(p&&previous)assert(Math.hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z)<.066);
  previous=p;
  for(const [dx,dz] of [[1.54,3.27],[1.16,4.32],[.69,4.72]])assert(l.x+dx*cos(l.yaw)-dz*sin(l.yaw)<285,'stern');
  approach++;
 }
}
assert(Math.abs(exchange(received)-.711)<1e-6);
const times=[];
for(const [i,hz] of [10,12,15,18,20,23,24,25,29,30,35,40,48,50,57,60,72,75,90,120,144,240].entries()){
 const dt=min(.095,1/hz),t=new Trip(world),k=t.keys,l=t.launch,ratio=ratios[i%3];world.reduced=i%4===2;
 const events=[];t.onAction=id=>events.push(id);t.chapter('pier');
 for(const text of ['Take the reel','Board the launch']){
  k.add('KeyW');k.add('ShiftLeft');for(let f=0;f<12*hz&&!t.ready();f++)t.tick(dt);t.stop();assert.equal(t.ready(),text);t.action();
 }
 for(let j=0;t.mode==='run'&&j<60*hz;j++){
  const [x,z]=t.waypoint,ang=atan2(x-l.x,l.z-z)-l.yaw,steer=atan2(sin(ang),cos(ang));k.clear();
  if(abs(steer)<.61)k.add('KeyW');if(abs(steer)>.035)k.add(steer>0?'KeyD':'KeyA');t.tick(dt);advances++;
  if(l.z< -142&&l.z> -365){
   for(const a of [-4.36,-2.86,0,2.86,4.36]){
    const d=pierSpace(l.x+a*sin(l.yaw),l.z-a*cos(l.yaw));minHull=min(minHull,d);hulls++;
   }
   const y=t.yaw;
   for(let step=-3;step<=3;step++){
    t.yaw=y+step*.532;t.camera(world.camera,ratio);const eye=world.camera.position;
    minBoom=min(minBoom,pierSpace(eye.x,eye.z));assert(Number.isFinite(eye.y));poses++;
   }
   t.yaw=y;
  }
 }
 assert.equal(t.mode,'finish','controller at '+hz);assert.equal(t.gate,9);assert.equal(t.splits.length,9);assert(!events.includes('miss'),'collision at '+hz);
 t.stop();times.push(t.best);for(let f=0;f<Math.ceil(3.14*hz)+2;f++)t.tick(dt);
 for(const name of ['deck','arc','catch'])assert.equal(events.filter(e=>e===name).length,1);
 assert(t.canReplay);const before=JSON.stringify(t.boatState()),best=t.best,splits=JSON.stringify(t.splits);t.watchRun();let seen=false;
 for(let f=0;f<3200&&t.playback;f++){
  t.tick(1/57);if(t.playback&&t.mode==='finish'){
   assert.equal(t.mission,best);assert.equal(JSON.stringify(t.splits),splits);seen=seen||t.delivered>=4.9;
  }
 }
 assert(seen&&!t.playback);assert.equal(t.best,best);assert.equal(JSON.stringify(t.boatState()),before);
}
console.log('River trials',{inputRates:times.length,fastest:min(...times),slowest:max(...times),approach,advances,hulls,poses,minHull,minBoom});
assert(minHull>1.8&&minBoom>1.04);
// Deliberately drive across the pontoon margin from the free channel. The
// launch must bounce back, not tunnel through, even on a long frame.
for(const hz of [10,30,120]){
 const t=new Trip(world);t.chapter('pier');t.mode='run';t.gate=7;const [x,z]=point(-68,0),l=t.launch;
 Object.assign(l,{x,z,yaw:PI/2+rotation,speed:18});const dt=min(.095,1/hz);
 for(let i=0;!t.hit&&i<hz*3;i++)t.boat(dt,1,0);
 assert(t.hit>0&&l.speed<0&&pierSpace(l.x,l.z)>4,'mandatory pier exclusion');
}
console.log('All boarding, Waterloo Pier and replay checks passed');
