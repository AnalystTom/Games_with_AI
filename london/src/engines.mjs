// British machinery, 1851. Each rigid train goes into its own indexed mesh.
// Dimensions are metres; local +Z faces the visitor on both machines.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';

const PI=Math.PI, TAU=PI*2, {sin,cos,sqrt}=Math, X=[1,0,0], Y=[0,1,0], Z=[0,0,1];
const add=(a,b,s=1)=>[a[0]+s*b[0],a[1]+s*b[1],a[2]+s*b[2]],
  sub=(a,b)=>add(a,b,-1), dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  unit=a=>{const s=1/(sqrt(dot(a,a))||1);return [a[0]*s,a[1]*s,a[2]*s]},
  cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  radial=(a,b,t)=>[a[0]*cos(t)+b[0]*sin(t),a[1]*cos(t)+b[1]*sin(t),a[2]*cos(t)+b[2]*sin(t)],
  polar=(r,t,z=0)=>[r*cos(t),r*sin(t),z], clamp=x=>Math.min(1,Math.max(0,x)),
  ease=x=>(x=clamp(x),x*x*(3-2*x)), frac=x=>x-Math.floor(x);
const paint=(hex,polish=.12,wood=false)=>[...new T.Color(hex).toArray(),polish,wood];
const iron=paint(0x195555,.43), jade=paint(0x337876,.4), ink=paint(0x192630,.33),
  dark=paint(0x363539,.45), red=paint(0xb53923,.37), wine=paint(0x742328,.22),
  brass=paint(0xd4933f,.92), gold=paint(0xffca69,.85), old=paint(0x96612d,.73),
  tin=paint(0x95a2a4,.95), steel=paint(0x62717b,.9), copper=paint(0xc76d3e,.69),
  walnut=paint(0x955137,.16,true), oak=paint(0xda8950,.16,true), ebony=paint(0x5a3225,.16,true),
  honey=paint(0xf2ac62,.17,true), hide=paint(0x633324,.06),
  white=paint(0xffffff,.015), rag=paint(0xffedcb,.02), flax=paint(0xe6bb79,.07),
  brocade=paint(0xffffff,.23), blue=paint(0x174473,.26), silk=paint(0xbc2541,.21);
const signs=[[531,891,1002,206],[531,1109,1002,206]], print=[2,2,764,876],
  grain=[536,1338,990,185], blank=[1136,820,0,0], damask=[770,1,764,766], cards=[2,897,508,638];

// The cast and turned surfaces pick up broad bands of light from the high
// glass roof, a darker gallery reflection, and very fine ridges of skylight.
function finish(map){
  map.anisotropy=4;
  const mat=new LitSurface({map,side:T.DoubleSide,vertexColors:true,roughness:.62});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float polish; varying float vLustre;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvLustre=polish;');
    shader.fragmentShader='varying float vLustre;\n'+shader.fragmentShader
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nroughnessFactor=mix(.62,.2,vLustre);metalnessFactor=.4*vLustre;')
      .replace('#include <map_fragment>',`
        vec2 atlasUV=vMapUv;
        bool satin=atlasUV.y>1.5;
        if (satin) atlasUV.y = 1.-(16./1536. + .5*fract(atlasUV.y));
        vec2 continuous = vec2(vMapUv.x,satin ? -.5*vMapUv.y : vMapUv.y);
        diffuseColor *= textureGrad(map,atlasUV,dFdx(continuous),dFdy(continuous));`)
      .replace('#include <opaque_fragment>',`
        vec3 eyeDir = normalize(vViewPosition);
        vec3 skyRay = inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
        float rim = 1.-abs(dot(eyeDir,normal));
        float roof = smoothstep(.14,.52,skyRay.y);
        float beams = smoothstep(.6,.99,cos(17.*skyRay.x + 6.*skyRay.z));
        float band = 1.-smoothstep(.0,.22,abs(skyRay.y-.12));
        vec3 lightMetal = mix(vec3(.37,.235,.14),vec3(.72,.87,1.),roof);
        float glint = smoothstep(.91,.99,cos(28.*skyRay.y+3.*skyRay.x));
        float reflection = vLustre*vLustre*(.08+.56*roof+.34*band+.57*roof*beams+.61*glint);
        outgoingLight *= 1.+vLustre*(roof*.23-.27);
        outgoingLight += reflection*lightMetal*(.14+.86*diffuseColor.rgb);
        outgoingLight += rim*rim*vLustre*.24*vec3(.98,.89,.75);
        if(satin){
          float ripple = .5+.5*cos(29.*vMapUv.x+4.*skyRay.x+2.*skyRay.y);
          outgoingLight *= 1.08+.33*ripple;
          outgoingLight += (.06+.26*rim+.23*ripple)*diffuseColor.rgb;
        }
        #include <opaque_fragment>`);
  };
  return mat;
}

