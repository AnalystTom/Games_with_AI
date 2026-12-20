// London • live estate cars. Distances are metres along the street centreline;
// the model travels in the left lane, with +yaw turning towards the right.
import {streetFleet} from './blueLights.mjs';
import {clearBay} from './kerb.mjs';
const {abs,atan2,cos,hypot,max,min,PI,sin,sqrt}=Math;
const lane=2.9,trim=9.4,brake=12;
const clamp=(v,lo,hi)=>max(lo,min(hi,v));
const angle=a=>atan2(sin(a),cos(a));
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);

// Each pair of directions shares a street; id ^ 1 is the return lane.
// Only intersections and changes of bearing need nodes, not the bridge seams.
const nodes=[],roads=[];
function junction(x,z){
 const n={x,z,id:nodes.length,out:[]};nodes.push(n);return n;
}
function street(a,b){
 const length=distance(a,b);
 for(const [from,to] of [[a,b],[b,a]]){
  const u=(to.x-from.x)/length,v=(to.z-from.z)/length,id=roads.length;
  roads.push({from,to,id,u,v,length,yaw:atan2(u,-v)});from.out.push(id);
 }
}
const rows=[-429,-310,-198,-92,0].map((z,j)=>
 [-370,-240,-115,28].map((x,i)=>junction(x,j===4?[-14,-6.7,0,0][i]:z)));
const bend=junction(-205,0);
rows.forEach((row,j)=>row.forEach((n,i)=>{
 if(j)street(rows[j-1][i],n);
 if(j===4&&i===2){street(row[1],bend);street(bend,n)}
 else if(i)street(row[i-1],n);
}));
street(rows[4][3],junction(495,0));

// Precompute only the fixed part of shortest paths. Project the current
// player onto a street each tick; either end can be the shorter way in.
const costs=nodes.map(a=>nodes.map(b=>a===b?0:Infinity));
for(const e of roads)costs[e.from.id][e.to.id]=e.length;
for(const k of nodes)for(const row of costs)for(const j of nodes)
 row[j.id]=min(row[j.id],row[k.id]+costs[k.id][j.id]);
const along=(e,p)=>(p.x-e.from.x)*e.u+(p.z-e.from.z)*e.v;
const sameStreet=(e,g)=>(e.id>>1)===(g.road.id>>1);
function destination(t){
 const p=t.who,speed=abs(p.speed||0),dir=t.driving&&t.motor?.speed<0?-1:1;
 const dx=dir*sin(p.yaw),dz=-dir*cos(p.yaw);
 let best=Infinity,road,s;
 for(let i=0;i<roads.length;i+=2){
  const e=roads[i],a=clamp(along(e,p),0,e.length);
  // At a crossing favour the new bearing over a small lateral error.
  const score=hypot(p.x-e.from.x-a*e.u,p.z-e.from.z-a*e.v)-min(speed*.4,3)*abs(dx*e.u+dz*e.v);
  if(score<best){best=score;road=e;s=a}
 }
 const cost=costs.map(row=>min(row[road.from.id]+s,row[road.to.id]+road.length-s));
 return {road,s,cost,p,dx,dz,speed};
}
function remaining(e,s,g){
 if(sameStreet(e,g))return (e===g.road?g.s:e.length-g.s)-s;
 return e.length-s+g.cost[e.to.id];
}
function exitRoad(e,g){
 let best=Infinity,exit;
 for(const id of e.to.out){
  if(id===(e.id^1))continue;
  const next=roads[id],cost=remaining(next,0,g)+2*abs(angle(next.yaw-e.yaw));
  if(cost<best){best=cost;exit=next}
 }
 return exit;
}
function straight(e,s){
 return {x:e.from.x+s*e.u+lane*e.v,z:e.from.z+s*e.v-lane*e.u,yaw:e.yaw};
}
function onRoad(d,p){
 const u=sin(p.yaw),v=-cos(p.yaw);
 for(const k of [0,-1.56,1.56]){
  if(!d.valid(p.x+k*u,p.z+k*v,1.16))return false;
 }
 for(const k of [-2.46,2.46])for(const w of [-1.18,1.18]){
  const y=d.ground(p.x+k*u-w*v,p.z+k*v+w*u);
  if(y>=-.09||y<=-.21)return false;
 }
 const y=d.ground(p.x,p.z);
 return y<-.09&&y>-.21;
}

