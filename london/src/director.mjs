// The diary uses the actual game camera, atmosphere, traffic, actors, wake and
// synth. Nothing here is a painted backdrop, source film or independent demo.
import {clamp} from './city.mjs';
import {mixPrint} from './sound.mjs';
const ease=t=>{const p=clamp(t);return p*p*(3-2*p)};
export const seconds=24;

// One continuous take in each new area, looking out of the same lens as a
// player arriving there. Use the builders' arrival marks as the survey moves.
function walks(world,s,dt){
 const t=world.trip;
 const [area,cut,len]=s<16.5?['kings',14,2.5]:s<18.625?['old',16.5,2.125]:s<21?['hill',18.625,2.375]:['oxford',21,3];
 if(t.area!==area)t.chapter(area);
 const p=t.views[0],a=s-cut,u=ease(a/len),time=s+13.35;
 const {x,z,yaw,pitch}=p;
 if(area==='hill'){
  // Rise gently from beside the summit table, revealing the whole skyline.
  t.yaw=yaw-.168+.247*u;
  return world.pose({area,x:x-1.1+a*.86,z:z-2.2+a*.94,y:world.district.ground(x,z)+1.89+1.82*u,
   yaw:t.yaw,pitch:-.052+.018*u,fov:54-3*u,time,weather:0,dt});
 }
 const shopping=area==='oxford',station=area==='kings';
 const dir=shopping?1.563:station?-.063:yaw-.28;
 const speed=shopping?1.86:station?2.37:1.49,dist=(a-.55)*speed;
 t.step=a*speed*5.327;t.moving=.24;
 return world.pose({area,x:x+Math.sin(dir)*dist,z:z-Math.cos(dir)*dist,
  yaw:yaw+(shopping?.064-.165*u:station?-.046+.188*u:-.153+.252*u),pitch:pitch+(shopping?.062:station?.093:.052)*u,
  player:{speed,yaw:dir},first:area==='old',weather:station?0:2,time,dt});
}
export function frame(world,q){
 const {trip:t}=world,s=seconds*q,dt=1/24;
 t.filming=true;
 if(s>=14)return walks(world,s,dt);
 if(s<4.875){
  if(t.mode!=='free')t.chapter('free');
  // The first 117 frames fly the same line as the original greybox.
  const u=s/5.97;
  t.yaw=-1.663;
  return world.pose({x:386-268*u,y:182-177*u,z:146-135*u,at:[70-68*u,20+6*u,5+19*u],time:s+.43,dt});
 }
 if(s<7.292){
  if(t.mode!=='free')t.chapter('free');
  const u=(s-4.875)/2.417;
  t.step=(s-4.875)*2.553*5.327;t.moving=.18;
  return world.pose({x:107.28-u*6.17,z:10.516+.16*Math.sin(3*u),yaw:-1.715-.163*u,pitch:.154+.054*u,player:{speed:2.553,yaw:-Math.PI*.5},first:false,time:s-3.55,dt});
 }
 if(s<9.75){
  // Ride inside a real moving bus, not a camera pasted onto a road image.
  const u=(s-7.292)/2.458;
  if(t.lost||t.area)t.chapter('free');
  t.time=19.393+u*2.458;t.weather=3;t.mode='bus';t.first=true;
  t.bus=world.traffic.vehicles.filter(v=>v.type==='bus'&&v.yaw<0).at(-2);
  const b=t.bus;b.at(t.time);Object.assign(t.who,{x:b.x,z:b.z,y:0,yaw:b.yaw,speed:b.speed});
  t.yaw=b.yaw-.049-.057*ease(u);t.pitch=.044+.032*ease(u);
  return world.render(dt,true);
 }
 // A tracking camera on the mission RIB. A slight turn after the centre span
 // lets the Eye appear underneath the arch. Keep the previous wake samples.
 if(!t.boating){t.chapter('pier');t.mode='run';t.intro=2;t.first=false;t.gate=3;t.mission=12;}
 const u=s-9.75,bend=ease((u-2.18)/2.09),turn=.295*bend;
 t.time=23.1+u;t.weather=2;t.pitch=-.108+.102*bend;t.boatCam=0;
 Object.assign(t.launch,{visible:true,x:177.1+5.889*bend,z:38.21-20.67*u,yaw:turn,speed:21.08,roll:-.062*Math.sin(bend*Math.PI),lift:0});
 t.gate=u<1.91?3:4;t.yaw=t.chaseYaw=turn*.715+.027;t.mission=12+u;
 return world.render(dt,true);
}
// Save just the camera and simulated emitters at the visual sampling times.
// The offline mix is later printed synchronously to those same moments.
function audioFrame(world,cue){
 const {trip:t,selection,camera,traffic}=world,{x,z}=camera.position;
 const vehicles=traffic.vehicles.filter(b=>Math.hypot(x-b.x,z-b.z)<58).map(({x,z,id,type,speed})=>({x,z,id,type,speed}));
 const trip={time:t.time,area:t.area,step:t.step,who:{speed:t.who.visible||t.riding?t.who.speed:0},launch:{...t.launch},passage:t.passage?{...t.passage}:null,riding:t.riding,boating:t.boating,lost:t.lost,gate:t.gate,yaw:t.yaw,busID:t.riding?t.bus?.id:null};
 return {cue,trip,selection:{...selection},camera:{position:{x,z},matrixWorld:{elements:camera.matrixWorld.elements.slice()}},vehicles};
}
export function record(world){
 let moments=[];
 function draw(q){
  if(q===0)moments=[];
  const prev=moments.at(-1)?.trip,result=frame(world,q),t=world.trip;
  const cue=!prev?'start':!prev.riding&&t.riding?'bus':!prev.boating&&t.boating?'board':t.lost!==prev.lost||t.area!==prev.area?'chapter':null;
  moments.push(audioFrame(world,cue));return result;
 }
 return {draw,seconds,sound:fps=>mixPrint(moments,fps)};
}
