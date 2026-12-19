// Primrose Hill · The spiritual sun
// North up, metres. Trail junctions, the summit and furniture positions adapted
// from the local OpenStreetMap survey (© OpenStreetMap contributors, ODbL).
import * as T from 'three';

const {sin,cos,PI,exp,hypot,floor,abs,max,min,sqrt}=Math, tau=2*PI, deg=PI/180;
const V=T.Vector3, mix=(a,b,t)=>a+(b-a)*t, sat=x=>max(0,min(1,x));
function smooth(a,b,x){const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
function dice(seed){return (a=0,b=1)=>mix(a,b,((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)}
const ink=(hex,k=1)=>new T.Color(hex).multiplyScalar(k);
const SX=-17.82,SZ=-26.48, facing=139*deg;
// Local coordinates are across (right), up and along the sight line.
function frame(x,y,z,bearing=0){
  const c=cos(bearing),s=sin(bearing);
  return (u,h,v)=>new V(x+u*c+v*s,y+h,z+u*s-v*c);
}
const lip=frame(SX,0,SZ,facing);
const xz=p=>[p.x,p.z];
function add(scene,name,geometry,material,cast=false,receive=true){
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Hill · '+name;mesh.castShadow=cast;mesh.receiveShadow=receive;scene.add(mesh);return mesh;
}

// A batch of flat-cut solids. Each face gets a separate normal at a corner.
class Batch {
  p=[]; c=[]; i=[];
  face(col,...ps){
    const k=this.p.length/3, c=col.isColor?col:new T.Color(col);
    for(const a of ps){this.p.push(a.x,a.y,a.z);this.c.push(c.r,c.g,c.b)}
    for(let j=2;j<ps.length;j++)this.i.push(k,k+j-1,k+j);
  }
  belt(a,b,c,top=true,bottom=false){
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length;
      this.face(c,a[j],a[k],b[k],b[j]);
    }
    if(top)this.face(c,...b);
    if(bottom)this.face(c,...a.slice().reverse());
  }
  box(f,c,x,y,z,w,h,d,closed=true){
    const ring=v=>[f(x-w/2,v,z-d/2),f(x+w/2,v,z-d/2),f(x+w/2,v,z+d/2),f(x-w/2,v,z+d/2)];
    this.belt(ring(y-h/2),ring(y+h/2),c,true,closed);
  }
  post(f,c,x,z,profile,n=8){
    let last;
    for(const [h,r,k] of profile){
      const ring=Array.from({length:n},(_,i)=>f(x+r*cos(tau*i/n),h,z+r*sin(tau*i/n)));
      if(last)this.belt(last,ring,k||c,false);
      last=ring;
    }
    this.face(c,...last);
  }
  rod(c,a,b,r,q=r,n=6){
    const t=b.clone().sub(a).normalize(), u=new V(t.y,-t.x,0);
    if(u.lengthSq()<.001)u.set(1,0,0);
    u.normalize();const v=t.clone().cross(u);
    const ring=(o,d)=>Array.from({length:n},(_,i)=>o.clone().addScaledVector(u,d*cos(i*tau/n)).addScaledVector(v,d*sin(i*tau/n)));
    this.belt(ring(a,r),ring(b,q),c);
  }
  geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    g.setIndex(this.i);g.computeVertexNormals();return g;
  }
  finish(scene,name,m=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide}),shadows=true){
    return add(scene,name,this.geometry(),m,shadows,shadows);
  }
}

// The two long shoulders do not fall away equally: a high saddle towards
// Elsworthy, a steep lip overlooking the zoo, then a broad, shallow apron.
function relief(x,z){
  const u=x-SX,v=z-SZ,d=hypot(u,v);
  const a=u*.8-v*.6, b=u*.6+v*.8;
  const ridge=a/(96-19*Math.tanh(a/55)), drop=b/(83-21*Math.tanh(b/63));
  const shoulder=exp(-ridge*ridge-drop*drop);
  const north=4.1*exp(-((u+118)**2/19800+(v+71)**2/9000));
  const roll=.68*sin(.047*x+.011*z)*cos(.037*z)+.46*sin(.054*z-.02*x)+.19*sin(.127*x+.061*z)*cos(.114*z);
  const crown=.94+16.35*shoulder+north+roll*smooth(9,48,d);
  return mix(17.95,min(17.95,max(.14,crown)),smooth(9.7,25,d));
}
function landform(){
  // Fine near the summit, progressively coarser under the outer tree belts.
  const half=Array.from({length:46},(_,j)=>j*2);
  for(let i=94;i<=210;i+=4)half.push(i);
  half.push(220,231,245,264,291,327,380,460,620,940,1490,2300);
  const axis=half.slice(1).reverse().map(x=>-x).concat(half), n=axis.length;
  const p=[],idx=[];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=axis[i],z=axis[j],a=j*n+i;
    p.push(x,relief(x,z),z);
    if(i&&j)idx.push(a-n-1,a-1,a-n,a-n,a-1,a);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
  // Collision and foliage roots use the exact triangles, not the underlying
  // continuous surface (particularly visible on the crest in long shadows).
  function cell(q){let i=0,j=n-1;while(j-i>1){const k=(i+j)>>1;if(axis[k]>q)j=k;else i=k}return i}
  function ground(x,z){
    const i=cell(x),j=cell(z),k=3*(i+j*n)+1;
    const u=sat((x-axis[i])/(axis[i+1]-axis[i])),v=sat((z-axis[j])/(axis[j+1]-axis[j]));
    const a=p[k],b=p[k+3],c=p[k+3*n],d=p[k+3*n+3];
    return u+v<1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
  }
  function lightAt(x,z){
    const i=cell(x),j=cell(z),u=(x-axis[i])/(axis[i+1]-axis[i]),v=(z-axis[j])/(axis[j+1]-axis[j]);
    const a=2*(i+n*j),s=g.attributes.shade.array;
    return mix(mix(s[a],s[a+2],u),mix(s[a+2*n],s[a+2*n+2],u),v);
  }
  return {g,ground,lightAt};
}

