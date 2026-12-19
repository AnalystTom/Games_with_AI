import * as T from 'three';

// Survey: © OpenStreetMap contributors (ODbL), ways 4373995, 315860437,
// 204068874, 153273222, 204068877. Dimensions in metres. In the Eye's local
// coordinates X is the spindle (landward), Z points up-river towards the bridge.
const PI = Math.PI, TAU = 2 * PI, {sin,cos,hypot} = Math;
const yaw = .07286, hub = 69.6, orbit = 64.45;
const eyePlan = (x,z) => [323+x*cos(yaw)-z*sin(yaw), -283+x*sin(yaw)+z*cos(yaw)];
const eyeBox = (x,z,w,d) => [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>eyePlan(x+a*w/2,z+b*d/2));
const arc = (a,r=30.4) => [330.68+r*cos(a), -138.36+r*sin(a)];
const steps = 15, sweep = 1.09;
const colonnade = Array.from({length:steps+1},(_,i)=>arc(sweep*(2*i/steps-1)));
const sw=[333.46,-26.58], se=[410.29,-15.95], ne=[454.91,-237.71], nw=[349.53,-252.05];
const n1=[344.49,-180.71], n2=[339.94,-181], n3=[339.01,-167.98];
const s1=[334.81,-111.63], s2=[333.77,-98.18], s3=[339.33,-96.24];
const outer=[nw,n1,n2,n3,colonnade[0],...colonnade.slice(1,-1),colonnade[steps],s1,s2,s3,sw,se,ne];
const terrace=[[336.39,-160.81],[332.54,-115.51]];
export const southBlocks = [
  outer, [...terrace,s1,...colonnade.slice().reverse(),n3],
  eyeBox(9.15,0,10.3,62),eyeBox(-1.9,0,12.2,62),
  ...[-1,1].flatMap(k=>[eyeBox(36.3,k*12.2,5,3.6),eyeBox(11,k*33.8,7,3.6)]),
  eyeBox(76.5,0,4.3,8.8),
];

// One indexed stream per material and range; frames use (street right, up,
// outwards). Each ashlar face is mapped in metres, including intrados/returns.
const white=0xffffff, chalk=0xe8e0ce, stone=0xcbbaa1, shade=0x9a8874, soot=0x645e58;
const copper=0x73a799, verdigris=0x46756d, iron=0x273341, brass=0xc8a061;
const pearl=0xf3f5f6, aluminium=0xc8d0d5, dark=0x2e343c;
const both=[-1,1], uvWhite=[0,0,1,1];
const colorCache=new Map();
function rgb(c){
  if(!colorCache.has(c))colorCache.set(c,new T.Color(c));
  return colorCache.get(c);
}
const hash=i=>{const a=sin(i*19.351+31.817)*3131.713;return a-Math.floor(a)};
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const len=(a,b)=>hypot(...a.map((v,i)=>v-b[i]));
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const norm=a=>{const d=hypot(...a)||1;return a.map(v=>v/d)};
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
function atlas(x,y,w,h){return [(x+3)/2048,1-(y+h-3)/2048,(x+w-3)/2048,1-(y+3)/2048]}
const pane=i=>atlas(i%8*256,(i>>3)*512,256,512);
const sign=i=>atlas(i%4*512,1024+(i>>2)*128,512,128);
const flag=i=>atlas(i*256,1536,256,i>=5?256:512);

class Batch {
  constructor(material,scale=0){
    this.material=material; this.scale=scale;
    this.p=[];this.n=[];this.c=[];this.uv=[];this.index=[];
  }
  vertex(p,n,colour,u,v,ao=1){
    const {r,g,b}=rgb(colour);
    this.p.push(...p);this.n.push(...n);this.c.push(r*ao,g*ao,b*ao);this.uv.push(u,v);
  }
  quad(a,b,c,d,col=white,uv,light=1,top=light){
    const i=this.p.length/3, n=norm(cross(sub(b,a),sub(d,a)));
    const [u,v,U,V]=uv||uvWhite;
    this.vertex(a,n,col,u,v,light);this.vertex(b,n,col,U,v,light);
    this.vertex(c,n,col,U,V,top);this.vertex(d,n,col,u,V,top);
    this.index.push(i,i+1,i+2,i,i+2,i+3);
  }
  tri(a,b,c,col=white){
    const i=this.p.length/3,n=norm(cross(sub(b,a),sub(c,a)));
    this.vertex(a,n,col,0,0);this.vertex(b,n,col,1,0);this.vertex(c,n,col,.5,1);this.index.push(i,i+1,i+2);
  }
  // Tapered smooth members with optional end plates. Also used for the shafts
  // of the giant order, with rings of masonry following the actual cylinders.
  rod(a,b,r,col=white,N=6,R=r,cap=false){
    const axis=norm(sub(b,a)),u=norm(cross(axis,Math.abs(axis[2])<.8?[0,0,1]:[0,1,0])),v=cross(axis,u);
    const L=len(a,b), t=(r-R)/Math.max(.001,L),i=this.p.length/3;
    for(let j=0;j<=N;j++){
      const f=TAU*j/N, s=u.map((k,l)=>k*cos(f)+v[l]*sin(f)),n=norm(s.map((k,l)=>k+axis[l]*t));
      this.vertex(a.map((k,l)=>k+s[l]*r),n,col,j/N*TAU*r/8,a[1]/8);
      this.vertex(b.map((k,l)=>k+s[l]*R),n,col,j/N*TAU*r/8,(a[1]+L)/8);
      const m=i+2*j;if(j)this.index.push(m-2,m,m+1,m-2,m+1,m-1);
    }
    if(cap)for(let j=1;j<N-1;j++){
      this.index.push(i,i+2*j+2,i+2*j,i+1,i+2*j+1,i+2*j+3);
    }
  }
  horizontal(points,y,col,up=true,holes=[]){
    const v=p=>p.map(([x,z])=>new T.Vector2(x,z));
    const all=[...points,...holes.flat()], idx=T.ShapeUtils.triangulateShape(v(points),holes.map(v));
    const base=this.p.length/3;for(const [x,z] of all)this.vertex([x,y,z],[0,up?1:-1,0],col,x/8,z/8);
    for(const [a,b,c] of idx)this.index.push(base+a,base+(up?c:b),base+(up?b:c));
  }
  mesh(group,name,shadow=true,count=0){
    if(!this.index.length)return;
    const g=new T.BufferGeometry();
    for(const [k,data,d] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(data,d));
    g.setIndex(this.index);g.computeBoundingSphere();
    const o=count?new T.InstancedMesh(g,this.material,count):new T.Mesh(g,this.material);
    o.castShadow=shadow;o.receiveShadow=true;o.name='South Bank / '+name;group.add(o);
    this.p=this.n=this.c=this.uv=this.index=null;
    return o;
  }
}
class Frame {
  constructor(a=[0,0],b=[1,0]){this.a=a;this.w=len(a,b);this.dx=(b[0]-a[0])/this.w;this.dz=(b[1]-a[1])/this.w}
  plan(u,v){return [this.a[0]+this.dx*u-this.dz*v,this.a[1]+this.dz*u+this.dx*v]}
  at(u,y,v){return [this.a[0]+this.dx*u-this.dz*v,y,this.a[1]+this.dz*u+this.dx*v]}
  face(m,l,r,b,t,z,col=white,uv,light=1,top=light){
    const s=m.scale;
    m.quad(this.at(l,b,z),this.at(r,b,z),this.at(r,t,z),this.at(l,t,z),col,uv||(s?[l*s,b*s,r*s,t*s]:null),light,top);
  }
  // Front and returns only for attached trim; close the back for detached work.
  box(m,u,y,z,w,h,d,col,back=true){
    const l=u-w/2,r=u+w/2,b=y-h/2,t=y+h/2,f=z+d/2,k=z-d/2;
    const a=this.at(l,b,f),B=this.at(r,b,f),c=this.at(r,t,f),D=this.at(l,t,f);
    const A=this.at(l,b,k),e=this.at(r,b,k),C=this.at(r,t,k),g=this.at(l,t,k);
    const s=m.scale,uv=s?[l*s,b*s,r*s,t*s]:null,side=s?[k*s,b*s,f*s,t*s]:null;
    m.quad(a,B,c,D,col,uv);m.quad(B,e,C,c,col,side,.91);m.quad(A,a,D,g,col,side,.91);
    m.quad(D,c,C,g,col);m.quad(A,e,B,a,col,null,.68);
    if(back)m.quad(e,A,g,C,col,uv);
  }
}
const world=new Frame();
// The game renders directly into non-MSAA targets (including two smaller
// reflections). Preserve subpixel wire coverage there: project a thin ribbon,
// then integrate its width over a pixel rather than dropping alternate pixels.
function wireMaterial(dusk){
  const mat=new T.MeshLambertMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false});
  mat.forceSinglePass=true;
  const viewport=new T.Vector4();
  mat.onBeforeRender=renderer=>renderer.getCurrentViewport(viewport);
  mat.onBeforeCompile=sh=>{
    sh.uniforms.wireViewport={value:viewport};sh.uniforms.southDusk=dusk;
    sh.vertexShader='uniform vec4 wireViewport; varying vec2 wirePixel;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec3 along=normalize(mat3(modelViewMatrix)*normal);
      vec2 lateral=normalize(cross(along,normalize(mvPosition.xyz)).xy+vec2(.0000001));
      float pixelSize=.5*wireViewport.w*projectionMatrix[1][1]/max(1.,-mvPosition.z);
      float hw=uv.y*pixelSize;
      float dy=(hw+.85)*uv.x;
      gl_Position.xy+=lateral*dy*2.*gl_Position.w/wireViewport.zw;
      wirePixel=vec2(dy,hw);`);
    sh.fragmentShader='uniform float southDusk; varying vec2 wirePixel;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=abs(wirePixel.x);
      float shape=clamp(wirePixel.y+.5-edge,0.,1.)-clamp(.5-wirePixel.y-edge,0.,1.);
      diffuseColor.a=.92*shape;
      outgoingLight=.23*outgoingLight+diffuseColor.rgb*(.65+.21*max(0.,1.-edge))*(1.-.87*southDusk)+vec3(.035,.014,.04)*southDusk;
      #include <opaque_fragment>`);
  };
  return mat;
}
class Wires extends Batch {
  rod(a,b,r,c){
    const i=this.p.length/3,dir=norm(sub(b,a));
    for(const point of [a,b])for(const k of both)this.vertex(point,dir,c,k,r);
    this.index.push(i,i+1,i+2,i+2,i+1,i+3);
  }
}
function materialBank(ctx){
  function map(name,repeat=false){
    const tex=ctx.tex('south'+name);tex.anisotropy=4;
    if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping;
    return tex;
  }
  const lit=[],lambert=(params={})=>new T.MeshLambertMaterial({vertexColors:true,...params});
  function luminous(m,c,k){m.emissive.setHex(c);m.emissiveIntensity=0;lit.push([m,k]);return m}
  const metal=(params={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.13,...params});
  const back=T.DoubleSide;
  const glass=metal({color:0x799fb1,transparent:true,depthWrite:false,opacity:.55,roughness:.14,metalness:.19});
  // A horizon reflection, independent of availability of an environment map.
  // Use view space as the camera may itself be riding the wheel.
  const dusk={value:0};
  glass.onBeforeCompile=shader=>{
    shader.uniforms.southDusk=dusk;
    shader.fragmentShader='uniform float southDusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 V=normalize(vViewPosition);
      float edge=pow(1.-clamp(dot(normal,V),0.,1.),3.);
      vec3 ref=inverseTransformDirection(reflect(-V,normal),viewMatrix);
      float h=smoothstep(-.14,.18,ref.y+.025*sin(ref.x*34.));
      vec3 sky=mix(vec3(.041,.087,.105),vec3(.56,.79,.95),h);
      sky+=vec3(.82)*smoothstep(.91,1.,sin(ref.z*8.+ref.y*14.))*h;
      outgoingLight=outgoingLight*.38+sky*(.37+edge*.9)*(1.-.84*southDusk);
      diffuseColor.a=.46+.43*edge+.08*h;
      #include <opaque_fragment>`);
  };
  // Bake the shape of the floodlights into the stone shading rather than
  // adding dozens of scene lights. Multiply by the actual texture and colour
  // so the lighting still describes the mouldings, not a flat blue silhouette.
  function masonry(mat){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.southDusk=dusk;
      shader.vertexShader='varying vec3 sbP;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        sbP=position;`);
      shader.fragmentShader='varying vec3 sbP; uniform float southDusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 P=sbP, N=inverseTransformDirection(normal,viewMatrix);
        float h=P.y;
        float waterFront=1.-smoothstep(366.,389.,P.x);
        float arc=waterFront*smoothstep(87.,117.,-P.z)*(1.-smoothstep(161.,190.,-P.z));
        float u=mix(P.x*.99-P.z*.14,P.z*.997+P.x*.079,abs(N.x));
        float upper=smoothstep(5.,6.,h)*(1.-smoothstep(17.,22.,h));
        float contact=1.-.42*exp(-max(0.,h)*2.4);
        float seed=fract(sin(dot(floor(P.xz*vec2(.39,.59)),vec2(131.1,15.6)))*1415.46);
        float grime=.9+.06*sin(u*1.6)+.025*cos(u*21.7)+.03*sin(u*6.5)+seed*.035;
        float falloff=mix(.89,1.,smoothstep(0.,.64,abs(P.y-5.09)));
        falloff*=1.-.27*exp(-max(.0,21.96-h)*1.4)*step(h,21.96);
        float top=1.-smoothstep(23.4,26.6,h);
        float wash=.4+.6*pow(.5+.5*cos(u*1.47),2.);
        float kick=wash*exp(-abs(h-5.43)*.148);
        vec3 lamps=mix(vec3(.29,.115,.043),mix(vec3(.108,.12,.81),vec3(.025,.47,1.05),arc),waterFront);
        vec3 stone=diffuseColor.rgb;
        vec3 flood=lamps*(.16+.69*kick+.3*upper)*top*(.45+.55*max(.0,abs(N.x)+abs(N.z)));
        flood+=vec3(1.,.50,.21)*(.064+.61*kick)*exp(-abs(h-3.)*.57);
        flood+=vec3(.17,.48,.89)*arc*exp(-abs(h-21.)*.78)*.63;
        outgoingLight+=stone*flood*southDusk;
        outgoingLight*=contact*falloff*mix(.75,1.,grime)*mix(1.,grime,1.-upper);
        #include <opaque_fragment>`);
    };
    return mat;
  }
  return {
    stone:masonry(lambert({map:map('Stone',true),side:back})),
    roof:lambert({map:map('Roof',true),side:back}),
    trim:masonry(lambert({side:back})),
    art:luminous(lambert({map:map('Craft'),emissiveMap:map('Lights'),side:back}),0xfff3df,1.2),
    patina:luminous(metal({side:back}),0x2188ec,.32),
    flash:luminous(lambert({side:back}),0xffcc83,2.0),
    frame:luminous(metal(),0xff2689,.38),
    rim:luminous(metal(),0xff168e,1.23),
    led:luminous(lambert(),0xff87cf,4.6),
    wire:wireMaterial(dusk),pier:lambert({side:back}),
    shell:luminous(metal({side:back}),0x3c528c,.17),glass,
    porthole:luminous(lambert({side:back}),0xf7ce88,.72),
    update(n){dusk.value=n;for(const [m,k] of lit)m.emissiveIntensity=k*n},
  };
}

