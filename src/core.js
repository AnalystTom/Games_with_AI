// Five Gardens on Water — geometry workshop. Units are metres, Y is up.
'use strict';
const T = THREE;
const {sin,cos,abs,sqrt,pow,exp,min,max,floor,ceil,round,hypot,atan2,acos,PI}=Math, TAU=2*PI;
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>max(a,min(b,x));
function ease(x){x=clamp(x);return x*x*(3-2*x)}
const smooth=(a,b,x)=>ease((x-a)/(b-a));
let seed=123;
function rand(){let t=seed+=0x6D2B79F5; t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
const R=(l=0,h=1)=>lerp(l,h,rand()), pick=a=>a[floor(rand()*a.length)], sign=()=>rand()<.5?-1:1;
function hash(x,y){let n=Math.imul(x,1597334677)^Math.imul(y,3812015801); n=Math.imul(n^(n>>>16),2246822519); n=Math.imul(n^(n>>>13),3266489917);return ((n^n>>>16)>>>0)*2.3283064365386963e-10}
function noise(x,y,mask=-1){const i=floor(x),j=floor(y),u=ease(x-i),v=ease(y-j);return lerp(lerp(hash(i&mask,j&mask),hash((i+1)&mask,j&mask),u),lerp(hash(i&mask,(j+1)&mask),hash((i+1)&mask,(j+1)&mask),u),v)}
const fb=(x,y)=>noise(x,y)*.55+noise(2.13*x-1.3,2.13*y+2.2)*.28+noise(4.2*x,4.2*y)*.17;
const add=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]], sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]],mul=(p,a)=>[p[0]*a,p[1]*a,p[2]*a],
 madd=(p,q,a)=>[p[0]+a*q[0],p[1]+a*q[1],p[2]+a*q[2]],mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)],
 dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 len=p=>sqrt(dot(p,p)),unit=p=>mul(p,1/(len(p)||1)),UP=[0,1,0],X=[1,0,0],Z=[0,0,1],O=[0,0,0],
 polar=(t,r=1,y=0)=>[r*cos(t),y,r*sin(t)], offset=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z],rgb=h=>typeof h==='number'?[(h>>16)/255,(h>>8&255)/255,(h&255)/255]:h,
 tint=(h,v=1)=>mul(rgb(h),v),blend=(h,g,t)=>mix(rgb(h),rgb(g),t),hex=h=>new T.Vector3(...rgb(h));
