import * as T from 'three';
import {LitMatte} from './pbr.mjs';

// CROWN • Victoria Embankment, looking upstream from Hungerford.
// Plan survey © OpenStreetMap contributors, ODbL 1.0, Geofabrik Greater London,
// 17 Dec 2026. See tools/courtSurvey.py. Several entire blocks here are OSM
// relations (absent from the borough's simple-way extrusion pass). Elevations,
// roofs, interiors and ornament are interpretations, not surveyed heights.
const {sin,cos,PI,hypot,round,max,atan2}=Math, tau=PI*2;
const plan=(x,z,a,p)=>p.map(([u,v])=>[x+u*cos(a)-v*sin(a),z+u*sin(a)+v*cos(a)]);
const rect=(x,z,w,d)=>[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]];
const oval=(x,z,r,n=8,a=PI/n)=>Array.from({length:n},(_,i)=>[x+cos(a+i*tau/n)*r,z+sin(a+i*tau/n)*r]);
const scale=(p,x,z,s)=>p.map(([u,v])=>[x+(u-x)*s,z+(v-z)*s]);
const length=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const W=0xffffff, limestone=0xeee9e0, shadow=0xafa397, ledge=0xe9dfd0, dark=0x383941, bronze=0x534c40, brass=0xd8b57a, zinc=0x858788;
// Positive local X follows the garden to the north; local +Z faces the river.
const courtAngle=atan2(-.9806,.196),toBank=p=>plan(13.08,-440.56,courtAngle,p);
const whitehall=[[0,0],[23.4,.1],[23.4,-5],[31.8,-5],[31.8,.1],[39.5,.1],[39.5,-5],[44.4,-5],[44.4,-7.1],[64.7,-7.1],[64.7,.2],[72.6,.2],[72.6,-7.2],[80.8,-7.2],[80.8,.2],[89.4,.2],[89.5,-7.1],[110.25,-7],[110.2,-22.7],[103.1,-22.7],[103.2,-31.6],[110,-31.7],[110,-45.8],[-.3,-45.5],[-.3,-35.4],[-1.8,-34.4],[-1.9,-18.6],[-.2,-17]]; // R5485985
const club=[[111.2,.2],[168.4,.1],[169.5,-5.2],[167.9,-7.3],[168.9,-8],[166.8,-10.8],[164.8,-9.3],[140.2,-42.5],[141.7,-43.6],[133.7,-47.8],[132.9,-45.6],[110,-45.5],[110.2,-16.8],[113,-16.1],[113,-12.3],[110.25,-12.3],[110.25,-7],[111.2,-7]];
const owo=[[-163.1,-508.3],[-161.7,-509.6],[-33.9,-571.6],[-29.6,-570.4],[-26,-565.6],[-46.8,-467.9],[-79.3,-457.6],[-78.5,-455.2],[-106.7,-446.1],[-107.5,-448],[-136.5,-438],[-139.6,-439.6],[-143.3,-452],[-141.5,-452.4],[-146,-466.2],[-147.6,-465.8],[-151.2,-477.7],[-149.9,-478.2],[-154.3,-491.7],[-157.3,-490.5]]; // R78616
const hotel=[[-54.7,-583.5],[-62.7,-601],[-74.2,-612.4],[-68.6,-621.2],[-60.7,-649.7],[-56,-652.1],[25,-633.3],[27.8,-630.7],[27.9,-626.1],[25.5,-622.3],[-44.6,-588.5],[-46,-586.4]]; // R5485995
const ministry=[[-31.6,-418.8],[4.9,-416],[-8.8,-255.4],[-32.2,-256.8],[-32.2,-252.6],[-49,-252.4],[-49.1,-256.9],[-71.7,-255.5],[-84.3,-416.1],[-48.3,-418.9],[-48.5,-423.1],[-31.6,-423.3]];
const curtis=[[-9.8,-177.9],[-9.8,-188],[-7.3,-188],[-7.3,-214],[-9.3,-214],[-9.3,-222.3],[12.4,-222.3],[12.4,-223.9],[15.9,-223.9],[15.9,-177.9]];
const foyer=[[15.9,-214.1],[17.3,-217],[20.4,-218.8],[22.3,-218.8],[25.5,-217],[26.7,-214.3],[26.3,-186.1],[25,-183.3],[22,-181.7],[18.6,-182.4],[15.9,-186.2]];
const north=[[-36.5,-162.6],[20.7,-162],[20.6,-122.6],[19.2,-122.6],[19.2,-116.2],[17.9,-114.6],[2.8,-114.7],[2.8,-116],[-1.1,-116],[-1.2,-114.9],[-11.5,-114.8],[-11.6,-116.3],[-15.4,-116.2],[-15.4,-114.9],[-23.3,-115],[-23.2,-116.4],[-37,-116.4],[-36.9,-124.9],[-39.7,-124.9],[-39.6,-131.2],[-36.8,-131.2],[-36.7,-143.7],[-39.2,-143.7],[-39,-150.4],[-36.7,-150.3]]; // R78294
const south=[[-27.6,-103.5],[14.8,-103.7],[14.7,-82.5],[17.8,-82.6],[18,-75.2],[-.5,-74.6],[-13.3,-73],[-13.4,-81.5],[-1.2,-81.6],[-1.2,-93.9],[-24,-93.7],[-24,-91.3],[-27.4,-91.3]];
const annex=[[20.7,-155.7],[25.8,-155.7],[25.9,-166.7],[13.7,-166.8],[13.7,-162],[20.7,-162]];
const lodge=[[14.8,-103.7],[20.1,-103.6],[19.9,-96.3],[14.7,-96.5]];
const steps=[[7.43,-406.69],[9.59,-405.62],[10.81,-402.95],[10.52,-399.29],[12.24,-398.75],[13.74,-395.96],[13.57,-393.09],[6.23,-393.69]];
const ciel=oval(-107.57,-496.08,7.05,20);
export const courtOmit=[369231406,30656117,31117060,139806330,114715673,1487538304,1362604721,1457455332];
export const courtBlocks=[toBank(whitehall),toBank(club),owo,hotel,ministry,curtis,foyer,north,south,annex,lodge,steps];

