// The two toys throw light, paper stars and soap bubbles. Only the gold
// arcade tokens participate in the minigame, never pedestrians or traffic.
import {Vector3} from 'three';
import {clamp} from './city.mjs';
import {tills} from './metroPlan.mjs';
import {endPose} from './legends.mjs';
const {max,min,sin,cos,hypot,atan2,exp}=Math;
export const toys=['Starburst','Bubble Rush'];
export const tokens=[
 ...tills.map(s=>[s.x,s.z+22*s.dir]),[-18,-352],[-102,-320],[-237,-218],[-192,-440],
 [-287,-369],[-234,-93],[24,-134],[84,10.7],[268,-10.4],[353,-272],[-52.995,-320.97]
];
export function arcade(t){
 const cleared=t.clearedSevens??=new Set();
 return {out:false,kind:0,next:0,raise:0,pop:0,age:0,beat:0,serial:0,cool:0,
  shots:[],cleared,hover:-1,tip:null,focus:0,wait:null};
}
export function canPlay(t){
 return !!t.city&&!t.driving&&!t.photo&&t.city.phase!=='busted'&&t.city.heroBeat==null&&
  t.who.packing<.05&&!t.keys.has('KeyQ')&&t.city.stores[t.city.inside]?.stage!=='bagging';
}
export function showing(t){
 const a=t.city.toy;return a.out&&a.kind===a.next&&a.raise>=.95&&canPlay(t);
}
export function pocket(t,instant=false){
 const a=t.city.toy;a.out=false;a.wait=null;a.hover=-1;
 if(instant){a.raise=a.pop=a.focus=0;a.tip=null;a.shots.length=0}
}
export function drawToy(t,swap=false){
 if(!canPlay(t))return;
 endPose(t);
 const a=t.city.toy;
 if(a.out&&!swap){pocket(t);t.onAction('stow');return}
 if(swap)a.next=1-a.next;
 if(!a.raise)a.kind=a.next;
 a.out=true;a.wait=null;a.age=0;
 t.onAction('unfold');
}
export function coinY(i,time,d){
 const [x,z]=tokens[i];return d.ground(x,z)+(i<4?2.34:1.86)+.104*sin(2.73*time+i);
}
// Find the nearest printed seven under the tap, or under the centre pip on
// a keyboard. Size the touch allowance in screen space, not world metres.
const screenPoint=new Vector3();
export function sevenAt(t,u=0,v=0){
 const p=t.who,c=t.city,a=c.toy,{camera,district:d}=t.world;
 if(!a.out||c.inside>=0||!canPlay(t))return -1;
 let best=-1,miss=Infinity;
 for(const [i,[x,z]] of tokens.entries()){
  const r=hypot(x-p.x,z-p.z);if(r>30||a.cleared.has(i))continue;
  screenPoint.set(x,coinY(i,t.time,d),z).project(camera);
  if(screenPoint.z>=1||screenPoint.z<0||Math.abs(screenPoint.x)>1||Math.abs(screenPoint.y)>1)continue;
  const delta=hypot((screenPoint.x-u)*camera.aspect,screenPoint.y-v);
  if(delta>=miss||delta>(a.kind?.16:.105)+.74/max(2,r))continue;
  let clear=true;
  for(let k=1;k<r;k+=.48)if(!d.valid(p.x+(x-p.x)*k/r,p.z+(z-p.z)*k/r,.04)){clear=false;break}
  if(clear){best=i;miss=delta}
 }
 return best;
}
function burst(t,u,v){
 const a=t.city.toy,p=t.who,{district:d,camera}=t.world;
 const token=sevenAt(t,u,v),from=a.tip?.clone()??new Vector3(p.x,p.y+1.29,p.z);
 const to=new Vector3();
 if(token>=0){
  const [x,z]=tokens[token];to.set(x,coinY(token,t.time,d),z);
 }else{
  // Stop the shower of paper at the front of a display, rather than drawing
  // through a wall. A free burst never changes another actor's state.
  const ray=new Vector3(u,v,.5).unproject(camera).sub(camera.position).normalize();
  const want=new Vector3().subVectors(from,camera.position).length()+(a.kind?6.7:10.4);
  const path=to.copy(camera.position).addScaledVector(ray,want).sub(from);
  const length=path.length();path.normalize();let dist=.19;
  for(;dist<length;dist+=.19){
   const x=from.x+dist*path.x,z=from.z+dist*path.z,y=from.y+dist*path.y;
   if(!d.valid(x,z,.04)||y<d.ground(x,z)+.13||t.city.inside>=0&&y>3.01)break;
  }
  to.multiplyScalar(max(.28,dist-.16)).add(from);
 }
 a.shots.push({from,to,token,kind:a.kind,at:t.time,id:++a.serial,landed:false,
  travel:min(.34,.086+from.distanceTo(to)*(a.kind?.021:.012))});
 a.pop=1;a.beat=0;a.cool=a.kind?.48:.348;a.wait=null;
 t.onAction(a.kind?'bubbles':'comet');
}
export function fireToy(t,u=0,v=0){
 if(!canPlay(t)||!t.city.toy.out||t.who.poseAge!=null)return;
 const a=t.city.toy;
 if(a.cool>.082)return;
 if(showing(t)&&!a.cool)burst(t,u,v);
 else a.wait={u,v,until:t.time+.58};
}
export function stepToy(t,dt,onPop){
 const p=t.who,c=t.city,a=c.toy;
 a.age+=dt;a.beat+=dt;a.cool=max(0,a.cool-dt);a.pop=max(0,a.pop-dt/.32);
 a.busy=c.heroBeat!=null||t.driving||p.poseAge!=null||t.keys.has('KeyQ');
 const up=canPlay(t)&&a.out&&!a.busy;
 if(a.kind!==a.next&&a.raise===0)a.kind=a.next;
 const show=up&&a.kind===a.next;
 a.raise=clamp(a.raise+dt*(show?3.19:-5.43));
 a.focus+=((show?1:0)-a.focus)*(1-exp(-dt*10));
 a.pitch=t.pitch;
 if(show&&p.speed<.45&&!p.jump.air){
  const yaw=t.yaw-p.yaw;
  p.yaw+=atan2(sin(yaw),cos(yaw))*(1-exp(-dt*15));
 }
 a.yaw=atan2(sin(t.yaw-p.yaw),cos(t.yaw-p.yaw));
 if(a.wait){
  if(!up||a.wait.until<t.time)a.wait=null;
  else if(showing(t)&&!a.cool)burst(t,a.wait.u,a.wait.v);
 }
 for(const shot of a.shots){
  const elapsed=t.time-shot.at-shot.travel;
  if(shot.landed||elapsed<0)continue;
  shot.landed=true;
  if(shot.token<0||a.cleared.has(shot.token))continue;
  a.cleared.add(shot.token);a.hover=-1;onPop(t);
 }
 while(a.shots.length&&t.time-a.shots[0].at>1.62)a.shots.shift();
}