// The pedestrian network is also the brush for a pair of signed-distance
// fields. No translucent road ribbons, overlaps or cracks at sloping forks.
function trails(){
  const lines=[],paths=[];
  function line(width,dirt,count,pts,curve=true){
    const points=[pts[0]],spline=new T.CatmullRomCurve3(pts.map(([x,z])=>new V(x,0,z)));
    for(let i=1;i<pts.length;i++){
      const n=curve?Math.ceil(hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])/3.4):1;
      for(let j=1;j<=n;j++)points.push(xz(spline.getPoint((i-1+j/n)/(pts.length-1))));
    }
    lines.push({points,width,dirt});
    if(count)paths.push({points,count,spread:min(width*.22,.56),still:false});
    return points;
  }
  const down=line(2.08,true,10,[[-13.8,-21.5],[-10.44,-13.72],[-4,-6],[1.4,-2.34],[11,4.6],[18.12,12.15],[29,23.6],[44.88,32.56],[59,44.7],[76,54.54],[94,64.4],[107,75.34]]);
  line(3.2,false,10,[[-22,-27],[-29,-27.3],[-36.44,-27.56],[-47,-29.46],[-58,-30.46],[-76.79,-30.64],[-108,-34.9],[-145,-39.5],[-188.71,-45.49]]);
  line(2.57,false,9,[[-36.44,-27.56],[-48.53,-23.25],[-58.19,-17.9],[-64.64,-10.4],[-68.73,2.91],[-70.33,8.17],[-70.61,56.2],[-72.41,71.87]]);
  line(3.1,false,3,[[-16.5,-30],[-15.91,-34.45],[-13.28,-40.53]]);
  line(2.9,false,15,[[-77.48,-79.55],[-54,-67.61],[-41.47,-59.98],[-27.27,-50.44],[-18,-43.5],[-13.28,-40.53],[-1.14,-41.33],[13.73,-42.13],[25.2,-41.99],[41.56,-30.92],[57.93,-17.12],[87.84,4.68],[105.87,16.02],[126.12,27.81],[135.87,33.63]]);
  line(2.31,false,7,[[25.2,-41.99],[82.62,-55.87],[115.19,-43.52],[159.89,-23.38]]);
  line(2.5,false,6,[[-70.33,8.17],[-73.83,.89],[-76.79,-30.64],[-77.48,-79.55],[-79.23,-116.64]]);
  line(2.2,false,0,[[-90,-164],[-79.23,-116.64],[82.62,-55.87],[98,-61.27],[184.52,-90.36]],false);
  line(2.6,false,0,[[-237,-134],[-145.69,-125.93],[-79.23,-116.64]]);
  line(2.5,false,0,[[-145.69,-125.93],[-132.84,-104.27],[-115.23,-89.74],[-102.67,-84.11],[-77.48,-79.55]]);
  line(2,false,0,[[80.42,-99.14],[98,-61.27],[115.19,-43.52]],false);
  line(2.74,false,10,[[16.76,214.64],[19.58,204.65],[62.86,140.63],[107,75.34],[135.87,33.63],[149.34,9.6],[159.89,-23.38],[184.52,-90.36],[191,-108]]);
  line(2,false,0,[[159.89,-23.38],[253.76,33.81]],false);
  line(2.5,false,0,[[135.87,33.63],[171.28,50.79],[259.65,115.14]],false);
  line(2,false,0,[[142.36,36.75],[116.53,176.82],[110,214]],false);
  line(2,false,0,[[16.76,214.64],[88.7,186.74],[116.53,176.82],[244.92,134.93]],false);
  line(3.6,false,12,[[-237,-90],[-188.71,-45.49],[-85.18,64.18],[-72.41,71.87],[-45.49,116.01],[-14.1,166.99],[16.76,214.64]]);
  line(1.54,true,4,[[-45.49,116.01],[-18.6,120.9],[16.32,128.85],[45.13,138.31],[62.86,140.63]]);
  line(1.6,true,0,[[-25.27,149.54],[-63.7,118.28],[-77,111.8],[-95.63,110.89],[-179.26,127.04],[-252.9,139.26]]);
  const N=2048,values=new Uint8Array(N*N*2),pixel=q=>q*4+N/2-.5;
  const mask=(i,j,k,d)=>{const a=2*(i+j*N)+k;values[a]=max(values[a],min(255,128-72*d))};
  for(const {points,width,dirt} of lines)for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[a,b]=points[i];let dx=a-x,dz=b-z;
    const L=dx*dx+dz*dz,r=width/2+1.82;
    for(let j=max(0,floor(pixel(min(b,z)-r)));j<=min(N-1,pixel(max(b,z)+r));j++)for(let l=max(0,floor(pixel(min(a,x)-r)));l<=min(N-1,pixel(max(a,x)+r));l++){
      const u=(l-pixel(x))/4,v=(j-pixel(z))/4,t=sat((dx*u+dz*v)/L);
      mask(l,j,+dirt,hypot(u-t*dx,v-t*dz)-width/2);
    }
  }
  for(let i=-48;i<=48;i++)for(let j=-48;j<=48;j++){
    const a=floor(pixel(SX))+i,b=floor(pixel(SZ))+j;
    const x=(a-pixel(SX))/4,z=(b-pixel(SZ))/4;
    mask(a,b,0,(hypot((x*cos(facing)+z*sin(facing))/8.93,(x*sin(facing)-z*cos(facing))/6.25)-1)*7);
  }
  const field=new T.DataTexture(values,N,N,T.RGFormat);
  field.magFilter=T.LinearFilter;field.minFilter=T.LinearMipmapLinearFilter;field.generateMipmaps=true;field.anisotropy=4;field.needsUpdate=true;
  function edge(x,z){
    const i=2*(Math.round(pixel(x))+Math.round(pixel(z))*N);
    return (128-max(values[i]||0,values[i+1]||0))/72;
  }
  return {field,edge,paths,down};
}
function turf(ctx,field){
  function wrap(key,raw=false){
    const t=ctx.tex(key);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6;
    if(raw)t.colorSpace=T.NoColorSpace;return t;
  }
  const m=new T.MeshStandardMaterial({roughness:.91});
  const uniforms={pathsMap:{value:field},lawn:{value:wrap('grass')},grit:{value:wrap('grassN',true)},stone:{value:wrap('tarmac')},...ctx.u};
  m.customProgramCacheKey=()=>'hill-meadow';
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,uniforms);
    sh.vertexShader='attribute vec2 shade;varying vec2 falloff;varying vec3 bank;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bank=position;falloff=shade;');
    sh.fragmentShader=`varying vec3 bank;varying vec2 falloff;
      uniform sampler2D pathsMap,lawn,grit,stone;
      uniform float wet,night;
      uniform vec3 sun,airColour;
    `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 q=bank.xz, sdf=(vec2(.502)-texture2D(pathsMap,q/512.+.5).rg)*3.54;
      vec3 fine=texture2D(grit,q*.412).rgb-.5;
      vec2 wind=q+vec2(3.6*sin(.091*q.y-.06*q.x),3.2*cos(.087*q.x+.065*q.y));
      float broad=texture2D(grit,wind*.0062).b-.5;
      vec2 curl=wind*.86+vec2(1.7*cos(.319*q.y),1.9*sin(.17*q.x))+broad*2.;
      float mid=texture2D(grit,curl*.0432).b-.5;
      float leaf=texture2D(grit,q*1.64).b-.5;
      vec3 grass=texture2D(lawn,q*.314+vec2(mid,broad)*.48).rgb;
      grass=mix(grass,texture2D(lawn,curl.yx*.092+vec2(broad,mid)*.16).rgb,.37);
      float speckle=mid*.45+broad*.71+fine.b*.246+texture2D(grit,q*.0023).b*.46-.23;
      float stripe=sin(q.x*.864-q.y*.28+1.7*sin(q.y*.066)+mid*.21)*(.64-broad);
      float wheaten=smoothstep(-.09,.31,speckle+.055*stripe);
      grass*=mix(vec3(1.03,1.26,.92),vec3(2.08,1.61,1.17),wheaten)*(1.+.054*stripe+.185*mid+.053*leaf);
      float raw=sdf.y+mid*.45+fine.b*.59+leaf*.11;
      float verge=min(sdf.x+fine.b*.14,raw);
      float road=1.-smoothstep(-.04,.031,sdf.x+leaf*.029+fine.b*.071);
      float worn=1.-smoothstep(-.16,.21,raw);
      float edge=1.-smoothstep(.04,1.06,verge+.34*mid+.52*fine.b);
      vec3 aggregate=texture2D(stone,q*.343).rgb;
      vec3 dust=vec3(.229,.142,.067)*(.91+speckle*.64+fine.b*.65+leaf*.57)+aggregate*.74;
      dust*=1.-.18*smoothstep(-.84,-.12,raw)*smoothstep(-.17,.2,mid+leaf*.21);
      float chalk=smoothstep(.235,.41,leaf+.32*fine.b);
      dust+=vec3(.14,.124,.09)*chalk;
      grass=mix(grass,dust,.50*edge);
      float damp=wet*smoothstep(-.17,.41,speckle+fine.b*.15+.075);
      vec3 path=aggregate*vec3(1.88,1.69,1.62)*(.91+leaf*.17+speckle*.48);
      path*=1.-.33*smoothstep(-.1,.02,sdf.x);
      path+=vec3(.174,.134,.085)*smoothstep(-.32,.04,sdf.x)*(.41+fine.b);
      float trail=max(road,worn);
      diffuseColor.rgb*=mix(mix(grass,dust,worn),path,road)*(1.-trail*(.15*wet+.36*damp));
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(.942,.77-.486*damp,road);
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      normal=normalize(normal+mat3(viewMatrix)*vec3(fine.r,0.,-fine.g)*mix(1.14,.57-.37*damp,trail));
    `).replace('#include <opaque_fragment>',`float gleam=pow(1.-saturate(dot(normal,normalize(vViewPosition))),4.);
      outgoingLight+=airColour*gleam*(.036+road*damp*.28);
      outgoingLight*=1.-falloff.y;
      outgoingLight+=vec3(1.,.47,.135)*falloff.x*night*(diffuseColor.rgb*1.48+.021);
      #include <opaque_fragment>`);
  };
  return m;
}

