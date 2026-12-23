import * as T from 'three';
import {surfaceDetail} from './pbr.mjs';
const v=new T.Vector3();
export function makeUniforms(){
 const raw={sky:null,clouds:null,roadMirror:null,riverMirror:null,wet:.56,night:0,westminster:1,oldStreet:0,historic:0,embers:0,joined:0,time:0,shower:0,day:0,burst:0,roadVP:new T.Matrix4(),riverVP:new T.Matrix4(),mirror:0,sun:new T.Vector3(-.914,.257,.32).normalize(),airColour:new T.Color(0xd5d0c9),sunLight:new T.Color(1,.85,.53),skyLight:new T.Color(1,1,1)};
 return Object.fromEntries(Object.entries(raw).map(([k,value])=>[k,{value}]));
}
const general=`
uniform float night,wet,time,day,shower,burst,mirror,embers,joined;
uniform vec3 sun,airColour,sunLight,skyLight;
uniform sampler2D sky,clouds;
float hash2(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float lNoise(vec2 p){vec2 u=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(u),hash2(u+vec2(1.,0.)),f.x),mix(hash2(u+vec2(0.,1.)),hash2(u+1.),f.x),f.y);}
float sqr(float x){return x*x;}
vec3 skyAt(vec3 d){
 vec3 hor=normalize(vec3(sun.x,0.,sun.z));
 float az=atan(dot(d,cross(vec3(0.,1.,0.),hor)),dot(d,hor));
 float lat=asin(clamp(d.y,-1.,1.))/3.141593;
 float altitude=asin(sun.y)/3.141593;
 vec2 u=vec2(.608+az*.159155+time*.000044,.5+lat);
 vec3 low=textureLod(sky,vec2(u.x,.5+max(.002,lat)*.843),0.).rgb;
 vec3 high=textureLod(clouds,vec2(u.x-.047,.5+max(.002,lat)*.944),0.).rgb;
 vec3 blue=high*vec3(1.36,1.58,1.88)+vec3(.046,.109,.163);
 vec3 dusk=pow(low,vec3(1.32))*vec3(.948,1.123,1.507)+vec3(.038,.084,.155);
 dusk*=mix(vec3(1.224,.88,.591),vec3(.641,.769,1.07),smoothstep(.061,.523,d.y));
 float alignment=max(0.,dot(sun,d));
 float line=exp(-max(.0,d.y)*5.2);
 vec3 col=mix(dusk,blue,day);
 col+=vec3(.331,.123,.051)*line*(1.-day)*(.41+.59*alignment);
 col=mix(col,col*vec3(.016,.027,.061)+line*vec3(.162,.114,.087)+vec3(.008,.013,.025),night);
 vec3 light=normalize(vec3(.49,.443,-.79));float a=max(0.,dot(d,light));
 col+=night*(vec3(.079,.122,.204)*pow(a,24.)+vec3(.8,.87,1.)*smoothstep(.999917,.999955,a));
 col=mix(col,(.192+high*.597)*vec3(.633,.722,.897)*(.8-.6*night+burst*2.),shower);
 vec3 aureole=mix(vec3(1.,.403,.078),vec3(1.,.91,.75),day);
 col+=aureole*(.297*pow(alignment,8.)+.772*pow(alignment,71.)
#ifndef PROBE
  +3.594*pow(alignment,396.)+12.*pow(alignment,3683.)+29.*smoothstep(.999939,.999969,alignment)
#endif
 )*(1.-shower)*(1.-night);
 // After closing: a last strip of sun under the storm shelf, through two
 // layers of real cloud texture. It colours both puddles and the river.
 if(embers>.001){
   vec3 crimson=vec3(.927,.127,.016),violet=vec3(.066,.016,.032);
   float belly=dot(low,vec3(.24,.57,.19));
   float strata=clamp(high.r*.85+belly*.62,0.,1.);
   float roof=smoothstep(.064,.78,d.y+strata*.166);
   float centre=dot(d,normalize(vec3(-.06,.19,-1.)));
   float slit=exp(-7.12*abs(d.y-.153));
   vec3 cloud=mix(crimson,violet,roof)*(.29+.97*strata);
   cloud+=vec3(.755,.163,.029)*slit*(.37+.55*max(0.,centre));
   cloud+=vec3(1.,.47,.125)*pow(max(0.,centre),31.)*(.059+.489*strata);
   cloud+=vec3(.013,.009,.018)+min(high*vec3(.069,.032,.014),.19);
   cloud*=mix(.62,1.07,smoothstep(.09,.54,strata));
   col=mix(col,cloud,embers);
 }
 return mix(airColour,col,smoothstep(-.092,.082,d.y));
}`;
// Image based lighting from the live sky, in linear half float. The Poly Haven
// panoramas, storm, dusk and city glow are captured as one HDR cube and
// prefiltered for every roughness. The sun disc stays out: the directional
// light already supplies it, with shadows.
function skyLight(scene,ctx){
 const cube=new T.WebGLCubeRenderTarget(ctx.compact?64:128,{type:ctx.buffer,generateMipmaps:false});
 const eye=new T.CubeCamera(.1,50,cube),room=new T.Scene(),filter=new T.PMREMGenerator(ctx.renderer);
 room.add(new T.Mesh(new T.BoxGeometry(12,12,12),new T.ShaderMaterial({uniforms:ctx.u,defines:{PROBE:1},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 ang;void main(){ang=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
  fragmentShader:general+`varying vec3 ang;void main(){vec3 d=normalize(ang);
   // Streets and river return a little of the sky they receive.
   vec3 ground=skyAt(normalize(vec3(d.x,.35,d.z)))*vec3(.29,.27,.25)+night*vec3(.021,.013,.006);
   // The city stands between a street and most of its horizon.
   vec3 view=mix(ground*1.25,skyAt(d),.38+.62*smoothstep(.02,.21,d.y));
   gl_FragColor=vec4(min(mix(ground,view,smoothstep(-.06,.03,d.y)),vec3(24.)),1.);}`})));
 let target=null,last=null,wait=0;
 return (sun,state)=>{
  const key=[...sun.toArray(),...state],change=last?Math.max(...key.map((v,i)=>Math.abs(v-last[i]))):1;
  // Skies cross-fade over a second or so. Refresh in steps while they do.
  if(--wait>0&&change<.3||change<.004)return;
  last=key;wait=ctx.compact?20:8;
  eye.update(ctx.renderer,room);target=filter.fromCubemap(cube.texture,target);scene.environment=target.texture;
 };
}
export function environment(scene,ctx){
 const u=ctx.u;u.sky.value=ctx.tex('dawn');u.clouds.value=ctx.tex('sky');
 for(let k of [u.sky.value,u.clouds.value])k.wrapS=T.RepeatWrapping;
 const dome=new T.Mesh(new T.BoxGeometry(12,12,12),new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,depthTest:true,
  vertexShader:`varying vec3 ang;void main(){ang=position;vec4 v=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=v.xyww;}`,
  fragmentShader:general+`varying vec3 ang;void main(){gl_FragColor=vec4(skyAt(normalize(ang)),1.);}`}));
 dome.name='The London sky';dome.renderOrder=49;dome.frustumCulled=false;scene.add(dome);
 const light=skyLight(scene,ctx);
 const hemi=new T.HemisphereLight(0xfff3de,0xc6b59b,1.26),sun=new T.DirectionalLight(0xffedc9,3.5);
 sun.castShadow=true;sun.shadow.mapSize.set(ctx.compact?2048:4096,ctx.compact?2048:4096);sun.shadow.bias=-.000183;sun.shadow.normalBias=.039;sun.shadow.radius=2;
 scene.add(hemi,sun,sun.target);scene.fog=new T.FogExp2(0xc7ced4,.00123);
 const c=(a)=>new T.Color(a),dir=new T.Vector3(),anchor=new T.Vector3();
 let lastTime=-Infinity;
 function update({time,night,day,shower,wet,camera,burst=0,wide=false,era=false,place=null,embers=0,roam=false}){
  u.embers.value=embers;u.joined.value=roam?1:0;
  u.westminster.value=place?0:1;u.historic.value=era?1:0;u.oldStreet.value=place==='old'?1:0;
  for(let k of Object.keys({time,night,day,shower,wet,burst}))u[k].value=({time,night,day,shower,wet,burst})[k];
  if(place==='crystal')dir.set(-.84+.911*day,.435+.556*day,.315+.217*day);
  else if(place==='oxford')dir.set(-.741+.45*day,.143+.121*day,.645+.263*day);
  else if(place==='hill')dir.set(-.981+.636*day,.142+.718*day,.127+.485*day);
  else dir.set(-.934+.622*day,.287+.523*day,.426+.219*day);
  dir.lerp(v.set(.532,.526,-.793),night).normalize();u.sun.value.copy(dir);
  let far=wide||camera.position.y>21;let radius=far?285:place==='crystal'?(ctx.compact?32:43):era?53:ctx.compact?66:96;
  const eye=camera.position;camera.getWorldDirection(v);anchor.copy(eye).addScaledVector(v,far?119:radius*.466);anchor.y=far?32:place==='hill'?eye.y:6;
  const tex=radius*2/sun.shadow.mapSize.x;
  // Snap in light-space, not world XY, to suppress crawling shadows on the pavement.
  const right=v.crossVectors(new T.Vector3(0,1,0),dir).normalize(),up=new T.Vector3().crossVectors(dir,right);
  anchor.addScaledVector(right,-(anchor.dot(right)%tex));anchor.addScaledVector(up,-(anchor.dot(up)%tex));
  sun.target.position.copy(anchor);sun.position.copy(anchor).addScaledVector(dir,437);
  const sc=sun.shadow.camera;if(sc.right!==radius){Object.assign(sc,{left:-radius,right:radius,top:radius,bottom:-radius,near:1,far:955});sc.updateProjectionMatrix()}
  const sunset=c(0xffd6a2).lerp(c(0xfff4db),day),gold=c(0xffc999).lerp(c(0xfff1db),day);
  sun.color.copy(sunset).lerp(c(0xb3cfff),night).lerp(c(0xd2e2ff),shower);
  sun.intensity=(4.887+day*.661)*(1.-.961*shower)*(1.-.866*night)+burst*3.616;
  hemi.color.copy(c(0xbce1ff)).lerp(c(0x82abfb),night).lerp(c(0xbcd1ee),shower*.67);
  hemi.groundColor.copy(c(0xf1ceb5)).lerp(c(0xbba8aa),shower).lerp(c(0xb4927a),night);
  hemi.intensity=(1.263-.271*shower+.101*day)*(1.-.769*night)+burst*1.03;
  scene.environmentIntensity=.62-.06*shower+burst*.542;
  if(era){hemi.intensity+=night*.131;scene.environmentIntensity+=night*.115;}
  scene.fog.color.copy(c(0xcbb9ae)).lerp(c(0xa1c8ed),day).lerp(c(0x889eb4),shower).lerp(c(0x27304c),night).multiplyScalar(1+burst*.744);
  scene.fog.density=place==='hill'?.00048+shower*.0006+night*.000075:(.000743+shower*.001267+.00059*night)*(far?.957:1);
  if(era)scene.fog.density+=.00069;
  if(embers>0){
   scene.fog.color.lerp(c(0x9c4845),embers);scene.fog.density+=.00254*embers;
   hemi.color.lerp(c(0xc1b1d3),embers);hemi.groundColor.lerp(c(0xe98a63),embers);
   sun.color.lerp(c(0xff9e5b),embers);hemi.intensity+=.036*embers;
  }
  if(place==='crystal'){
   const indoor=T.MathUtils.clamp((64.34-eye.z)/5.48,0,1),veil=indoor*(1.-shower);
   scene.fog.density=.0053-.00141*indoor+shower*.0017;
   scene.fog.color.copy(c(0xe2dacf)).lerp(c(0xc4d3dd),day).lerp(c(0x9faeb7),shower);
   hemi.color.copy(c(0xfff7ef)).lerp(c(0xd3e9ff),day);
   hemi.intensity=1.25+shower*.16+.489*veil;hemi.groundColor.setHex(0xe5cca3);
   sun.color.lerp(c(0xfff4df),.51*veil);
   scene.environmentIntensity=.36+.05*veil;
   sun.intensity=(3.86+day*.58)*(1.-.969*shower)*(1.-.424*indoor);
  }
  if(place==='oxford'){
    hemi.groundColor.lerp(c(0xffbd84),night*.75);
    hemi.intensity+=.23*night;
    scene.environmentIntensity+=.063*night;
  }
  u.airColour.value.copy(scene.fog.color);u.sunLight.value.copy(sun.color).multiplyScalar(sun.intensity);u.skyLight.value.copy(hemi.color).multiplyScalar(hemi.intensity);
  // The captured sky now carries part of the diffuse fill, with direction.
  hemi.intensity*=place==='crystal'?.82:.62;
  light(sun.position.clone().sub(sun.target.position).normalize(),[night,day,shower,embers,era?1:0]);
  lastTime=time;
 }
 return {sun,hemi,update,dome};
}
function groundMaterial(ctx,name,n,kind){
 const albedo=ctx.tex(name),fine=ctx.tex(name+'N');fine.colorSpace=T.NoColorSpace;
 for(let t of [albedo,fine]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6;}
 const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.68,metalness:.025,side:T.DoubleSide});
 material.name=name;
 material.customProgramCacheKey=()=>`walk-${kind}`;
 material.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,ctx.u,{grainMap:{value:albedo},grainFine:{value:fine}});
  sh.vertexShader='varying vec3 pavement;\n'+sh.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>\n pavement=(modelMatrix*vec4(transformed,1.)).xyz;`);
  sh.fragmentShader=general+`\nuniform sampler2D grainMap,grainFine,roadMirror;uniform float westminster,oldStreet;uniform mat4 roadVP;varying vec3 pavement;\n`+sh.fragmentShader;
  sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 P=pavement;vec2 q=vec2(P.x,-P.z);vec2 tc=q/${n.toFixed(2)};
   vec3 skin=texture2D(grainMap,tc).rgb;
   vec3 relief=texture2D(grainFine,tc).rgb;
   vec3 macro=texture2D(grainFine,q*.041+vec2(.024,.157)).rgb;
   vec3 spots=texture2D(grainFine,q*.19+vec2(.718,.156)).rgb;
   float grout=clamp((.174-skin.g)*4.8,0.,1.);
   float aggregate=.89+.197*macro.b-.184*spots.b;
   float seam=abs(abs(q.y)-8.85);
   float roadside=westminster*(1.-smoothstep(.015,1.062,seam));
   float basins=.417*macro.b+.269*spots.b+.221*relief.b+.093*lNoise(q*.616)+.087*roadside;
   // Forecourts drain faster than roads. Let the wettest depressions catch
   // the lights but keep dry patches of pavement at grazing angles.
   float drainage=(1.-westminster)*(1.-shower)*${kind===1?'.058':'.012'};
   float pool=smoothstep(.657,.735,basins+.224*wet-drainage)*smoothstep(.002,.69,wet);
   float gravel=mix(.0,1.,smoothstep(.382,.641,basins));
   float damp=clamp(.114*wet+.43*gravel*wet+.93*pool,0.,1.);
   ${kind===0?`float tyre=abs(mod(q.y+1.6,3.2)-1.6);
    skin*=.941+.343*smoothstep(.041,.561,abs(tyre-.792));skin*=vec3(.811,.872,.974);
    float seam2=smoothstep(.022,.081,abs(mod(q.x+.01*spots.b,7.9)-4.613));skin*=.862+.138*seam2;`:kind===1?`skin*=vec3(1.051,1.034,1.078)*(.793+.327*relief.b);skin*=1.-.126*grout;`:`skin*=.667+macro.b*.475;damp=.0;pool=.0;`}
   ${kind===1?`bool court=joined>.5&&P.x>-39.005&&P.x<4.005&&P.z>-376.89&&P.z<-323.002;
    if(court){
     // 18-inch quarry tiles, mismatched municipal repairs, dark pointing
     // and a pair of red-brown lines running through the arcade entrance.
     vec2 grid=(q-vec2(-17.5,323.))/.4572,cell=floor(grid),toEdge=.5-abs(fract(grid)-.5);
     float rem=hash2(cell+.22),even=mod(cell.x+cell.y,2.);
     float line=min(toEdge.x,toEdge.y),aa=clamp(length(fwidth(grid))*.35,.006,.37);
     grout=1.-smoothstep(.006,.014+aa,line);
     vec2 band=abs(abs(q-vec2(-17.5,349.94))-vec2(15.086,20.57));
     float trim=1.-smoothstep(.191,.232,min(band.x,band.y));
     vec3 base=mix(vec3(.265,.222,.198),vec3(.156,.146,.138),smoothstep(.71,.87,rem));
     base=mix(base,vec3(.295,.077,.035),.93*trim);
     skin=base*(.66+even*.097+rem*.255+macro.b*.39)*(.745+.58*relief.b)*(1.-.72*grout);
     basins+=.046*rem-.035*grout;
     pool=smoothstep(.534,.79,basins+.194*wet)*smoothstep(.003,.71,wet);
     damp=clamp(.24*wet+.21*gravel*wet+.734*pool-.49*grout,0.,1.);
    }`:''}
   diffuseColor.rgb*=skin*(aggregate*(1.-.378*damp));
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(${kind===2?'.943':'.722'},.074,damp);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     vec2 bumps=relief.rg-.5;
     bumps*=(${kind===0?'.94':'.85'}-.748*damp);
     bumps+=vec2(macro.b-.5,spots.b-.5)*.026*pool;
     ${kind===1?`if(court){
       vec2 cell=floor((q-vec2(-17.5,323.))/.4572);
       bumps=bumps*.317+(vec2(hash2(cell),hash2(cell+4.))-.5)*.013;
     }`:''}
     vec2 droplet=fract(q*2.5)-.5;float rho=length(droplet);
     float t0=fract(time*1.086+hash2(floor(q*2.5))*8.71);float ring=rho-t0*.69;
     bumps+=pool*shower*.14*exp(-abs(ring)*48.)*droplet*cos(ring*173.)*(1.-t0);
     normal=normalize(normal+mat3(viewMatrix)*vec3(bumps.x,0.,-bumps.y));`)
    .replace('#include <opaque_fragment>',`
      // The planar pass below supplies the sharp reflection, with buildings in it.
      outgoingLight-=reflectedLight.indirectSpecular*.8;
      if(mirror<.5){
      vec3 look=normalize(cameraPosition-P);
      float angle=1.-max(.0,dot(normal,normalize(vViewPosition)));float gloss=.04+.96*pow(clamp(angle,.0,1.),5.);
      vec4 uvw=roadVP*vec4(P,1.);vec2 uvv=uvw.xy/uvw.w*.5+.5;
      vec2 skew=bumps*vec2(.299,.487)+vec2(relief.b-.5,macro.b-.5)*(.003+.009*roughnessFactor);
      vec2 shopUV=P.xz+vec2(57.5,47.45);
      float street=oldStreet*(1.-smoothstep(19.,26.,length(shopUV)));
      skew+=street*(spots.rg-.5)*vec2(.024,.068)*wet;
      float mip=roughnessFactor*roughnessFactor*7.7+.214+street*(.59+.7*grout);
      vec3 reflections=textureLod(roadMirror,clamp(uvv+skew,.003,.997),mip).rgb;
      float w=gloss*clamp(.083+damp*.874,.0,1.)*mix(.68+.32*pool,1.,westminster);
      outgoingLight=mix(outgoingLight,reflections,w*${kind===2?'0.0':'1.0'});
      ${kind===1?`if(court){
       vec2 p=P.xz+vec2(17.5,376.88);
       float edge=21.5-abs(p.x);
       float under=1./(1.+.136*edge*edge+.038*sqr(mod(p.y+1.,7.82)-3.91));
       float wash=1./(1.+.076*p.y*p.y);
       vec3 shop=mix(vec3(.56,.091,.035),vec3(.071,.285,.576),.5+.5*cos(.3*p.y+.1*p.x));
       outgoingLight+=night*(.104+skin*.689)*(shop*under+vec3(.592,.196,.067)*wash);
      }`:''}
      // Window and set light fall on the actual grain, faintly interrupted
      // by the porch pillars. Use no extra shadow passes for the night unit.
      if(street>.001&&shopUV.y>-.27){
       float s=shopUV.y;
       float cone=1.-smoothstep(5.65+s*.16,6.13+s*.51,abs(shopUV.x));
       float mullion=smoothstep(.06,.13+max(0.,s)*.14,abs(mod(shopUV.x+1.33,2.66)-1.33));
       float display=cone*(.44+.56*mullion)/(1.+s*s*.211);
       vec2 ramp=(shopUV-vec2(12.1,7.19))*vec2(.178,.333);
       vec2 cafe=(shopUV-vec2(14.84,15.57));
       float warm=exp(-.67*pow(abs(length(cafe)-4.391),2.));
       vec3 add=vec3(.413,.229,.077)*(display+warm*.472)+vec3(.154,.208,.273)*exp(-dot(ramp,ramp));
       outgoingLight+=street*night*add*(skin*1.28+.052)*(1.-.32*damp);
      }
      float arc=length(vec2(mod(P.x-13.5,41.)-20.5,abs(P.z)-12.78));
      if(westminster>.5&&P.x>34.&&P.x<322.&&abs(P.z)<14.)outgoingLight+=night*vec3(.321,.147,.037)*(1.32*skin+.096)/(1.+.157*arc*arc);
     }
     #include <opaque_fragment>`);
 };
 return material;
}
export function materials(ctx){ctx.road=groundMaterial(ctx,'tarmac',4.84,0);ctx.paving=groundMaterial(ctx,'paving',2.861,1);ctx.grass=groundMaterial(ctx,'grass',3.94,2);surfaceDetail(ctx)}
export function thames(scene,ctx){
 const waves=ctx.tex('grassN');waves.colorSpace=T.NoColorSpace;waves.wrapS=waves.wrapT=T.RepeatWrapping;
 const uniforms={...ctx.u,waves:{value:waves}};
 const m=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:general+`varying vec3 p;uniform mat4 riverVP;uniform sampler2D riverMirror,waves;uniform float historic;
 vec2 swell(vec2 q){
   // Break up the crossed wave trains at aerial scale.
   q+=1.7*(texture2D(waves,q*.0083+vec2(time*.00052,0.)).rg-.5);
   vec2 unit=vec2(.913,.192);
   float t=time*.632;
   vec2 w=vec2(cos(dot(q,unit)*2.847+t),cos(dot(q,unit.yx)*1.73+t*1.214));
   w+=vec2(cos(dot(q,vec2(-.38,.54))*6.231-t*2.59),cos(dot(q,vec2(.762,.571))*5.73+t*1.69))*.61;
   q-=time*vec2(.019,.244);
   vec2 a=texture2D(waves,q*.087+time*vec2(.012,-.002)).bg-.5;
   vec2 b=texture2D(waves,q.yx*vec2(.217,.126)-time*.017).br-.5;
   vec2 c=texture2D(waves,q*.044+w*.0015).rb-.5;
   vec2 d=texture2D(waves,q*.833+time*.012).gb-.5;
   return a*.19+b*.119+c*.089+w*.026+d*.113;
 }
 void main(){
  vec3 V=normalize(cameraPosition-p);float d=length(cameraPosition-p);
  vec2 dv=swell(p.xz);vec3 n=normalize(vec3(dv.x,1.,dv.y));
  vec4 q=riverVP*vec4(p,1.);vec2 uv=q.xy/q.w*.5+.5;
  float r=clamp(.38+abs(V.y),.2,1.);
  vec2 at=uv+dv*vec2(.189,.621)*r;
  float edge=smoothstep(.391,.499,max(abs(at.x-.5),abs(at.y-.5)));
  vec3 R=reflect(-V,n);
  vec3 waterSky=textureLod(riverMirror,clamp(at,.002,.998),.1+smoothstep(110.,400.,d)*1.566).rgb;
  waterSky=mix(waterSky,airColour*.723,edge);
  // Schlick for water, softened by the unresolved slope of distant waves.
  float a=.02+.98*pow(1.-max(0.,dot(V,n)),mix(5.,3.6,smoothstep(30.,300.,d)));
  float light=1.-.74*(1.-smoothstep(7.,25.,abs(p.z)));
  vec3 mud=mix(vec3(.057,.093,.094),vec3(.088,.078,.055),historic)*(.44+.73*light)*(1.-night*.864);
  waterSky*=mix(vec3(1.),vec3(.817,.743,.627),historic);
  vec3 col=mix(mud,waterSky,a*(1.-.115*historic));
  float spec=pow(max(0.,dot(R,sun)),921.)*3.74+pow(max(0.,dot(R,sun)),80.)*.25;
  col+=sunLight*spec*light*(.91-.816*night);
  gl_FragColor=vec4(mix(col,airColour,1.-exp(-d*d*.0000011)),1.);
 }`});
 const water=new T.Mesh(new T.PlaneGeometry(6800,5200).rotateX(-Math.PI/2),m);water.name='Tidal Thames';water.position.y=-8.25;scene.add(water);return water;
}
