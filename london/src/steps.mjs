// A sheet of tiny, separately moving drops above the player's landing patch.
// Reuse the same GPU buffers across all modern walking districts.
import * as T from 'three';
import {transient} from './pbr.mjs';
import {rng,clamp} from './city.mjs';
export function splash(root){
 const n=83,rand=rng(6291788),g=new T.BufferGeometry(),arr=new Float32Array(n*9);
 g.setAttribute('position',new T.BufferAttribute(arr,3).setUsage(T.DynamicDrawUsage));
 const material=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false});
 material.forceSinglePass=true;transient(material);
 const particles=new T.Mesh(g,material);particles.frustumCulled=false;particles.visible=false;particles.name='Footfalls · rain on flagstones';root.add(particles);
 const seeds=Array.from({length:n},(_,i)=>{const a=6.283*rand();return {dx:Math.sin(a),dz:Math.cos(a),s:.35+1.86*rand(),v:.17+2.32*rand()**1.3,k:.005+.01*rand(),left:i%2?1:-1}});
 return (trip,state)=>{
  particles.visible=false;
  const c=trip.motion.contact;if(!c||state.reduced||state.era||trip.crystal||trip.boating||trip.riding)return;
  const t=trip.time-c.at;if(t<0||t>.53)return;
  const water=state.wet>.47&&!(state.place==='old'&&c.z<-47.45&&c.x< -50.9);
  const k=c.strength*(water?1:.69),r=state.camera.matrixWorld.elements;
  material.color.setHex(water?0xbad3f3:0xdcae6d).multiplyScalar(1.16-state.night*.36);
  material.opacity=(water?.87:.52)*clamp(1.52-2.97*t);
  let i=0;
  for(const {dx,dz,v,s,k:w,left} of seeds){
   const age=t+.014,flight=v*k*age-4.925*age*age;
   if(flight<-.006)continue;
   const x=c.x+.128*left*Math.cos(trip.who.yaw)+dx*(.089+age*s*k)+c.vx*age*.139;
   const z=c.z+.128*left*Math.sin(trip.who.yaw)+dz*(.089+age*s*k)+c.vz*age*.139;
   const y=c.y+.017+flight;
   arr[i++]=x-w*r[0];arr[i++]=y;arr[i++]=z-w*r[2];
   arr[i++]=x+w*r[0];arr[i++]=y;arr[i++]=z+w*r[2];
   arr[i++]=x-w*s*dx;arr[i++]=y-w*(1+2.6*v-10*t);arr[i++]=z-w*s*dz;
  }
  particles.visible=i>0;g.setDrawRange(0,i/3);g.attributes.position.needsUpdate=true;
 };
}
