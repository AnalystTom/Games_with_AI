// Common driving model for the compact and the joined city's kerbside cars.
// Metres, seconds; the nose is -Z, positive yaw turns right, speed is signed.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {clamp} from './city.mjs';
import {resetFeet,lowObstacle} from './stride.mjs';
import {dashboard,tailoring} from './dashboard.mjs';
import {layBy,kerbside,clearBay} from './kerb.mjs';

const {sin,cos,abs,min,max,PI,hypot,atan2,exp,sign}=Math;
const angle=a=>atan2(sin(a),cos(a));
const follow=(a,b,k,dt)=>b+(a-b)*exp(-k*dt);
// The night chapter keeps mode='night' while visiting the Old Street map.
const oldStreet=t=>t.mode==='old'||t.mode==='night'&&t.area==='old'&&t.take?.phase==='find';
const street=t=>t.mode==='free'||(t.mode==='roam'&&t.city?.phase!=='busted')||oldStreet(t)&&(!t.take||t.take.phase==='find');
const axle=1.035, tyre=.281, halfWidth=.806, halfLength=1.613;
const bridge=(x,z)=>x>=34&&x<=322&&abs(z)<14;
const kerb=6.38; // The granite separators start at |z|=6.407, inside the cycle tracks.

// Index survey edges once per map. The bridge deck replaces the two closing
// edges of the survey, but its cycle separators and their ends are solid.
const edges=new WeakMap();
function roadEdges(d){
 const cells=new Map();
 function edge(a,b,c,e){
  const line={x:(a+c)/2,z:(b+e)/2,dx:(c-a)/2,dz:(e-b)/2};
  for(let i=Math.floor((min(a,c)-3)/12);i<=Math.floor((max(a,c)+3)/12);i++)
   for(let j=Math.floor((min(b,e)-3)/12);j<=Math.floor((max(b,e)+3)/12);j++){
    const id=i*1024+j;if(!cells.has(id))cells.set(id,[]);cells.get(id).push(line);
   }
 }
 for(const poly of d.data.street)for(const loop of poly)for(let i=0,j=loop.length-1;i<loop.length;j=i++){
  const [a,b]=loop[j],[c,e]=loop[i];
  if(!d.key&&a===c&&(a===34||a===322)&&min(b,e)<kerb&&max(b,e)>-kerb)continue;
  edge(a,b,c,e);
 }
 if(!d.key)for(const s of [-1,1]){
  edge(34,s*kerb,322,s*kerb);for(const x of [34,322])edge(x,s*kerb,x,s*8.86);
 }
 edges.set(d,cells);return cells;
}
function fits(d,x,z,yaw,body){
 const halfLength=body?body.length/2:1.613,halfWidth=body?body.width/2:.806;
 const u=sin(yaw),v=-cos(yaw),overhang=halfLength-.773;
 for(const f of [0,overhang,-overhang])if(!d.valid(x+u*f,z+v*f,halfWidth+.094))return false;
 // The centre must be on asphalt, not on a pavement, launch ramp or pontoon.
 const y=d.ground(x,z);
 if(y>=-.09||y<=-.21||!d.key&&bridge(x,z)&&abs(z)>=kerb)return false;
 // Separating axes in car space: test both body axes and the edge normal.
 // Unlike discrete tyre probes this catches a refuge tip anywhere along a
 // flank, including when the car is diagonally across a change in kerb.
 const cells=edges.get(d)||roadEdges(d);
 for(const e of cells.get(Math.floor(x/12)*1024+Math.floor(z/12))||[]){
  const a=e.x-x,b=e.z-z,f=a*u+b*v,l=e.dx*u+e.dz*v;
  if(abs(f)>halfLength+abs(l))continue;
  const r=b*u-a*v,w=e.dz*u-e.dx*v;
  if(abs(r)>halfWidth+abs(w))continue;
  if(abs(f*w-r*l)<=halfLength*abs(w)+halfWidth*abs(l))return false;
 }
 return true;
}

// Probe the free arc of the *whole car*, only on contact. The edge nearest
// the centre may be behind the axle, the wrong side of an island or even the
// invisible seam where the surveyed road joins the bridge deck.
function clearance(t,x,z,yaw){
 return (!t.city||clearBay(t.city.fleet,t.motor,x,z,yaw))&&fits(t.world.district,x,z,yaw,t.motor);
}
function kerbNormal(t,m){
 const d=t.world.district;
 if(!d.key&&!t.city&&m.x>36&&m.x<320&&abs(m.z)<7)return m.z>0?0:PI;
 let x=0,z=0;
 for(let i=0;i<24;i++){
  const a=i*PI/12,u=sin(a),v=-cos(a);
  if(clearance(t,m.x+.36*u,m.z+.36*v,m.yaw)){x+=u;z+=v}
 }
 return hypot(x,z)>.1?atan2(x,-z):m.yaw+(m.speed>0?PI:0);
}

function place(d,x,z,yaw,body){
 return {x,y:d.ground(x,z),z,yaw,length:body?.length??2*halfLength,width:body?.width??2*halfWidth,active:false,
  speed:0,steer:0,throttle:0,braking:false,handbrake:false,gear:0,rpm:0,slip:0,drift:0,
  spin:0,rearSpin:0,lock:0,lean:0,nod:0,rate:0,hold:0,arm:Infinity,pace:0,contact:0,guide:0,along:0,pan:0,tracks:[]};
}
export function park(t,instant=false){
 if(!street(t)){t.motor=null;return}
 const d=t.world.district,p=t.who;
 if(t.city){
  const start=instant?[209.3,1.59,-PI/2]:p.x>85?[106.17,5.19,-PI/2]:[-34.4,-315.3,PI/2];
  t.motor=place(d,...start);layBy(t.city,d,t.motor,place);
 }else if(oldStreet(t)){
  // Southbound City Road by the yellow box. The station plaza and the
  // loading yard behind the shop are pedestrian-only, not parking areas.
  t.motor=place(d,-13,-49.9,1.99);
 }else if(instant)t.motor=place(d,209.3,1.59,-PI/2);
 else{
  // Park by the break in the bollards at the original bridge arrival.
  const arrival=abs(p.x-109.82)<2&&abs(p.z-10.475)<2;
  const side=arrival||p.z>=0?1:-1,x=arrival?106.17:clamp(p.x-3.6*side,-194,476);
  const z=side*(bridge(x,0)?5.19:5.31);
  t.motor=fits(d,x,z,-side*PI/2)?place(d,x,z,-side*PI/2):place(d,106.17,5.19,-PI/2);
 }
 if(instant)enter(t,true);
}
export function nearMotor(t){
 if(t.city)return !!kerbside(t);
 const m=t.motor,p=t.who;
 if(!m||m.active||!street(t)||p.jump?.air||t.photo)return false;
 const distance=hypot(p.x-m.x,p.z-m.z);
 if(distance<3.5)return true;
 // Entry is possible from the pavement; never ask someone to stand in
 // a live cycle track. This also leaves the bus usable further up the road.
 if(!t.world.district.key&&bridge(m.x,m.z)&&abs(p.z)>8.82&&abs(p.x-m.x)<4.55&&abs(p.z-m.z)<9.94)return true;
 return distance<6.9||!!m.exit&&hypot(p.x-m.exit.x,p.z-m.exit.z)<2.1;
}
function sync(t){
 const m=t.motor;
 Object.assign(t.who,{x:m.x,y:m.y,z:m.z,yaw:m.yaw,speed:abs(m.speed),visible:false});
}
function resetView(t){
 t.vx=t.vz=t.moving=t.lookLag=0;t.photo=t.selfie=false;t.zoom=1;t.first=false;
 t.snap=0;t.stop();resetFeet(t);t.world.lens.reset=true;
}
function enter(t,arrival=false){
 const m=t.motor;m.active=true;m.rpm=910;m.exit=null;
 m.arm=Infinity;m.lift=0;m.pan=arrival?(oldStreet(t)?.335:-.362):m.kind&&!t.world.reduced?-1.045:0;m.aim=m.yaw;m.age=0;
 t.yaw=m.yaw+m.pan;t.pitch=0;sync(t);resetView(t);
}

