// The feet, the view and the controller run on separate clocks. Short input
// windows are measured in seconds, not in frames or requestAnimationFrame calls.
import {clamp} from './city.mjs';
import {inBody} from './kerb.mjs';
import {surface,cabStop,markJump,jumpWindow} from './caper.mjs';
const {abs,min,max,sin,cos,exp,hypot}=Math;
export const COYOTE=.117,QUEUE=.158,GRAVITY=18.75,PUSH=6.385;
export const canJump=t=>t.city?.phase!=='busted'&&!t.driving&&!t.crystal&&!t.lost&&!t.riding&&!t.boating&&!t.photo&&!t.passage&&t.take?.phase!=='lift'&&t.take?.phase!=='busted'&&!(t.take?.phase==='won'&&!t.take.arrived);
export function resetFeet(t){
 const p=t.who;
 p.jump={air:false,ground:p.y,age:99,land:99,vy:0,impact:0,grace:0,queued:0,off:0};
 t.motion={hold:0,trauma:0,scroll:0,focus:0,lead:0,sway:0,height:p.y,arm:99,flash:false,cooldown:0,stamp:0};
}
export function queueJump(t){
 if(!canJump(t))return;
 const j=t.who.jump;j.queued=QUEUE;
 // Honour the *whole* lit interval. Reserve the first 60–90 ms for a
 // buffered plant, so a very fast response still clears the far edge.
 j.plant=!!t.jumpCue;
}
export function room(t,x,z){
 if(t.lost)return 0;
 const d=t.world.district;
 if(t.area==='old'){
  if(x>-64.1&&x< -50.9&&z< -47.45&&z>-57.75)return .022;
  if(t.take){const top=surface(x,z,.061);if(top)return top;}
 }
 return d.ground(x,z);
}
export function lowObstacle(t,x,z){
 const m=t.motor;
 if(t.city){
  for(const car of t.city.fleet)if(!car.active&&inBody(car,x,z))return true;
 }else if(m&&!m.active&&(!t.take||t.take.phase==='find')&&!t.riding&&inBody(m,x,z))return true;
 if(t.take&&t.area==='old'){
  const p=t.who;
  if(surface(x,z,.062)>p.y+.207)return true;
  if(t.take.phase!=='won'&&t.take.phase!=='busted'&&abs(x-cabStop[0])<2.39&&abs(z-cabStop[1])<1.08)return true;
 }
 return false;
}
function push(t,j,automatic=false){
 j.launchY=t.who.y;j.leap=true;j.vault=automatic;
 if(t.take?.phase==='run')markJump(t,automatic);
 j.vy=PUSH;j.air=true;j.age=0;j.land=99;j.queued=0;j.grace=0;j.off=0;
 t.onAction('jump');
}
function land(t,j,power){
 const m=t.motion;
 j.air=false;j.age=99;j.vy=0;j.grace=0;j.off=0;
 // Routine hops sound much lighter than a full-speed landing or a drop
 // from a platform. Reserve the contrast frame for the latter two.
 const drop=Math.max(0,(j.launchY??j.ground)-j.ground);
 const running=t.take?.phase==='run'&&!j.vault&&hypot(t.vx,t.vz)>4.5;
 j.land=0;j.impact=clamp((power-1.74)*.073+drop*.594+(running&&j.leap?.406:0));
 j.leap=false;
 if(j.impact<=.062)return;
 t.onAction('touchdown');m.stamp++;
 m.contact={x:t.who.x,y:j.ground,z:t.who.z,at:t.time,strength:j.impact,vx:t.vx,vz:t.vz};
 if(!t.world.reduced){
  m.trauma=Math.min(1,m.trauma+.925*j.impact);
  if(j.impact>.56)m.hold=.026+.021*j.impact;
  // One contrast accent, at most once a second. No cycling light or white-out.
  if(j.impact>.69&&m.cooldown<=0){m.flash=true;m.cooldown=1.12}
 }
}
// Run after each horizontal substep. Walking down a staircase follows the
// tread; walking off a loading stage leaves gravity, not a height lerp, in charge.
export function feet(t,dt){
 const p=t.who,j=p.jump,ground=room(t,p.x,p.z);
 j.ground=ground;j.land+=dt;
 if(t.crystal||t.lost){p.y+=(ground-p.y)*(1-exp(-dt*32));return}
 if(!j.air&&p.y-ground>.224){j.air=true;j.vy=0;j.age=0;j.grace=COYOTE;j.off=1;j.land=99;j.launchY=p.y;j.leap=false}
 if(j.queued>0&&(!j.air||j.grace>0)){
  const a=j.plant&&j.queued>.046&&jumpWindow(t);
  if(!a||a.sec<(a.i?.563:.605))push(t,j);
 }
 if(t.take?.phase==='run'&&(!j.air||j.off)&&!t.take.scramble){
  // A late press costs cash and momentum, not a softlock at the barrier.
  // Vault the lip with a shorter stride. No input means no movement.
  const a=jumpWindow(t);
  const up=surface(p.x+t.vx*.143,p.z+t.vz*.143,.062)-p.y;
  if(a&&a.sec<.129||up>.209&&hypot(t.vx,t.vz)>.68){
   t.take.fly=-1;t.take.scramble=.965;push(t,j,true);
  }
 }
 if(j.air){
   j.age+=dt;j.grace=max(0,j.grace-dt);
   p.y+=dt*(j.vy-GRAVITY*dt*.5);j.vy-=dt*GRAVITY;
   if(p.y<=ground&&j.vy<0){
     p.y=ground;land(t,j,-j.vy);
     if(j.queued>0)push(t,j);
   }
 }else if(t.take&&abs(ground-p.y)<.219)p.y=ground;
 else p.y+=(ground-p.y)*(1-exp(-dt*(t.onLanding?83:30)));
 j.queued=max(0,j.queued-dt);
}
// Hitstop applies only to locomotion. The race clock continues, and buffered
// input survives the stop. Neither an open menu nor photo mode advances it.
export function recover(t,seconds){
 const m=t.motion;
 if(t.world.reduced){m.hold=m.trauma=0;m.flash=false}
 const held=min(m.hold,seconds);m.hold=max(0,m.hold-held);
 m.cooldown=max(0,m.cooldown-seconds);m.trauma*=exp(-seconds*7.35);
 t.poseDt=seconds-held;return t.poseDt;
}
export function track(t,dt){
 const p=t.who,m=t.motion,j=p.jump;
 const side=cos(t.yaw)*t.vx+sin(t.yaw)*t.vz,forward=sin(t.yaw)*t.vx-cos(t.yaw)*t.vz;
 const s=1-exp(-dt*5.74),steady=t.world.reduced||t.lookLag>.2;
 const run=clamp((p.speed-1.67)/5.1);
 m.scroll+=(run-m.scroll)*(1-exp(-dt*(run>m.scroll?3.73:5.69)));
 m.sway+=((steady?0:clamp(side*.057,-.359,.359))-m.sway)*s;
 m.lead+=((t.world.reduced?0:clamp(forward*.117,-.52,.82))-m.lead)*s;
 const anchor=j.launchY??j.ground;
 const h=j.air?anchor+(p.y-anchor)*(t.world.reduced?.15:.253):p.y;
 m.height+=(h-m.height)*(1-exp(-dt*(j.air?9.3:16.5)));
 m.height=clamp(m.height,p.y-.914,p.y+.48);
 // An arm shortens immediately on obstruction but expands over several ticks.
 m.arm=min(12,m.arm+dt*(2.12+2.46*max(0,4.65-m.arm)));
}
export function shoulder(t,ratio,distance,fp,pitch,viewY){
 const p=t.who,m=t.motion,first=fp?1:0;
 let offset=0,tilt=0,high=viewY;
 if(!t.photo&&!t.onLanding&&!t.crystal&&!t.lost){
  high+=(m.height-p.y)*(first?.44:.87);
  if(!fp){
   const shop=t.area==='old'&&p.x>-64.22&&p.x< -50.68?clamp((-p.z-45.13)/2.74):0;
   // Look ahead into a run without closing the camera all the way to the
   // protagonist. Inside, frame from the shoulder rather than behind a shelf.
   distance+=(.47*m.scroll-.37*m.lead)*(1.-shop)-shop*1.47;
   high+=.232*m.scroll+.182*m.lead-.106*shop;
   pitch+=.022*m.scroll+.011*m.lead-.053*shop;
   offset=m.sway*1.37;
  }
  if(!t.world.reduced){
   const q=m.trauma*m.trauma*(first?.58:1),now=t.time*57;
   high+=q*(.072*sin(now*1.61)-.134);pitch+=q*(.019*cos(now*1.13)-.016);
   tilt=q*.021*sin(now*1.781)+m.sway*.018;
  }
 }
 return {distance,offset,pitch,high,tilt};
}