// Choose an open approach, not a point on a junction or an arbitrary
// world-space offset. This also works right at a bend or the end of a road.
function join(t,cars,g){
 const gap=42+cars.length*18+min(13,g.speed*.55);
 let best=Infinity,choice;
 for(const e of roads){
  const margin=min(17,e.length*.4),start=remaining(e,0,g);
  const s=clamp(start-gap,margin,e.length-margin),route=start-s;
  if(route<28)continue;
  const pose=straight(e,s),range=distance(pose,g.p);
  if(range<27||cars.some(c=>distance(c,pose)<13)||t.motor&&distance(pose,t.motor)<10)continue;
  const behind=((g.p.x-pose.x)*g.dx+(g.p.z-pose.z)*g.dz)/range;
  const busy=cars.some(c=>roads[c.road]!==e&&roads[c.road].to===e.to);
  const score=abs(route-gap)+.35*(route-range)+(1-behind)*min(52,7+g.speed*3);
  if(score>=best||!onRoad(t.world.district,pose))continue;
  best=score;
  const room=e.length-s-trim,entry=busy?sqrt(2*brake*max(0,room-2)):sqrt(81+2*brake*room);
  choice={...pose,s,road:e.id,arc:null,speed:min(27,8+g.speed*.85,entry),travel:0};
 }
 if(choice)cars.push(choice);
}

// A tangent fillet between two offset lanes. For an ordinary corner the
// two tangent points are equally far from the junction. A return uses the
// full lane spacing as its diameter and can start anywhere on a long road.
function corner(e,next,s,back){
 const delta=back?PI:angle(next.yaw-e.yaw),end=e.length-s;
 const radius=back?lane:abs(delta)<1e-6?Infinity:end/Math.tan(delta/2)+lane;
 const length=Number.isFinite(radius)?delta*radius:2*end;
 const limit=min(33,sqrt(abs(radius)*11),abs(radius)*1.52);
 return {...straight(e,s),delta,end,radius,length,limit,id:next.id,d:0};
}
function sample(a,d){
 const yaw=a.yaw+a.delta*d/a.length;
 if(abs(a.delta)<1e-6)return {x:a.x+sin(yaw)*d,z:a.z-cos(yaw)*d,yaw};
 return {x:a.x+a.radius*(cos(a.yaw)-cos(yaw)),z:a.z+a.radius*(sin(a.yaw)-sin(yaw)),yaw};
}
function follow(gap,speed){
 if(gap<0)return max(0,speed+2*gap);
 return min(speed+gap*1.6,sqrt(speed*speed+2*brake*gap));
}
// When the compact is left in the lane, ease out and back on the open
// straight. Finish the manoeuvre even if the player gets back in meanwhile.
function bypass(c,e,m){
 const s=along(e,m),ahead=s-c.s;
 if(ahead>30||ahead<4||s>e.length-trim-8)return;
 const side=(m.z-e.from.z)*e.u-(m.x-e.from.x)*e.v+lane;
 const width=abs(sin(m.yaw-e.yaw))*(m.length??3.3)/2+abs(cos(m.yaw-e.yaw))*(m.width??1.7)/2+1.65;
 if(abs(side)>=width)return;
 const offset=side>width-1.35?side-width:side+width;
 const out=min(10,e.length-trim-s-2.7),run=min(10,ahead-2.7);
 return {s,offset,run,out};
}
function shift(p,e,s,{s:centre,offset,run,out}){
 if(s>centre)run=out;
 const f=clamp(1+(2.7-abs(s-centre))/run,0,1),w=offset*f*f*(3-2*f);
 p.x-=w*e.v;p.z+=w*e.u;
 p.yaw+=atan2(Math.sign(centre-s)*6*offset*f*(1-f),run);
}
function returning(c,e,g,forward=remaining(e,c.s,g)){
 if(c.arc||c.pass)return false;
 const reverse=remaining(roads[e.id^1],e.length-c.s,g);
 return forward< -8||reverse>=0&&reverse+14<forward;
}
const estate={length:4.98,width:2.38};
// Inflate the test envelope by the most a corner travels between a point
// on the turn and the nearest sample. Otherwise a kerbside cab can catch
// just a few centimetres of the tail halfway through a return.
const divisions=56,allowance=Math.PI*(lane+hypot(estate.length,estate.width)/2)/divisions;
const sweep={length:estate.length+allowance,width:estate.width+allowance};
function arcIsClear(t,a){
 const fleet=t.city?.fleet;
 if(!fleet||!fleet.some(m=>abs(m.x-a.x)<12&&abs(m.z-a.z)<12))return true;
 for(let i=0;i<=divisions;i++){
  const v=sample(a,a.length*i/divisions);
  if(!clearBay(fleet,sweep,v.x,v.z,v.yaw))return false;
 }
 return true;
}
function pace(c,e,g,t,cars){
 const a=c.arc,next=a?roads[a.id]:exitRoad(e,g),left=e.length-c.s;
 const forward=remaining(e,c.s,g),back=returning(c,e,g,forward);
 let plan,entry=Infinity,limit=c.responding===false?8.91:c.responding===true?19.75+.84*t.city.stars:28+t.city.stars;
 if(c.rest>0)limit=0;
 if(a)limit=min(limit,a.limit);
 else if(back){
  // Brake on the current straight before taking the return lane.
  limit=lane*1.52;
  if(c.speed<=limit+.1){
   // Reserve room for the whole turn. If a parked car would foul the
   // outer sweep, roll on along the straight and try the next spot.
   const arc=corner(e,roads[e.id^1],c.s,true);
   if(arcIsClear(t,arc)){entry=0;plan=arc}
  }
 }else if(!next||sameStreet(e,g)||g.cost[e.to.id]<.5){
  // Don't guess a turn while the player is still on the approach. Keep
  // room for either exit, creeping closer if they stop at the junction.
  const hold=min(trim+1,6.8+g.speed*.9);
  limit=min(limit,follow(left-hold,0));
 }else{
  entry=max(0,left-trim);
  plan=corner(e,next,c.s+entry,false);
  limit=min(limit,sqrt(plan.limit**2+2*brake*entry));
 }
 if(c.pass){
  const {s,run,out,offset}=c.pass,approach=max(0,s-c.s-run-2.7);
  const bend=min(10,1.45*(c.s<s-2.7?run:out)**2/(6*abs(offset)));
  limit=min(limit,sqrt(bend*bend+2*brake*approach));
 }
 const route=a?a.length-a.d+remaining(next,a.end,g):forward;
 const dx=g.p.x-c.x,dz=g.p.z-c.z,u=sin(c.yaw),v=-cos(c.yaw);
 const front=dx*u+dz*v,side=abs(dz*u-dx*v),speed=max(0,g.speed*(g.dx*u+g.dz*v));
 if(!back&&route>=-8){
  // A car stopped at the far pavement can be in the next lane. Do not
  // wait a full extra car length behind a vehicle that is not in the way.
  const staggered=t.city?.city&&side>3.4&&g.speed<1.92;
  const gap=t.driving?(staggered?3.72:5.9)+speed*.2:side>3.2?0:3.8;
  limit=min(limit,follow(route-gap,speed));
 }
 // Leave the junction clear for a car already crossing it. Use arrival
 // order as a stable tie-break when two approaches are the same length.
 for(const other of cars){
  if(other===c)continue;
  const oe=roads[other.road],x=other.x-c.x,z=other.z-c.z;
  if(!a&&!back&&e!==oe&&e.to===oe.to&&!returning(other,oe,g)){
   const theirs=oe.length-other.s;
   if(other.arc||theirs<left||theirs===left&&oe.id<e.id)limit=min(limit,follow(left-trim-2,0));
  }
  const f=x*u+z*v,w=abs(z*u-x*v),dot=cos(c.yaw-other.yaw);
  // Don't swing across a car already coming back down the other lane.
  if(back&&w<9&&f> -6&&f<max(30,other.speed*2.5+6)&&(dot<-.1||other.arc?.id===(e.id^1))){entry=Infinity;limit=0}
  if(e===oe&&(c.pass||other.pass)&&other.s>c.s)limit=min(limit,follow(other.s-c.s-7.2,other.speed));
  else if(f>0&&w<3&&dot>.25)limit=min(limit,follow(f-6.6-other.speed*.2,other.speed*dot));
 }
 if(front>0&&side<(t.driving?2.45:1.85)){
  limit=min(limit,follow(front-(t.driving?5.4:3.55),speed));
 }
 return {limit,entry,plan};
}

