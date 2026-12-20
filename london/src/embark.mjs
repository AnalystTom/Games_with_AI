// Pier 07. The mooring, the chip of yellow paint on the dock edge and the
// actor meet at the same point in the live take and in a replay. The film
// director has no separate motion path or positions for either of them.
import {clamp} from './city.mjs';
const {hypot,sin,PI,atan2}=Math;
const ease=x=>{const t=clamp(x);return t*t*(3-2*t)};
const mix=(a,b,k)=>a+(b-a)*k;
const edge=285.37,side=60.475,seat=282.745,hop=.562;
export function stepAboard(p){
 const run=Math.max(.098,hypot(p.x-edge,p.z-side)/6.15),land=run+hop;
 return {x:p.x,z:p.z,run,land,release:land+.185,end:land+1.346,face:atan2(edge-p.x,p.z-side)};
}
export function unmoor(l,b,time){
 // Translate away from the rubbing strip before swinging the stern round.
 // The controlled launch always begins at rest on the same fairway mark.
 const t=ease((time-b.release)/(b.end-b.release));
 l.x=283.08-2.96*t*(2-t);l.z=60;l.yaw=-1.486*t*t;
 l.roll=.044*sin(PI*t)-.069*Math.max(0,1-Math.abs(time-b.land)/.25);
}
export function boardingPose(t){
 const b=t.boardFrom,time=t.intro;
 if(!b||time>b.release||t.mode!=='run')return null;
 const a=clamp(time/b.run),u=clamp((time-b.run)/hop),settle=ease((time-b.land+.052)/.232);
 const high=.628*4*u*(1-u);
 return {x:mix(mix(b.x,edge,a),seat,u),z:mix(b.z,side,a),y:-7.53-.12*u+high,
  yaw:mix(b.face,-PI/2,ease((a-.74)/.26))*(1-ease((u-.32)/.66)),
  speed:mix(hypot(b.x-edge,b.z-side)/b.run,4.7,u)*(1-settle),grab:99,
  jump:{ground:-7.53-.12*u,air:u>0&&u<1,age:Math.max(0,time-b.run),vy:4*.628*(1-2*u)/hop,land:u===1?time-b.land:99,impact:.36},settle};
}
export function boardingLens(t,camera,fov,ratio){
 const b=t.boardFrom,time=t.intro;
 if(!b||time>=b.end||t.mode!=='run')return fov;
 const portrait=clamp((1.35-ratio)*1.334);
 const from=camera.quaternion.clone(),p=camera.position.clone(),jump=ease((time-b.run+.267)/.94);
 const f=t.world.reduced?0:ease((time-b.land-.06)/(b.end-b.land-.06));
 const follow=t.world.reduced?0:ease(time/(b.land+.14));
 camera.position.set(287.1-1.724*follow,-4.73+.501*portrait,66.16+1.63*portrait-.51*follow);
 camera.lookAt(t.world.reduced?284:mix(286.63,283.31,jump),-6.57,60.348);
 camera.position.lerp(p,f);camera.quaternion.slerp(from,f);
 return mix(49+19*portrait-4*follow,fov,f);
}
// Give the launch time to settle at the berth, then wind up, let go and
// gather the can. The catcher's original animation uses .16–.711 as the arc.
export const letGo=.754,received=1.496;
export function exchange(age){
 if(age<0)return -1;
 if(age<letGo)return .16*clamp((age-.375)/(letGo-.375));
 if(age<received)return .16+.551*(age-letGo)/(received-letGo);
 return .711+age-received;
}
export function catchLens(t,camera,fov,ratio){
 const sec=t.delivered;
 if(sec<0||sec>=2.91||t.mode!=='finish')return fov;
 // Match cut on the flying reel, not an interpolated dive through the rail.
 const portrait=clamp(1.44-ratio),short=sec>=1.238&&!t.world.reduced;
 if(short){
  const u=ease((sec-1.238)/1.74);
  camera.position.set(268.591+u*1.317,-5.905-.114*u,-371.12-.871*u+portrait*.839);
  camera.lookAt(272.539+.238*u,-5.557,-374.092);return 37.5+u*2.3+portrait*6.92;
 }
 const move=t.world.reduced?1:ease((sec-.038)/.743);
 camera.position.set(268.264+1.371*move,-4.917-1.21*move,-361.216-6.242*move+portrait*2.54);
 camera.lookAt(269.384+.508*move,-6.406+.385*move,-373.754);return 43.55-4.76*move+portrait*22;
}