// COUNTY HALL
// The 1911 river front, concave Ionic screen and bridge end are not copies of
// one elevation. The corner pavilions have double-height arched reveals;
// the shopfronts are cut into the rusticated, single-storey podium below.
function countyHall(root,m,ranges){
  const ash=new Batch(m.stone,1/8), roof=new Batch(m.roof), trim=new Batch(m.trim);
  const art=new Batch(m.art), green=new Batch(m.patina), lamps=new Batch(m.flash);
  const detail=[];
  function local(x,z,range){
    const d=new Batch(m.trim);detail.push({d,x,z,range});return d;
  }
  const south=local(364,-55,155),north=local(374,-213,155),centre=local(350,-138,158),rear=local(440,-130,112);
  const ornament=f=>f.a[0]>402&&f.dz<-.8?rear:f.a[1]<-159?north:f.a[1]>-90?south:centre;
  const eave=23.15, ridge=33.45;
  const box=(f,t,u,y,z,w,h,d,c)=>f.box(t,u,y,z,w,h,d,c,false);
  const strip=(f,t,l,r,y,h,d,c,z=0)=>box(f,t,(l+r)/2,y,z+d/2-.035,r-l,h,d+.07,c);
  function board(f,u,y,z,w,h,id,vertical=false){
    f.box(trim,u,y,z,w+.10,h+.105,.12,iron);
    f.face(art,u-w/2,u+w/2,y-h/2,y+h/2,z+.064,white,vertical?flag(id):sign(id));
  }
  function lantern(f,u,y,z){
    const t=ornament(f);
    box(f,t,u,y,z,.18,.53,.18,iron);box(f,t,u,y+.21,z+.23,.075,.08,.47,iron);
    f.box(lamps,u,y-.12,z+.42,.27,.45,.27,0xffedb8);
    for(const k of both){
      f.box(t,u,y-.12+.25*k,z+.42,.37,.076,.37,iron);
      f.box(t,u+.133*k,y-.12,z+.554,.029,.45,.032,iron);
    }
    t.rod(f.at(u,y+.14,z+.42),f.at(u,y+.31,z+.42),.27,iron,4,.034,true);
  }
  // Every sash has an actual recessed back and four jambs. Cut the surrounding
  // wall as four contiguous quads, avoiding coplanar windows and mortar seams.
  function bay(f,l,r,b,t,y0,y1,w,z,id,depth=.29,ao=1){
    const u=(l+r)/2,L=u-w/2,R=u+w/2,B=z-depth;
    function patch(x1,x2,h1,h2,a=ao,c=a){if(x2>x1&&h2>h1)f.face(ash,x1,x2,h1,h2,z,white,null,a,c)}
    patch(l,L,b,t);patch(R,r,b,t);patch(L,R,b,y0,ao,ao*.83);patch(L,R,y1,t,ao*.88,ao);
    for(const k of [L,R])ash.quad(f.at(k,y0,B),f.at(k,y0,z),f.at(k,y1,z),f.at(k,y1,B),0xdbd6cb,[0,y0/8,depth/8,y1/8],.66,.57);
    for(const a of [y1,y0])trim.quad(f.at(L,a,B),f.at(R,a,B),f.at(R,a,z),f.at(L,a,z),a===y0?stone:shade);
    f.face(art,L,R,y0,y1,B,white,pane(id),.89,.72);
  }
  function rusticate(f,l,r,b,t,z,d){
    for(let y=b;y<t-.1;y+=.5){
      f.face(d,l,r,y,y+.055,z+.012,soot);
      // Open-backed splay, two faces instead of a solid block per arris.
      d.quad(f.at(l,y+.055,z+.012),f.at(r,y+.055,z+.012),f.at(r,y+.10,z+.069),f.at(l,y+.10,z+.069),stone);
      d.quad(f.at(l,y+.10,z+.069),f.at(r,y+.10,z+.069),f.at(r,y+.14,z+.008),f.at(l,y+.14,z+.008),chalk);
    }
  }
  function arch(f,u,y,z,rx,ry,h,depth,n,col=chalk,batch=trim){
    const pt=(j,o=0,D=z)=>f.at(u+(rx+o)*cos(j*PI/n),y+(ry+o)*sin(j*PI/n),D);
    for(let j=0;j<n;j++){
      const key=j===(n-1)/2, H=key?h*1.38:h;
      const l=j+.019,r=j+1-.019,Z=z+(key?.12:0);
      const a=pt(l,0,Z),b=pt(l,H,Z),c=pt(r,H,Z),e=pt(r,0,Z);
      batch.quad(a,b,c,e,key?chalk:col,null,.78,1);batch.quad(pt(l,0,z-depth),a,e,pt(r,0,z-depth),shade);
      if(key){batch.quad(b,pt(l,H,z-.05),pt(r,H,z-.05),c,stone);batch.quad(a,b,pt(l,H,z),pt(l,0,z),stone);batch.quad(e,c,pt(r,H,z),pt(r,0,z),stone)}
    }
  }
  function pediment(f,u,y,z,w,h,t){
    const a=f.at(u-w/2,y,z),b=f.at(u+w/2,y,z),c=f.at(u,y+h,z);
    t.tri(a,b,c,stone);t.rod(a,c,.09,chalk,5);t.rod(c,b,.09,chalk,5);
    box(f,t,u,y,z,w+.22,.155,.43,chalk);
  }
  // Mansard dormers: a pair of copper cheeks recede into each roof slope.
  function dormer(f,u,y,z,w,h,crowned=false){
    const a=u-w/2,b=u+w/2,t=y+h;
    f.face(art,a,b,y,t,z,white,pane(hash(u+y)>.75?9:8));
    for(const p of [a,b]){
      green.quad(f.at(p,y,z),f.at(p,y,z-.65),f.at(p,t,z-3.55),f.at(p,t,z+.06),verdigris);
      box(f,green,p,y+h*.5,z,.135,h,.19,copper);
    }
    box(f,green,u,t,z-1.55,w+.48,.19,3.67,copper);
    box(f,green,u,t-.18,z+.065,w+.27,.15,.23,verdigris);
    if(crowned){
      green.tri(f.at(a-.2,t,z+.31),f.at(b+.2,t,z+.31),f.at(u,t+.63,z+.31),verdigris);
      for(const k of both)green.rod(f.at(u+k*(w*.5+.25),t,z+.35),f.at(u,t+.66,z+.35),.104,copper,5);
    }
  }
  function chimney(f,u,z,y=36){
    const d=ornament(f);
    f.box(ash,u,y-5.4,z,2.53,10.8,1.42,0xfffbef);
    for(const [dy,w,h,k,c] of [[-5.2,2.72,.28,1.65,stone],[-.58,2.8,.22,1.67,shade],[-.31,3,.34,1.91,chalk],[0,2.72,.28,1.6,stone]])f.box(trim,u,y+dy,z,w,h,k,c);
    for(const k of both){
      for(let i=1;i<8;i++)box(f,d,u,y-i*.65,z+k*.714,2.68,.095,.11,stone);
      d.rod(f.at(u+k*.83,y,z),f.at(u+k*.83,y+.85,z),.041,iron,4);
    }
    d.rod(f.at(u-.85,y+.79,z),f.at(u+.85,y+.79,z),.04,iron,4);
  }
  function mouldings(f,l,r,z,d){
    for(const [y,h,w,c] of [[4.64,.17,.14,shade],[4.94,.45,.4,chalk],[5.2,.12,.53,stone],[17.85,.28,.19,stone],[18.08,.15,.33,chalk],[21.24,.21,.26,stone],[21.7,.65,.46,stone],[22.14,.25,.79,chalk],[22.38,.22,.6,shade],[22.81,.66,.28,stone],[23.17,.19,.6,verdigris]])strip(f,trim,l,r,y,h,w,c,z);
    for(const y of [4.78,5.4,17.64,20.97,21.43,22.47])f.face(d,l,r,y-.06,y+.041,z+.02,shade);
    // Continuous carved modillion band, stretched over one bay at a time.
    const count=Math.ceil((r-l)/1.65);
    for(let j=0;j<count;j++)f.face(art,l+j*(r-l)/count,l+(j+1)*(r-l)/count,21.57,21.95,z+.45,white,flag(7));
  }
  function entrance(f,l,r,z,id,door=12){
    const u=(l+r)/2,w=Math.min(2.9,r-l-.56),d=ornament(f);
    bay(f,l,r,-.25,5.14,.0,3.54,w,z,door,.55,.88);
    for(const k of both){
      box(f,trim,u+k*(w/2+.09),1.87,z+.04,.19,3.7,.31,stone);
      box(f,d,u+k*w*.062,1.3,z-.42,.045,.71,.14,brass);
    }
    if(id!==null){
      box(f,trim,u,3.53,z+.37,w+.48,.15,1.22,iron);
      board(f,u,3.98,z+.89,w+.35,.76,id);
      for(const k of both)d.rod(f.at(u+w*.4*k,4.56,z),f.at(u+w*.4*k,3.6,z+1),.035,iron,5);
    }
  }
  // Bay positions for the window pediments track the projecting pavilions.
  function wing(f,l,r,count,doors={},secondary=false){
    const d=ornament(f),w=(r-l)/count;
    for(let j=0;j<count;j++){
      const A=l+j*w,B=A+w,u=(A+B)/2,seed=u*31+f.a[1],big=j%5===2;
      const width=Math.min(2.04,w*.52);
      if(j in doors){
        entrance(f,A,B,0,doors[j],12+j%3);
        for(const k of both)lantern(f,u+k*(w/2-.14),3.18,.05);
      }else{
        bay(f,A,B,-.22,5.14,1.04,3.83,width+.27,0,10+j%2,.38,.9);
        for(const k of both){
          const x=u+k*(width+.27)*.5;
          rusticate(f,k<0?A:x,k<0?x:B,1,4.5,0,d);
        }
        strip(f,ash,A,B,.42,.86,.14,0xd7d1ca);strip(f,d,A,B,.921,.14,.25,stone);
        box(f,trim,u,1.04,.06,width+.55,.16,.45,stone);
        box(f,d,u,4.02,.06,width+.7,.33,.26,stone);
        // Cast-iron subframe and two projecting bars over the recessed grille.
        for(const k of both){
          box(f,d,u+k*width*.27,2.46,-.21,.05,2.68,.059,iron);
          box(f,d,u,2.46+k*.81,-.207,width+.29,.06,.073,iron);
        }
      }
      for(const [i,b,t,y,h] of [[0,5.14,9.85,5.62,3.47],[1,9.85,14.05,10.43,2.98],[2,14.05,18.15,14.74,2.61],[3,18.15,eave,18.73,2.0]]){
        const id=Math.floor(hash(seed+34*i)*8),W=width*(i===3?.92:1);
        bay(f,A,B,b,t,y,y+h,W,0,id,.248,i===3?.77:1);
        if(i===0||!secondary)box(f,i===0?trim:d,u,y-.068,.086,W+.43,.16,.34,chalk);
        if(i===0){
          for(const k of both)box(f,d,u+k*(W/2+.098),y+h/2,.045,.185,h,.23,stone);
          box(f,trim,u,9.18,.16,W+.48,.18,.49,stone);
          if(big)pediment(f,u,9.28,.31,W+.43,.69,d);
          else if(!secondary)arch(f,u,9.26,.32,W*.49,.49,.15,.34,9,stone,d);
          if(!secondary)box(f,d,u,9.21,.34,.42,.53,.22,chalk);
        }
      }
      if(!secondary){
        dormer(f,u,23.16,-.43,1.93,2.33,j===0||j===count-1);
        if(j%2===1)dormer(f,u,26.59,-3.18,1.55,1.98);
        if(j%4===3&&j<count-1)chimney(f,u+w*.47,-6.8,35.88+hash(seed)*.74);
      }else if(j%2===1)dormer(f,u,23.16,-.43,2.05,2.31);
      if(!secondary&&(j===0||j===count-1||j%5===4)){
        const x=j===0?l+.12:B-.12;
        d.rod(f.at(x,.23,.21),f.at(x,22,.21),.085,verdigris,5);
        for(let k=1;k<21;k+=3)box(f,d,x,k,.13,.21,.12,.37,iron);
      }
    }
    mouldings(f,l,r,0,d);
  }
  // A single deep, vaulted bay cuts through each rusticated corner.
  function pavilion(f,l,r,grand=false,door=15){
    const d=ornament(f),w=r-l,u=(l+r)*.5,half=grand?3.5:2.65;
    const z=grand?.63:.57,Y=16.66;
    for(const k of both){
      const a=k<0?l:u+half,b=k<0?u-half:r;
      f.face(ash,a,b,-.21,eave,z,white,null,.82,.98);
      rusticate(f,a,b,1,21,z,d);
      const x=k<0?b:a;
      ash.quad(f.at(x,0,z-1.57),f.at(x,0,z),f.at(x,eave,z),f.at(x,eave,z-1.57),0xccbda6,[0,0,.21,eave/8]);
      const end=k<0?l:r;
      ash.quad(f.at(end,0,-.14),f.at(end,0,z),f.at(end,eave,z),f.at(end,eave,-.14),white,[0,0,.1,eave/8]);
      box(f,trim,end-k*.35,11.6,z,.72,20.2,.26,stone);
      for(let j=0;j<4;j++)box(f,d,end-k*.35,1.95+j*5.87,z+.1,.92,.21,.47,chalk);
      const p=u+k*(half+1.19);
      for(let i=0;i<3;i++)f.box(trim,p,23.4+i*.31,-.07,1.45-i*.32,.32,1.38-i*.25,stone);
      trim.rod(f.at(p,24.06,-.07),f.at(p,24.78,-.07),.5,stone,8,.18,true);
    }
    // Real arched soffit with a fan of wedge-shaped voussoirs.
    const span=grand?2.66:2.61, n=17;
    const pt=(a,v)=>f.at(u+half*cos(a),Y+span*sin(a),v);
    for(let i=0;i<n;i++){
      const a=(i+1)*PI/n,b=i*PI/n;
      const A=pt(a,z),B=pt(b,z);
      ash.quad(A,B,f.at(u+half*cos(b),eave,z),f.at(u+half*cos(a),eave,z),white,[(u+half*cos(a))/8,Y/8,(u+half*cos(b))/8,eave/8]);
      trim.quad(A,pt(a,z-1.6),pt(b,z-1.6),B,shade);
    }
    arch(f,u,Y,z+.14,half,span,.75,.41,n,stone);
    f.face(ash,u-half,u+half,-.2,20,z-1.51,0xbdb5ad);
    const W=half*1.84;
    f.face(art,u-W*.5,u+W*.5,0,4.27,z-1.432,white,pane(door));
    arch(f,u,3.37,z,half,1.02,.72,1.43,13,stone);
    for(const k of [-1,0,1]){
      const x=u+k*half*.56;
      for(const [y,h] of [[5.19,3.88],[10.13,3.27],[14.25,3.72]])f.face(art,x-half*.216,x+half*.216,y,y+h,z-1.459,white,pane(k===0?4:0));
    }
    f.face(art,u-1.21,u+1.21,19.88,21.25,z+.026,white,pane(7));
    for(const k of both){
      const x=u+k*(grand?half-.69:half*.28);
      column(f,x,z-.6,5.1,grand?19.28:17.92,grand?.53:.23,d);
      lantern(f,u+k*(half+.48),3.15,z+.23);
    }
    strip(f,trim,l,r,4.95,.56,.41,chalk,z);
    strip(f,trim,l,r,5.29,.14,.63,stone,z);
    strip(f,trim,l,r,21.57,.51,.36,stone,z);
    strip(f,trim,l,r,22.18,.5,.88,chalk,z);
    strip(f,trim,l,r,22.73,.65,.41,stone,z);
    strip(f,trim,l,r,23.14,.24,.56,verdigris,z);
    pediment(f,u,9.35,z-.4,3.14,1.0,trim);
    box(f,trim,u,9.49,z-.21,.68,.87,.33,chalk);
    // Stone heraldic centrepiece over the pediment.
    for(const k of both){
      d.rod(f.at(u+k*.24,10.33,z-.33),f.at(u+k*.43,11.52,z-.44),.13,stone,6,.24);
      d.rod(f.at(u+k*.44,11.44,z-.42),f.at(u+k*.8,11.04,z-.36),.16,chalk,6,.09);
    }
    d.rod(f.at(u,10.89,z-.43),f.at(u,11.87,z-.45),.28,stone,8,.43,true);
    d.rod(f.at(u,11.87,z-.45),f.at(u,12.31,z-.49),.23,chalk,7,.18,true);
    dormer(f,u,23.22,-.44,2.23,2.19,true);
  }
  function column(f,x,z,b,t,r,d){
    const at=y=>f.at(x,y,z);
    ash.rod(at(b+.45),at(t-.68),r,white,14,r*.86);
    for(const [y,w,h,col] of [[b+.17,1.31,.34,stone],[b+.42,1.17,.16,chalk],[b+.59,1.08,.14,stone],[t-.77,1,.14,stone],[t-.51,1.21,.39,chalk]])trim.rod(at(y-h*.5),at(y+h*.5),r*w,col,12,r*w,true);
    f.box(trim,x,t-.15,z,r*2.82,.31,r*2.82,chalk);
    for(const k of both){
      const u=x+k*r*.91;
      d.rod(f.at(u,t-.49,z+r*.71),f.at(u,t-.49,z+r*1.34),r*.42,stone,10,r*.42,true);
      d.rod(f.at(u,t-.49,z+r*1.34),f.at(u,t-.49,z+r*1.43),r*.24,shade,8,r*.19,true);
    }
  }
  // The hip line shares vertices at the four corners. The higher central
  // sweep turns inward around the chamber, rising above the straight wings.
  function slope(a,b,A,B,height=ridge,y=eave){
    const p=([x,z],h)=>[x,h,z], w=len(a,b),h=hypot(height-y,len(mix(a,b,.5),mix(A,B,.5)));
    roof.quad(p(a,y),p(b,y),p(B,height),p(A,height),white,[0,0,w/7.2,h/7.2]);
    green.rod(p(A,height),p(B,height),.098,verdigris,5);
  }
  const Rsw=[341.86,-33.48], Rse=[404.03,-24.5], Rne=[446.1,-231.24], Rnw=[357.24,-242.96];
  const Rn=[351.62,-172.75], Rs=[346.76,-103.93];
  const hip=(a,b,A,B,c,d)=>{
    slope(a,b,A,B);slope(d,c,B,A,ridge,21.9);
    trim.rod([a[0],eave,a[1]],[A[0],ridge,A[1]],.088,soot,5);
  };
  const isw=[350,-39.9],ise=[397,-33.5],ine=[437.6,-225],inw=[365,-234.5],ins=[355,-104],inn=[359,-174];
  hip(sw,se,Rsw,Rse,isw,ise);hip(se,ne,Rse,Rne,ise,ine);hip(ne,nw,Rne,Rnw,ine,inw);
  hip(nw,n1,Rnw,Rn,inw,inn);hip(s3,sw,Rs,Rsw,ins,isw);
  const flankN=new Frame(nw,n1),flankS=new Frame(s3,sw),bridge=new Frame(sw,se),end=new Frame(ne,nw),back=new Frame(se,ne);
  for(const [f,reverse] of [[flankS,false],[flankN,true]]){
    const l=reverse?13.2:0, r=reverse?f.w:f.w-13.2;
    pavilion(f,reverse?0:r,reverse?l:f.w);
    wing(f,l,r,14,reverse?{0:3,3:12,7:6,8:6,9:null,13:4}:{0:0,1:13,4:7,7:8,8:null,12:4});
    board(f,(l+r)*.5,11.98,.4,2.04,4.13,reverse?3:2,true);
    board(f,reverse?3.88:f.w-2.57,2.87,.92,2.35,.58,10);
  }
  for(const [a,b,left] of [[n1,n2,true],[s2,s3,false]]){
    const f=new Frame(a,b);wing(f,0,f.w,1,{},true);
    slope(a,b,left?Rn:Rs,left?[347,-173]:[343,-105]);
  }
  for(const [a,b,innerA,innerB,id] of [[n2,n3,[347,-173],Rn,11],[s1,s2,Rs,[343,-105],0]]){
    const f=new Frame(a,b);pavilion(f,0,f.w,true,12);
    board(f,f.w/2,3.18,.34,3.92,.93,id);
    slope(a,b,innerA,innerB);chimney(f,f.w*.49,-6.1,37.76);
  }
  for(const [a,b,A,B] of [[n3,colonnade[0],Rn,arc(-sweep,39.7)],[colonnade[steps],s1,arc(sweep,39.7),Rs]]){
    const f=new Frame(a,b);wing(f,0,f.w,2,{},true);slope(a,b,A,B,34.88);
  }
  // Westminster Bridge Road carriage entrance, with a vaulted passage behind
  // the portcullis. The opposite entrance faces Belvedere Road.
  function gate(f,u,w,high){
    const r=w*.5,y=6.15,H=3.89,d=ornament(f),N=19;
    for(let i=0;i<N;i++){
      const a=i*PI/N,b=(i+1)*PI/N;
      const arcPt=(angle,z)=>f.at(u+r*cos(angle),y+H*sin(angle),z);
      trim.quad(arcPt(a,0),arcPt(b,0),arcPt(b,-9),arcPt(a,-9),shade,null,.95,.28);
      ash.quad(arcPt(b,0),arcPt(a,0),f.at(u+r*cos(a),11.18,0),f.at(u+r*cos(b),11.18,0),white,[i/11,y/8,(i+1)/11,11.18/8]);
    }
    for(const k of both){
      const x=u+k*r;ash.quad(f.at(x,0,0),f.at(x,y,0),f.at(x,y,-9),f.at(x,0,-9),white,[0,0,.76,1.125],.78,.23);
      lantern(f,x+k*.39,3.36,.35);
      box(f,trim,x+k*.22,y/2,.1,.41,y,.51,stone);
      strip(f,d,x-.37,x+.37,y,.31,.6,chalk);
    }
    arch(f,u,y,.25,r,H,.81,.41,N,stone);
    f.face(art,u-r,u+r,0,10.33,-8.94,0x74685e,pane(13));
    for(let i=-14;i<=14;i++){
      const x=u+i*r/15;box(f,d,x,1.64,-1.12,.047,3.28,.07,iron);
      d.rod(f.at(x,3.24,-1.12),f.at(x,3.5,-1.12),.078,brass,4,0);
    }
    for(const y of [.32,2.8,3.13])box(f,d,u,y,-1.12,w,.085,.11,iron);
    for(let i=-1;i<=1;i++){
      const x=u+i*w/3;bay(f,x-w/6,x+w/6,11.18,17.92,11.94,16.65,1.73,.0,2+i);
      bay(f,x-w/6,x+w/6,17.92,eave,18.63,20.82,1.57,.0,6-i);
    }
    for(const y of [11.14,17.99,21.75,22.24,22.87])strip(f,trim,u-r,u+r,y,.38,y===22.24?.87:.47,chalk);
    pediment(f,u,22.91,.54,w+1.6,2.41,trim);
    board(f,u,11.2,.52,5.2,1.03,high?1:14);
    f.face(art,u-.72,u+.72,23.06,24.5,.64,white,flag(5));
  }
  function crossWing(f,n,gateway){
    const mid=f.w/2,L=mid-4.32,R=mid+4.32;
    pavilion(f,0,12.2);pavilion(f,f.w-12.2,f.w);
    wing(f,12.2,L,n,gateway?{0:7,3:2}:{1:12,4:3});
    wing(f,R,f.w-12.2,n,gateway?{2:14}:{4:6});
    gate(f,mid,8.64,gateway);
    for(const k of both){
      const x=mid+4.94*k;
      column(f,x,.49,11.41,21.59,.44,ornament(f));
      // Corbelled landing under the paired columns at the carriage arch.
      box(f,trim,x,11.22,.42,1.46,.44,1.46,chalk);
      box(f,trim,x,10.82,.33,1.26,.39,1.19,stone);
      box(f,trim,x,10.51,.21,1.09,.28,.84,shade);
      box(f,trim,x,10.12,.12,.84,.61,.61,stone);
      chimney(f,mid+k*6.5,-6.92,36.7);
      board(f,mid+k*8.11,8.02,.4,1.81,3.67,2,true);
    }
    board(f,2.55,2.48,.92,2.75,.68,gateway?9:4);
    board(f,f.w-2.55,2.48,.92,2.75,.68,14);
  }
  crossWing(bridge,6,true);crossWing(end,10,false);
  wing(back,0,back.w*.5-4.32,24,{8:2,22:14},true);
  gate(back,back.w/2,8.64,false);
  wing(back,back.w*.5+4.32,back.w,24,{1:1,13:2},true);
  for(let i=12;i<back.w-9;i+=21)chimney(back,i,-7.47,36);

  // Great colonnade. Each bay has its own stone drum, projecting entablature,
  // round attic light, miniature carving and flag staff. One continuous curve
  // at the springing of the roof; tapered return at either side.
  const upperArc=[];
  for(let i=0;i<steps;i++){
    const a=-sweep+2*sweep*i/steps,b=-sweep+2*sweep*(i+1)/steps;
    const f=new Frame(colonnade[i],colonnade[i+1]), w=f.w, u=w/2;
    const F=new Frame(arc(a,33.17),arc(b,33.17));
    const middle=i===7;
    bay(F,0,F.w,4.38,11,5.45,10.46,middle?3.66:2.61,0,middle?12:i%8,.21,.62);
    bay(F,0,F.w,11,15.6,11.46,14.88,2.4,0,(i*3+1)%8,.24,.65);
    bay(F,0,F.w,15.6,20.7,16.17,19.45,2.33,0,i%7,.28,.57);
    for(const y of [5.12,10.71,15.04,19.71])strip(F,trim,-.09,F.w+.09,y,.31,.34,stone);
    const P=(x,r,h)=>{const [X,Z]=arc(x,r);return [X,h,Z]};
    trim.quad(P(a,29.8,19.9),P(b,29.8,19.9),P(b,33.7,19.9),P(a,33.7,19.9),shade);
    f.face(ash,-.05,w+.05,19.94,25.84,0);
    for(const [y,h,v,c] of [[20.04,.36,.52,stone],[20.42,.47,.72,chalk],[20.78,.23,.34,shade],[21.66,.18,.33,stone],[22.1,.58,.66,chalk],[22.62,.23,.47,stone],[25.43,.37,.37,stone],[25.78,.22,.55,chalk]])strip(f,trim,-.1,w+.1,y,h,v,c);
    f.face(art,u-1.21,u+1.21,22.81,25.22,.04,white,flag(6));
    f.face(art,-.67,.67,23.23,24.68,.06,white,flag(5));
    if(i===0)column(f,.05,.03,5.05,19.86,.78,centre);
    column(f,w,.03,5.05,19.86,.78,centre);
    trim.rod(f.at(u,25.52,.01),f.at(u,31.51,.01),.068,chalk,5,.034);
    trim.rod(f.at(u,31.46,.01),f.at(u,31.65,.01),.098,brass,5,.051,true);
    for(let j=0;j<3;j++){
      const x=w*j/3;
      f.face(art,x,x+w/3,25.82,27.07,-.68,white,pane(8));
      box(f,trim,x,26.38,-.5,.17,1.39,.52,stone);
    }
    const A=arc(a,39.7),B=arc(b,39.7);upperArc.push(A);
    if(i===steps-1)upperArc.push(B);
    slope(arc(a,30.81),arc(b,30.81),A,B,35.86,26.9);
    slope(arc(b,44.2),arc(a,44.2),B,A,35.86,23.02);
    // Close the spandrel between projecting columns and low shopfront.
    trim.quad(P(a,30,5.13),P(b,30,5.13),P(b,34,5.13),P(a,34,5.13),stone);
  }
  for(const [p,q] of [[colonnade[0],arc(-sweep,33.17)],[arc(sweep,33.17),colonnade[steps]]]){
    const f=new Frame(p,q);f.face(ash,0,f.w,5,27,0);rusticate(f,0,f.w,5,20,0,centre);
  }
  // Street level: one-storey entrance block and the open air court above it.
  const deck=[...terrace,s1,...colonnade.slice().reverse(),n3];
  ash.horizontal(deck,5.02,0xc9bbb0);
  // Shallow concentric steps on top of the one-storey podium and the curved
  // retaining wall in front of the colonnade. No ground or riverside railing.
  for(let i=0;i<steps;i++){
    const a=-sweep+2*sweep*i/steps,b=-sweep+2*sweep*(i+1)/steps;
    const P=(p,r,h)=>{const [x,z]=arc(p,r);return [x,h,z]};
    for(let j=0;j<5;j++){
      const v=27.06+.42*j,y=5.046+j*.148;
      trim.quad(P(a,v,y),P(b,v,y),P(b,v,y+.148),P(a,v,y+.148),shade);
      trim.quad(P(a,v,y+.148),P(b,v,y+.148),P(b,j===4?33.48:v+.42,y+.148),P(a,j===4?33.48:v+.42,y+.148),stone);
    }
    if(i>2&&i<steps-3){
      const f=new Frame(arc(a,26.84),arc(b,26.84));
      f.face(ash,-.04,f.w+.04,5.01,6.44,0);
      f.box(trim,f.w/2,6.49,0,f.w+.132,.24,.73,chalk);
      if(i%2===1)f.box(trim,f.w/2,5.71,.19,1.36,1.26,.61,stone);
    }
  }
  const aquarium=new Frame(...terrace);
  for(let i=0;i<12;i++){
    const f=aquarium,l=i*f.w/12,r=(i+1)*f.w/12,u=(l+r)/2;
    if(i===2||i===3||i===8||i===9){
      entrance(f,l,r,0,null,14);
      for(const k of both)box(f,centre,u+k*.2,1.47,-.45,.049,.74,.16,brass);
    }else{
      f.face(ash,l,r,-.16,5,0,white,null,.72,.91);
      box(f,trim,u,1.76,.07,r-l-.58,2.77,.25,iron);
      f.face(art,l+.41,r-.41,.48,3.04,.204,white,flag(i%3===1?4:i<6?2:0));
    }
    box(f,trim,l,1.65,.07,.29,3.31,.44,stone);
    if(i%2===0)lantern(f,l,2.72,.35);
  }
  const W=aquarium.w;
  aquarium.face(ash,0,W,3.25,5.22,.26);
  for(const [y,h,z] of [[3.33,.21,.4],[5.09,.23,.37],[5.95,.22,.4]])strip(aquarium,trim,0,W,y,h,z,stone,.2);
  aquarium.face(ash,0,W,5.01,5.96,.16);
  board(aquarium,W*.75,4.22,.43,7.71,1.45,0);
  board(aquarium,W*.25,4.22,.43,7.66,1.46,11);
  board(aquarium,W*.5,4.16,.43,5.49,1.21,14);
  for(const k of [.25,.75]){
    const u=W*k;box(aquarium,trim,u,3.16,.94,7.66,.18,1.98,iron);
    for(const i of [-3,-1,1,3]){
      centre.rod(aquarium.at(u+i,3.19,1.91),aquarium.at(u+i,3.6,.37),.045,iron,5);
      box(aquarium,lamps,u+i,3.048,1.61,1.68,.048,.16,0xffdaa9);
    }
  }
  for(const [a,b,id] of [[n3,terrace[0],4],[terrace[1],s1,0]]){
    const f=new Frame(a,b);f.face(ash,0,f.w,-.32,5.94,0);strip(f,trim,0,f.w,5.96,.23,.31,stone);
    board(f,f.w/2,3.51,.13,Math.min(f.w-.48,3.69),.92,id);
  }
  // Inner roofs and courts. The club has an octagonal lantern at the heart
  // of the roofscape; the north light well wraps around a round stair drum.
  const courts=[[[351,-44],[397,-38],[389,-93],[357,-99]],[[364,-230],[361,-197],[422,-188],[431,-220]]];
  ash.horizontal(outer,22.88,0xb4aba3,true,courts);ash.horizontal(outer,-.18,stone,false);
  const centrePlan=[387,-136];
  const drum=Array.from({length:8},(_,i)=>{
    const a=TAU*(i+.5)/8+.14;return [centrePlan[0]+14.3*cos(a),centrePlan[1]+14.3*sin(a)];
  });
  for(let i=0;i<drum.length;i++){
    const a=drum[i],b=drum[(i+1)%8],f=new Frame(a,b);
    f.face(ash,0,f.w,22.5,30.55,0,white,null,.7,.95);
    for(let j=0;j<3;j++){
      const u=(j+.5)*f.w/3;f.face(art,u-1.24,u+1.24,25.05,29.34,.04,white,pane(j+i%5));
    }
    strip(f,trim,-.23,f.w+.23,30.39,.39,.52,stone);
    slope(a,b,mix(a,centrePlan,.61),mix(b,centrePlan,.61),34.32,30.54);
  }
  green.rod([387,34.23,-136],[387,34.66,-136],5.84,verdigris,8,5.18,true);
  green.rod([387,34.59,-136],[387,35.91,-136],4.93,copper,8,1.76,true);
  for(const [x,z] of [[398,-216],[374,-70]]){
    ash.rod([x,7.39,z],[x,22.77,z],9.71,0xf3e8d0,24,9.71,true);
    green.rod([x,22.67,z],[x,23.54,z],9.97,verdigris,24,9.39,true);
    green.rod([x,23.52,z],[x,25.29,z],6.37,0x7b918f,16,1.96,true);
    for(let i=0;i<16;i++){
      const a=i*TAU/16;const dx=cos(a),dz=sin(a);
      trim.rod([x+dx*6.47,23.54,z+dz*6.47],[x+dx*1.99,25.31,z+dz*1.99],.069,iron,4);
    }
  }
  for(const [x,z] of [[382,-102],[401,-156],[391,-184],[411,-86],[418,-199],[364,-57]]){
    world.box(ash,x,23.49,z,5.82,1.51,4.12,0xc8c4c0);
    world.box(roof,x,24.28,z,5.97,.22,4.3,0xa6a8ab);
    for(const k of both)trim.rod([x+1.4*k,24.39,z],[x+1.4*k,24.72,z],.83,soot,10,.78,true);
  }
  // Lead flashings at the junction of the curved roof with the end pavilions.
  for(const k of both){
    const A=k<0?Rn:Rs,B=arc(k*sweep,39.7),C=arc(k*sweep,30.81);
    const p=(q,h)=>[q[0],h,q[1]];
    roof.tri(p(A,ridge),p(B,35.86),p(C,26.91),0x958371);
    roof.tri(p(A,ridge),p(B,35.86),p(arc(k*sweep,44.2),22.88),0x958371);
    roof.tri(p(A,ridge),p(C,26.91),p(colonnade[k<0?0:steps],23.01),0x958371);
    green.rod(p(A,ridge),p(B,35.86),.157,verdigris,6);
  }
  for(const court of courts){
    trim.horizontal(court,7.5,soot);
    for(let i=0;i<4;i++){
      const f=new Frame(court[i],court[(i+1)%4]);
      f.face(ash,0,f.w,7.45,23.05,0,white,null,.35,.78);
      const n=Math.round(f.w/4);
      for(let j=0;j<n;j++)for(let y=9;y<21;y+=4){const u=(j+.5)*f.w/n;f.face(art,u-.92,u+.92,y,y+2.56,-.04,0xafa499,pane(j%6));}
    }
  }
  for(const z of [-166,-113]){
    world.box(ash,393,24.91,z,38,4.1,10,0xc7c3bc);
    for(const k of both){slope([374,z+5*k],[412,z+5*k],[374,z],[412,z],30,26.87)}
    for(let i=0;i<8;i++)world.box(green,377+4.5*i,28.49,z,1.9,1.75,4.69,verdigris);
  }
  // Patinated copper belfry, paired corner columns, open arcade and wind vane.
  const cx=368.7,cz=-138.55;
  function block(w,y,h,c=copper){world.box(green,cx,y,cz,w,h,w,c)}
  block(6.1,35.55,7.97);
  for(const [y,w,h,c] of [[39.17,6.71,.3,verdigris],[39.54,6.98,.27,copper],[40.51,5.69,1.78,copper],[41.63,5.59,.5,verdigris],[47.74,5.23,.38,copper],[48.2,5.68,.44,copper],[48.66,5.94,.29,verdigris],[49.55,4.11,1.59,copper],[51.2,3.29,2.49,copper],[52.47,3.86,.27,verdigris]])block(w,y,h,c);
  for(let i=0;i<4;i++){
    const A=i*PI/2,u=cos(A),v=sin(A),f=new Frame([cx-v*2.03,cz+u*2.03],[cx-v*2.03+u,cz+u*2.03+v]);
    for(const k of both){
      for(const x of [1.35,1.99])green.rod(f.at(x*k,41.77,0),f.at(x*k,47.4,0),.26,copper,9,.22);
      f.box(green,k*1.68,47.32,0,1.29,.49,.97,copper);
      f.box(green,k*1.68,42.02,0,1.26,.49,.94,copper);
    }
    arch(f,0,45.81,.16,1.18,1.38,.33,.45,11,copper,green);
    f.face(trim,-.48,.48,50.01,52,-.35,iron);
    for(let j=-2;j<=2;j++)f.box(green,j,36.81,1.06,.057,4.5,.081,verdigris);
  }
  for(const [y,h,r,R,c] of [[42.67,1.72,.76,.32,soot],[44.39,2.93,.13,.13,iron],[52.6,.58,2.32,1.39,copper],[53.18,.94,1.4,.45,copper],[54.11,.76,.48,.17,verdigris],[54.87,.66,.42,.29,brass],[55.5,2.72,.06,.04,iron]])green.rod([cx,y,cz],[cx,y+h,cz],r,c,8,R,true);
  green.rod([cx,56.61,cz-1.1],[cx,56.61,cz+1.1],.062,iron,6);
  green.tri([cx,57.48,cz],[cx,57.89,cz+.94],[cx,58.36,cz],brass);
  ash.mesh(root,'County Hall • Portland stone');roof.mesh(root,'County Hall • weathered pitched roofs');
  trim.mesh(root,'County Hall • cornices');art.mesh(root,'County Hall • sashes and signage',false);
  green.mesh(root,'County Hall • copperwork');lamps.mesh(root,'County Hall • lanterns',false);
  for(const {d,x,z,range} of detail)ranges.push([d.mesh(root,'County Hall • close relief',false),x,12,z,range]);
}