// The city is a set of actual 3D silhouettes, not a panorama texture. Keep
// bearings from the summit, compress the empty miles, exaggerate the vertical
// and open tiny gaps between the otherwise overlapping City towers.
function skyline(scene,ctx){
  const city=new Batch(),trim=new Batch(),hill=new Batch(),r=dice(4892);
  const slate=0x445364, pewter=0x778690, light=0xb4b6b0, slateBlue=0x3d5266, deep=0x223149, glass=0x476478, stone=0xc2ad92;
  const locate=(a,d)=>frame(SX+sin(a*deg)*d,0,SZ-cos(a*deg)*d,a*deg);
  const lights=[],types=[];
  function spark(p,t=0){lights.push(...p.toArray());types.push(t,r())}
  function block(f,w,h,d,c=glass,x=0,z=0,y=0){city.box(f,c,x,y+h/2,z,w,h,d,false)}
  function slab(f,w,h,d,c=pewter,x=0,z=0,t=1.6){trim.box(f,c,x,h,z,w,t,d,false)}
  function needle(f,x,z,y,h,w,c=slate){trim.rod(c,f(x,y,z),f(x,h,z),w,w*.62);spark(f(x,h,z),2)}
  // Individual city blocks at three depths, warm roofs in front of the
  // blue-grey glass. A few lit rooms, rooftop tanks, cranes, parapets and
  // church spires deliberately break up the regularity of the window ranks.
  const stock=[0x756262,0x756f70,0x535767,0xa68d77,0x6a6971,0x516278,0x8f8681,0x7b7470];
  const busy=a=>a>80&&a<208;
  const shard=locate(127.18,1170),cathedral=locate(123.57,841),westminster=locate(150.42,989);
  for(let tier=0;tier<3;tier++){
    for(let a=0;a<360;){
      const w=r(10,31)+tier*6, d=r(14,31), far=tier===2;
      const dist=r(329,584)+tier*392;
      const h=(busy(a)?r(10,19):r(7,17))+tier*r(2,9)+r()**6*(busy(a)?10:9);
      const f=locate(a,dist);
      block(f,w,h,d,stock[floor(r(0,stock.length))]);
      if(r()<.42)slab(f,w*r(.26,.71),h+1.2,d*.56,slate,r(-.08,.08)*w,0,r(2.6,5));
      if(!far&&r()<.08)needle(f,0,0,h,h+r(3,13),.37);
      for(let i=0;i<(busy(a)?4:1);i++)spark(f(r(-.45,.45)*w,r(.42,.94)*h,-d/2-.48));
      a+=w/dist/deg*r(.69,1.17);
    }
  }
  for(const a of [84,96,101,108,133,161,177,194,246,276,313]){
    const f=locate(a,r(647,1218)), y=r(41,56);
    trim.box(f,0x825444,0,y*.5,0,1.26,y,1.3);
    trim.box(f,slate,9,y-2,0,36,1,1.3);
    trim.box(f,deep,-7,y-3,0,5,2.5,1.6);
    trim.rod(slate,f(-8,y-1,0),f(0,y+5,0),.36,.27,3);
    trim.rod(slate,f(0,y+5,0),f(26,y-1,0),.28,.26,3);
    spark(f(0,y+5,0),2);
  }
  // Canary Wharf: One Canada Square behind clustered docks and cylindrical
  // Newfoundland. The far tier has noticeably more air in front of it.
  for(let i=0;i<17;i++){
    const f=locate(r(107.5,114.1),r(1390,1650));
    block(f,r(11,24),r(46,80),r(14,34),i%2?slate:glass);
  }
  {
    const f=locate(111.4,1410);block(f,27,83,28,pewter);
    trim.post(f,light,0,0,[[83,19],[96,1]],4);spark(f(0,96,0),2);
    slab(f,28,81,29,deep);
  }
  // Broadgate, the Barbican, the stepped stacks of 22 Bishopsgate, and
  // Heron Tower with its open antenna. The Shard is to their right.
  {
    const f=locate(108.6,1040);block(f,17,76,15);block(f,9,84,13,slate,5,3);
    for(const a of [119.7,121.36,122.4]){
      const t=locate(a,866+40*sin(5*a)),h=49+4*sin(6*a);
      block(t,14,h,17,0x615853);block(t,6,h+6,6,0x746a63,2,2);
      for(let j=0;j<9;j++)slab(t,15.7,h-j*3.4,19,pewter,0,0,.81);
    }
    const h=locate(112.97,1176);block(h,25,104,19,slateBlue);block(h,15,113,24,glass,-2,1);
    slab(h,26,99,21);needle(h,7,0,103,134,1.02);
    for(let j=0;j<6;j++)slab(h,25.5,90-j*9,20,deep,0,0,.97);
    const t=locate(116.8,1096);
    block(t,32,136,24,slateBlue);block(t,13,129,28,glass,12,0);block(t,20,144,19,glass,-4,0);
    block(t,10,124,21,pewter,-17,0);block(t,9,138,23,0x68869a,-9,-3);
    slab(t,21,144,20,light);spark(t(4,145,0),2);spark(t(-14,145,0),2);
    const z=locate(115.95,1124);block(z,14,86,19,deep);block(z,6,96,9,slate,-2,-3);
    block(z,5,80,11,pewter,-8,0);slab(z,15,88,20);
  }
  // 30 St Mary Axe. Cross two families of helical glazing bars over the
  // variable-radius skin rather than drawing a pointed cylinder.
  {
    const f=locate(114.39,1040), prof=[[0,9],[46,16],[65,17],[82,15],[96,10.7],[104,5.5],[106,1]];
    city.post(f,0x4d6976,0,0,prof,16);
    for(let j=0;j<12;j++)for(const s of [-1,1]){
      let last;
      for(const [y,r] of prof){
        const a=tau*j/12+s*y*.042,p=f(r*cos(a),y,r*sin(a));
        if(last)trim.rod(s<0?deep:light,last,p,.42,.26,3);last=p;
      }
    }
    spark(f(0,106,0),2);
  }
  // The Cheesegrater's north core and exposed triangular steel braces.
  {
    const f=locate(118.58,1083),w=y=>15-y*.199;
    const deck=y=>[f(-15,y,-10),f(w(y),y,-10),f(w(y),y,10),f(-15,y,10)];
    city.belt(deck(0),deck(119),0x395974);block(f,5,122,18,slate,-15,0);
    for(let i=0;i<6;i++){
      const a=i*19.8,b=a+19.8;
      trim.rod(light,f(-15,a,-10.5),f(w(b),b,-10.5),.68,.56,4);
      trim.rod(pewter,f(-15,b,-10.5),f(w(a),a,-10.5),.65,.61,4);
      trim.rod(light,f(w(a),a,-10.5),f(w(b),b,-10.5),.84,.78,4);
    }
    spark(f(-14,122,0),2);
  }
  // The Walkie Talkie: shoulders widen towards the raised sunshade.
  {
    const f=locate(120.34,1058),panel=(y,w)=>[f(-w,y,-8),f(w,y,-8),f(w,y,8),f(-w,y,8)];
    city.belt(panel(0,7),panel(54,11),0x445970);city.belt(panel(54,11),panel(87,16),0x415264);
    for(const i of [-1,1])trim.rod(light,f(i*8,0,-8),f(i*16,87,-8),1.26,1.46);
    slab(f,32,87,18,light,0,0,3);slab(f,24,89,15,pewter,0,0,2);
  }
  // St Paul's protected vista: lead dome, drum, lantern, cross and western
  // towers. Dropping this to the height of ordinary roofs loses the view.
  {
    const f=cathedral;
    block(f,61,30,26,stone);slab(f,60,31,28,pewter,0,0,3);
    trim.post(f,stone,0,0,[[29,15],[35,15],[36,13],[46,13],[47,14],[49,14]],22);
    for(let i=0;i<26;i++)trim.rod(light,f(13*cos(tau*i/26),35,13*sin(tau*i/26)),f(13*cos(tau*i/26),46,13*sin(tau*i/26)),.65,.6,4);
    trim.post(f,0x4b545d,0,0,[[49,13],[54,12.4],[59,10.7],[63,7.5],[65,3.1],[70,2.3,stone],[72,.72]],24);
    trim.rod(0xae8b47,f(0,71,0),f(0,76,0),.52);trim.rod(0xae8b47,f(-1.7,74.2,0),f(1.7,74.2,0),.45);
    for(const x of [21,28])trim.post(f,stone,x,-3,[[29,4.4],[40,3.2],[42,4],[46,2],[50,.47,slate]],6);
  }
  // London Bridge: splintered tip of the Shard, with each of the leaves
  // extending beyond the occupied floors. Strong sunny edge on the west.
  {
    const f=shard;
    const splinter=(a,b,lo,hi,depth,c)=>{
      const panel=(x,X,y,t)=>[f(x,y,-t),f(X,y,-t),f(X,y,t),f(x,y,t)];
      city.belt(panel(a,b,0,depth),panel(lo,lo+1.9,hi,2),c);
      trim.rod(light,f(b,0,-depth),f(lo+1.9,hi,-2),.89,.46,4);
    };
    splinter(-24,12,-5,171,12,slateBlue);splinter(-18,21,.5,165,16,0x56748b);
    splinter(-13,13,-3.2,145,18,0x40546c);
    trim.rod(deep,f(-4,137,-3),f(-3,161,1),1.32,.68);spark(f(-4,170,0),2);
    for(let j=0;j<13;j++)spark(f(r(-3,4),r(68,132),-9),1);
    const t=locate(131.7,1086);block(t,32,81,13,slate);block(t,25,86,18,glass);
    for(const a of [134,135.7,138.2,139.91]){
      const b=locate(a,a>138?749:981),h=a>138?79:60;
      block(b,a===138.2?25:15,h,12,pewter);slab(b,13,h+2,10,slate,0,0,4);
      for(let j=0;j<10;j++)slab(b,16,h-j*4,13,light,0,0,.82);
    }
  }
  // Post Office Tower. Concrete service shaft, microwave galleries, darker
  // revolving restaurant, stepped mast and aircraft lights.
  {
    const f=locate(142.95,746);
    city.post(f,0x989089,0,0,[[0,9],[69,9],[71,6],[98,6]],14);
    for(let j=0;j<=9;j++)trim.post(f,j%2?pewter:light,0,0,[[66+j*2.94,10],[67+j*2.94,10]],14);
    trim.post(f,slate,0,0,[[96,9],[98,12],[102,12],[103,10],[117,10,deep],[118,11,light],[121,11,pewter],[124,7,light],[131,6],[132,4]],18);
    for(const h of [105,110,115])trim.post(f,pewter,0,0,[[h,10.6],[h+.67,10.6]],18);
    for(const x of [-3,0,3])needle(f,x,0,128,146-abs(x)*2,.75);
    for(let k=0;k<8;k++)spark(f(k*2.53-8.85,107,-sqrt(101-(k*2.53-8.85)**2)),1);
    spark(f(0,123,-9),2);
  }
  // South Bank: the Eye's rim, A-frame, tension spokes and 32 capsules.
  {
    const f=locate(146.38,930), rim=a=>f(33*cos(a),45+36*sin(a),0);
    for(let j=0;j<64;j++){
      const p=rim(tau*j/64);trim.rod(light,p,rim(tau*(j+1)/64),1.16,1.16,4);
      if(j%2)continue;
      trim.rod(pewter,f(0,45,0),p,.24,.18,3);
      trim.box(f,slate,33*cos(tau*j/64),p.y,0,2.45,2.34,2.1);
      spark(p.add(f(0,0,-2.2).sub(f(0,0,0))),3);
    }
    for(const x of [-19,7])trim.rod(light,f(x,0,4),f(0,45,0),1.81,1.3);
    trim.rod(light,f(0,45,-3),f(0,45,3),3);
  }
  // Westminster's two towers, Parliament and the long western skyline.
  {
    const f=westminster;block(f,49,28,26,0x997750,21);
    block(f,12,54,13,0xb79561);slab(f,14,43,15,stone,0,0,2.1);slab(f,14,54,16,deep);
    trim.post(f,0x3a4446,0,0,[[54,9],[61,4],[63,4],[69,.45]],4);
    trim.rod(0xffe6b1,f(0,49,-6.2),f(0,49,-7),4.32,4.32,16);spark(f(0,49,-7.5),1);
    for(const x of [-5,5,23,38])needle(f,x,0,x>10?51:53,x>10?59:57,.77,stone);
    block(f,16,53,15,0x957456,30);slab(f,18,53,18,stone,30,0,2.2);
    for(const a of [155,156.2,158.55,161.21,162.1]){
      const b=locate(a,r(1000,1240));
      if(a>157)bTower(b);else block(b,22,r(62,83),25);
    }
    function bTower(b){city.post(b,glass,0,0,[[0,12],[66,11],[76,9]],14);slab(b,13,75,11,slate)}
    const b=locate(169.92,1120);
    block(b,59,31,23,0x7c4f44);
    for(const x of [-25,-17,17,25]){
      trim.post(b,stone,x,0,[[27,5],[37,3],[57,1.9],[58,2.4]],8);spark(b(x,58,0),2);
    }
    const m=locate(193,469);block(m,32,18,21,stone);
    trim.post(m,0xba8634,0,0,[[17,12],[22,11],[25,9],[27,5],[29,1],[31,.16]],18);
    trim.post(m,stone,-14,2,[[0,1.65],[30,1.65],[31,2.7],[32,1.36],[38,.27]],8);
  }
  // Buildings share a single facade pass. Use derivatives to filter window
  // grids before they collapse to fractional pixels on a phone screen.
  const office=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  office.customProgramCacheKey=()=>'hill-windows';
  office.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,ctx.u);
    sh.vertexShader='varying vec3 cityP,cityN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cityP=position;cityN=normal;');
    sh.fragmentShader=`varying vec3 cityP,cityN;uniform float night,day;
      float salt(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 q=vec2(dot(cityP.xz,normalize(cityN.zx*vec2(1.,-1.)+vec2(.0001))),cityP.y);
      float rhythm=salt(floor(cityN.xz*21.));
      vec2 u=q/vec2(1.36+rhythm*.94,2.36+.47*rhythm);
      float seed=salt(floor(u));
      vec2 panes=abs(fract(u)-.5);
      float windows=(1.-smoothstep(.354,.434,max(panes.x,panes.y*1.25)))*(1.-smoothstep(.33,1.31,fwidth(u.y)))*(1.-abs(cityN.y));
      diffuseColor.rgb*=mix(.83,.73*seed+.46,windows);
      diffuseColor.rgb*=mix(vec3(.97,.87,.82),vec3(.69,.75,.88),smoothstep(9.,59.,cityP.y));
      diffuseColor.rgb*=.87+.13*smoothstep(5.,57.,cityP.y);
      float skyTint=clamp(.12+cityP.y*.004,.0,.57);
      diffuseColor.rgb+=skyTint*vec3(.097,.088,.117);
    `).replace('#include <opaque_fragment>',`float rooms=windows*smoothstep(.71,.94,seed);
      outgoingLight+=rooms*mix(vec3(.44,.665,.95),vec3(1.,.427,.126),step(.805,seed))*(.067*(1.-day)+night*1.72);
      float glint=pow(salt(floor(vec2(u.x*.46,u.y*.11))),12.)*smoothstep(20.,89.,cityP.y);
      outgoingLight+=vec3(.34,.111,.018)*glint*(1.-day)*(1.-night);
      #include <opaque_fragment>`);
  };
  city.finish(scene,'A hundred steeples · distant city',office,false);
  // Leave the glazing dark under the dome and the clock. A low amber wash
  // grazing the stone is more legible at a mile than white point sprites.
  const accents=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  accents.customProgramCacheKey=()=>'hill-floodlights';
  const centre=f=>{const p=f(0,0,0);return `vec2(${p.x.toFixed(2)},${p.z.toFixed(2)})`};
  accents.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,ctx.u);
    sh.vertexShader='varying vec3 lampWash;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float drum=1.-smoothstep(21.,31.,distance(position.xz,${centre(cathedral)}));
      float clock=1.-smoothstep(12.,52.,distance(position.xz,${centre(westminster)}));
      float shard=1.-smoothstep(7.,42.,distance(position.xz,${centre(shard)}));
      lampWash=vec3(1.,.57,.23)*(drum*(.64-.42*smoothstep(45.,59.,position.y))+clock*.67);
      lampWash+=vec3(.18,.40,.8)*shard*smoothstep(46.,150.,position.y);`);
    sh.fragmentShader='uniform float night;varying vec3 lampWash;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight+=night*lampWash*(.41+diffuseColor.rgb);
      #include <opaque_fragment>`);
  };
  trim.finish(scene,'Silhouettes, spires & tracery',accents,false);
  // The farthest blue bands: Hampstead, Alexandra Palace ridge and the Downs.
  for(let i=0;i<2;i++){
    let last;
    for(let k=0;k<=470;k++){
      const a=tau*k/470,f=locate(a/deg,1820+330*i);
      // Beyond the City the Downs are low and almost level. Save the close,
      // more emphatic silhouette for Hampstead, looking north from the cairn.
      const north=max(0,cos(a+.42));
      const y=31+14*i+(8+7*north)*sin(a*6+i)+3.7*sin(a*15)+1.7*sin(a*68+i)+r(-2,2)+99*north**11;
      const cur=[f(0,-11,0),f(0,y,0)];
      if(last)hill.face(i?0x777789:0x505a6a,last[0],last[1],cur[1],cur[0]);last=cur;
    }
  }
  hill.finish(scene,'Distant ridges',new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),false);
  const glints=new T.BufferGeometry();
  glints.setAttribute('position',new T.Float32BufferAttribute(lights,3));glints.setAttribute('kind',new T.Float32BufferAttribute(types,2));
  const bulbs=new T.Points(glints,new T.ShaderMaterial({uniforms:{...ctx.u},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`attribute vec2 kind;uniform float time,night,day,shower;varying vec3 rgb;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
        float w=kind.y, lamp=kind.x;
        vec3 tint=mix(vec3(.58,.78,1.),vec3(1.,.53,.18),step(.31,w));
        float light=(.18*(1.-day)+night*2.8)*(.75+.24*sin(157.*w+time*(1.+2.*w)));
        if(lamp==2.){light=(night+.52)*3.*(.19+.81*smoothstep(.32,.67,sin(time*3.4+w)));tint=vec3(1.,.07,.023);}
        if(lamp==3.)tint=vec3(1.,.08,.34);
        gl_PointSize=(lamp==0.?1.25+2.55*w:4.7)*clamp(870./max(1.,-p.z),.76,1.3);
        rgb=tint*light*(1.-shower*.87);
      }`,fragmentShader:`varying vec3 rgb;void main(){vec2 uv=gl_PointCoord-.5;gl_FragColor=vec4(rgb,exp(-21.*dot(uv,uv)));}`}));
  bulbs.name='Hill · city lights';scene.add(bulbs);
  // Photo mode moves ahead of the panorama table; aim the album at the
  // actual glass face of the Shard, visible from both summit cameras.
  return {name:'London skyline',at:shard(0,94,-6).toArray(),range:1420};
}