class Cast {
  constructor(parent,mat,name,x,y,z){
    this.p=[];this.n=[];this.c=[];this.l=[];this.uv=[];this.i=[];
    this.mesh=new T.Mesh(new T.BufferGeometry(),mat);
    this.mesh.position.set(x,y,z);this.mesh.name=name;parent.add(this.mesh);
    this.mesh.castShadow=this.mesh.receiveShadow=true;
  }
  vertex(p,n,c,u=0,v=0,tex=blank,shade=1){
    this.p.push(...p);this.n.push(...n);this.c.push(c[0]*shade,c[1]*shade,c[2]*shade);this.l.push(c[3]);
    this.uv.push((tex[0]+u*tex[2])/1536,1-(tex[1]+v*tex[3])/1536);
  }
  strip(a,b){this.i.push(a,b,a+1,b,b+1,a+1)}
  // Quads ordered top left, bottom left, bottom right, top right on labels.
  quad(a,b,c,d,col,tex=blank,shade=1,lit=shade){
    const k=this.l.length, n=unit(cross(sub(b,a),sub(d,a)));
    this.vertex(a,n,col,0,0,tex,lit);this.vertex(b,n,col,0,1,tex,shade);
    this.vertex(c,n,col,1,1,tex,shade);this.vertex(d,n,col,1,0,tex,lit);
    this.i.push(k,k+1,k+2,k,k+2,k+3);
  }
  board(a,b,w,h,col,bev=0,up=Z){
    const t=unit(sub(b,a)), u=unit(cross(Math.abs(dot(up,t))>.99?Y:up,t)),v=cross(t,u),
      s=w/2,r=h/2,f=Math.min(bev,s*.83,r*.83),
      section=f?[[s-f,r],[-s+f,r],[-s,r-f],[-s,f-r],[f-s,-r],[s-f,-r],[s,f-r],[s,r-f]]:
        [[s,r],[-s,r],[-s,-r],[s,-r]],
      front=section.map(([x,y])=>add(add(a,u,x),v,y)),back=front.map(p=>add(p,sub(b,a))),len=front.length;
    for(let j=0;j<len;j++){
      const k=(j+1)%len,sh=(f&&j%2)?1.17:1;
      this.quad(front[j],front[k],back[k],back[j],col,col[4]?grain:blank,sh*.91,sh);
    }
    for(const end of [front,back]){
      const idx=this.l.length,reverse=end===front;
      for(const p of end)this.vertex(p,reverse?sub(a,b):t,col,0,0,blank,col[4]?.63:.94);
      for(let k=1;k<len-1;k++)this.i.push(idx,idx+(reverse?k+1:k),idx+(reverse?k:k+1));
    }
  }
  box(x,y,z,w,h,d,col,f=0){
    if(h>w&&h>d)this.board([x,y-h/2,z],[x,y+h/2,z],w,d,col,f);
    else if(d>w)this.board([x,y,z-d/2],[x,y,z+d/2],w,h,col,f,Y);
    else this.board([x-w/2,y,z],[x+w/2,y,z],h,d,col,f);
  }
  // Lathe around an arbitrary axis. Profiles may return along the inside of
  // the rim, leaving true openings in the castings rather than painted holes.
  turn(o,t,profile,col,N=16){
    const u=unit(cross(Math.abs(t[1])>.95?Z:Y,t)),v=cross(t,u);
    const around=Array.from({length:N+1},(_,j)=>radial(u,v,j*TAU/N));
    for(let k=1;k<profile.length;k++){
      const [a,r]=profile[k-1],[b,s]=profile[k],ca=add(o,t,a),cb=add(o,t,b),
        h=b-a,g=r-s,l=1/(Math.hypot(h,g)||1),base=this.l.length;
      for(let j=0;j<=N;j++){
        const m=around[j],n=add([m[0]*h*l,m[1]*h*l,m[2]*h*l],t,g*l),
          q=col[4]?grain:blank;
        this.vertex(add(ca,m,r),n,col,0,j/N,q,h<0?.70:.92);
        this.vertex(add(cb,m,s),n,col,1,j/N,q,h<0?.76:1);
        if(j===N)continue;
        const i=base+2*j;
        if(r)this.i.push(i,i+2,i+1);
        if(s)this.i.push(i+2,i+3,i+1);
      }
    }
  }
  rod(a,b,r,c,n=10,cap=true){
    const t=sub(b,a), len=Math.sqrt(dot(t,t));
    this.turn(a,unit(t),cap?[[0,0],[0,r],[len,r],[len,0]]:[[0,r],[len,r]],c,n);
  }
  axle(x,y,z,r,d,col,n=14,axis=Z){
    const p=[x,y,z];this.rod(add(p,axis,-d/2),add(p,axis,d/2),r,col,n);
  }
  ring(x,y,z,r,w,h,col,N=40){
    const d=h/2, f=Math.min(.011,w*.24,d*.4);
    this.turn([x,y,z],Z,[[-d,r-w],[-d,r-f],[-d+f,r],[d-f,r],[d,r-f],[d,r-w],[-d,r-w]],col,N);
  }
  // Parallel transported tube. Ropes, coil springs, mouldings and small wiring.
  pipe(P,r,col,n=6){
    let u;
    for(let j=0;j<P.length;j++){
      const t=unit(sub(P[Math.min(P.length-1,j+1)],P[Math.max(0,j-1)]));
      if(!u)u=Math.abs(t[2])<.9?Z:Y;
      const v=unit(cross(t,u));u=cross(v,t);
      const base=this.l.length;
      for(let k=0;k<n;k++){
        const m=radial(u,v,TAU*k/n);
        this.vertex(add(P[j],m,r),m,col);
        if(!j)continue;
        const a=base+k,b=base+(k+1)%n;
        this.i.push(a-n,b-n,a,b-n,b,a);
      }
    }
  }
  bolt(x,y,z,r=.032,col=gold){this.axle(x,y,z,r,r*.88,col,6)}
  seal(){
    const geo=this.mesh.geometry;
    for(const [key,arr,size] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2],['polish',this.l,1]])
      geo.setAttribute(key,new T.Float32BufferAttribute(arr,size));
    geo.setIndex(this.i);
    if(!geo.boundingSphere)geo.computeBoundingSphere();
    this.p=this.n=this.c=this.uv=this.l=this.i=null;
  }
}

const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1),i));
const sides=[-1,1];
function sign(b,x,y,z,w,id,side=1){
  const h=w*.206;
  b.box(x,y,z,w+.115,h+.115,.086,ebony,.021);
  b.box(x,y,z+.049*side,w+.051,h+.051,.028,brass,.012);
  const p=(s,t)=>[x+s*w*.5*side,y+t*h*.5,z+.065*side];
  b.quad(p(-1,1),p(-1,-1),p(1,-1),p(1,1),white,signs[id]);
  for(const s of sides)for(const t of sides)b.bolt(x+s*w*.482,y+t*h*.412,z+.069*side,.014);
}

// Soft local contact even outside the camera's dynamic shadow map.
function shadows(parent){
  const p=[],alpha=[],idx=[];
  function spot(x,y,z,w,h,opacity=.52){
    const first=p.length/3;
    for(const [r,a] of [[.04,1],[.72,.71],[1,0]])for(let i=0;i<20;i++){
      const f=TAU*i/20,scale=t=>Math.sign(t)*Math.pow(Math.abs(t),.5);
      p.push(x+w*.5*r*scale(cos(f)),y,z+h*.5*r*scale(sin(f)));alpha.push(.038,.018,.012,opacity*a);
    }
    for(let i=0;i<20;i++){
      idx.push(first,first+i,first+(i+1)%20);
      for(let j=0;j<2;j++){
        const a=first+20*j+i,b=first+20*j+(i+1)%20;idx.push(a,b,a+20,a+20,b,b+20);
      }
    }
  }
  const g=new T.BufferGeometry(),m=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide});
  m.forceSinglePass=true;
  const mesh=new T.Mesh(g,m);parent.add(mesh);
  return {spot,seal(){g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(alpha,4));g.setIndex(idx)}};
}
function plinth(b,spot,w,d,loom){
  const base=loom?walnut:ebony, colour=loom?blue:wine;
  spot(0,.009,0,w+.52,d+.48,.69);
  for(const [y,h,trim,c] of [[.055,.093,0,base],[.109,.027,.04,brass],[.161,.085,.11,colour],[.214,.036,.04,base],[.241,.019,.09,loom?oak:walnut]])
    b.box(0,y,0,w-trim,h,d-trim,c,.011);
  for(const s of sides){
    b.box(0,.253,s*(d*.5-.14),w-.27,.008,.036,brass);
    b.box(s*(w*.5-.14),.253,0,.036,.008,d-.28,brass);
    for(const t of sides){
      const x=s*(w*.5-.24), z=t*(d*.5-.23);
      // Cast end balusters, draped twisted cord along the returns only.
      const gap=(!loom&&s===1&&t===1)?.357:.78;
      for(const u of [x,x-s*gap]){
        b.turn([u,.25,z],Y,[[0,.099],[.042,.099],[.06,.064],[.13,.045],[.16,.056],[.17,.029],[.53,.024],[.54,.052],[.59,.052],[.6,.028]],brass,10);
        b.turn([u,.85,z],Y,[[0,.026],[.03,.07],[.067,.073],[.11,.045],[.12,0]],gold,10);
        spot(u,.258,z,.32,.31);
      }
      const cord=list(13,k=>[x-gap*k*s,.82-.14*4*k*(1-k),z]);b.pipe(cord,.023,silk,7);
      b.pipe(cord.map(([a,h,z])=>[a,h+.015,z+t*.014]),.005,flax,4);
    }
    b.pipe(list(23,k=>[s*(w*.5-.24),.82-.24*4*k*(1-k),(d-.46)*(k-.5)]),.025,silk,7);
    // The joiner's dais carries a lozenge frieze and a woven border, the
    // heavier pattern-shop plinth a run of exposed metal fixing plates.
    if(loom){
      const z=s*(d*.5-.053);
      b.quad([-w*.46,.2521,s*(d*.5-.32)],[-w*.46,.2521,s*(d*.5-.178)],
        [w*.46,.2521,s*(d*.5-.178)],[w*.46,.2521,s*(d*.5-.32)],brocade,[866,97,564,80]);
      for(let i=-16;i<=16;i++){
        const x=i*.18;
        b.quad([x-.054,.152,z],[x,.12,z],[x+.054,.152,z],[x,.184,z],gold);
        b.bolt(x,.152,z,.013,red);
      }
    }else for(let j=-3;j<=3;j++){
      const x=w*j/8;
      b.box(x,.16,s*(d*.5-.05),.167,.077,.019,old,.007);
      b.bolt(x,.16,s*(d*.5-.031),.032,gold);
    }
  }
}