// One tiny paint book shared by every building. Sample inside a padded tile
// with explicit derivatives, even across repeat boundaries. Alpha stores the
// window stencil; a deterministic per-room seed controls blinds & occupancy.
function enamel(ctx,night){
 const book=ctx.tex('courtBook');book.anisotropy=4;
 const mat=new LitMatte({vertexColors:true,side:T.DoubleSide});mat.name='Crown • Portland, granite, fired clay and Welsh slate';
 mat.onBeforeCompile=sh=>{
  sh.uniforms.book={value:book};sh.uniforms.courtNight=night;
  sh.vertexShader='attribute vec3 design; varying vec3 motif,place;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n motif=design; place=position;');
  sh.fragmentShader=`uniform sampler2D book; uniform float courtNight; varying vec3 motif,place;
    float toss(vec2 v){vec3 p=fract(v.xyx*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float nightfall=courtNight;
    if(motif.z>0.){
     vec2 grid=motif.xy, st=fract(grid);float leaf=floor(motif.z);
     vec2 inv=vec2(.125,.25);vec2 page=vec2(mod(leaf,8.),3.-floor(leaf*.125));
     vec2 dx=dFdx(grid)*inv*.9297,dy=dFdy(grid)*inv*.9297;
     // Limit the mip footprint at the very end of the avenue.
     float m=max(length(dx),length(dy));float lod=min(1.,.026/max(.00001,m));
     vec4 pigment=textureGrad(book,(page+.03515+.9297*st)*inv,dx*lod,dy*lod);
     float stamp=floor(fract(motif.z)*256.+.5)*.00390625;
     float coin=toss(floor(grid)+vec2(97.13,71.13)*stamp);
     float glass=clamp((1.-pigment.a)*1.68,0.,1.);
     float blind=smoothstep(.0,.041,st.y-1.+.73*coin*coin);
     vec3 wall=pigment.rgb*(.91+.15*coin);
     wall+=glass*blind*vec3(.12,.103,.089);
     if(leaf==2.)wall*=vec3(1.48,1.43,1.33);
     if(leaf==3.||leaf==16.||leaf==17.)wall=mix(wall,wall*vec3(.84,1.14,1.22),smoothstep(.064,.16,wall.r-wall.g));
     diffuseColor.rgb*=wall;
     vec3 eye=normalize(cameraPosition-place);
     float windowLight=step(.63,coin)*(.19+.81*toss(floor(grid)+stamp*31.));
     vec3 room=mix(vec3(1.,.428,.108),vec3(.94,.72,.46),coin*coin)*windowLight*(1.-.72*blind);
     vec3 sky=vec3(.027,.044,.058)*(.16+.82*coin+1.25*max(0.,-eye.y));
     totalEmissiveRadiance+=glass*mix(sky,room*.97,nightfall);
    }else if(motif.z< -2.5){
     vec2 flag=abs(motif.xy-.5);
     float diag=abs(flag.x-flag.y);
     vec3 ink=vec3(.024,.048,.151),paper=vec3(.91,.889,.79),scarlet=vec3(.5,.015,.034);
     if(diag<.084)ink=paper;
     if(diag<.032)ink=scarlet;
     if(flag.x<.082||flag.y<.146)ink=paper;
     if(flag.x<.047||flag.y<.089)ink=scarlet;
     diffuseColor.rgb=ink;
    }else if(motif.z< -1.5){totalEmissiveRadiance+=diffuseColor.rgb*(.38+2.35*nightfall);}
    float foot=smoothstep(.1,10.,place.y);
    diffuseColor.rgb*=.51+.49*foot;
    float wash=.025+.14*smoothstep(19.,36.,place.y)+.095*pow(max(0.,cos(place.z*1.17+place.x*.56)),5.);
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.61,.32)*nightfall*wash;
  `);
 };
 return mat;
}
// Local elevations face +Z. All dressings are indexed into the same buffer as
// the walls; switching drawing frame does not create a Three object.
class Mason {
 constructor(scene,mat){this.scene=scene;this.mat=mat;this.col=new T.Color();this.seed=0;this.reset()}
 reset(){this.xyz=[];this.rgb=[];this.art=[];this.index=[];this.f=[0,0,1,0]}
 frame(x,z,a,fn){const old=this.f,[u,v,c,s]=old;this.f=[u+x*c-z*s,v+x*s+z*c,c*cos(a)-s*sin(a),s*cos(a)+c*sin(a)];fn(this);this.f=old}
 along(p,q,fn){this.frame(...p,atan2(q[1]-p[1],q[0]-p[0]),()=>fn(length(p,q)))}
 edges(p,fn){p.forEach((a,i)=>this.along(a,p[(i+1)%p.length],w=>fn(w,i)))}
 face(pts,tint=W,t=-1,u=1,v=1,tex=null){
  const i=this.xyz.length/3,[x,z,c,s]=this.f,h=this.col.set(tint),seed=t<0?t:t+.03+.92*((++this.seed*.618033989)%1);
  for(let j=0;j<pts.length;j++){
   const [a,b,d]=pts[j];this.xyz.push(x+c*a-s*d,b,z+s*a+c*d);this.rgb.push(h.r,h.g,h.b);
   this.art.push(tex?tex[j][0]:j===1||j===2?u:0,tex?tex[j][1]:j>1?v:0,seed);
   if(j>1)this.index.push(i,i+j-1,i+j);
  }
 }
 wall(x,z,w,y,h,t=-1,n=1,rows=1,col=W){this.face([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]],col,t,n,rows)}
 skin(p,q,y,Y,col=W,t=-1,bay=0,rows=1){
  for(let i=0;i<p.length;i++){
   let j=(i+1)%p.length,[a,b]=p[i],[c,d]=p[j],[e,f]=q[j],[g,h]=q[i];
   this.face([[a,y,b],[c,y,d],[e,Y,f],[g,Y,h]],col,t,bay?max(1,round(length(p[i],p[j])/bay)):1,rows);
  }
 }
 cap(p,y,col,holes=[]){
  const list=[p,...holes],vec=list.map(r=>r.map(([a,b])=>new T.Vector2(a,-b))),points=list.flat().map(([x,z])=>[x,y,z]);
  for(const f of T.ShapeUtils.triangulateShape(vec[0],vec.slice(1)))this.face(f.map(j=>points[j]),col);
 }
 block(p,y,Y,col,t=-1,bay=0,rows=1,top=col){this.skin(p,p,y,Y,col,t,bay,rows);this.cap(p,Y,top)}
 box(x,z,w,d,y,h,col,t=-1,bays=1,rows=1,top=col){
  const A=x-w/2,B=x+w/2,C=z-d/2,D=z+d/2,Y=y+h;
  this.wall(x,D,w,y,h,t,bays,rows,col);
  this.face([[B,y,D],[B,y,C],[B,Y,C],[B,Y,D]],col);
  this.face([[B,y,C],[A,y,C],[A,Y,C],[B,Y,C]],col);
  this.face([[A,y,C],[A,y,D],[A,Y,D],[A,Y,C]],col);
  this.face([[A,Y,D],[B,Y,D],[B,Y,C],[A,Y,C]],top);
 }
 ledge(x,z,w,y,h,d,col,t=-1,pitch=2){this.box(x,z+d*.43,w,d,y,h,col,t,max(1,round(w/pitch)),1,t<0?col:ledge)}
 drum(x,z,y,Y,r,R,col,n=8,t=-1,cap=false){
  const p=oval(x,z,r,n),q=oval(x,z,R,n);this.skin(p,q,y,Y,col,t);if(cap)this.face(q.map(([a,b])=>[a,Y,b]),t<0?col:zinc);
 }
 hip(x,z,w,d,y,Y,u,v,t=2,col=W){
  const p=rect(x,z,w,d),q=rect(x,z,u,v);this.skin(p,q,y,Y,col,t,4.3,max(1,round((Y-y)/4.7)));this.cap(q,Y,0x55585a);
 }
 finish(name){
  const g=new T.BufferGeometry();for(const [k,a] of [['position',this.xyz],['color',this.rgb],['design',this.art]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));
  g.setIndex(this.index);g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,this.mat);mesh.name='Crown • '+name;mesh.castShadow=mesh.receiveShadow=true;this.scene.add(mesh);this.reset();return mesh;
 }
}

