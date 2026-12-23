// Motion vectors and temporal anti-aliasing. Camera motion is reconstructed
// from depth; anything that moved by itself is drawn again into a small
// velocity buffer, so nobody leaves a ghost and only real motion is blurred.
import * as T from 'three';
export const motionGLSL=`
uniform sampler2D velocity;
uniform mat4 reproject;
uniform vec2 jitter;
// Screen motion since the previous frame, in uv units.
vec2 motionAt(vec2 p){
 vec4 own=texture2D(velocity,p);if(own.a>.5)return own.xy;
 vec3 ndc=vec3(p*2.-1.-jitter,texture2D(depths,p).x*2.-1.);
 vec4 was=reproject*vec4(ndc,1.);
 return (ndc.xy-was.xy/was.w)*.5;
}`;
const moveVS=`
#include <common>
#include <skinning_pars_vertex>
uniform mat4 before,nowVP,oldVP;
#ifdef USE_INSTANCING
attribute mat4 oldInstance;
#endif
varying vec4 now,was;varying float range;
void main(){
 vec3 transformed=position;
 #include <skinbase_vertex>
 #include <skinning_vertex>
 vec4 a=vec4(transformed,1.),b=a;
 #ifdef USE_INSTANCING
  a=instanceMatrix*a;b=oldInstance*b;
 #endif
 a=modelMatrix*a;b=before*b;
 // Pools reuse a slot for a different vehicle. That is a jump, not speed.
 if(distance(a.xyz,b.xyz)>1.5)b=a;
 now=nowVP*a;was=oldVP*b;
 vec4 eye=viewMatrix*a;range=-eye.z;gl_Position=projectionMatrix*eye;
}`;
const moveFS=`
varying vec4 now,was;varying float range;
uniform sampler2D depths;uniform vec2 px;uniform float clipNear,clipFar;
void main(){
 float d=clipNear*clipFar/(clipFar+(clipNear-clipFar)*texture2D(depths,gl_FragCoord.xy*px).x);
 if(range>d*1.012+.09)discard;
 gl_FragColor=vec4((now.xy/now.w-was.xy/was.w)*.5,0.,1.);
}`;
const resolveFS=`
varying vec2 st;
uniform sampler2D image,past,depths;uniform vec2 px;uniform float fresh;
${motionGLSL}
vec3 toY(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
vec3 toRGB(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
// Compress before averaging, so one bright lamp cannot sparkle.
vec3 squash(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
vec3 expand(vec3 c){return c/max(.0001,1.-max(c.r,max(c.g,c.b)));}
// Catmull-Rom in five bilinear taps. Plain bilinear softens a little every frame.
vec3 history(vec2 p){
 vec2 at=p/px,c=floor(at-.5)+.5,f=at-c;
 vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;
 vec2 a=(c-1.)*px,b=(c+w2/w12)*px,d=(c+2.)*px;
 vec4 s=vec4(texture2D(past,b).rgb,1.)*w12.x*w12.y;
 s+=vec4(texture2D(past,vec2(b.x,a.y)).rgb,1.)*w12.x*w0.y+vec4(texture2D(past,vec2(a.x,b.y)).rgb,1.)*w0.x*w12.y;
 s+=vec4(texture2D(past,vec2(d.x,b.y)).rgb,1.)*w3.x*w12.y+vec4(texture2D(past,vec2(b.x,d.y)).rgb,1.)*w12.x*w3.y;
 return max(s.rgb/s.a,0.);
}
void main(){
 vec4 raw=texture2D(image,st);
 if(fresh>.5){gl_FragColor=vec4(raw.rgb,1.);return;}
 vec3 mean=vec3(0.),sq=vec3(0.);float nearest=2.;vec2 lead=st;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 p=st+vec2(x,y)*px;vec3 c=toY(squash(texture2D(image,p).rgb));
  mean+=c;sq+=c*c;float z=texture2D(depths,p).x;if(z<nearest){nearest=z;lead=p;}
 }
 mean/=9.;vec3 spread=sqrt(max(sq/9.-mean*mean,0.))*1.15+.0008;
 vec2 move=motionAt(lead),old=st-move;
 vec3 current=toY(squash(raw.rgb));
 if(any(lessThan(old,vec2(0.)))||any(greaterThan(old,vec2(1.)))){gl_FragColor=vec4(raw.rgb,1.);return;}
 vec3 before=toY(squash(history(old)));
 vec3 off=(before-mean)/spread;float reach=max(abs(off.x),max(abs(off.y),abs(off.z)));
 if(reach>1.)before=mean+(before-mean)/reach;
 float trust=mix(.09,.24,smoothstep(1.,22.,length(move/px)));
 trust=max(trust,clamp((1.-raw.a)*2.2,0.,1.));
 gl_FragColor=vec4(expand(toRGB(mix(before,current,trust))),1.);
}`;
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
const LAYER=29;
export class Temporal{
 constructor(u,screen,type){
  const buffer=()=>new T.WebGLRenderTarget(2,2,{type,depthBuffer:false});
  this.u=u;this.frame=0;this.primed=false;
  this.speed=new T.WebGLRenderTarget(2,2,{type,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  this.pair=[buffer(),buffer()];
  Object.assign(u,{velocity:{value:this.speed.texture},reproject:{value:new T.Matrix4()},jitter:{value:new T.Vector2()},past:{value:null},fresh:{value:1}});
  this.nowVP=new T.Matrix4();this.oldVP=new T.Matrix4();this.inverse=new T.Matrix4();this.eye=new T.PerspectiveCamera();
  this.resolver=screen(resolveFS,u);
  const kind=()=>{
   const m=new T.ShaderMaterial({vertexShader:moveVS,fragmentShader:moveFS,side:T.DoubleSide,
    uniforms:{before:{value:new T.Matrix4()},nowVP:{value:this.nowVP},oldVP:{value:this.oldVP},depths:u.depths,px:u.px,clipNear:u.clipNear,clipFar:u.clipFar}});
   m.onBeforeRender=(r,s,c,g,o)=>{m.uniforms.before.value=o.lastWorld;m.uniformsNeedUpdate=true};return m;
  };
  // One material per program variant, so nothing is looked up again mid-frame.
  this.kinds={rigid:kind(),instanced:kind(),dyed:kind(),skinned:kind()};this.movers=[];this.seen=[];
 }
 resize(w,h){for(const t of [this.speed,...this.pair])t.setSize(w,h);this.primed=false}
 // Offset the projection by part of a pixel, on an eight-frame cycle. With no
 // history to average it (steady), the offset would only shake the picture.
 begin(camera,steady){
  const e=camera.projectionMatrix.elements,i=1+this.frame++%8,{x,y}=this.u.px.value;
  this.nowVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  this.held=[e[8],e[9]];const j=this.u.jitter.value.set((halton(i,2)-.5)*2*x,(halton(i,3)-.5)*2*y);
  // Perspective divides by -z, hence the sign.
  if(steady)j.set(0,0);e[8]-=j.x;e[9]-=j.y;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 }
 collect(o){
  if(!o.visible)return;
  // Keep the light list identical, or every material would be revalidated.
  if(o.isLight)o.layers.enable(LAYER);
  if(o.isMesh){
   const m=o.material,solid=!Array.isArray(m)&&!m.transparent&&m.depthWrite;
   if(solid){
    const live=o.isInstancedMesh&&o.instanceMatrix.usage===T.DynamicDrawUsage;let old=o.lastWorld;
    if(!old){o.lastWorld=o.matrixWorld.clone();o.lastSeen=-1;old=o.lastWorld}
    // Off screen for a while: its old position says nothing about this frame.
    if(o.lastSeen!==this.frame-1)old.copy(o.matrixWorld);
    o.lastSeen=this.frame;this.seen.push(o);
    // Far away, a step is less than a pixel and the depth estimate is enough.
    // Distant vehicle batches are the ones that cast no shadow.
    const e=o.matrixWorld.elements,near=live?o.count>0&&o.castShadow:Math.hypot(e[12]-this.x,e[13]-this.y,e[14]-this.z)<48;
    if(near&&(live||!o.isInstancedMesh&&!old.equals(o.matrixWorld)))this.movers.push([o,m,live]);
   }
  }
  for(const c of o.children)if(!c.isBone)this.collect(c);
 }
 vectors(r,scene,camera){
  const list=this.movers;list.length=this.seen.length=0;[this.x,this.y,this.z]=camera.matrixWorld.elements.slice(12);this.collect(scene);
  for(const [o,,live] of list){
   if(live){
    const now=o.instanceMatrix,g=o.geometry;let old=g.attributes.oldInstance;
    if(!old||old.count!==now.count){old=new T.InstancedBufferAttribute(now.array.slice(),16).setUsage(T.DynamicDrawUsage);g.setAttribute('oldInstance',old)}
    old.needsUpdate=true;
   }
   o.material=this.kinds[live?o.instanceColor?'dyed':'instanced':o.isSkinnedMesh?'skinned':'rigid'];o.layers.enable(LAYER);
  }
  const auto=scene.matrixWorldAutoUpdate,eye=this.eye;scene.matrixWorldAutoUpdate=false;
  eye.matrixWorldAutoUpdate=false;eye.matrixWorld.copy(camera.matrixWorld);eye.matrixWorldInverse.copy(camera.matrixWorldInverse);
  eye.projectionMatrix.copy(camera.projectionMatrix);eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);eye.layers.set(LAYER);
  const clear=r.getClearColor(new T.Color()),alpha=r.getClearAlpha();r.setClearColor(0,0);
  r.setRenderTarget(this.speed);r.clear();if(list.length)r.render(scene,eye);
  r.setClearColor(clear,alpha);scene.matrixWorldAutoUpdate=auto;
  for(const [o,m,live] of list){
   o.material=m;o.layers.disable(LAYER);
   // Uploaded before the next vector pass; the draw above used last frame's copy.
   if(live)o.geometry.attributes.oldInstance.array.set(o.instanceMatrix.array);
  }
 }
 // A cut has no previous frame, so nothing is moving.
 measure(r,scene,camera,cut){
  const u=this.u;if(cut||!this.primed)this.oldVP.copy(this.nowVP);
  u.reproject.value.multiplyMatrices(this.oldVP,this.inverse.copy(this.nowVP).invert());
  this.vectors(r,scene,camera);
  [camera.projectionMatrix.elements[8],camera.projectionMatrix.elements[9]]=this.held;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 }
 // Returns the resolved HDR image.
 accumulate(r,cut){
  const u=this.u,[into,from]=this.pair;u.past.value=from.texture;u.fresh.value=cut||!this.primed?1:0;
  this.resolver(r,into);this.pair.reverse();this.primed=true;return into.texture;
 }
 end(){this.oldVP.copy(this.nowVP);for(const o of this.seen)o.lastWorld.copy(o.matrixWorld)}
}