function wheel(b,r,c,n,teeth=0,curve=0){
  const N=Math.max(20,Math.ceil(r*48)),w=Math.min(.095,r*.16),h=Math.min(.15,r*.23);
  b.ring(0,0,0,r,w,h,c,N);
  b.ring(0,0,0,r+.008,.021,h*.72,teeth?old:steel,N);
  for(const s of sides)b.ring(0,0,s*h*.5,r-.017,.014,.013,gold,N);
  b.turn([0,0,0],Z,[[-h,0],[-h,.083],[-h*.51,.11],[h*.47,.121],[h,.085],[h,0]],c,18);
  for(let i=0;i<n;i++){
    const a=i*TAU/n;
    if(curve){
      const pts=list(10,t=>polar(.085+(r-w-.064)*t,a+curve*t*(2-t),0));
      b.pipe(pts,r*.052,c,8);
      b.pipe(pts.map(p=>add(p,Z,r*.048)),.009,brass,5);
      b.bolt(...polar(r-w*.55,a+curve,h/2),r*.024);
    }else b.board(polar(.06,a),polar(r-.015,a),r*.12,h*.7,c,.006);
  }
  for(let j=0;j<teeth;j++){
    const t=j*TAU/teeth;
    b.board(polar(r,t),polar(r+.044,t),r*2.93/teeth,h*.82,brass);
  }
  b.axle(0,0,0,.071,h*2.12,brass,16);b.axle(0,0,0,.047,h*2.33,tin,8);
}

// A strip with one pair of vertices per sample. Only position, normal and/or
// weave phase change during a demonstration, never topology or allocations.
function web(b,steps,col,tex){
  for(let j=0;j<=steps;j++){
    b.vertex([-1,1-j/steps,0],Z,col,0,j/steps,tex);b.vertex([1,1-j/steps,0],Z,col,1,j/steps,tex);
    if(j)b.strip(2*j-2,2*j);
  }
  return fn=>{
    const g=b.mesh.geometry,a=g.attributes;
    for(let j=0;j<=steps;j++)fn(a.position,j*2,j/steps);
    a.position.needsUpdate=true;g.computeVertexNormals();
  };
}

