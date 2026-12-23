import * as T from 'three';
import {transient} from './pbr.mjs';
import {bank, rng} from './city.mjs';

// One byte per metre over the playable survey. Scan the road polygons once,
// including their islands; use the surveyed banks rather than camera height
// to decide which drops hit the river. The decks and gangway are analytic.
function catchment(district) {
  const n=1024, map=new Uint8Array(n*n), rows=Array.from({length:n},()=>[]);
  for(const area of district?.data?.street||[]) for(const ring of area) {
    for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const [x,z]=ring[j], [X,Z]=ring[i];
      const from=Math.max(0,Math.ceil(Math.min(z,Z)+511.5)), to=Math.min(n,Math.ceil(Math.max(z,Z)+511.5));
      for(let k=from;k<to;k++) rows[k].push(x+(X-x)*(k-511.5-z)/(Z-z));
    }
  }
  const river=district?.river;
  for(let i=0;i<n;i++) {
    const row=rows[i].sort((a,b)=>a-b);
    const at=x=>i*n+Math.max(0,Math.min(n,Math.round(x+384)));
    for(let j=1;j<row.length;j+=2) map.fill(100,at(row[j-1]),at(row[j]));
    if(river?.length===2)map.fill(255,at(bank(river[0],i-511.5)),at(bank(river[1],i-511.5)));
    if(district?.key==='hill'&&Math.abs(i-512)<255){
      for(let j=120;j<648;j++)map[i*n+j]=Math.round(8*Math.max(0,Math.min(31.875,district.ground(j-383.5,i-511.5))));
    }
  }
  const tex=new T.DataTexture(map,n,n,T.RedFormat);
  if(district?.key==='hill')tex.minFilter=tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