function getOut(t){
 const {motor:m,world:w}=t,d=w.district;
 const fleet=w.traffic?.vehicles||[],crowd=(t.city?w.metro?.crowd:w.away?.crowd||w.crowd)?.all||[];
 let best=null,cost=Infinity;
 // Search both doorways first, then the adjoining footways. Never put the
 // walker into a vehicle, the shop props, a fence, water or the bike lane.
 for(let ring=1.43;ring<13.2;ring+=.38)for(let i=0;i<24;i++){
  const a=i*PI/12,b=m.yaw+a,x=m.x+cos(b)*ring,z=m.z+sin(b)*ring;
  if(abs(cos(a)*ring)<m.width/2+.464&&abs(sin(a)*ring)<m.length/2+.507)continue;
  if(!d.key&&bridge(x,z)&&abs(z)<9.26||!d.valid(x,z,.4)||lowObstacle(t,x,z))continue;
  const y=d.ground(x,z);if(y<-.2)continue;
  // A clear foot position beside a lamp can still put the camera in its
  // post. Prefer another spot on that kerb with room to see the step out.
  const blind=m.kind&&[.55,1.1,1.65,2.16].some(r=>!d.valid(x+r*cos(b)+r*.08*sin(b),z+r*sin(b)-r*.08*cos(b),.23));
  const score=ring+(y<-.09?11:0)+.46*(1-cos(a))+.5*abs(sin(a))+(blind?1.54:0);
  if(score>=cost||crowd.some(p=>p.visible&&(p.x-x)**2+(p.z-z)**2<.83))continue;
  if(fleet.some(v=>{
   const u=sin(v.yaw),q=cos(v.yaw),dx=x-v.x,dz=z-v.z;
   return abs(dx*u-dz*q)<v.length/2+.91&&abs(dx*q+dz*u)<v.width/2+.61;
  }))continue;
  best={x,y,z};cost=score;
 }
 if(!best){t.onMessage('Find a clear place to park');return false}
 const yaw=atan2(m.x-best.x,best.z-m.z);
 Object.assign(t.who,best,{visible:true,speed:0,yaw});t.yaw=yaw;t.pitch=-.123;
 Object.assign(m,place(d,m.x,m.z,m.yaw,m),{exit:best,spin:m.spin,rearSpin:m.rearSpin});
 resetView(t);return true;
}
export function toggleMotor(t){
 if(!street(t)||!t.motor||t.photo)return false;
 if(!t.motor.active){
  const selected=t.city?kerbside(t):nearMotor(t)&&t.motor;
  if(!selected)return false;
  t.motor=selected;enter(t);return true;
 }
 if(abs(t.motor.speed)>1.2){t.onMessage('Brake to a stop to get out');return false}
 return getOut(t);
}
export function resetMotor(t){
 if(!t.city){park(t,!!t.motor?.active);return}
 if(!t.driving||t.city.stars)return;
 const {x,z,yaw}=t.motor,d=t.world.district;
 const candidates=[yaw,0,PI/2,PI,-PI/2].sort((a,b)=>abs(angle(a-yaw))-abs(angle(b-yaw)));
 for(let r=0;r<14;r+=.67)for(let i=0;i<(r?16:1);i++){
  const a=x+r*sin(i*PI/8),b=z-r*cos(i*PI/8);
  for(const az of candidates)if(clearance(t,a,b,az)&&clearance(t,a+sin(az)*2,b-cos(az)*2,az)){
   Object.assign(t.motor,place(d,a,b,az,t.motor));enter(t);return;
  }
 }
}

// Local safety buffer only: no actor is hit, moved, scored or selected. The
// traffic renderer owns the fleet's right of way and the analytic bus clock.
function clearSpeed(t,m,direction,course=m.yaw-m.slip){
 let limit=Infinity;
 const u=sin(course)*direction,v=-cos(course)*direction;
 const crowd=(t.city?t.world.metro?.crowd:t.world.away?.crowd||t.world.crowd)?.all;
 const margin=m.width/2+.664+.87*abs(sin(m.slip));
 if(crowd)for(const p of crowd){
  if(!p.visible)continue;
  const x=p.x-m.x,z=p.z-m.z,ahead=x*u+z*v;
  if(ahead<=0||ahead>29||abs(z*u-x*v)>margin)continue;
  limit=min(limit,Math.sqrt(max(0,28*(ahead-m.length*.5-1.117))));
 }
 return limit;
}

function travel(t,m,h){
 const d=t.world.district,speed=abs(m.speed),dir=sign(m.speed),ds=m.speed*h;
 if(speed<.001)return;
 // Progressive rack: a tight turning circle at walking pace and fine inputs
 // on the bridge. Releasing the rear tyres adds yaw before the velocity turns.
 const skid=m.handbrake?clamp((speed-2)/6):0;
 const rate=m.steer*m.speed*.296*(m.rack??1)/(1+(speed*.115)**2)*(1+1.32*skid);
 m.rate=follow(m.rate,rate,skid?8:13,h);
 let yaw=m.yaw+m.rate*h;
 if(m.guide>0){
  // Carry the deflection through the first few inches of daylight. A small
  // turn out of the scrape is enough; don't fight a driver steering away.
  const delta=angle(m.along-m.yaw),turn=clamp(delta*10,-2.45,2.45);
  if(turn*m.rate<=0||abs(m.rate)<abs(turn))yaw=m.yaw+turn*h;
  m.guide-=h;
 }
 if(!d.key&&abs(m.z)<6.4&&m.x>24&&m.x<333&&!m.handbrake&&abs(m.steer)<.05&&speed>6){
  const straight=sin(yaw)<0?-PI/2:PI/2,delta=angle(straight-yaw);
  if(abs(delta)<.173)yaw+=delta*(1-exp(-h*3.21));
 }
 const grip=(14.4-4.2*clamp(speed/20))*(1-.88*skid);
 m.slip=clamp((m.slip+angle(yaw-m.yaw))*exp(-h*grip),-.96,.96);
 const course=yaw-m.slip,x=m.x+ds*sin(course),z=m.z-ds*cos(course);
 if(clearance(t,x,z,yaw)){
  m.x=x;m.z=z;m.yaw=yaw;return;
 }
 const normal=kerbNormal(t,m),nx=sin(normal),nz=-cos(normal);
 // Keep the direction of travel even when a handbrake slide puts the nose
 // almost square to the kerb. At a dead centre impact let the rack decide.
 // Commit to one side while pivoting clear of a corner: otherwise the two
 // faces can alternate each step and cancel every bit of steering.
 const across=sin(course-normal),bias=m.guide>0?sin(m.along-normal):across;
 const side=abs(bias)>.12?sign(bias):-sign(m.steer||1);
 const along=normal+side*PI/2,dot=max(0,cos(along-course));
 const target=along-side*dir*.065,turn=clamp(angle(target-m.yaw)*10,-2.45,2.45)*h;
 const loss=1-dot,first=m.guide<=0;
 m.contact=max(m.contact,clamp(speed*(.08+loss)/9));
 m.guide=.18+.36*abs(angle(target-m.yaw));m.along=target;m.rate*=.31;m.slip*=.42;
 // Pay for the impact once, then scrub rather than repeatedly zeroing speed.
 // Recheck the safety buffer along the deflected path before moving at all.
 m.speed*=first?1-.91*loss:exp(-h*(1+7*loss));
 const limit=clearSpeed(t,m,dir,along);
 if(abs(m.speed)>limit){m.speed=dir*limit;m.braking=true;m.throttle=0}
 const step=m.speed*h*dot;
 for(const [s,push,a] of [[step,h*.72,turn],[step*.54,h*3.2,turn],[0,h*2,turn*.38],[0,h*1.5,0]]){
  const px=m.x+sin(along)*s+nx*push,pz=m.z-cos(along)*s+nz*push;
  if(!clearance(t,px,pz,m.yaw+a))continue;
  m.x=px;m.z=pz;m.yaw+=a;
  if(!s)m.speed*=exp(-h*17);
  return;
 }
 m.speed=m.rate=m.slip=0;
}

