// Optional money lanes, painted directly on the surveyed road plane. The
// centre stays open so the cockpit never drives through an opaque sign.
import * as T from 'three';
import {highway} from './blueLights.mjs';
import {strips,line} from './double.mjs';
import {clamp} from './city.mjs';
const {abs,sin}=Math;
function marker(root,ctx,x,z,finish){
 const pos=[],col=[],tint=finish?[.56,1.38,.168]:[1.41,.747,.084];
 const width=finish?6.55:1.68;
 const quad=(a,b,c,d,energy=1,top=energy)=>{
  for(const point of [a,b,c,c,d,a]){
   const intensity=point===a||point===b?energy:top;
   pos.push(...point);col.push(...tint.map(k=>k*intensity));
  }
 };
 for(const s of [-1,1]){
  const o=s*width;
  quad([-.95,0,o],[4.27,0,o],[4.27,0,o-.08*s],[-.95,0,o-.08*s],.91);
  quad([-.95,0,o],[4.27,0,o],[4.27,0,o-.58*s],[-.95,0,o-.58*s],.264,.01);
  quad([0,0,o],[0,0,o-s*.093],[0,1.29,o-s*.093],[0,1.29,o],2.9,.29);
  quad([0,0,o+.137],[0,0,o-.22],[0,1.65,o-.22],[0,1.65,o+.137],.31,.002);
  if(!finish)for(let n=0;n<3;n++){
   const a=-.837+n*1.54,w=1.29*s;
   quad([a,0,0],[a+.79,0,w],[a+1.33,0,w],[a+.514,0,0],1.12,.78);
  }
 }
 if(finish){
  for(let k=-10;k<10;k++)for(let j=0;j<4;j++)if((j+k)%2){
   const u=j*.63,w=k*.63;
   quad([u,0,w],[u+.63,0,w],[u+.63,0,w+.63],[u,0,w+.63],.93);
  }
 }else{
  // A small hollow diamond reads above the traffic at a distance.
  for(const s of [-1,1])for(const sign of [-1,1]){
   quad([0,0,sign*.471],[0,s*.486,0],[0,s*.307,0],[0,0,sign*.31],1.066,1.87);
   for(let i=0;i<18;i++){const n=pos.length-18+i;if(i%3===1)pos[n]+=2.88}
  }
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));
 const paint=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
 const mesh=new T.Mesh(geometry,paint);mesh.name=finish?'Double Down • finish':'Double Down • bonus lane';mesh.position.set(x,ctx.district.ground(x,z)+.051,z);mesh.renderOrder=1;root.add(mesh);
 return (h,state,i)=>{
  const d=state.motor.x-x;
  mesh.visible=(finish||i>=h.passed)&&d>-.78&&d<109&&h.phase!=='busted';
  const glow=finish||state.reduced?1:.878+.106*sin(5.21*state.time);
  paint.opacity=glow*clamp((109-d)*.047)*clamp((d+1)*.32);
 };
}
export function hotRoad(scene,ctx){
 const root=new T.Group();root.name='Double Down • Westminster';scene.add(root);
 const lights=highway(root,ctx),lanes=[...strips,[line,0]].map(([x,z],i)=>marker(root,ctx,x,z,i===strips.length));
 return (state,h)=>{
  root.visible=!!h&&!!state.motor;if(!root.visible)return;
  lights(state,h);lanes.forEach((update,i)=>update(h,state,i));
  // The rear camera needs its short stretch of road, too. Fade only the
  // ambient actor whose roof actually crosses the lens, not whole lanes.
  const fade=state.responseFade,eye=state.camera.position;
  state.responseFade=v=>{
   const inView=Math.max(abs(v.x-eye.x)-v.length*.5,abs(v.z-eye.z)-v.width*.5);
   return (fade?fade(v):1)*clamp((inView-.23)/1.3);
  };
 };
}