// Sunlight catches a high, thin layer of cirrus and two old vapour trails.
// Paint only through sky pixels, leaving the common sun, clouds and moon in place.
function evening(scene,ctx){
  const m=new T.ShaderMaterial({uniforms:{...ctx.u},transparent:true,depthWrite:false,side:T.BackSide,
    vertexShader:`varying vec3 ray;
      void main(){ray=position;vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=clip.xyww;}`,
    fragmentShader:`varying vec3 ray;uniform float time,night,day,shower;uniform vec3 sun;uniform sampler2D sky;
      float dust(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float veil(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
        return mix(mix(dust(i),dust(i+vec2(1.,0.)),f.x),mix(dust(i+vec2(0.,1.)),dust(i+1.),f.x),f.y);}
      void main(){
        vec3 d=normalize(ray);float y=max(d.y,0.);
        vec3 h=normalize(vec3(sun.x,0.,sun.z));
        float az=atan(dot(d,cross(vec3(0.,1.,0.),h)),dot(d,h));
        vec3 detail=textureLod(sky,vec2(.608+az*.159155+time*.000044,.5+asin(y)*.26834),0.).rgb;
        vec2 p=vec2(dot(d.xz,vec2(-.72,.68))*4.+time*.0018,(y+.043*d.x)*39.);
        float air=veil(p)*.59+veil(p*2.3)*.26+veil(p*5.1)*.15;
        float streaks=smoothstep(.42,.82,air)*(1.-smoothstep(.16,.38,y));
        float trailA=abs(dot(d,normalize(vec3(.38,1.,-.74))));
        float trailB=abs(dot(d,normalize(vec3(-.38,1.,-.082))));
        float trail=(1.-smoothstep(0.,.0028,trailA))*smoothstep(.46,.82,d.x)*(1.-smoothstep(.19,.45,y));
        trail+=.72*(1.-smoothstep(0.,.0019,trailB))*smoothstep(.62,.84,d.z)*smoothstep(.19,.4,d.x);
        float lit=smoothstep(.92,1.,dot(d,sun));
        vec3 colour=mix(vec3(1.47,.547,.193),vec3(.78,.20,.163),smoothstep(.0,.24,y));
        colour=mix(colour,vec3(.132,.069,.25),smoothstep(.13,.37,y));
        colour*=.52+2.14*detail.g+air*.39;
        colour+=vec3(.69,.285,.089)*(streaks+.82*trail);
        float alpha=(.52+streaks*.28+.19*trail)*(1.-lit*.95)*(1.-smoothstep(.27,.62,y));
        vec2 star=d.xz*382./max(.31,d.y+.43);float v=dust(floor(star));
        float tiny=step(.996,v)*(1.-smoothstep(.02,.29,length(fract(star)-.5)))*smoothstep(.04,.32,y);
        colour=mix(colour,vec3(.018,.028,.082)+vec3(.10,.022,.01)*exp(-y*9.)+tiny*2.1,night);
        alpha=mix(alpha,min(.89,.24+tiny),night);
        gl_FragColor=vec4(colour,alpha*(1.-day)*(1.-shower));
      }`});
  const sky=add(scene,'The belt of Venus',new T.BoxGeometry(2,2,2),m,false,false);
  sky.frustumCulled=false;sky.renderOrder=-3;
}

function groves(ground,edge){
  const r=dice(205),trees=[];
  function plant(x,z,h,clear=4.3){
    if(edge(x,z)<1.06||trees.some(t=>(t[0]-x)**2+(t[1]-z)**2<clear*clear))return;
    trees.push([x,z,h,floor(r(1,999999)),ground(x,z)-.035]);
  }
  // The protected sightline through the centre of the meadow is kept open.
  for(const [u,v,h] of [[-10.9,5.4,12.7],[11.82,6.43,13.3],[-13.3,-1.8,10.8],[15,12.5,9.5],[-21.7,10,14.8],[21,18,10.2]])plant(...xz(lip(u,0,v)),h);
  const groups=[[-25,-47,4],[-46,-40,8],[-61,-22,4],[-89,-36,5],[-88,-72,5],[-119,-28,8],[-151,-14,16],[-146,65,16],[-108,52,9],[-75,93,4],[-43,16,5],[-60,50,3],[-31,65,4],[-13,102,5],[8,149,7],[104,124,5],[141,55,4],[131,-15,8],[81,-19,6],[56,-57,8],[19,-54,5],[12,-26,4],[61,2,3],[94,0,5]];
  for(const [u,v,n] of groups)for(let i=0;i<n*2;i++){
    const x=u+r(-13,13), z=v+r(-12,12);
    const a=Math.atan2(x-SX,SZ-z)/deg;
    if(a>100&&a<174&&hypot(x-SX,z-SZ)<137)continue;
    if(hypot(x-SX,z-SZ)>19)plant(x,z,r(7,16),6.6);
  }
  // Informal avenue beyond the curving western trail; long parklike edges.
  for(const [x,z,a,b,n] of [[-80,-115,-74,60,17],[-174,-110,165,-85,46],[-177,-67,-177,117,28],[171,-73,203,174,35],[-185,131,6,201,35],[2,203,227,219,45],[-181,-165,154,-130,47],[-209,-144,-235,179,38],[258,-135,268,251,47],[-191,236,288,254,72]]){
    for(let i=0;i<n;i++)plant(mix(x,a,i/n)+r(-5,5),mix(z,b,i/n)+r(-7,7),r(8,17),5.3);
  }
  // A lower canopy across the zoo, with occasional glimpses of nearby roofs.
  for(let i=0;i<220;i++){
    const a=r(0,tau),d=r(248,348);plant(sin(a)*d,cos(a)*d,r(9,19),7);
  }
  return trees;
}