export function drive(t,dt,forward,side){
 const m=t.motor;if(!m?.active||t.photo)return;
 if(!street(t)){park(t);return}
 const f=clamp(forward,-1,1),axis=clamp(side,-1,1),d=t.world.district;
 const initial=m.speed,top=m.top??(d.key?19:26),radius=m.tyre??tyre;
 m.handbrake=t.keys.has('Space');m.braking=m.handbrake||f*m.speed<-.02;
 m.throttle=m.braking&&!m.handbrake?0:abs(f);m.contact=max(0,m.contact-3*dt);
 const steps=max(1,Math.ceil(dt*100)),h=dt/steps;
 for(let i=0;i<steps;i++){
  const v=abs(m.speed),skid=m.handbrake&&v>2;
  m.steer=follow(m.steer,axis,abs(axis)<.05?13:9.1,h);
  const slow=1.23+.052*v+.72*abs(m.steer)+1.73*abs(m.slip);
  let thrust=f>0?f*(8.42-.145*v)*(m.power??1):f*5.61;
  if(m.handbrake)thrust=skid?thrust*.53:0;
  if(m.speed*f<0){
   m.speed=sign(m.speed)*max(0,v-h*(15.4*abs(f)+slow));
   if(!m.speed&&f<0)m.hold=.155;
  }else if(m.hold>0&&f<0)m.hold-=h;
  else{
   m.hold=0;
   const drag=m.handbrake?slow+5.4:abs(f)<.01?slow:.022*v+.0034*v*v+slow*.27;
   const next=m.speed+h*thrust;
   m.speed=clamp(sign(next)*max(0,abs(next)-drag*h),-7.6,top);
  }
  const limit=clearSpeed(t,m,sign(m.speed));
  if(abs(m.speed)>limit){m.speed=sign(m.speed)*limit;m.braking=true;m.throttle=0}
  travel(t,m,h);m.spin=(m.spin+m.speed*h/radius)%(2*PI);
  if(!m.handbrake)m.rearSpin=(m.rearSpin+m.speed*h/radius)%(2*PI);
  if(!m.speed){m.rate=0;m.slip=0;m.guide=0}
 }
 m.y=d.ground(m.x,m.z);m.age+=dt;
 const v=abs(m.speed),pace=clamp(v/24),accel=dt?(m.speed-initial)/dt:0;
 m.pace=follow(m.pace,pace,3.9,dt);m.drift=clamp((abs(m.slip)-.073)*1.73);
 // A short history of rear axle samples lets the marks follow a real curve,
 // including at low display rates. Never join across resets or a new trip.
 const tracks=m.tracks,last=tracks.at(-1);
 if(!t.world.reduced&&v>3&&(m.handbrake||m.drift>.16)&&(!last||m.age-last.time>=.024)){
  const s=sin(m.yaw),c=cos(m.yaw);
  tracks.push({x:m.x-s*axle,z:m.z+c*axle,s,c,time:m.age,slip:.42+.58*m.drift});
 }
 while(tracks.length&&(tracks.length>64||m.age-tracks[0].time>2.2))tracks.shift();
 m.lock=m.steer*(.57-.38*pace)-m.slip*.41;
 m.lean=follow(m.lean,clamp(m.rate*m.speed/14,-1,1)*.071,7,dt);
 m.nod=follow(m.nod,clamp(accel/11,-1,1)*.049,8,dt);
 m.gear=v<.04?0:m.speed<0?-1:v<7.1?1:v<13.6?2:v<20.5?3:4;
 const rpm=910+v*[0,694,371,251,195][abs(m.gear)]+m.throttle*354;
 m.rpm=follow(m.rpm,min(6400,rpm),12,dt);
 // Preserve a deliberate drag orbit. At speed the look springs back behind
 // the car, with just enough inertia to see the outside rear tyre break free.
 const manual=angle(t.yaw-m.aim-m.pan);
 m.pan=angle(m.pan+manual);
 if(!t.lookLag||v>3&&t.lookLag<1.95){
  if(v>.3||m.age>2.2||m.kind&&m.age>.38){
   const ease=m.kind&&!t.lookLag?clamp((m.age-.29)/.43):1;
   m.pan*=exp(-dt*ease*(v>3?3.35:1.63));
  }
  t.pitch*=exp(-dt*2.85);
 }
 m.aim+=angle(m.yaw-m.slip*.36-m.aim)*(1-exp(-dt*(t.world.reduced?14:7.85-2.44*pace)));
 t.yaw=m.aim+m.pan;t.pitch=clamp(t.pitch,-.98,.52);sync(t);
}

export function driveLens(t,camera,ratio){
 const m=t.motor,d=t.world.district,portrait=clamp((1.15-ratio)*1.79);
 const pace=t.world.reduced?0:m.pace,dt=t.poseDt??1/60;
 let yaw=t.yaw,pitch=t.pitch,roll=0,fov=56.5+pace*9.6+portrait*13.8;
 if(t.first&&!t.photo){
  yaw=m.yaw+clamp(t.lookLag?m.pan:0,-1.32,1.32);
  // Sit just ahead of the headrest, not over the steering column. The
  // portrait seat is a notch further back so both grips fit a narrow phone.
  const seat=.284+.044*portrait,back=.121+.059*portrait;
  camera.position.set(m.x+seat*cos(m.yaw)-back*sin(m.yaw),m.y+1.105,m.z+seat*sin(m.yaw)+back*cos(m.yaw));
  pitch-=m.kind?.119:.106;roll=t.world.reduced?0:m.lean*.62;fov=(m.kind?74:70)+pace*5+portrait*14;
 }else{
  const arm=5.47+.85*(m.length-2*halfLength)+1.13*pace+portrait*.72+.38*m.drift;
  const elevation=clamp(.202+.083*pace-pitch,.073,1.18);
  const dx=-sin(yaw),dz=cos(yaw),length=arm*cos(elevation);
  let clear=length;
  for(let k=.85;k<length+.24;k+=.228){
   if(!d.valid(m.x+k*dx,m.z+k*dz,.24)){clear=max(.38,k-.31);break}
  }
  // Moving cars should not make the camera pump on each overtake. Look
  // ahead in relative motion and float over low roofs, reserving a shorter
  // arm for double-deckers. Only walls can retract the boom instantly.
  const centre=m.kind==='van'?1.154:m.kind==='cab'?.99:m.kind?.818:.72;
  const base=centre+arm*sin(elevation),vx=m.speed*sin(m.yaw-m.slip),vz=-m.speed*cos(m.yaw-m.slip);
  let wanted=length,rise=0;
  for(const v of t.world.traffic?.vehicles||[]){
   if(v.type==='bike'||abs(v.x-m.x)>23||abs(v.z-m.z)>23)continue;
   const u=sin(v.yaw),w=cos(v.yaw),bus=v.type==='bus';
   const l=v.length*.5+.32,r=v.width*.5+.31;
   const gap=(abs(cos(v.yaw-m.yaw))*m.length+abs(sin(v.yaw-m.yaw))*m.width)/2;
   const roof=v.type==='van'?2.37:v.type==='cab'?2.04:1.92;
   if(!bus&&roof<base-.14)continue;
   for(const h of [0,.115,.255]){
    const a=m.x-v.x+h*(vx-v.speed*u),b=m.z-v.z+h*(vz+v.speed*w);
    const f=a*u-b*w,side=a*w+b*u;
    if(abs(f)<l+gap+.81&&abs(side)<r+.44)continue;
    const off=abs(side+length*(dx*w+dz*u)),long=abs(f+length*(dx*u-dz*w));
    const near=clamp((r+1.05-off)/1.05)*clamp((l+1.26-long)/1.26);
    if(!bus){rise=max(rise,near*(roof+.13-base)*(1-h));continue}
    for(let k=2.65;k<length+.32;k+=.23){
     const across=abs(side+k*(dx*w+dz*u)),along=abs(f+k*(dx*u-dz*w));
     if(across<r&&along<l){wanted=min(wanted,k-.31+.92*h);break}
    }
   }
  }
  const distance=m.arm=min(clear,Number.isFinite(m.arm)?follow(m.arm,wanted,wanted<m.arm?6.3:4,dt):wanted);
  m.lift=follow(m.lift,rise,rise>m.lift?12:3.1,dt);
  const squeeze=clamp((length-distance)/3.2),height=base+squeeze*1.47+m.lift;
  camera.position.set(m.x+distance*dx,m.y+height,m.z+distance*dz);
  pitch=atan2(centre-height,distance)+(m.kind?.124:.181)-.032*pace-.122*squeeze;
  roll=t.world.reduced?0:m.lean*.177;
  fov+=squeeze*12;
 }
 camera.rotation.set(pitch,-yaw,roll,'YXZ');camera.fov=fov/(t.zoom||1);
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true);t.who.visible=false;
}