// Signed clearance on the estate's two axes, projecting the other body
// onto each. Also used for fading unrelated ambient traffic, never the fleet.
function clearance(p,v,pad,reach){
 const dx=v.x-p.x,dz=v.z-p.z,u=sin(p.yaw),q=cos(p.yaw);
 const a=abs(cos(p.yaw-v.yaw)),b=abs(sin(p.yaw-v.yaw));
 const l=(v.length??4.94)*.5,w=(v.width??2.36)*.5;
 return max((abs(dx*u-dz*q)-2.5-l*a-w*b-pad)/reach,
            (abs(dx*q+dz*u)-1.19-w*a-l*b-pad)/.55);
}
function free(t,cars,c,p){
 if(!onRoad(t.world.district,p))return false;
 if(t.city?.fleet){
  if(!clearBay(t.city.fleet,estate,p.x,p.z,p.yaw))return false;
 }else if(t.motor&&distance(t.motor,p)<7&&clearance(p,t.motor,.15,1)<0)return false;
 if(!t.driving&&distance(t.who,p)<4&&clearance(p,{...t.who,length:.8,width:.8},.18,1)<0)return false;
 return !cars.some(v=>v!==c&&distance(v,p)<6&&clearance(p,v,.18,1)<0&&clearance(v,p,.18,1)<0);
}
function step(c,g,t,cars,h){
 const e=roads[c.road];
 if(!c.arc&&!c.pass&&!returning(c,e,g)){
  if(t.city?.fleet){
   for(const m of t.city.fleet){
    if(m.active||abs(m.x-c.x)>32||abs(m.z-c.z)>32)continue;
    const candidate=bypass(c,e,m);
    if(candidate&&(!c.pass||candidate.s<c.pass.s))c.pass=candidate;
   }
  }else if(!t.driving&&t.motor)c.pass=bypass(c,e,t.motor);
 }
 const {limit,entry,plan}=pace(c,e,g,t,cars);
 const speed=clamp(limit,c.speed-15*h,c.speed+6.4*h),ds=(speed+c.speed)*h*.5;
 if(ds<1e-7){c.speed=0;return}
 let road=e,s=c.s,a=c.arc,d=ds;
 if(a)d+=a.d;
 else if(ds>=entry){a=plan;d-=entry;s+=entry}
 else s+=c.pass?ds*cos(c.yaw-e.yaw):ds;
 if(a&&d>=a.length){road=roads[a.id];s=a.end+d-a.length;a=null}
 const pose=a?sample(a,d):straight(road,s);
 if(c.pass)shift(pose,e,s,c.pass);
 if(!free(t,cars,c,pose)){c.speed=0;return}
 if(a)a.d=d;
 c.x=pose.x;c.z=pose.z;c.yaw+=angle(pose.yaw-c.yaw);c.speed=speed;c.travel+=ds;
 if(c.pass&&s>=c.pass.s+c.pass.out+2.7)c.pass=null;
 c.s=s;c.road=road.id;c.arc=a;
}
// Three estate cars are already out on their rounds in the playable town.
// On each change of duty they keep their lane, turn, wheels and momentum.
// There is no second fleet and no cut or deletion when the stars clear.
function rounds(c){
 if(!c.beat||distance(c,c.beat.p)<44||c.beatEnd<c.travel){
  c.leg=(c.leg||0)+1;
  for(let j=0;j<roads.length;j++){
   const e=roads[(c.leg*23+c.number*11+14+j*5)%roads.length];
   if(e.length<69)continue;
   const p=straight(e,e.length*.5);
   if(distance(p,c)<172)continue;
   c.beat=destination({who:p});c.beatEnd=c.travel+588;break;
  }
 }
 return c.beat;
}
export function moveCars(t,dt){
 const r=t.city;if(!r)return;
 const cars=r.cars??=[];
 if(r.phase==='busted'){for(const c of cars)c.speed=0;return}
 if(!r.city){
  if(!r.stars){cars.length=0;return}
  if(cars.length>r.stars)cars.length=r.stars;
 }else if(!cars.length){
  for(const [x,z,yaw] of [[-6,-310,-PI/2],[-224,-198,-PI/2],[-115,-68,0]]){
   const q=destination({who:{x,z,yaw}}),e=cos(q.road.yaw-yaw)<0?roads[q.road.id^1]:q.road;
   const s=clamp(along(e,{x,z}),trim+1,e.length-trim-1),pose=straight(e,s);
   if(!onRoad(t.world.district,pose))continue;
   cars.push({...pose,s,road:e.id,number:cars.length,arc:null,speed:7.36,travel:0,responding:false});
  }
 }
 const g=r.stars?destination(t):null;
 for(let i=cars.length;i<r.stars;i++)join(t,cars,g);
 if(r.city){
  let responding=cars.filter(v=>v.responding).length;
  if(responding<r.stars)for(const c of [...cars].sort((a,b)=>distance(a,t.who)-distance(b,t.who))){
   if(!c.responding){c.responding=true;c.beat=null;c.rest=0;responding++}
   if(responding>=r.stars)break;
  }
 }
 const n=max(1,Math.ceil(dt*60-1e-6));
 for(let i=0;i<n&&dt>0;i++)for(const c of cars){
  if(r.city){
   if(!r.stars)c.responding=false;
   if(!c.responding||t.driving)c.rest=0;
   else if(c.rest>0)c.rest-=dt/n;
   else if(distance(c,t.who)<9.04&&c.speed<9.8)c.rest=6.75;
  }
  step(c,c.responding===false?rounds(c):g,t,cars,dt/n);
 }
}

export function townCars(scene,ctx){
 const draw=streetFleet(scene,ctx);
 let cars;
 function fade(v){
  let k=1;
  for(const c of cars){
   if(abs(c.x-v.x)>18||abs(c.z-v.z)>18)continue;
   k=min(k,max(0,clearance(c,v,.25,4.5)));
  }
  return k*k*(3-2*k);
 }
 return state=>{
  cars=state.patrol?.cars??(state.take?.city?state.take.cars:[])??[];
  draw(cars,state);
  if(cars.length)state.responseFade=fade;
  else if(state.responseFade===fade)state.responseFade=null;
 };
}