// LONDON EYE. Only the truss, spoke planes and bearing flanges turn with the
// axle. The cabin cradle axis is parallel to the axle; a separate instanced
// transform counter-rotates each saloon to keep its floor nearly level.
const wheelPt=(x,r,a)=>[x,r*cos(a),r*sin(a)];
function wheel(root,m,ranges){
  const base=new T.Group(),ring=new T.Group();
  base.name='London Eye / A frame';base.position.set(323,0,-283);base.rotation.y=-yaw;
  ring.position.y=hub;ring.name='London Eye / rotor';base.add(ring);root.add(base);
  const frame=new Batch(m.frame), truss=new Batch(m.rim), led=new Batch(m.led);
  const ropes=new Wires(m.wire),guy=new Wires(m.wire),near=new Batch(m.shell),ironwork=new Batch(m.pier);
  const delta=TAU/64;
  const axle=(t,x,X,r,R,c)=>t.rod([x,hub,0],[X,hub,0],r,c,28,R,true);
  axle(frame,-5.14,5.11,1.83,2.14,pearl);
  axle(frame,5.2,19.22,1.24,.74,pearl);
  axle(frame,-6.23,-5.34,.74,1.29,aluminium);
  axle(frame,-6.37,-6.23,.46,.55,dark);
  for(const k of both){
    for(const [x,r,w,col] of [[4.84,2.09,.5,aluminium],[5.16,2.45,.39,pearl],[5.45,1.93,.24,dark],[5.69,1.64,.35,pearl]]){
      truss.rod([k*(x-w/2),0,0],[k*(x+w/2),0,0],r,col,28,r,true);
    }
    const a=[5.56,68.41,k*.74],b=[36.44,.92,k*12.21];
    frame.rod(a,b,.86,pearl,18,1.2,true);
    for(const [t,w,r,c] of [[.053,.018,1.02,aluminium],[.842,.011,1.23,dark],[.88,.028,1.37,aluminium],[.961,.08,1.55,pearl]]){
      frame.rod(mix(a,b,t-w/2),mix(a,b,t+w/2),r,c,18,r,true);
    }
    world.box(ironwork,b[0],.78,b[2],4.64,1.63,3.47,0xaba697);
    world.box(ironwork,b[0],1.57,b[2],4.34,.23,3.27,iron);
    for(let i=0;i<4;i++){
      const x=i<2?6.64:18.43;
      const start=[x,hub-.49,k*(.6+i*.12)],end=[75.84+(i%2)*.88,1.19,k*(1.23+i*.65)];
      guy.rod(start,end,.065,0x45454b,5);
      guy.rod(mix(start,end,.94),end,.119,aluminium,6);
    }
    for(let i=0;i<2;i++)guy.rod([6.41,hub-.72,k*.86],[36.23+i*.83,1.12,k*12.3-1.36],.047,dark,4);
    // service gallery directly beneath spindle
    ironwork.rod([6.25,hub-2.6,k*1.05],[18.56,hub-2.6,k*1.05],.12,dark,6);
    ironwork.rod([6.25,hub-1.5,k*1.05],[18.56,hub-1.5,k*1.05],.059,dark,5);
    for(let j=0;j<=10;j++)ironwork.rod([6.25+j*1.23,hub-2.55,k*1.05],[6.25+j*1.23,hub-1.5,k*1.05],.045,dark,5);
  }
  world.box(ironwork,12.28,hub-2.6,0,12.4,.33,2.18,iron);
  for(const x of [7,17.96])frame.rod([x,hub-2.52,0],[x,hub,0],.2,iron,7);
  world.box(ironwork,76.5,.76,0,4.28,1.56,8.8,0x999791);
  world.box(ironwork,76.5,1.6,0,3.51,.28,8.27,iron);

  for(let j=0;j<64;j++){
    const a=j*delta,b=a+delta,h=a+delta/2;
    const I=wheelPt(0,55.91,a),J=wheelPt(0,55.91,b);
    truss.rod(I,J,.186,pearl,8);
    truss.rod(wheelPt(-3.55,60.23,a),wheelPt(3.55,60.23,a),.11,pearl,6);
    const s=j%2===0?1:-1;
    truss.rod(wheelPt(3.52*s,60.18,a),wheelPt(-3.52*s,60.18,b),.091,pearl,5);
    for(const k of both){
      const A=wheelPt(k*3.52,60.22,a),B=wheelPt(k*3.52,60.22,b),M=wheelPt(k*3.52,60.22,h);
      truss.rod(A,B,.201,pearl,9);
      truss.rod(I,M,.112,pearl,6);truss.rod(M,J,.112,pearl,6);
      truss.rod(wheelPt(k*3.52,60.12,a-.0043),wheelPt(k*3.52,60.12,a+.0043),.268,aluminium,7);
      near.rod(wheelPt(k*3.73,60.17,a),wheelPt(k*3.73,60.17,b),.069,dark,5);
      near.rod(wheelPt(k*3.53,60.65,a),wheelPt(k*3.53,60.65,b),.044,white,5);
      if(j%2===0){
        // 64 tension cables + 16 crossed anti-torsion stays.
        const C=wheelPt(k*5.24,2.34,a+.073*k),S=wheelPt(k*3.4,60.02,a);
        ropes.rod(C,S,.066,0x42494e,5);
        truss.rod(C,mix(C,S,.028),.117,aluminium,7,.078);
        truss.rod(mix(C,S,.975),S,.084,aluminium,6,.142);
        if(j%8===0)ropes.rod(wheelPt(k*5.12,2.21,a+1.48*k),wheelPt(-k*3.39,60.1,a),.057,dark,5);
        // Capsule bearing cages attach to the 2 main rails, not to a fake spoke.
        const D=wheelPt(k*1.37,orbit-2.03,a);
        for(const v of both)truss.rod(wheelPt(k*3.49,60.26,a+v*.035),D,.136,pearl,7,.088);
        truss.rod(wheelPt(k*1.37,60.19,a),D,.154,aluminium,7);
        truss.rod(wheelPt(k*1.37,orbit-2.49,a),D,.235,aluminium,7);
      }
    }
    led.rod(wheelPt(-.41,55.9,a),wheelPt(.41,55.9,a),.245,white,7,.245,true);
    for(const k of both)near.rod(wheelPt(k*.37,60.29,a),wheelPt(k*.37,60.29,b),.04,white,4);
    for(let l=0;l<5;l++)near.rod(wheelPt(-.37,60.25,a+delta*l/5),wheelPt(.37,60.25,a+delta*l/5),.032,white,3);
  }
  frame.mesh(base,'cantilever');guy.mesh(base,'back stays',false);ironwork.mesh(base,'anchors');
  truss.mesh(ring,'triangular lattice rim');ropes.mesh(ring,'spokes',false);led.mesh(ring,'rim luminaires',false);
  ranges.push([near.mesh(ring,'inspection ladder',false),323,53,-283,143]);
  landing(base,m,ranges);
  const cabins=pods(base,m);
  return function updateEye(time,camera){
    // 30 minutes per turn, clockwise from the river.
    const a=(time%1800)*TAU/1800+.039;
    ring.rotation.x=a;
    cabins(a,camera);
  };
}