// Long rails, reciprocating forme and single impression cylinder. The splayed
// paper tables and open cast side frames follow the early Koenig machines.
function press(make,b,spot){
  plinth(b,spot,6.67,3.86,false);
  const cx=.33,cy=1.8,R=.52,F=-1.42,H=1.37;
  spot(-.24,.254,0,5.69,2.53,.64);
  for(const s of sides){
    const z=s*.69;
    b.box(-.15,.34,z,4.91,.155,.305,iron,.034);
    b.box(-.15,.421,z,4.81,.025,.255,old);
    b.box(-.576,1.011,z,4.10,.15,.197,iron,.025);
    b.box(-.576,1.099,z,4.10,.036,.213,tin,.008);
    b.box(-.576,1.002,z+s*.101,4.09,.019,.012,gold);
    for(const x of [-2.36,-1.35,-.39,1.03,1.34]){
      b.box(x,.702,z,.159,.618,.19,iron,.022);
      b.box(x,.694,z+.096*s,.074,.344,.02,jade,.009);
      for(const y of [.465,.904])b.box(x,y,z,.237,.081,.239,jade,.014);
      for(const y of [.341,.986])b.bolt(x,y,z+s*(y<.5?.16:.106),.046);
      spot(x,.256,z,.66,.57);
    }
    // Radiused cast cheeks, raised inner beads and oil cups.
    for(const [x,y,r] of [[cx,cy,.65],[F,H,.45]]){
      for(const t of sides){
        const a=x+t*r;
        b.box(a,(y+1.079)*.5,z,.149,y-1.062,.14,iron,.021);
        b.box(a,1.143,z,.232,.101,.198,jade,.015);
        b.rod([a,1.19,z+.071*s],[a,y+.012,z+.071*s],.013,brass,6);
        b.bolt(a,1.144,z+.105*s,.034);
        b.board([a,1.195,z],[x,y,z],.118,.119,iron,.015);
        b.board([a,1.222,z+s*.061],[x,y,z+s*.061],.022,.012,brass);
      }
      for(const [radius,hue,off] of [[.081,iron,0],[.013,gold,.08]])
        b.pipe(list(27,k=>[x+r*cos(PI*k),y+r*sin(PI*k),z+s*off]),radius,hue,8);
      b.box(x,y+r*.51,z,.153,r,.135,iron,.021);
      b.box(x,y,z,.333,.336,.161,jade,.024);
      b.box(x,y+.19,z,.384,.052,.192,brass,.009);
      b.axle(x,y,z,.139,.2,old,20);b.axle(x,y,z,.104,.225,tin,18);
      for(const t of sides)b.bolt(x+.131*t,y+.12,z+.089*s,.021);
      b.box(x,y+r,z,.289,.09,.209,iron,.015);
      b.turn([x,y+r,z],Y,[[0,.064],[.119,.064],[.13,.036],[.28,.036],[.29,.078],[.332,.078],[.34,0]],brass,12);
      b.pipe(list(53,t=>[x+.068*cos(t*TAU*5),y+r+.088+.184*t,z+.068*sin(t*TAU*5)]),.014,tin,5);
      b.rod([x-.156,y+r+.315,z],[x+.156,y+r+.315,z],.021,old,9);
    }
    // Bracketed lay-on board at the feed end, brass stays below the fly.
    b.board([-2.63,2.375,z],[-1.8,1.43,z],.103,.095,iron,.013);
    b.board([-1.74,2.26,z],[-1.81,1.45,z],.109,.093,jade,.013);
    b.board([.96,1.382,z],[1.303,1.69,z],.093,.092,iron,.012);
    b.board([1.14,1.04,z],[1.298,1.71,z],.083,.071,old,.011);
    for(const x of [-1.884,.39]){
      const z0=z*.85;
      b.box(x,2.53,z0,.085,1.17,.103,jade,.016);
      b.box(x,3.122,0,.087,.075,1.3,iron,.012);
      b.box(x,2.722,z0,.121,.094,.137,brass,.015);
      b.turn([x,3.1,z0],Y,[[0,.064],[.064,.064],[.076,.036],[.139,.072],[.207,.038],[.239,0]],gold,12);
    }
    sign(b,-.747,2.912,z*.85,2.17,0,s);
  }
  for(const x of [-2.39,-.39,2])b.box(x,.403,0,.146,.145,1.38,iron,.013);
  // Ink duct, composition rollers, fountain knife and distributor wheels.
  for(const [x,y,r,c] of [[-1.38,1.423,.146,ink],[-1.085,1.421,.146,wine],[-.792,1.421,.146,ink],[-1.23,1.692,.166,dark],[-.91,1.717,.164,copper],[-1.072,1.946,.118,ink]]){
    b.axle(x,y,0,r,1.22,c,18);b.axle(x,y,0,.057,1.498,tin);
    for(const s of sides)b.axle(x,y,s*.628,r*.74,.053,old,12);
  }
  b.box(-1.331,1.949,0,.26,.124,1.278,iron,.028);
  b.box(-1.331,2.021,0,.207,.031,1.211,ink);
  const feed=(x,h,z)=>[x,2.185-.116*x+h,z];
  b.board(feed(-2.823,0,0),feed(-.06,0,0),.087,1.215,walnut,.016);
  b.board(feed(-2.678,.11,0),feed(-1.32,.11,0),.135,1.026,rag,.008);
  for(const s of sides){
    b.board(feed(-2.823,0,s*.613),feed(-.05,0,s*.613),.036,.017,brass);
    for(let j=0;j<8;j++)b.board(feed(-2.671,.054+j*.014,s*.514),feed(-1.322,.054+j*.014,s*.514),.003,.004,flax);
    b.board(feed(-2.483,.17,s*.556),feed(-.24,.17,s*.556),.055,.036,old,.009);
    for(const x of [-2.46,-.61])b.box(x,2.266-.116*x,.556*s,.044,.202,.037,brass);
  }
  b.axle(-.123,2.269,0,.073,1.25,ink,14);
  b.axle(-.123,2.269,0,.036,1.47,brass,12);
  const bed=make('Press · type carriage');
  bed.box(-.54,1.164,0,3.06,.099,1.292,dark,.013);
  bed.box(-.54,1.228,0,2.97,.028,1.228,old);
  for(let j=-6;j<=4;j++){
    const x=-.32+j*.241;
    bed.box(x,1.258,0,.217,.04,1.11,ink);
    for(const s of sides)bed.box(x,1.17,s*.656,.18,.038,.033,tin);
  }
  // Outgoing sheet follows the blanket, peels off at the tangent and settles
  // on a pivoting specimen table. A showman's addition to the delivery end:
  // the table swings through a quarter turn to present the cut to the aisle.
  const angle=.59,S=sin(angle),C=cos(angle),startX=cx+S*R,startY=cy+C*R;
  const lay=(t,h,z)=>[startX+t*C+h*S,startY-t*S+h*C,z];
  b.board(lay(.21,-.081,0),lay(.931,-.081,0),.089,1.304,walnut,.017);
  for(const s of sides){
    b.board(lay(.257,-.042,s*.65),lay(.937,-.042,s*.65),.047,.017,brass);
    b.board(lay(.29,-.023,s*.58),lay(.936,-.023,s*.58),.057,.031,brass,.01);
    for(const u of [.308,.66])b.board(lay(u,-.107,s*.58),lay(u,-.01,s*.58),.065,.025,old);
    b.board(lay(.53,.014,s*.614),lay(.49,.194,s*.614),.123,.097,iron,.017);
    b.axle(...lay(.491,.094,s*.661),.068,.067,brass);
  }
  b.axle(...lay(.49,.094,0),.085,1.19,dark,24);
  for(let i=1;i<=6;i++)b.axle(...lay(.49,.094,(i-3.5)*.188),.089,.032,old,12);
  // Front crank, geared drive and leather lineshaft strap on the far face.
  const fly=make('Press · six swept arms',F,H,1.125),cyl=make('Press · impression',cx,cy,0),
    counter=make('Press · countershaft',-.501,1.359,.891),link=make('Press · pitman'),pin=make('Press · crosshead');
  wheel(fly,.989,red,6,0,.42);
  fly.axle(0,0,-1.024,.077,2.385,steel,16);
  fly.ring(0,0,.08,.902,.019,.024,gold,56);
  fly.ring(0,0,.078,.956,.009,.017,old,56);
  fly.turn([0,0,0],Z,[[.082,.185],[.098,.195],[.136,.186],[.148,.148],[.15,.12],[.199,.12],[.205,.108],[.205,0]],brass,26);
  for(let i=0;i<6;i++){
    const t=TAU*i/6;
    fly.bolt(...polar(.151,t,.147),.026,steel);
    fly.ring(...polar(.945,t+.42,.08),.048,.012,.023,old,12);
    fly.bolt(...polar(.945,t+.42,.099),.029);
  }
  fly.axle(0,0,.213,.088,.043,steel,18);fly.bolt(0,0,.235,.061);
  fly.board([0,0,.194],[.425,0,.194],.122,.069,red,.018);
  fly.box(.254,0,.231,.224,.024,.012,gold);
  fly.axle(.423,0,.235,.074,.137,tin);
  fly.axle(.423,0,.32,.057,.042,brass,8);
  const drive=make('Press · keyed wheel',F,H,.891);wheel(drive,.531,iron,7,36);
  wheel(counter,.343,copper,6,24);
  cyl.axle(0,0,0,R,1.19,rag,48);
  cyl.box(0,R-.003,0,.066,.019,1.185,old);
  for(const s of sides){
    cyl.axle(0,0,s*.602,R+.006,.05,steel,48);
    cyl.axle(0,0,s*.63,R-.064,.022,iron,40);
    for(let i=0;i<8;i++)cyl.bolt(...polar(.374,i*PI/4,s*.644),.034);
  }
  cyl.axle(0,0,0,.073,2.251,tin);
  const cog=make('Press · cylinder pinion',cx,cy,.891);wheel(cog,.531,jade,8,36);
  cog.ring(0,0,.07,.136,.034,.065,brass,22);
  cog.axle(0,0,.198,.11,.055,old,18);cog.bolt(0,0,.24,.074,tin);
  for(let j=0;j<8;j++){
    const a=TAU*j/8;
    cog.board(polar(.137,a,.043),polar(.462,a,.043),.014,.012,brass);
    cog.bolt(...polar(.477,a,.069),.022);
  }
  link.board([0,0,0],[2.141,0,0],.084,.052,tin,.012);
  link.box(1.077,0,.026,1.667,.021,.007,steel);
  for(const x of [0,2.141])link.ring(x,0,0,.094,.044,.059,old,18);
  pin.axle(0,0,0,.052,.673,steel,10);pin.bolt(0,0,.35,.063);
  pin.box(0,0,-.184,.227,.166,.176,jade,.022);
  pin.box(0,0,-.48,.104,.129,.622,steel,.013);
  pin.box(0,.218,-.728,.121,.44,.133,iron,.017);
  pin.bolt(0,.015,-.079,.061);
  b.box(.606,.584,1.206,1.648,.102,.162,iron,.016);
  b.box(.606,.643,1.206,1.67,.02,.139,tin);
  for(const x of [-.098,1.297])b.box(x,.546,.914,.161,.157,.722,iron,.021);
  const back=make('Press · belt drum',F,H,-1.051);
  wheel(back,.643,iron,6,0,-.31);
  back.ring(0,0,0,.658,.05,.204,old,32);
  const pulley=make('Press · return pulley',cx,cy,-1.051);
  wheel(pulley,.312,red,5);pulley.ring(0,0,0,.33,.053,.203,copper,28);
  const centre=Math.atan2(cy-H,cx-F),spread=Math.acos((.658-.33)/Math.hypot(cy-H,cx-F));
  for(const s of sides){
    const t=centre+s*spread;
    b.board(add([F,H,-1.051],polar(.663,t)),add([cx,cy,-1.051],polar(.335,t)),.024,.169,hide,.006);
  }
  const tray=make('Press · delivery table'),arm=make('Press · swing arm',1.35,.592,.593),
    [trayX,trayY]=lay(1.732,0,0),rx=trayX-1.35,trunnion=rx-.126;
  b.turn([1.35,.258,.593],Y,[[0,.156],[.065,.156],[.083,.098],[.551,.088],[.565,0]],iron,16);
  arm.board([0,0,0],[trunnion,0,-.593],.108,.132,iron,.022,Y);
  arm.axle(0,0,0,.132,.173,brass,14,Y);
  arm.turn([trunnion,0,-.593],Y,[[-.087,0],[-.087,.108],[.123,.108],[.141,.082],[.269,.082],[.28,.102],[.307,.102],[.307,0]],brass,14);
  arm.axle(trunnion,.344,-.593,.047,.218,tin,12,Y);
  tray.box(0,-.131,0,1.407,.087,1.217,walnut,.016);
  tray.box(0,-.057,0,1.322,.069,1.049,rag,.009);
  tray.quad([-.657,-.018,.52],[.657,-.018,.52],[.657,-.018,-.52],[-.657,-.018,-.52],white,print);
  tray.box(.689,-.056,0,.055,.184,1.263,brass,.012);
  tray.box(0,-.201,0,.25,.152,.311,iron,.03);
  tray.axle(0,-.212,0,.072,.369,brass,14);
  for(const s of sides){
    tray.box(0,-.079,s*.564,1.416,.133,.062,brass,.013);
    tray.box(0,-.012,s*.564,1.383,.015,.031,old);
    tray.axle(-.648,-.005,s*.397,.041,.047,gold,14,Y);
    for(const u of [-.47,.49])tray.axle(u,0,s*.563,.025,.031,tin,6,Y);
  }
  spot(1.982,.257,.641,1.38,2.17,.29);
  const turn=make('Press · fresh impression'),deform=web(turn,34,white,print);
  turn.mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(1.38,1.61,0),1.91);
  let phase=0,last=-1,origin=0,previous=-1;
  return (age,dt,reduced)=>{
    // Three sheets in 6.24s, two crank turns per impression. Age rather than
    // a frame count drives the train, so dropped frames don't put it out of time.
    const cycle=age/2.08,active=age>=0&&cycle<3&&!reduced;
    if(age<previous||previous<0)origin=phase;
    previous=age;
    if(!reduced)phase=active?origin+cycle*TAU*2:(phase+dt*.32)%(TAU*2);
    fly.mesh.rotation.z=drive.mesh.rotation.z=back.mesh.rotation.z=phase;
    counter.mesh.rotation.z=-phase*1.5+.129;
    cyl.mesh.rotation.z=cog.mesh.rotation.z=phase;
    pulley.mesh.rotation.z=phase*2;
    const x=F+.423*cos(phase),y=H+.423*sin(phase),dx=sqrt(2.141**2-(y-.728)**2);
    link.mesh.position.set(x,y,1.389);link.mesh.rotation.z=Math.atan2(.728-y,dx);
    pin.mesh.position.set(x+dx,.728,1.063);bed.mesh.position.x=x+dx-.613;
    const t=active?frac(cycle)*2.08:2.08,
      nod=reduced?.041*ease(age/.8)*ease((6.24-age)/.8):0,
      q=1-ease(t/.455)+ease((t-1.406)/.603)-nod,a=q*PI/2;
    arm.mesh.rotation.y=-a;
    tray.mesh.position.set(1.35+rx*cos(a)+.593*sin(a),trayY-.195*q,.593+rx*sin(a)-.593*cos(a));
    tray.mesh.rotation.set(0,-a,-angle-.491*q,'YXZ');
    turn.mesh.visible=t>.40&&t<1.405;
    if(!turn.mesh.visible){last=-1;return}
    const p=ease((t-.404)/.997);
    if(last===p)return;last=p;
    deform((v,i,k)=>{
      const dist=-1.75+2.824*p+1.314*k, a=angle+Math.min(dist,0)/R,
        lift=.007+.067*sin(PI*k)*sin(p*PI)*ease(dist/.46),
        u=cx+(R+lift)*sin(a)+Math.max(0,dist)*C,
        h=cy+(R+lift)*cos(a)-Math.max(0,dist)*S-.023*ease(dist);
      v.setXYZ(i,u,h,.52);v.setXYZ(i+1,u,h,-.52);
    });
  };
}