// Coachbuilder. Bake all static parts (including the chrome, rubber, lenses
// and their material response) into a single indexed shell. Wheels share one
// geometry and still have separate steering knuckles and spinning hubs.
const sides=[-1,1],range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const red=0xda101a,claret=0x81121b,cream=0xffefd1,chrome=0xf1f5f7,ink=0x13141b,
      rubber=0x202025,piping=0xb8a27b,glass=0x304251,steel=0x8c97a0;
const lacquer=[.205,.17,0],metal=[.146,.94,0],satin=[.36,.68,0],matte=[.73,.02,0];
const vertex=p=>new T.Vector3(...p);
class Shell{
 constructor(){this.xyz=[];this.rgb=[];this.n=[];this.finish=[];this.indices=[]}
 add(g,colour,finish=matte){
  const base=this.xyz.length/3,c=new T.Color(colour);
  if(!g.attributes.normal)g.computeVertexNormals();
  const {position:p,normal:n}=g.attributes;
  for(let i=0;i<p.count;i++){
   this.xyz.push(p.getX(i),p.getY(i),p.getZ(i));this.n.push(n.getX(i),n.getY(i),n.getZ(i));
   this.rgb.push(c.r,c.g,c.b);this.finish.push(...finish);
  }
  if(g.index)for(const i of g.index.array)this.indices.push(base+i);
  else for(let i=0;i<p.count;i++)this.indices.push(base+i);
 }
 box(x,y,z,w,h,l,c,m,r=0,rx=0,ry=0,rz=0){
  const g=r?new RoundedBoxGeometry(w,h,l,r>.037?2:1,r):new T.BoxGeometry(w,h,l);
  this.add(g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),c,m);
 }
 ball(x,y,z,w,h,l,c,m,n=16){this.add(new T.SphereGeometry(1,n,Math.ceil(n*.62)).scale(w,h,l).translate(x,y,z),c,m)}
 pipe(points,r,c,m,closed=false,n=7){
  const path=new T.CatmullRomCurve3(points.map(vertex),closed,'centripetal');
  this.add(new T.TubeGeometry(path,points.length===2?1:points.length*2,r,n,closed),c,m);
 }
 hoop(x,y,z,r,b,c,m,side=false,n=28){
  const g=new T.TorusGeometry(r,b,7,n);if(side)g.rotateY(PI/2);this.add(g.translate(x,y,z),c,m);
 }
 grid(rows,c,m,loop=false){
  const g=new T.BufferGeometry(),ids=[],cols=rows[0].length;
  for(let i=1;i<rows.length;i++)for(let j=0;j<cols-(loop?0:1);j++){
   const a=(i-1)*cols+j,b=(i-1)*cols+(j+1)%cols;
   ids.push(a,b,a+cols,b,b+cols,a+cols);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));g.setIndex(ids);this.add(g,c,m);
 }
 mesh(parent,material,name,cast=true){
  const g=new T.BufferGeometry();
  for(const [attr,data] of Object.entries({position:this.xyz,normal:this.n,color:this.rgb,finish:this.finish}))g.setAttribute(attr,new T.Float32BufferAttribute(data,3));
  g.setIndex(this.indices);g.computeBoundingSphere();
  const o=new T.Mesh(g,material);o.name=name;o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o;
 }
}
function rounded(x0,x1,z0,z1,r,s=r){
 return range(4,k=>range(6,j=>{
  const a=(k+j/5)*PI/2;
  return [(k===0||k===3?x1-r:x0+r)+cos(a)*r,(k<2?z1-s:z0+s)+sin(a)*s];
 })).flat();
}
const band=(y,w,a,b,r,s)=>rounded(-w,w,a,b,r,s).map(([x,z])=>[x,y,z]);
function bodywork(b){
 b.box(0,.29,0,1.21,.241,2.761,ink,matte,.054);
 // Pinch the nose and tail in plan. The openings below the wings are real
 // holes with inner liners and a rolled lip, not tyre decals on a slab.
 for(const s of sides){
  const wing=[[-1.374,.186]];
  for(const a of sides){
   const arch=range(21,i=>[a*axle-.329*cos(PI*i/20),.28+.336*sin(PI*i/20)]);
   arch.unshift([a*axle-.33,.183]);arch.push([a*axle+.33,.183]);wing.push(...arch);
   const archLine=(x,r)=>arch.map(([z,y],i)=>[s*x,y+r*sin((i-1)*PI/20),z-r*cos((i-1)*PI/20)]);
   b.grid([arch.map(()=>[s*.492,.262,a*axle]),archLine(.492,0),archLine(.746,0),archLine(.792,.003),archLine(.802,.017),archLine(.792,.035),archLine(.751,.045)],rubber,matte);
   b.pipe(archLine(.8,.031),.0085,chrome,metal);
  }
  wing.push([1.374,.186]);
  const strip=(x,f)=>wing.map(([z,y])=>[s*x,y+(.694-y)*f,z]);
  b.grid([strip(.735,0),strip(.749,.19),strip(.757,.79),strip(.756,1)],red,lacquer);
  b.box(.741*s,.205,0,.045,.069,1.404,claret,lacquer,.019);
  b.pipe([[.763*s,.223,-.7],[.763*s,.223,.7]],.014,chrome,metal);
  const caps=(y,w,r)=>band(y,w,-1.374-r,1.374+r,.202,r).filter(p=>p[2]*s>1.36);
  b.grid([caps(.184,.735,.131),caps(.264,.748,.142),caps(.592,.757,.146),caps(.694,.756,.143)],red,lacquer);
 }
 b.grid([band(.694,.756,-1.517,1.517,.202,.143),band(.732,.749,-1.507,1.511,.2,.143),
  band(.777,.725,-1.447,1.473,.181,.136),band(.823,.709,-.796,1.413,.138,.132),
  band(.838,.681,-.728,1.373,.136,.15)],red,lacquer,true);
 b.grid([band(.839,.681,-.728,1.373,.136,.15),band(.81,.63,-.59,1.146,.122,.128),band(.363,.608,-.531,1.083,.113,.12)],0x261d1b,matte,true);
 b.pipe(band(.71,.756,-1.518,1.521,.202,.143),.009,chrome,metal,true);
 // Pressed bonnet with parallel ivory competition stripes and a fine keyline.
 const bonnet=(t,x)=>[x,.782+.078*t+.026*sin(t*PI)-.033*(x/.555)**2,-1.509+.77*t];
 const sheet=(a,e,lift)=>range(15,i=>range(9,j=>{
  const p=bonnet(i/14,a+(e-a)*j/8);p[1]+=lift;return p;
 }));
 b.grid(sheet(-.54,.54,0),red,lacquer);
 for(const s of sides){
  b.grid(sheet(s*.268,s*.398,.004),cream,lacquer);b.grid(sheet(s*.411,s*.424,.004),cream,lacquer);
  b.pipe(range(13,i=>bonnet(i/12,s*.54)),.0064,claret,matte);
  b.pipe([[s*.733,.754,-.725],[s*.733,.751,-1.268],[s*.695,.706,-1.461]],.009,red,lacquer);
  // Flush panel shut lines, external hinges, door furniture and sill flash.
  b.pipe([[s*.753,.704,-.66],[s*.755,.52,-.66],[s*.752,.297,-.646],[s*.753,.263,-.602],[s*.753,.256,.354],[s*.752,.284,.406],[s*.757,.43,.411],[s*.755,.704,.411]],.0064,claret,matte);
  b.box(s*.758,.658,0,.007,.014,1.438,cream,lacquer);
  for(const y of [.347,.614])b.box(s*.77,y,-.649,.029,.043,.093,chrome,metal,.009);
  b.ball(s*.775,.691,.314,.025,.03,.027,chrome,metal);
  b.box(s*.801,.699,.254,.027,.023,.147,chrome,metal,.01);
  b.ball(s*.758,.597,-.589,.011,.026,.044,0xff9022,[.23,.21,4]);
  b.pipe([[s*.701,.831,-.557],[s*.792,.856,-.586],[s*.861,.931,-.602]],.014,chrome,metal);
  b.ball(s*.856,.942,-.602,.092,.064,.039,chrome,metal,20);
  b.ball(s*.856,.942,-.582,.081,.056,.019,0x73869a,metal);
  // The bright blade wraps round the corners, with two rubber overriders.
  const bumper=(y,w,l)=>band(y,w,-1.374-l,1.374+l,.215,l).filter(p=>p[2]*s>1.36);
  b.grid([bumper(.263,.732,.161),bumper(.263,.771,.196),bumper(.276,.784,.216),bumper(.306,.789,.222),bumper(.339,.784,.219),bumper(.358,.768,.191),bumper(.361,.733,.131)],chrome,metal);
  for(const k of sides){
   b.box(k*.453,.319,s*1.574,.057,.168,.088,chrome,metal,.025);
   b.box(k*.453,.319,s*1.615,.035,.135,.016,ink,matte,.007);
  }
 }
}
function greenhouse(b,windows){
 const pane=(map,r,s)=>{
  const outer=rounded(0,1,0,1,r,s),outline=pad=>outer.map(([u,v])=>map(.5+(u-.5)*(1+pad),.5+(v-.5)*(1+pad*1.9)));
  const rows=[outline(0),outline(-.19),outline(-.45),outline(-.491)];
  // Fill from the perimeter to a centre line, keeping the glass slightly crowned.
  windows.grid([...rows,outer.map(([u])=>map(.5+(u-.5)*.5,.5))],glass,[.121,.21,0],true);
  b.pipe(outline(.02),.021,ink,matte,true);b.pipe(outline(.043),.011,chrome,metal,true);
 };
 const waist=band(.801,.715,-.756,1.417,.128,.148),rail=band(1.318,.636,-.537,1.244,.131,.16);
 const ring=t=>waist.map((p,i)=>p.map((a,k)=>a+(rail[i][k]-a)*t));
 b.grid([waist,ring(.122)],red,lacquer,true);b.grid([ring(.894),rail],red,lacquer,true);
 for(let i=0;i<4;i++){
  const col=t=>ring(t).slice(i*6,i*6+6);
  b.grid([col(0),col(1)],red,lacquer);
  b.pipe([col(0)[2],col(1)[2]],.009,red,lacquer);
 }
 for(const s of sides){
  const side=(z,t)=>[s*(.715-.079*t),.801+.517*t,z];
  for(const a of [0,1]){
   const left=t=>a?.374:-.599+.214*t,right=t=>a?1.259-.185*t:.283;
   const map=(u,v)=>{
    const t=.126+.758*v;return side(left(t)+(right(t)-left(t))*u,t);
   };
   pane(map,.079,.124);
   if(!a)b.pipe([map(.197,0),map(.197,1)],.011,chrome,metal);
  }
  b.grid([[side(.28,0),side(.376,0)],[side(.28,1),side(.376,1)]],red,lacquer);
  b.pipe([side(.329,.045),side(.329,1)],.006,claret,matte);
  b.pipe([side(-.615,.067),side(1.27,.067)],.013,chrome,metal);
  const screen=(u,v)=>{
   const t=.115+.778*v,x=(u*2-1)*(.59-.082*t);
   return [x,.801+.517*t,(s<0?-.756+.219*t:1.417-.173*t)+s*.013*(1-(2*u-1)**2)];
  };
  pane(screen,.076,.169);
  if(s<0)for(const u of [.413,.847]){
   const arm=(a,v)=>{const p=screen(a,v);p[2]-=.018;return p};
   b.pipe([arm(u,-.066),arm(u-.163,.126)],.007,chrome,metal);
   b.pipe([arm(u-.33,.15),arm(u+.02,.095)],.009,rubber,matte);
  }
 }
 // Rolled roof edge and the shallow, compound crown of the contrasting cap.
 b.pipe(band(1.31,.669,-.584,1.286,.163,.182),.016,ink,matte,true);
 b.pipe(band(1.323,.673,-.586,1.288,.164,.184),.013,chrome,metal,true);
 b.grid([band(1.32,.664,-.579,1.28,.156,.182),band(1.35,.656,-.569,1.27,.179,.207),
  band(1.383,.589,-.502,1.208,.199,.212),band(1.407,.441,-.361,1.068,.17,.245),
  band(1.421,.192,-.105,.834,.12,.264),band(1.424,.002,.304,.32,.001,.007)],cream,lacquer,true);
 b.box(0,1.311,.353,1.22,.026,1.726,0x564434,matte,.012);
}