// Stucco terraces beyond the park boundary. The near roofscape is in a
// different depth layer from the towers. Break the view with laurel and
// smaller trees so windows are glimpsed in the gaps between mature planes.
function edgeOfTown(scene,ctx,ground,edge){
  const walls=new Batch(),sashes=new Batch(),r=dice(178);
  const cream=0xe3d1b7, slate=0x464952, pots=0x8c5441;
  const colours=[0xbdb8a5,0xb38d6a,0xc5a88f,0x9da59e,0x906e5c,0xbb8e8b,0xa0acb1];
  function row(x,z,a,b,count,levels){
    const yaw=Math.atan2(b-z,a-x),w=hypot(a-x,b-z)/count, h=levels*2.87+.56;
    for(let i=0;i<count;i++){
      const x0=mix(x,a,(i+.5)/count),z0=mix(z,b,(i+.5)/count);
      const f=frame(x0,ground(x0,z0),z0,yaw),c=colours[floor(r(0,colours.length))];
      const rect=(u,y,d,w,h,k)=>walls.face(k,f(u-w/2,y,d),f(u+w/2,y,d),f(u+w/2,y+h,d),f(u-w/2,y+h,d));
      walls.box(f,c,0,h/2-.52,5,w,h+1.04,10,false);
      rect(0,-.24,-.05,w,3.54,cream);rect(0,h-.48,-.05,w,.45,cream);
      walls.box(f,cream,0,h-.125,0,w,.22,.57,false);
      walls.box(f,cream,0,3.25,0,w,.21,.67,false);
      walls.belt([f(-w/2,h,0),f(w/2,h,0),f(w/2,h,10),f(-w/2,h,10)],
        [f(-w/2,h+2.2,3),f(w/2,h+2.2,3),f(w/2,h+2.2,7),f(-w/2,h+2.2,7)],slate);
      walls.box(f,c,.4*w,h+2.3,5,.83,2,1.63,false);
      walls.box(f,cream,.4*w,h+3.29,5,.93,.16,1.75,false);
      for(const z of [4.59,5.36])walls.box(f,pots,.4*w,h+3.65,z,.31,.61,.32,false);
      rect(w*.295,-.14,-.081,1.59,2.77,i%2?green:0x472526);
      for(let floor=0;floor<levels;floor++)for(const side of [-1,0,1]){
        if(!floor&&side===1)continue;
        const u=side*.294*w,y=.86+2.87*floor,height=floor===levels-1?1.41:1.82;
        rect(u,y-.09,-.078,1.51,height+.24,cream);
        rect(u,y+height+.153,-.105,1.68,.086,slate);
        const col=ink(0x384357,r(.58,1.24));col.r=r()<.235?.24:.029;
        sashes.face(col,f(u-.613,y,-.116),f(u+.613,y,-.116),f(u+.613,y+height,-.116),f(u-.613,y+height,-.116));
        rect(u,y+height*.49,-.129,1.26,.075,cream);
      }
    }
  }
  row(-222,-183,-119,-254,14,3);row(-71,-222,-22,-163,10,4);
  row(-16,-157,45,-119,9,3);row(61,-114,109,-113,6,3);row(117,-122,199,-130,11,4);
  row(222,-95,244,-32,9,3);row(253,-17,331,53,14,4);
  row(84,303,2,229,13,3);row(-5,234,-114,286,14,4);row(-63,191,-174,199,14,3);
  row(-197,212,-297,144,14,4);row(-307,-143,-253,-175,8,3);
  walls.finish(scene,'Primrose Hill village · stucco and chimney pots',new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),false);
  const glass=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  glass.customProgramCacheKey=()=>'hill-sashes';
  glass.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,ctx.u);
    sh.fragmentShader='uniform float night;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float warm=step(.17,diffuseColor.r);diffuseColor.r=.041;`)
      .replace('#include <opaque_fragment>',`outgoingLight+=vec3(.94,.453,.159)*warm*night;
      #include <opaque_fragment>`);
  };
  sashes.finish(scene,'Sash lights',glass,false);
  const p=[],rgb=[],uv=[],idx=[];
  function cluster(x,z,h){
    if(abs(x)<161&&z<154&&z>-83)return;
    if(abs(x)<250&&abs(z)<250&&edge(x,z)<.91)return;
    const y=ground(x,z)-.46,a=r(0,tau),c=ink([0xb5beab,0xa6bd8b,0xe7dbad,0xa0ac90][floor(r(0,4))],r(.89,1.57));
    for(let i=0;i<2;i++){
      const f=frame(x,y,z,a+i*PI*.5),k=p.length/3;
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
        const q=f((u-.5)*h*1.53,v*h*1.19,h*(.05*v+.14*(u-.5)*(1-v)));
        p.push(...q.toArray());rgb.push(...c.clone().multiplyScalar(v?2.35:.67).toArray());uv.push(.5+.5*u,.5*v);
      }
      idx.push(k,k+1,k+2,k+2,k+3,k);
    }
  }
  for(const [x,z,a,b,n] of [[-196,-136,-39,-123,72],[-44,-141,89,-96,60],[82,-96,200,-99,58],[200,-99,251,31,66],[264,44,315,222,80],[296,231,68,300,83],[23,230,-78,165,64],[-64,166,-226,173,84],[-222,150,-273,-111,112]]){
    for(let i=0;i<n;i++)cluster(mix(x,a,i/n)+r(-3,3),mix(z,b,i/n)+r(-3,3),r(2.2,6.3));
  }
  for(let i=0;i<690;i++){
    const a=r(0,tau),d=r(278,341);cluster(d*cos(a),d*sin(a),r(8,18.5));
  }
  const g=new T.BufferGeometry();g.setIndex(idx);
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const normal=new Float32Array(p.length);for(let j=1;j<p.length;j+=3)normal[j]=1;g.setAttribute('normal',new T.BufferAttribute(normal,3));
  const foliage=new T.MeshLambertMaterial({map:ctx.tex('treesSprays'),side:T.DoubleSide,vertexColors:true,alphaTest:.29});
  foliage.customProgramCacheKey=()=>'hill-woodland';
  foliage.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      normal*=faceDirection;`);
  };
  add(scene,'Understorey · the outer belt',g,foliage,false,false);
}

function canvas(w,h,fn){
  const page=document.createElement('canvas');page.width=w;page.height=h;
  fn(page.getContext('2d',{willReadFrequently:true}),w,h);
  const tex=new T.CanvasTexture(page);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
// Eight little botanical illustrations: rye, bent, clover, buttercups, oxeye
// and knapweed. Fold the tips downwind, leave light between individual stems.
function sprays(){
  const r=dice(1872);
  return canvas(1024,512,c=>{
    for(let k=0;k<8;k++){
      c.save();c.translate((k%4)*256,floor(k/4)*256);
      for(let j=0;j<51;j++){
        const x=r(49,206),b=(x-128)*.51+r(-36,36),y=248-r(60,k>3?157:226)*(.93-abs(x-128)*.002);
        const grad=c.createLinearGradient(0,246,0,y);
        grad.addColorStop(0,'#51642d');grad.addColorStop(.54,['#637a36','#788b44','#8d963d','#6c872f'][floor(r(0,4))]);
        grad.addColorStop(1,['#adb952','#b5b343','#d4b958','#98b54e'][floor(r(0,4))]);
        c.fillStyle=grad;c.beginPath();c.moveTo(x,252);c.quadraticCurveTo(x+b*.33,y+23,x+b,y);
        c.quadraticCurveTo(x+b*.41+4,y+31,x+r(3,7),252);c.fill();
      }
      if(k>2)for(let j=0;j<(k===3?12:8);j++){
        const x=r(39,219),y=r(27,158),b=126+(x-126)*.52;
        c.beginPath();c.moveTo(b,250);c.quadraticCurveTo(b-5,133,x,y);c.strokeStyle='#688037';c.lineWidth=2.4;c.stroke();
        if(k===3){
          for(let i=0;i<8;i++){
            c.beginPath();c.ellipse(x+1.7*i,y-3.5*i,1.65,5.16,i%2?.12:.93,0,tau);c.fillStyle='#e2c383';c.fill();
          }
        }else{
          c.fillStyle=['#fffadf','#ffbf14','#e4a2d8','#fff4c6'][k-4];
          for(let i=0;i<9;i++){
            const a=i*tau/9;c.beginPath();c.ellipse(x+cos(a)*8,y+sin(a)*5,k===6?3.5:6.4,3.8,a,0,tau);c.fill();
          }
          c.beginPath();c.ellipse(x,y,5.3,3.78,0,0,tau);c.fillStyle=k===6?'#6b355e':'#f5a70c';c.fill();
        }
      }
      c.restore();
    }
  });
}
function meadow(scene,ctx,ground,edge,clearings,lightAt,fine=false){
  // A toroidal pool of small patches follows the observer. Only replace one
  // outside row on a cell crossing, never re-seed visible grass while walking.
  const step=fine?1.32:4,cells=13,n=ctx.compact?48:fine?126:93,count=cells*cells*n;
  const g=new T.InstancedBufferGeometry();
  const roots=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
  const stem=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
  const vertices=fine?[-.5,0,0,.5,0,0,0,1,0]:[-.5,0,0,.5,0,0,.5,1,0,-.5,1,0];
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(vertices.map((_,i)=>i%3===1?1:0),3));
  if(!fine)g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
  g.setAttribute('root',roots);g.setAttribute('stem',stem);g.setIndex(fine?[0,1,2]:[0,1,2,2,3,0]);g.instanceCount=count;
  const m=new T.MeshLambertMaterial({map:fine?null:sprays(),side:T.DoubleSide,alphaTest:fine?0:.34});
  m.customProgramCacheKey=()=>fine?'hill-blades':'hill-bent';
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,ctx.u);
    sh.vertexShader=`attribute vec4 root,stem;uniform float time;varying float tint,pool;\n`+sh.vertexShader
      .replace('#include <uv_vertex>',`#include <uv_vertex>
        #ifdef USE_MAP
          vMapUv=(vec2(mod(floor(stem.z),4.),1.-floor(stem.z*.25))+uv)*vec2(.25,.5);
        #endif
        pool=fract(stem.z)*.26;`)
      .replace('#include <begin_vertex>',`vec3 transformed=root.xyz;
        float viewDist=distance(cameraPosition,root.xyz);
        float size=root.w*(1.-smoothstep(${fine?'3.,7.8':'11.,23.'},viewDist));
        float wave=.14*sin(time*1.74+root.x*.79+root.z*.46)+.06*sin(time*3.8+root.z*1.6);
        #ifdef USE_MAP
          transformed.xz+=(stem.xy*position.x+vec2(wave,.054)*position.y)*size;
          transformed.y+=(position.y*stem.w-.153+position.x*.064*stem.y)*size;
          tint=.64+.26*position.y;
        #else
          vec2 lean=vec2(-stem.y,stem.x)*.093+vec2(wave*.46,0.);
          transformed.xz+=(stem.xy*position.x*.033+lean*position.y)*size;
          transformed.y+=(position.y*stem.w*.41-.02)*size;
          tint=(.46+.51*position.y)*(.64+stem.w*.43);
        #endif`);
    sh.fragmentShader='uniform float night;varying float tint,pool;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      #ifdef USE_MAP
        diffuseColor.rgb*=tint/max(.53,diffuseColor.a);
      #else
        diffuseColor.rgb=vec3(.126,.187,.037)*tint;
      #endif`).replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      normal*=faceDirection;`).replace('#include <opaque_fragment>',`outgoingLight+=vec3(1.,.47,.135)*night*pool;
      #include <opaque_fragment>`);
  };
  const mesh=add(scene,fine?'Individual blades':'Bent grass and wildflowers',g,m);mesh.frustumCulled=false;
  const ids=new Int32Array(cells*cells).fill(0x7fffffff);
  let cx,cz;
  return ({camera})=>{
    const eye=camera.position,x=floor(eye.x/step),z=floor(eye.z/step);
    mesh.visible=eye.y-ground(eye.x,eye.z)<(fine?7.8:23);
    if(!mesh.visible||(x===cx&&z===cz))return;
    cx=x;cz=z;
    for(let i=x-6;i<=x+6;i++)for(let j=z-6;j<=z+6;j++){
      const k=((i%cells+cells)%cells)*cells+(j%cells+cells)%cells,key=11377*i+j;
      if(ids[k]===key)continue;ids[k]=key;
      const r=dice(key*911+(fine?1697:7));
      for(let l=k*n;l<(k+1)*n;l++){
        const a=(i+r())*step,b=(j+r())*step,clear=edge(a,b);
        const lush=sat(.36+.28*sin(1.7*a+.83*b)+.29*sin(.82*b-.39*a)+.23*cos(a*2.33-b));
        const wild=clear>.23&&clear<1.32||lush>.69;
        const flowers=wild&&r()<.163;
        const kind=flowers?4+floor(r(0,4)):floor(r(0,wild?4:3));
        const radius=r(.21,.46)*(wild?1.21:.94),angle=r(0,tau);
        const empty=clear<.04||clearings.some(([u,v,d])=>(u-a)**2+(v-b)**2<d*d);
        roots.setXYZW(l,a,ground(a,b),b,empty?0:radius*smooth(0,.23,clear));
        stem.setXYZW(l,cos(angle),sin(angle),kind+sat(lightAt(a,b))*.66,r(.398,.596)+lush*.16+(wild?.16:0));
      }
    }
    roots.needsUpdate=true;stem.needsUpdate=true;
  };
}

