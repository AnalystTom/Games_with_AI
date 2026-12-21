// Landscape contours are a union of eroded elliptical shelves. Paths, planted
// areas and masonry reserve ground as they are made; everything else grows wild.
let garden;
function islandHeight(x,z){
 const warp=fb(x*.84+16,z*.84)-.5;
 let y=-.55;
 for(const [cx,cz,rx,rz,h,flat=0] of garden.land){
   let a=(x-cx)/rx,b=(z-cz)/rz,q=sqrt(a*a+b*b);
   if(q>1.3)continue;
   let f=q+warp*min(.138,.36/min(rx,rz))+.032*sin(x*4.1-z*3.4);
   y=max(y,lerp(h,-.235,smooth(flat,1.105,f)));
 }
 return y+(warp*.173+(noise(x*3.5+34,z*3.5)-.5)*.062+(noise(x*8,z*8)-.5)*.029);
}
function ground(x,z,plus=0){return [x,islandHeight(x,z)+plus,z]}
function bank(){
 const moss=mat(K.turf,garden.soil??0x535a2a),sand=mat(K.turf,garden.sand??0x6c6752);
 grid(190,125,(u,v,i,j)=>{
  const x=(u-.5)*14.8+R(-.026,.026),z=(v-.5)*9.8+R(-.026,.026),y=islandHeight(x,z);
  let a=fb(x,z)*.47+.75;
  V([x,y,z],y<.087?sand:moss,a*R(.93,1.05));
 });
}
function reserve(x,z,rx,rz=rx,yaw=0,rect=false){garden.havens.push([x,z,1/rx,1/rz,cos(yaw),sin(yaw),rect])}
function reserved(x,z,margin=0){for(let h of garden.havens){let dx=x-h[0],dz=z-h[1];const a=(abs(dx*h[4]-dz*h[5])-margin)*h[2],b=(abs(dx*h[5]+dz*h[4])-margin)*h[3];if(h[6]?a<1&&b<1:a*a+b*b<1)return true}return false}
function inStone(x,z,y=0){for(let h of garden.boulders){if(h[4]<y)continue;const a=(x-h[0])*h[2],b=(z-h[1])*h[3];if(a*a+b*b<1)return true}return false}
function openAt(x,z,y){return !reserved(x,z)&&!inStone(x,z,y)}
const rocks=[0x928e81,0x797c78,0x9a978a,0x909087,0x707574,0x999180,0x666665,0xbbb4a1];
const sphereCache={};
function ico(d){
 if(sphereCache[d])return sphereCache[d];
 let g=new T.IcosahedronGeometry(1,d),points=[],lookup=new Map(),idx=[];
 const a=g.attributes.position.array;
 for(let i=0;i<a.length;i+=3){let p=[a[i],a[i+1],a[i+2]],key=p.map(o=>round(o*5000)).join(':');if(!lookup.has(key)){lookup.set(key,points.length);points.push(p)}idx.push(lookup.get(key))}
 g.dispose();return sphereCache[d]={points,idx};
}
// Displaced superellipsoids with tilted, sheared strata and planar fractures.
function boulder(p,rx,ry,rz,hue,detail,crag=.8){
 let size=max(rx,ry,rz),d=detail??(size>.76?7:size>.45?5:size>.25?3:size>.115?2:0),{points,idx}=ico(d);
 let m=mat(K.rock,tint(hue??pick(garden.rocks||rocks),R(.91,1.14))),start=batch.n,
   yaw=R(-.5,.5),c=cos(yaw),s=sin(yaw),power=R(.515,.83),tilt=R(-.32,.34),lean=R(-.38,.41),cut=R(.57,.98),phase=R(2,330),layer=R(-.27,.25);
 let rounded=x=>Math.sign(x)*pow(abs(x),power);
 for(let i=0;i<points.length;i++){
  let [a,b,e]=points[i],w=fb(phase+a*1.62+e*.27,b*2.1+e*1.11),r=1+(w-.49)*.765*crag;
  let x=rounded(a)*r,y=rounded(b)*r,z=rounded(e)*r;
  y=min(y,cut-x*tilt-z*layer+.117*(w-.5));x=min(x,.81-y*.18+z*.16);z=max(z,-.94+y*layer);z=min(z,.88+x*.14-y*layer);
  x+=.115*sin(phase+6.72*b)*crag;z+=.064*sin(phase+7.33*b);
  x+=y*lean;z+=layer*y;
  let v1=rx*(c*x-s*z),v2=rz*(s*x+c*z),v3=ry*y+v1*tilt*.44+v2*layer;
  V(offset(p,v1,v3,v2),m,(.84+.19*smooth(-.9,.42,b))*R(.945,1.04)*(.91+.15*w));
 }
 for(let i=0;i<idx.length;i+=3)batch.tri(start+idx[i],start+idx[i+1],start+idx[i+2]);
 if(size>.164&&identity)garden.boulders.push([p[0],p[2],1/(rx*.86),1/(rz*.86),p[1]+ry*.82]);
}
function stoneGroup(x,z,r,h,depth=r*.72,howMany=4,hue){
 const y=max(-.12,islandHeight(x,z));
 const col=hue??pick(garden.rocks||rocks.slice(0,6));
 boulder([x,y+h*.19,z],r,h,depth,col);
 for(let i=0;i<howMany;i++){
  let a=R(0,TAU),rr=R(.18,.56),q=x+r*R(.64,1.02)*cos(a),w=z+depth*R(.67,1.04)*sin(a),b=islandHeight(q,w);
  if(reserved(q,w))continue;
  boulder([q,max(-.14,min(y+h*.25,b+h*.13)),w],r*rr,h*rr*R(.8,1.4),depth*rr,tint(col,R(.76,1.18)));
 }
}
function shoreStones(){
 for(let i=0;i<1100;i++){
  let x=R(-6.1,6.15),z=R(-3.64,3.66),y=islandHeight(x,z),d=rand();
  if(y<-.18||y>.39||d>1-y*1.96||reserved(x,z))continue;
  let r=R(.044,.188)*(d<.187?1.48:.9);if(inStone(x,z,y+.08))r*=.44;
  boulder([x,y-.007,z],r,r*R(.41,.94),r*R(.62,1.06));
 }
 for(let j=0;j<473;j++){
   let x=R(-5.33,5.33),z=R(-3,3),y=islandHeight(x,z);
   if(y<.031||reserved(x,z,.03))continue;
   const slope=hypot(islandHeight(x+.14,z)-y,islandHeight(x,z+.14)-y);
   let r=R(.054,.14)+slope*1.25*R(.25,1.12);
   if(slope>.083&&!reserved(x,z,r*.42)&&!inStone(x,z,y+.22))boulder([x,y-.036,z],r*R(.87,1.4),r*R(.76,1.51),r*R(.56,1.11));
   else if(rand()<.59)boulder([x,y,z],r*.61,r*.4,r*.63,pick(garden.rocks||rocks));
 }
}
// Small signed-distance sculpture, polygonised with marching tetrahedra.
// Eroded limestone ribs below and above each piercing form one continuous rock.
function scholar(x,z,s,yaw=0){
 const L=[[-.18,.32,.035,.49,.56,.39],[.15,.71,0,.39,.69,.29],[-.27,1.17,.02,.29,.74,.25],[-.4,1.69,-.04,.23,.39,.23],[.055,1.26,0,.48,.28,.22],[.34,1.1,.045,.18,.51,.16],[.255,1.73,.01,.13,.47,.12],[-.49,1.95,.02,.125,.37,.092],[.42,.47,-.13,.21,.53,.21],[-.56,.71,.045,.105,.47,.145]];
 const diff=(x,y,z)=>{
   const q=fb(x*3.47-z*1.94,y*4.2+z*2.8)-.53;
   x+=.14*sin(2.1*y)+.16*q;y+=.078*q;
   let a=8;
   for(const [u,v,w,r,h,b] of L){let f=(x-u)/r,g=(y-v)/h,k=(z-w)/b;let d=(sqrt(f*f+g*g+k*k)-1)*r;let p=max(.085-abs(d-a),0);a=min(a,d)-p*p/.34}
   for(const [u,v,r,h] of [[.041,1.04,.185,.268],[-.32,1.64,.128,.12],[-.16,.49,.164,.13],[.39,.67,.072,.096]]){
     a=max(a,(1-hypot((x-u+.21*z)/r,(y-v-.36*z)/h))*r);
   }
   return a+q*.243+(noise(x*13+z*7,y*17-z*11)-.5)*.075;
 };
 const step=.057,W=34,H=46,Zn=21,jump=W*H,points=[],field=[],cache=new Map();
 for(let k=0;k<=Zn;k++)for(let j=0;j<H;j++)for(let i=0;i<W;i++){let p=[(i-17)*step,j*step-.15,(k-10)*step];points.push(p);field.push(diff(...p))}
 // Erosion can leave disconnected flecks above a fin. Keep only material
 // connected to the foot of the stone before extracting the surface.
 const joined=new Set(),frontier=[];
 for(let i=0;i<field.length;i++)if(field[i]<0&&points[i][1]<.14){joined.add(i);frontier.push(i)}
 while(frontier.length){let i=frontier.pop();for(let a of [1,-1,W,-W,jump,-jump]){
   const j=i+a;if(field[j]<0&&!joined.has(j)){frontier.push(j);joined.add(j)}
 }}
 for(let i=0;i<field.length;i++)if(field[i]<0&&!joined.has(i))field[i]=.036;
 frame(ground(x,z,-.085*s),yaw,s,()=>{
   const stone=mat(K.rock,0x929699);
   function edge(i,j){if(i>j)[i,j]=[j,i];let k=i*40000+j;if(cache.has(k))return cache.get(k);let p=mix(points[i],points[j],field[i]/(field[i]-field[j]));let v=V(p,stone,.81+.33*noise(p[0]*7-p[2],p[1]*5.7));cache.set(k,v);return v}
   function tet(a,b,c,d){let l=[],r=[];for(let i of [a,b,c,d])(field[i]<0?l:r).push(i);if(!l.length||!r.length)return;
    if(l.length==2){const [k,j]=l,[o,h]=r;batch.quad(edge(k,o),edge(k,h),edge(j,h),edge(j,o))}
    else{if(l.length===3)[l,r]=[r,l];batch.tri(edge(l[0],r[0]),edge(l[0],r[1]),edge(l[0],r[2]))}}
   for(let k=0;k<Zn;k++)for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){
     let a=k*jump+j*W+i;if(abs(field[a])>.24)continue;
     let b=a+1,c=a+W,d=c+1,e=a+jump,f=e+1,g=e+W,h=g+1;
     tet(a,b,d,h);tet(a,d,c,h);tet(a,c,g,h);tet(a,g,e,h);tet(a,e,f,h);tet(a,f,b,h);
   }
 });reserve(x,z,s*.44,s*.28);
}
const pale=mat(K.stone,0xd2c7ac),granite=mat(K.stone,0x8d9087),limestone=mat(K.stone,0xb5aea0);
// Laid by hand rather than a ramp: transverse joints with irregular chipped lips.
function tread(p,yaw,w,d,h,col,weather=.014){
 frame(p,yaw,1,()=>{
   const m=mat(K.stone,col),a=w*.5,b=d*.5,bevel=min(.024,h*.22),q=min(b*.41,.085);
   let path=[[-a+q,-b],[a-q,-b],[a,-b+q],[a,b-q],[a-q,b],[.11*a,b],[-a+q,b],[-a,b-q],[-a,-b+q]];
   let rings=[[1,-h],[1,-bevel],[1-bevel*1.2,0]].map(([r,y])=>path.map(([x,z])=>[r*x+R(-weather,weather),y+R(-weather,weather)*.42,r*z+R(-weather,weather)]));
   for(let j=0;j<path.length;j++){
    let k=(j+1)%path.length;
    quad(rings[0][j],rings[0][k],rings[1][k],rings[1][j],m);quad(rings[1][j],rings[1][k],rings[2][k],rings[2][j],shade(m,1.095));tri(O,rings[2][k],rings[2][j],m);
   }
 });
}
function stairs(points,n,w=.82,fill=true){
 const sample=t=>curve(points,t);
 for(let i=0;i<n;i++){
   const t=i/n,p=sample(t),q=sample(t+1/n),o=mix(p,q,.5),delta=sub(q,p);
   let yaw=atan2(delta[0],delta[2]),d=hypot(delta[0],delta[2]);let y=lerp(p[1],q[1],.14),top=[o[0],y,o[2]];
   const h=fill?max(.19,min(1.55,y-islandHeight(o[0],o[2])+.24)):.17;
   tread(top,yaw+R(-.024,.024),w*R(.984,1.025),d+.053,h,tint(pick([0xc3b597,0xcbbea1,0xccbda0,0xc0b79e,0xc2baab]),R(.855,.973)));
   reserve(o[0],o[2],w*.598,d*.64,yaw,true);
   if(fill&&h>.32)for(let s of [-1,1]){
     let x=o[0]+s*cos(yaw)*w*.52,z=o[2]-s*sin(yaw)*w*.52;
     if(i%2===0){
       const r=min(.413,.145+.29*h);
       if(garden.shore){
         const q=.172*w*s;
         if(i>0)boulder([x+q*cos(yaw),y-r*1.03,z-q*sin(yaw)],r*.756,r*.91,r,0xb4a78e);
       }else boulder([x,y-r*.73,z],r*.84,r*.96,r,0x9d9685);
     }
   }
 }
}
// A fine top-down raster of the actual stone triangles. Roots can occupy a
// ledge without growing out of thin air or sinking through an overhang.
function topsoil(){
 const N=420,scale=N/14,h=new Float32Array(N*N).fill(-2),v=batch.v,b=batch.ind;
 for(let i=0;i<batch.i;i+=3){
   let ia=b[i]*10,ib=b[i+1]*10,ic=b[i+2]*10;if(v[ia+6]!==K.rock)continue;
   let x=v[ia]*scale+N*.5,y=v[ia+2]*scale+N*.5,h0=v[ia+1];
   let u=(v[ib]-v[ia])*scale,l=(v[ib+2]-v[ia+2])*scale,r=(v[ic]-v[ia])*scale,q=(v[ic+2]-v[ia+2])*scale;
   let det=u*q-r*l;if(abs(det)<.0001)continue;
   let x0=ceil(x+min(0,u,r)),x1=floor(x+max(0,u,r)),y0=ceil(y+min(0,l,q)),y1=floor(y+max(0,l,q));
   for(let j=y0;j<=y1;j++)for(let k=x0;k<=x1;k++){
    let t=((k-x)*q-(j-y)*r)/det,a=((j-y)*u-(k-x)*l)/det;
    if(t>=0&&a>=0&&t+a<=1)h[j*N+k]=max(h[j*N+k],h0+(v[ib+1]-h0)*t+(v[ic+1]-h0)*a);
   }
 }
 return (x,z)=>h[round(z*scale+N*.5)*N+round(x*scale+N*.5)];
}
function shallows(){
 const N=192,data=new Uint8Array(N*N*4);
 const df=new Float32Array(N*N);
 for(let i=0;i<N*N;i++){let x=(i%N)/N*20-10,z=floor(i/N)/N*20-10;df[i]=smooth(-.16,.16,islandHeight(x,z))}
 let small;
 for(let k=0;k<4;k++){
  let r=k<2?3:12,tmp=new Float32Array(N*N);
  for(let i=r;i<N-r;i++)for(let j=r;j<N-r;j++){
    let s=0; for(let b=-r;b<=r;b++)s+=df[i*N+j+(k%2?N:1)*b];tmp[i*N+j]=s/(2*r+1);
  }
  df.set(tmp);if(k===1)small=tmp;
 }
 for(let i=0;i<N*N;i++){data[i*4]=round(255*smooth(.012,.65,df[i]));data[i*4+1]=round(255*small[i]);data[i*4+3]=255}
 let t=new T.DataTexture(data,N,N,T.RGBAFormat,T.UnsignedByteType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
