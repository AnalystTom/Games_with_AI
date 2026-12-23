// Shooting London Bridge · ebb tide, looking down the Thames (+X).
import * as T from 'three';
import {transient} from './pbr.mjs';

import {starlings as piers,head,upstreamStart,upstreamEnd} from './estuary.mjs';

function randomStream(){
  let seed=1630;
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}

// Two seamless turbulent displacement fields, a finer field and grain. Bake
// the octaves once, not for every sample of every pixel in the water.
function frothMap(){
  const n=256,bytes=new Uint8Array(n*n*4),rand=randomStream();
  for(let c=0;c<3;c++){
    const f=new Float32Array(n*n);
    for(let size=c===2?32:8,gain=.3;size<=128;size*=2,gain*=.56){
      const lattice=Float32Array.from({length:size*size},()=>rand()*2-1);
      for(let y=0,i=0;y<n;y++){
        const v=y*size/n,row=Math.floor(v),a=row*size,b=((row+1)%size)*size;
        const dy=v-row,t=dy*dy*(3-2*dy);
        for(let x=0;x<n;x++,i++){
          const u=x*size/n,j=Math.floor(u),k=(j+1)%size,dx=u-j,s=dx*dx*(3-2*dx);
          const lo=lattice[a+j]*(1-s)+lattice[a+k]*s,hi=lattice[b+j]*(1-s)+lattice[b+k]*s;
          f[i]+=gain*(lo*(1-t)+hi*t);
        }
      }
    }
    for(let i=0;i<f.length;i++)bytes[4*i+c]=Math.max(0,Math.min(255,128+f[i]*298));
  }
  for(let j=3;j<bytes.length;j+=4)bytes[j]=rand()*256;
  const tex=new T.DataTexture(bytes,n,n);tex.name='Tidal turbulence';
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
}

