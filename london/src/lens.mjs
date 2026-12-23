import * as T from 'three';
import {atmosphere,shafts} from './scattering.mjs';
import {Temporal,motionGLSL} from './temporal.mjs';
import {bloom} from './bloom.mjs';
const quadVS=`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const shared=`
varying vec2 st;
uniform sampler2D image,depths;
uniform float time,shower,day,night,clipNear,clipFar;
uniform vec2 px,fovScale;
float depth(vec2 p){return clipNear*clipFar/(clipFar+(clipNear-clipFar)*texture2D(depths,p).x);}
vec3 unproject(vec2 p){return vec3((p*2.-1.)*fovScale,-1.)*depth(p);}`;
// Linear light, before any filtering: occlusion, contact shadows, then air.
const airFS=shared+`
uniform float aspect,turn,contacts,haze;
uniform vec3 keyView,sunLight,skyLight;
uniform mat4 eyeWorld;
${shafts}
// Trace the last few centimetres towards the sun through the depth buffer.
// It joins shoes, tyres and kerbs to the ground below shadow-map resolution.
float contact(vec3 q,vec3 n,float d,float dither){
 if(contacts<.01||d>34.||dot(n,keyView)<.03)return 1.;
 float len=.16+.016*d,hit=0.;
 q+=n*(.006+.0016*d);
 for(int i=0;i<9;i++){
  float f=(float(i)+dither)/9.;vec3 p=q+keyView*len*f;
  vec2 uv=p.xy/(-p.z*fovScale)*.5+.5;
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)break;
  float gap=-p.z-depth(uv);
  if(gap>.004+.0011*d&&gap<.09+.012*d)hit=max(hit,1.-f*f);
 }
 return 1.-.62*contacts*hit*(1.-smoothstep(20.,34.,d));
}
vec2 shade(vec2 uv,float d){
 if(d>251.)return vec2(1.);
 vec3 q=unproject(uv);vec3 R=unproject(uv+vec2(px.x,0.))-q,L=q-unproject(uv-vec2(px.x,0.));
 vec3 U=unproject(uv+vec2(0.,px.y))-q,D=q-unproject(uv-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(R.z)>abs(L.z)?L:R,abs(U.z)>abs(D.z)?D:U));
 float r=clamp(.57+d*.079,.61,6.2);float occ=.0;
 float a=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy+turn*5.588,vec2(.06711,.005838))));
 vec2 u=vec2(cos(a),sin(a));
 vec2 size=clamp(r*.49/(fovScale.y*d),px.y*4.,.142)*vec2(1./aspect,1.);
 for(int i=0;i<12;i++){
  u=mat2(-.73737,-.67549,.67549,-.73737)*u;
  vec2 du=u*size*pow((float(i)+1.)/12.,1.72);
  vec3 diff=unproject(uv+du)-q;float h=length(diff)+.00001;
  occ+=max(dot(diff,n)/h-.098,0.)*(1.-smoothstep(.016,1.,h/r))*smoothstep(.0,.05,h);
 }
 return vec2(1.-min(.60,occ*.182)*(1.-smoothstep(30.,226.,d)),contact(q,n,d,fract(a*.159155+.5)));
}
void main(){
 vec4 raw=texture2D(image,st);vec3 col=max(raw.rgb,vec3(0.));
 float d=depth(st);vec2 s=shade(st,d);col*=s.x*s.y;
 if(haze>0.&&d<clipFar*.6){
  // Aerial perspective: density falls with height, and looking towards the
  // sun fills the distance with its colour.
  vec3 ray=vec3((st*2.-1.)*fovScale,-1.);float range=d*length(ray);
  vec3 dir=normalize(ray),world=mat3(eyeWorld)*dir;
  float lift=world.y*range*.0125,height=exp(-max(0.,eyeWorld[3].y)*.0125);
  float thick=haze*range*height*(abs(lift)>.001?(1.-exp(-lift))/lift:1.);
  float mu=dot(dir,keyView),phase=.0597*(1.+mu*mu)+.0796*.4375/pow(1.5625-1.5*mu,1.5);
  float veil=1.-exp(-min(thick,8.));
  col=col*(1.-veil*.25)+(sunLight*phase*.15+skyLight*vec3(.028,.036,.05))*veil;
 }
 gl_FragColor=vec4(scatter(col,st,d),raw.a);
}`;
const filmFS=shared+`
uniform sampler2D glow;
uniform float burst,aspect,grain,bloom,exposure,focus,fade,wetLens,busPane,impact,shutter;
uniform vec3 sunCoord;
${motionGLSL}
float noise(vec2 u){vec3 v=fract(vec3(u.xyx)*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float luma(vec3 c){return dot(c,vec3(.23,.625,.145));}
vec3 sampleScene(vec2 u){return texture2D(image,clamp(u,vec2(.0001),vec2(.9999))).rgb;}
// Recover the acutance lost to temporal filtering, limited by the neighbours.
vec3 crisp(vec2 p,vec3 c){
 vec3 n=sampleScene(p+vec2(0.,px.y)),s=sampleScene(p-vec2(0.,px.y)),e=sampleScene(p+vec2(px.x,0.)),w=sampleScene(p-vec2(px.x,0.));
 vec3 lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));
 return clamp(c+(c-(n+s+e+w)*.25)*.42,lo,hi);
}
// Open the shutter along each pixel's own motion. Neighbours only contribute
// if they travel the same way, so a runner stays solid against the street.
vec3 smear(vec2 p,vec3 c,float dither){
 vec2 v=motionAt(p)*shutter;float reach=length(v/px);
 if(reach<.8)return c;
 v*=min(1.,28./reach);float own=dot(v,v);vec3 sum=c;float w=1.;
 for(int i=0;i<7;i++){
  vec2 at=p+v*((float(i)+dither)/7.-.5);
  float k=clamp(dot(motionAt(at)*shutter,v)/own,0.,1.);
  sum+=sampleScene(at)*k;w+=k;
 }
 return sum/w;
}
// ACES reference rendering and output transforms, after Stephen Hill's fit.
// Bright saturated light rolls off towards white rather than clipping a channel.
const mat3 toACES=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);
const mat3 fromACES=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
vec3 curve(vec3 x){
 vec3 v=toACES*max(x*1.85,vec3(0.));
 v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);
 v=clamp(fromACES*v,0.,1.);
 return mix(vec3(luma(v)),v,1.13);
}
// Refract only the footprint of a few beads on the outer lens, not the
// whole image. Slow gusts from the river or finer drops on the top deck.
vec3 bead(vec2 p,float scale,float k){
 vec2 q=p*vec2(aspect,1.)*scale,cell=floor(q);
 float a=noise(cell+vec2(81.,37.));
 float age=fract(time*(.174+a*.22)+noise(cell*3.356+82.3));
 float amp=smoothstep(.0,.156,age)*(1.-smoothstep(.62,1.,age))*wetLens;
 vec2 off=fract(q)-vec2(.21+.55*noise(cell*2.1),.76-.29*a-.29*age*age);
 off.y*=.87+.192*sin(15.*a+time*.842);
 float radius=(.037+.114*a*a)*amp;
 float rg=length(off)/max(.0002,radius);
 float cover=(1.-smoothstep(.82,1.1,rg))*step(k,a);
 return vec3(off*cover/scale,cover*amp);
}
void main(){
 vec2 uv=st;float lensRim=0.;
 if(wetLens>.018){
  vec3 b=bead(uv,8.36+busPane*11.9,.87)+bead(uv+vec2(.157,.799),17.64+busPane*15.162,.964-busPane*.038);
  float edge=smoothstep(.117,.56,length((uv-.5)*vec2(aspect,.824)));
  uv=clamp(uv+b.xy*vec2(1.54/aspect,1.54)*edge,.001,.999);
  lensRim=edge*(.011*b.z+.035*max(0.,b.y*200.));
 }
 float d=depth(uv),rand=noise(gl_FragCoord.xy+time*32.);
 vec3 col=crisp(uv,sampleScene(uv));
 if(shutter>0.)col=smear(uv,col,rand);
 if(focus>0.){
  float b=clamp(abs(1.-focus/d)-.158,0.,1.);vec3 soft=col;
  for(int i=1;i<17;i++){float k=float(i),q=k*2.39996;soft+=sampleScene(uv+vec2(cos(q)/aspect,sin(q))*sqrt(k/16.)*.0072*b);}
  col=soft/17.;
 }
 // A share of the light is scattered in the glass; none is added.
 col=mix(col,texture2D(glow,uv).rgb,bloom*(.8+night*.7));
 // Sample the projected sun through scene depth. A visible disc is required to make lens ghosts.
 vec2 off=sunCoord.xy-uv;
 if(sunCoord.z>.0 && night<.91 && shower<.92){
   vec2 stepVec=off*.057;vec2 p=uv+rand*stepVec;float strength=0.;
   for(int i=0;i<13;i++){p+=stepVec;strength+=step(.999935,texture2D(depths,clamp(p,.001,.999)).r);}
   float radius=length(off*vec2(aspect,1.));float visible=smoothstep(.999915,.999995,texture2D(depths,sunCoord.xy).r);
   float flash=(1.-shower)*(1.-night);
   col+=vec3(1.,.671,.377)*(strength*.0091*exp(-radius*4.)+.111*visible*exp(-radius*3.18))*flash;
   if(all(greaterThan(sunCoord.xy,vec2(0.)))&&all(lessThan(sunCoord.xy,vec2(1.)))){
    float disc=distance((uv-.5)*vec2(aspect,1.),(.5-sunCoord.xy)*vec2(aspect,1.)*.51);
    col+=vec3(.054,.131,.093)*visible*flash*(1.-smoothstep(.039,.057,disc))*.261;
   }
 }
 col+=vec3(.76,.89,1.)*lensRim;col*=exposure*(1.+.36*night);
 col=curve(col*vec3(1.021,.995,.968));
 vec3 shadow=vec3(.0034,.0092,.0187)*(1.-smoothstep(.027,.47,luma(col)));
 col+=shadow;
 col*=1.-.169*dot(uv-.5,uv-.5)*2.9;
 if(impact>.0){
   // A single warm, hard-edged print of the scene. Do not blank the screen.
   float accent=impact*(.81+.19*smoothstep(.12,.45,length(uv-.5)));
   vec3 key=mix(col,vec3(luma(col)),.42);
   col=mix(col,clamp((key-.185)*1.52+vec3(.222,.214,.193),0.,1.),accent*.81);
 }
 col=mix(col,vec3(.035,.056,.09),fade);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=vec3((rand-.5)*grain);
}`;
function target(w,h,fp=true,mips=true){return new T.WebGLRenderTarget(w,h,{type:fp?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:mips,minFilter:mips?T.LinearMipmapLinearFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false})}
function reflectionCamera(camera,other,level,vp){
 other.position.copy(camera.position);other.position.y=level*2-camera.position.y;
 const look=camera.getWorldDirection(new T.Vector3());look.y=-look.y;other.up.set(0,1,0).applyQuaternion(camera.quaternion);other.up.y=-other.up.y;
 other.lookAt(look.add(other.position));other.updateMatrixWorld(true);other.near=camera.near;other.far=camera.far;
 const p=other.projectionMatrix.copy(camera.projectionMatrix),e=p.elements;
 vp.multiplyMatrices(p,other.matrixWorldInverse);
 const plane=new T.Plane(new T.Vector3(0,1,0),-level-.042).applyMatrix4(other.matrixWorldInverse);
 const clip=new T.Vector4(...plane.normal.toArray(),plane.constant);
 const q=new T.Vector4((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
 clip.multiplyScalar(2/clip.dot(q));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
 other.projectionMatrixInverse.copy(p).invert();
}
export class Lens{
 constructor(canvas,ctx){
  const r=this.renderer=new T.WebGLRenderer({canvas,alpha:false,depth:true,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
  r.setClearColor(0x576978);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.info.autoReset=false;
  const hdr=!!r.extensions.get('EXT_color_buffer_float');
  const beauty=this.main=target(2,2,hdr,false);beauty.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType);beauty.samples=ctx.compact?0:Math.min(2,r.capabilities.maxSamples);
  ctx.renderer=r;ctx.buffer=hdr?T.HalfFloatType:T.UnsignedByteType;this.hdr=hdr;this.lit=new T.WebGLRenderTarget(2,2,{type:ctx.buffer,depthBuffer:false});
  this.road=target(2,2,hdr);this.river=target(2,2,hdr);
  this.aux=new T.PerspectiveCamera();this.post=new T.Scene();this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1);this.ctx=ctx;
  const u=this.u={...ctx.u,image:{value:beauty.texture},depths:{value:beauty.depthTexture},px:{value:new T.Vector2()},fovScale:{value:new T.Vector2()},sunCoord:{value:new T.Vector3()},aspect:{value:1},impact:{value:0},shutter:{value:0},glow:{value:null},turn:{value:0},contacts:{value:0},haze:{value:0},keyView:{value:new T.Vector3()},eyeWorld:{value:new T.Matrix4()},clipNear:{value:.1},clipFar:{value:3200},grain:{value:.011},bloom:{value:.055},exposure:{value:.895},wetLens:{value:0},busPane:{value:0},focus:{value:0},fade:{value:0}};
  this.light=atmosphere(quadVS,u,ctx.compact);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;this.post.add(quad);
  const screen=(fragmentShader,uniforms,options)=>{
   const material=new T.ShaderMaterial({vertexShader:quadVS,fragmentShader,uniforms,depthTest:false,depthWrite:false,...options});
   return (r,into)=>{
    material.uniformsNeedUpdate=true;quad.material=material;r.setRenderTarget(into);
    const auto=r.autoClear;r.autoClear=false;r.render(this.post,this.camera);r.autoClear=auto;
   };
  };
  this.air=screen(airFS,u);this.film=screen(filmFS,u);
  this.temporal=new Temporal(u,screen,ctx.buffer);this.bloom=bloom(screen,ctx.compact?4:6,ctx.buffer);u.glow.value=this.bloom.texture;
  this.frame=0;this.full=false;this.last=null;
 }
 resize(w,h,ratio=1){
  const a=Math.max(8,Math.floor(w*ratio)),b=Math.max(8,Math.floor(h*ratio));
  this.renderer.setSize(a,b,false);for(const t of [this.main,this.lit])t.setSize(a,b);this.light.resize(a,b);this.temporal.resize(a,b);this.bloom.resize(a,b);this.u.px.value.set(1/a,1/b);this.u.aspect.value=a/b;
  let q=this.ctx.compact?.337:.515;this.road.setSize(Math.ceil(a*q),Math.ceil(b*q));this.river.setSize(Math.ceil(a*q*1.16),Math.ceil(b*q*1.16));this.reset=true;
 }
 reflect(scene,camera,level,which){
   const u=this.u,r=this.renderer;reflectionCamera(camera,this.aux,level,u[which+'VP'].value);
   u.mirror.value=1;u[which+'Mirror'].value=null;
   r.setRenderTarget(this[which]);r.render(scene,this.aux);u[which+'Mirror'].value=this[which].texture;u.mirror.value=0;
 }
 render(scene,camera,water,state){
  const r=this.renderer,u=this.u,dir=u.sun.value;
  this.frame++;r.info.reset();camera.updateMatrixWorld(true);let look=camera.getWorldDirection(new T.Vector3());
  const s=u.sunCoord.value.copy(dir).multiplyScalar(650).add(camera.position).project(camera);
  s.set(s.x*.5+.5,s.y*.5+.5,dir.dot(look));u.clipNear.value=camera.near;u.clipFar.value=camera.far;
  u.fovScale.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
  u.fade.value=state.fade||0;u.focus.value=state.focus||0;
  u.impact.value=state.impact||0;
  u.exposure.value=.895-.21*(state.under||0);
  u.wetLens.value=Math.max(state.shower*.826,state.spray||0,state.aboard?state.wet*.67:0);u.busPane.value=state.aboard?1:0;
  let detail=this.full||this.reset||state.force,boat=state.boating,far=camera.position.y>12;
  const road=!state.shut&&state.place!=='hill'&&state.place!=='crystal'&&!state.era&&!far&&!boat&&camera.position.y>.3;
  const inland=state.roam&&!far&&camera.position.x< -24&&camera.position.z< -54;
  const river=!state.shut&&!inland&&!state.place&&(state.era||boat||far||camera.position.x>12||look.x>.1);
  let shadow=detail||(!state.shut&&(state.roam?this.frame%(this.ctx.compact?3:2)===0:!this.ctx.compact||this.frame%2===0));r.shadowMap.needsUpdate=shadow;
  water.visible=false;
  let step=this.ctx.compact?4:2;
  const hidden=[];
  if(road&&(detail||this.frame%step===0)){
    // Hide the local horizontal surfaces so they never sample their own attachment.
    scene.traverseVisible(o=>{if(o.isMesh&&(o.material===this.ctx.road||o.material===this.ctx.paving||o.material===this.ctx.grass)){o.visible=false;hidden.push(o)}});
    this.reflect(scene,camera,-.067,'road');for(const m of hidden)m.visible=true;
  }
  if(river&&(detail||boat||this.frame%step===1))this.reflect(scene,camera,-8.25,'river');
  water.visible=!state.place&&!state.shut;
  // Motion needs signed values. Without float buffers every frame stands alone.
  const cut=!this.hdr||this.reset||state.force||!this.eye||camera.position.distanceTo(this.eye)>4;
  this.eye=(this.eye||new T.Vector3()).copy(camera.position);
  this.temporal.begin(camera,!this.hdr);
  r.setRenderTarget(this.main);r.render(scene,camera);
  this.temporal.measure(r,scene,camera,cut);
  this.light.paint(r,this.camera,camera,state);
  const clear=(1-state.shower)*(1-state.night);
  u.turn.value=this.frame%16;u.eyeWorld.value.copy(camera.matrixWorld);
  u.keyView.value.copy(dir).transformDirection(camera.matrixWorldInverse);
  u.contacts.value=this.ctx.compact||state.shut||state.aboard?0:clear;
  u.haze.value=state.shut||state.place==='crystal'?0:scene.fog.density*(.55+.45*clear);
  // Roughly a 150-degree shutter at 60 fps, whatever the current frame rate.
  u.shutter.value=cut||state.reduced||state.photo||this.ctx.compact||!(state.dt>0)?0:Math.min(.5,1/140/state.dt);
  u.image.value=this.main.texture;this.air(r,this.lit);
  u.image.value=this.lit.texture;const image=this.temporal.accumulate(r,cut);
  this.bloom.paint(r,image,u.px.value);
  u.image.value=image;this.film(r,null);
  this.temporal.end();
  this.reset=false;return {...r.info.render};
 }
}