// Lay an illustration across the top of a surface, optionally curved. v=1
// is the top of the artwork, u increases from left to right as seen by a walker.
function printed(scene,name,map,point,n=1,opts={}){
  const g=new T.PlaneGeometry(1,1,n,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const v=point(g.attributes.uv.getX(i),g.attributes.uv.getY(i));p.setXYZ(i,v.x,v.y,v.z);
  }
  g.computeVertexNormals();
  return add(scene,name,g,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.7,metalness:.14,...opts}));
}
function lettering(c,text,x,y,size,colour,face='Georgia, serif'){
  c.font=size+'px '+face;c.fillStyle=colour;c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y);
}
function grain(c,w,h,amount=22){
  const r=dice(231),img=c.getImageData(0,0,w,h),d=img.data;
  for(let i=0;i<d.length;i+=4){const v=r(-amount,amount);d[i]+=v;d[i+1]+=v;d[i+2]+=v}
  c.putImageData(img,0,0);
}
const brass=0xb99654,green=0x163630,iron=0x263734;
function panelArt(){
  return canvas(2048,640,(c,w,h)=>{
    const gold='#f7d495',cream='#faf2d9',mint='#b5dbcd',dark='#173533';
    const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#133336');bg.addColorStop(.62,'#205653');bg.addColorStop(1,'#0d2b29');
    c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle=gold;c.lineWidth=3;c.strokeRect(12,12,w-24,h-24);
    const text=(s,x,y,size,col=cream)=>lettering(c,s,x,y,size,col);
    text('P R I M R O S E   H I L L',1024,79,75,gold);
    text('L O N D O N   •   N W 1',279,76,27,mint);text('6 3   M   /   2 0 7   F T',1779,76,27,mint);
    c.fillStyle=gold;c.fillRect(48,139,1952,2);
    for(let i=0;i<=180;i++){
      const x=59+i*10.72;c.fillRect(x,141,2,i%10?i%5?8:14:22);
    }
    const r=dice(826),shape=(x,y,p)=>{c.beginPath();for(const [u,v] of p)c.lineTo(x+u,y-v);c.closePath();c.fill()};
    const block=(x,y,w,h)=>c.fillRect(x-w/2,y-h,w,h);
    const disk=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fill()};
    for(let j=0;j<2;j++){
      c.fillStyle=j?'#3c7770':'#47877b';
      for(let x=50;x<1990;x+=r(4,17))block(x,410,r(6,21),r(6,42)+25*(1-j));
    }
    const names=[['Canary Wharf',167,218],['The City',409,184],['St Paul’s',659,224],['The Shard',875,190],['Centre Point',1088,209],['BT Tower',1296,184],['London Eye',1513,231],['Westminster',1746,203],['Battersea',1925,254]];
    for(const [name,x,y] of names){
      text(name,x,y,31,gold);c.fillStyle=mint;block(x,384,1,363-y);
    }
    c.fillStyle=cream;
    for(const [x,h] of [[129,108],[154,129],[183,99],[205,95],[327,103],[403,157],[428,123],[456,116],[479,94],[1049,80],[1088,119],[1111,83],[1231,100],[1377,65]])block(x,414,21,h);
    shape(154,285,[[-11,0],[11,0],[0,15]]);shape(461,414,[[-13,0],[27,0],[-13,147]]);
    c.beginPath();c.ellipse(367,345,15,64,0,0,tau);c.fill();
    disk(659,346,37);block(659,414,74,73);block(659,414,8,121);block(659,304,2,15);block(659,296,13,2);
    for(const x of [603,713]){block(x,414,19,67);shape(x,349,[[-11,0],[11,0],[0,19]])}
    shape(875,414,[[-39,0],[-4,196],[5,147],[8,177],[32,0]]);
    block(1296,414,17,172);block(1296,268,36,32);block(1296,246,4,32);
    for(let i=0;i<5;i++)block(1296,278+i*7,33,4);
    c.strokeStyle=cream;c.lineWidth=5;c.beginPath();c.arc(1513,342,60,0,tau);c.stroke();c.lineWidth=2;
    for(let i=0;i<20;i++){
      const x=1513+60*cos(tau*i/20),y=342+60*sin(tau*i/20);disk(x,y,4);c.beginPath();c.moveTo(1513,342);c.lineTo(x,y);c.stroke();
    }
    block(1746,414,29,113);block(1795,414,32,91);block(1779,414,91,47);
    shape(1746,301,[[-17,0],[17,0],[0,41]]);block(1925,414,69,42);
    for(const x of [1895,1907,1943,1955])block(x,414,5,92);
    c.fillStyle=dark;disk(1746,319,9);block(1296,259,36,4);
    for(let x=633;x<695;x+=10)block(x,393,4,30);
    for(let x=60;x<1997;x+=r(5,10))disk(x,420,r(12,29));
    c.fillRect(46,414,1956,44);c.fillStyle=gold;c.fillRect(46,458,1956,2);
    text('“I have conversed with the spiritual Sun. I saw him on Primrose Hill.”',1024,523,47);
    text('W I L L I A M    B L A K E',1024,586,25,gold);text('E A S T',158,576,24,mint);text('S O U T H',1880,576,24,mint);
    grain(c,w,h,9);
  });
}
function platform(scene,b,blocks){
  // Portland stone kerb. Incised line of Blake on the south-east arc. The
  // oval is level with the plateau, so the path crosses it without a step.
  const f=frame(SX,17.95,SZ,facing),kerb=(a,t,h=.012)=>f((8.87+t)*sin(a),h,(6.18+t)*cos(a));
  const r=dice(471);
  for(let j=0;j<112;j++){
    const a=tau*j/112+.0007,q=tau*(j+1)/112-.0007;
    b.face(ink(0xb2a38d,r(.82,1.09)),kerb(a,-.24),kerb(q,-.24),kerb(q,.08),kerb(a,.08));
    b.face(0x807665,kerb(a,.08),kerb(q,.08),kerb(q,.08,-.014),kerb(a,.08,-.014));
    b.face(ink(0x716a62,r(.7,1.3)),kerb(a,-.408),kerb(q,-.408),kerb(q,-.254),kerb(a,-.254));
  }
  const quote=canvas(4096,128,(c,w,h)=>{
    c.fillStyle='#bfae92';c.fillRect(0,0,w,h);
    for(let j=-12;j<13;j++){
      const u=w*(.5+j*tau/(112*1.35));c.fillStyle='#685f51';c.fillRect(u,0,3,h);c.fillStyle='#d0bfa6';c.fillRect(u+3,0,2,h);
    }
    c.fillStyle='#48392d';c.textBaseline='middle';c.textAlign='center';c.font='bold 56px Georgia,serif';
    const words='I HAVE CONVERSED WITH THE SPIRITUAL SUN. I SAW HIM ON PRIMROSE HILL.    ·    WILLIAM BLAKE';
    [...words].forEach((s,i)=>c.fillText(s,30+(w-60)*i/(words.length-1),66));
    grain(c,w,h,19);
  });
  printed(scene,'Blake · carved kerb',quote,(u,v)=>kerb((u-.5)*1.35,-.239+v*.311,.017),100);
  const compass=canvas(768,768,(c,w,h)=>{
    const g=c.createRadialGradient(355,314,3,384,384,381);g.addColorStop(0,'#91815c');g.addColorStop(.72,'#635746');g.addColorStop(1,'#343d34');
    c.fillStyle=g;c.beginPath();c.arc(384,384,378,0,tau);c.fill();grain(c,w,h,24);
    c.translate(384,384);const gold='#f5d69a';c.strokeStyle=gold;c.lineWidth=3;
    for(const d of [369,357,281,258,201,109,72]){c.beginPath();c.arc(0,0,d,0,tau);c.stroke()}
    for(let j=0;j<120;j++){c.rotate(tau/120);c.fillStyle=gold;c.fillRect(-1,-277,2,j%5?9:19)}
    for(let j=0;j<8;j++){
      c.beginPath();c.moveTo(0,-84);c.lineTo(-26,-104);c.lineTo(0,j%2?-165:-197);c.lineTo(26,-104);c.closePath();c.fill();
      if(j%2===0)lettering(c,'NESW'[j/2],0,-228,41,gold);c.rotate(tau/8);
    }
    for(const [s,invert] of [['IOLO MORGANWG',false],['PRIMROSE HILL   •   1792',true]]){
      for(let i=0;i<s.length;i++){
        c.save();c.rotate((i-(s.length-1)/2)*(invert?-.104:.143));lettering(c,s[i],0,invert?317:-317,40,gold);c.restore();
      }
    }
    for(const a of [-.31,0,.31]){c.save();c.rotate(a);c.fillStyle=gold;c.fillRect(-4,-37,8,75);c.restore()}
  });
  const disc=frame(SX,17.96,SZ,0);
  printed(scene,'Iolo Morganwg · summit roundel',compass,(u,v)=>disc((u-.5)*1.82,0,(v-.5)*1.82),1,{alphaTest:.45,metalness:.52,roughness:.46});
  for(let j=0;j<48;j++){
    const a=tau*j/48+.005,z=tau*(j+1)/48-.005,p=(t,d)=>disc(sin(t)*d,-.002,cos(t)*d);
    b.face(ink(0xbeaa8d,r(.89,1.1)),p(a,.89),p(z,.89),p(z,1.12),p(a,1.12));
  }
  // Two cast piers with gilded mouldings, sloping enamel illustration,
  // bronze rolled edges, four round-headed bolts and a fluted apron.
  const centre=f(-3.03,0,4.61),deck=frame(centre.x,centre.y,centre.z,facing-.16);
  for(const x of [-.78,.78]){
    b.post(deck,green,x,0,[[0,.147],[.074,.147],[.092,.109],[.11,.114,brass],[.137,.086],[.65,.086],[.69,.112,brass],[.745,.119],[.77,.157]],10);
    b.box(deck,green,x,.79,0,.237,.13,.52);
  }
  b.box(deck,green,0,.697,0,1.62,.105,.098);
  const at=(x,z,y=0)=>deck(x,.962+z*.417+y,z);
  const edge=y=>[at(-1.135,-.357,y),at(1.135,-.357,y),at(1.135,.357,y),at(-1.135,.357,y)];
  b.belt(edge(-.112),edge(0),green,true,true);
  const rim=edge(.009);
  for(let i=0;i<4;i++)b.rod(brass,rim[i],rim[(i+1)%4],.019,.019,8);
  for(const x of [-1.104,1.104])for(const z of [-.318,.318])b.rod(brass,at(x,z),at(x,z,.013),.014,.009,8);
  const enamel=panelArt();
  printed(scene,'Panorama table',enamel,(u,v)=>at((u-.5)*2.14,(v-.5)*.64,.007),1,
    {emissiveMap:enamel,emissive:0xffdaa3,emissiveIntensity:.117});
  blocks.push([[-1.14,-.36],[1.14,-.36],[1.14,.36],[-1.14,.36]].map(([x,z])=>xz(deck(x,0,z))));
}