// Traverse around the cloth beam on a continuous satin surface; the silk runs
// through a quarter circle, then falls into flutes over the take-up roller.
function silks(b,x){
  const nx=46,ny=36;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const u=i/nx,t=j/ny,len=t*1.502,angle=clamp((len-.444)/.259)*PI/2,
      free=clamp((len-.703)/.799),pleat=sin(u*TAU*5+.88*free)+.48*sin(u*TAU*8-1.2*free),
      y=1.235+.165*cos(angle)-free*(.786+.022*cos(6*PI*u)),
      z=.784+Math.min(len,.444)+.165*sin(angle)+free*free*(.043*pleat-.04),
      colour=.89+.102*sin(34*u+.88*free)*free+.08*sin(PI*u)-.16*(1-t)**9;
    const k=b.l.length;
    b.vertex([x+(u-.5)*2.214,y,z],[0,cos(angle),sin(angle)],brocade,u,t,damask,colour);
    if(i&&j)b.strip(k-nx-2,k-1);
  }
  // Leave the selvedges woven in. Only the phase in the warp direction moves.
  let phase=-1;
  return offset=>{
    if(phase===offset)return;phase=offset;
    const {uv}=b.mesh.geometry.attributes;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)uv.setY(j*(nx+1)+i,4+j/ny*1.24-.26-offset);
    uv.needsUpdate=true;
  };
}

