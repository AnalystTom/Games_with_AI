import * as T from 'three';

// A little joiner's shop. Each frame has its own horizontal right / outward
// axes; vertical coordinates are always measured from the street. Vertices go
// straight into indexed chunks, never one Object3D per component.
export const PI = Math.PI, TAU = 2*PI;
export function dice(seed) {
  return (lo=0,hi=1) => {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    return lo+(hi-lo)*seed/4294967296;
  };
}
export const choose = (r,p) => p[Math.floor(r()*p.length)];
const col = new T.Color();
export function shade(c,k) { return col.set(c).multiplyScalar(k).getHex(); }
const length = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const defaultUV = [0,0,1,0,1,1,0,1];
export function workshop(scene,materials) {
  let batch = new Map();
  const lamps=[],stalls=[];
  const root = new T.Group(); root.name='London Bridge · c.1630'; scene.add(root);
  function flush(name,target=root) {
    for (const [id,b] of batch) {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
      g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));
      g.setIndex(b.i); g.computeVertexNormals(); g.computeBoundingSphere();
      const mesh=new T.Mesh(g,materials[id]);
      mesh.name=`${name} · ${id}`;
      mesh.castShadow = !materials[id].userData.decal;
      mesh.receiveShadow = true;
      target.add(mesh);
    }
    batch = new Map();
  }
  function frame(x0=0,z0=0,a=0,light=1) {
    const cs=Math.cos(a), sn=Math.sin(a);
    const sub=(x,z,ang=0,k=1) => frame(x0+x*cs+z*sn,z0+z*cs-x*sn,a+ang,light*k);
    const world=(x,z) => [x0+x*cs+z*sn,z0+z*cs-x*sn];
    function q(id,c,p,uv,occlusion) {
      let b=batch.get(id);
      if(!b) { b={p:[],c:[],u:[],i:[],unit:materials[id].userData.unit}; batch.set(id,b); }
      const l=b.p.length/3;
      b.i.push(l,l+1,l+2);
      if(p.length===4) b.i.push(l+2,l+3,l);
      col.set(c).multiplyScalar(light);
      let sx=1,sy=1;
      if (!uv && b.unit) {
        sx=length(p[0],p[1])/b.unit[0]; sy=length(p[0],p[p.length-1])/b.unit[1];
        if(id==='wood' && sy>sx) uv=[0,0,0,sx,sy,sx,sy,0];
      }
      for(let j=0;j<p.length;j++) {
        const [x,y,z]=p[j], k=occlusion?occlusion[j]:1;
        b.p.push(x0+x*cs+z*sn,y,z0+z*cs-x*sn);
        b.c.push(col.r*k,col.g*k,col.b*k);
        b.u.push(uv?uv[2*j]:defaultUV[2*j]*sx,uv?uv[2*j+1]:defaultUV[2*j+1]*sy);
      }
    }
    // mask: street-facing face, rear, left, right, top, soffit.
    function box(m,c,x,y,z,w,h,d,mask=63) {
      const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,n=z+d/2,f=z-d/2;
      const A=[l,b,n],B=[r,b,n],C=[r,t,n],D=[l,t,n], E=[l,b,f],F=[r,b,f],G=[r,t,f],H=[l,t,f];
      if(mask&1) q(m,c,[A,B,C,D]); if(mask&2) q(m,c,[F,E,H,G]);
      if(mask&4) q(m,c,[E,A,D,H]); if(mask&8) q(m,c,[B,F,G,C]);
      if(mask&16) q(m,c,[D,C,G,H]); if(mask&32) q(m,c,[B,A,E,F],null,[.66,.66,.57,.57]);
    }
    function front(m,c,x,y,z,w,h,uv,occ) {
      const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2;
      q(m,c,[[l,b,z],[r,b,z],[r,t,z],[l,t,z]],uv,occ);
    }
    // Extrude a quadrilateral in the local facade plane along its normal.
    function slab(m,c,z,d,p,mask=63) {
      const n=p.map(([x,y])=>[x,y,z+d/2]),f=p.map(([x,y])=>[x,y,z-d/2]);
      if(mask&1) q(m,c,n); if(mask&2) q(m,c,[f[1],f[0],f[3],f[2]]);
      for(let i=0;i<4;i++) if(mask&(4<<i)) {const j=(i+1)%4; q(m,c,[n[i],f[i],f[j],n[j]]);}
    }
    function brace(m,c,z,d,x,y,X,Y,w,mask=63) {
      const k=.5*w/Math.hypot(X-x,Y-y),u=(y-Y)*k,v=(X-x)*k;
      slab(m,c,z,d,[[x-u,y-v],[X-u,Y-v],[X+u,Y+v],[x+u,y+v]],mask);
    }
    // The profile is [radius, absolute height]. Optional horizontal squashing
    // is useful for oval baskets, necks of bottles, and roof lanterns.
    function lathe(m,c,x,z,profile,N=8,ratio=1,cap=true,angle=0) {
      let prev;
      for(let j=0;j<=N;j++) {
        const u=Math.sin(j*TAU/N+angle),v=Math.cos(j*TAU/N+angle)*ratio;
        const p=profile.map(([r,y])=>[x+u*r,y,z+v*r]);
        if(j) {
          for(let i=1;i<p.length;i++) {
            const b=i-1;
            if(profile[i][0]===0) q(m,c,[prev[b],p[b],p[i]]);
            else q(m,c,[prev[b],p[b],p[i],prev[i]]);
          }
          const t=p.length-1;
          if(cap && profile[t][0]>0) q(m,c,[prev[t],p[t],[x,profile[t][1],z]]);
        }
        prev=p;
      }
    }
    function disc(m,c,x,y,z,r,n=16,uv) {
      const [u0,v0,u1,v1]=uv||[0,0,1,1],cu=(u0+u1)/2,cv=(v0+v1)/2;
      let px=1,py=0;
      for(let i=1;i<=n;i++) {
        const dx=Math.cos(i*TAU/n),dy=Math.sin(i*TAU/n);
        q(m,c,[[x,y,z],[x+r*px,y+r*py,z],[x+r*dx,y+r*dy,z]],
          [cu,cv,cu+(u1-cu)*px,cv+(v1-cv)*py,cu+(u1-cu)*dx,cv+(v1-cv)*dy]);
        px=dx;py=dy;
      }
    }
    const lamp=(x,y,z)=>{const [X,Z]=world(x,z);lamps.push([X,y,Z]);};
    const keeper=(x,z)=>stalls.push([...world(x,z),a]);
    return {q,front,box,sub,world,slab,brace,lathe,disc,lamp,keeper};
  }
  return {frame,root,flush,lamps,stalls};
}