function trim(b){
 // Ribbed grille, inset headlamp bowls, twin auxiliary lamps, winged badges.
 b.box(0,.536,-1.519,.894,.327,.066,chrome,metal,.031);
 b.box(0,.536,-1.55,.859,.299,.032,ink,matte,.016);
 for(let j=-4;j<=4;j++)b.box(0,.533+j*.031,-1.565,.848-.004*j*j,.011,.018,chrome,metal,.004);
 b.box(0,.548,-1.57,.016,.284,.012,chrome,metal);
 for(const s of sides){
  const x=.585*s;
  b.ball(x,.634,-1.468,.168,.166,.128,red,lacquer,24);
  b.hoop(x,.634,-1.544,.132,.019,ink,matte);
  b.hoop(x,.634,-1.564,.122,.021,chrome,metal);
  b.ball(x,.634,-1.58,.108,.109,.047,0xffe2ac,[.177,.15,1],28);
  for(let j=-3;j<=3;j++)b.pipe([[x+j*.021,.575,-1.62+.0017*j*j],[x+j*.021,.692,-1.62+.0017*j*j]],.002,cream,satin);
  b.hoop(x,.419,-1.53,.045,.009,chrome,metal);b.ball(x,.419,-1.541,.043,.043,.027,0xff9a15,[.227,.2,4]);
  b.ball(s*.326,.455,-1.582,.082,.082,.057,ink,satin);
  b.hoop(s*.326,.455,-1.618,.069,.011,chrome,metal);
  b.ball(s*.326,.455,-1.625,.067,.067,.024,0xffdb7b,[.154,.22,4]);
  // Lucas-style stacked tail lenses, silver bezel and stainless hinges.
  b.box(x,.556,1.501,.163,.29,.084,ink,matte,.039);
  b.box(x,.556,1.528,.149,.277,.058,chrome,metal,.028);
  for(const [y,h,c,k] of [[.645,.07,0xff7911,4],[.553,.105,0xff1326,2],[.461,.054,0xd7d2bb,3]]){
   b.box(x,y,1.561,.126,h,.048,c,[.192,.071,k],min(.021,h*.4));
   for(let j=-1;j<2;j++)b.box(x,y+j*h*.225,1.585,.097,.003,.003,c,[.31,.15,k]);
  }
  b.box(.342*s,.395,1.569,.064,.061,.023,chrome,metal,.009);
  b.pipe([[.342*s,.398,1.576],[.342*s,.445,1.579]],.01,chrome,metal);
 }
 b.box(0,.583,1.515,.913,.444,.041,0x521017,matte,.02);
 b.box(0,.582,1.525,.896,.427,.088,red,lacquer,.044);
 b.box(0,.543,1.573,.54,.153,.027,ink,matte,.013);
 b.box(0,.543,1.589,.522,.14,.011,chrome,metal,.005);
 b.box(0,.644,1.587,.277,.041,.06,chrome,metal,.019);
 b.box(0,.63,1.608,.191,.009,.014,cream,[.27,.2,4]);
 b.ball(0,.698,1.567,.032,.033,.026,chrome,metal);
 b.box(0,.701,1.597,.01,.021,.009,ink,matte,.002);
 b.box(0,.29,-1.609,.534,.133,.016,ink,matte,.007);
 for(const [y,z,s] of [[.762,1.572,1],[.739,-1.518,-1]]){
  for(const k of sides)for(let j=0;j<3;j++)b.box(.059*k,y+j*.008,z,.086+.013*j,.006,.008,chrome,metal,.002,0,0,k*.114);
  b.ball(0,y+.008,z,.041,.032,.01,chrome,metal);
  b.ball(0,y+.008,z+s*.007,.031,.023,.009,0x163633,satin);
 }
 b.ball(-.752,.765,1.045,.037,.065,.066,chrome,metal);
 b.pipe([[.451,.17,1.289],[.451,.17,1.59]],.051,steel,metal,false,18);
 b.hoop(.451,.17,1.59,.047,.006,chrome,metal);
 b.ball(.451,.17,1.581,.042,.042,.009,ink,matte);
}
function interior(b,driver){
 b.box(0,.736,-.58,1.317,.232,.227,0x1a1616,matte,.035);
 b.box(0,.699,.987,1.224,.374,.197,0x332728,matte,.075);
 b.box(0,.815,1.193,1.267,.055,.361,0x261f20,matte,.025);
 for(let i=-5;i<=5;i++)b.pipe([[i*.101,.604,.89],[i*.101,.834,.903],[i*.101,.87,.955]],.006,0x171316,matte);
 for(const side of sides)b.box(side*.667,.621,.246,.05,.386,1.656,0x271f20,matte,.022);
 for(const s of sides){
  const x=s*.329;
  b.box(x,.488,-.043,.494,.139,.475,0x42322c,matte,.047);
  b.box(x,.715,.192,.473,.574,.145,0x392925,matte,.068,.146);
  for(const k of sides)b.pipe([[x+k*.192,.547,.227],[x+k*.192,.951,.292]],.008,piping,matte);
  b.box(x,.989,.252,.271,.141,.13,0x402c24,matte,.059);
  b.pipe([[x-.09,.945,.256],[x+.09,.945,.256]],.014,steel,satin);
 }
 b.pipe([[.329,.683,-.513],[.329,.81,-.303]],.024,ink,matte);
 // A seated, right-hand-drive silhouette with a raised collar and both hands
 // on the wheel. It leaves with the player instead of staying in a parked car.
 const {coat,skin,hair,glove}=tailoring;
 driver.ball(.327,.795,-.026,.217,.291,.131,coat);
 driver.ball(.323,.993,-.054,.163,.064,.131,coat);
 driver.ball(.324,1.047,-.07,.068,.097,.067,skin);
 driver.ball(.323,1.136,-.093,.106,.137,.112,skin);
 driver.ball(.323,1.185,-.055,.116,.119,.126,hair);
 driver.ball(.323,1.139,.009,.105,.11,.073,hair);
 driver.ball(.323,1.128,-.196,.024,.026,.028,skin);
 driver.pipe([[.294,1.158,-.203],[.353,1.158,-.203]],.007,ink,matte);
 driver.pipe([[.294,1.088,-.19],[.326,1.083,-.192],[.351,1.09,-.19]],.004,0x49251d,matte);
 for(const s of sides){
  driver.ball(.323+s*.045,1.154,-.195,.046,.028,.014,ink,satin);
  driver.pipe([[.323+s*.08,1.16,-.193],[.323+s*.105,1.16,-.058]],.006,ink,matte);
  driver.ball(.323+s*.106,1.126,-.061,.017,.034,.021,skin);
  driver.pipe([[.327+s*.137,.918,-.014],[.327+s*.211,.799,-.145],[.327+s*.151,.91,-.308]],.054,coat,matte);
  driver.ball(.327+s*.147,.888,-.326,.039,.056,.043,glove);
 }
}
function wheelGeometry(){
 const w=new Shell();
 const turn=(profile,c,m)=>w.grid(profile.map(([x,r])=>range(36,i=>[x,r*sin(PI*i/18),r*cos(PI*i/18)])),c,m,true);
 turn([[-.075,.161],[-.091,.188],[-.095,.227],[-.088,.26],[-.065,.278],[-.045,tyre],[.049,tyre],[.073,.277],[.089,.256],[.095,.213],[.092,.186],[.076,.161]],rubber,matte);
 for(const x of [-.044,0,.044])w.hoop(x,0,0,.28,.003,ink,matte,true,36);
 for(const r of [.214,.246])w.hoop(.094,0,0,r,.002,0x393638,matte,true,36);
 turn([[.076,0],[.076,.161],[.071,.173],[.106,.179],[.105,.188],[.092,.193]],chrome,metal);
 w.ball(.077,0,0,.012,.163,.163,0x1a1b20,satin);
 for(let i=0;i<8;i++){
  const a=i*PI/4;
  w.box(.09,.112*cos(a),.112*sin(a),.038,.118,.044,0xb9b8b0,satin,.016,a);
 }
 w.hoop(.101,0,0,.166,.009,chrome,metal,true,36);
 w.ball(.102,0,0,.029,.081,.081,chrome,metal);
 w.ball(.127,0,0,.012,.041,.041,0x312d28,satin);
 for(const a of sides)for(const b of sides)w.ball(.13,.041*a,.041*b,.012,.011,.011,steel,metal,8);
 return w;
}