// Roof furniture. The two principal fleches have an open lantern between
// the bell-cast apron and their little lead caps, not a solid cone.
function spike(m,x,z,y,h){
 m.drum(x,z,y,y+h*.26,h*.085,h*.04,bronze,5);
 m.drum(x,z,y+h*.21,y+h*.39,h*.09,h*.044,brass,5);
 m.drum(x,z,y+h*.37,y+h,h*.036,.012,dark,4);
}
function lantern(m,x,z,y,r){
 const ring=(a,b,u,v,c,t=-1)=>m.drum(x,z,y+a*r,y+b*r,u*r,v*r,c,8,t);
 ring(0,.64,1.12,.78,W,4);ring(.64,.88,.88,.88,ledge);ring(.88,1,.85,.8,shadow);
 for(let [u,v] of oval(x,z,.69*r))m.drum(u,v,y+.96*r,y+2.29*r,.115*r,.1*r,ledge,4);
 ring(.93,2.24,.39,.36,0x333337);ring(2.22,2.4,.91,.91,ledge);ring(2.4,3.83,.84,.12,0xc2c2bc);
 spike(m,x,z,y+3.78*r,2*r);
}
function chimney(m,x,z,y,h,w=1.5,d=1.4,red=false){
 const Y=y+h;
 m.block(rect(x,z,w,d),y,Y,red?0xd6c3b6:limestone,red?3:0,2,2,shadow);
 if(red)for(let j=0;j<4;j++)m.box(x,z,w+.07,d+.07,Y-.57-.78*j,.145,ledge);
 m.box(x,z,w+.29,d+.3,Y-.26,.31,red?0x997061:ledge);
 if(!red){m.hip(x,z,w+.2,d+.2,Y,Y+.66,.16,d-.23,-1,limestone);return}
 for(let i of [-1,1])m.box(x+i*w*.23,z,.36,.44,Y,.64,0x714335);
}
// Moulded rake and tympanum. Small gables use a single projecting face.
function pediment(m,x,z,y,w,h,rich=false,col=limestone){
 const L=x-w/2,R=x+w/2,Y=y+h,tri=[[L,y,z],[R,y,z],[x,Y,z]];
 m.face(tri,col,27,1,1,[[0,0],[1,0],[.5,.97]]);
 for(let s of [-1,1]){
  const end=x+s*w/2;
  m.face([[end,y,z],[x,Y,z],[x,Y,z-1.05],[end,y,z-1.05]],0x797877);
  m.face([[end,y,z+.03],[x,Y,z+.03],[x,Y-h*.14,z+.03],[end,y-h*.14,z+.03]],shadow);
  m.face([[end,y,z+.055],[x,Y,z+.055],[x,Y+h*.085,z+.055],[end,y+h*.085,z+.055]],col);
  if(rich){
   m.box(end-s*.15,z-.16,.37,.56,y-.24,.84,col);
   spike(m,end-s*.15,z-.17,y+.48,.95);
  }
 }
 m.ledge(x,z-.3,w+.14,y-.16,.18,.47,col);
 if(rich)spike(m,x,z-.06,Y,.99);
}
function dormer(m,x,z,y,w,h,t=11,rich=false,col=limestone){
 m.box(x,z-.88,w,2,y,h,col,t,1,1,shadow);
 pediment(m,x,z+.18,y+h,w+.24,w*.32,rich,col);
 if(rich){
  for(const s of [-1,1]){
   const u=x+s*w*.493;
   m.ledge(u,z,w*.117,y,h,.32,W,22);
   m.face([[u,y,z],[u+s*w*.32,y,z],[u+s*w*.11,y+h*.26,z],[u,y+h*.66,z]],col);
   m.wall(u+s*.15*w,z+.02,w*.31,y,w*.31,27);
  }
 }
}
function balcony(m,x,z,y,w,iron=false){
 m.ledge(x,z,w+.32,y-.19,.26,.98,0xb6aa94);
 if(iron){
  // Open wrought-iron gallery: two rails and alternating spear/lozenge
  // silhouettes, so a lit window is visible behind the balcony at night.
  const n=round(w/.265),step=w/n;
  for(let i=0;i<=n;i++){
   const u=x-w/2+step*i;
   m.wall(u,z+.87,.048,y,.98,-1,1,1,bronze);
   if(i%2===1)m.face([[u-step*.7,y+.5,z+.87],[u,y+.23,z+.87],[u+step*.7,y+.5,z+.87],[u,y+.78,z+.87]],0x514e40);
  }
  for(let Y of [y+.15,y+.83])m.wall(x,z+.872,w,Y,.054,-1,1,1,bronze);
 }else m.ledge(x,z+.74,w,y,.95,.16,W,6,1.35);
 m.ledge(x,z+.68,w+.08,y+.95,.105,.26,iron?dark:ledge);
 for(const s of [-1,1]){
  const u=x+s*(w/2-.064);
  m.face([[u,y,z],[u,y,z+.85],[u,y+.95,z+.85],[u,y+.95,z]],W,iron?7:6);
  m.face([[u,y-.13,z],[u,y-.13,z+.89],[u,y-.92,z]],shadow);
 }
}
function pavilion(m,x,z,big=false,back=false){
 // Garden front extends to z; the smaller end houses echo the main pair.
 const w=big?18.9:11.74,d=big?14.6:11.86,h=big?32.85:29.68,b=23.54;
 const c=z-d/2,cap=big?48.88:41.75;
 const p=rect(x,c,w,d);
 m.block(p,b,h,limestone,10,3.1,2,zinc);
 const decorate=side=>{
  const wide=big?12.3:8.1;
  if(big)m.box(0,-.02,wide,.38,b,3.97,limestone,8,4);
  m.box(0,.04,wide,.46,b+(big?3.97:0),h-b-(big?4.54:.65),W,10,big?4:3);
  m.ledge(0,.1,wide+.32,h-.61,.61,.61,W,15);
  if(big){
   m.ledge(0,.11,wide+.16,27.34,.24,.52,ledge);
   m.ledge(0,.11,wide,33.05,1.18,.38,W,6,1.55);
   m.ledge(0,.03,wide,34.23,.23,.57,ledge);
   balcony(m,0,.17,27.53,5.17);
  }else balcony(m,0,.18,b+.16,wide-.1);
  for(let i=1;i<(big?4:3);i++)m.ledge(0-wide/2+wide*i/(big?4:3),.16,.37,b+(big?4:0),h-b-(big?4.66:.68),.37,ledge,22);
  if(side===0||(!big&&side===3)){
   dormer(m,0,-.14,h+.14,big?5.05:4.4,big?6.93:4.5,big?10:11,true);
   if(big){
    m.ledge(0,.02,4.66,h+.17,3.48,.36,W,8,5);
    m.ledge(0,.08,4.93,h+3.66,.21,.41,ledge);
    for(let s of [-1,1]){
     m.ledge(s*2.27,.13,.52,h+.17,6.72,.31,limestone,22);
     m.ledge(s*2.26,.11,.74,h+6.61,.32,.44,ledge);
     m.wall(s*3.09,.08,1.42,h+1.57,1.61,27);
    }
    m.ledge(0,.12,1.06,h+7.2,.93,.17,W,28);
   }
  }
 };
 m.edges(p,(width,side)=>{
  m.ledge(width/2,0,width+.66,h-.18,.39,.57,ledge);
  if(side===0||(!big&&side===3))m.frame(width/2,0,0,()=>decorate(side));
 });
 m.hip(x,c,w-.44,d-.24,h,cap-.93,big?3.57:1.85,big?3.35:1.75,2,back?0xe6e0dc:W);
 m.hip(x,c,big?3.8:2,big?3.55:2,cap-1,cap,big?2.9:1.15,big?2.84:1.15,4);
 if(big)lantern(m,x,c,cap,1.71);else spike(m,x,c,cap,3.3);
 // Lead rolls down all four hips catch the low sun, with decorative crest
 // stones above the shoulders. Each roll follows the taper of the roof.
 const lower=rect(x,c,w-.44,d-.24),upper=rect(x,c,big?3.57:1.85,big?3.35:1.75);
 for(let i=0;i<4;i++)m.skin(oval(...lower[i],.123,4),oval(...upper[i],.08,4),h,cap-.85,0xa29c8f);
 if(big){
  const frame=rect(x,c,4.07,3.84);
  m.skin(frame,frame,cap-.69,cap-.31,limestone,15);
  for(let [a,b] of frame)spike(m,a,b,cap-.34,.94);
  for(let s of [-1,1]){
   const u=x+s*5.26;
   m.drum(u,z+.32,34.4,35.17,.21,.34,ledge,6);
   m.drum(u,z+.32,35.17,35.72,.34,.13,ledge,6);
   m.box(u,z+.26,.36,.4,35.61,.43,ledge);
  }
 }
 if(big){
  for(let s of [-1,1]){
   const u=x+s*7.57;
   m.block(rect(u,z-1.36,3.45,3.73),b,38.64,W,8,4,3,ledge);
   for(let Y of [27.5,32.12,33.85,38.59])m.box(u,z-1.36,3.83,4.03,Y,.27,ledge);
   m.ledge(u,z+.5,3.36,32.52,1.2,.12,W,27,1.6);
   for(let sign of [-1,1]){
    m.ledge(u+sign*1.55,z+.47,.3,33.91,4.8,.16,ledge);
    m.box(u+sign*1.55,z+.37,.32,.32,38.64,.86,ledge);spike(m,u+sign*1.55,z+.37,39.47,.87);
   }
   m.hip(u,z-1.36,3.63,3.87,38.8,43,.34,.4,2);spike(m,u,z-1.36,43,1.9);
   chimney(m,x+s*8.14,c-3.9,h-.71,11.21,1.88,1.9);
  }
 }else for(let s of [-1,1]){
  m.ledge(x+s*4.77,z,1.76,b,h-b+.16,.59,limestone,1);
  m.box(x+s*4.77,z-.25,.64,.82,h,1.48,ledge);spike(m,x+s*4.77,z-.26,h+1.48,1.25);
 }
}
function apartments(m){
 // Ground loggias and projecting drawing rooms. Shadows are drawn even on
 // the elevations outside the game's small dynamic shadow frustum.
 const p=whitehall;
 m.block(p,-.17,1.07,0xb6aa97,1,4);
 m.skin(p,p,1.07,7.4,limestone,12,4.45);
 m.skin(p,p,7.4,15.48,limestone,8,2.99,2);
 m.skin(p,p,15.48,23.58,W,8,2.98,2);
 m.skin(p,p,23.58,27.49,W,9,4.38);
 m.cap(p,27.49,0x696766);
 m.edges(p,(w,i)=>{
  if(w<2)return;
  for(const [y,h,d,t] of [[7.18,.31,.49,-1],[15.38,.29,.5,-1],[23.18,.37,.62,15],[27.18,.47,.56,15]]){
   m.ledge(w/2,0,w+.21,y-.2,.21,d,shadow);m.ledge(w/2,0,w+.35,y,h,d+.13,ledge,t);
  }
  if(w<4)return;
  let n=max(1,round(w/3));
  for(let j=0;j<=n;j++){
   let u=j*w/n;
   if(j%2===0||j===n){
    m.ledge(u,0,j===0||j===n?.66:.41,1.03,14.26,.29,limestone,1);
    m.ledge(u,0,.42,15.57,7.59,.26,ledge,22);
   }
   if(j<n&&j%3===1){balcony(m,u,0,19.94,4.31,true);balcony(m,u,0,11.87,4.31,true)}
  }
  m.ledge(w/2,0,w+.2,15.67,.76,.32,W,6,1.5);
  if(w>6&&i!==22){
   m.ledge(w/2,.07,w*.87,7.49,.86,.29,limestone,6,1.5);
   let bays=round(w/4.45);for(let j=0;j<bays;j++){
    const u=w*j/bays;
    m.ledge(u,0,.61,1,6,.49,ledge,22);m.ledge(u,0,.91,6.68,.32,.54,limestone);
   }
  }
 });
 // Mansards follow the street wings; reserve a strip for roof lights and flues.
 m.hip(54.97,-39.11,110.24,13.3,27.47,33.79,105.6,8.13);
 m.hip(6.38,-23,13.28,45.1,27.45,33.16,8.74,39.2);
 m.hip(29.58,-11.37,31.32,12.6,27.45,33.34,25.9,8.74);
 m.hip(78.19,-12.4,32.99,11.2,27.48,33.39,28.03,7.1);
 for(let [x,w,z] of [[18.5,10,0],[35.65,7.9,0],[68.65,8,.1],[85.1,8.64,.11]])m.hip(x,z-6,w,12,27.41,33.42,w-3,8);
 for(const [x,z] of [[26,-5],[30,-5],[42,-5],[68.6,.2],[85.2,.2]])dormer(m,x,z,27.62,3.35,2.65,11,true);
 for(const [x,z] of [[19,-.07],[35.6,-.16]]){
  m.ledge(x,z,5.94,23.56,5.23,.61,limestone,10,2.99);
  dormer(m,x,z+.2,28.29,4.21,2.81,11,true);
 }
 // Two full-height square belvederes, the smaller central and terminal roofs,
 // and the third large roof which appears between them on the skyline.
 for(const [x,z,big,back] of [[5.92,.13],[54.48,-6.86,true],[76.71,-6.54],[99.61,-6.84,true],[13,-30.15]])pavilion(m,x,z,big,back);
 for(const [x,z] of [[16,-9],[23,-10],[38,-10],[44,-12],[65,-12],[86.42,-11],[50,-29],[83,-29],[24,-30],[95,-31]])chimney(m,x,z,27.2,7.37+(x%3)*.84);
 for(let j=0;j<21;j++){
  const x=2.4+5.24*j;
  m.frame(x,-45.62,PI,()=>dormer(m,0,0,27.47,2.8,2.55));
  if(j%2===0)chimney(m,x,-40,30.5,5.6,1.68,2);
 }
 m.frame(-.3,0,PI/2,()=>{
  for(let j=0;j<6;j++)dormer(m,-14-j*5.45,j>=1&&j<=3?1.65:0,27.5,3.03,2.68);
  m.ledge(-26.2,1.65,13.85,.03,6.85,.52,W,13,4.56);m.ledge(-26.2,1.96,14.28,6.56,.64,2.87,limestone,15);
 });
 // Attic galleries, ridgelines and roof lanterns, seen from the Eye.
 for(let i=0;i<4;i++){
  const x=24+23*i;
  m.box(x,-24,18.5,5.76,27.32,3.84,0x8f8d87,5,5,1,zinc);m.hip(x,-24,18.78,6,31.1,32.68,17,.5,5);
  m.ledge(x,-21.23,18.78,31.07,.26,.32,ledge);
 }
}
function liberal(m){
 m.block(club,-.18,7.22,limestone,12,4.1,1,zinc);
 // The terrace is in front of the club rooms, not another vertical wall.
 const p=[[111.2,-4.4],[161.6,-4.4],[162.6,-12.35],[140,-42.3],[133.7,-46.7],[110.21,-45.5],[110.21,-7]];
 m.skin(p,p,7.22,15.5,limestone,8,3.12,2);m.skin(p,p,15.5,23.55,W,9,4.39,2);m.skin(p,p,23.55,27.25,W,8,2.87);m.cap(p,27.25,0x626467);
 m.edges(p,(w,i)=>{
  if(w<5)return;
  for(let y of [15.31,23.23,27]){m.ledge(w/2,0,w+.16,y-.23,.28,.52,shadow);m.ledge(w/2,0,w+.4,y,.39,.65,ledge,15)}
  let n=round(w/5.07);
  for(let j=0;j<n;j++){
   const u=(j+.5)*w/n;
   if(j%3===1){
    m.box(u,0,4.58,1.4,7.52,15.7,limestone,9,1,4);
    for(let y of [15.7,20])balcony(m,u,.67,y,4.6,true);
    m.ledge(u,0,5.85,23.67,4.28,.8,limestone,11,7);
    pediment(m,u,.79,27.94,6.14,3.21,true);spike(m,u,.58,31.29,1.19);
   }else if(j%3===0)m.ledge(u,0,w/n,23.6,3.56,.25,W,10,5);
   if(j%3!==1)dormer(m,u,0,27.43,2.93,2.49,11);
   if(j%2===1)chimney(m,u,-4.26,26.93,6.72,1.5,1.6);
  }
 });
 m.hip(136.7,-10.24,51.44,11.87,27.19,32.24,46.51,7.79);
 m.along(p[2],p[3],w=>m.hip(w/2,-6.25,w,12.4,27.18,31.79,w-5.1,7.63));
 m.hip(122.4,-33.92,24.37,22.42,27.18,32.3,16.35,14.94);
 m.ledge(137.19,.1,51.91,7.12,1.36,.46,W,6);m.ledge(137.2,.18,52.1,8.48,.19,.54,ledge);
 for(let j=0;j<11;j++)m.box(111.8+j*5.11,.09,.52,.55,7.01,1.69,ledge);
 // Waterhouse's polygonal corner staircase and its exceptionally long spire.
 const X=164.22,Z=-5.8;
 for(const [a,b,r,R,t,col] of [[-.15,7.34,5.36,5.36,1],[7.34,23.5,5.25,5.25,8],[23.5,27.15,5.18,5.18,10],[27.15,31.34,5.15,5.15,26],[31.34,37.37,5.04,5.04,10],[37.37,39.47,5.21,5.21,6],[39.47,47.34,5.21,1.47,2],[47.34,48,1.48,1.26,4]]){
  let p=oval(X,Z,r),q=oval(X,Z,R);m.skin(p,q,a,b,col||W,t,0,a===7.34?4:1);
 }
 for(let y of [7.21,15.51,23.36,27,31.2,37.14,39.21])m.drum(X,Z,y,y+.35,5.43,5.46,ledge,8,-1,true);
 for(let [x,z] of oval(X,Z,5.08)){
  m.drum(x,z,31.4,37.18,.21,.21,ledge,5);
  const u=X+(x-X)*.289,v=Z+(z-Z)*.289;
  m.skin(oval(x,z,.085,4),oval(u,v,.054,4),39.34,47.4,zinc);
 }
 lantern(m,X,Z,47.83,1.04);
}

