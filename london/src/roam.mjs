// One running simulation. A till owns its own cash until a second, deliberate
// input transfers each bundle. Neither a cutscene clock nor a map waypoint can
// move the player, complete a shop, set the driver's course or award money.
import {clamp} from './city.mjs';
import {tills,points,atTill,interior,boxPhone} from './metroPlan.mjs';
import {onFoot,reverseLens,stroll} from './pursuit.mjs';
import {moveCars} from './townCars.mjs';
import {endPose} from './legends.mjs';
import {resetFeet} from './stride.mjs';
import {destination,moveDoors,pinID} from './kerb.mjs';
import {arcade,drawToy,showing,stepToy,pocket} from './arcade.mjs';
const {sin,cos,abs,atan2,PI,exp,max,min,hypot,ceil}=Math;
const axis=(a,b)=>atan2(sin(a-b),cos(a-b));
const distance=(p,a)=>hypot(p.x-a.x,p.z-a.z);
const approach=(a,b,v)=>a+clamp(b-a,-v,v);
const cash=n=>'£'+n.toLocaleString('en-GB');
const blank=()=>({stage:'idle',emptied:0,bagged:0,paid:0,atBag:0,alarm:false,age:0,cool:0});
const loose=[1.31,1.98,2.65,3.32];
const drops=[0,1,2,3].map(i=>.128+i*.347+.372*.81);
export const bagCount=s=>drops.filter(n=>n<=s.bagged*1.8+1e-7).length;
export const deskCount=s=>loose.filter(n=>n<=s.emptied*3.6+1e-7).length-bagCount(s);
export const standing={x:-50,z:-317.43,yaw:0,pitch:.045};
export const arrival={x:-18.83,z:-336.9,yaw:.018,pitch:.104};
export const atPhone=t=>t.city?.phase==='idle'&&!t.driving&&!t.who.jump.air&&distance(t.who,boxPhone)<2.75;
const lines=[
 ['Mum', 'Give us three rings when you get home. I won’t pick up.'],
 ['Ash', 'Tape Top of the Pops for us. The blank one’s on the telly.'],
 ['Dad', 'Get off the internet, will you? Your nan’s trying to ring.'],
 ['Jo', 'Meet you by the clock. Save me the crispy bits from the chippy.'],
 ['Dan', 'Bring your memory card. I’ve got a second controller.']
];
export function startRoam(t,where){
 const c=t.city={city:true,stores:t.streetStores??=tills.map(blank),last:-1,inside:-1,phase:'idle',stars:0,heat:0,packs:0,after:0,
  alert:0,elapsed:0,bag:0,caught:0,nearest:Infinity,officers:[],cars:[],score:0,encore:null,alarm:false,aim:-1,focus:0,
  entered:t.time,notice:null,visits:0,toy:arcade(t),thefts:0};
 // This cast exists before the first interaction. Starting a shop does not
 // put anybody on a spawn mark or set their orientation along an exit.
 const district=t.world.district;
 for(const [x,z,facing] of [[-88.8,-319.35,-1],[-330,-207.1,-1],[-196,-419.57,-1],[-203,-101.86,-1],[-154,-300.43,1],[-79,-188.42,1]]){
  if(!district.valid(x,z,.42))continue;
  c.officers.push({id:c.officers.length,x,z,y:district.ground(x,z),speed:1.2,yaw:facing*PI/2,
   visible:true,next:0,path:[],responding:false,beat:{x:x+facing*10,z},by:t.time+16});
 }
 Object.assign(t.who,{inCity:true,carry:true,grab:99,packBeat:null,asking:0,packing:0,toy:c.toy});
 if(where==='roamSquare')t.weather=4;
 if(where==='roam')t.weather=2;
 if(where==='roamBridge')t.weather=0;
 if(where==='roamDrive')t.weather=0;
 t.wallet??=0;t.townVisits??=new Set();
 c.pin=where==='roam'||where==='roamSquare'?-1:3;
}
function shut(s,delay){
 s.stage='spent';s.alarm=false;s.emptied=s.bagged=1;s.cool=delay;
}
function endIncident(t){
 const c=t.city;
 for(const s of c.stores){if(s.stage!=='idle'&&s.stage!=='spent')shut(s,52);s.alarm=false;s.atBag=0}
 for(const a of c.officers)Object.assign(a,{contact:false,encore:null,responding:false,next:0,path:[],beat:null});
 for(const car of c.cars){car.responding=false;car.rest=0}
 Object.assign(c,{phase:'idle',bag:0,stars:0,heat:0,alarm:false,packs:0,score:0,after:0,elapsed:0,caught:0,nearest:Infinity,
  last:-1,encore:null,closeSide:null,closeUp:false,heroBeat:null,arrest:null,alert:0,visits:0,cooling:false,thefts:0});
}
export function leaveRoam(t){
 if(!t.city)return;
 endIncident(t);if(t.weather===4)t.weather=2;
 Object.assign(t.who,{inCity:false,carry:false,packBeat:null,asking:0,packing:0,grab:99,toy:null});
 t.city=null;
}
export function markPlace(t,i){
 const c=t.city;if(!c)return;
 c.pin=c.pin===i?-1:i;
 const p=destination(c,c.pin);
 if(!p){c.pin=-1;t.onMessage('Pin cleared');return}
 t.onMessage('Pinned · '+(p.name||'Your car'));t.onAction('stamp');
}
export function turnBack(t){
 const c=t.city;if(!c||t.driving||t.photo||c.phase==='busted')return;
 endPose(t);const p=t.who,s=tills[interior(p.x,p.z)];
 const want=s?atan2(s.x-p.x,p.z-s.z-s.dir*1.78):t.yaw+PI;
 t.yaw+=axis(want,t.yaw);t.pitch=-.077;t.lookLag=.79;p.yaw=t.yaw;
 c.focus=0;t.motion.arm=12;t.world.lens.reset=true;
}
export function cityPrompt(t){
 const c=t.city;if(c.phase==='busted')return 'Back to free roam';
 if(t.driving||t.photo)return '';
 if(atPhone(t))return t.time<c.until?'Next message':'Answer phone';
 const i=atTill(t.who),s=c.stores[i];if(!s)return '';
 if(s.stage==='idle')return !c.toy.out?'Draw blaster':showing(t)?'Hold up shop':'';
 if(s.stage==='empty')return '';
 if(s.stage==='spent'||s.paid===4)return '';
 return atTill(t.who,true)===i?s.stage==='bagging'?'Bagging cash…':'Hold to bag cash':'';
}
function setStars(t,value){
 const c=t.city,old=c.stars;
 c.score=clamp(value,0,3);c.heat=c.stars=ceil(c.score);
 if(c.stars>old){c.alert=c.elapsed;if(old)t.onAction('radio')}
}
// First use of a kerbside car is an incident in its own right. Exiting and
// re-entering it neither erases a pursuit nor creates another one.
export function changeRide(t){
 const m=t.motor,c=t.city;
 if(m.kind)m.doorAt=t.time;
 if(!m.active){t.onMessage('Back on foot');return}
 pocket(t,true);c.focus=0;
 if(c.pin===pinID(m))c.pin=-1;
 if(m.taken){t.onMessage('');return}
 m.taken=true;c.thefts++;c.phase='run';c.notice=null;c.stolenAt=c.elapsed;
 setStars(t,max(2,c.stars+1));t.onAction('ignition');t.onMessage(m.name+' stolen');
}
function popSeven(t){
 const c=t.city;t.onAction('bonus');
 if(c.phase==='run'){
  setStars(t,max(0,c.score-1));t.onMessage('Gold 7  ·  −1 star');
 }else{
  t.wallet+=100;t.onMessage('Gold 7  ·  +£100');
 }
}
export function cityAction(t){
 const c=t.city,p=t.who;endPose(t);
 if(c.phase==='busted'){
  if(c.after<.62)return;
  endIncident(t);t.stop();t.first=false;resetFeet(t);p.grab=99;p.carry=true;t.world.lens.reset=true;
  t.onMessage('Free roam · '+cash(t.wallet)+' in wallet');return;
 }
 if(t.driving)return;
 if(atPhone(t)){
  const i=t.jubileeMessage??0;t.jubileeMessage=(i+1)%lines.length;
  [c.caller,c.message]=lines[i];c.until=t.time+6.7;c.nextBell=t.time+21;
  t.onAction('handset');return;
 }
 const i=atTill(p),s=c.stores[i];if(!s)return;
 if(s.stage==='idle'){
  // Raising a toy and making a demand are separate player decisions.
  if(!c.toy.out)return drawToy(t);
  if(!showing(t))return;
  c.last=i;c.visits++;c.phase='run';c.alarm=true;c.notice=null;c.pin=c.pin===i?-1:c.pin;
  s.stage='empty';s.alarm=true;s.age=0;s.emptied=0;s.bagged=0;
  c.started=c.elapsed;c.releaseAt=null;setStars(t,c.visits>1?3:max(c.score,1));
  t.onAction('alarm');t.onMessage('');
 }else if(s.stage==='ready'&&atTill(p,true)===i){
  // Keep this a new press: continuing to hold the demand cannot collect cash.
  if(!t.keys.has('KeyE')){t.onMessage('Hold E or press and hold the cash button');return}
  s.stage='bagging';c.last=i;c.alarm=true;s.alarm=true;c.releaseAt=null;
  t.onAction('paper');
 }else return;
 // Turn the actor's shoulders, not the controls or the camera. The player
 // can continue walking, look at the door or leave at any point.
 if(p.speed<.42)p.yaw=atan2(tills[i].x-p.x,p.z-tills[i].z+tills[i].dir*7.1);
}
function registers(t,dt){
 const c=t.city,p=t.who;let hands=0,asking=0,beat=null;
 c.inside=interior(p.x,p.z);c.alarm=false;
 for(const [i,s] of c.stores.entries()){
  if(s.stage==='idle')continue;
  s.age+=dt;
  if(s.stage==='spent'){
   s.cool-=dt;if(s.cool<=0&&c.inside!==i){Object.assign(s,blank());continue}
  }
  if(s.stage==='empty'){
   const before=s.emptied*3.6;s.emptied=clamp(s.emptied+dt/3.6);
   if(c.inside===i){
    asking=clamp(s.age*5.7)*clamp((1.39-s.age)*1.83)*clamp(1.2-p.speed*.32);
    if(before<.39&&s.emptied*3.6>=.39)t.onAction('drawer');
    if(loose.some(n=>n>before&&n<=s.emptied*3.6))t.onAction('paper');
   }
   if(s.emptied>1-1e-7){s.emptied=1;s.stage='ready';if(c.inside===i)t.onAction('stamp')}
  }
  if(s.stage==='bagging'){
   // Once the fourth bundle has landed, zipping up is a finish animation,
   // not an extra hold requirement or a prompt to bag an empty counter.
   if(s.paid<4&&(!t.keys.has('KeyE')||t.driving||atTill(p,true)!==i||c.phase!=='run'))s.stage='ready';
   else{
    s.bagged=clamp(s.bagged+dt/1.8);
    const n=bagCount(s);
    if(n>s.paid){
     c.bag+=(n-s.paid)*tills[i].total/4;c.packs+=n-s.paid;s.paid=n;
     t.onAction('bundle');setStars(t,max(c.score,n>=4?3:2));
    }
    if(s.bagged>1-1e-7){
     s.stage='spent';s.bagged=1;s.cool=84;c.releaseAt=c.elapsed;
     t.townVisits.add(i);t.onAction('snatch');
    }
   }
  }
  if(s.alarm&&s.age>17)s.alarm=false;
  if(s.alarm)c.alarm=true;
  s.atBag=approach(s.atBag,s.stage==='bagging'?1:0,dt/.227);
  if(c.inside===i){hands=max(hands,s.atBag);if(s.atBag>0)beat=.545+1.8*s.bagged}
 }
 p.packBeat=beat;p.packing=hands;p.asking=asking;
 const wear=hands<.29&&c.phase!=='busted';
 p.grab=wear&&!p.carry?.248:min(99,p.grab+dt);p.carry=wear;
}
function onDuty(t){
 const c=t.city,p=t.who;
 const order=[...c.officers].sort((a,b)=>(distance(a,p)-(a.responding?13:0))-(distance(b,p)-(b.responding?13:0)));
 for(let i=0;i<order.length;i++){
  const a=order[i],on=i<c.stars&&distance(p,a)<127;
  if(a.responding!==on)Object.assign(a,{responding:on,path:[],next:0,beat:null,contact:false});
 }
}
function busted(t,close){
 const c=t.city,p=t.who;c.lost=c.bag;c.bag=0;c.phase='busted';c.after=0;c.arrest=close;c.alarm=false;c.focus=0;
 c.closeUp=false;c.heroBeat=null;c.notice=null;pocket(t,true);
 for(const s of c.stores){if(s.alarm||s.stage==='ready'||s.stage==='empty'||s.stage==='bagging'){shut(s,56);s.atBag=0}}
 for(const a of c.officers){a.speed=0;a.yaw=atan2(p.x-a.x,a.z-p.z);a.encore=null}
 for(const a of c.cars)a.speed=0;
 if(t.driving)Object.assign(t.motor,{speed:0,gear:0,steer:0,rpm:900,throttle:0,handbrake:false,braking:true});
 else if(close)p.yaw=atan2(close.x-p.x,p.z-close.z);
 t.stop();t.first=false;t.vx=t.vz=t.moving=p.speed=p.asking=p.packing=0;p.carry=false;p.packBeat=null;
 t.onMessage('');t.onAction('arrest');t.world.lens.reset=true;
}
function pursue(t,dt){
 const c=t.city,p=t.who;c.elapsed+=dt;
 onDuty(t);moveCars(t,dt);
 const encore=c.encore!=null&&c.elapsed-c.encore<1.84&&!t.driving;
 c.heroBeat=encore?(c.elapsed-c.encore)*1.56:null;
 if(!encore||p.speed>1.1||t.first||p.jump.air||t.lookLag>.4)c.closeUp=false;
 c.nearest=Infinity;let close=null,touched=false;
 for(const a of c.officers){
  if(!a.responding){stroll(t,a,dt);continue}
  a.encore=encore&&distance(a,p)<19?c.heroBeat:null;
  if(a.encore!=null){
   a.speed=a.next=0;a.fan=!['queen','local','charlie'].includes(c.celeb);
   a.yaw+=axis(atan2(p.x-a.x,a.z-p.z),a.yaw)*(1-exp(-dt*12));
  }else if(t.driving&&distance(a,p)<3.21){a.speed=0;a.next=0;a.contact=false}
  else onFoot(t,a,dt);
  const dist=distance(a,p);if(dist<c.nearest){c.nearest=dist;close=a}
  if(!encore&&a.contact&&!t.driving&&dist<1.44)touched=true;
 }
 if(c.closeUp&&close)p.yaw+=axis(atan2(close.x-p.x,p.z-close.z),p.yaw)*(1-exp(-dt*13));
 c.roadGap=Infinity;for(const car of c.cars)if(car.responding)c.roadGap=min(c.roadGap,distance(p,car));
 if(t.driving)touched=p.speed<1.92&&(c.roadGap<9.43||c.nearest<3.57);
 const before=c.caught;c.caught=clamp(c.caught+(touched?dt/(t.driving?2.03:1.13):-dt*1.53));
 if(!before&&c.caught>0)t.onAction('grabbed');
 if(c.caught>=1&&!p.jump.air){busted(t,close);return}
 // The arcade meter is continuous: a partial bag, a second shop, stopping
 // and changing vehicle mid-chase all feed the same unbanked balance.
 const space=min((c.nearest-9.5)/18,(c.roadGap-(t.driving?15:8.65))/(t.driving?22:14));
 const movingAway=!c.thefts||c.elapsed-c.stolenAt>2.15&&(!t.driving||p.speed>1.9);
 c.cooling=c.inside<0&&!touched&&space>0&&movingAway;
 if(c.cooling)setStars(t,c.score-dt*(.076+.144*clamp(space)));
 else if(c.inside<0&&space<-.23)c.score=min(c.stars,c.score+dt*.071);
 if(c.stars===0){
  const total=c.bag;t.wallet+=total;c.notice={value:total,at:t.time};
  t.onAction('bonus');t.onMessage('');endIncident(t);
 }
}
export function advanceCity(t,dt){
 const c=t.city;if(!c)return;
 moveDoors(t);
 if(c.phase==='busted'){c.after+=dt;return}
 registers(t,dt);stepToy(t,dt,popSeven);
 if(c.phase==='run')pursue(t,dt);
 else{moveCars(t,dt);for(const a of c.officers)stroll(t,a,dt)}
 const p=t.who,s=tills[c.inside],depth=s?(s.z-p.z)*s.dir:0;
 if(c.phase==='idle'&&!t.driving&&distance(p,boxPhone)<8.7&&t.time>=(c.nextBell||0)){
  c.nextBell=t.time+10.7;t.onAction('ringing');
 }
 if(c.pin>=0){
  const at=destination(c,c.pin);
  if(!at||distance(p,at)<(c.pin<4?3:c.pin>=points.length?5:7.2))c.pin=-1;
 }
 // Continuous over-the-shoulder focus, released by looking, turning, jumping
 // or moving back. Never force the player to face the door after collection.
 const side=s?(p.x-s.x)*s.dir:0;
 if(!s||c.focus<.05)c.shoulder=side>.41?-1:1;
 else if(side>.62)c.shoulder=-1;else if(side<.11)c.shoulder=1;
 const front=s&&cos(t.yaw)*s.dir>.73;
 const w=front&&!t.first&&!t.lookLag&&!p.jump.air&&!t.driving&&c.phase!=='busted'?clamp((depth-1.62)/2.32):0;
 c.focus+=(w-c.focus)*(1-exp(-dt*8));
 if(!s||t.first||t.photo||t.driving)c.focus=0;
}
export function cityLens(t,camera,ratio){
 const c=t.city,p=t.who;if(!c||t.photo||t.selfie)return;
 const back=t.keys.has('KeyQ')&&c.phase!=='busted';
 if(t.driving){
  if(!back&&c.phase!=='busted')return;
  const m=t.motor,s=sin(m.yaw),q=cos(m.yaw),side=c.phase==='busted'?2.88:.21;
  camera.position.set(m.x+6*s+side*q,2.15,m.z-6*q+side*s);
  camera.lookAt(m.x-1.25*s,1.06,m.z+1.25*q);camera.fov=ratio<1?72:52;
 }else if(c.phase==='busted'||c.closeUp||back&&c.phase==='run')reverseLens(t,camera,ratio);
 else if(c.focus>.009&&c.inside>=0){
  const a=tills[c.inside],w=c.focus,k=a.dir;
  const u=(p.x-a.x)*k,depth=(a.z-p.z)*k,portrait=clamp((1.13-ratio)*1.43);
  const arm=c.shoulder||1;
  const side=arm*clamp(1.72+u*arm*.25,1.25,1.973),base=min(depth-.78,5.18)-.54*portrait;
  const x=a.x+k*side,z=a.z-k*base,h=1.99+.06*portrait;
  const yaw=atan2(a.x+k*.143-x,z-a.z+7.27*k),pitch=atan2(1.281-h,hypot(side-.143,7.27-base));
  const cpos=camera.position;
  cpos.x+=(x-cpos.x)*w;cpos.z+=(z-cpos.z)*w;cpos.y+=(h-cpos.y)*w;
  const before=-camera.rotation.y;
  camera.rotation.set(camera.rotation.x+(pitch-camera.rotation.x)*w,-(before+w*axis(yaw,before)),camera.rotation.z*(1-w),'YXZ');
  camera.fov+=(37.4+portrait*41.4-camera.fov)*w;
  // Keep the actor visible from either shoulder. The counter never decides
  // whether a third-person player should disappear.
 }else return;
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
