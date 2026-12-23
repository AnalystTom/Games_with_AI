import * as T from 'three';
import {LitSurface} from './pbr.mjs';
import {betweenCamera} from './kerb.mjs';

// All models face +X in their own space. Local +Z is the driver's side;
// the public yaw, unlike the modelling basis, is measured from -Z.
const PI = Math.PI, TAU = 2 * PI, sides = [-1, 1];
const {sin, cos, min, max, sqrt, abs} = Math;
const road = -.14, start = -198, end = 508, span = end - start;
const mix = (a,b,t) => a+(b-a)*t;
const steps = (n, fn) => Array.from({length:n+1}, (_,i) => fn(i/n,i));
const smooth = t => (t = min(1,max(0,t)), t*t*(3-2*t));
const uv = (x,y) => [x/3584,1-y/1856];
const blank = uv(4,4);

// Material record: albedo, roughness, metalness, night emission, surface kind.
// Using a vertex record keeps an entire vehicle, including its lamps, in one draw.
const seal = [0x101217,.59], trim = [0x262830,.36,.28], gap = [0x08090c,.87];
const satin = [0x858990,.34,.63], chrome = [0xdde1e3,.185,.84];
const enamel = [0xffffff,.225,.39,0,4], red = [0xdc1221,.27,.23];
const glass = [0x152633,.137,.31,0,3];
const beam = [0xfff4df,.22,.08,5.2,7], led = [0xe1f4ff,.2,.15,3.4,7];
const stop = [0xf62116,.23,.21,3.55,7], ruby = [0xa00812,.28,.27,.48];
const amber = [0xff8712,.29,.21,.62], handrail = [0xfbb428,.41,.24,.24];
const plate = [0xffffff,.36,.15,.22,5], blind = [0xffffff,.4,.05,1.95,6];
const colours = new Map();
function linear(c) {
  if (!colours.has(c)) colours.set(c,new T.Color(c));
  return colours.get(c);
}

// Write indexed patches directly rather than creating and merging thousands of meshes.
class Skin {
  constructor(lod) {
    this.lod=lod; this.near=lod===0; this.far=lod===2;
    this.pos=[]; this.rgb=[]; this.mat=[]; this.uv=[]; this.idx=[];
  }
  vertex(p,style,st=blank) {
    const [c,r=.69,m=0,e=0,k=0] = typeof style==='number'?[style]:style;
    const col=linear(c);
    this.pos.push(...p); this.rgb.push(col.r,col.g,col.b); this.mat.push(r,m,e,k); this.uv.push(...st);
  }
  grid(rows,style,tex) {
    const n=rows[0].length;
    for(let j=0;j<rows.length;j++) for(let i=0;i<n;i++) {
      const a=this.pos.length/3;
      this.vertex(rows[j][i],style,tex?.[j][i]);
      if(i&&j) this.idx.push(a-n-1,a-n,a-1, a-1,a-n,a);
    }
  }
  quad(a,b,c,d,mat) { this.grid([[a,b],[d,c]],mat); }
  fan(points,style) {
    const a=this.pos.length/3;
    for(const p of points) this.vertex(p,style);
    for(let i=2;i<points.length;i++) this.idx.push(a,a+i-1,a+i);
  }
  box(x,y,z,l,h,w,mat) {
    const p=(a,b,c)=>[x+a*l/2,y+b*h/2,z+c*w/2];
    for(const s of sides) {
      this.quad(p(s,-1,-1),p(s,1,-1),p(s,1,1),p(s,-1,1),mat);
      this.quad(p(-1,s,-1),p(-1,s,1),p(1,s,1),p(1,s,-1),mat);
      this.quad(p(-1,-1,s),p(1,-1,s),p(1,1,s),p(-1,1,s),mat);
    }
  }
  // Tapered tube with optional end caps, also used for round lamps and shafts.
  tube(p,q,r,mat,n=5,r2=r,caps=false) {
    const axis=new T.Vector3().fromArray(q).sub(new T.Vector3().fromArray(p)).normalize();
    const u=new T.Vector3(0,1,0);
    if(abs(axis.y)>.95) u.set(0,0,1);
    u.cross(axis).normalize(); const v=axis.clone().cross(u);
    const row=(pt,R)=>steps(n,t=>new T.Vector3().fromArray(pt).addScaledVector(u,R*cos(t*TAU)).addScaledVector(v,R*sin(t*TAU)).toArray());
    const a=row(p,r), b=row(q,r2);
    this.grid([a,b],mat);
    if(caps) {this.fan(a.slice(1),mat); this.fan(b.slice(1),mat);}
  }
  ball(x,y,z,rx,ry,rz,mat,n=8,m=4) {
    this.grid(steps(m,s=>steps(n,t=>[x+rx*cos(t*TAU)*sin(s*PI),y+ry*cos(s*PI),z+rz*sin(t*TAU)*sin(s*PI)])),mat);
  }
  // Upright decal, correctly handed on all four sides. `axis` is the face normal.
  decal(x,y,z,w,h,axis,mat,u,v,du,dv) {
    const p=(a,b)=> [x+a*w*axis[1],y+b*h,z-a*w*axis[0]];
    this.grid([[p(-.5,-.5),p(.5,-.5)],[p(-.5,.5),p(.5,.5)]],mat,
      [[uv(u,v+dv),uv(u+du,v+dv)],[uv(u,v),uv(u+du,v)]]);
  }
  registration(x,y,d) {
    if(this.far) return;
    this.box(x,y,0,.025,.132,.548,seal);
    this.decal(x+d*.014,y,0,.519,.108,[d,0],plate,2761,d>0?557:615,258,52);
  }
  geometry() {
    const g=new T.BufferGeometry();
    for(const [name,values,size] of [['position',this.pos,3],['color',this.rgb,3],['surface',this.mat,4],['uv',this.uv,2]]) {
      g.setAttribute(name,new T.Float32BufferAttribute(values,size));
    }
    g.setIndex(this.idx);g.computeVertexNormals();
    return g;
  }
}