// Behind Whitehall Court: Young's quadrangles, the high colonnade and domed
// end turrets on Horse Guards Avenue. Keep both courts open from above.
function copperDome(m,x,z,y,r,col,spire=true){
 const profile=[[0,1.03],[.09,1.06],[.13,.98],[.38,.94],[.67,.79],[.92,.52],[1.05,.21],[1.09,.13]];
 for(let i=1;i<profile.length;i++){
  let [a,u]=profile[i-1],[b,v]=profile[i];
  m.drum(x,z,y+a*r,y+b*r,u*r,v*r,col,16,-1,i===profile.length-1);
 }
 if(spire)spike(m,x,z,y+1.09*r,2.3);
}
function offices(m){
 const p=owo.slice().reverse(),courts=[
  [[-123.8,-502],[-109.8,-460.8],[-84.2,-469.4],[-98.2,-510.7]],
  [[-77.8,-531.6],[-58.5,-540.9],[-52.9,-537.7],[-60.4,-499.3],[-62.5,-492.3],[-68,-500.4]]
 ];
 m.skin(p,p,-.16,8.64,limestone,18,3.6,2);
 m.skin(p,p,8.64,18.86,limestone,8,3.6,2);
 m.skin(p,p,18.86,23.56,limestone,14,3.6);m.cap(p,23.56,0x767471,courts);
 for(let hole of courts){m.skin(hole,hole,.01,23.56,0xd9d3c9,14,3.4,5);m.cap(hole,.08,0x93887a)}
 m.edges(p,(w,i)=>{
  for(const y of [1,4.28,8.62,18.8,22.54,23.48])m.ledge(w/2,0,w+.35,y-.17,.39,y>18?.81:.42,y===18.8?W:ledge,y===18.8?15:-1);
  if(w<9)return;
  const n=round(w/3.6);
  for(let j=0;j<=n;j++){
   const u=w*j/n;
   if(j>0&&j<n){
    m.ledge(u,0,.67,8.83,9.77,.68,W,22);
    m.ledge(u,0,.96,18.27,.42,.83,W,27);
   }
   if(j%3===0)m.ledge(u,0,.65,19,.5,.47,shadow);
  }
  m.ledge(w/2,0,w,23.84,.85,.37,W,6);
  if(w>23){
   m.ledge(w/2,0,14,.03,8.43,.98,limestone,13,4.67);m.ledge(w/2,.7,14,8.57,10.15,.45,W,10,4.67);
   m.ledge(w/2,.69,14.59,18.67,.83,.85,ledge,15);pediment(m,w/2,1.41,19.53,14,3.35,true);
   for(let j of [-1,1])m.ledge(w/2+j*6.83,.69,.84,8.58,10.14,.83,ledge,22);
   m.hip(w/2,-6.14,w-2.6,10.28,23.53,26.64,w-8,4.91,4,0xc1c5ce);
   for(let j=0;j<Math.floor(w/11);j++)m.box((j+.56)*11,-3.67,2.79,2.26,24.49,1.83,0xb9b8b1,24,1,1,0x686661);
  }
 });
 for(const [x,z] of [[-51.4,-471.6],[-157.6,-504.7],[-136.1,-442.9],[-31.7,-565.6]]){
  for(let [y,h,r,t,rows] of [[-.14,8.63,5.24,18,2],[8.63,18.86,5.1,8,2],[18.86,23.58,5.16,14,1],[23.58,29.56,4.12,10,1],[29.56,32.56,3.94,10,1]]){
   const q=oval(x,z,r,10);m.skin(q,q,y,h,limestone,t,0,rows);m.drum(x,z,h-.23,h+.27,r+.43,r+.43,ledge,10,-1,true);
  }
  for(const [a,b] of oval(x,z,5.13,10))m.drum(a,b,8.81,18.71,.42,.4,ledge,7);
  for(const [a,b] of oval(x,z,4.13,10))m.drum(a,b,23.8,29.47,.28,.28,ledge,6);
  copperDome(m,x,z,32.68,3.94,0x8d8881);
 }
 // Café Ciel is a low circular glass pavilion *inside* the Grand Courtyard,
 // not a detached 18 m office tower as the fallback would suggest.
 m.block(ciel,.08,3.92,0xb5a799,23,2.2,1,bronze);
 m.drum(-107.57,-496.08,3.91,4.23,7.52,7.52,bronze,20,-1,true);
 m.drum(-107.57,-496.08,4.23,5.23,6.72,2.41,W,20,5,true);
 for(let [x,z] of ciel)m.drum(x,z,.08,4.04,.103,.103,bronze,4);
 // Corinthia / Hotel Metropole, R5485995. Mansards either side of the
 // little triangular roof of the prow overlooking Northumberland Avenue.
 const q=hotel.slice().reverse(), wells=[
  [[-37.5,-619.8],[-30.7,-606.7],[-2.2,-620.2],[-2.1,-624.8],[-37.4,-630.9]],
  [[-56.5,-600.9],[-59.6,-604.7],[-51.1,-620],[-48.2,-619.4],[-39.5,-602.5],[-54,-595.3]]
 ];
 m.skin(q,q,-.11,5.76,limestone,12,4.3);
 m.skin(q,q,5.76,22.8,0xf7e6ce,8,3.4,4);m.cap(q,22.8,0x767572,wells);
 for(const hole of wells){m.skin(hole,hole,1,22.8,0xcac1b7,14,3.41,5);m.cap(hole,5.31,0x81756f)}
 m.edges(q,(w,i)=>{
  if(w<4.3)return;
  for(let y of [5.57,14.3,22.2])m.ledge(w/2,0,w+.24,y,.52,.7,ledge,15);
  const n=round(w/4.26);
  if(w>9){
   m.hip(w/2,-5,w+.35,10.3,22.7,29.92,w-4,4.82,2);
   for(let j=0;j<n;j++){
    let x=(j+.5)*w/n;dormer(m,x,0,22.74,2.38,2.68);
    if(j%3===1)chimney(m,x,-5,27.33,4.29,1.51,1.21);
    if(j%4===1)balcony(m,x,0,14.9,5.26);
   }
  }
 });
 for(const [x,z] of [[21.93,-627.4],[-55.6,-646.33],[-52.38,-590.49]]){
  const p=oval(x,z,5.82,10);m.skin(p,p,1,24.2,0xffedda,8,0,6);m.drum(x,z,23.82,24.31,6,6,ledge,10,-1,true);
  m.drum(x,z,24.31,30.28,5.88,4.08,W,10,2,true);copperDome(m,x,z,30.28,4.2,0x555d64);
 }
}

