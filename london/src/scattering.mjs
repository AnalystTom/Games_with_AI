// A low-resolution single-scattering integral. Reconstruct the view ray from
// the resolved depth buffer, then traverse the real solar shadow atlas. Struts,
// people, glazing supports, trees and the bridge all interrupt the same light.
// The buffer stores lit path length, optical depth and range. The post pass
// upsamples with a depth test so a shaft never leaks over a nearby silhouette.
import * as T from 'three';
const fs=`
#include <packing>
varying vec2 st;
uniform sampler2D directMap,depths;
uniform mat4 eyeToLight;
uniform float clipNear,clipFar,reach,amount;
uniform vec2 fovScale,principal;
uniform vec3 key;
void main(){
 float d=clipNear*clipFar/(clipFar+(clipNear-clipFar)*texture2D(depths,st).x);
 vec3 ray=vec3((2.*st-1.+principal)*fovScale,-1.);
 float invL=inversesqrt(dot(ray,ray));ray*=invL;
 float len=min(reach,d/invL);
 vec3 start=eyeToLight[3].xyz;
 vec3 travel=mat3(eyeToLight)*ray*len;
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
 // Integrate in shadow space: the directional-light projection is affine.
 float lit=0.;
 for(int i=0;i<TAPS;i++){
  float f=(float(i)+jitter)/float(TAPS);
  vec3 q=start+travel*f;
  float r=max(abs(q.x-.5),abs(q.y-.5));
  float falloff=1.-smoothstep(.411,.498,r);
  float blocker=unpackRGBAToDepth(texture2D(directMap,clamp(q.xy,.0001,.9999)));
  float sun=step(q.z-.000071,blocker);
  lit+=mix(.31,sun,falloff);
 }
 float alignment=max(0.,dot(key,ray));
 float phase=.783+.476*alignment*alignment+.795*pow(alignment,11.);
 float fog=1.-exp(-amount*len);
 // The nonlinear range channel has extra precision on close surfaces.
 gl_FragColor=vec4(min(1.,fog*lit*phase*3.46/float(TAPS)),fog*2.1,sqrt(len/reach),1.);
}`;
export const shafts=`
uniform sampler2D atmosphere;
uniform float airReach;
uniform vec3 tint;
uniform vec2 airPx;
vec3 scatter(vec3 rgb,vec2 uv,float d){
 if(airReach<.1)return rgb;
 float ray=sqrt(min(1.,d*length(vec3((2.*uv-1.)*fovScale,-1.))/airReach));
 vec2 mixLight=vec2(0.);float weights=.001;
 for(int i=0;i<5;i++){
  vec2 dir=i==0?vec2(0.):i==1?vec2(1.,0.):i==2?vec2(-1.,0.):i==3?vec2(.0,1.):vec2(.0,-1.);
  vec3 s=texture2D(atmosphere,uv+dir*airPx).rgb;
  float diff=abs(ray-s.b);float weight=(i==0?1.45:1.)/(1.+1047.*diff*diff);
  mixLight+=s.rg*weight;weights+=weight;
 }
 mixLight/=weights;
 return rgb*(1.-mixLight.y*.244)+tint*mixLight.x*.212;
}`;
export function atmosphere(vs,u,compact){
 const target=new T.WebGLRenderTarget(2,2,{type:T.UnsignedByteType,depthBuffer:false,stencilBuffer:false});
 const air=new T.Scene();
 Object.assign(u,{atmosphere:{value:target.texture},airPx:{value:new T.Vector2(1,1)},tint:{value:new T.Color()},airReach:{value:0}});
 const v={directMap:{value:null},depths:u.depths,clipNear:u.clipNear,clipFar:u.clipFar,fovScale:u.fovScale,
  principal:{value:new T.Vector2()},amount:{value:0},reach:u.airReach,key:{value:new T.Vector3()},eyeToLight:{value:new T.Matrix4()}};
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:v,defines:{TAPS:compact?10:18},vertexShader:vs,fragmentShader:fs,depthWrite:false,depthTest:false}));
 quad.frustumCulled=false;air.add(quad);
 return {
  resize(w,h){const scale=compact?.261:.376;target.setSize(Math.ceil(w*scale),Math.ceil(h*scale));u.airPx.value.set(.866/target.width,.866/target.height)},
  paint(r,ortho,camera,state){
   const source=state.solar,shadow=source?.shadow,indoor=state.place==='crystal'&&camera.position.z<63;
   const gain=(1.-state.night)*(1.-u.shower.value);
   if(!shadow?.map||gain<.067||camera.position.y>38||state.aboard){u.airReach.value=0;return}
   v.directMap.value=shadow.map.texture;v.eyeToLight.value.multiplyMatrices(shadow.matrix,camera.matrixWorld);
   v.principal.value.set(camera.projectionMatrix.elements[8],camera.projectionMatrix.elements[9]);
   v.key.value.copy(state.sun).transformDirection(camera.matrixWorldInverse);
   v.reach.value=indoor?42:compact?42:61;
   v.amount.value=(indoor?.00462:state.era?.00216:.00144)*gain;
   u.tint.value.copy(source.color).multiplyScalar(indoor?1.31:.846);
   r.setRenderTarget(target);r.render(air,ortho);
  }
 };
}
