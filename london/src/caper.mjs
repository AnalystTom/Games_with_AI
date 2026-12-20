// Night Run. The two lines are optional navigation aids, not a sequence of
// triggers. Winning means physically reaching the cab with the takings.
import {clamp} from './city.mjs';
import {dispatch,crane} from './cabRide.mjs';
import {chase,afterChase,reverseLens} from './pursuit.mjs';
export {pictureCar,cabStop} from './cabRide.mjs';
const {sin,cos,hypot,abs,atan2,exp,PI}=Math;
const wrap=t=>atan2(sin(t),cos(t));
export const shopStart={name:'Bossman’s Local',x:-57.5,z:-40.02,yaw:0,pitch:.062};
export const bag=[-57.5,-55.45];
export const reach=1.57;
export const route=[[-57.5,-54.22],[-57.5,-46.16],[-57.31,-43.22],[-56.46,-41.68],[-54.62,-40.59],[-52.12,-40.25],[-43.8,-40.25],[-38.6,-40.25],[-30.22,-40.18],[-25.57,-39.84],[-21.23,-37.97],[-18.79,-35.26],[-17.17,-31.92],[-16.74,-28.62],[-16.74,-24.19],[-16.46,-19.91],[-14.91,-16.76],[-11.38,-14.25],[-6.91,-12.52],[-1.89,-10.86],[4.75,-7.08],[9.37,-4.17],[12.72,-.94],[15.16,2.92],[14.33,7.43],[11.32,13.16],[7.39,18.37],[3.35,21.37],[-.57,22.68],[-5.03,23.79],[-10.21,23.43],[-16.61,19.42],[-22.78,15.32],[-30.32,9.94],[-34.11,7.28],[-37.69,6.22],[-41.7,5.89],[-43.42,5.82]];
const arcade=[...route.slice(0,15),[-16.98,-20.12],[-18.44,-17.48],[-20.42,-15.86],[-24.21,-13.77],[-27.51,-11.32],[-29.07,-8.3],[-29.7,-4.39],[-30.48,-.08],[-31.82,3.59],[-34.47,5.68],[-38.09,5.83],...route.slice(-2)];
function guide(name,points,cuts){
 const dist=[0];
 for(let i=1;i<points.length;i++)dist.push(dist[i-1]+hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
 return {name,points,cuts,dist,length:dist.at(-1)};
}
export const routes=[guide('Station',route,[7,14,22,27,37]),guide('Arcade',arcade,[7,14,19,24,27])];
export const pathLength=routes[0].length;
export const pickup=route.at(-1);
export const doubles=[[-40.1,-40.25,1.61],[-16.74,-26.77,1.38],[11.85,-1.77,1.42]];
export const hurdles=[
 // centre, local X length, depth, height, rotation around Y, type
 [-47.54,-40.25,7.42,2.85,1.018,0,'ramp'],
 [-39.78,-40.25,4.19,2.63,.788,0,'pallets'],
 [-16.74,-26.77,.89,3.24,.607,-PI/2,'works'],
 [11.85,-1.77,.78,3.3,.564,-.82,'works']
].map(([x,z,w,d,h,angle,type])=>({x,z,w,d,h,angle,type,c:cos(angle),s:sin(angle)}));
export function surface(x,z,pad=0){
 for(const p of hurdles){
  const u=(x-p.x)*p.c-(z-p.z)*p.s,v=(x-p.x)*p.s+(z-p.z)*p.c;
  if(abs(u)>p.w*.5+pad||abs(v)>p.d*.5+pad)continue;
  return p.type==='ramp'?p.h*clamp((u+p.w*.5)/5.52):p.h;
 }
 return 0;
}
export function lineAt(d,path=0){
 const {points,dist}=routes[path];
 const j=dist.findIndex(s=>s>=d);if(j<=0)return points[j===0?0:points.length-1];
 const t=(d-dist[j-1])/(dist[j]-dist[j-1]),[x,z]=points[j-1];
 return [x+(points[j][0]-x)*t,z+(points[j][1]-z)*t];
}
function project(r,p){
 const {points,dist,length}=routes[r.path];
 let best=Infinity;
 for(let j=1;j<points.length;j++){
  const [x,z]=points[j-1],dx=points[j][0]-x,dz=points[j][1]-z;
  const k=clamp(((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz));
  const off=(x+k*dx-p.x)**2+(z+k*dz-p.z)**2;
  if(off>=best)continue;best=off;r.index=j;r.along=dist[j-1]+k*(dist[j]-dist[j-1]);
 }
 r.off=Math.sqrt(best);
 r.next=r.off>5.8?pickup:lineAt(Math.min(length,r.along+(r.off>2.9?1.68:4.03)),r.path);
 r.angle=atan2(r.next[0]-p.x,p.z-r.next[1]);
 r.left=r.off>5.8?hypot(p.x-pickup[0],p.z-pickup[1]):length-r.along+r.off;
}
export function canSwitch(r){return !!r&&(r.phase==='find'||r.phase==='lift'||r.phase==='run'&&r.along<61)}
export function changeRoute(t){
 const r=t.take;if(!canSwitch(r))return;
 r.path=1-r.path;t.preferredPath=r.path;
 if(r.phase==='run')project(r,t.who);
 t.onAction('stamp');
}
// Time to the near edge measured in the obstacle's frame, independent of
// both the active route and the camera direction.
export function jumpWindow(t){
 const r=t.take,p=t.who;if(r?.phase!=='run')return null;
 for(let i=0;i<3;i++){
  if((r.attempts>>i)&1)continue;
  const b=hurdles[i+1],x=p.x-b.x,z=p.z-b.z;
  const along=t.vx*b.c-t.vz*b.s,across=x*b.s+z*b.c;
  const gap=-b.w*.5-(x*b.c-z*b.s)-.061;
  if(gap<-.025||gap>5.9||along<.58||abs(across)>b.d*.5+.2)continue;
  const sec=gap/Math.max(2.9,along);
  return {i,gap,along,sec,lit:sec<=(i?.642:.686)&&sec>.089};
 }
 return null;
}
export function markJump(t,automatic=false){
 const r=t.take,a=jumpWindow(t);
 if(!a||a.sec>.765)return;
 const fresh=!(r.attempts&(1<<a.i));r.attempts|=1<<a.i;
 if(!automatic&&a.along>4.07&&a.sec>.077&&a.sec<(a.i?.583:.626)){
  r.fly=a.i;r.leapt=r.elapsed;
 }else{
  r.fly=-1;
  if(fresh)r.mistime={at:r.elapsed,early:!automatic&&a.sec>=(a.i?.583:.626)};
 }
 if(automatic&&fresh){
  r.lost+=150;r.cash-=150;r.spill={x:t.who.x,y:t.who.y+1.15,z:t.who.z,at:r.elapsed};t.onAction('spill');
 }
}
export function retry(t){
 t.chapter('night');t.place({x:-57.5,z:-54.07,yaw:0,pitch:-.089});
 t.take.left=hypot(bag[0]-t.who.x,bag[1]-t.who.z);
}
export function nearCounter(t){const p=t.who;return t.area==='old'&&t.world.away.shop&&p.z>-55.12&&hypot(p.x-bag[0],p.z-bag[1])<reach}
export function newTake(path=0){
 return {phase:'find',path,leg:0,elapsed:0,after:0,value:0,cash:0,packs:0,lost:0,clean:0,attempts:0,fly:-1,scramble:0,pan:0,along:0,next:bag,left:15,off:0,last:-5,manual:0,splits:[],alarm:false,heat:0,nearest:Infinity,caught:0,alert:-5,officers:[],cars:[]};
}
export function startDash(t){
 const p=t.who,r=t.take=newTake(t.preferredPath);
 r.phase='lift';r.startYaw=t.yaw;r.startPitch=t.pitch;r.loading=t.keys.has('KeyE');
 t.takes=(t.takes||0)+1;r.number=t.takes;r.handX=p.x;r.handZ=p.z;
 t.vx=t.vz=p.speed=0;p.jump.queued=0;p.grab=0;p.carry=true;t.lookLag=0;
 p.yaw=atan2(bag[0]-p.x,p.z-bag[1]);r.from=p.yaw;
 t.onAction('snatch');t.onMessage('');t.world.lens.reset=true;
}
function counter(t,r,p){
 const lunge=clamp(p.grab/.18),f=lunge*lunge*(3-2*lunge);
 const x=r.handX+(-57.5-r.handX)*f,z=r.handZ+(-54.424-r.handZ)*f;
 if(t.valid(x,z)){p.x=x;p.z=z}
 if(!r.alarm&&p.grab>=.19){r.alarm=true;r.heat=1;r.cash=1200;t.onAction('alarm')}
 if(r.loading){
  const packs=clamp(Math.floor((p.grab-.382)/.325),0,8);
  if(packs!==r.packs){r.packs=packs;r.cash=1200+300*packs;r.heat=packs>=7?3:packs>=3?2:1;t.onAction('bundle')}
  r.loading=t.keys.has('KeyE')&&packs<8;
 }
 // Tap for a quick grab or keep holding for more. A release commits the
 // choice once, so key repeat cannot send the player through a second turn.
 if(!r.loading)r.depart??=Math.max(.514,p.grab);
 const a=r.depart==null?0:clamp((p.grab-r.depart)/(t.world.reduced?.115:.557));
 const k=t.world.reduced?+(a===1):a*a*(3-2*a);
 t.yaw=r.startYaw+wrap(PI-r.startYaw)*k;t.pitch=r.startPitch+(-.148-r.startPitch)*k;
 const body=clamp((a-.196)*1.31);p.yaw=r.from+wrap(PI-r.from)*body;
 if(a===1){r.phase='run';t.yaw=p.yaw=PI;t.lookLag=0;t.onAction('run');project(r,p);chase(t,0,surface)}
}
function escape(t,r,p){
 r.value=r.cash;r.medal=r.clean===(r.path?2:3)&&r.elapsed<=(r.path?16.35:26.5)?'Gold':r.clean>=2?'Silver':'Bronze';
 r.splits.push(r.elapsed);r.phase='won';r.next=null;r.after=0;p.grab=99;
 r.alarm=false;r.peakHeat=r.heat;r.heat=0;r.pickup={x:p.x,z:p.z};t.vx=t.vz=p.speed=0;
 const records=t.escapes??=[];
 r.newBest=!records[r.path]||r.elapsed<records[r.path].time;
 if(r.newBest)records[r.path]={time:r.elapsed,splits:[...r.splits]};
 t.topScore=Math.max(t.topScore||0,r.value);t.wallet=(t.wallet||0)+r.value;
 t.stop();t.onMessage('');t.onAction('cab');
}
export function stepTake(t,dt,forward,side,turn){
 const r=t.take,p=t.who;if(!r)return false;
 if(r.phase==='find'){r.left=hypot(bag[0]-p.x,bag[1]-p.z);r.angle=atan2(bag[0]-p.x,p.z-bag[1]);return false}
 if(r.phase==='busted'){r.after+=dt;return true}
 if(r.phase==='won'){r.after+=dt;afterChase(t,dt);return dispatch(t,dt)}
 p.grab+=dt;
 if(r.phase==='lift'){counter(t,r,p);return true}
 r.elapsed+=dt;r.scramble=Math.max(0,r.scramble-dt);
 if(chase(t,dt,surface))return true;
 if(!p.jump.air&&hypot(p.x-pickup[0],p.z-pickup[1])<2.08&&p.z<6.18){escape(t,r,p);return true}
 project(r,p);
 // Responsive traffic may stop, but never run in reverse when the player
 // doubles back or suddenly change speed at a switch between guide lines.
 const last=r.responseProgress||0;
 r.responseProgress=Math.max(last,Math.min(last+dt*9.72,r.along));
 const {cuts,dist}=routes[r.path];
 if(r.leg<cuts.length-1&&r.along>dist[cuts[r.leg]]-1.2&&r.off<3.4){
  const prev=t.escapes?.[r.path]?.splits[r.leg];
  r.splitTime=r.elapsed;r.delta=prev==null?null:r.elapsed-prev;
  r.splits.push(r.elapsed);r.leg++;
 }
 if(r.fly!==-1&&r.elapsed-r.leapt<=.998){
  const [x,z]=doubles[r.fly];
  if(hypot(x-p.x,z-p.z)<1.22&&p.y>(r.fly===0?.735:.477)&&p.speed>3.32){
   r.clean++;r.fly=-1;r.last=r.elapsed;t.onAction('bonus');
  }
 }
 const steer=!!turn||abs(side)>.235||t.lookLag>2.47;
 r.manual=steer?.757:Math.max(0,r.manual-dt);
 const before=t.yaw;
 if(!t.manualRun&&!r.manual&&forward>.37&&r.off<3.16){
  const err=wrap(r.angle-t.yaw);
  if(abs(err)<1.25)t.yaw+=clamp(err,-.392,.392)*(1-exp(-dt*7.76));
 }
 r.pan=t.world.reduced||r.manual?0:clamp((r.pan+before-t.yaw)*exp(-dt*8.62),-.208,.208);
 return false;
}
export function conclude(t,camera,ratio){
 const r=t.take;if(!r||t.photo)return false;
 if(r.phase==='busted'||r.phase==='run'&&(r.closeUp||t.keys.has('KeyQ'))){
  reverseLens(t,camera,ratio);
 }else if(r.phase==='lift'&&!t.world.reduced&&!t.first&&(!r.depart||t.who.grab-r.depart<.31)){
  const s=clamp(t.who.grab/.134),k=s*s*(3-2*s),q=camera.quaternion.clone(),p=camera.position.clone();
  const push=clamp((t.who.grab-.39)/3.03);
  t.who.visible=true;camera.position.set(-56.316+.237*push,1.739-.175*push,-53.394-.176*push);
  camera.lookAt(-57.53,1.264+.073*push,-54.897-.118*push);
  camera.position.lerp(p,1-k);camera.quaternion.slerp(q,1-k);
  const lens=ratio>1?57:71+clamp((.78-ratio)*3.87)*14;
  camera.fov+=(lens-4*push-camera.fov)*k;
 }else if(!t.first&&!r.manual&&(r.phase==='lift'||r.phase==='run'&&t.who.z< -51.42&&abs(t.who.x+57.5)<1.57&&abs(wrap(t.yaw-PI))<.497)){
  // At the counter the shoulder probe can only see the till. Hand the
  // camera back by distance, not time: standing still leaves it outside
  // the hat. Once clear, blend back to a full-length boom down the aisle.
  const f=r.phase==='lift'?0:clamp((t.who.z+53.04)/1.62),k=f*f*(3-2*f),q=camera.quaternion.clone(),p=camera.position.clone();
  t.who.visible=true;camera.position.set(-57.979,2.101,-56.145+Math.max(0,t.who.z+54.424)*.806);
  camera.lookAt(-57.683,1.333,t.who.z+.817);
  camera.position.lerp(p,k);camera.quaternion.slerp(q,k);camera.fov+=((ratio>1?74:94)-camera.fov)*(1-k);
 }else if(r.phase==='won'&&!r.arrived){if(!crane(t,camera,ratio))return false}
 else return false;
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return true;
}