// A shared vertex record avoids a draw per chrome strip or lens. The London
// reflection atlas is the fleet's own; infer moving bridge uprights from each
// reflected ray instead of spinning a static environment with the body.
function enamel(uniforms,panes){
 const mat=new LitSurface({vertexColors:true,side:T.DoubleSide,transparent:panes,depthWrite:!panes});
 mat.forceSinglePass=true;mat.customProgramCacheKey=()=>`seven-${panes}`;
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  const shared='varying vec3 coat,worldP;\n';
  shader.vertexShader='attribute vec3 finish;\n'+shared+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   coat=finish; worldP=(modelMatrix*vec4(transformed,1.)).xyz;`);
  shader.fragmentShader=shared+`uniform sampler2D londonMap; uniform float dusk,ignition,brake,reverseLight,central;\n`+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=coat.x;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=coat.y;')
   .replace('#include <emissivemap_fragment>',`
    float lamp=floor(coat.z+.5);
    float power=lamp==1.?ignition*(1.83+4.39*dusk):lamp==2.?ignition*(1.16+.76*dusk+4.69*brake):lamp==3.?reverseLight*2.91:lamp==4.?ignition*(.19+.4*dusk):.016+.063*dusk;
    totalEmissiveRadiance+=diffuseColor.rgb*power;`)
   .replace('#include <opaque_fragment>',`
    if(lamp==5.){
     float sheen=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.3);
     outgoingLight+=vec3(.061,.067,.08)*sheen*(1.-.52*dusk);
    }
    if(roughnessFactor<.401){
     vec3 V=normalize(vViewPosition),R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
     float edge=pow(1.-clamp(dot(V,normal),0.,1.),3.);
     float a=atan(R.z,R.x+.00001)*.159155-.0021*dot(worldP.xz,vec2(R.z,-R.x));
     vec3 image=texture2D(londonMap,vec2(a,.496+.861*R.y),roughnessFactor*3.).rgb;
     image=mix(vec3(.08,.075,.077),image,smoothstep(-.28,-.06,R.y));
     image*=mix(vec3(1.),vec3(.164,.246,.49),dusk);
     if(central>.5&&worldP.x>32.&&worldP.x<324.){
      float dist=abs(13.02*sign(R.z)-worldP.z)/max(.06,abs(R.z));
      float X=worldP.x+R.x*dist,Y=worldP.y+R.y*dist;
      float pole=abs(mod(X-13.5,41.)-20.5);
      float rail=(1.-smoothstep(1.05,1.4,Y))*smoothstep(-.7,-.03,Y);
      float upright=(1.-smoothstep(.11,.24,pole))*(1.-smoothstep(5.5,5.9,Y));
      image=mix(image,vec3(.026,.048,.045),.92*max(rail,upright));
      image+=vec3(1.,.63,.29)*(dusk+.21)*2.3*(1.-smoothstep(.22,.81,length(vec2(pole,Y-5.42))));
     }
     float polish=mix(.104+.29*edge,.79+.25*edge,metalnessFactor*metalnessFactor);
     outgoingLight+=image*polish;
     ${panes?`diffuseColor.a=.519+.294*edge;
       outgoingLight=outgoingLight*.67+image*(.318+.26*edge)+vec3(.006,.018,.026);
       if(length(vViewPosition)<.61)diffuseColor.a=.088;`:''}
    }
    #include <opaque_fragment>`);
 };
 return mat;
}