// Vincent Harris's Main Building. The strongly stepped rhythm of four transverse
// wings is taken from 547280175, 1172130376/373/370, and the intervening three
// glass-covered atria. The long outer walls are not parallel.
function mainBuilding(m){
 const p=ministry.slice().reverse(),ash=0xcebfae,mint=0x869e8f;
 m.skin(p,p,-.2,1.22,ash,1,4);m.skin(p,p,1.22,7.69,limestone,18,3.48,2);
 m.skin(p,p,7.69,25.24,W,20,3.48,5);m.cap(p,25.24,0x787573);
 m.edges(p,(w,i)=>{
  if(w<2.2)return;
  for(let y of [1.09,7.17,24.92]){
   m.ledge(w/2,0,w+.25,y-.17,.24,.36,shadow);m.ledge(w/2,0,w+.38,y,.38,.56,ledge);
  }
  if(w>15){
   let n=round(w/3.48);
   for(let j=0;j<n;j+=2)m.ledge((j+.5)*w/n,0,2.49,4.46,.29,.42,limestone);
   for(let j=1;j<n;j+=3)m.ledge(j*w/n,0,.27,1.26,5.79,.23,ledge,1);
  }
 });
 // Sky-lit courts; clerestory ribbon on the setback walls.
 for(let i=0;i<3;i++){
  let z=-289.3-i*47.98,w=41.68+i*7.6;
  m.hip(-40.3,z,w,34.74,25.16,28.53,w-4.2,27.9,5,0xd4dbe2);
  m.box(-40.3,z,w-4.1,27.91,28.51,.13,0x74848d);
  for(let j=-4;j<=4;j++)m.box(-40.3+(w-5)*j/9,z,.21,28,28.62,.17,0x9fa5a3);
  for(let s of [-1,1]){
   let x=-40.34+s*(w/2+5.28);
   m.frame(x,z,s*-PI/2+.082*s,()=>{
    m.box(0,-1.31,32.45,10.61,25.13,3.59,limestone,20,9,1,0x817d71);
    m.ledge(0,3.96,32.5,28.37,.37,.43,ledge);m.ledge(0,3.95,32.6,28.77,.41,.37,mint);
    m.box(0,-1,25.52,5.76,28.53,.87,0x7d7a72,24,6);
   });
  }
 }
 for(let i=0;i<4;i++){
  const z=-264.15-i*47.97,w=63.99+i*7.58;
  const P=[[-40.1-w/2+.8,z+8.38],[-40.1+w/2-.8,z+8.38],[-40.1+w/2+.64,z-8.26],[-40.1-w/2-.64,z-8.26]];
  m.skin(P,P,25.14,28.37,W,20,3.43);m.skin(P,P,28.37,33.57,W,20,3.43);m.skin(P,P,33.57,36.43,W,20,3.43);m.cap(P,36.42,ledge);
  m.edges(P,(len,j)=>{
   const side=j%2===1;
   m.ledge(len/2,0,len+.2,28.13,.43,.32,mint);
   m.ledge(len/2,0,len+.36,36,.34,.51,shadow);m.ledge(len/2,.03,len+.96,36.32,.41,.61,ledge);
   if(side){
    for(let s of [-1,1])m.ledge(len/2+s*(len/2-1.53),0,3.08,25.36,10.74,.26,W,0);
    m.ledge(len/2,0,10.54,28.56,5.1,.34,W,20,3.52);
    m.ledge(len/2,0,10.54,33.72,2.29,.34,W,20,3.52);
    for(let j=-1;j<=1;j++)pediment(m,len/2+j*3.51,.58,33.37,2.32,.59);
   }else if(i===0&&j===0||i===3&&j===2){
    // North and south porticoes. The columns really are at the top floor.
    const n=round((len-13.54)/3.56);
    m.ledge(len/2,0,len-13.4,28.72,7.29,.12,0xb8b1aa,21,3.56);
    for(let k=0;k<=n;k++){
     const u=6.77+(len-13.54)*k/n;
     m.drum(u,.68,28.64,35.89,.58,.48,0xeae1cd,9);
     for(let y of [28.65,35.64])m.box(u,.63,1.28,1.32,y,.43,ledge);
    }
    m.ledge(len/2,0,len-12,35.96,.68,1.51,ledge,15);
    m.ledge(len/2,.02,len-12.12,28.23,.52,1.52,ledge);
    for(let s of [-1,1]){
     const u=len/2+s*8;
     m.ledge(u,0,3.5,0,8.72,4.82,limestone,0);m.ledge(u,.05,3.96,8.72,.54,5,ledge);
     m.drum(u,3.08,9.26,11.97,1.1,.74,0x665d4e,7,-1,true);
     m.drum(u,3.08,11.97,12.57,.44,.37,0x776e61,7,-1,true);
    }
    m.ledge(len/2,0,13.36,.18,6.85,3.91,limestone,13,4.45);
    m.ledge(len/2,0,13.96,6.88,.62,4.84,ledge);
    for(let a=0;a<6;a++)m.ledge(len/2,3.31,14.9-a*.17,.152*a,.17,3.28-.38*a,0xbeb5a5);
   }
  });
  // Ridge runs normal to the river, with shallow stone pediments on each end.
  const L=P[0][0]-.66,R=P[1][0]+.66;
  for(let s of [-1,1]){
   m.face([[L,36.68,z+s*8.36],[R,36.68,z+s*8.36],[R,39.44,z],[L,39.44,z]],W,25,round(w/4.58),1);
   m.face([[s>0?R:L,36.68,z-8.36],[s>0?R:L,36.68,z+8.36],[s>0?R:L,39.44,z]],ledge);
  }
  m.box(-40.1,z,w+1.36,.44,39.26,.25,mint);
  m.drum(R-7,z,39.38,48.6,.092,.047,0x867e73,5);
  const cloth=(u,v)=>[R-7+.84*u+.29*sin(u*1.82),48.42+.16*sin(u*1.79+i)-v,z+.69*u-.27*sin(u*1.82)];
  for(let a=0;a<8;a++){
   m.face([cloth(a/2,2.09),cloth((a+1)/2,2.09),cloth((a+1)/2,0),cloth(a/2,0)],W,-3,1,1,[[a/8,0],[(a+1)/8,0],[(a+1)/8,1],[a/8,1]]);
  }
 }
}
function scotland(m){
 const p=curtis.slice().reverse();
 m.skin(p,p,-.14,4.73,W,12,3.12);m.skin(p,p,4.73,15.24,W,20,3.16,3);
 m.skin(p,p,15.24,22.92,W,20,3.16,2);m.cap(p,22.92,0x787c7f);
 m.edges(p,(w,i)=>{
  if(w<3.1)return;
  m.ledge(w/2,0,w+.29,4.59,.45,.58,ledge);
  m.ledge(w/2,0,w+.29,15.25,.25,.31,limestone);
  m.ledge(w/2,0,w+.44,22.34,.57,.74,ledge);
  let n=round(w/3.16);
  if(n>4)for(let j=1;j<n;j++){
   m.ledge(j*w/n,0,.65,15.43,6.84,.39,limestone,22);
   if(j===2||j===n-2){m.ledge(j*w/n,0,1.32,5.1,17.37,.61,W,0);m.ledge(j*w/n,0,1.65,21.24,1.68,.76,W,27)}
  }
 });
 m.block(rect(4.44,-200.06,20.46,42.87),22.91,25.97,W,20,3.07,1,zinc);
 m.box(4.45,-200,20.72,43.12,25.87,.41,ledge);
 m.block(rect(4.89,-198.67,14.1,35.61),26.19,28.71,W,23,3.1,1,0x575a5d);
 m.box(4.89,-198.67,14.41,35.91,28.75,.19,zinc);
 // Elliptical glass reception pavilion with bronze soffit and knife edge.
 const slab=scale(foyer,20.7,-200.24,1.09),roof=scale(foyer,20.7,-200.24,1.17);
 m.block(foyer,-.08,1.19,limestone,0,5);m.skin(foyer,foyer,1.19,5.33,0xa6bac4,23,3);
 m.skin(foyer,roof,5.17,5.97,0x79422c);m.block(roof,5.97,6.13,bronze,-1,0,1,0x616466);
 m.skin(foyer,slab,1,1.19,ledge);
 // Projected entry bay beneath the copper soffit.
 m.frame(26.46,-208.54,-PI/2,()=>{
  m.box(0,0,5.42,.88,.32,4.32,0x6f7b83,5,1,1,bronze);
  for(let i of [-1,1]){
   m.box(i*2.6,.29,.15,.56,.16,4.48,bronze);
   m.box(i*.17,.53,.042,.104,1.6,1.14,brass);
  }
  m.box(0,.36,5.7,.8,4.37,.29,bronze);
  m.box(0,.45,5.2,.12,4.17,.073,0xf6d195,-2);
 });
 for(let i=0;i<12;i++)m.box(26.52,-212.6+i*2.26,.105,.095,1.16,4.14,dark);
}