function seating(scene,b,ground,blocks){
  const teak=new Batch(),r=dice(28);
  function bench(x,z,yaw,detail=false){
    const f=frame(x,ground(x,z),z,yaw);
    blocks.push([[-1.05,-.344],[1.05,-.344],[1.05,.327],[-1.05,.327]].map(([x,z])=>xz(f(x,0,z))));
    const timber=()=>ink(0x996138,r(.68,1.26));
    for(let j=0;j<5;j++){
      const d=(j-2)*.106;
      teak.box(f,timber(),0,.453+.014*(j-2)**2*.24,d,2.06,.051,.094);
      teak.box(f,timber(),0,.567+j*.094,-.232-.021*j,2.06,.078,.053);
    }
    teak.box(f,timber(),0,.454,.263,2.055,.063,.044);
    teak.box(f,timber(),0,.981,-.331,2.055,.04,.068);
    b.box(f,iron,0,.362,-.125,1.84,.07,.063);
    for(const i of [-1,1]){
      const u=.862*i;
      for(const j of [-1,1]){
        const end=f(u,0,j*.241),foot=ground(end.x,end.z)-end.y;
        b.rod(iron,f(u,foot-.059,j*.241),f(u,.409,j*.173),.036,.031);
        b.box(f,iron,u,foot+.017,j*.241,.098,.055,.144);
      }
      b.box(f,green,u,.395,.006,.074,.065,.559);
      b.rod(iron,f(u,.35,-.224),f(u,.985,-.381),.037,.034);
      b.box(f,green,u,.638,-.007,.061,.036,.54);
      teak.box(f,timber(),u,.672,.007,.091,.048,.53);
      const curl=[[.47,.148],[.529,.174],[.554,.232],[.592,.261],[.636,.252],[.653,.216]];
      for(let j=1;j<curl.length;j++)b.rod(iron,f(u,...curl[j-1]),f(u,...curl[j]),.022,.024,5);
      b.rod(iron,f(u,.399,-.207),f(u*.51,.259,-.135),.019,.019,4);
      if(detail)for(let j=0;j<5;j++){
        b.rod(brass,f(u,.567+j*.094,-.326-.021*j),f(u,.567+j*.094,-.202-.021*j),.014,.011,7);
        b.rod(brass,f(u,.479+.0034*(j-2)**2,(j-2)*.106),f(u,.486+.0034*(j-2)**2,(j-2)*.106),.01,.009,6);
      }
    }
    if(detail){
      b.box(f,brass,0,.849,-.256,.387,.077,.011);
      for(let k=0;k<3;k++)b.box(f,0x62492e,0,.834+.016*k,-.248,k===1?.294:.207,.005,.003);
    }
  }
  for(const [u,v,angle] of [[3.67,4.13,.27],[-5.49,.54,-.38],[-6.84,-2.06,-.24],[.27,-4.85,0],[6.53,.77,.65]])bench(...xz(lip(u,0,v)),facing+angle,true);
  for(const [x,z,a] of [[-29,-24.4,3.15],[-51,-25.73,3.55],[-59,-13.2,2.29],[-73.8,22,1.7],[-76,62,2.6],[-96.43,47.78,2.33],[-108,35,2.49],[-114,26.49,2.44],[-64,-70,2.94],[-32,-50,2.62],[7,-38.75,3.14],[43,-26,3.78],[77,1,3.71],[85,101,1.02]])bench(x,z,a,x>-62&&z<0);
  const wood=new T.MeshStandardMaterial({roughness:.72,side:T.DoubleSide,vertexColors:true});
  wood.customProgramCacheKey=()=>'hill-oak';
  wood.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 plank;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplank=position;');
    sh.fragmentShader='varying vec3 plank;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float line=plank.y*643.+sin(plank.x*3.)+sin(plank.z*5.);
      diffuseColor.rgb*=.92+.08*sin(line)+.04*sin(line*1.86)+.049*sin(line*.31);`);
  };
  teak.finish(scene,'Oiled oak · memorial benches',wood);
}

function lamps(scene,ctx,b,g,ground,trees,blockers){
  const lens=new Batch(),lights=[];
  const places=[xz(lip(-7.72,0,8.8)),xz(lip(6.65,0,-3.32)),[-18.19,-40.81],[-36.31,-30.25],[-71.81,-.31],[-73.24,28.73],[-73.89,54.5],[-67.1,81.04],[-55,104],[-87.74,57.45],[-112.76,41.17],[-75.1,-54.84],[-76.25,-82.75],[80.52,109.48],[95.08,88.66],[109.17,67.25],[127.41,49.18],[123,28.39],[83,4.4],[47,-23.55],[22,-39.6],[88,-59.75],[-39,-61.21]];
  for(const [x,z] of places){
    const f=frame(x,ground(x,z),z,.19);blockers.push([x,z,.168]);lights.push(f(0,3.64,0));
    b.post(f,iron,0,0,[[-.1,.155],[.086,.155],[.124,.129],[.19,.132],[.221,.107,brass],[.647,.095],[.691,.128],[.72,.128],[.785,.074],[.93,.063],[3.01,.043],[3.069,.074],[3.125,.058,brass],[3.187,.074],[3.27,.185],[3.317,.185]],10);
    b.post(f,green,0,0,[[3.89,.327],[3.92,.327],[4.095,.109],[4.15,.105],[4.178,.042,brass],[4.226,.062],[4.308,.006]],8);
    lens.post(f,0xffebc1,0,0,[[3.31,.156],[3.895,.272]],8);
    for(let k=0;k<8;k++){
      const a=tau*k/8;
      b.rod(iron,f(.154*cos(a),3.311,.154*sin(a)),f(.274*cos(a),3.9,.274*sin(a)),.014,.015,4);
    }
    b.box(f,green,0,2.885,0,.618,.036,.039);
    for(const side of [-1,1])b.post(f,brass,side*.301,0,[[2.867,.024],[2.915,.025]],6);
  }
  const lampMaterial=new T.MeshLambertMaterial({vertexColors:true,emissive:0xffb953,side:T.DoubleSide});
  lens.finish(scene,'Crown lanterns',lampMaterial,false);
  // Warm pools and diffuse crown shadows are interpolated across the same
  // terrain mesh as the grass and paths. Nothing floats on the inclines.
  const pos=g.attributes.position,shade=new Float32Array(pos.count*2);
  const n=sqrt(pos.count),axis=Array.from({length:n},(_,i)=>pos.getX(i));
  function stamp(x,z,width,channel,amount,k){
    const start=axis.findIndex(a=>a>x-width),top=axis.findIndex(a=>a>z-width);
    for(let j=top;axis[j]<z+width;j++)for(let i=start;axis[i]<x+width;i++){
      const a=2*(i+j*n)+channel,d=(x-axis[i])**2+(z-axis[j])**2;
      shade[a]=min(channel?.66:1,shade[a]+amount*exp(-k*d));
    }
  }
  for(const p of lights)stamp(p.x,p.z,10,0,1,.059);
  for(const [x,z,h] of trees)stamp(x,z,h,1,.433,10/(h*h));
  stamp(SX,SZ,13,0,.18,.017);
  g.setAttribute('shade',new T.BufferAttribute(shade,2));
  const glowMesh=new T.BufferGeometry();
  glowMesh.setAttribute('position',new T.Float32BufferAttribute(lights.flatMap(p=>p.toArray()),3));
  const glow=new T.Points(glowMesh,new T.ShaderMaterial({uniforms:{...ctx.u},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float night;varying float strength;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.29;gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(1240./max(.1,-p.z),12.,248.);strength=(.052+night)*smoothstep(-165.,-12.,p.z);}`,
    fragmentShader:`varying float strength;void main(){float d=length(gl_PointCoord-.5);
      gl_FragColor=vec4(vec3(1.,.433,.077),strength*(.5*exp(-9.*d)+1.4*exp(-90.*d*d)));}`}));
  glow.name='Hill · lamp mist';scene.add(glow);
  for(const [x,z] of [[-25,-30.2],[-12.1,-30.4],[-68.34,-77.68],[-74.48,-33.05],[19,-44.22],[48,-20],[-55,-17.2]]){
    const f=frame(x,ground(x,z),z,facing);blockers.push([x,z,.29]);
    b.post(f,green,0,0,[[-.08,.248],[.06,.262],[.083,.237],[.733,.248],[.748,.256,brass],[.771,.26],[.788,.208],[.937,.208,0x080f0e],[.953,.273],[.977,.273],[1.04,.172],[1.063,.034]],12);
    for(let i=0;i<6;i++)b.post(f,iron,.203*cos(i*tau/6),.203*sin(i*tau/6),[[.765,.034],[.98,.034]],4);
  }
  return ({night})=>{lampMaterial.emissiveIntensity=.225+night*6.21};
}

