// Two open staircases to the south-west gallery. The route is interpretive;
// many period details use the same 24-foot pitch as the structural engineers.
// U runs uphill and V to the side. The flattened landing meets the survey
// opening, not the back of a parapet. Colour is carried in the instance data.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';
const {sin,cos,sqrt,hypot,atan2,PI}=Math;
const oak=0x71402a,teak=0xb57a4b,rail=0x7c321d,iron=0x123558,azure=0x247491,
 gold=0xd6a04a,light=0xf5dda3,cherry=0x922327,bronze=0x77552b,antique=0x332e2f;
export function gallery(scene,height,run,stairs){
 const group=new T.Group();group.name='Gallery · grand stairs & draped cords';scene.add(group);
 const paint=new LitSurface({metalness:.081,roughness:.619});
 const metal=new LitSurface({metalness:.438,roughness:.34});
 const box=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,7),ball=new T.SphereGeometry(1,9,6);
 const lists=new Map(),o=new T.Object3D(),matrix=new T.Matrix4();
 function item(key,shape,mat,x,y,z,w,h,d,c,a=0,b=0){
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(b,0,a,'ZXY');o.updateMatrix();
  if(!lists.has(key))lists.set(key,{shape,mat,slots:[]});
  lists.get(key).slots.push([matrix.clone().multiply(o.matrix),new T.Color(c)]);
 }
 const timber=(x,y,z,w,h,d,c,a)=>item('Timber',box,paint,x,y,z,w,h,d,c,a);
 const trim=(x,y,z,w,h,d,c,a)=>item('Gold leaf',box,metal,x,y,z,w,h,d,c,a);
 const rod=(x,y,z,r,l,c,a=0,b=0)=>item('Spindles',pole,metal,x,y,z,r,l,r,c,a,b);
 const orb=(x,y,z,w,h,d,c)=>item('Turnings',ball,metal,x,y,z,w,h,d,c);
 function post(u,y,v,large){
  const r=large?.059:.038;
  rod(u,y+.505,v,r,.987,iron);
  for(const [f,t,k,c] of [[.046,.09,2,azure],[.134,.081,1.53,iron],[.187,.025,1.51,gold],[.844,.027,1.35,gold],[.967,.08,1.56,iron],[1.015,.029,1.61,gold]])rod(u,y+f,v,r*k,t,c);
  if(large){rod(u,y+1.11,v,.072,.14,rail);orb(u,y+1.21,v,.105,.121,.105,gold)}
 }
 function panel(start,y,v,len,rise,n){
  const d=hypot(len,rise),a=atan2(rise,len),du=len/n,dy=rise/n;
  const mid=start+len*.5,h=y+rise*.5;
  for(const [H,w,c] of [[.19,.039,iron],[.824,.035,azure],[.92,.049,iron],[.964,.015,gold]])trim(mid,h+H,v,d+.012,w,.081,c,a);
  timber(mid,h+1.023,v,d+.044,.093,.142,rail,a);
  for(let i=0;i<=n;i++){
    const u=start+i*du,g=y+i*dy;
    if(i%4===0||i===n)post(u,g,v,i===0||!rise&&i===n);
    else {rod(u,g+.518,v,.0155,.894,iron);rod(u,g+.55,v,.038,.064,gold)}
    if(i===n)continue;
    // Two crossed fleurs-de-lis within each panel. Recess the strands by
    // opposite amounts where they pass one another to avoid depth fighting.
    for(const s of [-1,1]){
      const dx=du*.84,dz=dy*.84+s*.485;
      trim(u+du/2,g+dy/2+.502,v+s*.008,hypot(dx,dz),.026,.021,azure,atan2(dz,dx));
    }
    orb(u+du/2,g+dy/2+.502,v,.047,.059,.038,gold);
  }
 }
 for(const {x,z,angle} of stairs){
  matrix.makeRotationY(angle).setPosition(x,0,z);
  const n=44,l=run/n,h=height/n,slant=atan2(height,run),span=hypot(height,run);
  const direct=angle===0?1:-1;
  for(const side of [-1,1]){
   const v=side*1.724;
   timber(-run/2,height/2-.182,v,span+.085,.357,.124,iron,slant);
   trim(-run/2,height/2-.219,v+side*.072,span,.032,.031,gold,slant);
   panel(-run,.018,v,run,height,40);
   if(side===-direct)panel(0,height,v,3.593,0,9);
   // Cast bearers and diagonal knees under the open timber treads.
   for(let i=1;i<5;i++){
    const s=i/4,H=s*height-.149,U=run*(s-1),V=v*.951;
    rod(U,H/2,V,.115,H,azure);rod(U,.13,V,.203,.26,iron);rod(U,.286,V,.176,.092,gold);
    rod(U,H-.12,V,.175,.17,iron);rod(U,H-.253,V,.163,.05,gold);
    for(const j of [-1,1]){
      // The last forward knee meets the horizontal landing rather than
      // the rising stringer. Keep its cap entirely below the carpet.
      const dh=i===4&&j===1?.987:1.06+j*.525;
      trim(U+.528*j,H-1.147+dh*.5,V,hypot(1.05,dh),.097,.106,iron,atan2(dh,1.05*j));
    }
   }
  }
  // Each nosing lies half a rise either side of the smooth walk surface.
  // Fixed-width carpet edging continues vertically over every riser.
  for(let i=0;i<n;i++){
   const u=-run+(i+.5)*l,y=(i+.5)*h;
   timber(u,y-.056,0,l+.024,.103,3.45,i%3?teak:0xab7248);
   timber(u-l/2,y-h*.584,0,.039,h+.017,3.31,oak);
   trim(u-l/2,y-.025,0,.041,.039,3.41,gold);
   timber(u,y-.002,0,l,.022,2.2,i%2?cherry:0x9a2a2c);
   timber(u-l/2-.024,y-h*.54,0,.015,h-.021,2.2,0x691827);
   for(const s of [-1,1]){
    trim(u,y+.011,s*1.034,l,.007,.049,gold);
    trim(u,y+.012,s*.968,l,.006,.014,light);
    trim(u-l*.5-.033,y-h*.502,s*1.034,.012,h-.01,.047,gold);
   }
   if(i%2===0){
     for(const v of [-1.19,1.19])trim(u,y-.081,v,.13,.031,.128,bronze);
   }
  }
  timber(1.8,height-.089,0,3.6,.175,4.049,oak);
  for(let i=0;i<18;i++)timber(.1+i*.2,height-.027,0,.196,.055,4.043,i%4===0?0xbc8655:teak);
  for(const s of [-1,1]){
    rod(3.439,height*.5,s*1.605,.119,height,iron);
    for(let i=0;i<3;i++)rod(3.439,[.152,.343,height-.274][i],s*1.605,.19,i===1?.09:.271,i===1?gold:azure);
  }
  timber(1.76,height+.015,0,3.51,.018,2.19,cherry);
  timber(1.79,height+.027,direct*1.088,2.22,.014,1.856,cherry);
  trim(1.44,height+.028,-direct*1.04,2.91,.018,.057,gold);
  trim(2.868,height+.04,direct*.457,.06,.011,3.028,gold);
  trim(.341,height+.033,direct*1.039,.696,.017,.05,gold);
  trim(.711,height+.038,direct*1.519,.047,.018,.951,gold);
  const inner=matrix.clone();matrix.multiply(new T.Matrix4().makeTranslation(3.535,0,0)).multiply(new T.Matrix4().makeRotationY(-PI/2));
  panel(-1.71,height,0,3.423,0,9);matrix.copy(inner);
 }
 // Short stanchions stand just across the out-of-bounds edge, so the path
 // remains the full width of the gallery where its two arms meet.
 function cord(x,z,X,Z,y=0){
  const L=hypot(X-x,Z-z),n=Math.ceil(L/3.81),span=L/n;
  matrix.makeRotationY(atan2(z-Z,X-x)).setPosition(x,y,z);
  for(let i=0;i<=n;i++){
   const u=i*span;
   rod(u,.038,0,.19,.076,iron);rod(u,.103,0,.105,.059,gold);
   rod(u,.465,0,.032,.691,bronze);rod(u,.825,0,.058,.065,gold);orb(u,.94,0,.084,.113,.084,gold);
   if(i===n)continue;
   for(let j=0;j<9;j++){
    const a=j/9,b=(j+1)/9,h=.809-.968*a*(1-a),f=.809-.968*b*(1-b);
    const len=hypot(span/9,f-h);
    timber(u+(j+.5)*span/9,(h+f)/2,0,len+.005,.047,.047,0x872432,atan2(f-h,span/9));
   }
  }
 }
 cord(-76.64,-10.65,-76.64,10.65);cord(76.64,-10.65,76.64,10.65);cord(-10.74,-58.82,10.74,-58.82);
 cord(-73.61,11.04,-73.61,15.86,height);cord(-73.61,15.86,-15.86,15.86,height);
 cord(-15.86,15.86,-15.86,54.68,height);cord(-15.86,54.68,-11.03,54.68,height);
 for(const [name,{shape,mat,slots}] of lists){
   const mesh=new T.InstancedMesh(shape,mat,slots.length);mesh.name='Promenade · '+name;
   slots.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
   mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
 }
}