// Richard Norman Shaw's striped brick police offices, the foreground pair
// when looking up from Westminster Bridge. These high roofs are prominent
// from both banks; their chimney rhythm is as important as their windows.
function shawTurret(m,x,z){
 m.drum(x,z,4.79,6.92,.54,2.15,shadow,14);m.drum(x,z,6.92,7.36,2.22,2.42,ledge,14);
 for(let [a,b,r,t] of [[7.32,8.65,2.47,1],[8.65,13.31,2.48,17],[13.31,19.57,2.48,16],[19.57,21.74,2.54,3],[21.74,24.17,2.49,8]]){
  const p=oval(x,z,r,16);
  m.skin(p,p,a,b,W,t===16||t===17?3:t);
  if(t===16||t===17){
   for(let v of [.04,.26,.83])m.drum(x,z,a+(b-a)*v,a+(b-a)*v+.18,r+.05,r+.05,ledge,16);
   for(let j=0;j<4;j++)m.frame(x,z,j*PI/2,()=>m.box(0,r-.15,1.77,.59,a+.87,2.47,W,17));
  }
 }
 for(let y of [7.36,8.59,13.29,19.57,21.43,24.14])m.drum(x,z,y,y+.25,2.6,2.64,ledge,12,-1,true);
 m.drum(x,z,24.35,24.83,2.8,3.03,0x745948,14);m.drum(x,z,24.83,26.27,3.05,2.16,W,14,4);m.drum(x,z,26.27,27.27,2.16,.55,W,14,4);m.drum(x,z,27.27,27.7,.67,.32,0xc1c3bb,10);spike(m,x,z,27.6,2.18);
}
function shawRoof(m,w,depth,y,top,n,chimneys,southern=false){
 const x=w/2,z=-depth/2;
 m.hip(x,z,w+.25,depth+.54,y,top,w,.52,2,southern?0xe3e8e8:0xd1ccc8);
 m.box(x,z,w+.27,.44,top-.15,.31,0x44454b);
 for(let s of [-1,1]){
  const X=x+s*w/2;
  m.face([[X,y,-depth],[X,y,0],[X,top,z]],W,3,4,3);
  for(let t of [-1,1]){
   const V=z+t*depth/2;
   m.face([[X+s*.26,y,V],[X+s*.26,top,z],[X+s*.26,top+.44,z],[X+s*.26,y+.44,V]],ledge);
   m.face([[X-.26,y+.44,V],[X-.26,top+.44,z],[X+.26,top+.44,z],[X+.26,y+.44,V]],ledge);
   m.box(X,V,.62,.61,y-.23,2.43,ledge);spike(m,X,V,y+2.17,1.68);
  }
  m.frame(X+s*.31,z,-s*PI/2,()=>{
   m.wall(0,0,7.8,20.67,5.49,17,2,1);
   m.ledge(0,.02,7.94,26.06,.36,.56,ledge);m.ledge(0,.02,3.84,26.46,2.77,.36,limestone,28);pediment(m,0,.39,29.19,4.58,1.59,true);
  });
 }
 for(let j=0;j<n;j++){
  const u=(j+.5)*w/n;
  dormer(m,u,.18,y+.13,1.93,1.94,11,false,limestone);
  const nUpper=top-y;
  if(j>0&&j<n-1){
   dormer(m,u,-depth*.194,y+nUpper*.428,1.28,1.31,19,false,zinc);
   if(j%2===1)dormer(m,u,-depth*.317,y+nUpper*.703,.99,.9,11,false,zinc);
  }
 }
 for(let u of chimneys){
  chimney(m,u,z+.44,top-3.43,8.85,2.77,1.73,true);
  m.ledge(u,z+1.23,2.85,top-2.77,1.97,.38,ledge,27,3);
  pediment(m,u,z+1.6,top-.81,3.16,.78);
 }
}
function shaw(m){
 for(let p of [north,south]){
  const a=p.slice().reverse(),brick=0x9f5645;
  m.skin(a,a,-.13,1.27,0xb2a99d,1,3.94);m.skin(a,a,1.27,8.94,0xc8bfb2,18,3.82,2);
  m.skin(a,a,8.94,15.16,W,17,4.13);m.skin(a,a,15.16,20.54,W,16,4.13);
  m.cap(p,20.54,0x504b46);
  m.edges(a,(w,i)=>{
   if(w<1.8)return;
   for(let y of [1,8.63,14.87,19.54,20.35])m.ledge(w/2,0,w+.27,y,y===20.35?.41:.27,y===20.35?.53:.34,y===19.54?brick:ledge);
   if(w<7)return;
   m.ledge(w/2,0,w+.29,19.78,.5,.48,0xb4a48f,15);
   let n=round(w/4.13);
   for(let j=1;j<n;j++){
    const u=w*j/n;
    m.ledge(u,0,.56,8.91,10.55,.28,brick);
    m.ledge(u,.22,.63,14.71,.52,.19,limestone);
   }
  });
 }
 // Separate roof ranges around R78294's light well, not a single giant hip.
 m.frame(20.66,-116.03,-PI/2,()=>shawRoof(m,46,21.3,20.59,31.24,8,[11.21,33.37]));
 m.frame(-36.7,-162.37,PI/2,()=>shawRoof(m,46.05,19.26,20.54,30.77,8,[10.4,32.09]));
 for(let z of [-124.05,-155.2]){
  m.hip(-9.14,z,20.02,14.2,20.52,28.16,18.3,1.01,2);
  for(let u of [-14,-8,-2])chimney(m,u,z,26.78,4.66,1.61,1.07,true);
 }
 m.frame(14.78,-74.8,-PI/2,()=>shawRoof(m,28.79,15.9,20.59,30.88,5,[2.33,17.83],true));
 for(let z of [-78.03,-98.62]){
  m.hip(-12.1,z,29.73,9.65,20.53,26.62,26.82,1.33,2);
  for(let u of [-22,-13,-4])chimney(m,u,z,25.12,5.14,1.84,1.3,true);
 }
 for(let [x,z] of [[19,-118.44],[20.19,-159.86],[14.84,-101.05]])shawTurret(m,x,z);
 m.block(rect(15.36,-78.7,5.33,7.21),8.63,22.99,W,17,4.45,2,ledge);
 m.block(rect(15.36,-78.7,5.38,7.27),22.99,25.77,limestone,8,4,1,ledge);
 copperDome(m,15.36,-78.7,25.71,2.99,0x60656b);
 for(let p of [annex,lodge]){
  m.block(p,-.06,3.88,shadow,13,4.3,1,0x5e5e5b);m.skin(p,p,3.88,4.59,limestone,6,2.76);
  m.edges(p,w=>m.ledge(w/2,0,w+.32,4.56,.21,.39,ledge));
 }
 // Arched covered link across the passage between the two Shaw buildings.
 m.frame(-25.7,-109.6,-PI/2,()=>{
  m.box(0,0,12.14,3.9,5.87,3.63,0xc5b9a7,18,3);
  m.box(0,0,12.43,4.19,9.34,.38,ledge);m.hip(0,0,12.51,4.28,9.69,11.46,10,.33,2);
  for(let j=0;j<10;j++){
   const a=PI*j/10,b=PI*(j+1)/10;
   let x=5.97*cos(a),y=2.34+3.62*sin(a),X=5.97*cos(b),Y=2.34+3.62*sin(b);
   m.face([[x,y,1.91],[X,Y,1.91],[X,5.99,1.91],[x,5.99,1.91]],ledge);
   m.face([[x,y,-1.91],[X,Y,-1.91],[X,5.99,-1.91],[x,5.99,-1.91]],ledge);
   m.face([[x,y,1.91],[X,Y,1.91],[X,Y,-1.91],[x,y,-1.91]],shadow);
  }
 });
}

