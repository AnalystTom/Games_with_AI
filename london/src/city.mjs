// Runtime survey mesh. © OpenStreetMap contributors, ODbL 1.0. Local Cartesian coordinates, metres.
import * as T from 'three';
const PI=Math.PI;
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const rng=s=>()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
export function inverse(x,z){const c=Math.cos(.0548),s=Math.sin(.0548);return [51.5009622-(s*x+c*z)/111257,-.12455+(c*x-s*z)/69435]}
export function inside(x,z,ring){
 let hit=false;
 for(let n=ring.length,i=0,j=n-1;i<n;j=i++){
   let [a,b]=ring[i],[c,d]=ring[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;
 }
 return hit;
}
export function bank(line,z){
 for(let i=1;i<line.length;i++){
   const [x,a]=line[i-1],[y,b]=line[i];if(z<=a&&z>=b)return x+(y-x)*(z-a)/(b-a);
 }
 return line.at(-1)[0];
}
function bounds(ring){let x0=1e8,x1=-1e8,z0=1e8,z1=-1e8;for(let [x,z] of ring){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}return {x0,x1,z0,z1,ring}}
const distanceEdge=(x,z,x0,z0,x1,z1)=>{const a=x1-x0,b=z1-z0,k=clamp(((x-x0)*a+(z-z0)*b)/(a*a+b*b+.00001));return Math.hypot(x-x0-a*k,z-z0-b*k)};
export class District{
 constructor(data){
  this.data=data;this.shapes=[];this.blockers=[];this.grid=new Map();this.roadRows=new Map();
  this.river=data.river;
  // Use the rendered kerb edges, including islands and asymmetric pavements,
  // for the walker's elevation. Only test edges in the local four-metre band.
  for(const area of data.street)for(const ring of area)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   let [x0,z0]=ring[j],[x1,z1]=ring[i];if(z0===z1)continue;
   if(z1<z0){[x0,x1]=[x1,x0];[z0,z1]=[z1,z0]}
   const edge={x0,z0,z1,slope:(x1-x0)/(z1-z0)};
   for(let k=Math.floor(z0/4);k*4<z1;k++){
    if(!this.roadRows.has(k))this.roadRows.set(k,[]);
    this.roadRows.get(k).push(edge);
   }
  }
 }
 block(ring){
  if(!ring?.length)return;
  const obj=bounds(ring),{x0,x1,z0,z1}=obj;this.shapes.push(obj);
  for(let a=Math.floor((x0-1)/25);a<=Math.floor((x1+1)/25);a++)for(let b=Math.floor((z0-1)/25);b<=Math.floor((z1+1)/25);b++){
   let k=512*a+b;if(!this.grid.has(k))this.grid.set(k,[]);this.grid.get(k).push(obj);
  }
 }
 obstacle(x,z,r=.28){
  const list=this.grid.get(512*Math.floor(x/25)+Math.floor(z/25));
  if(list)for(const ob of list){
   if(x<ob.x0-r||x>ob.x1+r||z<ob.z0-r||z>ob.z1+r)continue;
   const p=ob.ring;if(inside(x,z,p))return true;
   for(let i=0,j=p.length-1;i<p.length;j=i++)if(distanceEdge(x,z,...p[i],...p[j])<r)return true;
  }
  const posts=this.nearPosts(x,z);
  for(let i=0;i<posts.length;i++){const b=posts[i];if((x-b[0])**2+(z-b[1])**2<(b[2]+r)**2)return true;}
  return false;
 }
 nearPosts(x,z){return this.blockers}
 valid(x,z,r=.27){
  if(this.extent){const [a,b,c,d]=this.extent;if(x<a+r||x>c-r||z<b+r||z>d-r)return false;}
  else if(z>335||z< -410||x< -312||x>498)return false;
  if(x>=285.02+r&&x<=290.86&&Math.abs(z-60)<10.092-r)return true;
  if(x>=290.75&&x<316.52&&Math.abs(z-60)<1.284-r)return true;
  let a=bank(this.river[0],z),b=bank(this.river[1],z);
  if(x>33.6&&x<322.4&&Math.abs(z)>12.63-r&&Math.abs(z)<13.65+r)return false;
  if(x>a-.68-r&&x<b+.68+r&&Math.abs(z)>12.63-r)return false;
  if(x> -88&&x<59&&z>18&&z<329&&x<a&&x> -80-Math.min(9,z*.04))return false;
  if(this.obstacle(x,z,r))return false;
  return true;
 }
 ground(x,z){
  if(!this.data.origin){
   if(x>284&&x<312.06&&Math.abs(z-60)<10.61)return -7.53+7.53*clamp((x-290.79)/21.21);
   if(x>=34&&x<=322&&Math.abs(z)<8.87)return -.14;
  }
  const edges=this.roadRows.get(Math.floor(z/4));let road=false;
  if(edges)for(const e of edges)if(z>=e.z0&&z<e.z1&&x<e.x0+(z-e.z0)*e.slope)road=!road;
  return road?-.134:0;
 }
 region(x,z){
  if(x>305&&z< -180)return 'London Eye';if(x>306&&z< -24)return 'Queen’s Walk';
  if(x>322)return z>65?'Lambeth':'South Bank';
  if(x>38&&Math.abs(z)<15)return 'Westminster Bridge';if(x>42&&z< -60)return 'Victoria Embankment';
  if(x> -91&&z> -30&&z<37)return 'Bridge Street';if(z>105&&x< -96)return 'Westminster Abbey';
  if(z< -83)return 'Whitehall';return 'Parliament Square';
 }
}
class Batch{
 constructor(){this.pos=[];this.uv=[];this.k=[];this.ids=[];this.rgb=[];this.c=new T.Color()}
 quad(a,b,c,d,tint,uv=[0,0,1,0,1,1,0,1],meta=[0,0,0]){
   let i=this.pos.length/3;this.pos.push(...a,...b,...c,...d);this.ids.push(i,i+1,i+2,i,i+2,i+3);this.uv.push(...uv);this.c.set(tint);
   for(let j=0;j<4;j++){this.k.push(...meta);this.rgb.push(this.c.r,this.c.g,this.c.b)}
 }
 brick(x,y,z,w,h,d,colour,rot=0){
   const u=.5*w*Math.cos(rot),v=.5*w*Math.sin(rot),i=-.5*d*Math.sin(rot),j=.5*d*Math.cos(rot);
   const line=[[x-u-i,z-v-j],[x-u+i,z-v+j],[x+u+i,z+v+j],[x+u-i,z+v-j]];
   let t=line.map(([x,z])=>[x,y+h*.5,z]),b=line.map(([x,z])=>[x,y-h*.5,z]);
   this.quad(...t,colour);for(let k=0;k<4;k++){let q=(k+1)%4;this.quad(b[k],b[q],t[q],t[k],colour)}
 }
 // A single railing bounding sphere otherwise spans the whole Thames and
 // every inland street, including all shadow and reflection passes.
 riverTiles(scene,ctx,material,name,range){
   const bins=new Map();
   for(let i=0;i<this.pos.length;i+=12){
    const key=(this.pos[i]>190?500:0)+Math.floor(this.pos[i+2]/112);
    let b=bins.get(key);if(!b){b=new Batch();bins.set(key,b)}
    const j=b.pos.length/3;
    b.pos.push(...this.pos.slice(i,i+12));b.rgb.push(...this.rgb.slice(i,i+12));
    b.uv.push(...this.uv.slice(i*2/3,i*2/3+8));b.k.push(...this.k.slice(i,i+12));b.ids.push(j,j+1,j+2,j,j+2,j+3);
   }
   for(const [key,b] of bins){
    const mesh=b.mesh(scene,material,name+' · '+key);mesh.geometry.computeBoundingBox();
    (ctx.bankLOD??=[]).push({mesh,range,box:mesh.geometry.boundingBox});
   }
 }
 mesh(scene,material,name,casts=true){
   if(!this.pos.length)return;
   const g=new T.BufferGeometry();for(let [n,a,s] of [['position',this.pos,3],['uv',this.uv,2],['facade',this.k,3],['color',this.rgb,3]])g.setAttribute(n,new T.Float32BufferAttribute(a,s));
   g.setIndex(this.ids);g.computeVertexNormals();g.computeBoundingSphere();let m=new T.Mesh(g,material);m.name=name;m.castShadow=casts;m.receiveShadow=true;scene.add(m);return m;
 }
}
function surface(scene,polys,y,mat,name){
 const pos=[],idx=[];
 for(let poly of polys){
  const shape=poly.map(q=>q.map(([x,z])=>new T.Vector2(x,-z))),base=pos.length/3;
  if(shape[0].length<3)continue;
  const tri=T.ShapeUtils.triangulateShape(shape[0],shape.slice(1));
  for(let ring of shape)for(let a of ring)pos.push(a.x,y,-a.y);
  for(let f of tri)idx.push(base+f[0],base+f[1],base+f[2]);
 }
 const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(pos,3));m.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));m.setIndex(idx);m.computeVertexNormals();
 const obj=new T.Mesh(m,mat);obj.name=name;obj.receiveShadow=true;scene.add(obj);return obj;
}
// Window bays are in facade coordinates, not a grid pasted over the ground plane. Each
// room gets its own recess, sill, sky reflection, interior parallax and occupancy seed.
function windowMaterial(ctx){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const masonry=ctx.tex('paving');masonry.wrapS=masonry.wrapT=T.RepeatWrapping;
 mat.onBeforeCompile=sh=>{
   sh.uniforms.lndNight=ctx.u.night;sh.uniforms.masonry={value:masonry};
   sh.vertexShader=`attribute vec3 facade; varying vec3 opts,loc; varying vec2 floors;\n`+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n opts=facade;floors=uv;loc=position;`);
   sh.fragmentShader=`varying vec3 opts,loc; varying vec2 floors;uniform float lndNight;uniform sampler2D masonry;
    float roll(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 st=floors,unit=fract(st),mid=abs(unit-.5),row=floor(st);float seed=opts.z;
    float which=roll(row+seed*207.);float family=opts.x;float h=opts.y;
    vec3 toCam=cameraPosition-loc;
    bool glasshouse=family>.5&&family<1.5;
    vec2 box=glasshouse?vec2(.476,.427):family<.5?vec2(.278,.327):family<2.5?vec2(.318,.348):vec2(.363,.293);
    vec2 edge=mid-box;
    float size=max(fwidth(st.x),fwidth(st.y));float aa=clamp(size*.632,.002,.14);
    float dx=max(edge.x,edge.y);
    float mask=1.-smoothstep(-aa,aa,dx); float frame=1.-smoothstep(.021-aa,.027+aa,dx);
    vec3 mineral=texture2D(masonry,st*vec2(.37,.91)).rgb;
    float rain=roll(vec2(row.x,seed));diffuseColor.rgb*=.74+1.396*mineral.g+.128*rain;
    vec3 casing=diffuseColor.rgb*(glasshouse?.55:1.16);
    if(family<.5){
      vec2 scaled=st*vec2(10.,46.);scaled.x+=.5*mod(floor(scaled.y),2.);
      float grout=(1.-smoothstep(.0,.064,min(fract(scaled.x),fract(scaled.y))))*(1.-smoothstep(.02,.094,size));
      diffuseColor.rgb*=.816+.328*roll(floor(scaled))+.39*grout;
    }else if(!glasshouse){diffuseColor.rgb*=.86+.14*smoothstep(.0,.014,fract(st.y*6.));}
    float drip=smoothstep(-.02,.055,edge.y)*smoothstep(.15,.01,edge.y)*step(edge.x,.042)*step(.5,unit.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,casing,frame)*(1.-drip*.41);
    float frameLight=step(.5,unit.y)*step(.011,edge.y);
    vec2 par=unit+clamp(vec2(dot(normalize(toCam.xz),normalize(dFdx(loc.xz)+vec2(.00001))),toCam.y/max(.01,length(toCam)))*.109,-.123,.123);
    float blind=step(1.-.828*which*which,par.y);float spec=.72+.32*sin(16.*normalize(toCam).y+seed);
    vec3 pane=mix(vec3(.026,.049,.068),vec3(.132,.206,.259),which*.875)*spec;
    vec3 reflectLight=vec3(.081,.111,.168)*(.6+rain*.66)*(1.-lndNight*.972);
    pane*=.82+.74*blind;pane*=.58+.42*smoothstep(-.003,.076,-max(edge.x,edge.y));
    float strip=min(mid.x-.011,abs(unit.y-.548)-.012);float grid=1.-smoothstep(-aa,aa,strip);
    grid*=1.-smoothstep(.052,.288,size);float occupancy=step(.66-.25*lndNight,which);
    vec3 room=vec3(1.,.562,.213)*(.48+.53*roll(43.+row))*mix(.012,.73,lndNight)*occupancy*(.27+.73*step(.193,par.x));
    totalEmissiveRadiance+=mask*(1.-grid)*(reflectLight+room*(1.-blind*.59));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(pane,casing*(glasshouse?.49:.816),grid),mask);
    if(loc.y<.64)diffuseColor.rgb*=.62;diffuseColor.rgb*=.55+.45*smoothstep(0.,12.,loc.y);
   `);
 };
 return mat;
}
// OSM includes ticketing pontoons and boat restaurants as buildings. Never extrude these into offices.
const omit=new Set([123557148,204068874,367642689,367642699,367642700,367642704,367642706,367642724,315860437,153273222,1133007198,31200563,1549981014,1425352825,1453910402,1453910403,85436708,100674156,256618955]);
const palettes=[[0x934f3a,0x764631,0x79463a,0x985339,0x8e7157],[0x7d858c,0x616e7b,0x99a5a5,0xa9afb2],[0xb6a58b,0xfeeac6,0xe0c8a9,0xc8c4ae,0xd6bea2],[0x938e79,0xc1b69e,0xa99179,0xc5b2a2]];
function skyline(s,ctx,district,artists){
 const local=!!district.data.origin;
 const mat=windowMaterial(ctx),trim=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),cells=new Map();let count=0,windows=0;
 const squares=new Set([54486345,364313092,256497249,1523801173]);
 for(let [id,h,type,line] of district.data.buildings){
  if(omit.has(id)||artists.skylineOmit?.includes(id)||artists.courtOmit?.includes(id)||artists.terracesOmit?.includes(id)||artists.buildSquare&&squares.has(id))continue;
  const {x0,x1,z0,z1}=bounds(line),x=(x1+x0)/2,z=(z0+z1)/2;
  if(!local&&z< -23&&z> -234&&x>331&&x<419)continue;
  if(!local&&z<1300&&z> -699&&x>bank(district.river[0],z)+.35&&x<bank(district.river[1],z)-.35)continue;
  const near=local?Math.hypot(x,z)<321:Math.hypot(x-135,z+40)<577;
  if(near||local)district.block(line);
  const cellsize=near?260:805,cell=`${cellsize}-${Math.floor((x+117)/cellsize)}-${Math.floor(z/cellsize)}`;
  if(!cells.has(cell))cells.set(cell,{face:new Batch(),trim:new Batch(),near});
  const {face,trim:detail}=cells.get(cell);let rand=rng(id),tone=palettes[type],color=tone[Math.floor(rand()*tone.length)],seed=rand(),levels=Math.max(1,Math.round(h/(type===1?3.36:3.91)));
  const outline=line.map(([x,z])=>new T.Vector2(x,-z));let tris=T.ShapeUtils.triangulateShape(outline,[]);
  const roof=rand()>.46?0x535760:0x756d63;
  const shrink=local?1:id===31110737?.086:id===4959489?.56:1;
  const top=line.map(([a,b])=>[x+(a-x)*shrink,h,z+(b-z)*shrink]);
  for(let [a,b,c] of tris)detail.quad(top[a],top[b],top[c],top[c],roof);
  for(let j=0;j<line.length;j++){
    let k=(j+1)%line.length,[a,b]=line[j],[d,e]=line[k];const len=Math.hypot(d-a,e-b);if(len<.1)continue;
    const columns=Math.max(1,Math.round(len/(type===1?1.95:2.763)));windows+=columns*levels;
    face.quad([a,-.17,b],[d,-.17,e],top[k],top[j],color,[0,0,columns,0,columns,levels,0,levels],[type,h,seed]);
    if(near&&len>1.2){
     const u=(a+d)/2,v=(b+e)/2,t=Math.atan2(e-b,d-a);
     detail.brick(u,h-.113,v,len+.3,.47,.53,type===1?0x635e55:0xcabc9d,t);
     if(h>10)detail.brick(u,h/levels+.15,v,len+.238,.35,.357,0xb2a797,t);
     if(len>9&&type!==1){
      for(let i=0;i<Math.ceil(len/11);i++){
       const f=(i+.37)/Math.ceil(len/11),ch=a+f*(d-a),cz=b+f*(e-b);
       detail.brick(ch,h+.68,cz,1.44,1.82,.62,0x8b6851,t);detail.brick(ch,h+1.62,cz,1.61,.16,.75,0xa28c77,t);
      }
     }
    }
  }
  if(x1-x0>10&&z1-z0>8&&shrink===1&&inside(x,z,line))detail.brick(x,h+.753,z,(x1-x0)*.35,1.57,(z1-z0)*.4,roof);
  count++;
 }
 const tiles=[];
 for(let [key,v] of cells){const a=v.face.mesh(s,mat,'Survey • '+key,v.near),b=v.trim.mesh(s,trim,'Roofline • '+key,v.near);if(a)tiles.push([a,b]);}
 ctx.stats={...ctx.stats,buildings:count,bays:windows,tiles:tiles.length};
 return tiles;
}
function quayStone(ctx){
 const tile=ctx.tex('paving');tile.wrapT=tile.wrapS=T.RepeatWrapping;
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{landMap:{value:tile},quayTime:ctx.u.time});
  shader.vertexShader='varying vec3 stonePoint;varying vec2 stoneUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstonePoint=position;stoneUv=uv;');
  shader.fragmentShader=`uniform sampler2D landMap;uniform float quayTime;varying vec3 stonePoint;varying vec2 stoneUv;
   float pebble(vec2 p){vec3 h=fract(p.xyx*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
   `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 st=stoneUv;float y=stonePoint.y;
     vec3 worn=texture2D(landMap,st*.463).rgb;
     float m=texture2D(landMap,st*.186).r;
     vec2 b=st*vec2(1.012,2.36);b.x+=.5*mod(floor(b.y),2.);
     float n=pebble(floor(b));vec2 edge=abs(fract(b)-.5);
     float seam=smoothstep(.447,.499,max(.97*edge.x,edge.y)+.12*(worn.r-.218));
     float gap=1.-smoothstep(.0,.038,.5-edge.y);float rain=pebble(vec2(floor(st.x*4.17),0.));
     float algae=1.-smoothstep(-7.01,-4.8,y+.87*m+.077*rain);
     vec3 colour=mix(vec3(.402,.333,.258),vec3(.061,.081,.032),algae);
     colour*=.526+.29*n+.62*worn.g+.4*m+.058*rain;
     float joint=1.-.25*seam-.23*gap;
     colour*=joint*(.73+.26*smoothstep(-6.,-.43,y));
     colour*=1.-.29*smoothstep(-1.09,-.28,y);
     colour*=.955+.065*sin(st.x*4.93+quayTime*.378+y*.87)+.058*sin(st.x*7.81-y*2.26+quayTime*.62);
     diffuseColor.rgb*=colour;
   `);
 };
 return material;
}
function infrastructure(s,ctx,d){
 const batch=new Batch(),rail=new Batch(),signals=new Batch(),lines=new Batch(),clad=new Batch(),accent=new Batch();
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),metal=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.36,roughness:.43});
 for(let side=0;side<2;side++){
  const pts=d.river[side];
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[c,e]=pts[i],dist=Math.hypot(c-a,e-b),rot=Math.atan2(e-b,c-a);
    const midX=(a+c)/2,midZ=(b+e)/2,sign=side===0?1:-1;
    const dirX=Math.cos(rot),dirZ=Math.sin(rot),riverX=sign*(-dirZ),riverZ=sign*dirX;
    const aligned=(t,out)=>[a+t*dirX+out*riverX,b+t*dirZ+out*riverZ];
    const [x0,z0]=aligned(-.52,.013),[x1,z1]=aligned(dist+.52,.013);
    clad.quad([x0,-11,z0],[x1,-11,z1],[x1,0,z1],[x0,0,z0],0xffffff,[0,-11,dist+1.04,-11,dist+1.04,0,0,0]);
    batch.brick(midX,-.172,midZ,dist+.22,.281,.58,0x978e7f,rot);
    if(b< -865||e>875)continue;
    const freq=Math.max(1,Math.round(dist/(side?8.67:7.95)));
    for(let k=0;k<freq;k++){
      const dst=dist*(k+.5)/freq,[rx,rz]=aligned(dst,.105);
      if(Math.abs(rz)<15.45)continue;
      const historic=!side&&rz>34&&rz<342;
      if(historic){
        batch.brick(rx,-3.89,rz,.726,7.76,.422,0x756754,rot);
        batch.brick(rx,-.62,rz,1.134,.495,.644,0x93866f,rot);
        batch.brick(rx,-6.21,rz,1.15,.633,.672,0x343532,rot);
        for(let j of [-1,1]){
         let [tx,tz]=aligned(dst+j*2.01,.135);
         accent.brick(tx,-.905,tz,.526,.637,.173,0x353331,rot);
         accent.brick(tx,-.557,tz,.74,.112,.267,0x977f69,rot);
        }
      }else{
        const [x,z]=aligned(dst,.222);
        accent.brick(x,-4.61,z,.249,7.482,.407,0x463826,rot);
        for(let h of [-1.554,-4.33,-6.963])accent.brick(x,h,z,.331,.218,.496,0x292e2e,rot);
        if(k%5===1&&dist>16){
          for(let side of [-1,1]){let [x,z]=aligned(dst+2.36+side*.343,.208);accent.brick(x,-3.732,z,.057,8.273,.131,0x49332a,rot)}
          const [lx,lz]=aligned(dst+2.36,.211);
          for(let y=-.08;y> -8.2;y-=.332)accent.brick(lx,y,lz,.717,.047,.086,0x755943,rot);
        }
      }
    }
    if(b< -600||e>590)continue;
    let count=Math.max(1,Math.ceil(dist/2.46));
    for(let t=0;t<count;t++){
      let k=(t+.5)/count,x=a+(c-a)*k,z=b+(e-b)*k,v=dist/count;
      if(Math.abs(z)<14.52||side===0&&z>44&&z<315||side===1&&Math.abs(z-60)<2.491)continue;
      let stone=0x9a9685;
      batch.brick(x,.04,z,v+.016,.23,.81,stone,rot);
      if(!side&&z< -25){batch.brick(x,.592,z,v-.018,1.048,.563,0x8c8580,rot);batch.brick(x,1.143,z,v+.005,.126,.714,0xcbc4af,rot);continue;}
      for(let h of [.205,.833,1.094])rail.brick(x,h,z,v+.024,.062,.066,0x1d2929,rot);
      for(let j=0;j<14;j++){
       const h=(j/14-.5)*v,dx=x+Math.cos(rot)*h,dz=z+Math.sin(rot)*h;
       rail.brick(dx,.635,dz,j===0?.101:.024,j===0?1.196:.93,j===0?.117:.024,0x17232b);
      }
    }
  }
 }
 for(let outer of [[-206,34],[322,508]]){
  let [a,b]=outer,mid=.5*(a+b),w=b-a;
  for(let z of [-3.2,0,3.2])for(let x=a+2;x<b-1.14;x+=5.87)lines.brick(x,-.123,z,2.386,.008,.108,0xd5cbb4);
  for(let side of [-1,1]){
   lines.brick(mid,-.124,6.36*side,w,.008,.172,0xc5beaa);
   for(let z of [8.34,8.55])lines.brick(mid,-.121,z*side,w,.01,.081,0xc28d2b);
  }
 }
 for(let x of [-191,-99,-78,17,345,400]){
  for(let s of [-1,1]){
   lines.brick(x+2.81*s,-.12,4.22*s,.23,.016,8.06,0xece6d7);
   for(let j=0;j<13;j++)lines.brick(x+1.787*s,-.118,j*1.308-7.84,.215,.022,.225,0xe7e4cf);
  }
 }
 // Rain-dark iron enclosure at the foot of the Palace.
 for(let x=-81;x<59;x+=2){
  batch.brick(x,.31,17.936,2.01,.68,.63,0xb8a48a);batch.brick(x,.681,17.936,2.004,.131,.779,0xc6b9a5);
  for(let y of [.827,1.718,1.914])rail.brick(x,y,17.935,2.03,.066,.056,0x21282c);
  for(let j=0;j<13;j++)rail.brick(x-1+j/6.5,1.433,17.937,j?.024:.143,j?1.486:1.751,.043,0x202831);
 }
 // Invisible walk boundaries are always expressed as visible architecture.
 for(let [a,b] of [[34,68],[316,322]])for(let z of [-13.36,13.36])batch.brick((a+b)/2,-1.42,z,b-a+.1,2.53,.4,0x6a655d);
 // The pier's actual gangway starts in the opening cut in the riverside fence.
 for(let j of [-1,1]){
   const z=60+1.595*j,x=bank(d.river[1],z);
   batch.brick(x,.434,z,.175,1.316,.17,0x19272d);
   batch.brick(x,1.08,z,.191,.069,.19,0xd7aa59);
 }
 const blink=new T.MeshBasicMaterial({vertexColors:true});
 clad.mesh(s,quayStone(ctx),'Tidal marks and embankment blocks');accent.riverTiles(s,ctx,metal,'Castings & flood ladders',178);
 batch.mesh(s,mat,'Stone quays');rail.riverTiles(s,ctx,metal,'Thames ironwork',197);lines.mesh(s,mat,'Road markings',false);signals.mesh(s,blink,'Lights',false);
}
export function streets(scene,ctx,district,artists){
 const geo=district.data,tiles=skyline(scene,ctx,district,artists);
 surface(scene,geo.land,0,ctx.paving,'Footways');surface(scene,geo.street,-.137,ctx.road,'Carriageways');
 if(geo.grass.length)surface(scene,geo.grass,.019,ctx.grass,'Lawns');
 const curbs=new Batch();for(let area of geo.street)for(let pts of area)for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const [a,b]=pts[j],[x,z]=pts[i];if(Math.abs(a-100)>990||Math.abs(b)>870)continue;
  curbs.quad([a,-.253,b],[x,-.253,z],[x,.001,z],[a,.001,b],0x8f8e84);
 }
 curbs.mesh(scene,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'Cut stone kerb');
 return tiles;
}
export function buildCity(scene,ctx,geo,artists,ground=scene){
 const district=new District(geo),tiles=streets(ground,ctx,district,artists);
 infrastructure(scene,ctx,district);
 for(const q of [...artists.southBlocks||[],...artists.squareBlocks||[],...artists.courtBlocks||[],...artists.terracesBlocks||[]])district.block(q);
 if(!artists.southBlocks?.length)district.block([[333,-27],[412,-17],[457,-242],[352,-249],[342,-173],[359,-135],[338,-98]]);
 if(!artists.buildBridge){
   const b=new T.Mesh(new T.BoxGeometry(288,1.2,26.8),ctx.paving);b.position.set(178,-.746,0);scene.add(b);
   for(let z of [-11.13,11.13]){let p=new T.Mesh(new T.BoxGeometry(288,.16,4.54),ctx.paving);p.position.set(178,-.08,z);scene.add(p)}
 }
 ctx.stats={...ctx.stats,trees:geo.trees.length};
 return {district,tiles};
}