// Continuous chain of laced punched cards. Each card pivots separately over
// the square barrel, hanging in a deeper bight on the reading side.
function patternChain(make,b,x){
  const chain=make('Jacquard · pattern cards'),head=make('Jacquard · pattern barrel',x,3.669,.16);
  head.box(0,0,0,1.1,.193,.193,walnut,.011);
  head.axle(0,0,0,.054,1.416,brass,12,X);
  for(const s of sides){
    head.box(.532*s,0,0,.025,.211,.211,brass,.01);
    b.box(x+.594*s,3.55,.157,.065,.338,.17,iron,.015);
    b.axle(x+.594*s,3.668,.157,.093,.099,brass,14,X);
  }
  const count=32;
  for(let i=0;i<count;i++){
    const tile=[cards[0],cards[1]+(i%8)*80,cards[2],78];
    for(const [u,v] of [[0,0],[0,1],[1,1],[1,0]])chain.vertex([u,v,0],Z,white,u,v,tile);
    const k=i*4;chain.i.push(k,k+1,k+2,k,k+2,k+3);
  }
  const knots=[[3.784,.049],[3.784,.275],[3.55,.291],[2.89,.42],[2.14,.806],[1.573,.914],[1.384,.863],[1.27,.67],[1.259,.448],[1.38,.286],[1.535,.244],[2.37,.09],[3.06,-.048],[3.57,.038],[3.784,.049]];
  let length=0;
  const path=knots.map(([y,z],i)=>{
    if(i)length+=Math.hypot(y-knots[i-1][0],z-knots[i-1][1]);return [y,z,length];
  });
  const mesh=chain.mesh;
  mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(x,2.54,.42),1.56);
  let prev=-1;
  return advance=>{
    if(advance===prev)return;prev=advance;
    head.mesh.rotation.x=advance*PI/2;
    const g=mesh.geometry,p=g.attributes.position;
    for(let i=0;i<count;i++){
      const s=frac((i+advance)/count)*length;
      let j=1;while(j<path.length-1&&s>path[j][2])j++;
      const a=path[j-1],c=path[j],u=(s-a[2])/(c[2]-a[2]),
        y=a[0]+u*(c[0]-a[0]),z=a[1]+u*(c[1]-a[1])+(i%2?.008:-.008);
      const h=4*i,k=4*((i+count-1)%count);
      p.setXYZ(h,x-.502,y,z);p.setXYZ(h+3,x+.502,y,z);
      p.setXYZ(k+1,x-.502,y,z);p.setXYZ(k+2,x+.502,y,z);
    }
    p.needsUpdate=true;g.computeVertexNormals();
  };
}

function skeins(b,spot){
  // Stepped creel: turned pearwood bobbins and tightly wound embroidery silks.
  const colours=[blue,flax,silk,jade,red,brocade,blue,gold,silk,iron,red,rag];
  b.box(-2.255,.359,-.851,1.137,.165,1.339,ebony,.02);
  spot(-2.255,.254,-.851,1.43,1.73);
  for(const s of sides){
    b.box(-2.255+.522*s,1.374,-1.11,.082,1.944,.098,walnut,.015);
    b.board([-2.255+.518*s,.454,-.341],[-2.255+.518*s,1.86,-1.102],.091,.081,oak,.009,X);
    b.axle(-2.255+.522*s,2.364,-1.11,.071,.089,brass,10,Y);
  }
  for(let j=0;j<3;j++){
    const y=.599+.597*j,z=-.337-.348*j;
    b.box(-2.255,y,z,1.136,.067,.39,oak,.013);
    b.box(-2.255,y,z+.191,1.141,.041,.021,brass);
    for(let i=0;i<4;i++){
      const x=-2.255+(i-1.5)*.248, c=colours[4*j+i];
      b.turn([x,y,z],Y,[[.037,0],[.037,.107],[.078,.107],[.09,.067],[.404,.067],[.415,.105],[.449,.105],[.449,0]],honey,12);
      b.axle(x,y+.465,z,.031,.079,brass,8,Y);
      b.turn([x,y,z],Y,[[.082,.058],[.11,.095],[.374,.091],[.41,.065]],c,14);
      for(let k=0;k<5;k++)b.axle(x,y+.121+k*.061,z,.096,.011,c,12,Y);
    }
  }
}