// Spend the tessellation at the lip and first two standing waves. Each strip
// runs to the centre of both adjoining piers; its four constants describe the
// actual clear opening and the ends of the two aprons, in world metres.
function bed(level){
  const xs=[-42,-37,-33,-30,-27,-24,-21,-19,-17,-15,-13.5,-12.5,-11.5,-10.7,-10,-9.3,-8.6,-8,-7.2,-6,-4.8,-3.6,-2.4,-1.2,0,1.2,2.4,3.6,4.6];
  for(let x=5;x<=16.5;x+=.5)xs.push(x);
  xs.push(17.2,18,18.8,19.6,20.4,21.2,22,22.8,23.6,24.4,25.2,26,27,28,29,30,32,34,37,40,44,48,53,59,66,73,81);
  const n=xs.length,spans=piers.length-1,count=spans*25*n;
  const pos=new T.BufferAttribute(new Float32Array(count*3),3);
  const gate=new T.BufferAttribute(new Float32Array(count*4),4);
  const index=new T.BufferAttribute(new Uint16Array(spans*24*(n-1)*6),1);
  let p=0,t=0;
  for(let i=1;i<piers.length;i++){
    const [l,a,leftToe]=piers[i-1],[r,b,rightToe]=piers[i];
    for(let j=0;j<=24;j++){
      // More rows across the clear span and the lips than behind the pier.
      const f=j/24,z=l+(r-l)*(f+.042*Math.sin(f*2*Math.PI));
      for(let k=0;k<n;k++,p++){
        pos.setXYZ(p,xs[k],level,z);gate.setXYZW(p,l+a,r-b,leftToe,rightToe);
        if(j&&k){
          index.setXYZ(t,p-n-1,p-1,p-n);index.setXYZ(t+3,p-n,p-1,p);t+=6;
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',pos);g.setAttribute('opening',gate);g.setIndex(index);
  return g;
}

const flow=`
uniform sampler2D froth;
uniform float clock;
uniform vec3 wherry;
uniform vec4 trim;
uniform vec3 sculls;
vec2 aboard(vec2 p){
  vec2 d=p-wherry.xz;
  return vec2(dot(d,trim.xy),dot(d,vec2(-trim.y,trim.x)));
}
varying vec3 P;
varying vec4 gate;
varying vec4 relief;
varying float sunshine;
float feather(vec2 p){
  return smoothstep(-41.,-17.,p.x)*(1.-smoothstep(29.,78.,p.x))*(1.-smoothstep(126.,139.,abs(p.y)));
}
float bell(float x){return exp(-x*x);}
// Distance in the throat's frame. The derivative is inverse current speed:
// approach slowly, accelerate through the slot, decelerate in the tailwater.
// The time term is spatially constant so the texture never winds up.
float passage(float x){
  float a=min(0.,x+3.),b=max(0.,x-12.);
  return x-.043*a*a+.021*b*b;
}
float clearance(float z){return min(z-gate.x,gate.y-z);}
float apron(float z){return mix(gate.z,gate.w,smoothstep(gate.x+1.,gate.y-1.,z));}
vec2 stream(vec2 p){
  float e=clearance(p.y),s=sign(gate.x+gate.y-2.*p.y);
  float fan=smoothstep(7.,25.,p.x)+1.-smoothstep(-15.,-7.,p.x);
  float bend=bell(.65*e)*(1.-smoothstep(1.55,2.62,abs(e)));
  return vec2(passage(p.x)-5.7*clock+.43*sin(p.y*1.17)-.63*bend,p.y+s*fan*bend*.74);
}
`;
const surfaceVS=flow+`
attribute vec4 opening;
uniform float day;
// Take one sun visibility sample per vertex. The interpolation softens the
// penumbra; fade out to an estimate beyond the moving shadow camera.
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  #include <packing>
  uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
  uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
#endif
float sunAt(vec3 p){
  float lit=1.-smoothstep(-8.,-3.,p.x)+smoothstep(16.-10.*day,74.-56.*day,p.x);
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    vec4 q=directionalShadowMatrix[0]*vec4(p,1.);
    vec3 uv=q.xyz/q.w;
    float depth=unpackRGBAToDepth(textureLod(directionalShadowMap[0],uv.xy,0.));
    float edge=max(abs(uv.x-.5),abs(uv.y-.5));
    lit=mix(step(uv.z-.0002,depth),lit,smoothstep(.401,.492,edge));
  #endif
  return lit;
}
// Height above the common river, aerated fraction at the roller, agitation.
vec3 hydraulic(vec2 p){
  float x=p.x,z=p.y,e=clearance(z),run=x-apron(z);
  vec2 q=stream(p);
  vec2 rip=textureLod(froth,q*vec2(.064,.078),.65).rg-.5;
  float chop=textureLod(froth,q*vec2(.122,.093)+rip*.062,.35).r-.5;
  float chute=smoothstep(-1.9,.56,e);
  float force=.83+.18*sin(z*.369)+.12*cos(z*1.068);
  float side=bell((e-.41)*.78);
  float jet=smoothstep(-.4-.16*max(run,0.),1.2,e);
  float lip=x-11.73-2.28*smoothstep(-.35,3.4,e)+.76*sin(z*1.26)+1.13*cos(z*.53)+rip.x*2.73;
  float breaker=bell(lip*1.06)+.64*bell((lip-3.34+.6*sin(z*2.14)+rip.y*2.)*.91);
  float boil=bell((run-1.15+1.31*rip.y)*.52)*side;
  float kick=bell((x+11.8+.47*rip.x)*1.35)*(1.-smoothstep(-.46,1.46,e));
  float race=(.31+.69*chute)*smoothstep(-1.,7.,x)*(1.-smoothstep(13.,21.,x))*mix(.1,1.,jet);
  // The backed-up head falls through the arches; the downstream trough is
  // still just above the unmodified Thames. Settle before the first wherry.
  float back=-34.+16.*bell((z+63.)*.096)+11.5*bell((z-46.)*.093);
  float guided=1.-smoothstep(5.,14.,abs(z-21.));
  float shoulder=mix(smoothstep(back,-10.7,x),smoothstep(${upstreamStart.toFixed(1)},${upstreamEnd.toFixed(1)},x),guided);
  float h=${head}*shoulder*(1.-smoothstep(-3.4,8.55,x));
  h+=(.13+.22*rip.y)*kick+(.082+.22*chop)*side*bell(x*.127);
  float crest=.379*force*chute*breaker*(.99+1.18*chop)*mix(.12,1.,jet);
  float push=.36*boil*(.88+1.27*rip.x)*mix(.21,1.,jet);
  h+=race*(.19+.29*rip.y+.28*chop)+max(crest,push)+.22*min(crest,push);
  h+=(.069+.11*rip.y)*side*bell((run-5.)*.17);
  h+=.064*(.51+rip.x)*smoothstep(-22.,-12.,x)*(1.-smoothstep(17.,33.,x));
  h*=1.-smoothstep(127.,139.,abs(z));
  // The optional ride is kinematic. Make the water meet its pitched and
  // rolling hull without letting the standing waves come through the boards.
  if(abs(x-wherry.x)<6. && abs(z-wherry.z)<3.){
    vec2 b=aboard(p);
    float hull=1.-smoothstep(1.,1.53,length(b/vec2(3.86,1.39)));
    float keel=wherry.y+dot(b,trim.zw)+.019*min(11.3,b.x*b.x);
    h=mix(h,clamp(h,keel-.042,keel+.034),hull);
  }
  return vec3(max(.0,h),max(crest,push)*2.33+.49*kick,race+.5*boil+.54*kick);
}
void main(){
  gate=opening;
  vec2 p=position.xz;
  vec3 h=hydraulic(p);
  vec2 slope=(h.xx-vec2(hydraulic(p+vec2(.22,0.)).x,hydraulic(p+vec2(0.,.22)).x))/.22;
  relief=vec4(slope,h.yz);
  P=position+vec3(0.,h.x+.019*smoothstep(0.,.26,feather(p)),0.);
  sunshine=sunAt(P);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;

const surfaceFS=flow+`
uniform sampler2D riverMirror,waves;
uniform mat4 riverVP;
uniform vec3 skyLight,sunLight,sun,airColour;
uniform float night,shower;
void main(){
  vec2 p=P.xz;
  float x=p.x,z=p.y,e=clearance(z),run=x-apron(z);
  float fade=feather(p);
  vec2 q=stream(p);
  // Large folds travel with the stream. Smaller ones slip relative to them;
  // transverse compression of the sampling domain draws out the lacing.
  vec2 fold=texture2D(froth,q*vec2(.028,.072)).rg-.5;
  vec2 drift=texture2D(froth,p*vec2(.024,.048)-vec2(clock*.038,0.)).rg-.5;
  vec2 path=q+vec2(.83,.29)*fold+vec2(.55,.66)*drift;
  vec4 curl=texture2D(froth,path*vec2(.065,.228)+vec2(clock*.034,0.))-.5;
  vec4 bits=texture2D(froth,(path+curl.rg*.229)*vec2(.163,.53))-.5;
  vec4 bubbles=texture2D(froth,(path+bits.rg*.096)*vec2(.58,.92))-.5;
  float ragged=fold.r*.62+curl.g*.67+bits.r*.67+bubbles.b*.61+bits.a*.31;
  float lace=1.-smoothstep(.015,.137,abs(bits.g+.49*bubbles.g+.23*curl.b));
  // Shear off each corner: an inward seam on the fast water and a second,
  // diverging strand on the slow side. Break up the bands before they meet.
  float spread=max(0.,run);
  float wobble=(.43*fold.y+.46*drift.x+.18*curl.x)*(1.+min(4.,spread*.19));
  float line=e+wobble;
  float seam=bell((line-.21-(.15+.055*sin(z*.89))*spread)/(.39+.035*spread));
  float wake=bell((line+.161*spread-.14)/(.23+.031*spread));
  float fray=smoothstep(-9.,.6,run)*exp(-.064*spread);
  float entry=bell((x+11.85+fold.r*1.04)*1.52)*(1.-smoothstep(-.22,1.18,e));
  float wash=bell((line-.19)*2.36)*smoothstep(-11.,-8.,x)*(1.-smoothstep(-.4,2.,run));
  float sheet=(seam+.77*wake)*fray;
  float race=smoothstep(-1.36,1.96,e)*smoothstep(1.,10.,x)*exp(-.059*max(x-12.,0.));
  float throat=bell(.085*(x+3.))*(.47+bell((line-.71)*.83));
  // Thread finer, long-lived streaks through the fast tongue, drawn out
  // lengthwise by shear and distorted by the slower water on either side.
  vec2 filaments=texture2D(froth,(path+drift*.97)*vec2(.017,.153)).rg-.5;
  float ribbons=bell((filaments.x+.27*curl.r+.12*bits.b)*13.)*clamp(.53+filaments.y*1.43,0.,1.);
  // Recirculation in the lee: two counter-rotating pockets, one at either
  // shoulder. The radius limits them to the slack water behind the piles.
  vec2 cell=vec2((run-7.28-1.63*sin(z*.76))*.39,(e+1.21)*.91)+drift*.62;
  float rad=length(cell),roll=1.-smoothstep(1.02,2.11,rad);
  float angle=clock*1.23-3.96*rad+sin(z*.71);
  vec2 twist=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*cell;
  vec2 whirl=texture2D(froth,twist*.064+fold*.016).rg-.5;
  float loop=bell((twist.y+.33+.46*whirl.x)*3.27)*(.3+.7*smoothstep(-.72,.41,twist.x));
  float eddy=roll*(.22+.91*loop+.63*whirl.x+.38*whirl.y)*smoothstep(.08,.66,rad);
  float surge=relief.z;
  float aeration=.63*surge+.47*sheet+.35*wash+.48*entry+.25*race+eddy;
  float trace=(.069+.25*lace+.27*ragged+drift.y*.41+.49*ribbons)*smoothstep(8.,21.,x)*exp(-.035*max(0.,x-21.));
  trace+=throat*(.095+.12*lace+.42*curl.r+.41*ribbons);
  vec2 scullNormal=vec2(0.);
  if(abs(z-wherry.z)<5. && abs(x-wherry.x)<12.){
    vec2 b=aboard(p);
    float stern=max(0.,-b.x-1.4);
    float beam=.68*sqrt(max(0.,1.-b.x*b.x*.085));
    float rail=abs(b.y)-max(beam,.51+.28*stern)+.24*fold.y;
    float bow=bell((abs(b.y)-beam+bits.r*.11)*5.13)*bell((b.x-2.31)*.85);
    aeration+=.65*bow+.47*bell(rail/(.17+.046*stern))*smoothstep(-11.,-3.,b.x)*(1.-smoothstep(-1.,2.,b.x));
    // Blade entry leaves two little troughs and a trail of broken light.
    vec2 d=vec2(b.x,abs(b.y))-sculls.xy;float aft=max(0.,-d.x);
    float r=length(d*vec2(.76,1.));
    float pull=sculls.z*(1.-smoothstep(.17,.64,r));
    aeration+=pull*.82+sculls.z*bell((d.y+.09*bits.r)/(.106+.095*aft))*bell((d.x+.43)*1.25)*.52;
    scullNormal=(trim.xy*d.x+vec2(-trim.y,trim.x)*d.y*sign(b.y))*pull*(1.23+.51*sin(27.*r));
  }
  float white=smoothstep(.33,.91,aeration+ragged*.88+trace+.136*lace)*smoothstep(.018,.32,aeration+trace);
  float fizz=clamp(.57*aeration+.23*trace+.14*ragged,0.,1.);
  float jet=smoothstep(-.4-.16*max(run,0.),1.24,line);
  float glide=smoothstep(.04,.83,e)*smoothstep(-8.,-5.,x)*(1.-smoothstep(4.,10.,x));
  float turbulence=(.135+.865*jet)*(1.-.88*glide);
  white*=turbulence;fizz*=turbulence;

  vec3 V=cameraPosition-P;float dist=length(V);V/=dist;
  float agitation=clamp(.17+relief.w+.48*sheet+.42*roll+.36*race+.26*throat,0.,1.);
  vec2 grain=texture2D(waves,path*vec2(.087,.192)).bg-.5;
  vec2 ripples=fold*.93+curl.rg+bits.rg*.87+bubbles.rg*.61+whirl*.94*roll;
  vec2 dv=grain*.112+ripples*vec2(.072,.118)*(.87+1.75*agitation+shower*.33)+relief.xy*.62;
  dv=dv*(1.-.71*glide)+scullNormal;
  vec3 n=normalize(vec3(dv.x,1.,dv.y));
  // Match outdoor.thames in linear HDR, including the live planar reflection
  // and its off-screen fallback. Broaden the reflection on turbulent crests.
  vec4 proj=riverVP*vec4(P,1.);
  vec2 at=.5+.5*proj.xy/proj.w+clamp(dv,-.32,.32)*vec2(.189,.621)*min(1.,.38+abs(V.y));
  float edge=smoothstep(.391,.499,max(abs(at.x-.5),abs(at.y-.5)));
  vec3 refl=textureLod(riverMirror,clamp(at,.002,.998),.1+smoothstep(110.,400.,dist)*1.566+agitation*.74).rgb;
  refl=mix(refl,airColour*.723,edge);
  float light=.26+.74*smoothstep(7.,25.,abs(z));
  float open=.28+.72*smoothstep(2.5,12.6,abs(x));
  float lit=sunshine;
  vec3 mud=vec3(.088,.078,.055)*(.44+.73*light)*(1.-night*.864);
  float fresnel=.885*(.162+.772*pow(1.-max(.0,dot(V,n)),3.28));
  vec3 col=mix(mud*open,refl*vec3(.817,.743,.627),fresnel*(1.-.24*agitation)*(.52+.48*open));
  float glint=max(0.,dot(reflect(-V,n),sun));
  col+=sunLight*(pow(glint,726.)*2.36+pow(glint,78.)*.21)*(.05+.95*lit)*(.91-.816*night);
  vec3 ambient=mix(skyLight,vec3(skyLight.g),.55);
  float scatter=max(.096,.39+.11*ragged+.11*surge-.17*relief.x);
  vec3 foam=ambient*scatter+sunLight*lit*(.035+.144*max(.0,dot(n,sun)));
  foam*=open*(.86+.39*bubbles.g+.48*bits.b+.6*bubbles.a+.16*lace);
  col=mix(col,foam*vec3(.4,.58,.53),fizz*.62);
  col=mix(col,foam*vec3(.91,.92,.86),white*(.683+.283*lace));
  gl_FragColor=vec4(mix(col,airColour,1.-exp(-dist*dist*.0000011)),fade);
}`;

// Short ballistic flights, not a camera-facing curtain across the arch.
function droplets(level){
  const rand=randomStream(),pos=[],flight=[],seed=[];
  for(const [z,w,toe] of piers.slice(1,-1)){
    for(const s of [-1,1])for(let j=0;j<314;j++){
      const incoming=j<28,bank=rand(),mist=rand()<.35,stretch=rand()**1.45;
      const x=incoming?-11.9:toe-.37+bank*bank*2.36+stretch*1.84;
      const height=incoming?head:.37+.06*rand();
      pos.push(x,level+height,z+s*(w+.038+stretch*(incoming?.56:2.91)));
      const lift=mist?1.44+rand()*1.96:1.63+rand()**1.57*3.28;
      flight.push((incoming?.41:1.93)+rand()*2.31,lift*(incoming?.67:1),s*(rand()-.53)*2.54);
      seed.push(rand(),mist?.32+.46*rand():.017+.044*rand()**2,mist?.15:.87);
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,a] of Object.entries({position:pos,flight,seed}))g.setAttribute(name,new T.Float32BufferAttribute(a,3));
  return g;
}
const sprayVS=`
uniform float clock,screenHeight;
attribute vec3 flight,seed;
varying vec4 droplet;
void main(){
  float span=flight.y/4.905;
  float age=fract(clock/span+seed.x);
  float t=span*age;
  vec3 p=position+t*flight;
  p.y-=4.905*t*t;
  vec4 view=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*view;
  float pixels=seed.y*screenHeight*projectionMatrix[1][1]/max(.1,-2.*view.z);
  gl_PointSize=clamp(pixels,1.23,seed.z<.5?78.:3.1);
  float pulse=.68+.32*sin(clock*5.73+position.z*1.167+position.x);
  float alpha=seed.z*min(1.,pixels)*smoothstep(0.,.12,age)*(1.-smoothstep(.38,.94,age));
  droplet=vec4(seed.x,age,pulse*alpha,sign(position.x)*gl_PointSize);
}`;
const sprayFS=`
uniform vec3 skyLight,sunLight;
uniform sampler2D froth;
varying vec4 droplet;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=dot(p,p);
  vec4 fleck=textureLod(froth,p*.224+droplet.xy*vec2(4.,.032),0.)-.5;
  float grain=clamp(.35+dot(fleck,vec4(.61,.84,2.39,4.83)),0.,2.4);
  float alpha=droplet.z*(1.-smoothstep(.0,1.,r))*mix(.89,grain,step(4.,abs(droplet.w)));
  vec3 lit=skyLight*.66+sunLight*(droplet.w<0.?.16:.041);
  gl_FragColor=vec4(lit,alpha);
}`;

export function buildRapids(scene,ctx,water){
  const level=water.position.y,group=new T.Group(),viewport=new T.Vector4();
  const wherry=new T.Vector3(1000,0,0),trim=new T.Vector4();
  const uniforms={...ctx.u,waves:water.material.uniforms.waves,froth:{value:frothMap()},clock:{value:0},
    screenHeight:{value:720},wherry:{value:wherry},trim:{value:trim},sculls:{value:new T.Vector3()}};
  const surface=new T.Mesh(bed(level),new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...uniforms},lights:true,
    vertexShader:surfaceVS,fragmentShader:surfaceFS,transparent:true,depthWrite:true
  }));
  surface.receiveShadow=true;
  const spray=new T.Points(droplets(level),transient(new T.ShaderMaterial({uniforms,vertexShader:sprayVS,fragmentShader:sprayFS,transparent:true,depthWrite:false})));
  surface.name='Shooting the bridge · hydraulic jumps';spray.name='Starling spray';
  surface.renderOrder=-3;spray.renderOrder=-2;
  spray.onBeforeRender=r=>{r.getCurrentViewport(viewport);uniforms.screenHeight.value=viewport.w;};
  group.name='The fall of the Thames';group.add(surface,spray);
  // Lens toggles mirror *inside* render, after the chapter update. Prune the
  // subtree at traversal, before either draw can sample the active target.
  let shown=true;
  Object.defineProperty(group,'visible',{get:()=>shown&&!ctx.u.mirror.value,set:v=>{shown=v;}});
  scene.add(group);
  return ({time=0,era=true,passage})=>{
    group.visible=era;uniforms.clock.value=time;
    if(passage){
      const {x,y,z,yaw,pitch,roll}=passage;
      wherry.set(x,y-level,z);
      uniforms.sculls.value.set(passage.scullX,passage.scullZ,passage.stroke);
      trim.set(Math.sin(yaw),-Math.cos(yaw),Math.sin(pitch),-Math.sin(roll));
    }else wherry.x=1000;
  };
}