// Three circular walks in the gardens (ways 297344119–121). Only place
// accents above the existing grass. No replacement terrain, roads or bank.
function gardens(m,ctx,data){
 const gravel=0xb6a388,edge=0x998378,leaf=0x57703b;
 const walk=(a,b,w)=>m.along(a,b,len=>{
  m.face([[0,.068,-w/2],[0,.068,w/2],[len,.068,w/2],[len,.068,-w/2]],gravel,0,1,round(len/2.5));
  for(let s of [-1,1])m.box(len/2,s*w/2,len,.18,.024,.087,edge);
 });
 for(let [x,z] of [[41.4,-459.4],[52.61,-530.02],[69.5,-599.35]]){
  for(let [r,R,col,y] of [[12.31,16,gravel,.083],[11.98,12.27,ledge,.089],[16,16.12,edge,.088],[2.73,7.18,leaf,.13],[2.45,2.76,shadow,.17]])m.skin(oval(x,z,r,36),oval(x,z,R,36),y,y,col);
  for(let [u,v] of oval(x,z,6.32,21)){
   m.drum(u,v,.18,.54,1.1,.74,0x45582d,6,-1,true);
   m.drum(u,v,.54,.79,.84,.79,0x9e4448,6,-1,true);
  }
  // The three portrait bronzes on high granite plinths.
  m.box(x,z,4.3,4.3,.01,.47,shadow);m.box(x,z,3.54,3.54,.47,.44,ledge);
  m.block(rect(x,z,2.64,2.64),.91,3.64,0xa59078,1,0,1,shadow);
  m.box(x,z,3.07,3.07,3.62,.45,ledge);m.box(x,z,1.94,1.94,4.07,.22,bronze);
  m.drum(x,z,4.29,5.63,.69,.41,0x44473c,7);m.drum(x,z,5.63,6.61,.42,.54,0x3e4134,7);
  m.drum(x,z,6.61,7.15,.27,.24,0x454438,7,-1,true);
  for(let i of [-1,1])m.drum(x+.14,z+i*.43,5.71,6.48,.15,.23,0x474638,5);
  for(let i of [1,4,8,12])m.frame(x+cos(i)*11.28,z+sin(i)*11.28,i-PI/2,()=>{
   m.box(0,0,2.5,.47,.52,.14,0x744d39);m.box(0,-.22,2.53,.12,.78,.34,0x674c3a);
   for(let s of [-1,1])m.box(s*.89,0,.1,.44,.05,.51,dark);
  });
 }
 for(const [a,b] of [[[55.94,-459.97],[64.68,-522.63]],[[28.73,-466.73],[38.35,-530.1]],[[66.53,-532.45],[81.15,-591.08]],[[40.03,-536.68],[55.31,-601.66]]])walk(a,b,3.74);
 // Low iron garden fences with stone gateposts and ornamental castings.
 for(const [a,b] of [[[59.1,-440],[74.44,-524]],[[76.22,-531.5],[92.4,-606.5]]])m.along(a,b,w=>{
  m.box(w/2,0,w,.43,.03,.24,shadow);
  for(let h of [.34,1.45])m.box(w/2,0,w,.11,h,.077,dark);
  const n=round(w/.29);
  for(let i=1;i<n;i++)m.wall(i*w/n,.02,.041,.25,1.35,-1,1,1,0x344135);
  for(let i=0;i<=16;i++){
   const x=i*w/16;
   m.box(x,0,.14,.14,.24,1.54,bronze);m.drum(x,0,1.76,2,.12,.01,bronze,4);
  }
  for(let x of [0,w]){
   m.box(x,0,.78,.78,.03,2.06,limestone,1);m.box(x,0,.94,.94,2.09,.23,ledge);
   m.drum(x,0,2.32,2.73,.32,.21,0xc2bba7,7,-1,true);
  }
 });
 // Paths behind the plane trees and the curved remains of the old river
 // stairs (1362604721–23). Keep this low: the survey has no height there.
 const loop=[[27.47,-251.49],[31.93,-284.86],[42.36,-362.99],[42.93,-370.16],[41.49,-376],[38.12,-380.83],[33.29,-384.15],[28.23,-385.42],[21.83,-385.27],[16.83,-383.2],[13.53,-380.39],[10.41,-375.45],[9.45,-371.43],[8.38,-358.95],[4.29,-311.15],[-.64,-251.34]];
 for(let j=1;j<loop.length;j++)walk(loop[j-1],loop[j],3.52);
 for(let [a,b] of [[[28.23,-385.42],[31.27,-416.61]],[[31.93,-284.86],[42.33,-283.49]],[[42.36,-362.99],[52.83,-361.58]],[[.33,-359.61],[8.38,-358.95]]])walk(a,b,3.1);
 m.block(steps,-.11,1.49,0x9e8f7b,1,2,1,0xa49a8a);
 for(let j=0;j<7;j++)m.block(scale(steps,7.6,-399.74,1.29-.039*j),.18*j,.18*j+.22,0x9d9481,1,3,1,0xb9af9a);
 for(let [x,z] of [[22.82,-349.16],[24.01,-261.77],[6.61,-276.75],[24.56,-309.77]]){
  m.box(x,z,3.11,3.11,0,.29,shadow);m.box(x,z,2.78,2.78,.29,.22,ledge);
  m.block(rect(x,z,2.34,2.34),.51,2.65,0xa19c93,0,2.37,1,shadow);m.box(x,z,2.59,2.59,2.65,.28,ledge);
  m.drum(x,z,2.93,4.12,.51,.34,0x554e42,7);m.drum(x,z,4.12,4.89,.37,.48,0x514a3c,7);
  m.drum(x,z,4.86,5.33,.22,.19,0x4e483c,7,-1,true);
 }
 // London planes beyond the 440-tree cut of the common street survey. Use
 // the same leaf atlas as the parent but just one distant canopy submission.
 const planes=[[67.6,-461.94],[34.75,-462.03],[92.62,-466.47],[68.83,-473.97],[35.19,-477.17],[98.87,-487.73],[73.69,-500.7],[101.08,-507.87],[77.12,-518.52],[107.93,-532.81],[80.18,-531.93],[80.61,-547.06],[48.4,-547.19],[76.2,-558.01],[112.46,-565.18],[29.19,-470.79],[26.92,-446.36],[48.9,-556.86],[86.14,-553.82],[72.02,-537.56],[64.82,-493.69],[59.1,-450.96]];
 const xyz=[],rgb=[],idx=[],uv=[],normals=[],v=new T.Vector3();let seed=1684;
 const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let [x,z] of planes){
  if(data?.trees?.some(([u,v])=>hypot(x-u,z-v)<3.8))continue;
  const h=9.5+r()*5.8,tone=.8+r()*.41;
  m.drum(x,z,0,h*.44,.32,.16,0x746758,7);
  for(let j=0;j<7;j++){
   const a=j*2.4,b=h*(.1+r()*.16),u=x+b*cos(a),w=z+b*sin(a),y=h*(.47+r()*.19);
   m.skin(oval(x,z,.15,5),oval(u,w,.061,5),.24*h,y,0x6c6156);
  }
  // Crossed leaf sprays with rounded normals and a shaded lower storey.
  for(let i=0;i<154;i++){
   const a=r()*tau,e=r()*2-1,rad=h*(.12+.197*r())*Math.sqrt(1-e*e),u=x+rad*cos(a),w=z+rad*sin(a),y=h*(.605+.249*e),size=h*(.23+.16*r()),phi=r()*tau,lean=r()-.35,tile=i%4;
   let base=xyz.length/3;
   for(const [s,t] of [[-.5,0],[.5,0],[.5,1],[-.5,1]]){
    const k=size*s,l=size*(t-.42),X=u+k*cos(phi)-l*lean*sin(phi),Z=w+k*sin(phi)+l*lean*cos(phi),Y=y+l;
    xyz.push(X,Y,Z);v.set(X-x,Y-h*.45,Z-z).normalize();normals.push(v.x,v.y,v.z);
    const f=tone*(.81+.51*t+.29*e);
    rgb.push(f*1.28,f*1.14,f*.95);uv.push(((tile%2)+s+.5)*.5,(1-(tile>>1)+t)*.5);
   }
   idx.push(base,base+1,base+2,base,base+2,base+3);
  }
 }
 if(!idx.length)return;
 const g=new T.BufferGeometry();g.setIndex(idx);
 for(let [k,a,n] of [['position',xyz,3],['color',rgb,3],['normal',normals,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));
 const map=ctx.tex('treesSprays');map.anisotropy=2;
 const mat=new LitMatte({map,vertexColors:true,alphaTest:.32,side:T.DoubleSide});
 const tree=new T.Mesh(g,mat);tree.name='Crown • Gardens, London planes';tree.castShadow=tree.receiveShadow=true;m.scene.add(tree);
}

