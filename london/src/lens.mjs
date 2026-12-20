import * as T from 'three';
import {atmosphere,shafts} from './scattering.mjs';
const quadVS=`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const filmFS=`
varying vec2 st;
uniform sampler2D image,depths;
uniform float time,shower,day,night,burst,aspect,grain,bloom,exposure,clipNear,clipFar,focus,fade,wetLens,busPane,impact,pace;
uniform vec2 px,fovScale;
uniform vec3 sunCoord;
${shafts}
float noise(vec2 u){vec3 v=fract(vec3(u.xyx)*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float depth(vec2 p){return clipNear*clipFar/(clipFar+(clipNear-clipFar)*texture2D(depths,p).x);}
vec3 unproject(vec2 p){return vec3((p*2.-1.)*fovScale,-1.)*depth(p);}
float ao(vec2 uv,float d){
 if(d>251.)return 1.;
 vec3 q=unproject(uv);vec3 R=unproject(uv+vec2(px.x,0.))-q,L=q-unproject(uv-vec2(px.x,0.));
 vec3 U=unproject(uv+vec2(0.,px.y))-q,D=q-unproject(uv-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(R.z)>abs(L.z)?L:R,abs(U.z)>abs(D.z)?D:U));
 float r=clamp(.57+d*.079,.61,6.2);float occ=.0;
 float a=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
 vec2 u=vec2(cos(a),sin(a));
 vec2 size=clamp(r*.49/(fovScale.y*d),px.y*4.,.142)*vec2(1./aspect,1.);
 for(int i=0;i<12;i++){
  u=mat2(-.73737,-.67549,.67549,-.73737)*u;
  vec2 du=u*size*pow((float(i)+1.)/12.,1.72);
  vec3 diff=unproject(uv+du)-q;float h=length(diff)+.00001;
  occ+=max(dot(diff,n)/h-.098,0.)*(1.-smoothstep(.016,1.,h/r))*smoothstep(.0,.05,h);
 }
 return 1.-min(.60,occ*.182)*(1.-smoothstep(30.,226.,d));
}
float luma(vec3 c){return dot(c,vec3(.23,.625,.145));}
vec3 sampleScene(vec2 u){return textureLod(image,clamp(u,vec2(.0001),vec2(.9999)),.0).rgb;}
vec3 antialias(vec2 p,vec3 col){
  vec3 n=sampleScene(p+vec2(0.,px.y)),s=sampleScene(p-vec2(0.,px.y)),e=sampleScene(p+vec2(px.x,0.)),w=sampleScene(p-vec2(px.x,0.));
  vec4 m=vec4(luma(n),luma(s),luma(e),luma(w));float mid=luma(col);float mn=min(mid,min(min(m.x,m.y),min(m.z,m.w))),mx=max(mid,max(max(m.x,m.y),max(m.z,m.w)));
  float r=mx-mn;if(r<max(.023,mx*.119))return col;
  vec2 dir=vec2(m.x-m.y,m.w-m.z);dir/=min(abs(dir.x),abs(dir.y))+.061*dot(m,vec4(1.))+.001;
  dir=clamp(dir,vec2(-4.),vec2(4.))*px;
  vec3 a=.5*(sampleScene(p-dir*.16667)+sampleScene(p+dir*.16667));
  vec3 b=a*.5+.25*(sampleScene(p-dir*.5)+sampleScene(p+dir*.5));float l=luma(b);
  return mix(col,(l<mn||l>mx)?a:b,.644);
}
vec3 curve(vec3 x){
 x=max(vec3(0.),x);vec3 t=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
 float lum=dot(t,vec3(.27,.64,.09));return mix(vec3(lum),t,.969+day*.099);
}
vec3 haze(vec2 uv,vec3 rgb){
 vec3 halo=vec3(.0);float w=.94;float gain=.0;
 for(int i=1;i<8;i++){
  vec3 tap=textureLod(image,uv,float(i)).rgb;
  float high=smoothstep(.411,.92,luma(tap));
  halo+=tap*w*(high+.121);gain+=w;w*=1.04;
 }
 return rgb+halo*bloom*(.81+night*.82)/gain;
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
 vec3 col=sampleScene(uv);col=antialias(uv,col);
 if(focus>0.){float b=clamp(abs(1.-focus/d)-.158,0.,1.);col=mix(col,textureLod(image,uv,2.196*b).rgb,b);}
 col*=ao(uv,d);
 col=haze(uv,scatter(col,uv,d));
 // As the runner accelerates, smear only the outside of the lens. Leave
 // faces, lettering and the route ahead in focus. No temporal feedback.
 if(pace>.08){
   vec2 ray=uv-.5;float m=pace*smoothstep(.325,.623,length(ray));
   // Keep people solid. Average the near-ground streak symmetrically
   // and suppress it at depth breaks rather than copying the silhouette.
   vec2 offset=ray*.0049*m;
   float rim=clamp(abs(texture2D(depths,uv+offset).r-texture2D(depths,uv-offset).r)*1250.,0.,1.);
   vec3 streak=.5*(sampleScene(uv-offset)+sampleScene(uv+offset));
   col=mix(col,streak,m*.244*(1.-rim));
 }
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
function target(w,h,fp=true){return new T.WebGLRenderTarget(w,h,{type:fp?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:true,stencilBuffer:false})}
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
  const beauty=this.main=target(2,2,hdr);beauty.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType);beauty.samples=ctx.compact?0:Math.min(4,r.capabilities.maxSamples);
  this.road=target(2,2,hdr);this.river=target(2,2,hdr);
  this.aux=new T.PerspectiveCamera();this.post=new T.Scene();this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1);this.ctx=ctx;
  const u=this.u={...ctx.u,image:{value:beauty.texture},depths:{value:beauty.depthTexture},px:{value:new T.Vector2()},fovScale:{value:new T.Vector2()},sunCoord:{value:new T.Vector3()},aspect:{value:1},impact:{value:0},pace:{value:0},clipNear:{value:.1},clipFar:{value:3200},grain:{value:.011},bloom:{value:.117},exposure:{value:.895},wetLens:{value:0},busPane:{value:0},focus:{value:0},fade:{value:0}};
  this.light=atmosphere(quadVS,u,ctx.compact);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader:quadVS,fragmentShader:filmFS,uniforms:u,depthTest:false,depthWrite:false}));quad.frustumCulled=false;this.post.add(quad);
  this.frame=0;this.full=false;this.last=null;
 }
 resize(w,h,ratio=1){
  const a=Math.max(8,Math.floor(w*ratio)),b=Math.max(8,Math.floor(h*ratio));
  this.renderer.setSize(a,b,false);this.main.setSize(a,b);this.light.resize(a,b);this.u.px.value.set(1/a,1/b);this.u.aspect.value=a/b;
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
  u.impact.value=state.impact||0;u.pace.value=state.reduced?0:state.dash||0;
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
  r.setRenderTarget(this.main);r.render(scene,camera);
  this.light.paint(r,this.camera,camera,state);
  r.setRenderTarget(null);r.render(this.post,this.camera);
  this.reset=false;return {...r.info.render};
 }
}