// Registration, chromed script and period country oval. Printed entirely
// in memory so the offline edition needs no extra fonts or texture files.
function plates(parent){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
 const c=canvas.getContext('2d');c.textAlign='center';c.textBaseline='middle';
 for(let i=0;i<2;i++){
  c.save();c.translate(0,i*256);
  c.fillStyle=i?'#f6f4df':'#ffbf19';c.fillRect(0,0,1024,256);
  c.strokeStyle='#342f28';c.lineWidth=6;c.strokeRect(12,12,1000,232);
  c.fillStyle='#14171b';c.font='900 213px Arial, sans-serif';c.fillText('GTS  7',566,144,767);
  c.fillStyle='#193872';c.fillRect(20,20,121,216);
  c.beginPath();c.rect(28,44,105,66);c.clip();
  for(const [width,col] of [[15,'#fff'],[6,'#ca1c3a']]){
   c.lineWidth=width;c.strokeStyle=col;c.beginPath();c.moveTo(28,44);c.lineTo(133,110);c.moveTo(28,110);c.lineTo(133,44);c.stroke();
   c.fillStyle=col;c.fillRect(80-width,44,2*width,66);c.fillRect(28,77-width,105,2*width);
  }
  c.restore();c.fillStyle='#fff';c.font='900 60px Arial';c.fillText('UK',81,i*256+171);
 }
 c.fillStyle='#fff9dd';c.beginPath();c.ellipse(256,696,248,151,0,0,2*PI);c.fill();
 c.strokeStyle='#191d20';c.lineWidth=13;c.stroke();c.fillStyle='#191d20';c.font='900 192px Arial';c.fillText('GB',256,708);
 c.font='italic bold 159px Georgia, serif';c.fillStyle='#fff5d9';c.fillText('Seven',768,707,465);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const pos=[],uv=[],idx=[];
 function label(x,y,z,w,h,u,v,a,b,s=1){
  const k=pos.length/3;
  for(const [p,q] of [[0,0],[1,0],[1,1],[0,1]]){
   pos.push(x+s*w*(p-.5),y+h*(q-.5),z);uv.push((u+a*p)/1024,1-(v+b*(1-q))/1024);
  }
  idx.push(k,k+1,k+2,k,k+2,k+3);
 }
 label(0,.543,1.596,.504,.127,0,1,1024,254);
 label(0,.29,-1.618,.518,.12,0,257,1024,254,-1);
 label(-.347,.526,1.572,.142,.093,0,532,512,328);
 label(.349,.683,1.572,.142,.087,512,532,512,328);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const mat=new LitSurface({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.211,roughness:.39,alphaTest:.37});
 const mesh=new T.Mesh(g,mat);mesh.name='GTS 7 • pressed registration and country oval';parent.add(mesh);
}