// Static instance seeds. Each volume wraps in world space, not in view space:
// looking about, stopping the clock and changing altitude preserve parallax.
// Each impact instance carries three cards: incoming drop -> rebound, a second
// ballistic bead, and a horizontal expanding capillary wake.
function cards(count, layers=1) {
  const g=new T.InstancedBufferGeometry(), pos=[], idx=[];
  for(let k=0;k<layers;k++) {
    const j=k*4;
    pos.push(-1,0,k, 1,0,k, 1,1,k, -1,1,k);
    idx.push(j,j+1,j+2,j,j+2,j+3);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setIndex(idx);g.instanceCount=count;
  return g;
}
function showerField(count, hits) {
  const g=cards(count,hits?3:1), random=rng(hits?241:786);
  const seed=new Float32Array(count*4), style=new Float32Array(count*4);
  for(let j=0;j<count;j++) {
    const f=j/count, span=hits?(f<.33?9:26):(f<.21?10:f<.65?21:51);
    seed.set([random(),random(),random(),span],j*4);
    style.set([random(),random(),random(),random()],j*4);
  }
  g.setAttribute('seed',new T.InstancedBufferAttribute(seed,4));
  g.setAttribute('style',new T.InstancedBufferAttribute(style,4));
  return g;
}

const weatherVS=`
attribute vec4 seed,style;
uniform float t, rain, night, flare, pixel, old, aboard, outerMap;
uniform vec2 bus, drift, wind, travel;
uniform sampler2D basin;
varying vec2 st;
varying vec4 light;
varying vec3 shape;

// y, grade along x, exposure to rain. The historic Thames runs across x
// rather than z; mask the covered galleries as well as the modern bridge.
vec3 surface(vec2 p){
  float x=p.x,z=p.y,X=abs(x),Z=abs(z);
  if(old>.5){
    float width=3.57;
    if(x<0. && abs(z+14.)<3.79) width=9.82;
    if(abs(z-55.)<(x>0.?3.56:3.05)) width=x>0.?11.59:6.26;
    if(X>width && Z<141.) return vec3(-8.25,0.,1.);
    float arch=min(abs(z-41.5),abs(z-115.))-3.67;
    float link=min(min(abs(z+129.),abs(z+106.1)),min(abs(z+83.),abs(z+44.2)));
    link=min(link,min(min(abs(z+26.1),abs(z-7.24)),min(abs(z-28.26),abs(z-75.2))));
    link=min(link,min(abs(z-97.),abs(z-131.46)));
    return vec3(0.,0.,smoothstep(-.18,.55,min(arch,link-2.36)));
  }
  if(outerMap>.5){
    float field=texture2D(basin,(p+vec2(384.,512.))/1024.).r;
    float cover=1.;
    if(outerMap>3.5)cover=smoothstep(62.13,62.44,z);
    else if(outerMap>2.5)cover=smoothstep(0.,.27,max(abs(x+57.5)-6.61,abs(z+52.73)-5.29));
    return vec3(outerMap>1.5&&outerMap<2.5?field*(255./8.):field>.2?-.137:0.,0.,cover);
  }
  if(Z<13.4 && x>34. && x<322.) return vec3(Z<8.86?-.14:0.,0.,1.);
  if(x>=285. && x<291. && abs(z-60.)<10.48) return vec3(-7.53,0.,1.);
  if(x>=290.79 && x<316. && abs(z-60.)<1.38){
    float slope=x<312.?7.53/21.21:0.;
    return vec3((x-312.)*slope,slope,1.);
  }
  float kind=texture2D(basin,(p+vec2(384.,512.))/1024.).r;
  return vec3(kind>.7?-8.25:kind>.2?-.137:0.,0.,1.);
}
vec3 illumination(vec3 p,float glint){
  // Gold gas mantles and lanterns, cooler skylight, blue-white backscatter.
  vec3 d=vec3(p.x-clamp(34.+41.*floor((p.x-13.5)/41.),35.4,320.6),p.y-4.9,abs(p.z)-13.02);
  if(old>.5) d=vec3(abs(p.x)-2.32,p.y-2.4,mod(p.z+3.6,7.2)-3.6);
  float warm=night/(1.+.29*dot(d,d));
  float sky=smoothstep(.0,.42,normalize(p-cameraPosition).y);
  return vec3(.3,.39,.53)*(.83+.42*glint-.32*night+.31*sky)+vec3(.93,.53,.217)*warm
        +vec3(.43,.55,.92)*flare;
}
void main(){
  gl_Position=vec4(2.,2.,2.,1.);
  float power=rain*smoothstep(style.z*.76,style.z*.76+.24,rain);
  if(power<.001) return;
  float span=seed.w, size=style.x*style.x;
  vec3 speed=vec3(1.41+.94*style.w,-6.23-3.9*style.x,-3.58-1.03*style.y);
  vec3 p, v=speed; v.xz+=wind;
  float age=-1.,kind=0.,strength=1.,radius=.002+.0038*size;
  float extent=.017+.016*style.y;
  vec3 ground;
  #ifdef IMPACT
    float period=.41+.16*style.z;
    float cycle=t/period+seed.y;
    age=fract(cycle)*period-.137;
    // A new contact site each time, but stationary throughout the bounce.
    vec2 site=fract(seed.xz+floor(cycle)*vec2(.7548777,.5698403))*span;
    p.xz=cameraPosition.xz+mod(site-cameraPosition.xz,span)-span*.5;
    ground=surface(p.xz);
    p.y=ground.x+.006;
    if(position.z>1.5){
      if(age<0. || age>.293) return;
      kind=2.;radius=.016+age*(.35+.21*style.w);
      float pool=.5+.5*sin(1.76*p.x+.72*p.z+sin(p.z*3.));
      strength=(1.-smoothstep(.02,.293,age))*(ground.x< -8.?.63:.08+.26*pool);
    }else if(age>=0. || position.z>.5){
      float secondary=position.z;
      age-=secondary*.012;
      float life=(.129+.109*size)*(1.-.29*secondary);
      if(age<0. || age>life) return;
      float a=style.w*6.283+secondary*2.41;
      vec2 side=vec2(cos(a),sin(a))*(.15+.34*style.y+.26*secondary)+.036*v.xz;
      p.xz+=side*age;
      p.y+=age*(4.91*(life-age)+ground.y*side.x);
      v=vec3(side.x,4.91*(life-2.*age),side.y);
      kind=1.;strength=(1.-smoothstep(.45,1.,age/life))*(1.-secondary*.28);
      extent=.019;radius=.0031+size*.0032;
    }else{
      p+=v*age;
      strength=smoothstep(-.137,-.08,age);
    }
  #else
    vec3 offset=seed.xyz*span+speed*t;
    offset.xz+=drift;
    p=cameraPosition+mod(offset-cameraPosition,span)-span*.5;
    ground=surface(p.xz);
    strength=smoothstep(.02,.82,p.y-ground.x);
    if(p.y>6.) ground.z=1.;
  #endif
  vec3 delta=p-cameraPosition;
  float dist=length(delta);
  #ifdef IMPACT
    float edge=length(delta.xz);
    strength*=1.-smoothstep(11.,19.,dist);
  #else
    float edge=dist;
  #endif
  if(aboard>.5 && (dist<1.92 || (abs(p.x-bus.x)<6. && abs(p.z-bus.y)<1.57))) return;
  power*=strength*ground.z*(1.-smoothstep(.39,.5,edge/span))*smoothstep(.55,1.45,dist);
  vec3 eye=mat3(viewMatrix)*delta;
  if(power<.001 || eye.z>-.26 || any(greaterThan(abs(eye.xy*vec2(projectionMatrix[0][0],projectionMatrix[1][1])),vec2(.7-eye.z)))) return;
  float glint=.5+.5*sin(dot(p,vec3(.71,1.46,.63))+style.z*54.);
  float px=max(.0001,-eye.z*pixel);
  vec3 colour=illumination(p,glint);
  float energy=(.49+.51*size)*(.71+.53*glint*glint);
  if(kind>1.5){
    st=vec2(position.x,position.y*2.-1.);
    vec2 offset=st*radius;
    delta+=vec3(offset.x,ground.y*offset.x,offset.y);
    power*=smoothstep(.02,.18,abs(delta.y-ground.y*delta.x)/dist);
    light=vec4(colour,energy*power);
  }else{
    v.xz-=travel;
    vec3 side=normalize(cross(v,delta));
    float defocus=kind<.5?.008*(1.-smoothstep(.62,2.65,dist)):0.;
    float width=sqrt(radius*radius+1.92*px*px+defocus*defocus);
    float duration=min(extent,.148*dist/max(.1,length(v)));
    float along=position.y-.5;
    // Rounded beads still subtend a disc at the apex and when viewed end on.
    vec3 trail=v*duration+cross(delta,side)*(1.87*width/dist);
    delta+=trail*along+side*position.x*width;
    delta.y=max(delta.y,ground.x-cameraPosition.y+.002);
    // Finite shutter: retain subpixel energy at distance without drawing
    // needle-thin aliased lines or turning the nearest drops into rods.
    float alpha=(kind>.5?.68:.445)*energy*sqrt(radius/width);
    if(kind>.5) colour*=1.38;
    light=vec4(colour,alpha*power);
    st=vec2(position.x,along*2.);
  }
  shape=vec3(kind,style.w,age);
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*delta,1.);
}`;
const weatherFS=`
varying vec2 st;
varying vec4 light;
varying vec3 shape;
void main(){
  float profile;
  if(shape.x>1.5){
    float r=length(st), aa=clamp(fwidth(r)*.54,.023,.38);
    float rim=1.-smoothstep(0.,aa+.068,abs(r-.768));
    float echo=1.-smoothstep(0.,aa+.05,abs(r-.49));
    float broken=.56+.44*sin(dot(st,vec2(4.,7.))+shape.y*13.);
    profile=(rim*broken+.36*echo*(1.-broken))*(.041/aa);
  }else{
    // An MSAA centroid can fall beyond a subpixel triangle's edge.
    float x=max(0.,1.-st.x*st.x), h=st.y;
    float tail=smoothstep(-1.,-.22,h)*(1.-smoothstep(.56,1.,h));
    float head=1.-smoothstep(.0,.34,abs(h-.49+.42*shape.y));
    profile=x*x*(shape.x>.5?(1.-h*h):tail*(.57+.67*head));
  }
  gl_FragColor=vec4(light.rgb,clamp(light.a*profile,0.,.77));
}`;

// Return stroke in the western cloud bank. A seeded channel is held through
// both pulses; individual leaders fork off actual vertices of the parent.
function lightning(g, epoch) {
  const random=rng(169121+epoch*11239), jitter=()=>random()*2-1;
  const {start,end}=g.attributes;
  let count=0;
  function segment(a,b,w,v){
    if(count>=start.count)return;
    start.setXYZW(count,a.x,a.y,a.z,w);end.setXYZW(count,b.x,b.y,b.z,v);count++;
  }
  function leader(a,b,steps,width,level){
    const pts=[a];
    function split(p,q,n){
      if(!n){pts.push(q);return;}
      const m=p.clone().lerp(q,.42+.16*random()), d=p.distanceTo(q)*(.125+.04*level+(n<5?.055:0));
      m.x+=d*jitter();m.y+=.62*d*jitter();m.z+=1.42*d*jitter();
      split(p,m,n-1);split(m,q,n-1);
    }
    split(a,b,steps);
    const N=pts.length-1;
    const weight=i=>width*(level?1-.98*Math.pow(i/N,1.6):1-.23*i/N);
    for(let i=0;i<N;i++) segment(pts[i],pts[i+1],weight(i),weight(i+1));
    if(level>=2)return;
    const branches=level?3:11;
    for(let i=0;i<branches;i++) {
      const p=pts[Math.floor((.04+.82*(i+random())/branches)*N)];
      const scale=(.37+random()*.76)*Math.min(p.y*.83,level?65:200);
      const dir=(i%2?1:-1)*(.34+.82*random());
      const q=p.clone().add(new T.Vector3(jitter()*.56,-(.14+random()*.84),dir).multiplyScalar(scale));
      leader(p,q,level?3:5,width*(.28+random()*.33),level+1);
    }
  }
  const x=-756+jitter()*81, z=-66+jitter()*38;
  const top=new T.Vector3(x,766,z-84), foot=new T.Vector3(x+124,-15,z+32);
  // A bank of mist at the channel, in front of the brighter distant sky.
  // Negative weights denote broad scattering rather than ionised air.
  segment(top.clone().setY(342),top,-722,-.49);
  segment(top.clone().setY(639),top,-345,.24);
  segment(foot.clone().setY(32),foot,-108,.22);
  leader(top,foot,7,1,0);
  start.needsUpdate=end.needsUpdate=true;
  return count;
}
const boltVS=`
attribute vec4 start,end;
uniform float pixel;
varying vec4 channel;
varying vec2 st;
void main(){
  vec3 a=mat3(viewMatrix)*(start.xyz-cameraPosition), b=mat3(viewMatrix)*(end.xyz-cameraPosition);
  vec3 p=a;
  st=vec2(position.x,position.y*2.-1.);
  if(start.w<0.){
    p+=mat3(viewMatrix)*vec3(0.,st.y,st.x)*(-start.w);
    channel=vec4(-1.,end.w,0.,0.);
  }else{
    vec3 mid=(a+b)*.5, side=normalize(cross(b-a,mid)), axis=normalize(cross(mid,side));
    float halfLen=dot(b-a,axis)*.5, px=max(.1,-mid.z*pixel);
    float y=mix(start.y,end.y,position.y);
    float w=mix(start.w,end.w,position.y)*(1.-smoothstep(563.,766.,y))*smoothstep(-8.,28.,y);
    float pad=5.+9.*start.w+px;
    p=mix(a,b,position.y)+pad*(side*st.x+axis*st.y);
    st*=vec2(pad,pad+halfLen);
    channel=vec4(halfLen,w,px,start.w);
  }
  gl_Position=projectionMatrix*vec4(p,1.);
}`;
const boltFS=`
uniform float flare, retrace;
varying vec4 channel;
varying vec2 st;
void main(){
  vec3 glow=vec3(.36,.46,1.);
  vec3 col;float opacity=0.;
  if(channel.x<0.){
    float weight=max(0.,exp(-dot(st,st)*4.)-.019);
    opacity=max(0.,-channel.y)*weight;
    col=glow*max(0.,channel.y)*weight+vec3(.057,.089,.161)*opacity;
  }else{
    float h=channel.x,w=channel.y,px=channel.z;
    float d=length(vec2(st.x,max(abs(st.y)-h,0.)));
    float rad=1.03*w;
    float core=1.-smoothstep(max(0.,rad-.49*px),rad+.68*px,d);
    float scatter=exp(-d/(1.+3.45*w))*min(1.,h*.49);
    float pulse=mix(1.,.32+.8*smoothstep(.45,.77,channel.w),retrace);
    col=pulse*(vec3(.86,.93,1.)*core*min(4.7,7.5*w/px)+glow*(.76*w*scatter));
  }
  gl_FragColor=vec4(col,opacity)*flare;
}`;

export function buildCloudburst(scene,ctx) {
  const group=new T.Group();group.name='Cloudburst';group.visible=false;scene.add(group);
  const u={};
  for(const k of ['t','rain','night','flare','retrace','pixel','old','aboard','outerMap']) u[k]={value:0};
  for(const k of ['drift','wind','travel','bus']) u[k]={value:new T.Vector2()};
  u.basin={value:null};
  function add(name,g,bolt=false,hits=false){
    const material=new T.ShaderMaterial({uniforms:u,defines:hits?{IMPACT:1}:{},
      vertexShader:bolt?boltVS:weatherVS,fragmentShader:bolt?boltFS:weatherFS,
      transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,forceSinglePass:true,
      premultipliedAlpha:bolt});
    if(!bolt)transient(material);
    const mesh=new T.Mesh(g,material);mesh.name=name;mesh.frustumCulled=false;mesh.renderOrder=bolt?1:5;
    group.add(mesh);
    let count=g.instanceCount;
    mesh.onBeforeRender=(r,s,c)=>{
      // Lens switches mirror after the simulation step. Zero instances skips
      // the GL draw itself in r169, including on frames with both reflections.
      g.instanceCount=ctx.u.mirror.value?0:count;
      u.pixel.value=2/(c.projectionMatrix.elements[5]*(r.getRenderTarget()?.height||r.domElement.height));
    };
    return {mesh,setCount:n=>{count=n;}};
  }
  add('Wind shear',showerField(ctx.compact?6900:12000,false));
  const impacts=add('Rebounds & capillary wakes',showerField(ctx.compact?1320:2200,true),false,true);
  const g=cards(768);
  for(const k of ['start','end']) g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(768*4),4).setUsage(T.DynamicDrawUsage));
  const strike=add('Return stroke',g,true);
  let lastEpoch=-1,survey;
  return function update({time=0,camera,night=0,shower=0,burst=0,era=false,aboard=false,boating=false,reduced=false,player,launch}) {
    group.visible=shower>.001;
    if(!group.visible)return;
    if(!u.basin.value||survey!==ctx.district){
      u.basin.value?.dispose();survey=ctx.district;u.basin.value=catchment(survey);
      u.outerMap.value=survey?.key==='hill'?2:survey?.key==='old'?3:survey?.key==='crystal'?4:survey?.key?1:0;
    }
    u.t.value=time;u.rain.value=shower;u.night.value=night;u.old.value=era?1:0;
    u.aboard.value=aboard?1:0;
    if(aboard) u.bus.value.set(player?.x??camera.position.x,player?.z??camera.position.z);
    // Integrated gust and its derivative, with a relative shutter for vehicles.
    u.drift.value.set(1.39*Math.sin(.65*time),1.27*Math.cos(.81*time));
    u.wind.value.set(.9035*Math.cos(.65*time),-1.0287*Math.sin(.81*time));
    const ride=boating?launch:aboard?player:null;
    const yaw=ride?.yaw??0, speed=(ride?.speed||0)*.76;
    u.travel.value.set(speed*Math.sin(yaw),-speed*Math.cos(yaw));
    impacts.mesh.visible=camera.position.y<19;
    u.flare.value=reduced?0:Math.min(1,burst)*shower;
    strike.mesh.visible=u.flare.value>.001;
    // Both pulses come from the host's burst envelope, 4.23 s and 4.43 s.
    const epoch=Math.floor(time/16.3);
    u.retrace.value=time-epoch*16.3>4.33?1:0;
    if(strike.mesh.visible && lastEpoch!==epoch){lastEpoch=epoch;strike.setCount(lightning(g,epoch));}
  };
}
