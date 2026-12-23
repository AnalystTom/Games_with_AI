// The getaway cab waits in a separate lay-by on the plaza side. Vehicle,
// passenger door, kerb camera and character all sample this same curve.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';
import {clamp} from './city.mjs';
const {PI,sin,cos,min,max,atan2}=Math;
export const cabStop=[-43.6,7.075];
const open=.34,board=.75,leave=1.01,park=3.475,exit=3.856,release=4.47;
const arrival={x:-21.74,z:14.228,yaw:-.782,pitch:.044};
const ease=u=>{const a=clamp(u);return a*a*(3-2*a)};
const swing=(time,t0,t1)=>ease((time-t0)/(t1-t0));
export function pictureCar(r){
 if(!r||r.phase==='busted')return null;
 const time=r.phase==='won'?r.after:0;
 if(time>=7.84)return null;
 const t=clamp((time-leave)/(park-leave)),s=max(0,time-4.92);
 const d=22.75*(.5-.5*cos(PI*t))+1.625*s*s;
 const b=.055,arc=.525,len=13.95,rad=b+arc*clamp(d/len);
 const x=cabStop[0]+(sin(rad)-sin(b))*len/arc+max(0,d-len)*cos(rad);
 const z=cabStop[1]+(cos(b)-cos(rad))*len/arc+max(0,d-len)*sin(rad);
 const door=swing(time,.036,open)*(1-swing(time,board-.048,leave-.054))+swing(time,park,exit)*(1-swing(time,release-.26,release+.051));
 return {x,z,rad,y:-.066,yaw:PI/2+rad,d,door,speed:22.75*PI*.5/(park-leave)*sin(PI*t)+3.25*s,fade:1-clamp((time-6.94)/.89)};
}
function beside(v,u,out){return [v.x+u*cos(v.rad)+out*sin(v.rad),v.z+u*sin(v.rad)-out*cos(v.rad)]}
export function dispatch(t,dt){
 const r=t.take,p=t.who,a=r.after;
 if(r.arrived)return false;
 if(a>=release){r.arrived=true;t.place(arrival);p.carry=false;return false}
 const car=pictureCar(r),[dx,dz]=beside(car,-.565,.871);
 if(a>=board&&a<exit){
  if(!r.seated){t.onAction('carDoor');r.seated=true}
  p.carry=false;p.visible=false;p.speed=0;p.x=car.x;p.z=car.z;
  return true;
 }
 const [kx,kz]=beside(car,-.58,1.645),enter=a<board;
 const f=enter?swing(a,0,.536):swing(a,exit,exit+.238),g=enter?swing(a,.486,board):swing(a,exit+.155,release);
 const fromX=enter?r.pickup.x:dx,fromZ=enter?r.pickup.z:dz;
 const X=enter?dx:arrival.x,Z=enter?dz:arrival.z;
 const x=(fromX*(1-f)+kx*f)*(1-g)+X*g,z=(fromZ*(1-f)+kz*f)*(1-g)+Z*g;
 p.speed=min(4.51,Math.hypot(x-p.x,z-p.z)/max(.002,dt));
 const yaw=atan2((kx-fromX)*(1-g)+(X-kx)*g,(fromZ-kz)*(1-g)+(kz-Z)*g);
 p.yaw=enter?yaw:yaw+atan2(sin(arrival.yaw-yaw),cos(arrival.yaw-yaw))*swing(a,release-.24,release);
 p.x=x;p.z=z;p.visible=true;p.y=.041+(enter?g:1-f)*.112;p.jump.ground=.02;
 t.step+=p.speed*dt*4.52;
 if(!enter&&!r.exiting){t.onAction('carDoor');r.exiting=true}
 return true;
}
export function crane(t,camera,ratio){
 const r=t.take,a=r.after,v=pictureCar(r);
 if(!v||r.arrived)return false;
 const p=t.who;p.visible=a<board||a>=exit;
 const wide=ratio<1?29:0;
 if(t.world.reduced){
  // Two locked-off angles rather than a whip-pan.
  if(a<2.22){camera.position.set(-49.73,3.18,-.94);camera.lookAt(-39.85,1.02,7.04)}
  else{camera.position.set(-31,4.55,6.24);camera.lookAt(-22.83,1.12,16.07)}
  camera.fov=59+wide;
 }else{
  const moving=swing(a,.68,1.93),stop=swing(a,2.63,3.657);
  const [x,z]=beside(v,1.69-6.89*moving+6.39*stop,4.516-.87*moving+.596*stop);
  camera.position.set(x,1.52+1.601*moving-1.27*stop,z);
  const [tx,tz]=beside(v,-.173+.376*moving-.566*stop,.684-.684*moving+1.126*stop);
  camera.lookAt(tx,1.01+.301*moving-.355*stop,tz);camera.fov=40+wide+11.36*moving-7.41*stop;
 }
 return true;
}
export function doorLeaf(scene){
 // A separate working rear-hinged passenger door. The deep, dark reveal
 // covers the fleet's fixed panel only for the two instants of boarding.
 const body=new T.Group(),hinge=new T.Group(),inset=new T.Group();body.add(hinge,inset);scene.add(body);
 const box=new T.BoxGeometry(),parts=[];
 const finish=new LitSurface({color:0x141920,metalness:.32,roughness:.31,emissive:0x070a0c});
 const chrome=new LitSurface({color:0xdce0df,roughness:.27,metalness:.48,emissive:0x232830});
 const cavity=new T.MeshBasicMaterial({color:0x080c10}),window=new T.MeshBasicMaterial({color:0x27374a,transparent:true,opacity:.57});
 const light=new T.MeshBasicMaterial({color:0xffda94});
 const piece=(parent,mat,x,y,z,w,h,d)=>{const b=new T.Mesh(box,mat);b.scale.set(w,h,d);b.position.set(x,y,z);parent.add(b);parts.push(b);return b};
 hinge.position.set(-1.174,0,-.983);
 piece(inset,cavity,-.576,.903,-.997,1.19,1.39,.068);piece(inset,light,-.576,.212,-1.054,1.13,.031,.029);
 piece(inset,cavity,-.576,1.48,-.926,1.19,.477,.065);
 piece(hinge,finish,.59,.653,0,1.18,.835,.087);piece(hinge,chrome,.59,1.042,.001,1.165,.046,.108);
 piece(hinge,finish,.59,1.691,.058,1.18,.082,.065);piece(hinge,window,.579,1.367,.024,1.111,.642,.027);
 for(const u of [.031,1.144])piece(hinge,finish,u,1.364,.032,.061,.656,.064).rotation.x=.096;
 piece(hinge,chrome,.953,.929,-.076,.167,.052,.065);piece(hinge,chrome,.94,.908,.072,.178,.039,.054);
 piece(hinge,cavity,.583,.695,.054,.941,.334,.041);piece(hinge,light,.98,.413,.054,.147,.058,.038);
 body.name='Black cab · passenger door';body.visible=false;
 return v=>{body.visible=!!v&&v.door>.001;if(!body.visible)return;body.position.set(v.x,v.y,v.z);body.rotation.y=-v.rad;hinge.rotation.y=v.door*1.185};
}