// The road already has a planar mirror. Add only tyre contact occlusion and
// broken pools of lamplight, in linear colour, above the painted markings.
function pools(root,u){
 const g=new T.PlaneGeometry(6,15).rotateX(-PI/2).translate(0,.034,-2.5);
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,premultipliedAlpha:true,
  vertexShader:`varying vec2 p,streetUV;
   void main(){p=position.xz;vec4 w=modelMatrix*vec4(position,1.);streetUV=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec2 p,streetUV;
   uniform sampler2D grain;uniform float dusk,ignition,brake,reverseLight,wetness,mirrorPass;
   void main(){
    if(mirrorPass>.5)discard;
    vec2 q=abs(p);float ao=1.-smoothstep(-.13,.42,length(max(vec2(0.),q-vec2(.65,1.36))));
    vec2 wheel=(q-vec2(.684,1.035))*vec2(6.1,3.8);
    ao=max(.82*ao,exp(-dot(wheel,wheel)));
    float fleck=texture2D(grain,streetUV*.81).b;
    float trail=max(0.,p.y-1.51),reach=max(0.,-p.y-1.48);
    float dx=q.x-.58+.074*(fleck-.5);
    float rear=exp(-dx*dx/(.018+trail*.061)-trail*1.64)*smoothstep(1.34,1.67,p.y);
    float beam=exp(-dx*dx/(.094+.081*reach*reach)-reach*.48)*smoothstep(1.4,2.09,-p.y);
    vec3 light=vec3(1.,.022,.006)*rear*(.38+.57*dusk+brake*.95)+vec3(1.,.87,.61)*(.47*reverseLight*rear+beam*(.16+dusk*.56));
    gl_FragColor=vec4(light*ignition*(.29+.71*wetness)*(.36+fleck*.82),ao*.94);
   }`});
 const mesh=new T.Mesh(g,mat);mesh.name='Seven • tyre contact and reflected lights';mesh.renderOrder=1;root.add(mesh);
}
function glints(parent,u){
 const g=new T.BufferGeometry(),pos=[],uv=[],idx=[];
 for(const s of sides)for(const z of sides){
  const k=pos.length/3;
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   pos.push(.585*s,z>0?.553:.634,z>0?1.6:-1.634);uv.push(x,y);
  }
  idx.push(k,k+1,k+2,k,k+2,k+3);
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`uniform float ignition,brake,dusk;varying vec2 v;varying vec3 light;
   void main(){
    vec4 centre=modelViewMatrix*vec4(position,1.);v=uv;
    float side=sign(position.z);float face=dot(normalize(-centre.xyz),normalize(modelViewMatrix[2].xyz)*side);
    light=(side>0.?vec3(1.,.011,.003)*(.55+1.12*brake):vec3(1.,.77,.437)*1.52)*smoothstep(.13,.98,face)*ignition*(.16+.84*dusk);
    centre.xy+=uv*(side>0.?.459:.671);gl_Position=projectionMatrix*centre;
   }`,fragmentShader:`varying vec2 v;varying vec3 light;
   void main(){float r=dot(v,v);gl_FragColor=vec4(light,.28*exp(-r*4.8)+.76*exp(-r*42.)+.16*exp(-r*4.-291.*v.y*v.y));}`});
 const mesh=new T.Mesh(g,mat);mesh.name='Seven • lamp halation';mesh.renderOrder=4;parent.add(mesh);
}

// Twin tyre ribbons lie on the tarmac (below the pavement). The velocity
// history is part of the simulation, not the renderer: photo mode freezes it.
function scuffs(root){
 const g=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(64*4*3),3),
  colour=new T.BufferAttribute(new Float32Array(64*4*4),4),index=new T.BufferAttribute(new Uint16Array(64*12),1);
 g.setAttribute('position',points);g.setAttribute('color',colour);g.setIndex(index);
 for(const attr of [points,colour,index])attr.setUsage(T.DynamicDrawUsage);
 const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false});mat.forceSinglePass=true;
 const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.name='Seven • transient tyre marks';mesh.renderOrder=2;root.add(mesh);
 return m=>{
  const track=m.tracks;mesh.visible=track?.length>1;if(!mesh.visible)return;
  const sinY=sin(m.yaw),cosY=cos(m.yaw);let n=0;
  for(const [i,a] of track.entries()){
   const joins=i>0&&a.time-track[i-1].time<.113;
   const alpha=clamp(1-(m.age-a.time)/2.2)*a.slip;
   for(let j=0;j<4;j++){
    const k=i*4+j,off=(j<2?-.684:.684)+(j%2?.089:-.089),x=a.x-m.x+a.c*off,z=a.z-m.z+a.s*off;
    points.setXYZ(k,x*cosY+z*sinY,.031,-x*sinY+z*cosY);colour.setXYZW(k,.006,.008,.013,.58*alpha);
    if(joins&&j%2===0){index.array.set([k-4,k-3,k,k,k-3,k+1],n);n+=6}
   }
  }
  g.setDrawRange(0,n);points.needsUpdate=colour.needsUpdate=index.needsUpdate=true;
 };
}

export function motor(scene,ctx){
 const root=new T.Group(),body=new T.Group();root.name='GTS 7 • London compact';body.name='Coachwork';
 root.visible=false;scene.add(root);root.add(body);
 const skyline=ctx.tex('trafficReflections'),grit=ctx.tex('tarmacN');
 skyline.wrapS=grit.wrapS=grit.wrapT=T.RepeatWrapping;grit.colorSpace=T.NoColorSpace;
 const uniforms={londonMap:{value:skyline},grain:{value:grit},ignition:{value:0},brake:{value:0},reverseLight:{value:0},
  dusk:ctx.u.night,central:ctx.u.westminster,wetness:ctx.u.wet,mirrorPass:ctx.u.mirror};
 const coat=enamel(uniforms,false),coach=new Shell(),panes=new Shell(),pilot=new Shell();
 bodywork(coach);trim(coach);interior(coach,pilot);
 const start=coach.xyz.length;
 greenhouse(coach,panes);
 const mirror=coach.xyz.length-start;
 coach.pipe([[0,1.309,-.519],[0,1.222,-.479]],.01,ink,matte);
 coach.box(0,1.223,-.473,.211,.06,.034,ink,matte,.014);
 const shell=coach.mesh(body,coat,'Signal red • Old English white');
 const driver=pilot.mesh(body,coat,'Right-hand drive');
 const glasswork=panes.mesh(body,enamel(uniforms,true),'Toughened glass',false);
 const instruments=dashboard(body,Shell,coat,driver);
 // Open out the near-field windscreen mouldings for the driver's wider
 // peripheral view. Keep the sill, wipers, bonnet and respray mesh shared.
 const position=shell.geometry.attributes.position,frame=position.array.slice(start),wide=frame.slice();
 for(let i=0;i<wide.length;i+=3){
  const h=clamp((wide[i+1]-.86)/.4);
  wide[i]*=1+.32*h;wide[i+1]+=.193*h+(i>=mirror?.068:0);wide[i+2]+=.14*h;
 }
 plates(body);pools(root,uniforms);glints(body,uniforms);
 const marks=scuffs(root),wheels=[],hub=wheelGeometry();let first;
 for(const side of sides)for(const end of sides){
  const pivot=new T.Group();pivot.position.set(.684*side,tyre,axle*end);root.add(pivot);
  const rim=first?first.clone():hub.mesh(pivot,coat,'Eight-spoke alloy');first??=rim;
  pivot.add(rim);rim.rotation.y=side<0?PI:0;rim.rotation.order='YXZ';
  wheels.push({rim,pivot,front:end<0,side});
 }
 return state=>{
  // The compact stays where it was parked. Other cars share only its
  // first-person instruments; their exterior meshes live in the kerb batch.
  const m=state.patrol&&!state.cockpit?state.patrol.fleet[0]:state.motor;
  root.visible=!!m;if(!m)return;
  const eye=state.camera.position;
  if(!m.active&&(eye.x-m.x)**2+(eye.z-m.z)**2>195**2){root.visible=false;return}
  root.position.set(m.x,m.y,m.z);root.rotation.y=-m.yaw;
  const roll=state.reduced?0:m.lean||0,nod=state.reduced?0:m.nod||0;
  const spin=m.spin??0,lock=m.lock??0;
  body.rotation.set(nod,0,roll,'ZXY');body.position.set(.45*roll,.006+.0028*sin(spin*.35)*(m.pace||0),.37*nod);
  const inside=(eye.x-m.x)**2+(eye.z-m.z)**2<.69&&eye.y<m.y+1.46;
  const seated=m.active&&inside;
  if(glasswork.visible===seated){
   glasswork.visible=!seated;position.array.set(seated?wide:frame,start);position.needsUpdate=true;
  }
  driver.visible=m.active&&!inside;instruments(m,state.player.hero,seated,clamp((1.15-state.camera.aspect)*1.79));marks(m);
  uniforms.ignition.value=m.active?1:0;uniforms.brake.value=m.braking?1:0;uniforms.reverseLight.value=Number(m.speed<-.04);
  for(const {rim,pivot,front,side} of wheels){
   pivot.rotation.y=front?-lock*(1+side*.149*lock):0;
   rim.rotation.x=-side*(front?spin:m.rearSpin??spin);
  }
 };
}