// Capsule profile swept about local X. The lower pan is opaque, upper shell
// transparent; a gap between frames exposes the seats and passenger silhouettes.
function pods(base,m){
  const body=new Batch(m.shell),glass=new Batch(m.glass),collar=new Batch(m.shell),interior=new Batch(m.porthole);
  const frame=new Batch(m.shell),saloon=new Batch(m.pier);
  const profile=[[-4.04,.14],[-3.87,.84],[-3.32,1.56],[-2.6,1.96],[-1.46,2.085],[1.46,2.085],[2.6,1.96],[3.32,1.56],[3.87,.84],[4.04,.14]];
  const point=(x,r,a)=>[x,r*cos(a)*.986,r*sin(a)*1.065];
  const sectors=18;
  for(let j=0;j<sectors;j++){
    const a=j*TAU/sectors,b=(j+1)*TAU/sectors;
    for(let i=1;i<profile.length;i++){
      const [x,r]=profile[i-1],[X,R]=profile[i],pan=cos((a+b)*.5)<-.49;
      const t=pan?body:glass;
      const k=t.p.length/3;
      for(const [l,u,index,q] of [[x,r,i-1,a],[x,r,i-1,b],[X,R,i,b],[X,R,i,a]]){
        const p0=profile[Math.max(0,index-1)],p1=profile[Math.min(profile.length-1,index+1)];
        const n=norm([-(p1[1]-p0[1])/(p1[0]-p0[0]),cos(q)/.986,sin(q)/1.065]);
        t.vertex(point(l,u,q),n,pan?0x56616b:white,0,0);
      }
      t.index.push(k,k+1,k+2,k,k+2,k+3);
    }
    for(const k of both){
      const C=(x,r,t)=>point(x*k,r,t);
      const hoop=(t,x,w,r,c)=>t.quad(C(x-w,r,a),C(x-w,r,b),C(x+w,r,b),C(x+w,r,a),c);
      hoop(body,1.37,.155,2.179,pearl);hoop(body,1.37,.084,2.20,aluminium);
      hoop(collar,1.37,.216,2.139,dark);
      hoop(body,2.63,.057,1.992,iron);
      hoop(collar,3.34,.041,1.594,iron);
      if(k===1)hoop(collar,0,.03,2.1,iron);
      frame.quad(C(1.22,2.12,a),C(1.22,2.18,a),C(1.22,2.18,b),C(1.22,2.12,b),iron);
      if(cos(a)>.82)hoop(collar,1.37,.109,2.21,pearl);
    }
  }
  for(const k of both){
    body.rod([k*3.97,0,0],[k*4.05,0,0],.197,dark,10,.147,true);
    for(const [a,r] of [[1.45,.045],[2.1,.074],[.67,.03]]){
      for(let i=1;i<profile.length;i++){
        const [x,R]=profile[i-1],[X,R1]=profile[i];
        const P=point(x,R+.026,a*k),Q=point(X,R1+.026,a*k);
        if(r>.05)body.rod(P,Q,r,dark,4);
        else collar.quad(point(x,R+.03,a*k-.018),point(x,R+.03,a*k+.018),point(X,R1+.03,a*k+.018),point(X,R1+.03,a*k-.018),iron);
      }
    }
    world.box(frame,k*3.56,-1.13,0,.94,.14,2.09,aluminium);
    world.box(frame,k*3.24,-1.026,0,1.08,.078,2.2,dark);
    for(const j of both)frame.rod([k*3.11,-.32,j*1.7],[k*3.59,-.32,j*1.25],.031,aluminium,4);
  }
  world.box(interior,0,-1.066,0,6.62,.14,2.82,0xb7b4a7);
  world.box(interior,0,-.65,0,3.8,.44,.84,0x7d5437);
  world.box(interior,0,1.38,0,3.65,.101,.54,0xffe9aa);
  // Only cabin interiors close enough to resolve a person need figures. Some
  // sit, others lean against the rail or hold a camera at the curved windows.
  for(let i=0;i<9;i++){
    const k=i<5?1:-1,seated=i===3||i===7;
    const x=(i%5-2)*1.17+.14*sin(i*11),z=seated?k*.36:k*1.14,h=(seated?-.01:.44)+hash(i+14)*.224;
    const c=[0x35434c,0x8a9687,0x303544,0x8b4835,0x233345,0x9b866f][i%6];
    const skin=[0x9a6444,0xc89671,0x784936,0xdda276][i%4],hair=[dark,0x3f3228,0x825031][i%3];
    const lean=i%2?.094:-.055;
    saloon.rod([x,-.55,z],[x+lean,h-.177,z+.06*k],.157,c,6,.201,true);
    saloon.rod([x+lean,h-.16,z+.068*k],[x+lean,h+.051,z+.068*k],.087,skin,7,.134,true);
    saloon.rod([x+lean,h+.018,z+.041*k],[x+lean,h+.14,z+.045*k],.146,hair,7,.091,true);
    for(const s of both){
      const X=x+lean+s*.17,H=h-.22;
      saloon.rod([X,H,z],[X+s*.046,H-.32,z+k*.15],.086,c,5,.069);
      saloon.rod([X+s*.046,H-.32,z+k*.15],[X-s*.08,H+(i%3===0?.14:-.33),z+k*.35],.07,c,5,.041,true);
      if(!seated)saloon.rod([x+s*.104,-.98,z],[x+s*.08,-.47,z],.069,dark,4,.107);
    }
    if(i%3===0)world.box(saloon,x+lean,h-.03,z+.33*k,.226,.126,.132,iron);
  }
  for(const s of both){
    frame.rod([-2.86,-.084,s*1.75],[2.86,-.084,s*1.75],.036,pearl,5);
    for(let j=0;j<18;j++){
      const p=point(s*1.37,2.21,j*TAU/18);
      frame.rod([p[0]-.09,p[1],p[2]],[p[0]+.09,p[1],p[2]],.033,dark,4);
    }
  }
  const all=[],close=[];
  for(const [t,name,shadow,detail] of [[body,'capsule gondolas',true,false],[glass,'capsule glazing',false,false],[interior,'saloon lights',false,false],[collar,'door seals',false,true],[frame,'boarding lips',false,true],[saloon,'passengers',false,true]]){
    const mesh=t.mesh(base,name,shadow,32);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,hub,0),orbit+4.5);
    if(detail)mesh.userData.range=t===saloon?53:t===frame?86:125;
    (detail?close:all).push(mesh);
  }
  const mat=new T.Matrix4();
  return function movePods(angle,camera){
    const p=camera?.position, dx=p?p.x-323:0,dz=p?p.z+283:0;
    const X=dx*cos(yaw)+dz*sin(yaw), Z=dz*cos(yaw)-dx*sin(yaw);
    for(const mesh of close)mesh.count=0;
    for(let j=0;j<32;j++){
      const t=angle+j*TAU/32, y=hub+orbit*cos(t),z=orbit*sin(t);
      const d=p?hypot(X,p.y-y,Z-z):Infinity;
      mat.makeRotationX(.038*sin(t*2+j*.37));mat.setPosition(0,y,z);
      for(const mesh of all)mesh.setMatrixAt(j,mat);
      for(const mesh of close)if(d<mesh.userData.range)mesh.setMatrixAt(mesh.count++,mat);
    }
    for(const mesh of all)mesh.instanceMatrix.needsUpdate=true;
    for(const mesh of close){mesh.visible=mesh.count>0;if(mesh.visible)mesh.instanceMatrix.needsUpdate=true}
  };
}