function picnics(scene,b,ground,clearings,blockers,paths){
  const r=dice(4199),cloth=canvas(512,512,(c,w,h)=>{
    c.fillStyle='#edebe1';c.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=32){
      c.fillStyle='#6a181c94';c.fillRect(i,0,16,h);c.fillRect(0,i,w,16);
      c.fillStyle='#350f163c';c.fillRect(i+18,0,1,h);c.fillRect(0,i+18,w,1);
    }
    for(let i=0;i<512;i+=2){c.fillStyle='#eee3d928';c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)}
    grain(c,w,h,15);
  });
  const pos=[],ids=[],colours=[],uv=[];
  function hamper(f){
    const straw=0xc78a48,leather=0x603424;
    b.box(f,0x814626,0,.152,0,.488,.269,.339);
    for(let j=0;j<8;j++)b.box(f,ink(straw,r(.72,1.14)),0,.046+j*.032,0,.49+j*.004,.021,.352+j*.002);
    for(let j=-5;j<=5;j++)b.box(f,straw,j*.041,.154,0,.013,.28,.37);
    for(const side of [-1,1]){
      b.box(f,leather,.165*side,.163,0,.033,.276,.383);
      b.box(f,brass,.165*side,.222,-.197,.042,.047,.015);
      b.box(f,0xd6a560,.132*side,.302,0,.257,.044,.393);
      b.box(f,leather,.165*side,.325,0,.033,.009,.382);
    }
    let last=f(.254,.22,0);
    for(let i=0;i<=12;i++){
      const p=f(.254*cos(PI*i/12),.302+.264*sin(PI*i/12),0);
      b.rod(i>3&&i<10?leather:straw,last,p,.014,.015);last=p;
    }
    b.rod(straw,last,f(-.254,.22,0),.014);
  }
  const rugs=[[-5.5,15.6,-.43,0xb91c21],[5.9,12.4,.51,0x0c5565],[-16,31,-.32,0xcb6e28],[18,37,.59,0x33706a],[-20,56,.12,0x8d2233],[12,77,1.22,0xdf9038]];
  for(const [k,[u,v,angle,accent]] of rugs.entries()){
    const p=lip(u,0,v),base=frame(p.x,0,p.z,facing+angle);
    clearings.push([p.x,p.z,1.64]);
    const f=(x,y,z)=>{const q=base(x,0,z);q.y=ground(q.x,q.z)+.023+y;return q};
    const colour=ink([0xfffcf6,0x6ee8ff,0xffbe72,0x89fff2,0xff856d,0xffefc4][k]);
    for(let j=0;j<=10;j++)for(let i=0;i<=12;i++){
      const x=(i/12-.5)*2.36,z=(j/10-.5)*1.86,a=pos.length/3;
      const ripple=.007*sin(i*5+j)+.016*r();
      pos.push(...f(x,ripple,z).toArray());uv.push(i/12,j/10);colours.push(...colour.toArray());
      if(i&&j)ids.push(a-14,a-13,a,a-14,a,a-1);
    }
    if(k<2)for(let j=0;j<61;j++)for(const x of [-1.18,1.18]){
      const z=(j/60-.5)*1.84;b.face(j%2?accent:0xeee9db,f(x,.007,z),f(x*1.056,0,z+.004),f(x,.007,z+.019));
    }
    const offset=(u,v)=>(x,y,z)=>f(u+x,y+.011,v+z);
    if(k<4){
      const basket=offset(-.61,.393);hamper(basket);blockers.push([...xz(basket(0,0,0)),.232]);
    }
    const cream=0xf6e6c5;
    b.post(f,accent,.65,.31,[[.012,.081],[.264,.081],[.28,.075,cream],[.32,.054],[.34,.055,brass],[.4,.057,cream]],12);
    for(const x of [.33,.64]){
      b.post(f,cream,x,-.054,[[.013,.047],[.105,.059],[.107,.055,accent],[.094,.052,0x713312]],10);
      b.rod(cream,f(x+.053,.032,-.054),f(x+.058,.084,-.054),.021,.021);
    }
    b.post(f,cream,-.074,.016,[[.024,.133],[.04,.164],[.047,.164]],14);
    for(const [x,z,c] of [[-.09,.085,0xc83019],[-.03,-.012,0x8eae29],[-.163,-.01,0xe58314]])b.post(f,c,x,z,[[.046,.018],[.084,.044],[.12,.025]],8);
    if(k<4){
      b.box(f,accent,-.55,.04,-.38,.44,.046,.306);
      for(const s of [-1,1]){
        b.box(f,cream,-.55+.105*s,.073,-.38,.203,.025,.288);
        for(let j=0;j<11;j++)b.box(f,0xa69176,-.55+.105*s,.087,-.476+j*.017,r(.09,.17),.002,.004);
      }
      b.box(f,brass,-.538,.092,-.416,.009,.002,.293);
    }
    // A companion watches the view from just beyond the blanket.
    paths.push({points:[xz(f(-.79,0,1.24)),xz(f(.36,0,1.22))],count:k===3||k===4?2:1,still:true,spread:0,yaw:facing+angle*.4});
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colours,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();
  add(scene,'Gingham on the banks',g,new T.MeshLambertMaterial({map:cloth,vertexColors:true,side:T.DoubleSide}));
  const pin=lip(7.23,0,13.55),post=frame(pin.x,ground(pin.x,pin.z),pin.z);
  b.post(post,0x9e5932,0,0,[[-.12,.027],[.37,.027],[.376,.064],[.431,.064,0xf0dda6],[.458,.067],[.49,.026]],9);
  return post(0,.42,0);
}

function flights(scene,ctx,anchor){
  // A bowed diamond of ripstop panels and two spars. Tether and swallowtail
  // are evaluated in the same frame as the kite so neither end can detach.
  const sail=new Batch(),tip=new V(0,1.08,0),tail=new V(0,-1.44,.19),o=new V(0,0,.33);
  for(const i of [-1,1]){
    const wing=new V(i*.96,.19,0),corner=new V(i*.76,.19,.069),stripe=tail.clone().lerp(tip,.39);
    sail.face(i<0?0xf33918:0xffbd28,tip,wing,o);
    sail.face(i<0?0xe52518:0xa02239,wing,tail,corner);
    sail.face(0xffebc4,corner,tail,stripe);
    sail.face(i<0?0xe98b0e:0xd72522,corner,stripe,o);
    sail.face(0xffe0a2,wing,corner,o);
    sail.rod(0x633b27,wing,o,.015,.012);sail.rod(0x623428,wing,tip,.009,.009);sail.rod(0x623428,tail,wing,.009,.009);
  }
  sail.rod(0x633b27,tip,o,.013);sail.rod(0x633b27,o,tail,.016);
  const kite=sail.finish(scene,'Kite · silk and bamboo',new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x762506,emissiveIntensity:.31}),false);
  const n=42,g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array((n+1)*6),3).setUsage(T.DynamicDrawUsage),idx=[],tints=[];
  for(let i=0;i<=n;i++){
    const c=ink(i%10<2?0xffb53d:i%10<4?0xfff0c9:0xdd2b20);
    tints.push(...c.toArray(),...c.toArray());if(i)idx.push(2*i-2,2*i-1,2*i,2*i,2*i-1,2*i+1);
  }
  g.setAttribute('position',p);g.setAttribute('color',new T.Float32BufferAttribute(tints,3));g.setIndex(idx);
  const streamer=add(scene,'A ribbon in the wind',g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false,false);
  const tether=new T.BufferGeometry(),line=new T.BufferAttribute(new Float32Array(69),3).setUsage(T.DynamicDrawUsage);tether.setAttribute('position',line);
  const string=new T.Line(tether,new T.LineBasicMaterial({color:0x62412d,transparent:true,opacity:.45,depthWrite:false}));scene.add(string);string.name='Hill · linen twine';
  string.frustumCulled=streamer.frustumCulled=false;
  // Circling swifts: narrow swept tips, forked tails, a quick flutter between
  // longer glides. Each flock traverses an ellipse rather than looping a cut.
  const birds=new Batch(),r=dice(876);
  for(let i=0;i<19;i++){
    const f=frame(r(-11,11),r(-3.5,4),r(-6,6)),size=r(.57,1.07),body=0x242631;
    const a=f(0,0,-.24*size),b=f(0,.02,.22*size);
    for(const s of [-1,1]){
      birds.face(body,a,f(s*.31*size,.12*size,.04),b);
      birds.face(body,a,f(s*.635*size,.04,-.27*size),f(s*.31*size,.12*size,.04));
      birds.face(body,f(0,0,-.02),f(s*.091,0,-.42*size),a);
    }
  }
  const wing=birds.geometry(),birdMaterial=new T.MeshBasicMaterial({color:0x292030,side:T.DoubleSide});
  const flock=add(scene,'The evening flight',wing,birdMaterial,false,false);
  const rest=wing.attributes.position.array.slice(),start=new V(),q=new V(),h=new V();
  return ({time,night,shower})=>{
    const t=time;flock.visible=night<.81;
    flock.position.copy(lip(-21+30*sin(.073*t),33.5+2*cos(.24*t),61+18*cos(.073*t)));
    flock.rotation.y=-facing+1.57+.073*t;
    const pos=wing.attributes.position;
    for(let i=0;i<pos.count;i++){
      const j=floor(i/18),k=i%9;
      if(k===4||k===1||k===5)pos.setY(i,rest[i*3+1]+(k===4?.237:.048)*sin(12*t+j*4)*smooth(-.34,.39,sin(t*1.4+j)));
    }
    pos.needsUpdate=true;
    string.visible=streamer.visible=kite.visible=night<.76&&shower<.51;
    if(!kite.visible)return;
    kite.position.copy(lip(15.3+1.6*sin(t*.76),29.38+.82*cos(t*.84),28.2+.83*sin(t*.37)));
    kite.rotation.set(-.29+.047*cos(t*1.32),-facing-.39,.26+.29*sin(t*1.64),'YXZ');kite.updateMatrix();
    start.copy(tail).applyMatrix4(kite.matrix);
    for(let i=0;i<=n;i++){
      const a=i/n,w=.057+.019*sin(9*a+t);
      q.copy(start);q.x+=a*(1.69+.53*sin(a*11-3*t));q.y-=a*(4.33+.25*cos(a*7-t*2.1));q.z+=a*(.62+.47*sin(a*9-t*2.2));
      p.setXYZ(2*i,q.x-w,q.y,q.z+w);p.setXYZ(2*i+1,q.x+w,q.y,q.z-w);
    }
    p.needsUpdate=true;h.copy(o).applyMatrix4(kite.matrix);
    for(let i=0;i<=22;i++){
      const a=i/22;q.copy(anchor).lerp(h,a);q.y-=sin(PI*a)*(.66+.136*sin(t*2.75));line.setXYZ(i,q.x,q.y,q.z);
    }
    line.needsUpdate=true;
  };
}

export function buildWalk(scene,ctx,data){
  const {g,ground,lightAt}=landform(),net=trails();
  add(scene,'The south slope',g,turf(ctx,net.field));
  const postcard=skyline(scene,ctx);
  evening(scene,ctx);edgeOfTown(scene,ctx,ground,net.edge);
  const trees=groves(ground,net.edge),blocks=[],blockers=[],clearings=[];
  const fixtures=new Batch();
  platform(scene,fixtures,blocks);
  seating(scene,fixtures,ground,blocks);
  const light=lamps(scene,ctx,fixtures,g,ground,trees,blockers);
  const reel=picnics(scene,fixtures,ground,clearings,blockers,net.paths);
  const breezes=flights(scene,ctx,reel);
  fixtures.finish(scene,'Cast iron & Portland stone');
  const grass=meadow(scene,ctx,ground,net.edge,clearings,lightAt);
  const blades=meadow(scene,ctx,ground,net.edge,clearings,lightAt,true);
  const views=[
    {name:'The summit',x:-15.08,z:-23.34,yaw:137.5*deg,pitch:-.074},
    {name:'The climb',x:18.12,z:12.15,yaw:-.762,pitch:.108},
    {name:'Sunset walk',x:25.2,z:-41.99,yaw:-1.89,pitch:.028},
    {name:'Western grove',x:-58.19,z:-17.9,yaw:.99,pitch:.06},
    {name:'Last light',x:-26,z:-21,yaw:-2.07,pitch:.023},
  ];
  // Up the western bend, past the roundel, then take the grass shortcut
  // down to the long diagonal. The points are deliberately two-way.
  const route=[[-70.5,27],[-70.33,8.17],[-68.73,2.91],[-67.2,-4.84],[-64.64,-10.4],[-58.19,-17.9],[-53.39,-21.02],[-48.53,-23.25],[-42.44,-25.63],[-36.44,-27.56],[-28.59,-27.3],[-23.64,-27.16],[SX,SZ],[views[0].x,views[0].z],...net.down];
  const bounds=[-157,-82,155,152];
  for(const path of net.paths){
    path.points=path.points.filter(([x,z])=>x>bounds[0]+1.5&&x<bounds[2]-1.5&&z>bounds[1]+1.5&&z<bounds[3]-1.5);
  }
  return {views,blocks,blockers,trees,paths:net.paths,ground,bounds,
    route,postcard,
    update(state){grass(state);blades(state);light(state);breezes(state)},dispose(){net.field.dispose()}};
}