function circle(p,r,t,y=0){return offset(p,r*cos(t),y,r*sin(t))}
function disk(){let a=R(0,TAU),r=sqrt(rand());return [r*cos(a),r*sin(a)]}
function curve(points,t){const n=points.length-1,x=clamp(t)*n,i=min(n-1,floor(x)),u=x-i,a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(i+2,n)];const q=u*u,r=q*u;return add(add(mul(a,-.5*u+q-.5*r),mul(b,1-2.5*q+1.5*r)),add(mul(c,.5*u+2*q-1.5*r),mul(d,-.5*q+.5*r)))}
// One indexed mesh for all stationary surfaces. Each vertex carries its own
// pigment, material, local U,V coordinates and a surface-specific parameter.
const K={solid:0,rock:1,turf:2,stone:3,bark:4,leaf:5,bloom:6,needle:7,grass:8,tile:9,lacquer:10,brass:11,paper:12,light:13,pad:14,lotus:15,flower:16,bird:17,fish:18,reeds:19,waterfall:20,porcelain:21,twig:22,willow:23,flag:24,wood:25,evergreen:26,linen:27,fire:28,wick:29,glaze:30,straw:31,birch:32,fan:33};
const mat=(k,c,s=0)=>[...rgb(c),k,s], shade=(m,v)=>[m[0]*v,m[1]*v,m[2]*v,m[3],m[4]];
class Batch {
  constructor(n=4096){this.n=0;this.i=0;this.v=new Float32Array(n*10);this.ind=new Uint32Array(n*4)}
  vertex(x,y,z,m,d=1,u=0,v=0,w=m[4]){
    if(!Number.isFinite(x+y+z+d+u+v+w))throw Error(`invalid vertex ${[x,y,z,d,u,v,w,m]}`);
    let a=this.v,i=this.n*10;
    if(i===a.length){this.v=new Float32Array(a.length*2);this.v.set(a);a=this.v}
    a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=m[0]*d;a[i+4]=m[1]*d;a[i+5]=m[2]*d;a[i+6]=m[3];a[i+7]=u;a[i+8]=v;a[i+9]=w;
    return this.n++;
  }
  tri(a,b,c){if(this.i+3>this.ind.length){let ar=new Uint32Array(this.ind.length*2);ar.set(this.ind);this.ind=ar}this.ind[this.i++]=a;this.ind[this.i++]=b;this.ind[this.i++]=c}
  quad(a,b,c,d){this.tri(a,b,d);this.tri(b,c,d)}
  finish(){
    let g=new T.BufferGeometry(),arr=new T.InterleavedBuffer(this.v.slice(0,this.n*10),10);
    for(let [name,num,start] of [['position',3,0],['pigment',4,3],['data',3,7]])g.setAttribute(name,new T.InterleavedBufferAttribute(arr,num,start));
    g.setIndex(new T.BufferAttribute(this.ind.slice(0,this.i),1));g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
}
let batch, origin=O,axisX=X,axisY=UP,axisZ=Z,identity=true;
function world(p){return identity?p:[origin[0]+axisX[0]*p[0]+axisY[0]*p[1]+axisZ[0]*p[2],origin[1]+axisX[1]*p[0]+axisY[1]*p[1]+axisZ[1]*p[2],origin[2]+axisX[2]*p[0]+axisY[2]*p[1]+axisZ[2]*p[2]]}
function V(p,m,d=1,u=0,v=0,w){let q=world(p);return batch.vertex(q[0],q[1],q[2],m,d,u,v,w)}
function basis(o,x,y,z,fn){let old=[origin,axisX,axisY,axisZ,identity];const rotate=p=>add(add(mul(axisX,p[0]),mul(axisY,p[1])),mul(axisZ,p[2]));[origin,axisX,axisY,axisZ,identity]=[world(o),rotate(x),rotate(y),rotate(z),false];fn();[origin,axisX,axisY,axisZ,identity]=old}
function frame(p,yaw,s,fn){if(!Array.isArray(s))s=[s,s,s];basis(p,polar(-yaw,s[0]),[0,s[1],0],polar(PI/2-yaw,s[2]),fn)}
function build(fn,n){let prev=[batch,origin,axisX,axisY,axisZ,identity];batch=new Batch(n);origin=O;axisX=X;axisY=UP;axisZ=Z;identity=true;fn();const g=batch.finish();[batch,origin,axisX,axisY,axisZ,identity]=prev;return g}
function tri(a,b,c,m){batch.tri(V(a,m),V(b,m),V(c,m))}
function quad(a,b,c,d,m){batch.quad(V(a,m,1,0,0),V(b,m,1,1,0),V(c,m,1,1,1),V(d,m,1,0,1))}
function grid(nx,ny,fn){let start=batch.n;for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){fn(x/nx,y/ny,x,y);if(x&&y){let i=start+x+y*(nx+1);batch.quad(i-nx-2,i-nx-1,i,i-1)}}}
function box(p,s,m){let [x,y,z]=mul(s,.5),a=offset(p,-x,-y,-z),b=offset(p,x,-y,-z),c=offset(p,x,-y,z),d=offset(p,-x,-y,z),e=offset(p,-x,y,-z),f=offset(p,x,y,-z),g=offset(p,x,y,z),h=offset(p,-x,y,z);quad(a,b,c,d,m);quad(h,g,f,e,m);quad(a,e,f,b,m);quad(c,g,h,d,m);quad(d,h,e,a,m);quad(b,f,g,c,m)}
function beam(a,b,width,height,m){const x=unit(sub(b,a)),z=unit(cross(x,abs(x[1])>.998?Z:UP)),y=cross(z,x);basis(mix(a,b,.5),x,y,z,()=>box(O,[len(sub(b,a)),height,width],m))}
function cylinder(a,b,r,r2,m,n=9,caps=true){
  let dir=unit(sub(b,a)),u=unit(cross(dir,abs(dir[1])>.93?Z:UP)),v=cross(dir,u),start=batch.n;
  for(let j=0;j<n;j++){
    let t=j*TAU/n,q=add(mul(u,cos(t)),mul(v,sin(t)));V(madd(a,q,r),m,1,j/n,0);V(madd(b,q,r2),m,1,j/n,1);let k=start+j*2,l=start+((j+1)%n)*2;batch.quad(k,l,l+1,k+1);
  }
  if(caps){let i=batch.n;for(let j=0;j<n;j++){let t=j*TAU/n,q=add(mul(u,cos(t)),mul(v,sin(t)));V(madd(a,q,r),m);V(madd(b,q,r2),m);if(j>=2){batch.tri(i,i+j*2,i+j*2-2);batch.tri(i+1,i+j*2-1,i+j*2+1)}}}
}
const post=(x,y,z,r,h,m,n=10,r2=r)=>cylinder([x,y,z],[x,y+h,z],r,r2,m,n);
function pipe(points,radii,m,n=7,steps=0,flute=0){
  const N=steps||points.length-1;let u=0,dist=0,prev;
  for(let j=0;j<=N;j++){
    let f=j/N,p=steps?curve(points,f):points[j],dir=steps?unit(sub(curve(points,f+.001),curve(points,f-.001))):unit(sub(points[min(j+1,N)],points[max(j-1,0)]));
    if(j===0)u=abs(dir[1])>.94?Z:UP;
    let v=unit(cross(dir,u));u=cross(v,dir);
    if(prev)dist+=len(sub(p,prev));prev=p;
    let r=typeof radii==='number'?radii:typeof radii==='function'?radii(f):lerp(radii[0],radii[1],f);
    for(let k=0;k<n;k++){
      let t=k*TAU/n,d=flute?1+flute*(sin(5*t+dist*2.7)+.6*cos(3*t-dist*2)+.4*sin(t*8+dist*2)):1;
      let q=madd(madd(p,u,r*d*cos(t)),v,r*d*sin(t));let i=V(q,m,1+(d-1)*.6,k/n,dist);
      if(j){let l=k===n-1?i-k:i+1;batch.quad(i-n,l-n,l,i)}
    }
  }
}
function ell(p,r,m,n=9,h=6){if(typeof r==='number')r=[r,r,r];let i=batch.n;for(let j=0;j<=h;j++){
  const b=PI*(j/h-.5);for(let k=0;k<n;k++){const t=k*TAU/n;let f=V(offset(p,r[0]*cos(t)*cos(b),r[1]*sin(b),r[2]*sin(t)*cos(b)),m,1,k/n,j/h);if(j){let l=k===n-1?f-k:f+1;batch.quad(f-n,f,l,l-n)}}}}