// Waterloo Pier: two Warren-truss linkspans to a pontoon, with a separate
// pile-supported deck under the wheel. None of this builds the promenade.
function landing(base,m,ranges){
  const main=new Batch(m.pier), small=new Batch(m.shell), lam=new Batch(m.flash), art=new Batch(m.art);
  const box=(...args)=>world.box(main,...args);
  function panel(a,b,y,w,h,id){
    const f=new Frame(a,b);f.box(main,f.w/2,y,0,w+.13,h+.13,.115,iron);
    f.face(art,(f.w-w)/2,(f.w+w)/2,y-h/2,y+h/2,.061,white,sign(id));
  }
  function rail(a,b,n){
    const at=(t,h)=>{const p=mix(a,b,t);p[1]+=h;return p};
    for(const h of [.45,1.09])small.rod(at(0,h),at(1,h),.043,aluminium,5);
    for(let i=0;i<=n;i++)small.rod(at(i/n,0),at(i/n,1.09),.048,iron,5);
  }
  box(2.21,-.39,0,22.03,.71,62.36,0x726e65);
  box(2.21,-1.03,0,22.27,.65,62.68,iron);
  box(2.21,-1.36,0,22.37,.15,62.84,aluminium);
  for(const x of [-7.27,2.5,11.14])for(let z=-28;z<=28;z+=7){
    main.rod([x,-10,z],[x,-1.37,z],.49,0x5e605e,9);
    main.rod([x,-7.29,z],[x,-1.35,z+3],.21,0x44484a,6);
    main.rod([x,-7.29,z],[x,-1.35,z-3],.21,0x44484a,6);
  }
  for(const k of both){
    // Wheel drive banks (the inclined red tyre bogies sit astride the rims).
    for(const side of both){
      const x=6.35*side,z=k*24.16;
      const high=u=>hub-Math.sqrt(60.26**2-u*u);
      for(const i of both){
        const Z=z+4.08*i*k,h=high(Z)-2.08;
        box(x,h/2,Z,1.43,h,1.51,aluminium);
        box(x,h-.98,Z,1.79,.49,1.84,iron);
        main.rod([x,3.74,Z],[x,high(z-i*3.9*k)-2,z-i*3.9*k],.26,pearl,7);
        box(x,.41,Z,1.78,.84,1.89,iron);
        if(side>0){
          const beam=high(Z)-7.51;
          for(const y of [beam-3.18,beam])main.rod([x,y,Z],[-x,y,Z],.196,pearl,6);
          for(const s of both)main.rod([s*x,beam-3.18,Z],[-s*x,beam,Z],.123,aluminium,6);
        }
      }
      for(let i=0;i<7;i++){
        const a=17+i*2,b=a+2,h=high(a),j=high(b);
        const l=x-2.17,r=x+2.17;
        for(const t of [l,r])main.quad([t,h-2.65,k*a],[t,j-2.65,k*b],[t,j-.26,k*b],[t,h-.26,k*a],pearl,null,.64,1);
        main.quad([l,h-.25,k*a],[r,h-.25,k*a],[r,j-.25,k*b],[l,j-.25,k*b],aluminium);
        main.rod([x,h-2,k*a],[x,j-2,k*b],1.89,aluminium,6);
        box(4.94*side,h-.06,k*a,1.54,1.3,1.59,0xcc5226);
        for(const dh of [0,.77]){
          small.rod([3.96*side,h+.41+dh,k*a],[4.72*side,h+.41+dh,k*a],.57,0x282b34,9,.57,true);
          small.rod([4.02*side,h+.41+dh,k*a],[4.81*side,h+.41+dh,k*a],.25,0xea762c,8,.25,true);
        }
        main.rod([8.26*side,h+.78,k*a],[8.26*side,j+.78,k*b],.056,pearl,5);
        main.rod([8.26*side,h-.29,k*a],[8.26*side,h+.78,k*a],.062,pearl,5);
      }
      for(let i=0;i<2;i++){
        const z=i?31:17,h=high(z);
        box(x,h-1.43,z*k,4.37,2.41,.17,aluminium);
      }
    }
    // Linkspans have the correct changing freeboard; slopes from promenade to dock.
    const path=(i,side,h)=>[13.85-59.91*i,-6.43*i+h,(33.82+.31*i)*k+side*1.65];
    main.quad(path(0,-1,0),path(1,-1,0),path(1,1,0),path(0,1,0),0xada99a);
    for(const side of both){
      for(const h of [-.26,2.61])main.rod(path(0,side,h),path(1,side,h),.139,pearl,7);
      for(let i=0;i<20;i++){
        const a=i/20,b=(i+1)/20;
        main.rod(path(a,side,i%2?2.61:0),path(b,side,i%2?0:2.61),.086,pearl,6);
        if(i%2)main.rod(path(a,side,2.61),path(a,-side,2.61),.063,pearl,5);
        if(i%4===0)lam.rod(path(a,side,2.37),path(a+.038,side,2.37),.063,0xffdda1,4);
      }
      rail(path(0,side,0),path(1,side,0),22);
    }
    for(const x of [-44.4,-14.1]){
      const y=(x-13.85)*.107;
      for(const s of both){
        const z=34*k+s*2.06;
        main.rod([x,-10,z],[x,y+3.09,z],.44,0x535053,9,.44,true);
        main.rod([x,y+3.09,z],[x,y+3.71,z],.51,pearl,9,.41,true);
      }
    }
    panel([13.3,33.85*k+1.7],[13.3,33.85*k-1.7],2.52,3.55,.82,5);
  }
  // Glazed boarding hall east of the rotating pods. Passenger floor at y≈4 m.
  box(8.58,1.87,0,8.27,3.73,31.72,0x667785);
  box(8.69,3.84,0,8.71,.26,32.71,aluminium);
  box(8.73,6.16,0,8.87,.27,32.68,pearl);
  for(let i=0;i<16;i++){
    const z=i*2-15;
    for(const x of [4.48,12.98]){
      box(x,3.12,z-1,.16,6.18,.15,pearl);
      const f=new Frame([x+.03,z+1],[x+.03,z-1]);
      const door=i>=6&&i<=9;
      f.face(art,0,2,.13,3.48,0,0xccdee9,pane(door?14:(i%3===1?9:8)));
      if(door){
        box(x+.09,1.68,z,.083,.083,1.81,aluminium);
        box(x+.06,3.43,z,.117,.21,1.94,iron);
      }
      if(i%2===0)small.rod([x,4.07,z-1],[x,5.94,z+1],.043,aluminium,5);
      else small.rod([x,5.94,z-1],[x,4.07,z+1],.043,aluminium,5);
    }
    if(i%2===0)world.box(lam,12.57,5.83,z,.09,.07,1.76,0xffebce);
    if(i===1||i===4||i===11||i===14){
      const f=new Frame([13.15,z+.68],[13.15,z-.68]);
      f.box(main,.68,1.76,0,1.45,2.85,.14,iron);
      f.face(art,0,1.36,.39,3.13,.074,white,flag(i===4||i===11?3:2));
    }
  }
  box(13.36,3.57,0,1.81,.17,10.18,iron);
  world.box(lam,14.13,3.49,0,.11,.08,9.83,0xffdea6);
  for(const k of both){
    const z=k*15.93;
    for(let i=0;i<4;i++){
      const x=4.46+i*2.1;
      box(x+.055,2.13,z,.115,4.31,.23,aluminium);
      world.face(art,x+.09,x+2.05,.14,3.56,z,white,pane(i===2?14:9));
      box(x+1,3.58,z,2.11,.17,.21,aluminium);
    }
    for(const x of [4.48,12.98])box(x,3.12,16,.16,6.18,.15,pearl);
    for(const side of both){
      // Suspended drive service stairs and safety cage.
      const x=side*7.5;
      for(let i=0;i<14;i++)box(x,4.02+i*.4,k*(16.78+i*.294),1.63,.126,.41,aluminium);
      for(const r of both){
        const X=x+r*.76;
        main.rod([X,3.93,k*16.67],[X,9.21,k*20.72],.12,pearl,5);
        main.rod([X,5.02,k*16.67],[X,10.3,k*20.72],.056,pearl,5);
      }
    }
    box(-6.88,3.85,k*16.49,3.48,.27,1.97,pearl);
    box(-6.88,1.83,k*16.36,.52,3.71,.49,iron);
  }
  panel([13.21,7],[13.21,-7],4.81,9.44,1.83,12);
  panel([4.04,16.03],[13.15,16.03],2.58,5.74,1.19,3);
  panel([-8.82,-12],[-8.82,12],-.68,9.41,1.27,12);
  rail([-8.6,0,-30.96],[-8.6,0,30.96],34);
  for(const k of both)rail([-8.6,0,k*31],[13.1,0,k*31],12);
  // Floating pier and the narrow upstream mooring dolphin.
  for(const [x,z,w,d] of [[-50.88,-3.96,10.11,92.81],[-47.05,71.3,3.44,39.6],[-48.8,46.53,5.82,12.37]]){
    box(x,-7.51,z,w,1.84,d,0x292d33);box(x,-6.53,z,w+.19,.22,d+.19,0xbeb5a7);
    box(x,-6.89,z,w+.29,.15,d+.25,0xa19b92);
    for(const k of both){
      for(let i=1;i<d;i+=5)box(x+k*(w/2+.14),-7.33,z-d*.5+i,.37,1.52,.63,dark);
      if(w<8)rail([x+k*(w*.5-.13),-6.42,z-d/2],[x+k*(w*.5-.13),-6.42,z+d/2],Math.ceil(d/2));
    }
  }
  for(const z of [-45,-29,-16,0,16,29,41]){
    main.rod([-55.14,-6.57,z],[-55.14,-3.16,z],.086,pearl,6);
    lam.rod([-55.14,-3.16,z],[-55.14,-2.77,z],.19,white,8,.21,true);
    small.rod([-54.92,-5.1,z],[-55.23,-5.1,z],.39,0xe65432,10,.39,true);
    small.rod([-54.85,-5.1,z],[-55.26,-5.1,z],.21,iron,10,.21,true);
  }
  for(const z of [-17,0,17]){
    for(const k of both)main.rod([-50.17,-6.43,z+k*6.6],[-50.17,-3.54,z+k*6.6],.108,white,6);
    for(const k of both)main.quad([-53.8,-3.97,z+k*7.93],[-46.97,-3.97,z+k*7.93],[-46.97,-2.89,z],[-53.8,-2.89,z],white);
    panel([-53.85,z-6],[-53.85,z+6],-3.91,7.95,1.08,5);
    world.box(lam,-53.05,-4.27,z,.12,.09,13.75,0xffedcd);
  }
  main.mesh(base,'Waterloo Pier and drive platforms');art.mesh(base,'river services',false);lam.mesh(base,'pier lights',false);
  ranges.push([small.mesh(base,'drive tyres and pier railings',false),315,7,-283,220]);
}

export function buildSouthbank(scene,ctx){
  const root=new T.Group(),m=materialBank(ctx),ranges=[];
  root.name='South Bank';scene.add(root);
  countyHall(root,m,ranges);
  const spin=wheel(root,m,ranges);
  function update({time=0,night=0,camera}){
    const p=camera?.position;
    for(const [mesh,x,y,z,range] of ranges){
      mesh.visible=!p||hypot(p.x-x,p.y-y,p.z-z)<range;
    }
    m.update(night);spin(time,camera);
  }
  update({});
  return update;
}