function loom(make,b,spot){
  const x=-.166,l=x-1.405;
  plinth(b,spot,6.152,4.351,true);
  spot(x,.254,0,4.038,3.905,.58);skeins(b,spot);
  for(const s of sides){
    const u=x+s*1.405;
    b.box(u,.341,-.073,.304,.153,3.367,ebony,.034);
    b.box(u,.444,-.073,.243,.062,3.222,oak,.009);
    b.box(u,1.079,-.09,.176,.176,3.045,walnut,.019);
    for(const z of [.334,-1.17]){
      b.box(u,1.791,z,.18,2.667,.198,oak,.021);
      b.box(u,1.804,z+.1,.092,2.29,.018,walnut,.008);
      b.box(u,1.802,z+.112,.021,2.294,.015,honey);
      b.box(u,.575,z,.219,.213,.233,walnut,.012);
      for(const y of [.688,2.591]){
        b.box(u,y,z,.214,.029,.245,brass,.006);
        b.box(u,y+.036,z,.207,.012,.229,honey);
      }
      for(const t of sides){
        const zf=z+t*.125;
        b.axle(u,2.44,zf,.072,.027,old,14);b.axle(u,2.44,zf+.017*t,.048,.021,gold,12);
        b.bolt(u,2.44,zf+.031*t,.02,iron);
      }
      for(const y of [.531,1.128,2.682,3.019]){
        b.box(u,y,z,.226,.084,.24,old,.012);b.bolt(u,y,z+.124,.033);
      }
      b.box(u,3.148,z,.247,.108,.266,walnut,.012);
      b.turn([u,3.199,z],Y,[[0,.094],[.066,.094],[.073,.052],[.152,.097],[.209,.069],[.26,0]],brass,14);
      spot(u,.257,z,.61,1.13);
    }
    b.box(u,2.899,-.393,.158,.148,1.91,walnut,.014);
    b.board([u,1.859,-1.145],[u,2.794,.156],.13,.145,oak,.013,X);
    b.board([u,.54,-.806],[u,1.011,-.163],.103,.114,walnut,.011,X);
    b.board([u,.48,.432],[u,1.08,1.193],.112,.126,walnut,.012,X);
    for(const z of [-1.385,1.223]){
      b.box(u,.86,z,.174,.855,.179,oak,.015);
      b.box(u,1.236,z,.205,.166,.288,iron,.018);
      b.axle(u,1.241,z,.143,.238,old,18,X);
      b.axle(u+.134*s,1.241,z,.104,.07,tin,12,X);
      b.box(u,1.386,z,.233,.043,.314,brass,.009);
      for(const side of sides)b.bolt(u+.054*side,1.245,z+.148,.025);
    }
    b.board([u,.406,1.406],[u,.989,1.16],.134,.099,oak,.01,X);
    // A pair of scroll-web brackets inside the overhead frame.
    for(const z of [.335,-1.174]){
      const path=list(15,k=>[u-s*.726*(1-cos(k*PI/2)),2.04+.785*sin(k*PI/2),z]);
      b.pipe(path,.063,walnut,8);b.pipe(path.map(p=>add(p,Z,.056)),.014,gold,5);
      b.board([u,2.396,z],[u-.406*s,2.845,z],.083,.072,oak,.012);
    }
    b.box(x,.614,s*.996,2.798,.119,.162,walnut,.018);
    b.box(x,2.877,s>0?.366:-1.17,3.23,.163,.244,oak,.015);
    sign(b,x,2.872,s>0?.51:-1.318,2.198,1,s);
    b.axle(x,1.235,s>0?1.228:-1.385,.138,3.462,walnut,26,X);
    for(const t of sides){
      b.axle(x+t*1.189,1.235,s>0?1.228:-1.385,.167,.119,brass,22,X);
      for(const q of [-.046,0,.046])b.axle(x+t*1.189+q,1.235,s>0?1.228:-1.385,.173,.013,old,22,X);
      b.axle(x+t*1.691,1.235,s>0?1.228:-1.385,.116,.051,old,15,X);
    }
  }
  // Rear warp beam, unfigured silk and bars separating the lease.
  b.axle(x,1.235,-1.385,.211,2.25,flax,30,X);
  for(let j=0;j<55;j++){
    const u=x+(j-27)*.04;
    b.axle(u,1.235,-1.385,.216,j%9===0?.034:.009,[rag,walnut,gold,wine,rag][j%5],30,X);
  }
  b.axle(x,1.462,-1.123,.045,2.783,honey,10,X);
  b.axle(x,1.375,-.9,.044,2.793,old,10,X);
  // Head: a brass grate, rising griffe, needle box, cams and lifting lever.
  b.box(-.328,3.099,-.151,3.466,.134,.69,walnut,.016);
  b.box(-.328,3.113,.202,3.478,.051,.03,honey);
  b.box(-.328,3.182,-.157,3.462,.043,.646,brass,.012);
  b.box(2.023,3.112,-.356,1.285,.17,.212,walnut,.01);
  b.box(2.573,3.112,-.031,.157,.167,.831,oak,.012);
  b.box(x,3.882,-.151,1.852,.092,.721,iron,.014);
  b.box(x,3.945,-.151,1.896,.044,.749,brass,.01);
  for(const s of sides)for(const z of [.112,-.452]){
    const u=x+s*.751;
    b.box(u,3.535,z,.083,.689,.096,jade,.012);
    b.box(u,3.368,z,.138,.077,.141,brass,.014);
    b.turn([u,3.954,z],Y,[[0,.058],[.056,.058],[.094,.034],[.156,.079],[.193,.071],[.24,0]],brass,10);
  }
  for(let i=0;i<18;i++){
    const u=x+(i-8.5)*.073;
    b.rod([u,3.207,-.117],[u,3.796,-.117],.014,tin,7);
    b.box(u,3.344,-.129,.036,.282,.52,i%2?iron:dark);
    b.box(u,3.631,-.107,.022,.019,.514,brass);
  }
  const reader=1.936,chain=patternChain(make,b,reader);
  for(const u of [reader-.591,reader+.591]){
    b.box(u,3.302,.062,.099,.37,.184,iron,.012);
    b.board([u,3.262,-.287],[u,3.566,.134],.071,.062,old,.012,X);
    b.bolt(u,3.309,.159,.03);
    b.box(u,2.602,.048,.078,1.265,.089,walnut,.01);
    b.box(u,2.047,.445,.075,.063,.858,old,.008);
  }
  b.axle(reader,2.053,.697,.047,1.241,honey,12,X);
  b.box(1.111,3.526,-.076,.208,.522,.581,walnut,.017);
  for(let j=0;j<8;j++)b.rod([.423,3.27+j*.064,.136],[1.408,3.27+j*.064,.136],.014,j%2?tin:brass,7);
  b.box(1.947,1.048,.737,1.344,.113,.981,oak,.019);
  for(const u of [1.378,2.522]){
    b.box(u,.651,.775,.086,.786,.617,walnut,.013);
    b.box(u,1.135,.758,.101,.123,.997,old,.013);
    b.bolt(u,1.123,1.265,.032);
    spot(u,.256,.775,.443,.945);
  }
  for(let j=0;j<8;j++)b.box(reader,1.113+j*.014,.703+(j%2)*.038,1.013,.014,.805,j%2?flax:honey);
  const lever=make('Jacquard · lifting beam',x,4.061,-.189);
  lever.board([-1.593,0,0],[1.974,0,0],.082,.099,walnut,.021);
  lever.box(0,.013,0,.181,.186,.161,iron,.032);lever.axle(0,0,0,.062,.215,gold);
  lever.rod([1.929,0,0],[1.929,-.416,.301],.022,old);
  lever.axle(-1.511,-.079,0,.131,.188,old,14,Y);
  b.box(x,4.029,-.191,.091,.198,.177,iron);
  b.rod([x-1.505,4.075,-.189],[l-.126,.964,-.189],.014,flax,6);
  // A pair of interleaving sheds. Skin each cord to its own set of eyes, fixed
  // at top, fell and back beam; displacing those eyes really opens the shed.
  const banks=[];
  for(let m=0;m<2;m++){
    const bank=make('Jacquard · '+(m?'even':'odd')+' harness'),z=-.241+m*.142,
      ends=[],program=new Float32Array(40*8);
    // Top row of the pasteboard cut (same point paper as engines.py). Two
    // guards, then 38 independently addressed pairs of ends, per pick.
    for(let card=0;card<8;card++)for(let j=0;j<40;j++){
      const hole=j!==0&&j!==39&&cos(card*1.3)*sin((j-1)*.38+card*.55)>.29;
      program[40*card+j]=hole?-1:1;
    }
    bank.box(x,2.16+m*.112,z,2.296,.044,.047,walnut,.007);
    bank.box(x,.971+m*.063,z,2.282,.053,.054,old,.009);
    for(let j=0;j<40;j++){
      ends.push(bank.l.length);
      const index=j*2+m,u=x+(index-39.5)*.0274,col=[rag,flax,rag,honey][index%4],
        dye=index<9||index>70?(j%2?wine:red):index%7?col:blue;
      const end=[u,1.426,z];
      bank.pipe([[u,1.443,-1.385],[u,1.456,-1.109],end,[u,1.397,.782]],.009,dye,4);
      bank.rod([u,.99,z],[u,2.17+m*.112,z],.005,col,4,false);
      bank.rod([u,2.17+m*.11,z],[x+.214*(u-x),3.103,z],.009,m?flax:rag,5,false);
      bank.rod([u,1.335,z],[u,1.535,z],.011,j%2?old:tin,5,false);
      if(j%3===1){
        bank.rod([u,.749,z],[u,1.01,z],.009,flax,5,false);
        bank.axle(u,.804,z,.024,.15,steel,7,Y);
      }
    }
    // Store the undeformed positions until the rest of this one-off build is sealed.
    const n=bank.p.length/3,restY=new Float32Array(n),weights=new Float32Array(n);
    for(let i=0;i<n;i++){
      const y=bank.p[i*3+1],q=bank.p[i*3+2];
      restY[i]=y;weights[i]=clamp((3.096-y)*1.3)*clamp((q+1.087)*4)*clamp((.767-q)*4);
    }
    ends.push(n);
    bank.mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(x,1.85,z),1.875);
    let lastH=Infinity,lastRow=-1;
    banks.push((h,row)=>{
      if(lastH===h&&lastRow===row)return;
      lastH=h;lastRow=row;
      const a=bank.mesh.geometry.attributes.position;
      for(let i=0;i<ends[0];i++)a.setY(i,restY[i]+h*weights[i]);
      for(let j=0;j<40;j++){
        const lift=h*program[40*row+j];
        for(let i=ends[j];i<ends[j+1];i++){
          const u=clamp((2.12-restY[i])*3)*clamp((restY[i]-1.018)*4);
          a.setY(i,restY[i]+(h+(lift-h)*u)*weights[i]);
        }
      }
      a.needsUpdate=true;
    });
    for(const s of sides)b.pipe([[x+s*.673,2.144,z],[x+s*.623,2.585,z],[x+s*.352,3.122,z]],.017,old,6);
  }
  // Reed suspended from the sword arms. The boat shuttle runs with the sley.
  const sley=make('Jacquard · swinging reed',x,2.653,.39),boat=make('Jacquard · boat shuttle');
  for(const s of sides){
    sley.box(s*1.236,-.685,.022,.067,1.366,.077,walnut,.012);
    b.axle(x+s*1.314,2.653,.394,.044,.346,brass,9,X);
    sley.box(s*1.211,-1.188,.094,.252,.217,.203,walnut,.015);
    sley.box(s*1.211,-1.087,.095,.264,.023,.214,brass);
  }
  sley.box(0,-1.308,.066,2.719,.118,.297,oak,.018);
  sley.box(0,-1.261,.217,2.824,.042,.033,brass,.007);
  sley.box(0,-.838,.005,2.48,.069,.082,walnut,.01);
  sley.box(0,-.84,.05,2.501,.022,.015,brass);
  for(let j=0;j<75;j++)sley.rod([(j-37)*.03,-1.275,-.02],[(j-37)*.03,-.859,-.02],.004,tin,4,false);
  for(const s of sides){
    boat.box(0,0,s*.067,.431,.098,.028,red,.011);
    boat.box(0,.019,s*.083,.433,.017,.007,gold);
    boat.turn([s*.203,0,0],[s,0,0],[[0,.081],[.055,.072],[.153,.017],[.168,.005]],gold,12);
    boat.axle(s*.227,0,0,.081,.024,old,12,X);
    boat.bolt(s*.147,-.015,.08,.016);
  }
  boat.axle(0,.028,0,.047,.343,rag,12,X);boat.axle(0,.014,0,.026,.526,steel,8,X);
  for(let i=-4;i<=4;i++)boat.axle(i*.034,.028,0,.048,.012,copper,12,X);
  const runner=make('Jacquard · silk'),cloth=silks(runner,x);
  // Fine knotted fringe and alternating gimp on the hanging sample.
  for(let i=0;i<71;i++){
    const u=i/70,xx=x+(u-.5)*2.214,y=.449-.022*cos(6*PI*u),z=1.353+.043*(sin(u*TAU*5+.88)+.48*sin(u*TAU*8-1.2));
    b.rod([xx,y+.014,z],[xx,y-.089-.024*sin(i*3.1),z+.009],.009,i%2?gold:flax,5,false);
    if(i%2)b.axle(xx,y-.02,z,.017,.035,brass,6,Y);
  }
  // End view: linked crank wheel and smaller take-up ratchet, then treadles.
  const drive=make('Jacquard · drive',l-.292,1.159,.249),ratchet=make('Jacquard · take-up',l-.292,1.235,1.228);
  wheel(drive,.631,iron,7,40,.28);wheel(ratchet,.309,red,5,20);
  for(const wheelPart of [drive,ratchet])wheelPart.mesh.rotation.y=-PI/2;
  b.axle(l-.154,1.159,.249,.079,.54,tin,14,X);
  b.axle(l-.271,1.235,1.228,.052,.45,old,14,X);
  for(const s of sides){
    b.board([x+s*.142,.379,.871],[x+s*.414,.744,-.599],.135,.065,oak,.013,Y);
    b.rod([x+s*.333,.568,.204],[x+s*.674,.98,-.141],.015,hide,6);
  }
  runner.mesh.geometry.computeVertexNormals();
  let beat=.34,entry=0,previous=-1;
  return (age,dt,reduced)=>{
    const running=age>=0&&age<6.4;
    if(age<previous||previous<0)entry=beat;
    previous=age;
    // Sixteen picks. Ease from the parked shed to avoid a shuttle jump when
    // the demonstration is started (or restarted) part way through a throw.
    if(!reduced){
      beat=running?entry+age/.4+(Math.round(entry)-entry)*ease(age/.24):(beat+dt*.206)%32;
    }
    const k=frac(beat),direction=Math.floor(beat)%2?-1:1,
      travel=ease((k-.08)/.58),impact=ease((k-.62)/.21)-ease((k-.83)/.17),
      advance=Math.floor(beat)+ease((k-.74)/.26),
      lift=(1-2*ease((k-.64)/.36))*direction*(running&&!reduced?.163:.081);
    const row=(8-(Math.floor(beat+(k>=.82?1:0))%8))%8;
    banks[0](lift,row);banks[1](-lift,row);lever.mesh.rotation.z=lift*.55;
    const swing=.069+impact*.107;
    sley.mesh.rotation.x=-swing;
    boat.mesh.position.set(x+direction*(travel*2-1)*.895,2.653-1.172*cos(swing)+.136*sin(swing),.39+1.172*sin(swing)+.136*cos(swing));
    drive.mesh.rotation.z=beat*PI;ratchet.mesh.rotation.z=-beat*TAU+.102;
    chain(advance);cloth(frac(advance/16)+(reduced&&running?.045*ease(age/6.4):0));
  };
}

export function engines(root,ctx,hall){
  const material=finish(ctx.tex('engines'));
  function install(id,x,z,w,d,build){
    const group=new T.Group();group.name=id;group.position.set(x,0,z);
    if(z>0)group.rotation.y=PI;root.add(group);hall.box(x,z,w,d);
    const parts=[],make=(name,x=0,y=0,z=0)=>{
      const part=new Cast(group,material,name,x,y,z);parts.push(part);return part;
    };
    const contact=shadows(group),animate=build(make,make(id+' · fixed'),contact.spot);
    for(const part of parts)part.seal();contact.seal();animate(-1,0,false);
    return state=>{
      const age=state.demo?.id===id?state.demo.age:-1;
      if(age<0&&state.camera&&Math.abs(state.camera.position.x-x)>42)return;
      animate(age,Math.min(.08,state.dt||0),state.reduced);
    };
  }
  const runPress=install('press',-26,-6.45,6.67,3.86,press);
  const runLoom=install('loom',-43,6.2,6.152,4.351,loom);
  return {update(state){runPress(state);runLoom(state)}};
}