// Public lettering. Build the cast-metal silhouettes from a small hand-set
// stroke alphabet so the scene has no DOM, font-loading or remote dependency.
const letters={
 A:'063066 1454',C:'6050100105165665',D:'06004061654606',E:'60000666 0333',F:'060060 0353',G:'60501000061656656333',H:'0006 6066 0363',I:'003060 3036 063666',L:'000666',M:'0600336066',N:'06006660',O:'105061655616050110',P:'06005061625303',R:'06005061625303 3366',S:'615010010213536465561605',T:'0060 3036',U:'000516566560',W:'0016335660',Y:'003360 3336'
};
function lettering(m,text,x,z,y,w,h,c,t=-1){
 const pitch=w/(text.length-.25),weight=h*.099;
 for(let [i,ch] of Array.from(text).entries()){
  if(ch===' ')continue;
  for(let stroke of letters[ch].split(' ')){
   const point=j=>[x-w/2+pitch*(i+.115*Number(stroke[j])),y+h*(1-Number(stroke[j+1])/6)];
   for(let j=2;j<stroke.length;j+=2){
    const [a,b]=point(j-2),[u,v]=point(j),s=weight*.5/hypot(u-a,v-b),dx=(v-b)*s,dy=(a-u)*s;
    m.face([[a+dx,b+dy,z],[a-dx,b-dy,z],[u-dx,v-dy,z],[u+dx,v+dy,z]],c,t);
   }
  }
 }
}
function inscriptions(m){
 m.frame(26.94,-200.27,-PI/2,()=>{
  // Standing chrome letters on the projecting lip of the Yard foyer.
  lettering(m,'NEW SCOTLAND YARD',0,0,6.14,14.52,.86,0xe7dfd1,-2);
  m.box(0,-.34,14.7,.11,6.07,.085,bronze);
  for(let i=-5;i<=5;i++)m.box(i*1.24,1.4,.071,.064,.01,1.03,dark);
  for(let i=0;i<3;i++){
   m.ledge(8.37,-.98,5.62-i*.24,i*.16,.17,1.87-i*.36,shadow);
  }
 });
 m.frame(13.08,-440.56,courtAngle,()=>{
  m.frame(-2.06,-26.17,PI/2,()=>{
   m.box(0,3,11.8,.25,6.57,.81,0x373532);
   lettering(m,'WHITEHALL COURT',0,3.17,6.72,10.93,.51,brass,-2);
   for(let s of [-1,1]){
    m.box(s*6.51,2.51,.32,.32,.1,6.59,bronze);
    m.box(s*6.51,2.51,.54,.54,6.29,.39,brass);
   }
  });
  // Distinct bands of shadow under the gallery steps and open loggias.
  for(let [x,z,w] of [[54.53,-7,17.2],[76.67,-7.15,7.52],[99.68,-7,16.2]]){
   m.ledge(x,z,w,.11,.56,1.45,shadow);m.ledge(x,z,w,.66,.48,1.03,ledge);
   const bays=round(w/4);
   for(let j=0;j<=bays;j++){
    const u=x+w*(j/bays-.5);
    m.ledge(u,z,.85,7.58,7.75,.83,limestone,1);
    m.ledge(u,z,.95,15.62,7.63,.64,W,22);
    for(let y of [15.18,22.86])m.ledge(u,z,1.16,y,.49,.97,limestone,27);
   }
  }
  for(let [x,z] of [[54.48,-6.86],[99.61,-6.84]]){
   // Stone shoulders and finial clusters framing the circular attic lights.
   for(let s of [-1,1]){
    const u=x+2.67*s;
    m.ledge(u,z+.09,.48,34.31,5.99,.35,W,22);
    m.ledge(u,z+.09,.63,39.86,.37,.4,ledge);
    spike(m,u,z+.27,40.18,1.52);
    m.ledge(x+s*3.46,z+.03,1.36,34.66,1.43,.32,W,27,1.4);
    for(let j=0;j<4;j++)m.ledge(x+s*(3.19+.74*j),z+.44,.21,33.1,1.12,.21,ledge);
   }
   for(let j=-2;j<=2;j++){
    let u=x+3.04*j;
    m.ledge(u,z+.22,.32,27.93,4.11,.41,limestone,22);
    m.ledge(u,z+.24,.51,31.97,.36,.54,ledge,27);
   }
  }
  // Secondary pyramidal roof appears above the lower, ornate central gable.
  m.block(rect(73.5,-36.1,10.4,11.7),31.72,36.16,0xd4cec1,9,4,1,zinc);
  m.hip(73.5,-36.1,10.72,12,36,44.41,.66,.71,4,0xdee4da);
  spike(m,73.5,-36.1,44.4,2.45);
  m.box(76.48,-6.8,6.19,1.24,32.05,3.14,W,10,3,1,zinc);
  pediment(m,76.48,-6.13,35.19,6.76,3.38,true);
  m.ledge(76.48,-6,1.93,35.65,1.79,.32,W,28);
  for(let s of [-1,1]){
   m.box(76.48+s*2.99,-6.16,.37,.5,32,.73,ledge);
   m.ledge(76.48+s*2.99,-6.14,.33,32.6,2.63,.4,ledge,22);
   m.ledge(76.48+s*2.99,-6.14,.43,35.11,.39,.43,limestone,27);
  }
  // Fine drop-caps and a varied outline behind the centre hotel roof.
  for(let j=0;j<6;j++){
   const u=65.5+4.54*j;
   m.box(u,-27.12,4.32,3.34,30.65,3.43,W,19,2,1,zinc);
   m.box(u,-27.12,4.53,3.66,34.04,.21,ledge);
  }
 });
 m.frame(28.03,-627.88,-1.46,()=>{
  m.box(0,.26,8.73,.32,19.87,.86,bronze);
  lettering(m,'CORINTHIA HOTEL',0,.48,20.02,8.06,.52,brass,-2);
 });
}

export function buildCourt(scene,ctx,data){
 const night={value:0},m=new Mason(scene,enamel(ctx,night));
 m.frame(13.08,-440.56,courtAngle,()=>apartments(m));m.finish('Whitehall Court');
 m.frame(13.08,-440.56,courtAngle,()=>liberal(m));m.finish('National Liberal Club');
 offices(m);m.finish('Old War Office & Metropole');
 mainBuilding(m);m.finish('Main Building • Whitehall Gardens');
 scotland(m);m.finish('New Scotland Yard');
 shaw(m);m.finish('Shaw North & South');
 inscriptions(m);m.finish('Inscriptions & gallery stonework');
 gardens(m,ctx,data);m.finish('Whitehall Gardens • circular walks');
 return function update({night:amount=0}){night.value=amount};
}