// A small, view-dependent horizon reflection supplements Standard's environment
// lighting. The reflected parapet, sky and lamp standards move in world space.
function finish(map,night,windowPass,skyline,blinds) {
  const material=new LitSurface({map,vertexColors:true,side:T.DoubleSide,
    transparent:windowPass,depthWrite:!windowPass,roughness:1,metalness:1});
  material.forceSinglePass=true;
  material.customProgramCacheKey=()=>`london-traffic-${windowPass}`;
  material.onBeforeCompile = shader => {
    shader.uniforms.uDusk=night;
    shader.uniforms.uSkyline={value:skyline};
    shader.uniforms.uBlinds={value:blinds};
    const vary=`varying vec4 vSurface; varying vec4 vTraffic; varying vec3 vTrafficPos;\n`;
    shader.vertexShader='attribute vec4 surface; attribute vec4 traffic;\n'+vary+shader.vertexShader
      .replace('#include <color_vertex>',`
        vSurface=surface; vTraffic=traffic; vColor=color;
        if(surface.w==4.) vColor*=instanceColor;
        if(surface.w==5.) vMapUv.y-=traffic.y*(132./1856.);
        if(surface.w==6.){
          if(traffic.z<4.) vMapUv.y-=traffic.z*(128./1856.);
          else vMapUv=vec2((vMapUv.x*3584.-2752.)/752.,1.-((1.-vMapUv.y)*1856.-8.+(traffic.z-4.)*128.)/1536.);
        }
      `).replace('#include <project_vertex>',`
        vTrafficPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>
      `);
    shader.fragmentShader='uniform float uDusk; uniform sampler2D uSkyline, uBlinds;\n'+vary+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float k=floor(vSurface.w+.5);
        vec4 ink=k==6.&&vTraffic.z>=4.?texture2D(uBlinds,vMapUv):texture2D(map,vMapUv);
        bool panel=(k==1. || k==2.);
        bool pane=k==8. || (panel && ink.a<.58);
        ${windowPass?'if(!pane)discard;':'if(k==1. && pane)discard;'}
        if(vTraffic.x<.999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>vTraffic.x) discard;
        diffuseColor.rgb*=ink.rgb;
      `)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=pane?.155:vSurface.x;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=vSurface.y;')
      .replace('#include <emissivemap_fragment>',`
        float lit=uDusk*vSurface.z;
        if(k==7.) lit+=.6;
        if(k==6.) lit+=.27;
        totalEmissiveRadiance+=diffuseColor.rgb*lit;
      `)
      .replace('#include <opaque_fragment>',`
        bool polished=pane || k==3.;
        if(roughnessFactor<.43){
          vec3 V=normalize(vViewPosition);
          vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
          float glancing=pow(1.-clamp(dot(V,normal),0.,1.),4.);
          float dist=abs(13.15*sign(R.z)-vTrafficPos.z)/max(.15,abs(R.z));
          float ht=vTrafficPos.y+dist*R.y;
          float xx=vTrafficPos.x+dist*R.x;
          float rail=1.-smoothstep(1.06,1.40,ht);
          float post=abs(fract((xx-5.)/24.)-.5)*24.;
          float pole=(1.-smoothstep(.025,.15,post))*(1.-smoothstep(5.3,5.55,ht))*smoothstep(.15,.41,abs(R.z));
          vec2 angle=vec2(atan(R.z,R.x+1e-5)*.159155-vTrafficPos.x*.00038*R.z,.493+.93*R.y);
          vec3 env=texture2D(uSkyline,angle,roughnessFactor*4.-.64).rgb;
          env=mix(env,vec3(.022,.042,.041),max(rail,pole)*.79);
          env=mix(vec3(.046,.047,.054),env,smoothstep(-.29,-.053,R.y));
          env*=mix(vec3(1.),vec3(.058,.09,.18),uDusk);
          env+=vec3(1.,.67,.35)*uDusk*1.72*(1.-smoothstep(.12,.48,length(vec2(post,ht-5.47))));
          float weight=polished?.166+.34*glancing:mix(.04+.17*glancing,.54+.24*glancing,metalnessFactor*metalnessFactor);
          outgoingLight+=env*weight*(1.-smoothstep(.26,.43,roughnessFactor)*.82);
          ${windowPass?`diffuseColor.a=mix(k==8.?.815:.694,.49,uDusk)+.149*glancing;
            // Much less of the bus's exterior skyline reflection from inside the upper deck.
            if(cameraPosition.y>3.&&cameraPosition.y<4.3&&vTrafficPos.y>2.9&&length(vViewPosition)<2.6)
              diffuseColor.a=.096+.197*glancing;
            outgoingLight+=vec3(.044,.032,.017)*uDusk*step(1.16,vTrafficPos.y);`:''}
        }
        #include <opaque_fragment>
      `);
  };
  return material;
}

// The arch opening is part of the silhouette, not a black circle on the side.
function arch(x,r,h,base,n) {
  return [[x-r,base],...steps(n,t=>[x-r*cos(PI*t),h+r*sin(PI*t)]),[x+r,base]];
}
function wheelWell(b,curve,s,w,rim,lip) {
  const strip=(points,z)=>points.map(([x,y])=>[x,y,z*s]);
  b.grid([strip(curve,w),strip(curve,w-.31)],gap);
  if(b.far) return;
  const x0=(curve[0][0]+curve.at(-1)[0])*.5;
  const y0=curve[1][1];
  const outside=curve.map(([x,y])=>[x+(x-x0)*lip,y+max(0,y-y0)*lip]);
  b.grid([strip(curve,w+.002),strip(curve,w+.023),strip(outside,w+.025),strip(outside,w-.006)],rim);
}

// Bus shell. Both windscreens wrap around the A pillars; the nose also rolls
// away vertically above the destination box. Map the artwork by arc length.
const busAxles=[-3.095,2.884];
function busBody(b,panes) {
  const mat=[0xffffff,.29,.23,0,b.far?2:1];
  // height, beam radius, nose, tail
  const levels=[
    [.19,1.228,5.536,5.52],[.26,1.25,5.584,5.57],[.50,1.26,5.61,5.585],
    [1.22,1.26,5.61,5.584],[1.89,1.26,5.605,5.577],[2.51,1.257,5.57,5.57],
    [2.9,1.254,5.531,5.56],[3.55,1.248,5.495,5.548],[3.99,1.229,5.437,5.518],
    [4.20,1.192,5.38,5.468],[4.297,1.139,5.308,5.392],[4.345,1.027,5.232,5.298]
  ];
  const profile=b.far?[levels[0],levels[3],levels[6],levels[8],levels[11]]:levels;
  const band=profile.filter(p=>p[0]>=1.22);
  const patch=(rows,st)=>{b.grid(rows,mat,st);panes?.grid(rows,mat,st);};
  for(const s of sides) {
    const v0=s===1?896:1824;
    const sideTex=(x,y)=>uv(1048+s*x*200,v0-y*200);
    const edges=busAxles.map(x=>arch(x,.601,.5,.19,b.near?16:b.far?5:9));
    const cut=[[-5.16,.19],...edges[0],...edges[1],[5.16,.19]];
    b.grid([cut.map(([x,y])=>[x,y,s*1.26]),cut.map(([x])=>[x,1.22,s*1.26])],mat,
      [cut.map(([x,y])=>sideTex(x,y)),cut.map(([x])=>sideTex(x,1.22))]);
    // Door leaves have glass right down to step height.
    if(panes && s===-1) panes.grid(
      [.19,1.22].map(y=>sides.map(a=>[a*5.16,y,s*1.26])),mat,
      [.19,1.22].map(y=>sides.map(a=>sideTex(a*5.16,y))));
    for(const edge of edges)wheelWell(b,edge,s,1.26,[0xb70b19,.33,.22],.065);
    patch(band.map(([y,w])=>sides.map(a=>[a*5.16,y,s*w])),
          band.map(([y])=>sides.map(a=>sideTex(a*5.16,y))));
    const n=b.near?7:b.far?2:4;
    const arc=steps(n,t=>[cos(PI*t/2),sin(PI*t/2),.915+.615*t]);
    const outline=[...arc.slice().reverse().map(([a,c,t])=>[a,c,-t]),[1,0,0],...arc];
    const rows=profile.map(([y,w,front,rear])=>outline.map(([a,c,t])=>{
      const z=t===0?0:Math.sign(t)*(.915+(w-.915)*c);
      return [s*(5.16+a*((s>0?front:rear)-5.16)-(t===0?0:.024*a)),y,z];
    }));
    patch(rows,profile.map(([y])=>outline.map(([, ,t])=>uv(2418-200*t*s,v0-y*200))));
    b.fan(rows.at(-1),red);
  }
  b.quad([-5.16,4.345,-1.027],[5.16,4.345,-1.027],[5.16,4.345,1.027],[-5.16,4.345,1.027],red);
  b.box(0,.327,0,10.48,.22,1.89,seal);
  if(!b.far){
    b.box(-2.51,4.379,0,3.94,.078,1.493,[0xb91923,.45,.17]);
    b.box(2.76,4.362,0,.87,.055,.75,red);
    for(const s of sides) b.box(-2.42,4.421,s*.48,3.36,.012,.25,trim);
  }
}

function roundLight(b,x,y,z,r,light,dir=1,rim=chrome) {
  if(!b.far) b.tube([x-.037*dir,y,z],[x,y,z],r,rim,b.near?16:8,r*.95,true);
  const p=[x+.006*dir,y,z];
  if(b.near) {
    b.tube([x,y,z],p,r*.85,seal,16,r*.85,true);
    b.ball(p[0],y,z,.021,r*.754,r*.754,light,10,5);
  } else {
    b.fan(steps(7,t=>[p[0],y+r*.82*cos(t*TAU),z+r*.82*sin(t*TAU)]).slice(1),light);
  }
}

function busTrim(b) {
  b.decal(5.578,2.732,0,1.954,.388,[1,0],blind,2761,17,542,110);
  b.decal(-5.589,2.687,-.718,.521,.366,[-1,0],blind,3321,17,158,110);
  b.decal(2.473,2.176,-1.276,1.548,.307,[0,-1],blind,2761,17,542,110);
  b.registration(5.63,.514,1);b.registration(-5.607,.336,-1);
  if(!b.far) {
    b.box(5.545,2.73,0,.06,.418,2.048,seal);
    b.box(-5.566,2.687,-.718,.041,.403,.555,seal);
    b.box(2.473,2.176,-1.23,1.654,.359,.088,seal);
  }
  for(const s of sides){
    const z=s*.919;
    if(!b.far){
      // Black teardrop nacelle fitted into the radiused front valance.
      const bezel=[[.766,.398],[1.026,.435],[1.099,.608],[1.127,.99],[.946,.959],[.8,.684]];
      b.fan(bezel.map(([u,y])=>[5.692-u*.093,y,u*s]),seal);
    }
    roundLight(b,5.634,.586,z,.128,beam);
    roundLight(b,5.613,.824,s*1.006,.072,led);
    roundLight(b,-5.551,1.276,s*1.099,.093,stop,-1,seal);
    roundLight(b,-5.559,1.516,s*1.099,.086,ruby,-1,seal);
    if(b.far) continue;
    roundLight(b,5.592,.929,1.056*s,.041,amber);
    roundLight(b,-5.546,1.734,s*1.099,.073,amber,-1,seal);
    b.box(-5.568,.547,.967*s,.031,.064,.245,ruby);
    b.tube([5.26,2.438,1.202*s],[5.56,2.398,1.427*s],.024,seal,6);
    b.tube([5.56,2.398,1.427*s],[5.641,2.12,1.427*s],.022,seal,6);
    b.ball(5.637,2.046,1.427*s,.088,.209,.114,seal,8,5);
    b.ball(5.596,2.046,1.427*s,.055,.175,.097,satin,8,4);
    if(!b.near) continue;
    const off=s*.536;
    b.tube([5.635,1.071,off-.28],[5.642,1.254,off+.142],.016,seal,6);
    b.tube([5.631,1.155,off-.35],[5.64,1.324,off+.433],.017,seal,5);
    b.tube([5.636,1.065,off-.28],[5.638,1.08,off-.135],.026,trim);
    for(const x of [-3.86,-2.32,2.061,3.681]) b.box(x,.387,s*1.265,.078,.025,.014,amber);
  }
  if(b.far) return;
  for(const [x,w] of [[-4.505,1.232],[.144,1.422],[4.471,1.27]]) {
    for(const t of [-.5,0,.5]) b.box(x+t*w,1.373,-1.269,.029,2.27,.023,seal);
    b.box(x,.239,-1.159,w,.052,.27,satin);
    for(const s of sides) b.tube([x+s*.147,.655,-1.191],[x+s*.147,1.954,-1.191],.019,handrail);
    if(b.near)for(const t of [-.45,.45]) b.box(x+t*w,2.534,-1.269,.089,.07,.056,trim);
  }
}

const coats=[0x23202b,0x344354,0x835046,0x24312f,0x756760,0x292131,0x20305a,0x434046];
const skin=[0xb17752,0x714737,0xce9873,0xa96f50,0x815043];
function seated(b,x,y,z,id,driver=false) {
  const coat=[coats[id%8],.89,0,.16], face=[skin[id%5],.89,0,.15];
  const height=.954+.027*(id%5), dz=.014*((id%5)-2);
  // Seat cushion is the modelling datum; bodies lean back into the squab.
  const hairstyle=id%6,hair=[0x3a2720,0x151316,0x302625,0x866242,0x51413a,0x282327][hairstyle];
  const px=x+(driver?.03:(id%3-1)*.05), py=y+.65*height, pz=z+dz;
  b.tube([x,y,z],[x-.063,y+.469*height,pz],.147,coat,7,.198,true);
  b.ball(px,py,pz,.109,.141,.099,face,8,5);
  b.ball(px-.023,py+.067,pz,.121,hairstyle===2?.135:.096,.113,hair,8,4);
  b.tube([x-.044,y+.39,pz],[px,py-.057,pz],.075,face,6);
  if(b.near){
    b.ball(px+.105,py-.01,pz,.023,.031,.023,face,6,3);
    b.ball(px-.071,py+.005,pz,.061,.11,.103,hair,7,4);
    if(hairstyle===4||hairstyle===2)b.ball(px-.083,py-.069,pz,.092,.172,.127,hair,7,4);
    if(hairstyle===0)b.ball(px-.133,py+.068,pz,.073,.073,.069,hair,7,4);
    if(driver || hairstyle===1) {
      b.box(px+.096,py+.009,pz,.026,.031,.168,trim);
      for(const s of sides)b.tube([px+.095,py+.009,pz+s*.077],[px-.02,py+.01,pz+s*.102],.007,seal,4);
    }
    for(const s of sides)b.ball(x-.04,y+.414*height,pz+s*.119,.092,.086,.091,coat,7,4);
  }
  if(driver || id%3===0) for(const s of sides){
    b.tube([x-.036,y+.42,z+s*.178],[x+.093,y+.158,z+s*.205],.074,coat,5,.062);
    b.tube([x+.093,y+.158,z+s*.205],[x+.341,y+(driver?.291:.128),z+s*.13],.062,coat,5,.043);
  }
}
function cabin(b) {
  if(b.far) return;
  const seat=[0x632633,.8,0,.21],shell=[0x292329,.72,0,.15];
  const warm=[0xffe8bd,.54,.05,2.33];
  b.box(0,2.658,0,10.129,.123,1.947,shell);
  b.box(-.076,4.216,0,10.266,.064,2.032,[0x998475,.87,0,.22]);
  b.box(-1.476,.858,.384,5.993,.693,1.558,shell);
  b.box(-4.701,1.221,.619,1.235,1.808,.918,seal);
  b.box(2.732,.771,-.314,1.688,.85,1.471,seal);
  b.box(5.099,.848,.547,.528,.556,1.129,trim);
  b.box(4.469,.747,.583,.487,.457,.468,seal);
  b.box(4.218,1.154,.583,.104,.777,.513,trim);
  seated(b,4.52,1.002,.573,6,true);
  b.tube([4.91,1.251,.577],[4.86,1.314,.577],.204,seal,12,.206,true);
  for(const s of sides){
    for(const [h,z] of [[2.507,.703],[4.151,.627]]) b.box(0,h,z*s,9.807,.02,.052,warm);
    for(const x of [-4.03,-2.59,-1.197,.303,1.645,3.393,4.106]) {
      b.tube([x,.356,s*.512],[x,2.559,s*.512],.018,handrail,b.near?6:4);
      b.tube([x,2.743,s*.327],[x,4.204,s*.327],.016,handrail,4);
    }
    for(const [h,z] of [[2.219,.501],[3.326,1.146]]) b.tube([-4.92,h,z*s],[4.853,h,z*s],.017,handrail,5);
    for(const x of [-4.12,-2.92,-1.53,-.13,1.28,2.68,4.09]) b.box(x,3.612,s*1.167,.059,1.17,.055,trim);
    // Paired seat backs and individual aisle-side grab handles.
    for(let deck=0;deck<2;deck++) for(let i=0;i<12;i++) {
      const x=4.639-i*.802;
      if(!deck && (x>1.623 || x< -3.664 || (s<0 && abs(x)<.917))) continue;
      if(deck && (s>0 && x>1.48 && x<3.875 || s<0 && x< -3.55)) continue;
      const y=deck?3.007:1.113, id=i*7+(s+1)*4+deck*5+3;
      const occupied=(id*3+i*i*7)%17<8 || deck && i===0 && s>0;
      b.box(x-.173,y+.219,s*.737,.091,.548,.814,shell);
      if(b.near) {
        b.box(x,y-.032,s*.737,.437,.103,.817,seat);
        for(const j of sides) {
          const z=s*.735+j*.207;
          b.box(x-.112,y+.201,z,.08,.501,.37,seat);
          b.tube([x-.168,y+.507,z-.141],[x-.168,y+.507,z+.141],.021,handrail,4);
        }
      }
      if(occupied) {
        if(b.near) seated(b,x+.046,y+.031,s*.929,id);
        else {
          b.box(x+.036,y+.33,s*.929,.304,.489,.345,coats[id%8]);
          b.ball(x+.073,y+.685,s*.929,.123,.165,.118,0x392d2b,5,3);
        }
      }
    }
  }
  for(const s of sides){
    const stairX=s>0?1.15:-2.628;
    for(let i=0;i<9;i++) b.box(stairX+s*(i*.231),.668+i*.213,s*.88,.266,.086,.589,trim);
    b.tube([stairX,1.482,s*1.165],[stairX+s*1.998,3.471,s*1.165],.024,handrail,6);
  }
}

// Parametric coachwork. Each vehicle has its own axle locations, belt line,
// A/C pillar rake, tumblehome, roof crown and overhangs, not a scaled car.
const forms={
  //                   L      W    tyre    axles      waist roof     lower/upper rear   upper/lower front   roof width
  cab:   ['cab',     4.61, 1.87, .354,[-1.39,1.43],  1.035,1.816,-2.054,-1.733, .554, .907,.781],
  saloon:['car',     4.77, 1.864,.331,[-1.43,1.48],   .941,1.442,-1.936,-1.071, .318,1.173,.712],
  estate:['car',     4.89, 1.91, .352,[-1.45,1.465],  .982,1.553,-2.348,-1.894, .301,1.195,.74],
  suv:   ['car',     4.48, 1.92, .371,[-1.329,1.352],1.072,1.687,-2.107,-1.689, .474,1.198,.774],
  hatch: ['car',     4.095,1.78, .316,[-1.26,1.236],  .939,1.481,-1.905,-1.394, .394,1.061,.688],
  van:   ['van',     5.29, 2.01, .367,[-1.532,1.667],1.098,2.123,-2.508,-2.463, .969,1.871,.918],
  bus:   ['bus',    11.22, 2.52, .504,busAxles],
  bike:  ['bike',    1.81, .605, .344,[-.539,.539]]
};

function car(b,model,panes) {
  const [type,length,width,r,axles,Y,H,rear,c0,c1,d,R]=forms[model];
  const taxi=type==='cab',van=type==='van',suv=model==='suv',long=model==='estate';
  const E=length/2,W=width/2,A=E-(taxi?.171:.206),B=van?.202:suv?.196:.149;
  const a=max(rear,-A+.036), G=W-(taxi?.108:van?.042:.066), lip=suv||van?trim:enamel;
  const cuts=axles.map(x=>arch(x,r+.052,r,B,b.near?14:b.far?4:7));
  const edge=[[-A,B],...cuts[0],...cuts[1],[A,B]];
  const h0=max(Y-.226,2*r+.06);
  const n=b.near?20:b.far?6:10;
  const floor=[0x111419,.82];
  b.quad([-A,B,G],[A,B,G],[A,B,-G],[-A,B,-G],floor);
  // Windows are defined once on the ruled surface and shared with the
  // chrome surrounds. The arched roof and windscreen meet without seams.
  const windowMat=panes?[0x101c23,.14,.28,0,8]:glass;
  const windshield=(s,t,u)=>[
    (s>0?mix(d,c1,t):mix(a,c0,t))+s*(1-u*u)*mix(.118,.083,t),
    mix(Y,H-.076,t)+(1-u*u)*mix(.032,.042,t),u*mix(G,R,t)];
  const sidePoint=(s,u,t)=>[
    mix(mix(a,c0,t),mix(d,c1,t),u),mix(Y,H-.076,t),s*mix(G,R,t)];
  const sideBand=(s,l0,r0,l1,r1,t0,t1,mat,target=b)=>{
    target.quad(sidePoint(s,l0,t0),sidePoint(s,r0,t0),sidePoint(s,r1,t1),sidePoint(s,l1,t1),mat);
  };
  for(const s of sides) {
    // Layered rocker and swage line. Split even the flat spans at the doors
    // so the later plan-view forming operation gives them a continuous bow.
    const lower=edge.map(([x,y])=>[x,y,s*W]);
    b.grid((b.far?[0,1]:[0,.131,.367,.75,1]).map(t=>lower.map(([x,y])=>[x,mix(y,h0,t),s*W])),enamel);
    for(const curve of cuts)wheelWell(b,curve,s,W,lip,suv?.117:.063);
    const rise=s>0?(taxi?.086:van?.177:.16):taxi?.074:van?.023:.047;
    const base=s>0?d:a, nose=s*A;
    const sections=b.far?[0,1]:[0,.24,.54,.79,.928,1];
    const deckHeight=t=>Y-rise*t**1.62;
    const shoulder=b.far?[[0,W],[.58,W+.014],[1,G]]:
      [[0,W],[.138,W-.005],[.197,W-.004],[.27,W+.008],[.574,W+.015],[.73,W+.009],[.91,mix(W,G,.275)],[.978,mix(W,G,.673)],[1,G]];
    // Model both ends and their adjoining half of each flank. The same
    // deck curve bounds the shoulder, the front fascia and the bonnet.
    for(const e of sides) {
      const sideRow=([t,w])=>[[(a+d)*.5,mix(h0,Y,t),e*w],...sections.map(u=>[mix(base,nose,u),mix(h0,deckHeight(u),t),e*w])];
      b.grid(shoulder.map(sideRow),enamel);
    }
    const endRow=(t,z)=>steps(n,j=>{
      const u=sin((j-.5)*PI);
      return [s*(A+(E-A)*sqrt(max(0,1-u**4))),mix(h0,deckHeight(1),t)+t*.042*(1-u*u),z*u];
    });
    const lowerCap=(y)=>endRow(0,W).map(([x,_,z])=>[x,y,z]);
    const top=endRow(1,G);
    b.grid([lowerCap(B),...(b.far?[]:[lowerCap(B+.093),lowerCap(B+.231)]),...shoulder.map(([t,w])=>endRow(t,w))],enamel);
    const hood=sections.map(t=>steps(n,(j,i)=>{
      const q=2*j-1, p=windshield(s,0,q);
      const crease=(taxi?.051:.023)*Math.exp(-(((abs(q)-.68)/.13)**2));
      return [mix(p[0],top[i][0],t),deckHeight(t)+mix((1-q*q)*.032,top[i][1]-deckHeight(1),t)+crease*sin(PI*t),mix(p[2],top[i][2],t)];
    }));
    b.grid(hood,enamel);
    if(b.near && (!van || s>0)) for(const j of [2,n-2]) for(let i=1;i<hood.length;i++) b.tube(hood[i-1][j],hood[i][j],.004,trim,4);
    if(s>0 || !van){
      const glassRows=[0,.93,1].map(t=>steps(n,j=>windshield(s,t,2*j-1)));
      (panes||b).grid(glassRows.slice(0,2),windowMat);
      b.grid(glassRows.slice(1),seal);
      if(!b.far) b.grid([0,.052].map(t=>steps(n,i=>{
        const p=windshield(s,t,2*i-1);p[0]+=.004*s;return p;
      })),seal);
    }else b.grid([0,1].map(t=>steps(n,i=>windshield(s,t,2*i-1))),enamel);
    // Uprights and quarter lights. On the van the rear three quarters are solid.
    const left=van?.643:taxi?.062:suv?.116:.091;
    const topLeft=van?.772:taxi?.062:.069;
    sideBand(s,0,left,0,topLeft,0,1,enamel);
    sideBand(s,.972,1,.963,1,0,1,enamel);
    sideBand(s,left,.972,topLeft,.963,0,1,windowMat,panes||b);
    if(!b.far){
      const rim=taxi||long?chrome:trim;
      for(const t of [0,1]) {
        const from=sidePoint(s,t?topLeft:left,t), to=sidePoint(s,t?.963:.972,t);
        b.tube(from,to,t?.018:.014,rim,5);
      }
      if(!van){
        for(const x of [taxi?-.169:-.201,...(taxi||long||suv?[-1.08]:[])]){
          b.tube([x,Y,G*s],[x-.057,H-.076,R*s],.055,seal,5);
          if(taxi) b.tube([x,Y,(G+.048)*s],[x-.057,H-.076,(R+.048)*s],.013,chrome,4);
        }
      }
      b.tube(sidePoint(s,.972,0),sidePoint(s,.963,1),.022,seal,5);
      b.tube(sidePoint(s,left,0),sidePoint(s,topLeft,1),.019,seal,5);
      // Rocker, handle recesses, door shut lines and boot loading strips.
      const x0=axles[0]+r+.058,x1=axles[1]-r-.058;
      b.box((x1+x0)*.5,B+.041,(W-.008)*s,x1-x0,.077,.04,taxi||suv||van?trim:enamel);
      if(b.near) {
        for(const x of van?[-1.1,.123,1.105]:[-.956,-.177,.978]) {
          const from=min(Y-.19,max(B+.063,...axles.map(k=>abs(x-k)<r+.074?r+sqrt((r+.074)**2-(x-k)**2):B)));
          const pts=[[x,from,W+.003],[x-.016,h0,W+.003],[x-.031,Y-.124,W+.018],[x-.015,Y-.068,W+.012],[x,Y,G]];
          for(let j=1;j<pts.length;j++) {
            const at=i=>[pts[i][0],pts[i][1],s*pts[i][2]];
            b.tube(at(j-1),at(j),.0045,seal,4);
          }
        }
        for(const x of (van?[.278]:[-.832,-.044])){
          b.ball(x,Y-.117,s*(W+.008),.118,.034,.018,trim,8,3);
          b.tube([x-.086,Y-.102,(W+.035)*s],[x+.086,Y-.102,(W+.035)*s],.019,taxi||long?chrome:enamel,6,.016,true);
        }
        b.tube([x0,B+.09,(W+.017)*s],[x1,B+.09,(W+.017)*s],.009,satin,4);
        if(van) {
          b.box(-1.043,Y-.227,s*(W+.002),2.581,.067,.022,trim);
          b.box(-1.043,Y-.213,s*(W+.018),2.518,.014,.013,satin);
          b.tube([-.034,Y,G*s],[.043,H-.076,R*s],.008,trim,4);
        }
      }
      // Mirrors and stalks.
      const mx=d-(van?.328:.234),my=Y+(van?.183:.092);
      b.tube([mx+.023,Y+.017,s*(G-.016)],[mx,my,s*(W+.108)],.032,trim,5);
      b.ball(mx,my+.026,s*(W+.099),.088,van?.157:.069,.128,taxi||van?trim:enamel,8,4);
      if(b.near) b.ball(mx-.042,my+.026,s*(W+.099),.051,van?.133:.055,.11,satin,7,4);
      if(suv||long) b.tube([c0+.061,H+.022,s*R*.826],[c1-.166,H+.022,s*R*.826],.022,satin,5);
    }
    // Round the screen headers into the roof with shared quarter-ellipse
    // sections. The gutter corners are part of the roof, not flat end caps.
    const corners=b.far?[0,1]:[0,.33,.67,1];
    const gutter=(x,t)=>[x,H-.076+.076*sin(t*PI/2),s*(R-.106*(1-cos(t*PI/2)))];
    b.grid(corners.map(t=>[gutter(c0,t),gutter(c1,t)]),enamel);
    const header=corners.map(t=>steps(n,j=>{
      const u=2*j-1,z=mix(R,R-.106,1-cos(t*PI/2));
      return [(s<0?c0:c1)+s*.083*(1-u*u),H-.076+.076*sin(t*PI/2)+(.042-.004*t)*(1-u*u),u*z];
    }));
    b.grid(header,enamel);
    if(s===1){
      const crown=header.at(-1);
      b.grid((b.far?[0,1]:[0,.13,.43,.72,.92,1]).map(t=>crown.map(([x,y,z])=>[mix(c0-(x-c1),x,t),y,z])),enamel);
    }
    carLamps(b,s,{taxi,van,suv,E,W,Y,A,B});
  }
  if(panes){
    b.box(-.082,Y-.121,0,E*1.408,.208,G*1.94,trim);
    b.box(d-.123,Y-.029,0,.329,.091,1.421,seal);
    for(const s of sides) {
      b.box(c1-.232,Y+.041,s*.412,.159,.326,.421,seal);
      b.ball(c1-.255,Y+.252,s*.412,.088,.114,.156,trim);
      if(!van)b.box(a+.483,Y+.075,s*.412,.146,.365,.409,trim);
    }
    seated(b,c1-.027,Y-(taxi||van?.321:.465),.4,1,true);
    b.tube([c1+.201,Y+.021,.4],[c1+.241,Y-.018,.4],.151,seal,10,.151,true);
    b.box(c1+.152,H-.185,0,.077,.072,.22,trim);
  }
  b.registration(E+.065,taxi?.319:van?.456:.371,1);
  b.registration(-E-.024,van?.49:.532,-1);
  if(taxi) {
    // TX-style radiator, bowed chrome surround and recessed vertical fins.
    inset(b,E+.052,.686,0,.657,.479,.075,chrome,gap);
    if(!b.far) for(let i=-8;i<=8;i++) {
      const z=i*.034;
      b.box(E+.056,.684,z,.016,.407,.009,chrome);
    }
    b.box(.449,H+.129,0,.202,.195,.641,seal);
    const sign=[0xffffff,.287,.12,2.67,7];
    b.decal(.554,H+.133,0,.583,.148,[1,0],sign,2762,1634,426,118);
    b.box(.345,H+.129,0,.016,.114,.548,amber);
    if(!b.far) {
      b.box(-E-.016,.339,0,.033,.096,.527,trim);
      b.decal(-E-.037,.339,0,.49,.071,[-1,0],[0xffffff,.5],2761,1773,428,54);
      b.box(-E-.019,.788,0,.029,.032,1.172,chrome);
      b.ball(E+.054,.907,0,.038,.022,.074,chrome);
      b.tube([E-.139,.946,-.119],[E-.139,.946,.119],.009,chrome,6);
      // Chrome coach line and relief along the flanks.
      for(const s of sides) {
        const stripe=[-1.025,-.58,0,.58,1.01];
        for(let j=1;j<stripe.length;j++)b.tube([stripe[j-1],.693,s*(W+.012)],[stripe[j],.693,s*(W+.012)],.011,chrome,5);
        b.box(-.036,B+.043,s*(W-.016),2.019,.077,.143,seal);
      }
    }
  } else {
    const h=van?.396:suv?.247:.194,mid=Y-.39;
    inset(b,E+.036,mid,0,van?1.081:suv?.973:.926,h,.062,suv?chrome:trim,gap);
    if(!b.far){
      for(let i=-2;i<=2;i++) b.box(E+.041,mid+i*h*.143,0,.014,.007,van?.931:.798,i===2?satin:trim);
      b.box(E+.046,mid+.023,0,.015,.012,.88,chrome);
      b.ball(E+.055,mid+.025,0,.019,.048,.048,chrome,12,6);
      b.ball(E+.068,mid+.025,0,.012,.034,.034,trim);
      b.ball(-E-.015,Y-.239,0,.019,.044,.054,satin);
      inset(b,E+.021,B+.102,0,1.132,.136,.047,trim,gap);
      b.box(-E+.024,B+.062,0,.072,.117,1.387,trim);
      if(van){
        b.tube([-E-.012,Y-.27,0],[-E-.004,Y,0],.012,seal,5);
        b.tube([-E-.006,Y,0],[c0-.091,H-.06,0],.012,trim,5);
        b.box(-E-.014,Y-.246,-.147,.035,.054,.178,trim);
        b.box(c0-.074,H-.121,0,.04,.047,.456,ruby);
        b.box(.012,1.489,0,.076,.98,1.769,trim);
      }
    }
  }
  // Form the panels and all their brightwork together. Roll the sills under,
  // pinch the ends in plan and emphasise the taxi's high separate wings.
  for(const skin of panes?[b,panes]:[b]) {
    const p=skin.pos;
    for(let i=0;i<p.length;i+=3){
      const x=p[i],y=p[i+1],z=p[i+2],u=abs(x)/E,v=abs(z)/W;
      const under=1-smooth((y-B)/.32),end=smooth((u-.737)/.272);
      const wing=taxi?smooth((x-.65)/.74)*smooth((v-.41)/.316)*smooth((y-.558)/.32):0;
      p[i]-=Math.sign(x)*end*(.074*v**3+.086*under+.025*smooth((y-Y+.207)/.20));
      p[i+1]+=wing*(.081-.113*smooth((x-A+.247)/.394))-.042*end*under;
      p[i+2]*=1-.054*end-.046*under-.017*(y-.558)**2+.014*wing;
    }
  }
}

// Recessed radiator aperture: broad radiused corners, lip and dark core.
function inset(b,x,y,z,w,h,r,bezel,inside) {
  const edge=(offset,depth)=>{
    const points=[];
    for(let k=0;k<4;k++){
      const cy=y+(k<2?1:-1)*(h/2-r),cz=z+(k===0||k===3?1:-1)*(w/2-r);
      for(const a of steps(b.far?1:4,t=>(t+k)*PI/2))points.push([x+depth,cy+(r-offset)*sin(a),cz+(r-offset)*cos(a)]);
    }
    return [...points,points[0]];
  };
  const inner=edge(.024,-.002);
  b.grid([edge(0,-.054),edge(0,0),edge(.013,.006),inner],bezel);
  b.fan(inner.slice(1),inside);
}

function carLamps(b,s,{taxi,van,suv,E,W,Y,A,B}) {
  if(taxi) {
    b.ball(A-.038,.702,s*.658,.208,.215,.229,enamel,b.near?12:7,b.near?7:4);
    roundLight(b,E+.039,.704,s*.667,.145,beam);
    roundLight(b,-E+.024,.746,s*.759,.091,stop,-1,chrome);
    if(!b.far){
      roundLight(b,E-.011,.462,s*.667,.058,amber);
      roundLight(b,-E+.02,.55,s*.759,.062,amber,-1,chrome);
      b.box(E-.051,.284,s*.524,.116,.091,.657,trim);
      b.box(E+.008,.313,s*.524,.022,.026,.656,chrome);
      b.box(-E+.055,.231,s*.486,.117,.103,.729,trim);
    }
  } else {
    // Swept lamp covers following the bumper corners with inset LED ribbons.
    for(const e of sides){
      if(e<0 && van) continue;
      const y=Y-(e>0?.29:.248);
      const ribbon=(t0,t1,h,offset,mat)=>{
        const row=t=>steps(b.far?3:9,a=>{
          const u=(van?.538:.479)+(van?.441:.498)*a;
          const q=t*h*(1-.49*a**3-.32*(1-a)**6);
          return [e*(A+(E-A)*sqrt(1-u**4)+offset),y+a*a*.082+q,s*W*u];
        });
        b.grid([row(t0),row(t1)],mat);
      };
      const h=van?.178:suv?.143:.123;
      ribbon(-.58,.58,h,.021,e>0?trim:ruby);
      ribbon(-.46,.43,h,.024,e>0?gap:ruby);
      ribbon(-.39,-.217,h,.026,e>0?led:stop);
      if(!b.far)ribbon(.302,.43,h,.027,e>0?satin:stop);
      if(b.near){
        for(const u of [.628,.783]){
          const x=A+(E-A)*sqrt(1-u**4)+.031;
          const h=y+.082*((u-.479)/.498)**2;
          b.ball(e*x,h,s*u*W,.021,.039,.051,satin,10,4);
          b.ball(e*(x+.014),h,s*u*W,.013,.024,.029,e>0?beam:stop);
        }
        b.ball(e*(A+.08),y+.068,s*.967*W,.024,.013,.024,amber);
      }
    }
    if(van){
      // A continuous housing under the red/white/amber lenses also closes
      // the change of section at the shoulder of the van.
      b.box(-E+.088,1.154,s*.832,.191,.722,.156,ruby);
      for(const [y,height,mat] of [[.909,.149,stop],[1.056,.079,amber],[1.16,.082,satin],[1.339,.208,stop]]){
        b.box(-E-.017,y,s*.832,.027,height,.114,mat);
      }
      if(!b.far){
        for(const h of [1.11,1.79])b.box(-E+.151,h,s*.741,.118,.048,.124,trim);
        const q=[[-2.289,1.24],[-2.265,1.904],[-1.173,1.927],[-.128,1.929],[-.118,1.24],[-2.289,1.24]];
        for(let j=1;j<q.length;j++){
          const point=([x,y])=>[x,y,s*(W-.036-.045*(y-1.24))];
          b.tube(point(q[j-1]),point(q[j]),.009,satin,4);
        }
      }
    }
    if(!b.far) {
      b.box(E-.017,B+.152,s*.665,.052,.107,.223,trim);
      b.box(E+.013,B+.163,s*.665,.017,.022,.174,led);
      b.box(-E+.018,B+.141,s*.689,.034,.046,.182,ruby);
    }
  }
}

// A wheel is a separate instanced rotor, normalised to unit radius. The
// moulded sidewall, lettering, disc, holes, hubs and spokes rotate together.
function wheel(b,kind) {
  const bus=kind==='bus', cycle=kind==='bike';
  const n=b.near?32:b.far?9:16;
  const row=(r,z)=>steps(n,t=>[cos(TAU*t)*r,sin(TAU*t)*r,z]);
  const rubber=[0x19191c,.75];
  if(cycle) {
    b.grid([row(.913,-.046),row(.988,-.046),row(1,.043),row(.913,.046),row(.913,-.046)],rubber);
    b.grid([row(.917,-.029),row(.874,0),row(.917,.029)],satin);
    if(b.far) return;
    b.tube([0,0,-.131],[0,0,.131],.065,chrome,8,.065,true);
    for(let i=0;i<(b.near?20:10);i++) {
      const a=i*TAU/(b.near?20:10);
      b.quad([0,0,0],[.9*cos(a),.9*sin(a),0],[.9*cos(a+.008),.9*sin(a+.008),0],[0,0,0],satin);
    }
    b.box(.76,0,0,.141,.057,.038,amber);
    return;
  }
  const face=.304;
  const section=b.near?[[.74,-.341],[.953,-.331],[1,-.225],[1,.201],[.969,.27],[.935,face]]:
    b.far?[[1,-.336],[1,face]]:[[.967,-.327],[1,.202],[.935,face]];
  b.grid(section.map(p=>row(...p)),rubber);
  b.fan(row(section[0][0],section[0][1]).slice(1),gap);
  const R=section.at(-1)[0];
  const rim=row(R,face); const center=bus?1344:816;
  const coords=p=>uv(3312+p[0]*254,center-p[1]*254);
  const origin=[0,0,face];
  const disk=[0xffffff,.42,.32];
  const base=b.pos.length/3;
  b.vertex(origin,disk,coords(origin));
  for(let i=0;i<n;i++) {
    b.vertex(rim[i],disk,coords(rim[i]));
    b.idx.push(base,base+i+1,base+1+(i+1)%n);
  }
  if(!b.near) return;
  const h=bus?.429:.334;
  b.tube([0,0,.297],[0,0,h],bus?.18:.16,satin,16,bus?.149:.145,true);
  b.tube([0,0,h],[0,0,h+.017],.092,trim,14,.079,true);
  if(!bus) {
    b.grid([row(.697,.308),row(.663,.328),row(.63,.308)],chrome);
    for(let i=0;i<5;i++) for(const s of sides) {
      const a=i*TAU/5;
      const p=(r,t,z)=>[r*cos(a+t*s),r*sin(a+t*s),z];
      const band=(z,offset)=>[p(.126,.023+offset,z),p(.661,.251+offset*.43,z-.017)];
      b.grid([band(.303,-.075),band(.352,-.063),band(.352,.171),band(.303,.171)],chrome);
    }
  } else {
    b.grid([row(.565,.308),row(.526,.329),row(.473,.31)],satin);
    for(let i=0;i<10;i++) {
      const x=.264*cos(i*TAU/10),y=.264*sin(i*TAU/10);
      b.tube([x,y,.306],[x,y,.364],.034,chrome,6,.034,true);
    }
  }
}

function cyclist(b){
  const n=b.near?8:5;
  const strut=(p,q,r,m=trim)=>b.tube(p,q,r,m,n);
  const seat=[-.216,.927,0], crank=[-.061,.328,0], back=[-.539,.344,0];
  const stem=[.384,.848,0], bar=[.431,1.041,0];
  const gear=[0x273748,.62,.04],jacket=[0xffffff,.65,.02,.045,4];
  for(const [p,q] of [[crank,seat],[crank,stem],[seat,stem],[back,crank],[back,seat]]) strut(p,q,.021,gear);
  strut(stem,bar,.022,seal); strut([.431,1.041,-.281],[.431,1.041,.281],.017,satin);
  strut([-.21,.924,0],[-.228,1.001,0],.024,seal);
  b.ball(-.215,.986,0,.144,.039,.099,seal,n,4);
  b.ball(.446,1.02,0,.037,.026,.028,beam,n,4);
  b.ball(-.252,.921,0,.027,.021,.025,stop,n,4);
  if(b.near){
    b.tube([-.061,.328,.056],[-.061,.328,.075],.081,satin,16,.082,true);
    for(const s of sides)strut([-.061,.328+s*.077,.073],[-.539,.344+s*.04,.073],.006,seal);
  }
  // Commuter posture: high saddle, dropped shoulders, rucksack, helmet & visor.
  b.tube([-.197,1.032,0],[.085,1.427,0],.144,jacket,n,.209,true);
  b.ball(-.181,1.058,0,.167,.119,.163,seal,n,4);
  b.ball(-.14,1.357,0,.12,.227,.161,trim,n,5);
  b.ball(-.225,1.313,0,.066,.137,.139,gear,n,4);
  b.tube([.081,1.352,0],[.185,1.572,0],.084,skin[0],n);
  b.ball(.227,1.591,0,.115,.145,.10,skin[0],n,5);
  b.ball(.21,1.663,0,.151,.109,.127,0xd7dcdd,b.near?14:n,6);
  b.ball(.301,1.66,0,.103,.014,.12,seal,n,4);
  b.ball(.298,1.593,0,.057,.031,.108,seal,n,4);
  if(b.near){
    // Nose, brow, bridge and cheeks catch the warm grazing sun.
    b.tube([.329,1.601,0],[.356,1.552,0],.014,skin[0],6,.019,true);
    b.ball(.314,1.522,0,.026,.008,.036,0x703629,7,3);
    b.ball(.28,1.494,0,.043,.036,.05,skin[0],7,4);
    b.tube([.138,1.489,0],[.129,1.443,0],.112,jacket,9,.105);
    b.tube([.164,1.471,0],[.126,1.435,0],.103,trim,9,.106);
    b.tube([-.239,1.18,0],[-.273,1.321,0],.07,trim,9,.093);
    b.box(-.332,1.283,0,.013,.028,.104,0xb9bac0);
    b.ball(-.042,1.247,0,.163,.143,.198,jacket,10,5);
    b.tube([.442,1.05,.221],[.388,.775,.112],.004,seal,4);
    b.tube([.388,.775,.112],[.397,.72,.031],.004,seal,4);
    b.tube([.442,1.05,-.221],[.38,.815,-.103],.004,seal,4);
    b.tube([.38,.815,-.103],[.292,.745,-.048],.004,seal,4);
    b.tube([.038,.539,.015],[.125,.733,.015],.036,0x93cad3,8,.035,true);
    b.tube([.125,.733,.015],[.132,.748,.015],.023,seal,7,.016,true);
  }
  for(const s of sides){
    strut([.539,.344,s*.044],stem,.019,gear);
    const hand=[.448,1.059,s*.239],elbow=[.218,1.164,s*.235];
    b.tube([.072,1.411,s*.171],elbow,.074,jacket,n,.056);
    b.tube(elbow,hand,.056,jacket,n,.043);
    b.ball(...hand,.052,.045,.046,trim,n,3);
    if(b.near){
      b.ball(.075,1.393,s*.161,.083,.093,.08,jacket,n,4);
      b.ball(...elbow,.061,.062,.061,jacket,n,4);
      b.ball(.178,1.552,.099*s,.029,.038,.013,skin[0],n,4);
      b.ball(.292,1.597,s*.067,.036,.035,.053,glass,n,4);
      strut([.166,1.602,s*.093],[.314,1.594,s*.094],.008,seal);
      strut([.161,1.622,s*.11],[.214,1.469,s*.055],.008,seal);
      strut([.21,1.469,s*.057],[.213,1.465,0],.008,seal);
      strut([.154,1.285,s*.204],[.169,1.257,s*.212],.069,0xecf2ce);
      strut([-.145,1.419,s*.131],[.032,1.47,s*.148],.017,trim);
      strut([.032,1.47,s*.148],[.134,1.412,s*.158],.016,trim);
      b.ball(.201,1.752,s*.062,.072,.011,.018,trim,7,4);
      b.ball(.195,1.702,s*.11,.075,.018,.011,trim,7,4);
      b.tube([.414,1.061,s*.238],[.447,1.033,s*.234],.049,trim,6,.048);
      b.tube([.415,1.048,s*.187],[.42,1.037,s*.281],.023,seal,5,.018,true);
    }
  }
}

function leg(b,lower) {
  b.tube([0,0,0],[1,0,0],lower?.057:.098,lower?trim:seal,7,lower?.033:.063,true);
  if(lower) {
    b.ball(0,0,0,.068,.067,.067,seal,7,4);
    b.tube([.804,0,0],[.964,0,0],.045,0xb7bbba,7,.042);
  }
}

// A single instanced, soft ground pass for tyre contact, chassis occlusion,
// twin dipped beams and red bounce. No per-car lights or per-frame textures.
function pools(group,count,night) {
  const geom=new T.PlaneGeometry(1,1).rotateX(-PI/2);
  const dim=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
  geom.setAttribute('dim',dim);
  const mat=new T.ShaderMaterial({uniforms:{uDusk:night},transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`attribute vec4 dim;
      varying vec4 vSize; varying vec2 vLocal;
      void main(){
        vSize=dim; vLocal=position.xz*vec2(dim.x*2.+11.,dim.y*2.+4.5)+vec2(3.5,0.);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(vLocal.x,.016,vLocal.y,1.);
      }`,
    fragmentShader:`uniform float uDusk; varying vec4 vSize; varying vec2 vLocal;
      void main(){
        vec2 p=abs(vLocal);
        vec2 q=p-vSize.xy;
        float d=length(max(q+.2,vec2(0.)))+min(max(q.x,q.y)+.2,0.)-.2;
        float occ=.57*(1.-smoothstep(-.46,.43,d));
        float tyre=length((p-vec2(vSize.z,vSize.y-.13))*vec2(.74,1.));
        occ+=.52*(1.-smoothstep(.056,.35,tyre));
        float dx=vLocal.x-vSize.x;
        float radius=(vSize.y*.71-p.y)/(.27+.18*max(dx,0.));
        float head=smoothstep(.04,1.73,dx)*(1.-smoothstep(1.4,8.27,dx))*exp(-radius*radius*.77);
        float rear=length(vec2((vLocal.x+vSize.x+.4)*.44,p.y-vSize.y*.71));
        float tail=.64*(1.-smoothstep(.08,.85,rear));
        float spill=(head+tail)*uDusk*(vSize.y<.3?.33:.76);
        float coverage=min(.95,max(occ,.30*spill))*vSize.w;
        if(coverage<.006) discard;
        gl_FragColor=vec4(mix(vec3(.006,.008,.012),mix(vec3(.72,.021,.007),vec3(.87,.786,.627),step(0.,dx)),min(1.,spill)),coverage);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const m=new T.InstancedMesh(geom,mat,count);
  m.name='Traffic | contact and throw';m.frustumCulled=false;m.renderOrder=-2;m.count=0;
  group.add(m);
  return {mesh:m,dim};
}

const paints=[0x1b2d49,0x35373d,0x283337,0xe3e1db,0x546376,0x7f1d27,0x0b3f43,0xc6c7c5,0x273d61,0x64696d,0xf1f0e8,0x14151b,0x90352c,0x8395a3];
const jackets=[0xd5e845,0x1a475c,0xff6a28,0x2a313f,0x558e8b,0xbd3543];
const cars=['cab','saloon','hatch','van','estate','cab','suv','saloon','hatch','estate','suv','saloon','cab'];
// Directional, depth-tested lamp bloom, even when a distant LED projects to
// less than a pixel. The emitters themselves are in the opaque body mesh.
function glints(group,count,night){
  const g=new T.PlaneGeometry(1,1);
  const lamp=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
  g.setAttribute('lamp',lamp);
  const mat=new T.ShaderMaterial({uniforms:{uDusk:night},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 lamp; varying vec2 vDisc; varying vec4 vTint;
      void main(){
        vec4 world=modelMatrix*instanceMatrix[3];
        vec4 mv=viewMatrix*world;
        vec3 dir=normalize(cameraPosition-world.xyz);
        float falloff=smoothstep(.06,.972,lamp.x*dot(instanceMatrix[0].xyz,dir));
        float size=lamp.y*(1.+.011*max(0.,-mv.z));
        mv.xy+=position.xy*size;
        gl_Position=projectionMatrix*mv;
        vTint=vec4(mix(vec3(1.,.035,.012),vec3(1.,.865,.694),lamp.z),falloff*lamp.w);
        vDisc=position.xy*2.;
      }`,
    fragmentShader:`uniform float uDusk; varying vec2 vDisc; varying vec4 vTint;
      void main(){
        float d=dot(vDisc,vDisc);
        float power=.29*exp(-d*6.)+1.15*exp(-d*41.)+.21*exp(-d*5.-vDisc.y*vDisc.y*220.);
        gl_FragColor=vec4(vTint.rgb,power*vTint.a*uDusk*uDusk);
        #include <colorspace_fragment>
      }`});
  const mesh=new T.InstancedMesh(g,mat,count);
  mesh.name='Traffic | night lamps';mesh.renderOrder=2;mesh.frustumCulled=false;mesh.count=0;group.add(mesh);
  return {mesh,lamp};
}

function fleet() {
  let seed=148211;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const fleet=[];
  function lane(z,N,speed,origin,busEvery=0) {
    const sign=z<0?1:-1,bike=abs(z)>7;
    for(let i=0;i<N;i++) {
      const rest=origin+sign*(i*span/N+(i===0?0:(random()-.5)*(span/N-16)));
      const bus=busEvery>0 && i%busEvery===0;
      const model=bike?'bike':bus?'bus':i===0?'cab':cars[Math.floor(random()*cars.length)];
      const [type,length,width,r,axles]=forms[model];
      const col=bike?jackets: type==='van'?[0xe3e4df,0xc9cdd2,0x345477]:paints;
      const colour=type==='cab'?0x101319:col[Math.floor(random()*col.length)];
      const route=bus?((i/busEvery)%2)*2+(sign<0?1:0):0;
      const state={id:`${type}-${fleet.length}`,type,x:0,y:road,z,yaw:sign*PI/2,speed,length,width};
      fleet.push({state,sign,model,rest,r,axles,colour:linear(colour),route,cruise:speed,
        phase:random()*TAU,registration:bus?0:1+Math.floor(random()*7)});
    }
  }
  lane(-4.8,24,7.53,65,4); lane(4.8,25,7.09,86,5);
  lane(-1.6,31,8.76,90); lane(1.6,29,8.32,112);
  lane(-7.61,12,5.32,81); lane(7.61,13,4.74,119);
  return fleet;
}

// The same cab, cyclist and bus meshes can follow a surveyed street in another
// part of the city. Sample both ends of the wheelbase to round tight junctions.
function itinerary(points){
  const marks=[0];
  for(let i=1;i<points.length;i++)marks.push(marks[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  const length=marks.at(-1);
  function at(d){
    let i=1;while(i<marks.length-1&&marks[i]<d)i++;
    const a=points[i-1],b=points[i],u=(d-marks[i-1])/(marks[i]-marks[i-1]||1);
    return [mix(a[0],b[0],u),mix(a[1],b[1],u)];
  }
  return {length,at};
}
// Keep the front, side and rear blinds on the same route. The city depicts a
// composite day, not a live bus tracker or a claim about today's diversions.
function destinationBlinds(){
  const board=document.createElement('canvas');board.width=752;board.height=1536;
  const c=board.getContext('2d');c.fillStyle='#090b0c';c.fillRect(0,0,752,1536);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fffbe6';
  const lines=[['98','Holborn'],['98','Willesden Garage'],['390','Archway'],['390','Victoria'],
    ['30','Hackney Wick'],['30','Marble Arch'],['205','Bow Church'],['205','Marble Arch'],
    ['55','Walthamstow Central'],['55','Oxford Circus'],['43','London Bridge'],['43','Friern Barnet']];
  lines.forEach(([n,place],i)=>{
    const y=i*128+66;c.font='600 50px Sans, sans-serif';c.fillText(place,204,y,360);
    c.font='bold 75px Arial';c.fillText(n,480,y,117);c.fillText(n,647,y,124);
  });
  const tex=new T.CanvasTexture(board);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
export function buildTraffic(scene,ctx) {
  const group=new T.Group();group.name='London | traffic';scene.add(group);
  const agents=fleet(),vehicles=agents.map(a=>a.state);
  let active=agents,picture=null;
  const basis=new T.Matrix4();
  const orient=(a,m)=>a.turn?basis.multiplyMatrices(a.turn,m):m;
  function routes(lines,district){
    picture=null;
    if(lines==null){active=agents;return}
    active=[];
    // Lease each vehicle only once so no district can overrun the instancing
    // buffers or change the identity of the first chapter's passenger bus.
    const available=agents.slice();
    if(district?.key==='old'){
      // Reserve a getaway cab from the existing mesh and wheel budget. None
      // of the moving road vehicles switch identity or snap to the kerb.
      const a=available.splice(available.findIndex(v=>v.model==='cab'),1)[0];
      picture={...a,state:{...a.state,id:'picture-cab'},turn:new T.Matrix4(),lane:true,district,sign:1,route:0};
    }
    for(const [direction,{points,count,speed=6,fleet=['bus','cab','car']}] of lines.entries()){
      if(!points||points.length<2)continue;
      let busCount=0;
      const lane=itinerary(points);if(!(lane.length>3))continue;
      for(let i=0;i<count;i++){
        const wanted=fleet[i%fleet.length];
        let n=available.findIndex(a=>a.state.type===wanted||a.model===wanted);
        if(n<0)n=available.findIndex(a=>a.state.type==='car');
        if(n<0)break;
        const a=available.splice(n,1)[0];
        const offset=district.key==='oxford'?4:district.key==='kings'?8:12;
        const route=a.state.type!=='bus'?0:offset+(offset===12?direction%4:direction%2+2*(busCount++%2));
        active.push({...a,state:{...a.state,at:null},turn:new T.Matrix4(),sign:1,lane,district,route,
          rest:(i+.5)*lane.length/count,cruise:speed});
      }
    }
  }
  const atlas=ctx.tex('trafficFleet');atlas.anisotropy=4;
  const skyline=ctx.tex('trafficReflections');skyline.wrapS=T.RepeatWrapping;
  const blinds=destinationBlinds();
  const dusk={value:0}, body=finish(atlas,dusk,false,skyline,blinds), windows=finish(atlas,dusk,true,skyline,blinds);
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:atlas,alphaTest:.45,side:T.DoubleSide});
  // A wrapping vehicle must not leave behind a full-strength, moving shadow.
  depth.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec4 traffic; varying float vFade;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vFade=traffic.x;`);
    shader.fragmentShader='varying float vFade;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
      if(vFade<.999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>vFade) discard;`);
  };
  const bins=[];
  function batch(name,skin,capacity,glazed=false) {
    const g=skin.geometry();
    const style=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
    g.setAttribute('traffic',style);
    const mesh=new T.InstancedMesh(g,glazed?windows:body,capacity);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.setColorAt(0,linear(0xffffff));
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    mesh.customDepthMaterial=depth;mesh.frustumCulled=false;
    mesh.castShadow=!glazed&&!skin.far;mesh.receiveShadow=true;mesh.name=`Traffic | ${name} ${skin.lod}`;
    mesh.visible=false;mesh.count=0;group.add(mesh);bins.push(mesh);
    return (a,m,opacity)=>{
      const i=mesh.count++;
      mesh.setMatrixAt(i,orient(a,m));mesh.setColorAt(i,a.colour);
      style.setXYZW(i,opacity,a.registration,a.route,0);
    };
  }
  const coach={},rotors={};
  for(const model of Object.keys(forms)) {
    const capacity=agents.filter(a=>a.model===model).length;
    if(!capacity)continue;
    coach[model]=steps(2,(_,lod)=>{
      const b=new Skin(lod), panes=(model==='bus'?lod<2:model!=='bike' && lod===0)?new Skin(lod):null;
      if(model==='bus'){busBody(b,panes);busTrim(b);cabin(b);}
      else if(model==='bike')cyclist(b);
      else car(b,model,panes);
      const set=batch(model,b,capacity), setGlass=panes?batch(model+' glazing',panes,capacity,true):null;
      return (a,m,opacity)=>{set(a,m,opacity);setGlass?.(a,m,opacity);};
    });
  }
  for(const kind of ['car','bus','bike']) {
    const capacity=agents.filter(a=>a.model===kind || kind==='car' && a.model!=='bus' && a.model!=='bike').length;
    rotors[kind]=steps(2,(_,lod)=>{const b=new Skin(lod);wheel(b,kind);return batch(kind+' wheel',b,capacity*4);});
  }
  const cyclists=agents.filter(a=>a.model==='bike').length;
  const legBatches=[false,true].map(lower=>{
    const b=new Skin(0);leg(b,lower);return batch(lower?'calf':'thigh',b,cyclists*2);
  });
  const shoe=new Skin(0),crankset=new Skin(0);
  shoe.ball(.054,-.007,0,.127,.054,.053,trim,9,4);
  shoe.ball(.056,-.039,0,.125,.024,.054,0xbfbcb3,8,3);
  shoe.box(.067,-.069,0,.078,.018,.13,seal);
  shoe.box(.064,-.069,.068,.057,.012,.007,amber);
  crankset.tube([0,0,0],[.173,0,0],.017,satin,6,.012,true);
  crankset.tube([.173,0,0],[.173,0,.053],.011,trim,6,.012,true);
  const setShoe=batch('cycling shoes',shoe,cyclists*2),setCrank=batch('cranks',crankset,cyclists*2);
  const contact=pools(group,agents.length,dusk),glow=glints(group,agents.length*2,dusk);
  const m=new T.Matrix4(), clip=new T.Matrix4(), frustum=new T.Frustum(), bound=new T.Sphere(), eye=new T.Vector3();
  let elapsed=0;
  // Share the exact analytic lane animation with the passenger camera. Do not
  // leave the camera one update behind the bus, even when frames are expensive.
  function sample(a,t){
    const theta=t*.43+a.phase,travel=t*a.cruise+1.24*sin(theta),v=a.state;
    if(a.lane){
      const {length,at}=a.lane,d=((a.rest+travel)%length+length)%length;
      const r=v.length*.33,[x0,z0]=at(d-r),[x1,z1]=at(d+r);
      v.x=(x0+x1)*.5;v.z=(z0+z1)*.5;v.y=a.district.ground(v.x,v.z)-.003;
      v.yaw=Math.atan2(x1-x0,z0-z1);
      const c=sin(v.yaw),s=-cos(v.yaw);a.fx=c;a.fz=s;
      a.turn.set(c,0,-s,v.x-c*v.x+s*v.z, 0,1,0,v.y-road, s,0,c,v.z-s*v.x-c*v.z, 0,0,0,1);
      a.fade=smooth(min(d,length-d)/min(24,length*.15));
    }else v.x=start+(((a.rest+a.sign*travel-start)%span)+span)%span;
    v.speed=a.cruise+.5332*cos(theta);
    return travel;
  }
  for(const a of agents)if(a.model==='bus')a.state.at=t=>sample(a,t);
  function update({dt,time,camera,night=0,cab=null,responseFade,motor,patrol,player,photo}={}) {
    const playerCars=patrol?.fleet??(motor?[motor]:[]);
    // Match replay and photo mode exactly; dt alone also supports a caller
    // without an absolute simulation clock.
    if(Number.isFinite(time)) elapsed=time;
    else if(Number.isFinite(dt)) elapsed+=dt;
    dusk.value=min(1,max(0,night));
    for(const b of bins) b.count=0;
    contact.mesh.count=glow.mesh.count=0;
    glow.mesh.instanceMatrix.needsUpdate=glow.lamp.needsUpdate=true;
    if(camera) {
      camera.updateWorldMatrix(true,false);
      clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(clip);eye.setFromMatrixPosition(camera.matrixWorld);
    }
    for(let j=0,n=active.length+(picture&&cab?1:0);j<n;j++) {
      const a=active[j]||picture;
      const {state:v,sign,model,r,axles}=a;
      const bus=model==='bus',bike=model==='bike';
      // Bounded variation around lane speed, never integrated independently:
      // at most 2.5 m of closing on a >=16 m centre gap, including at the seam.
      let travel;
      if(a===picture){
        const {x,z,yaw,d,speed}=cab,c=sin(yaw),s=-cos(yaw),h=cab.y;
        Object.assign(v,{x,z,y:h,yaw,speed});a.fx=c;a.fz=s;a.fade=cab.fade;travel=d;
        a.turn.set(c,0,-s,x-c*x+s*z, 0,1,0,h-road, s,0,c,z-s*x-c*z, 0,0,0,1);
      }else travel=sample(a,elapsed);
      if(!camera)continue;
      let fade=a.fade??smooth(min(v.x-start,end-v.x)/37);
      if(responseFade&&a!==picture)fade*=responseFade(v);
      if(patrol&&player&&!photo&&!bike)fade*=betweenCamera(v,eye,player);
      // Leave room for both the driven and the parked cars.
      for(const motor of playerCars){
        if(abs(v.x-motor.x)>=27||abs(v.z-motor.z)>=27)continue;
        const dx=v.x-motor.x,dz=v.z-motor.z;
        const c=Math.abs(cos(v.yaw-motor.yaw)),s=Math.abs(sin(v.yaw-motor.yaw));
        const across=Math.abs(dx*cos(v.yaw)+dz*sin(v.yaw))-.5*(v.width+motor.width*c+motor.length*s);
        const along=Math.abs(dx*sin(v.yaw)-dz*cos(v.yaw))-.5*(v.length+motor.length*c+motor.width*s);
        fade*=smooth(max((across-.13)/.68,(along-.62)/(motor.active?6.82:3.32)));
      }
      v.visible=fade>.018;
      if(fade<=.001)continue;
      const L=v.length/2,W=v.width/2;
      bound.center.set(v.x,road+(bus?2.18:.913),v.z);
      bound.radius=bus?6.39:bike?1.5:3.14;
      const distance=eye.distanceTo(bound.center);
      const visibility=fade*(1-smooth((distance-(bus?346:bike?69:221))/(bus?93:bike?23:69)));
      if(visibility<=.001 || !frustum.intersectsSphere(bound))continue;
      const lod=bus?(distance<42?0:distance<91?1:2):bike?(distance<22?0:distance<44?1:2):(distance<26?0:distance<59?1:2);
      m.makeScale(sign,1,sign).setPosition(v.x,road,v.z);
      coach[model][lod](a,m,visibility);
      if(distance<100){
        const i=contact.mesh.count++;
        contact.mesh.setMatrixAt(i,orient(a,m));
        contact.dim.setXYZW(i,L,bike?.138:W,(axles[1]-axles[0])*.5,(bike?.43:1)*visibility*(1-smooth((distance-75)/25)));
      }
      if(dusk.value>.025 && !bike && distance<178){
        const facing=a.lane?(eye.x-v.x)*a.fx+(eye.z-v.z)*a.fz:eye.x-v.x;
        const dir=facing>0?1:-1,front=dir===sign;
        const height=bus?(front?.586:1.276):model==='cab'?(front?.71:.746):forms[model][5]-(front?.273:.225);
        const lateral=bus?(front?.919:1.099):model==='cab'?(front?.659:.747):W*.72;
        const strength=visibility*(1-smooth((distance-122)/56))*(front?1:.65);
        for(const s of sides){
          const i=glow.mesh.count++;
          m.makeTranslation(v.x+dir*(L+.071),road+height,v.z+lateral*s);
          glow.mesh.setMatrixAt(i,orient(a,m));
          glow.lamp.setXYZW(i,dir,front?1.31:.89,front?1:0,strength);
        }
      }
      const setWheel=rotors[bus?'bus':bike?'bike':'car'][distance<23?0:distance<57?1:2];
      for(const s of sides){
        if(bike && s<0)continue;
        const angle=-s*travel/r,c=r*cos(angle),h=r*sin(angle),axis=sign*s;
        for(const x of axles) {
          m.set(axis*c,-axis*h,0,v.x+sign*x, h,c,0,road+r,
                0,0,axis*r,v.z+(bike?0:axis*(W-r*.365)), 0,0,0,1);
          setWheel(a,m,visibility);
        }
      }
      if(bike) {
        const crank=-travel*1.29;
        for(const s of sides){
          const co=s*cos(crank),sn=s*sin(crank);
          const px=-.061+.173*co-.067,py=.328+.173*sn+.069;
          if(lod!==2) {
            m.makeScale(sign,1,sign).setPosition(v.x+sign*px,road+py,v.z+s*sign*.116);
            setShoe(a,m,visibility);
            m.set(sign*co,-sign*sn*s,0,v.x-sign*.061, sn,co*s,0,road+.328, 0,0,sign*s,v.z+s*sign*.07, 0,0,0,1);
            setCrank(a,m,visibility);
          }
          const dx=px+.19,dy=py-1.051;
          const f=sqrt(max(0,.474*.474/(dx*dx+dy*dy)-.25));
          const kx=-.19+dx*.5-dy*f, ky=1.051+dy*.5+dx*f;
          for(let i=0;i<2;i++){
            const x=i?kx:-.19,y=i?ky:1.051,tx=(i?px:kx)-x,ty=(i?py:ky)-y,mag=sqrt(tx*tx+ty*ty);
            m.set(sign*tx,-sign*ty/mag,0,v.x+sign*x, ty,tx/mag,0,road+y, 0,0,sign,v.z+s*sign*.116, 0,0,0,1);
            legBatches[i](a,m,visibility);
          }
        }
      }
    }
    for(const b of bins){
      b.visible=b.count>0;
      if(!b.visible)continue;
      b.instanceMatrix.needsUpdate=true;
      b.instanceColor.needsUpdate=true;
      b.geometry.attributes.traffic.needsUpdate=true;
    }
    glow.mesh.visible=glow.mesh.count>0;
    contact.mesh.visible=contact.mesh.count>0;
    contact.mesh.instanceMatrix.needsUpdate=true;contact.dim.needsUpdate=true;
  }
  update({dt:0});
  return {update,routes,get vehicles(){return active===agents?vehicles:active.map(a=>a.state)}};
}