function ring(c,r,th,m,n=36,axis=UP,span=TAU){let a=unit(cross(axis,abs(axis[1])>.9?Z:UP)),b=unit(cross(axis,a)),pts=[];for(let j=0;j<=n;j++){let t=j*span/n;pts.push(madd(madd(c,a,r*cos(t)),b,r*sin(t)))}pipe(pts,th,m,7)}
function polygon(c,r,n,yaw=0){return Array.from({length:n},(_,i)=>circle(c,r,TAU*i/n+yaw))}
function slab(c,r,n,h,m,yaw=0,r2=r){const lo=polygon(c,r,n,yaw),hi=polygon(offset(c,0,h),r2,n,yaw);for(let i=0;i<n;i++){let j=(i+1)%n;quad(lo[i],hi[i],hi[j],lo[j],m);if(i>1){tri(lo[0],lo[i-1],lo[i],m);tri(hi[0],hi[i],hi[i-1],m)}}}
const vec=p=>new T.Vector3(...p);
// A seamless noise atlas for rippling light, stone grain, mist, bark and water.
function atlas(){
  const N=512,src=new Uint8Array(N*N*4),height=new Float32Array(N*N);
  seed=435;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    let i=y*N+x,q=0,u=x/N,v=y/N;
    for(let f=4,a=.51;f<=256;f*=2,a*=.535)q+=a*noise(u*f,v*f,f-1);
    height[i]=.6*noise(16*u,16*v,15)+.22*noise(u*32+6,v*32,31)+.12*noise(64*u,v*64,63)+.06*noise(128*u,v*128,127);
    src[4*i]=round(clamp(.5+(q-.53)*1.75)*255);
    src[4*i+1]=round(255*rand());
  }
  function H(x,y){return height[(y&511)*N+(x&511)]}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    let i=(y*N+x)*4;src[i+2]=round(255*clamp(.5+9*(H(x+1,y)-H(x-1,y))));src[i+3]=round(255*clamp(.5+9*(H(x,y+1)-H(x,y-1))));
  }
  let t=new T.DataTexture(src,N,N,T.RGBAFormat,T.UnsignedByteType);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
