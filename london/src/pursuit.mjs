// A short-lived cast of runners in the Old Street chapter. The player may
// leave either suggested route. Pursuers instead use the district collision
// polygons, including the shop aisles, so a detour changes the whole chase.
import {clamp} from './city.mjs';
import {cabStop} from './cabRide.mjs';
const {sin,cos,abs,min,max,hypot,atan2,exp,round}=Math;
const maps=new WeakMap();
const point=(x,z)=>({x,z});
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
function streetMap(district,surface){
 const [west,north,east,south]=district.extent,unit=.875;
 const w=Math.ceil((east-west)/unit)+2,h=Math.ceil((south-north)/unit)+2;
 // Sparse filling: only the cells actually visited by A* pay the cost of
 // testing the polygon soup. The map is owned by this district, never a run.
 const cells=new Uint8Array(w*h),seen=new Uint32Array(w*h),closed=new Uint32Array(w*h);
 const parent=new Int32Array(w*h),cost=new Float32Array(w*h);
 let ticket=0;
 function clear(x,z,r=.235){
  return (district.roam||!(abs(x-cabStop[0])<2.57&&abs(z-cabStop[1])<1.18))&&district.valid(x,z,r);
 }
 function line(a,b,climb){
  const n=Math.ceil(gap(a,b)/.277);
  for(let i=1;i<=n;i++){
   const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
   if(!clear(x,z)||!climb&&surface(x,z,.16)>.115)return false;
  }
  return true;
 }
 const x=i=>west+(i%w-1)*unit,z=i=>north+(Math.floor(i/w)-1)*unit;
 const pos=i=>point(x(i),z(i));
 function cell(i){
  if(i<0||i>=cells.length)return 1;
  if(!cells[i])cells[i]=!clear(x(i),z(i),.323)?1:surface(x(i),z(i),.19)>.1?3:2;
  return cells[i];
 }
 function nearest(a){
  const i=round((a.x-west)/unit)+1+(round((a.z-north)/unit)+1)*w;
  let start=-1,best=Infinity;
  for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
   const b=i+j*w+k,ds=(x(b)-a.x)**2+(z(b)-a.z)**2;
   if(ds>=best||cell(b)===1||!line(a,pos(b),true))continue;
   start=b;best=ds;
  }
  return start;
 }
 const edges=[1,-1,w,-w,w+1,w-1,-w+1,-w-1];
 function way(a,b){
  const climb=surface(a.x,a.z,.25)>.01||surface(b.x,b.z,.25)>.01;
  if(gap(a,b)<23&&line(a,b,climb))return [point(b.x,b.z)];
  const start=nearest(a),end=nearest(b);
  if(start<0||end<0)return [];
  const targetX=x(end),targetZ=z(end),queue=[];
  const heuristic=i=>hypot(x(i)-targetX,z(i)-targetZ)/unit;
  function push(i,score){
   let k=queue.length;
   while(k){const p=(k-1)>>1;if(queue[p].score<=score)break;queue[k]=queue[p];k=p}
   queue[k]={i,score};
  }
  function pop(){
   const best=queue[0].i,last=queue.pop();
   if(queue.length){
    let k=0;
    for(let n=1;n<queue.length;n=2*k+1){
     if(n+1<queue.length&&queue[n+1].score<queue[n].score)n++;
     if(queue[n].score>=last.score)break;
     queue[k]=queue[n];k=n;
    }
    queue[k]=last;
   }
   return best;
  }
  ticket++;parent[start]=-1;seen[start]=ticket;cost[start]=0;push(start,0);
  let best=start,small=heuristic(start);
  for(let visit=0;queue.length&&visit<2700;){
   const i=pop();if(closed[i]===ticket)continue;
   closed[i]=ticket;visit++;
   const remain=heuristic(i);
   if(remain<small){best=i;small=remain}
   if(i===end)break;
   for(const step of edges){
    const j=i+step;if(closed[j]===ticket||cell(j)===1)continue;
    const diagonal=abs(step)!==1&&abs(step)!==w;
    if(diagonal){
     const row=step>0?w:-w;
     if(cell(i+row)===1||cell(j-row)===1)continue;
    }
    const g=cost[i]+(diagonal?Math.SQRT2:1)+(cells[j]===3?1.2:0);
    if(seen[j]===ticket&&cost[j]<=g+.00001)continue;
    cost[j]=g;parent[j]=i;seen[j]=ticket;
    push(j,g+1.09*heuristic(j));
   }
  }
  const route=[];if(best===end)route.push(point(b.x,b.z));
  for(let i=best;i!==-1;i=parent[i])route.push(pos(i));
  // Trim visible corners, not every other point: short corners beside the
  // till and between the railings need exactly the same clearance as a foot.
  while(route.length>1&&gap(a,route.at(-1))<.19)route.pop();
  for(let j=max(0,route.length-13);j<route.length;j++){
   if(line(a,route[j],climb)){route.length=j+1;break}
  }
  return route.reverse();
 }
 return {clear,line,way};
}
function mapFor(t,surface){
 const d=t.world.district;
 if(!maps.has(d))maps.set(d,streetMap(d,surface));
 return maps.get(d);
}
const entrances=[[-49.37,-25.9],[-12.37,-48.19],[25.84,-7.84]];
function join(t,r){
 const id=r.officers.length,[x,z]=entrances[id];
 const a={id,x,z,y:t.world.district.ground(x,z),visible:true,speed:0,yaw:atan2(t.who.x-x,z-t.who.z),next:0,path:[]};
 r.officers.push(a);
}
function move(t,a,map,surface,dt,beat=null){
 const r=t.city||t.take,p=beat||t.who,dist=gap(a,p),fast=r.packs/8;
 const now=r.city?t.time:r.elapsed;
 if(r.city)a.visible=true;
 if(a.next<=now||a.path.length===0||dist<3.62&&map.line(a,p,true)){
  a.path=map.way(a,p);a.next=now+(beat?8:clamp(dist*.012,.166,.553)+.027*a.id);
 }
 while(a.path.length>1&&gap(a,a.path[0])<.22)a.path.shift();
 const at=a.path[0]||p;
 let direction=atan2(at.x-a.x,a.z-at.z);
 const cruise=(beat?1.32:r.city?4.23+.354*r.stars:4.82+.307*r.heat+1.011*fast)+.19*sin(a.id*3.235+1.92*now);
 // Ease speed in the last stride so a close pass needn't be an arrest.
 const top=min(cruise,max(0,(dist-.807)*8.44));
 a.speed+=(top-a.speed)*(1-exp(-dt*(top<a.speed?19:5.2)));
 let advance=min(gap(a,at),dt*a.speed,max(0,dist-.765));
 for(const other of r.officers){
  if(other.id===a.id)continue;
  const span=gap(a,other);if(span>1.66)continue;
  const side=(a.x-other.x)*cos(direction)+(a.z-other.z)*sin(direction);
  direction+=(side>=0?1:-1)*.94*clamp((1.48-span)/.826);
  if(span<.728&&a.id>other.id)advance*=.38;
 }
 const turn=atan2(sin(direction-a.yaw),cos(direction-a.yaw));
 a.yaw+=turn*(1-exp(-dt*12.2));
 // Never teleport at a corner, even during a long frame or if a route is
 // temporarily cut off. Replan after a glancing slide instead.
 const n=Math.ceil(advance/.155);
 for(let i=0;i<n;i++){
  const x=a.x+sin(direction)*advance/n,z=a.z-cos(direction)*advance/n;
  if(map.clear(x,z)){a.x=x;a.z=z}
  else{
   a.next=0;
   if(map.clear(x,a.z))a.x=x;else if(map.clear(a.x,z))a.z=z;else {a.speed=0;break}
  }
 }
 const floor=t.world.district.ground(a.x,a.z),topY=surface(a.x,a.z,.04);
 const approach=surface(a.x+.36*sin(direction),a.z-.36*cos(direction),.04);
 const y=topY||max(floor,approach>0?approach*.57:floor);
 a.y=y>a.y?y:max(y,a.y-dt*4.34);
 return gap(a,p);
}
const flat=()=>0;
// Returning to a beat means walking away, not destroying the actor. Keep
// the same rig, body and animation state across both sides of an incident.
export function stroll(t,a,dt){
 const map=mapFor(t,flat);a.encore=null;a.contact=false;
 if(!a.beat||gap(a,a.beat)<1.16||t.time>a.by){
  a.path=[];a.next=0;a.turn=(a.turn||0)+1;
  let best=-Infinity;
  for(let i=0;i<12;i++){
   const az=a.yaw+i*2.399963+.51*sin(a.turn*5.12+a.id);
   const d=36+16*sin(a.id+az*3.562),b=point(a.x+d*sin(az),a.z-d*cos(az));
   if(!map.clear(b.x,b.z,.45)||t.world.district.ground(b.x,b.z)<-.06)continue;
   const score=.04*d+.69*cos(a.yaw-az)+(map.line(a,b,true)?2.8:0);
   if(score>best){a.beat=b;best=score}
  }
  if(best===-Infinity){a.by=t.time+1;a.beat=point(a.x,a.z+1.18);return}
  a.by=t.time+47;
 }
 move(t,a,map,flat,dt,a.beat);
}
export function onFoot(t,a,dt){
 const map=mapFor(t,flat),d=move(t,a,map,flat,dt);
 a.contact=d<1.42&&abs(t.who.y-a.y)<.81&&map.line(a,t.who,true);
 return d;
}
export function chase(t,dt,surface){
 const r=t.take,map=mapFor(t,surface),p=t.who;
 const age=r.elapsed+r.packs*.45;
 const heat=age>=11.12||r.packs>=7?3:age>=4.83||r.packs>=3?2:1;
 if(heat>r.heat){r.alert=r.elapsed;r.heat=heat;t.onAction('radio')}
 while(r.officers.length<r.heat)join(t,r);
 const held=r.encore!=null&&r.elapsed-r.encore<1.84;
 r.heroBeat=held?(r.elapsed-r.encore)*1.56:null;
 if(!held&&r.elapsed-r.encore>2.87||p.speed>1.09||t.first||p.jump.air||t.lookLag>.4)r.closeUp=false;
 r.nearest=Infinity;let close=null;
 for(const a of r.officers){
  // One brief, deliberately silly signature move: the nearest officers
  // stop and salute or cheer. No path, position or wanted-star reset.
  a.encore=held&&gap(a,p)<19?r.heroBeat:null;
  if(a.encore!=null){
   a.fan=r.celeb!=='queen'&&r.celeb!=='local'&&r.celeb!=='charlie';a.speed=0;a.next=0;
   const da=atan2(p.x-a.x,a.z-p.z)-a.yaw;a.yaw+=atan2(sin(da),cos(da))*(1-exp(-dt*12));
  }
  const d=a.encore==null?move(t,a,map,surface,dt):gap(a,p);
  if(d<r.nearest){r.nearest=d;close=a}
 }
 if(r.closeUp){const da=atan2(close.x-p.x,p.z-close.z)-p.yaw;p.yaw+=atan2(sin(da),cos(da))*(1-exp(-dt*12))}
 const contact=!held&&r.nearest<1.49&&abs(p.y-close.y)<.79&&map.line(close,p,true);
 const before=r.caught;
 r.caught=clamp(r.caught+(contact?dt/.698:-dt*1.75));
 if(!before&&r.caught>0)t.onAction('grabbed');
 if(r.caught<1||p.jump.air)return false;
 r.arrest=close;r.phase='busted';r.after=0;r.value=0;r.alarm=false;r.next=null;
 for(const a of r.officers){a.speed=0;a.yaw=atan2(p.x-a.x,a.z-p.z)}
 p.carry=false;p.grab=99;p.speed=t.vx=t.vz=t.moving=0;p.yaw=atan2(close.x-p.x,p.z-close.z);
 t.stop();t.onAction('arrest');t.onMessage('');t.world.lens.reset=true;
 return true;
}
export function afterChase(t,dt){
 const r=t.take;
 for(const a of r.officers){
  a.speed*=exp(-dt*5);
  if(a.speed>.09){
   const x=a.x+sin(a.yaw)*dt*a.speed,z=a.z-cos(a.yaw)*dt*a.speed;
   if(t.valid(x,z)&&hypot(x-r.pickup.x,z-r.pickup.z)>1.4){a.x=x;a.z=z}
  }
  a.visible=r.after<4.25;
 }
}
// Suspended glass/camera modes don't run the simulation; view selection
// never changes the runner's heading, even while holding a direction.
export function reverseLens(t,camera,ratio){
 const p=t.who,r=t.city||t.take,wide=ratio<1;
 const salute=r.phase==='run'&&r.closeUp;
 let height=1.76,back=r.phase==='run'&&!salute;
 const near=salute?r.officers.reduce((a,b)=>gap(a,p)<gap(b,p)?a:b):null;
 const aim=back?t.yaw:near?atan2(near.x-p.x,p.z-near.z):p.yaw;
 const shop=!back&&(r.city?r.inside>=0:p.z< -47.54&&abs(p.x+57.5)<6.46);
 let best=-100,x=p.x,z=p.z;
 const choices=back?[.13,-.16,.36,-.38]:[1.03,-1.03,1.582,-1.582,.36,-.36,2.241,-2.241,.04];
 for(const angle of choices){
  const s=sin(aim+angle),c=cos(aim+angle);
  let arm=0;
  for(let d=.17;d<(back?4.57:4.35)+(wide?.51:0);d+=.17){
   if(!t.valid(p.x+s*d,p.z-c*d,.172))break;
   arm=d;
  }
  if(shop){
   // A ray to the player may just skim the corner of a gondola and
   // hide the other face. Shorten until the aisle frames both people.
   const subject=near||r.arrest;arm=min(arm,3.23);
   if(subject)while(arm>1.41){
    const dx=p.x+s*arm-subject.x,dz=p.z-c*arm-subject.z;
    let clear=true;
    for(let k=.19;k<1.01;k+=.09){
     if(!t.valid(subject.x+dx*k,subject.z+dz*k,.29)){clear=false;break}
    }
    if(clear)break;arm-=.142;
   }
  }
  let score=arm-.455*abs(angle);
  if(!back){
   // Frame both faces in profile. Penalise a uniform in front of the
   // runner more heavily than a short lens arm in the narrow shop.
   score-=1.62*abs(abs(angle)-1.29);
   for(const officer of r.officers){
    const dx=officer.x-p.x,dz=officer.z-p.z,along=dx*s-dz*c;
    if(along<.065||along>arm+.38)continue;
    const across=abs(dx*c+dz*s);
    score-=4.7*clamp(1-across/.788)+2*clamp(1-hypot(along-arm,across));
   }
  }
  if(r.city&&!back){
   // A parked car is not a static map obstacle. Rank lens rays against
   // the actual silhouettes, especially for an arrest beside the door.
   for(const v of [t.motor,...r.cars]){
    if(!v||gap(v,p)>arm+3)continue;
    const u=sin(v.yaw),q=cos(v.yaw);
    for(let d=.46;d<arm+.22;d+=.3){
     const dx=p.x+s*d-v.x,dz=p.z-c*d-v.z;
     if(abs(dx*u-dz*q)<(v.length||4.94)*.5+.39&&abs(dx*q+dz*u)<(v.width||2.32)*.5+.36){score-=11;break}
    }
   }
  }
  if(!back&&r.closeSide)score+=Math.sign(angle)===r.closeSide?1.56:0;
  if(score>best){best=score;x=p.x+s*arm;z=p.z-c*arm}
 }
 if(salute&&!r.closeSide)r.closeSide=Math.sign((x-p.x)*cos(aim)+(z-p.z)*sin(aim));
 const focus=back?-.911:salute?min(1.27,r.nearest*.5):.417;
 const age=salute?r.elapsed-r.encore:r.after,zoom=back||t.world.reduced?0:1-exp(-age*2.14);
 if(!back)height+=.35-(shop?.11:.47)*zoom;
 const floor=back?t.motion.height:p.y,arm=hypot(x-p.x,z-p.z);
 camera.position.set(x,floor+height,z);
 camera.lookAt(p.x+sin(aim)*focus,floor+(back?1.285:1.096+.115*zoom),p.z-cos(aim)*focus);
 camera.fov=back?56+(wide?14:0):max(31+(wide?10:0),48-17*zoom+(wide?11:0)+max(0,3.81-arm)*16);
 p.visible=arm>.58;
}
