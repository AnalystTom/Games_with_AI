// Persistent vehicles in the joined city. A car owns its pose and livery;
// the controls follow the player, not a mesh that jumps between parking bays.
import {points} from './metroPlan.mjs';
const {abs,cos,sin,hypot,PI}=Math;
const profiles={
 cab:{name:'Black cab',width:1.87,length:4.60,tyre:.354,top:24,power:.93,rack:1.17,voice:.77},
 hatch:{name:'Hot hatch',width:1.78,length:4.05,tyre:.316,top:31,power:1.23,rack:1.02,voice:1.22},
 van:{name:'Panel van',width:1.94,length:4.75,tyre:.367,top:22,power:.84,rack:.84,voice:.65}
};
// Share the seat rail between the coachbuilder and the live character rig:
// distance aft of the centre, hip height, wheel height, clearance under roof.
export const seatRails={cab:[-.295,.724,1.064,.977],hatch:[.033,.498,.873,.893],van:[-.607,.886,1.17,1]};
const black=0x101522,cream=0xffedc4,blue=0x1857ca;
// x, z, quarter turns clockwise from north, model, paint, map label.
const bays=[
 [-54.2,-315.28,-1,'cab',black,'Old Street'],
 [-18.4,-315.30,1,'hatch',0xf9b218,'Jubilee Square'],
 [-292.8,-203.28,-1,'hatch',0xf82838,'Oxford Street'],
 [-152.2,-423.72,1,'van',cream,'King’s Cross'],
 [-166.6,-97.28,-1,'cab',black,'Soho'],
 [-245.28,-329,0,'hatch',blue,'Primrose Hill'],
 [-320,-86.72,1,'van',0x9cccbc,'Piccadilly'],
 [-109.72,-149,2,'cab',black,'Covent Garden'],
 [-193,-304.72,1,'van',0x227576,'Bloomsbury'],
 [22.72,-252,0,'hatch',0x43b587,'Holborn'],
 [-120.28,-39,0,'hatch',0xf49747,'Whitehall'],
 [365,5.25,-1,'cab',black,'South Bank']
];
export function layBy(city,d,personal,place){
 Object.assign(personal,{name:'Your compact',id:0,taken:true});
 city.rides=bays.map(([x,z,q,kind,tint,district],i)=>({
  ...place(d,x,z,q*PI/2),...profiles[kind],id:i+1,kind,tint,district,taken:false,door:0
 }));
 city.fleet=[personal,...city.rides];
}
export const destination=(c,id)=>id>=points.length?c.fleet[id-points.length]:points[id];
export const pinID=m=>points.length+m.id;
export function kerbside(t){
 const p=t.who;
 if(!t.city||t.driving||t.photo||p.jump?.air||t.city.phase==='busted'||t.city.inside>=0)return null;
 let best=null,rank=Infinity;
 for(const m of t.city.fleet){
  const x=p.x-m.x,z=p.z-m.z,dist=hypot(x,z);
  const bridge=m.x>=34&&m.x<=322&&abs(p.z)>8.82&&abs(x)<4.55&&abs(z)<9.94;
  if(dist>=6.9&&!bridge&&(!m.exit||hypot(p.x-m.exit.x,p.z-m.exit.z)>=2.1))continue;
  // Prefer the actual nearest side panel, even if the longer car's centre
  // is further away. No car may be selected from inside a shop.
  const c=cos(m.yaw),s=sin(m.yaw);
  const clearance=hypot(Math.max(0,abs(x*s-z*c)-m.length/2),Math.max(0,abs(x*c+z*s)-m.width/2));
  if(clearance<rank){rank=clearance;best=m}
 }
 return best;
}
export function inBody(m,x,z){
 const u=x-m.x,v=z-m.z;
 if(abs(u)>3.3||abs(v)>3.3)return false;
 const c=cos(m.yaw),s=sin(m.yaw);
 return abs(u*s-v*c)<m.length/2+.225&&abs(u*c+v*s)<m.width/2+.205;
}
// Project two oriented rectangles onto both pairs of axes. This also works
// if a different player car was parked diagonally in the middle of the road.
export function clearBay(fleet,m,x,z,yaw){
 for(const b of fleet){
  if(m===b||abs(b.x-x)>5.5||abs(b.z-z)>5.5)continue;
  const dx=b.x-x,dz=b.z-z,a=abs(cos(b.yaw-yaw)),s=abs(sin(b.yaw-yaw));
  const l=m.length*.5,w=m.width*.5,k=b.length*.5,r=b.width*.5;
  if(abs(dx*sin(yaw)-dz*cos(yaw))<l+k*a+r*s+.06&&abs(dx*cos(yaw)+dz*sin(yaw))<w+r*a+k*s+.06&&
     abs(dx*sin(b.yaw)-dz*cos(b.yaw))<k+l*a+w*s+.06&&abs(dx*cos(b.yaw)+dz*sin(b.yaw))<r+w*a+l*s+.06)return false;
 }
 return true;
}
// Render clearance for the follow camera. Project both ends of the boom
// onto the vehicle axes; the perpendicular to the boom is the third axis.
// This is visual only: the vehicle keeps its exact simulated position.
export function betweenCamera(v,eye,p){
 const x=eye.x-v.x,z=eye.z-v.z;
 if(abs(x)>16||abs(z)>16)return 1;
 const dx=(p.x-eye.x)*.5,dz=(p.z-eye.z)*.5,n=hypot(dx,dz);
 if(n<.4||n>10)return 1;
 const a=x+dx,b=z+dz,u=sin(v.yaw),q=cos(v.yaw),l=(v.length??4.98)*.5,w=(v.width??2.38)*.5;
 const along=abs(dx*u-dz*q),across=abs(dx*q+dz*u);
 const gap=Math.max(abs(a*u-b*q)-l-along,abs(a*q+b*u)-w-across,(abs(a*dz-b*dx)-l*across-w*along)/n);
 const f=Math.max(0,Math.min(1,(gap-.29)/.95));return f*f*(3-2*f);
}
export function moveDoors(t){
 for(const m of t.city.rides){
  if(m.doorAt==null)continue;
  const u=(t.time-m.doorAt)/.73;
  if(u>=1){m.door=0;m.doorAt=null;continue}
  m.door=sin(PI*Math.sqrt(u))**1.4;
 }
}
