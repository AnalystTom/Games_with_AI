// Old Street • an evening between showers. Survey basis © OpenStreetMap contributors, ODbL.
// Local metres, X east, Z south. Original graphics are drawn once, not fetched at runtime.
import * as T from 'three';
import {District} from './city.mjs';

const {sin,cos,PI,hypot,atan2,round,floor,max,min}=Math, TAU=2*PI;
const ink=0x202a34, iron=0x34414a, pewter=0x879397, nickel=0xb9c3be, ivory=0xefece0, amber=0xe3b44f, scarlet=0xe42630, rail=0x102c73;
const dist=(a,b)=>hypot(b[0]-a[0],b[1]-a[1]);
const mid=(a,b,t=.5)=>a.map((v,i)=>v+(b[i]-v)*t);
const span=(a,b)=>atan2(b[1]-a[1],b[0]-a[0]);
const vec=([x,z],y)=>[x,y,z];
const seed=s=>()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
const unitUV=[0,0,1,0,1,1,0,1], repeat=(u,v)=>[0,0,u,0,u,v,0,v];
const vertex=new T.Color();

// One indexed mesh per finish. Separate vertices across folds preserve crisp reveals.
class Skin {
 constructor(label,material,cast=true){this.label=label;this.mat=material;this.cast=cast;this.p=[];this.rgb=[];this.uv=[];this.idx=[]}
 q(a,b,c,d,colour,uv=unitUV){
  const i=this.p.length/3;this.p.push(...a,...b,...c,...d);this.idx.push(i,i+1,i+2,i,i+2,i+3);this.uv.push(...uv);
  const {r,g,b:blue}=vertex.set(colour);for(let j=0;j<4;j++)this.rgb.push(r,g,blue);
 }
 emit(scene){
  if(!this.idx.length)return;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setIndex(this.idx);g.computeVertexNormals();
  const mesh=new T.Mesh(g,this.mat);mesh.castShadow=this.cast;mesh.receiveShadow=true;mesh.name='EC1 • '+this.label;scene.add(mesh);
  this.p=this.rgb=this.uv=this.idx=null;
 }
}
// u points to a viewer's right when looking at the shop from the pavement; v comes out towards them.
function frame(x,z,a=0){
 const c=cos(a),s=sin(a),pt=(u,v=0)=>[x+c*u-s*v,z+s*u+c*v],p=(u,y,v=0)=>[x+c*u-s*v,y,z+s*u+c*v];
 const rect=(u,v,w,d)=>[pt(u-w/2,v+d/2),pt(u+w/2,v+d/2),pt(u+w/2,v-d/2),pt(u-w/2,v-d/2)];
 function box(m,u,y,v,w,h,d,k){
  const bot=rect(u,v,w,d).map(q=>vec(q,y-h/2)),top=bot.map(([x,b,z])=>[x,b+h,z]);
  for(let i=0;i<4;i++){const j=(i+1)%4;m.q(bot[i],bot[j],top[j],top[i],k)}
  m.q(...top,k);m.q(...bot.reverse(),k);
 }
 function panel(m,u,y,v,w,h,k,uv){m.q(p(u-w/2,y-h/2,v),p(u+w/2,y-h/2,v),p(u+w/2,y+h/2,v),p(u-w/2,y+h/2,v),k,uv)}
 function flat(m,u,y,v,w,d,k,uv){m.q(...rect(u,v,w,d).map(q=>vec(q,y)),k,uv)}
 return {a,p,pt,rect,box,panel,flat,shift:(u,v,da=0)=>frame(...pt(u,v),a+da)};
}
function edge(a,b){return {...frame(...mid(a,b),span(a,b)),w:dist(a,b)}}
function rod(mesh,start,end,r,k,n=6,r2=r,cap=false){
 const d=new T.Vector3(...end).sub(new T.Vector3(...start)).normalize(),u=new T.Vector3(0,1,0);
 if(Math.abs(d.y)>.95)u.set(1,0,0);u.cross(d).normalize();const v=new T.Vector3().crossVectors(d,u);
 const at=(a,o,h)=>[o[0]+h*(u.x*cos(a)+v.x*sin(a)),o[1]+h*(u.y*cos(a)+v.y*sin(a)),o[2]+h*(u.z*cos(a)+v.z*sin(a))];
 let A=at(0,start,r),B=at(0,end,r2);
 for(let i=1;i<=n;i++){
  const a=TAU*i/n,C=at(a,start,r),D=at(a,end,r2);mesh.q(A,C,D,B,k);if(cap)mesh.q(B,D,end,end,k);A=C;B=D;
 }
}
function cap(mesh,line,y,col){
 const tris=T.ShapeUtils.triangulateShape(line.map(([x,z])=>new T.Vector2(x,-z)),[]);
 for(const [a,b,c] of tris)mesh.q(vec(line[a],y),vec(line[b],y),vec(line[c],y),vec(line[c],y),col);
}
function edges(line){
 const area=line.reduce((s,[x,z],i)=>{const [u,v]=line[(i+1)%line.length];return s+x*v-u*z},0);
 return line.map((a,i)=>{const b=line[(i+1)%line.length];return area>0?edge(b,a):edge(a,b)});
}
function shell(mesh,line,lo,hi,col,top=col){
 for(const f of edges(line))f.panel(mesh,0,(lo+hi)/2,0,f.w,hi-lo,col,repeat(f.w,hi-lo));cap(mesh,line,hi,top);
}

// Faceted sky reflections and a second, recessed plane for blinds, lit ceilings and inhabited rooms.
function curtain(ctx){
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.22,metalness:.42,vertexColors:true});
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{dusk:ctx.u.night,clearSky:ctx.u.day,skyEC:ctx.u.sky,cloudEC:ctx.u.clouds,sunEC:ctx.u.sun,showerEC:ctx.u.shower});
  s.vertexShader='varying vec3 locEC,nEC;varying vec2 bayEC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n locEC=position;nEC=normal;bayEC=uv;');
  s.fragmentShader=`varying vec3 locEC,nEC;varying vec2 bayEC;
   uniform sampler2D skyEC,cloudEC;uniform float dusk,clearSky,showerEC;uniform vec3 sunEC;
   float dice(vec2 p){vec3 f=fract(vec3(p.xyx)*.1031);f+=dot(f,f.yzx+33.33);return fract((f.x+f.y)*f.z);}
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 indexEC=floor(bayEC),tileEC=fract(bayEC),fw=fwidth(bayEC);
   vec3 N=normalize(nEC),V=normalize(cameraPosition-locEC);vec3 across=cross(vec3(0.,1.,0.),N);
   float r=dice(indexEC+floor(N.xz*37.)),col=dice(vec2(indexEC.x, floor(N.x*3.)));
   vec2 inset=tileEC-vec2(dot(across,V),V.y)*.31;
   vec2 edgeEC=min(tileEC,1.-tileEC);float frameEC=smoothstep(.009,.045+min(.15,fw.x*.54),edgeEC.x)*smoothstep(.011,.047+min(.14,fw.y*.4),edgeEC.y);
   frameEC=mix(frameEC,.78,smoothstep(.13,.64,max(fw.x,fw.y)));
   vec3 R=reflect(-V,N);R.y+=(r-.5)*.044+.013*sin(tileEC.x*3.14)*sin(tileEC.y*6.28);
   vec2 uvEC=vec2(.61+atan(R.x,R.z)*.15915,.51+abs(R.y)*.34);
   vec3 cloud=mix(texture2D(skyEC,uvEC).rgb,texture2D(cloudEC,uvEC).rgb,clearSky);
   vec3 skyGlow=(cloud*vec3(.75,.88,1.06)+vec3(.012,.056,.098))*mix(.98,.12,dusk);
   skyGlow+=vec3(1.,.48,.19)*pow(max(0.,dot(R,sunEC)),20.)*(1.-showerEC)*(1.-dusk)*1.63;
   float buildings=.055+.22*dice(floor(R.xz*12.));skyGlow*=.31+.69*smoothstep(buildings,buildings+.018,R.y+.0027*locEC.y);
   float openEC=smoothstep(-.003,.024,inset.x)*smoothstep(.0,.026,1.-inset.x);
   // Bézier: warm individual apartments. The Factory keeps cool, open-plan floors;
   // across the road only a few suites are still occupied at this hour.
   bool homes=locEC.z>36.&&locEC.z<103.&&locEC.x>3.&&locEC.x<65.;
   bool factory=locEC.z>22.&&locEC.z<68.&&locEC.x< -12.&&locEC.x> -71.;
   bool offices=locEC.x>41.&&locEC.z<30.&&locEC.z> -31.;
   float floorNo=floor((locEC.y-6.)/4.26);
   float blind=step(mix(1.2,.19,r*r),inset.y);
   float occupant=dice(11.+floor(indexEC*vec2(.45,1.))+floor(N.xz*17.));
   float lit=step(.672-.16*dusk,occupant);
   if(homes){
    lit=step(.647-.131*dusk,dice(floor(indexEC/vec2(2.2,1.))+floor(N.xz*29.)))*(.41+.71*r);
   }else if(factory){
    float overtime=dice(vec2(floorNo,19.2));
    lit=step(.71-.38*overtime,dice(vec2(floor(indexEC.x/5.),floorNo))) * (.59+.55*overtime);
    if(overtime<.239)lit*=.085;
   }else if(offices){
    float groupEC=dice(floor(indexEC/vec2(4.,1.))+vec2(3.81,32.4));
    lit=step(.708,groupEC)*(.42+.34*r);
    if(indexEC.y==6.)lit=.615;
   }
   float slats=.82+.18*cos(inset.y*132.)*(1.-smoothstep(.02,.16,fw.y));
   // A ray through the shopfront meets the floor, the ceiling or the rear wall.
   // A second, nearer layer puts desks and shelves in front of those surfaces.
   float streetEC=1.-smoothstep(4.1,6.8,locEC.y);
   vec2 rayEC=-vec2(dot(across,V)*1.84,V.y)/max(.17,abs(dot(N,V)));
   float tEC=min(1.26,mix(tileEC.y,1.-tileEC.y,step(.0,rayEC.y))/max(.001,abs(rayEC.y)));
   vec2 insideEC=vec2(bayEC.x,tileEC.y)+rayEC*tEC,deskEC=vec2(bayEC.x,tileEC.y)+rayEC*.49;
   float wallEC=step(1.25,tEC),ceiling=(1.-wallEC)*step(.5,insideEC.y);
   float strip=ceiling*step(abs(fract(insideEC.x*.5)-.5),.387)*step(abs(fract(tEC*2.7)-.5),.046);
   float officeEC=dice(vec2(floor(insideEC.x),floor(indexEC.y*1.9)));
   float door=step(.23,fract(insideEC.x*.43))*step(insideEC.y,.761);
   float stack=step(.18,fract(insideEC.x*1.4))*step(.22,fract(insideEC.y*6.))*step(insideEC.y,.68)*wallEC;
   float screenEC=step(abs(fract(deskEC.x*.61)-.5),.167)*step(abs(deskEC.y-.385),.073);
   float ledge=step(abs(deskEC.y-.279),.017)+screenEC+step(deskEC.y,.19)*step(.18,fract(deskEC.x*.797));
   float inkEC=wallEC*(.88-.53*door-.28*stack)*(.54+.39*officeEC)+ceiling*.79+(1.-ceiling)*(1.-wallEC)*.22;
   inkEC*=1.-.831*clamp(ledge,0.,1.)*step(.496,tEC);
   float detailEC=1.-smoothstep(.03,.178,max(fw.x,fw.y));
   float lightEC=mix(lit,.55+.37*lit,streetEC);
   vec3 tungsten=mix(vec3(1.,.49,.218),vec3(1.,.89,.71),step(.54,col));
   if(homes){
    tungsten=mix(vec3(1.13,.455,.14),vec3(1.,.726,.468),smoothstep(.12,.72,col));
    if(occupant>.88)tungsten=vec3(.315,.591,.862);
   }else if(factory)tungsten=mix(vec3(.57,.78,1.),vec3(.956,.901,.786),step(.539,dice(vec2(floorNo,5.89))));
   else if(offices)tungsten=mix(vec3(.31,.596,.86),vec3(1.,.597,.341),step(.752,col));
   vec3 room=tungsten*lightEC*(.061+.612*dusk+.51*strip*detailEC)*(.45+.55*openEC)*mix(1.,.34+.81*inkEC,detailEC);
   room+=lightEC*detailEC*(vec3(.854,.882,.863)*strip+vec3(.058,.109,.136)*screenEC);
   if(factory||offices){
    float strips=step(.176,edgeEC.x)*step(abs(tileEC.y-.784),.015);
    room+=lightEC*strips*vec3(.72,.808,.91);
    skyGlow*=vec3(.728,.859,.912);
   }
   if(homes){
    float drapes=step(edgeEC.x,.068+.261*r*r);
    room*=1.-.656*drapes;
    skyGlow*=vec3(.911,.96,.942);
   }
   room*=1.-blind*(.79-.47*streetEC);
   diffuseColor.rgb*=mix(.13,.43+blind*slats*.55,frameEC)*(.74+.34*r);
   totalEmissiveRadiance+=frameEC*(room+skyGlow*(.41+.19*col+.36*r)*(1.-.55*blind)*(1.-streetEC*.44));
  `);
 };return m;
}
function masonry(ctx){
 const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});const tile=ctx.tex('paving');tile.wrapT=tile.wrapS=T.RepeatWrapping;
 m.onBeforeCompile=s=>{
  s.uniforms.gritEC={value:tile};s.vertexShader='varying vec2 course;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncourse=uv;');
  s.fragmentShader=`varying vec2 course;uniform sampler2D gritEC;float brickEC(vec2 q){vec3 f=fract(vec3(q.xyx)*.1031);f+=dot(f,f.yzx+33.33);return fract((f.x+f.y)*f.z);}
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 gridEC=course*vec2(4.46,13.1);gridEC.x+=.5*mod(floor(gridEC.y),2.);
   float wear=texture2D(gritEC,course*.331).g;float dirt=texture2D(gritEC,course*.063).r;
   float fadeEC=1.-smoothstep(.17,1.32,fwidth(course.y)*13.1);
   vec2 e=abs(fract(gridEC)-.5);float joint=smoothstep(.40,.49,max(e.x*.927,e.y)+.138*(wear-.25));
   float k=brickEC(floor(gridEC));vec3 cEC=diffuseColor.rgb*(.56+.61*k+.94*wear);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(cEC,vec3(.37,.259,.178),joint*.72),fadeEC)*(.59+1.54*dirt);
  `);
 };return m;
}

// Clip the paint at the actual kerbs. A marking can cross both the pavement and a
// depressed lane in one pass; the narrow islands between them must stay visible.
function roadPainter(ctx,data,survey,make){
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.51,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const grit=ctx.tex('tarmac');grit.wrapT=grit.wrapS=T.RepeatWrapping;
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{gritOS:{value:grit},wetOS:ctx.u.wet,duskOS:ctx.u.night,roadVP:ctx.u.roadVP,roadMirror:ctx.u.roadMirror,mirror:ctx.u.mirror});
  s.vertexShader='varying vec3 xzOS;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n xzOS=position;');
  s.fragmentShader='varying vec3 xzOS;uniform sampler2D gritOS,roadMirror;uniform mat4 roadVP;uniform float wetOS,duskOS,mirror;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 grit=texture2D(gritOS,xzOS.xz*.267).rgb;
   diffuseColor.rgb*=clamp(.42+grit.g*3.4,.41,1.04);totalEmissiveRadiance+=.16*diffuseColor.rgb*duskOS;
  `).replace('#include <opaque_fragment>',`if(mirror<.5){
   vec4 uvw=roadVP*vec4(xzOS,1.);vec2 q=uvw.xy/uvw.w*.5+.5;
   float gloss=1.-abs(normalize(vViewPosition).z)*.35;
   vec3 image=textureLod(roadMirror,clamp(q+.24*(grit.rb-vec2(.09)),.002,.998),2.4).rgb;
   outgoingLight=mix(outgoingLight,image,gloss*wetOS*.39);
   }\n#include <opaque_fragment>`);
 };
 const mesh=make('Red routes & cycle tracks',mat,false),segments=[];
 for(const area of data.street)for(const ring of area)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [x,z]=ring[j],[u,v]=ring[i];if(max(x,u)<-155||min(x,u)>155||max(z,v)<-135||min(z,v)>135)continue;
  segments.push({x,z,dx:u-x,dz:v-z,x0:min(x,u),x1:max(x,u),z0:min(z,v),z1:max(z,v)});
 }
 function patch(poly,k,height=.012,roadOnly=false){
  let x0=1e6,z0=1e6,x1=-1e6,z1=-1e6;
  for(const [x,z] of poly){x0=min(x0,x);z0=min(z0,z);x1=max(x1,x);z1=max(z1,z)}
  let polys=[poly];
  for(const s of segments){
   if(s.x0>=x1||s.x1<=x0||s.z0>=z1||s.z1<=z0)continue;
   const split=[];
   for(const p of polys){
    let a=[],b=[];const r=p.map(([x,z])=>(x-s.x)*s.dz-(z-s.z)*s.dx);
    if(min(...r)>-.000001||max(...r)<.000001){split.push(p);continue}
    for(let i=0;i<p.length;i++){
     const j=(i+1)%p.length;if(r[i]>=0)a.push(p[i]);if(r[i]<=0)b.push(p[i]);
     if(r[i]*r[j]<0){const point=mid(p[i],p[j],r[i]/(r[i]-r[j]));a.push(point);b.push(point)}
    }
    if(a.length>2)split.push(a);if(b.length>2)split.push(b);
   }
   polys=split;
  }
  for(const p of polys){
   let x=0,z=0;for(const [u,v] of p){x+=u;z+=v}const y=survey.ground(x/p.length,z/p.length);if(roadOnly&&!y)continue;
   const w=p.map(q=>vec(q,height+y));for(let i=1;i<w.length-1;i+=2)mesh.q(w[0],w[i],w[i+1],w[i+2]||w[i+1],k);
  }
 }
 return patch;
}

function artwork(w=2048,h=w){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d'),cache=new Map();let x=0,y=0,row=0;
 const rect=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 const circle=(x,y,r,k)=>{c.fillStyle=k;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
 function word(str,x,y,w,h,k,font='bold 100px Arial'){
  c.save();c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=k;
  c.translate(x,y);c.scale(w/max(1,c.measureText(str).width),h/(font.includes('Sign')?88:71));c.fillText(str,0,2);c.restore();
 }
 function patch(key,w,h,draw){
  if(cache.has(key))return cache.get(key);
  if(x+w>2044){x=0;y+=row+6;row=0}if(y+h>2048)throw Error('Old Street type case is full');
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();draw(c,w,h);c.restore();
  const l=(x+1.4)/2048,r=(x+w-1.4)/2048,t=1-(y+1.4)/2048,b=1-(y+h-1.4)/2048;
  const uv=[l,b,r,b,r,t,l,t];x+=w+6;row=max(row,h);cache.set(key,uv);return uv;
 }
 const text=(str,bg='#122142',fg='#fff9e9',font='bold 100px Arial',w=320,h=62)=>patch(str+bg+fg,w,h,()=>{
  rect(0,0,w,h,bg);word(str,w/2,h/2,w*.89,h*.63,fg,font);
 });
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=6;
 return {patch,text,word,rect,circle,texture};
}
// Two original cut-paper flyposters, also used as large painted walls.
function murals(art){
 const {patch,word,circle,rect}=art,rand=seed(453),works=[];
 const white='#f9edc8',blue='#132648',cyan='#0dbeb8',pink='#f74579',red='#ff542e',gold='#ffd357';
 for(let j=0;j<2;j++)works.push(patch('print'+j,640,512,c=>{
  const poly=(fill,...pts)=>{c.fillStyle=fill;c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill()};
  rect(0,0,640,512,j?pink:blue);
  for(let i=0;i<18;i++){
   const a=i*.35;c.save();c.translate(j?250:393,j?230:258);c.rotate(a);poly(j?[red,pink,'#ff8170'][i%3]:['#075563','#0a727c',cyan][i%3],[0,0],[680,0],[680,249]);c.restore();
  }
  for(let i=0;i<22;i++){
   const x=rand()*652,y=rand()*500;
   for(let l=0;l<3;l++)rect(x,y+l*6,rand()*75+20,2,i%2?gold:white);
  }
  if(!j){
   circle(385,214,171,gold);circle(385,214,141,red);
   for(let i=0;i<22;i++){const h=rand()*124+28;rect(i*31,508-h,32,h+6,blue);for(let n=0;n<h/12;n++)if(rand()<.66)rect(i*31+6,519-h+n*11,15,3,cyan)}
   // Kingfisher, diving past the reservoirs.
   poly(blue,[54,34],[346,149],[449,208],[468,249],[618,340],[450,289],[368,281],[280,220],[207,184]);
   poly(blue,[311,214],[60,457],[198,220],[353,169]);
   for(let i=0;i<6;i++){
    poly([cyan,white,blue][i%3],[58+i*23,47+i*24],[320,145+i*9],[352,233]);
    poly([white,'#397fff',cyan][i%3],[89+i*37,412-i*35],[224+i*12,234],[342,201]);
   }
   poly(white,[256,205],[352,245],[467,278],[355,315],[301,304]);poly(red,[203,236],[359,270],[411,291],[287,313]);
   poly(blue,[264,209],[363,159],[438,205],[457,265],[340,254]);poly(cyan,[264,197],[380,170],[425,204],[379,218]);
   circle(417,231,22,white);circle(422,228,15,blue);circle(415,226,5,gold);
   poly(white,[454,255],[605,334],[451,269]);word('E A S T   /   01',526,460,161,18,white,'100px Mono');
  }else{
   circle(240,242,184,blue);circle(240,242,131,cyan);
   for(let i=0;i<12;i++){c.save();c.translate(240,242);c.rotate(i*PI/6);c.beginPath();c.ellipse(114,0,84,24,.24,0,TAU);c.fillStyle=i%2?gold:white;c.fill();c.restore()}
   circle(240,242,92,red);circle(240,242,67,blue);circle(216,238,12,gold);circle(264,238,12,gold);
   c.strokeStyle=white;c.lineWidth=7;c.beginPath();c.arc(240,223,54,.73,2.46);c.stroke();
   c.save();c.translate(464,123);c.rotate(-.15);
   for(const [i,title] of ['NEVER','STILL'].entries()){
    rect(-125,i*112,264,108,i?gold:blue);word(title,6,51+i*112,241,89,i?blue:white,'100px Sign, sans-serif');
   }c.restore();word('E C 1   •   N I G H T   S C H O O L',365,469,442,22,white,'100px Mono');
  }
  for(let i=0;i<8200;i++)rect(rand()*640,rand()*512,rand()*3,rand()*2,i%2?'#efd7b63d':'#170d203d');
 }));return works;
}
// Original wrap-around street campaigns. The rounded ends carry compact logotypes;
// the long faces carry the full horizontal artwork. Only the sampling UVs animate.
function campaigns(){
 const {rect,word,circle,texture}=artwork(1536,1024),c=texture.image.getContext('2d');
 const red='#ff405a',blue='#14112f',gold='#ffb834',white='#fff3cf',mint='#35f3d5',violet='#6529da',pink='#ff5190',acid='#dafa42';
 const poly=(fill,...p)=>{c.fillStyle=fill;c.beginPath();for(const [x,y] of p)c.lineTo(x,y);c.closePath();c.fill()};
 const type=(s,x,y,w,h,k)=>word(s,x,y,w,h,k,'100px Sign, Impact, sans-serif');
 const rand=seed(1141);
 rect(0,0,1536,512,blue);
 function owl(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  for(let d of [-1,1]){
   c.save();c.scale(d,1);
   for(let i=0;i<6;i++)poly(i%2?pink:violet,[40,25],[334,-84+i*34],[240,26+i*24],[63,80]);
   poly(blue,[0,-91],[191,-146],[157,38],[0,153]);
   poly(mint,[0,-47],[174,-123],[97,29],[0,103]);
   circle(74,7,79,blue);circle(74,7,68,white);circle(74,7,59,gold);circle(74,7,41,blue);
   circle(88,-9,10,white);circle(64,21,4,white);
   poly(red,[0,-36],[196,-126],[133,-59],[0,-3]);
   for(let i=0;i<6;i++)poly(i%2?mint:gold,[38+i*17,87-i*4],[41+i*19,101-i*4],[29+i*16,115-i*5]);
   c.restore();
  }
  poly(gold,[-26,23],[0,4],[26,23],[0,73]);c.restore();
 }
 for(let i=0;i<56;i++){
  const x=rand()*1536,y=rand()*437,r=rand()*8+2;rect(x-r,y,2*r,2,white);rect(x,y-r,2,r*2,white);
 }
 circle(288,154,157,violet);circle(288,154,143,blue);owl(288,152,.981);
 type('NIGHT OWL',289,351,427,124,white);word('F R I D A Y    /    2 2 : 0 0',289,440,356,27,mint,'100px Mono');
 poly(violet,[575,0],[1536,0],[1536,119],[650,463]);
 for(let i=0;i<9;i++)poly(i%2?red:gold,[584+i*8,0],[642+i*18,0],[983,443]);
 circle(1223,211,229,pink);circle(1223,211,201,blue);owl(1223,211,1.15);
 c.save();c.translate(830,203);c.rotate(-.104);
 for(let i=0;i<2;i++){
  rect(-225,-150+i*154,445,151,i?blue:mint);
  type(i?'NIGHT':'ALL',0,-78+i*154,394,119,i?white:blue);
 }
 c.restore();word('D J S    /    L I V E    /    E C 1',857,408,422,27,white,'100px Mono');
 c.save();c.translate(0,512);
 rect(0,0,1536,512,'#007e94');
 for(let i=0;i<15;i++){
  const x=rand()*1536,y=rand()*357+60;
  for(let j=0;j<5;j++)rect(x-65*rand(),y+j*6,110+rand()*162,2,i%2?mint:acid);
 }
 circle(288,208,235,acid);circle(288,208,194,blue);
 c.save();c.translate(286,214);c.rotate(-.111);type('RIDE',0,-82,295,133,white);type('EAST',0,68,299,136,acid);c.restore();
 // Messenger, banking into the curve, and the sweep of the front tyre.
 for(const x of [854,1263]){
  circle(x,308,149,blue);circle(x,308,125,mint);circle(x,308,112,'#007e94');
  for(let j=0;j<14;j++){c.save();c.translate(x,308);c.rotate(j*TAU/14);rect(-2,0,4,109,blue);c.restore()}
 }
 c.lineCap='round';c.lineWidth=13;c.strokeStyle=acid;
 for(const p of [[[854,308],[943,129],[1012,318],[854,308]],[[943,129],[1183,104],[1012,318]],[[1263,308],[1155,83],[1212,73]]]){
  c.beginPath();for(const [x,y] of p)c.lineTo(x,y);c.stroke();
 }
 poly(blue,[826,78],[1023,46],[1032,222],[873,251]);rect(883,112,81,41,red);
 poly(blue,[1014,165],[1123,201],[1080,377],[1022,376],[1046,243],[952,198]);
 poly(red,[927,158],[988,20],[1160,27],[1117,135],[990,196]);
 poly(acid,[950,119],[972,68],[1138,64],[1131,88]);circle(1161,52,64,blue);circle(1173,44,49,white);
 poly(blue,[1100,10],[1199,12],[1245,64],[1127,48]);type('→',1412,153,161,95,acid);
 c.restore();
 for(let i=0;i<2;i++){
  const y=469+i*512;rect(0,y,1536,43,i?acid:mint);
  for(let n=0;n<3;n++)word(i?'RIDE EAST   /   CYCLE LONDON   →':'OLD STREET    •    NIGHT OWL   /   EC1',256+n*512,y+21,456,21,blue,'bold 100px Arial');
 }
 texture.wrapS=T.RepeatWrapping;return texture;
}
function display(ctx){
 const m=new T.MeshBasicMaterial({side:T.DoubleSide,map:campaigns()}),motion={value:0};
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{beatEC:motion,duskEC:ctx.u.night});
  s.vertexShader='varying vec2 ledEC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nledEC=uv;');
  s.fragmentShader='varying vec2 ledEC;uniform float beatEC,duskEC;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   float t=beatEC;vec2 p=vec2(ledEC.x+.1875,ledEC.y);
   float ticker=1.-step(.084,p.y);
   p.x+=mix(.008*sin(t*.751),t*.047,ticker);
   float cycleEC=mod(t+.35*sin(p.x*6.283)-.69*p.y,18.);
   float wipeEC=smoothstep(8.25,9.02,cycleEC)-smoothstep(17.17,17.96,cycleEC);
   vec2 coord=vec2(p.x,.003+.494*p.y);
   vec3 a=texture2D(map,coord+vec2(0.,.5)).rgb,b=texture2D(map,coord).rgb;
   vec3 colour=mix(a,b,wipeEC);
   float stripeEC=1.-smoothstep(.02,.13,abs(wipeEC-.5));
   float scanEC=1.-smoothstep(.02,.11,abs(fract(t*.17-p.x)-.5));
   float raster=.88+.12*smoothstep(.09,.4,fract(ledEC.y*240.));
   diffuseColor.rgb=(colour*(1.+.42*scanEC)+stripeEC*vec3(.96,.28,.36))*raster*(1.44-.26*duskEC);
  `);
 };return {m,motion};
}

export function buildWalk(scene,ctx,data){
 const rand=seed(7102),blocks=[],blockers=[],omit=[],extraTrees=[];
 const survey=new District(data);
 const stock=new Map(data.buildings.map(([id,h,type,ring])=>[id,ring]));
 function replace(id,line=stock.get(id)){omit.push(id);if(line)blocks.push(line);return line}
 const skins=[],make=(...args)=>{const m=new Skin(...args);skins.push(m);return m};
 const props={side:T.DoubleSide,vertexColors:true},art=artwork(),{patch,text,word,rect,circle}=art,prints=murals(art);
 const base=make('Cast stone & painted steel',new T.MeshLambertMaterial(props));
 const detail=make('Hardware',new T.MeshLambertMaterial(props),false);
 const steel=make('Wet aluminium',new T.MeshStandardMaterial({...props,roughness:.37,metalness:.45}));
 const windows=make('Changing skies',curtain(ctx));
 const glass=make('Balustrades',new T.MeshStandardMaterial({...props,transparent:true,depthWrite:false,opacity:.37,metalness:.25,roughness:.23}),false);
 const masonryEC=make('London stocks',masonry(ctx));
 const lights=make('Lightboxes',new T.MeshBasicMaterial(props),false);
 const signage=make('Wayfinding & type',new T.MeshBasicMaterial({...props,map:art.texture}),false);
 const painted=make('Screenprints',new T.MeshLambertMaterial({...props,map:art.texture,emissive:0xffeddf,emissiveMap:art.texture,emissiveIntensity:.15}),false);
 const {motion,m}=display(ctx),screen=make('Interchange • live',m,false);
 const world=frame(0,0),lamp=new T.Color(2.2,1.65,.89),led=new T.Color(1.62,2.01,2.34);
 // Local pools of spill on the pavement without adding a bank of real-time point lights.
 const pools=make('Light spill',new T.ShaderMaterial({uniforms:{night:ctx.u.night,mirror:ctx.u.mirror},vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 q;varying vec3 rgb;void main(){q=uv*2.-1.;rgb=color*(1.-.79*smoothstep(8.,45.,cameraPosition.y));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 q;varying vec3 rgb;uniform float night,mirror;
   void main(){float falloff=max(.0,1.-dot(q,q));gl_FragColor=vec4(rgb,(.018+.079*night)*falloff*falloff*(1.-mirror));}`}),false);
 function spill(f,x,z,w,d,k=0xffca80){f.flat(pools,x,.027,z,w,d,k)}
 spill(world,-9.58,-6.49,18,13,0x7396ec);spill(world,6.39,-8,19,17,0xec6a77);spill(world,13.11,-8.36,16,13,0x3389ec);
 spill(world,-21.11,-5.56,5,5,0xeb4049);spill(world,-40,-27.54,9,9,0xed8c4f);
 const pillar=(x,z,h,r,col=iron,y=0,n=8,end=r)=>rod(steel,[x,y,z],[x,y+h,z],r,col,n,end);
 const sign=(f,u,y,v,w,h,uv,material=signage)=>f.panel(material,u,y,v,w,h,0xffffff,uv);
 const post=(x,z,r=.12)=>blockers.push([x,z,r]);
 const panes=(f,u,y,v,w,h,cols,rows,col=0x567986)=>f.panel(windows,u,y,v,w,h,col,repeat(cols,rows));
 function roundel(f,u,y,v,r,label='UNDERGROUND'){
  const n=56,t=r*.105;
  for(let i=0;i<n;i++){
   const a=i*TAU/n,b=(i+1)*TAU/n;
   const q=(a,k,d)=>f.p(u+r*k*cos(a),y+r*k*sin(a),v+d);
   for(const d of [-t,t])lights.q(q(a,1,d),q(b,1,d),q(b,.645,d),q(a,.645,d),0xe2152c);
   for(const k of [1,.645])steel.q(q(a,k,-t),q(b,k,-t),q(b,k,t),q(a,k,t),0xa61e29);
  }
  f.box(base,u,y,v,2.35*r,.48*r,2.6*t,rail);
  const labelUV=text(label,'#092477','#ffffff','bold 100px Arial',472,92);
  sign(f,u,y,v+t*1.32,2.35*r,.47*r,labelUV);sign(f.shift(u,v,PI),0,y,t*1.32,2.35*r,.47*r,labelUV);
 }
 function mark(f,u,y,v,w,h,label,bg,fg,font){sign(f,u,y,v,w,h,text(label,bg,fg,font))}
 function mural(f,u,y,v,w,h,j=0){sign(f,u,y,v,w,h,prints[j],painted)}
 // A recessed stair run behind the collision line. Project its treads onto the landing,
 // otherwise the shared (continuous) pavement would slice straight through the stairwell.
 function stairwell(f){
  const [x,z]=f.pt(0,6.15),basis=new T.Vector2(cos(f.a),sin(f.a));
  const deck=make('St Agnes Well',new T.ShaderMaterial({uniforms:{entry:{value:new T.Vector2(x,z)},right:{value:basis},clockEC:motion,night:ctx.u.night},side:T.DoubleSide,
   vertexShader:`varying vec3 pointEC;void main(){pointEC=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform vec2 entry,right;uniform float clockEC,night;varying vec3 pointEC;
    vec2 localEC(vec2 p){return vec2(dot(p,right),dot(p,vec2(right.y,-right.x)));}
    void main(){
     vec2 front=localEC(pointEC.xz-entry);vec3 eye=pointEC-cameraPosition;
     vec2 ray=localEC(eye.xz)/max(.01,-eye.y);
     float y=max(.0,front.y-1.38)*.51/max(.012,1.-.51*ray.y);
     float depth=min(y,3.89);vec2 p=front+ray*depth;
     float motor=1.-step(1.675,abs(p.x));float lane=mod(p.x,1.71);
     float tread=fract((p.y+clockEC*.422*motor*sign(p.x))*(3.23-.22*motor));
     float lip=1.-smoothstep(.012,.11,tread);float fine=sin(p.x*226.)*motor;
     float border=step(.65,abs(lane-.855))*motor;
     vec3 col=mix(vec3(.18,.188,.19),vec3(.078,.095,.107),motor);
     col=(col+.021*fine)*(.41+.59*step(.13,tread));
     col+=lip*mix(vec3(.307,.281,.193),vec3(.61,.44,.08),motor);
     col=mix(col,vec3(.146,.188,.234),border);
     col+=vec3(.26,.37,.56)*step(.92,cos(lane*3.675))*motor;
     col*=.26+.74*exp(-.46*depth);col*=1.-.69*smoothstep(7.,9.,p.y);
     col+=vec3(.054,.09,.12)*smoothstep(2.1,3.71,depth)*(1.-smoothstep(8.13,15.,p.y));
     gl_FragColor=vec4(col*(1.-.35*night),1.);
    }`}),false);
  f.flat(deck,0,.083,2.742,12.913,6.811,ivory);
  // Two escalators, flanked by fixed stairs and stainless centre rails.
  for(let i=-3;i<=3;i++){
   const x=i*1.71,mechanical=Math.abs(i)<2;
   if(mechanical){
    f.box(steel,x,.39,4.648,.308,.805,2.943,0xa8b2b3);
    f.box(detail,x,.553,6.122,.246,.351,.071,ink);
    f.box(lights,x,.55,6.163,.141,.135,.01,i<0?0xff2830:0x00ffc4);
    f.box(lights,x,.829,4.978,.041,.011,2.043,led);
    for(const s of [-1,1]){
     const p=(y,v)=>f.p(x+s*.152,y,v);
     steel.q(p(.078,1.083),p(.078,3.393),p(.79,3.393),p(.186,1.083),0x9ca7ab);
     glass.q(p(.786,3.3),p(.786,5.82),p(.954,5.82),p(.911,3.29),0x75bbc2);
    }
   }else for(const v of [1.964,3.62,5.68]){
    rod(steel,f.p(x,.06,v),f.p(x,v<3?.456:1.019,v),.041,nickel,7);
    f.box(detail,x,.122,v,.184,.075,.179,iron);
   }
   const line=[[6.18,.44],[6.12,.76],[5.96,.97],[5.72,1.01],[4.26,1.01],[3.86,.92],[1.43,.14]];
   for(let k=1;k<line.length;k++){
    let [v,y]=line[k-1],[a,b]=line[k];rod(mechanical?detail:steel,f.p(x,y,v),f.p(x,b,a),mechanical?.063:.041,mechanical?0x101621:nickel,7);
   }
  }
  f.flat(detail,0,.088,6.119,12.87,.15,amber);
  // Tiled soffit and sloping light lines, seen from the square above.
  for(let i=-8;i<=8;i++){
   f.panel(detail,i*.751,1.253,-.585,.741,2.501,i%2?0x50626c:0x485b66);
   for(let k=0;k<5;k++)f.panel(detail,i*.751,.109+k*.457,-.558,.745,.021,0x303a40);
   f.panel(detail,i*.751,1.983,-.553,.751,.172,rail);
  }
  for(const s of [-1,1]){
   f.box(base,3.442*s,1.331,-.444,2.471,1.621,.17,ink);sign(f,3.442*s,1.331,-.341,2.366,1.526,prints[s>0?0:1]);
   f.box(lights,3.442*s,2.185,-.253,2.297,.045,.096,lamp);
  }
  f.box(base,0,2.391,1.641,5.81,.52,.169,ink);mark(f,0,2.397,1.735,5.761,.481,'↓   Northern line     •     Trains','#1a2131','#fff');
  f.box(base,0,1.36,-.359,3.3,.656,.12,0x142033);mark(f,0,1.36,-.281,3.17,.514,'↓  Platforms 1–4','#151923','#ffe896');
 }
 // The new peninsula. The roof follows the station way, not the axes of the roundabout.
 const mapUV=patch('map',221,348,(c,w,h)=>{
  rect(0,0,w,h,'#101e34');rect(8,43,w-16,h-51,'#ebe9db');word('Old Street',w/2,21,180,22,'#fff');
  for(let i=0;i<7;i++){
   const k=['#007ab8','#de3244','#1e283c','#e79b2c','#2e9477','#7a4b9d','#15a8ca'][i];
   const x=19+i*29;c.beginPath();c.moveTo(x,66);c.lineTo(x,105+i*9);c.lineTo(w-x,217-i*8);c.lineTo(w-x,269);c.lineWidth=4;c.strokeStyle=k;c.stroke();
   for(let j=0;j<4;j++){const v=j<2?x:w-x,y=j<2?75+j*18:183+j*21;circle(v,y,4,k);circle(v,y,2,'#fff');rect(v+5,y,14,2,'#425664')}
  }
  rect(15,278,191,3,'#161d34');for(let i=0;i<8;i++)rect(20,288+i*6,123+rand()*60,2,'#929388');
 });
 function directory(f){
  f.box(steel,0,1.17,0,.68,2.36,.18,0x1a2838);f.box(lights,0,2.297,0,.691,.095,.19,0xffd336);
  for(const a of [0,PI]){const q=f.shift(0,0,a);sign(q,0,1.13,.096,.601,1.54,mapUV);mark(q,0,2.055,.098,.58,.14,'↖  WALK','#17283d','#ffdb43')}
  blocks.push(f.rect(0,0,.72,.26));
 }
 function station(){
  omit.push(157247473);
  const f=frame(-6.03,5.13,PI-.268),H=v=>5.09+.115*v;
  // Cantilever: folded perimeter, tapered fascia, bronze baffles and inset light trays.
  for(const [y,half,col] of [[.51,9.66,0x66726b],[0,9.55,0xa57954]]){
   const pts=[[-half,11.8],[half,11.8],[half,-11.65],[-half,-11.65]].map(([u,v])=>f.p(u,H(v)+y,v));
   (y?base:steel).q(...pts,col);
  }
  function lip(u,v,x,z,depth,k){
   const d=H(v),e=H(z);steel.q(f.p(u,d+depth,v),f.p(x,e+depth,z),f.p(x,e+.62,z),f.p(u,d+.62,v),k);
   detail.q(f.p(u,d+.47,v),f.p(x,e+.47,z),f.p(x,e+.535,z),f.p(u,d+.535,v),0x242d33);
  }
  for(const s of [-1,1]){
   lip(s*9.65,-11.65,s*9.65,11.8,-.21,0x8e9ca0);
   f.box(steel,0,H(s>0?11.8:-11.65)+.19,s>0?11.8:-11.65,19.38,.91,.19,0x485561);
   f.box(detail,0,H(s>0?11.8:-11.65)+.54,s>0?11.9:-11.75,19.39,.11,.028,0x899599);
  }
  for(let i=-47;i<=47;i++){
   const x=i*.2,b=i%9===0;
   const r=(s,v)=>f.p(x+s*.053,H(v)-.115,v);
   detail.q(r(-1,11.75),r(1,11.75),r(1,-11.62),r(-1,-11.62),i%3?0xb78e62:0xe1b584);
   for(const s of [-1,1])detail.q(r(s,11.75),r(s,-11.62),f.p(x+s*.053,H(-11.62),-11.62),f.p(x+s*.053,H(11.75),11.75),0x896749);
   if(b)lights.q(f.p(x-.038,H(11.5)-.12,11.5),f.p(x+.038,H(11.5)-.12,11.5),f.p(x+.038,H(-11)-.12,-11),f.p(x-.038,H(-11)-.12,-11),lamp);
  }
  for(const x of [-7.54,7.54])for(const v of [-7.32,1.2,7.26]){
   rod(steel,f.p(x,0,v),f.p(x,H(v)-.12,v),.176,0x9fabb0,12,.145);
   for(const d of [-1,1])rod(steel,f.p(x,2.02,v),f.p(x-d*.17,H(v+d*2.8),v+d*2.8),.108,0xbac2be,8,.09);
   f.box(steel,x,.25,v,.474,.56,.474,iron);post(...f.pt(x,v),.24);
  }
  // Sides of the entrance are screens of clear laminated glass above a low plinth.
  for(const s of [-1,1]){
   const q=f.shift(s*6.68,.01,-s*PI/2);
   q.box(base,0,.39,0,17.55,.84,.4,0x66757c);q.box(steel,0,.82,0,17.58,.089,.46,nickel);
   for(let i=0;i<=12;i++){
    const x=-8.76+i*1.46,h=H(-s*x)-.16;
    q.box(steel,x,h/2,0,.079,h,.11,iron);
    if(i<12){
     glass.q(q.p(x,.86),q.p(x+1.46,.86),q.p(x+1.46,H(-s*(x+1.46))-.18),q.p(x,h),0x74b6c5);
     for(let j=0;j<2;j++)q.panel(detail,x+.73,1.05+j*.41,.03,1.45,.041,ivory);
    }
   }
   q.box(steel,0,2.73,.03,17.59,.07,.14,iron);
   q.box(base,-s*3.08,3.26,1.257,7.55,.731,.178,rail);mark(q,-s*3.08,3.26,1.352,7.5,.716,'Old Street station','#13296c','#fff');
   for(const u of [-s*1.04,-s*5.2])q.box(steel,u,3.27,.64,.111,.115,1.243,iron);
   roundel(q,s*2.35,2.51,.58,.95);
   q.box(base,3.6*s,1.61,-.31,5.61,3.25,.6,0x404a52);
   for(let i=0;i<28;i++)q.box(steel,(1.12+i*.178)*s,1.59,.11,.087,3.23,.18,i%4===0?0xa9afb1:0x70777c);
   for(const d of [-1,1])rod(steel,q.p(d*8.7,1.05,.25),q.p(d*8.7,1.05,.72),.043,nickel);
   rod(steel,q.p(-8.7,1.05,.7),q.p(8.7,1.05,.7),.051,nickel);
  }
  blocks.push(f.rect(0,-1.33,13.66,15.16));
  for(const s of [-1,1])blocks.push(f.rect(s*6.7,7.48,.42,2.72));
  f.box(base,0,1.6,-4.6,12.87,3.43,7.82,0x232c36);
  f.box(base,0,.036,2.74,13.19,.072,6.87,ink);
  for(let i=-5;i<=5;i++){
   f.panel(detail,i*1.15,1.58,-.66,1.13,3.06,0x101929);
   for(let j=0;j<3;j++)f.box(lights,i*1.15,2.54+j*.28,-.624,1.026,.039,.024,j?led:lamp);
  }
  stairwell(f);
  f.box(base,0,3.327,5.28,13.53,1.09,.61,rail);
  mark(f,0,3.33,5.608,7.41,.872,'↓   Old Street','#10276b','#fff');
  for(let s of [-1,1]){sign(f,s*5.166,1.58,5.654,1.14,1.88,mapUV);f.box(base,s*5.166,1.52,5.56,1.245,2.07,.165,iron);f.box(lights,s*5.12,2.86,5.619,2.64,.066,.038,led)}
  const header=patch('header',768,82,c=>{
   rect(0,0,768,82,'#f7f8f6');word('Old Street station',256,41,449,47,'#102057');rect(530,0,238,82,'#17256d');
   word('Northern line',617,38,148,21,'#fff');rect(705,0,63,82,'#e92335');
   rect(714,29,45,6,'#fff');rect(714,47,45,6,'#fff');c.lineWidth=5.6;c.strokeStyle='#fff';
   c.beginPath();c.moveTo(726,14);c.lineTo(748,32);c.lineTo(725,50);c.lineTo(747,68);c.stroke();
  });
  f.box(steel,0,5.395,10.19,15.6,1.276,.264,ink);sign(f,0,5.398,10.346,15.42,1.159,header);
  for(const s of [-1,1])f.box(steel,s*6.35,6.03,10.19,.074,.57,.093,iron);
  // Free-standing illuminated bullseye and companion lift to its left.
  const r=f.shift(11.73,14.08,-.015);
  for(const s of [-1,1]){
   r.box(steel,s*.612,2.87,0,.162,5.79,.147,0x2d3c47);r.box(steel,s*.612,.2,0,.29,.409,.29,0x929a9f);
  }
  blocks.push(r.rect(0,0,1.386,.28));roundel(r,0,4.81,.038,1.558);
  r.box(base,0,2.872,0,1.849,.48,.158,rail);mark(r,0,2.87,.091,1.82,.463,'OLD STREET','#112663','#fff');
  const back=f.shift(0,-8.91,PI);back.box(base,0,1.59,0,13.61,3.27,.36,iron);
  blocks.push(back.rect(0,0,13.64,.45));
  for(let i=-36;i<=36;i++)back.box(steel,i*.181,1.66,.26,.086,3.24,.19,i%4?0x626e78:nickel);
  back.box(base,0,2.08,.379,7,.779,.213,rail);mark(back,0,2.08,.498,6.99,.758,'Old Street   →','#102871','#fff');
  roundel(back,4.924,2.04,.47,.933);
  for(let i=0;i<4;i++)mural(back,(i-1.5)*1.51,.978,.411,1.34,1.16,i%2);
  return r.p(0,4.81,.14);
 }
 const target=station();
 // Two distinct service/lift footprints carry the paired, back-to-back moving light fields.
 function lightBox(){
  for(const [id,x,z,a,w,d] of [[971020142,4.79,-13.38,-2.109,5.71,3.85],[971020141,11.54,-9.42,-2.9,6.23,4.18]]){
   replace(id);const f=frame(x,z,a);
   f.box(base,0,2.14,0,w,4.32,d,0x343d44);
   for(const h of [.2,3.94,4.38])f.box(steel,0,h,0,w+.25,.24,d+.249,nickel);
   for(const side of [0,PI]){
    const q=f.shift(0,0,side);
    for(let i=0;i<24;i++)q.box(steel,(i-11.5)*(w-.21)/24,2.118,d/2+.07,.117,3.53,.125,i%5?0x839094:0x48545c);
    if(id===971020142){q.box(steel,0,1.39,d/2+.189,2.33,2.795,.097,0x495966);panes(q,0,1.36,d/2+.246,2.153,2.605,2,1);mark(q,0,3.242,d/2+.179,3.6,.444,'Lifts to station   ↓','#102664','#fff')}
    else{q.box(steel,0,1.973,d/2+.165,4.631,2.989,.086,ink);mural(q,0,1.973,d/2+.219,4.51,2.869,side?1:0)}
    for(const s of [-1,1])q.box(steel,s*w*.367,5.696,d*.216,.382,3.99,.45,iron);
   }
  }
  const f=frame(8.16,-11.39,.49),ring=[];
  // A continuous wrap-around screen. Index by pedestrian viewing angle so the ends read too.
  for(let i=0;i<64;i++){
   const a=-i*TAU/64,x=cos(a),z=sin(a);
   ring.push(f.pt(8.03*Math.sign(x)*Math.pow(Math.abs(x),.64),3.993*Math.sign(z)*Math.pow(Math.abs(z),.64)));
  }
  shell(base,ring,5.94,6.49,0x1b2732);shell(steel,ring,14.65,14.92,0x242934);
  for(let i=0;i<64;i++){
   const a=ring[i],b=ring[(i+1)%64],u=i/32;
   screen.q(vec(a,6.49),vec(b,6.49),vec(b,14.65),vec(a,14.65),0xffffff,[u,0,u+1/32,0,u+1/32,1,u,1]);
   edge(a,b).panel(lights,0,6.09,.017,dist(a,b),.042,0x65fedc);
  }
  for(const [q,label] of [[f,'O L D   S T R E E T   /   E C 1'],[f.shift(0,0,PI),'S I L I C O N   R O U N D A B O U T']]){
   q.box(steel,0,6.25,3.86,6.11,.55,.32,0x1b2732);
   mark(q,0,6.25,4.048,6.06,.453,label,'#131b24','#fcf4d3','100px Mono');
  }
  for(let i=0;i<22;i++)f.box(steel,0,5.881,(i-10.5)*.298,15.115-.033*(i-10.5)**2,.196,.091,pewter);
 }
 lightBox();
 // Inset entrances are kept on the line of the surveyed frontage, even on the chisel corners.
 function doors(f,u,w,h=3.21){
  const q=f.shift(u,.105);q.box(steel,0,h+.086,0,w+.21,.24,.32,iron);panes(q,0,h/2,.057,w,h,2,1,0x364e5d);
  for(const i of [-1,0,1])q.box(steel,i*w*.5,h/2,.128,.091,h,.125,ink);
  for(const s of [-1,1]){q.box(steel,s*.189,1.24,.28,.037,.69,.037,nickel);for(const h of [.91,1.57])q.box(steel,s*.19,h,.16,.037,.058,.23,pewter)}
  q.box(steel,0,.092,.114,w,.18,.121,nickel);q.panel(detail,0,1.6,.139,w,.043,ivory);
 }
 function curtainWall(line,b,t,rows,col,pitch=1.76){
  for(const f of edges(line))panes(f,0,(b+t)/2,0,f.w,t-b,max(1,round(f.w/pitch)),rows,col);
  cap(base,line,t,0x51585a);
 }
 function factory(){
  const plinth=replace(532318205),all=edges(plinth);
  curtainWall(plinth,-.14,6.1,1,0x44555d,2.43);
  for(const f of all){
   f.box(base,0,5.73,.139,f.w+.18,.71,.674,0x4f5960);f.box(steel,0,.199,.05,f.w,.46,.31,iron);
   const count=max(1,round(f.w/5.98));for(let i=0;i<count;i++)f.box(steel,f.w*(i/count-.5),2.77,.118,.231,5.56,.409,0x435057);
  }
  const front=all[2];doors(front,0,3.7,4.23);
  front.box(base,0,4.612,1.43,16.39,.396,3.331,ink);
  for(let i=-6;i<=6;i++)front.box(lights,i*1.15,4.4,1.512,.071,.02,2.419,lamp);
  mark(front,0,4.608,3.109,10.088,.391,'W H I T E   C O L L A R   F A C T O R Y','#182332','#eee9d8','100px Mono');
  for(let i of [-1,1]){
   front.box(steel,i*6.8,2.13,2.55,.157,4.34,.157,iron);post(...front.pt(i*6.8,2.55));
   front.box(base,i*10.86,2.846,.286,4.77,4.26,.135,iron);mural(front,i*10.86,2.846,.36,4.691,4.16,i>0?0:1);
  }
  // The north-east arris and stagger in the industrial yard are taken from the footprint.
  const line=[[-14.03,57.01],[-15.04,45.79],[-40.16,28.87],[-42.75,27.36],[-48.64,27.51],[-52.03,24.19],[-65.7,26.8],[-68.7,28.85],[-66.16,58.85],[-57.58,62.13],[-48,64.9],[-13.46,63.38]];
  const h=4.26,n=15,top=6+n*h;
  curtainWall(line,6,top,n,0x577480,1.59);
  for(const [j,f] of edges(line).entries()){
   const bays=max(1,round(f.w/3.03)),w=f.w/bays;
   for(let i=0;i<=bays;i++){
    const x=i*w-f.w/2;
    f.box(steel,x,(top+6)/2,.15,.157,top-6,.56,0xb6bbb6);
    f.box(detail,x+.12,(top+6)/2,.167,.072,top-6,.548,0x333c3f);
    if(i===bays||j===4)continue;
    if([0,1,5,7].includes(j)){
     // Alternating ventilation cassettes and floor-to-ceiling louvres.
     for(let k=0;k<n;k++){
      const y=6+(k+.5)*h;
      if((i+2*k+j)%4===0){
       f.box(steel,x+w*.27,y,.117,w*.43,h-.67,.262,0x676e70);
       for(let l=0;l<7;l++)f.panel(detail,x+w*.27,y+(l-3)*.436,.257,w*.425,.103,0x35444a);
      }else if(rand()<.42)f.panel(detail,x+w*.8,y,.069,w*.286,h-.744,rand()<.5?0x69777e:0x8d8d7e);
     }
    }
   }
   for(let k=0;k<=n;k++){
    const y=6+k*h;
    f.box(base,0,y,.027,f.w+.09,k===n?1.21:.677,.46,k===n?iron:0x9da4a3);
    f.panel(detail,0,y-.315,.263,f.w,.142,0x293641);
    if(k%5===0)f.box(steel,0,y+.25,.37,f.w+.06,.165,.43,0xb9c1c1);
   }
   f.panel(glass,0,top+1.18,.08,f.w,1.65,0x527080);
   f.box(steel,0,top+2.034,.057,f.w,.091,.091,iron);
  }
  // Rust-coloured stair core, painted supergraphic, rooftop plant and running track.
  const core=frame(-48.8,29.3,-PI-.165);
  core.box(base,0,40,0,8.33,69.33,5.87,0x995638);
  for(let i=0;i<17;i++){
   core.box(steel,0,6.33+4*i,3.12,8.496,.122,.42,0xa1664d);
   core.panel(detail,3.31,8.33+4*i,2.948,1.06,3.44,0x344148);
  }
  for(let i=0;i<14;i++)core.box(detail,i*.456-3.9,40.13,3.015,.035,68,.138,0xc48761);
  const factoryUV=patch('WCF',444,116,()=>{
   rect(0,0,444,116,'#944c32');word('WHITE COLLAR FACTORY',222,58,418,79,'#f3e6cd','100px Sign, sans-serif');
  });sign(core,-.8,41.4,3.38,6.04,29.94,[...factoryUV.slice(6),...factoryUV.slice(0,6)],painted);
  const r=frame(-42.13,52.7,-.08);
  for(let i=0;i<3;i++)r.box(steel,i*10-13,top+1.94,0,8.53,4.03,8.09,0x767a77);
  for(let i=0;i<3;i++)pillar(-60.1+i*2.827,36.54,8+i*1.41,.897,0x96968d,top,12,.74);
  for(let j=0;j<2;j++){
   const p=(i,d)=>r.p(15*Math.sign(cos(i))+(6+d)*cos(i),top+.17,(6+d)*sin(i));
   for(let i=0;i<48;i++){const a=i*TAU/48,b=(i+1)*TAU/48;base.q(p(a,j*1.2),p(a,1.13+j*1.2),p(b,1.13+j*1.2),p(b,j*1.2),0xbd4b36)}
  }
 }
 factory();
 // Bézier: two individual quarter-ellipses, each meshed between the surveyed corner tangents.
 // A wave of folded zinc rises over the top floor, rather than extruding a cylindrical turret.
 function bezier(){
  const plan=replace(155362940);curtainWall(plan,-.191,5.01,1,0x435b65,2.17);
  for(const f of edges(plan)){
   f.box(base,0,4.91,.067,f.w+.061,.49,.464,0x958975);
   if(f.w>2.3)f.box(steel,-f.w*.5,2.396,.13,.209,4.805,.429,0x69605a);
  }
  const name=edge([24.8,65.4],[17,66.8]);doors(name,0,2.83);name.box(base,0,3.816,.512,7.95,.674,1.266,0x372e2d);
  mark(name,0,3.814,1.155,4.942,.631,'B É Z I E R','#322b2b','#f4ddb9');
  for(const [j,cp,back,n] of [
   [0,[[4.49,85.71],[4.18,73.9],[13.49,65.71],[25.412,65.12]],[[31.36,64.8],[33.09,83.9],[16.37,87.01],[17.13,99.21],[5.94,100.13]],13],
   [1,[[25.412,65.12],[25.6,52.69],[34.69,41.31],[47.61,40.44]],[[47.94,43.47],[63.62,42.37],[64.42,59.89],[60.8,64.97],[42.71,66.39],[43.97,83.31],[33.12,83.96],[31.36,64.82]],15]
  ]){
   const curve=new T.CubicBezierCurve(...cp.map(q=>new T.Vector2(...q))),cols=21,y0=5,dy=3.156;
   const path=curve.getPoints(cols).map(v=>v.toArray()),foot=[...path,...back];
   const roof=(i)=>y0+dy*n+1.29+3.47*cos((i/cols-.68)*PI*1.31)-4.51*(1-i/cols)**3;
   const ht=foot.map((_,i)=>i<=cols?roof(i):roof(cols)-(roof(cols)-roof(0))*(i-cols)/(back.length+1));
   const centre=[j?41:19,j?57.45:80.31];
   for(let i=0;i<foot.length;i++){
    const b=(i+1)%foot.length,a=foot[i],z=foot[b],f=edge(z,a),w=f.w;
    const hx=ht[b],hy=ht[i],top=max(hx,hy),swept=i<cols;
    const set=(dx,dy,dz)=>f.p(dx,dy,dz);
    // Rooms meet the underside of the curved crown, with pronounced projecting chevrons.
    windows.q(set(-w*.5,5,0),set(w*.5,5,0),set(w*.5,hy,0),set(-w*.5,hx,0),0x476681,[i,0,i+max(1,round(w/1.537)),0,i+max(1,round(w/1.537)),(hy-5)/dy,i,(hx-5)/dy]);
    for(let k=0;k<=n+1;k++){
     const y=y0+dy*k;if(y>min(hy,hx)-.69)break;
     const metallic=[0xbab4a2,0x898c8d,0xd0c5aa,0xa5a5a0,0xc4bbab][(i*29+floor(rand()*5))%5];
     const rounded=swept&&((i+1)%7<3),v=rounded?.924:.24;
     f.box(steel,0,y+.122,v*.46,w+.124,.432,v+.142,metallic);
     if(rounded){
      f.panel(glass,0,y+.786,v,w+.109,1.015,0x62818a);f.box(steel,0,y+1.303,v,w+.118,.076,.055,nickel);
      if(i%7===6)f.box(detail,-w*.485,y+.774,v*.454,.093,1.099,v,pewter);
     }else if(swept){
      const fw=i%4===0?.599:rand()<.48?.312:.164;
      f.panel(steel,w*(.47-fw/2),y+dy*.54,.097,fw*w,dy-.37,metallic);
      f.box(steel,w*.471,y+dy*.54,.153,.093,dy-.29,.427,0xb7af9f);
     }else{
      const n=max(1,round(w/2.61));for(let m=0;m<n;m++)f.panel(steel,((m+.5)/n-.5)*w,y+dy*.54,.15,w/n*(rand()*.43+.16),dy-.32,metallic);
     }
    }
    for(let j=0;j<5;j++){
     const v=.182+j*.035,t=-1.28+j*.274;
     steel.q(set(-w/2-.03,hx+t,v),set(w/2+.03,hy+t,v),set(w/2+.03,hy+t+.244,v),set(-w/2-.03,hx+t+.244,v),j===4?ivory:0xa5a3a1);
    }
    base.q(vec(a,hy),vec(z,hx),vec(centre,y0+dy*n+.29),vec(centre,y0+dy*n+.29),0x767e80);
   }
   world.box(steel,centre[0],y0+n*dy,centre[1],6.25,3.38,5.24,0x8b8e8b);
  }
 }
 bezier();
 function office(){
  // The long gridded flank of 207 Old Street turns down the eastern side of the junction.
  const line=replace(33303930);curtainWall(line,-.133,5,1,0x465d66);curtainWall(line,5,35.41,8,0x688289);
  for(const [j,f] of edges(line).entries()){
   if(f.w<3)continue;
   const n=max(1,round(f.w/3.126));
   for(let i=0;i<=n;i++){
    const x=(i/n-.5)*f.w;
    f.box(base,x,20.165,.28,.311,30.44,.76,0x9b9d96);
    if(i%2===0)f.box(steel,x,2.648,.144,.324,5.37,.671,0x444b53);
   }
   for(let i=0;i<=8;i++){
    f.box(base,0,5+i*3.8,.116,f.w+.31,1.216,.858,i===8?0x45494b:0xb7b4ac);
    f.box(steel,0,4.38+i*3.8,.376,f.w+.08,.126,.768,0x797972);
   }
   if(j===6){
    doors(f,0,3.41);f.box(steel,0,3.77,.636,13.8,.71,1.536,ink);
    mark(f,0,3.78,1.42,11.83,.67,'207    /    O L D   S T R E E T','#202937','#ffffff','100px Mono');
    for(const s of [-1,1])mural(f,s*7.46,2.1,.556,4.363,3.12,s>0?1:0);
   }
   if(j===9)for(let i=0;i<4;i++){
    const x=(i-1.5)*12.9;f.box(base,x,3.865,.55,11.899,.772,1.472,iron);
    mark(f,x,3.854,1.308,8.74,.7,['WORK / SHOP','NIGHT SHIFT','ESPRESSO CLUB','EAST END RADIO'][i],'#223444','#ebdeae');doors(f,x,2.29);
   }
  }
  const e=edge([54,6.7],[42.6,23.7]);
  e.box(steel,0,18.56,.805,15.19,11.58,.424,0x1a2431);mural(e,0,18.56,1.043,14.93,11.286,0);
  const r=frame(76.35,13.22,-.052);r.box(base,0,36.42,0,35.55,4.237,12.38,0x757c7e);
  for(let i=0;i<13;i++)r.box(steel,i*2.5-15,38.75,0,1.93,1.03,5.626,0x9d9d8e);
  // The slender white lattice at the head of the Promenade of Light.
  const west=replace(33327796);curtainWall(west,-.16,8.4,2,0x465d61);
  const a=frame(-90.71,-23.48,-.171),plan=a.rect(0,0,42.48,21.27);
  curtainWall(plan,8.4,66.61,16,0x537383,1.54);
  for(const f of edges(plan)){
   const n=round(f.w/3.039);
   for(let i=0;i<=n;i++){
    const x=(i/n-.5)*f.w;f.box(base,x,37.751,.28,.623,58.64,.982,0xcdcec6);
    if(i%2===0)f.box(base,x,4.27,0,.642,8.55,.819,0xa8b2af);
   }
   for(let i=0;i<17;i++)f.box(base,0,8.4+3.637*i,.096,f.w+.41,1.093,.74,0xbec4bd);
  }
  a.box(steel,0,67.763,0,26.77,4.97,14.22,0x717678);
  const side=frame(-61.7,-29.854,-.17);side.box(base,0,19.2,0,14.49,22.14,13.345,0x3b4548);
  for(const s of [0,-PI/2]){
   const f=side.shift(0,0,s);panes(f,0,19.264,7.28,14.62,21.74,9,6);
   for(let i=0;i<7;i++)f.box(base,0,8.639+3.581*i,7.347,14.86,.68,.77,0xd3d4c9);
  }
  for(const i of [6,9]){
   const f=edges(west)[i];f.box(steel,0,5.496,.042,f.w,.78,.529,iron);
   mark(f,0,5.506,.323,10.41,.692,i===6?'OLD STREET  /  250':'THE  PROMENADE','#172230','#fff');doors(f,0,3.07,4.39);
  }
 }
 office();
 function skyline(){
  // Atlas is not a rectangular extrusion: the flank rises in narrow, silver-edged fins.
  const atlas=replace(705417791),f=frame(-53.92,-194.9,-.369);
  curtainWall(atlas,-.15,16.25,4,0x315564,1.589);
  for(let i=0;i<5;i++){
   const q=f.shift((i-2)*5.68,0),z=11.7+i*2.374,h=104+7.47*i,b=q.rect(0,(z-20)/2,5.645,z+20);
   curtainWall(b,16,h,round((h-16)/3.2),i%2?0x365063:0x718492);
   for(const s of [-1,1]){
    q.box(base,s*2.32,(h+16)*.5,z+.44,.918,h-16,1.34,0xd7d7c9);
    q.box(base,s*2.562,(h+16)*.5,(z-19)*.5,.637,h-16,z+19.1,0xacb6b8);
    q.box(base,s*2.29,(h+16)*.5,-19.98,.918,h-16,1,0xc2c3bd);
   }
   for(let y=18.9;y<h-1.6;y+=3.21)q.box(steel,0,y,z+.26,4.21,.421,.819,0x848c8b);
   q.box(base,0,h+.73,(z-19.4)/2,5.767,1.68,z+21.64,ivory);
   if(i>=3)q.box(lights,0,h+1.79,z,.26,.325,.25,0xff3028);
  }
  for(const [id,h] of [[184441428,88],[184441456,82]]){
   const p=replace(id);curtainWall(p,0,h,25,id===184441456?0x3a6580:0x656555);
   for(const f of edges(p)){
    if(id===184441428){
     const w=max(1,round(f.w/2.31));for(let i=0;i<w;i++)f.box(steel,(i/w-.5)*f.w,h/2,.26,.51,h,1.04,0xaaa28c);
     for(let i=1;i<=25;i++)f.panel(base,0,i*h/25,.22,f.w,.629,0x81817a);
    }else{
     const a=f.p(-f.w/2,0),b=f.p(f.w/2,0),u=f.p(-f.w/2,h),v=f.p(f.w/2,h),tip=f.p(.14*f.w,h*.54,6.6);
     for(const [q,z] of [[a,b],[b,v],[v,u],[u,a]]){
      windows.q(q,z,tip,tip,0x204354,[0,0,11,0,5,13,5,13]);rod(detail,q,tip,.123,0xb6c4c3,4);
     }
    }
   }
  }
  // Keeping the long views open between the near towers: City, Broadgate, and the Barbican.
  const distant=make('City through the rain',curtain(ctx),false);
  function highrise(x,z,w,d,h,a,c,steps,slant=0){
   const f=frame(x,z,a);
   for(let i=0;i<steps;i++){
    const b=i===0?0:h*.72+h*.28*(i-1)/(steps-1),t=i===steps-1?h:h*.72+h*.28*i/(steps-1);
    const ring=f.rect(i*w*.066,0,w*(1-.145*i),d*(1-i*.105));
    for(const [k,q] of edges(ring).entries()){
     const hi=slant&&i===steps-1?slant:0;
     distant.q(q.p(-q.w/2,b),q.p(q.w/2,b),q.p(q.w/2,t-([0,1].includes(k)?hi:0)),q.p(-q.w/2,t-([1,2].includes(k)?hi:0)),c,repeat(round(q.w/1.96),round((t-b)/3.9)));
     q.box(detail,0,(t+b)/2,0,1.142,t-b,.79,iron);
     if(!hi)q.box(detail,0,t,.04,q.w,1.661,.67,nickel);
    }
    if(!slant)cap(detail,ring,t,0x515e69);
   }
   if(h>150)f.box(lights,0,h+.536,0,.95,1.18,.93,0xfa2f25);
  }
  for(const args of [
   [-103,734,65,31,128,-.04,0x91a2a3,2],[79,714,41,54,154,-.16,0x78a2ae,3],[160,762,43,36,119,.03,0x8da1a9,2],
   [239,655,44,39,156,-.42,0x627c89,3],[328,853,42,47,165,-.05,0x516f81,3],[546,485,57,45,164,-.45,0x688597,1,27],
   [606,395,29,26,163,-.33,0x5f5864,3],[569,307,32,32,121,.31,0x50596a,2],[294,-66,22,35,91,-.25,0x64838a,2],
   [467,1001,39,48,185,-.29,0x5a7984,3],[505,1049,40,46,201,-.15,0x577685,3],[597,1155,51,38,190,.1,0x5a7382,2],
   [549,1207,66,69,278,-.19,0x577b93,4],[580,1328,58,58,225,-.18,0x526c79,1,89],[616,1155,45,37,222,.27,0x547786,1,41],
   [670,1046,46,51,239,-.18,0x527481,3],[733,1195,37,39,172,.19,0x355361,1,43],[-531,-362,39,47,131,-.33,0x5b7286,2],[-602,-391,40,44,147,-.24,0x647b88,2]
  ])highrise(...args);
  for(const [x,z] of [[-511,605],[-365,567],[-639,646]]){
   const q=frame(x,z,-.16);curtainWall(q.rect(0,0,29,32),0,123,42,0x6b6a63);
   for(let k=0;k<42;k++)q.box(detail,0,k*2.91+.61,0,31,.89,34,0xa19c90);
   for(const s of [-1,1])q.box(detail,15*s,62.5,6,3.73,125,5.234,0x858177);
  }
  for(const [x,z,h] of [[670,1046,239],[239,655,156]]){pillar(x,z,h*.20,.58,ivory,h);world.box(lights,x,h*1.2,z,.93,1.31,.93,scarlet)}
  // Diagrid crown of 30 St Mary Axe.
  const at=(i,j)=>{const r=30.8-25.7*((i-5)/13)**2;return [695+r*cos(j*TAU/16),10*i,1306+r*sin(j*TAU/16)]};
  for(let i=0;i<18;i++)for(let j=0;j<16;j++)distant.q(at(i,j),at(i,j+1),at(i+1,j+1.27),at(i+1,j+.27),j%3?0x426277:0x1f3748,repeat(3,3));
 }
 skyline();
 function grind(){
  replace(154856449);const ctr=[-42.65,-31.88];
  const loop=(r,n=64)=>Array.from({length:n},(_,i)=>[ctr[0]+r*cos(i*TAU/n),ctr[1]-r*sin(i*TAU/n)]);
  // At the loading ramp the player passes within a couple of metres of the
  // rotunda. Model the circular counter behind clear panes: the view slides
  // between real pendants, crockery and seats, not a repeated office texture.
  const clear=make('Coffee house · curved panes',new T.MeshStandardMaterial({...props,transparent:true,opacity:.19,depthWrite:false,roughness:.135,metalness:.24,envMapIntensity:1.2}),false);
  clear.mat.forceSinglePass=true;
  const roast=make('Coffee house · resin and copper',new T.MeshBasicMaterial(props),false);
  shell(clear,loop(4.391,48),.313,3.149,0x8ba5af);
  cap(roast,loop(4.39),3.154,0x683624);cap(roast,loop(4.32),.047,0x5d4538);
  shell(roast,loop(2.067),.05,1.052,0x9e4d37,0x573623);
  shell(roast,loop(2.22),1.053,1.147,0xdd9764,0xd19d70);
  shell(roast,loop(1.23,16),.16,3.098,0x462723);
  for(const [r,h,k] of [[1.39,2.28,0xf4af62],[1.47,1.66,0xbd7344],[1.29,2.93,0xe1ac76],[2.12,.183,0xe3bd72]])shell(roast,loop(r,36),h,h+.042,k);
  for(let j=0;j<16;j++){
   const f=frame(...ctr,j*TAU/16+.017),veg=j%2===1;
   f.box(roast,0,.73,2.072,.029,.66,.054,0x5c3121);
   if(j!==14){
    for(let i=0;i<4;i++){
     const u=.107*(i-1.5),h=.123+.092*((4*j+i)%5)*.21;
     f.box(roast,u,1.728+h*.5,1.34,.074,h,.088,[0x385c46,0x994524,0x864434,0x335647][(j+i)%4]);
     f.box(roast,u,1.72+h,1.34,.04,.071,.043,0xdcac78);
     f.panel(roast,u,1.706+h*.6,1.39,.069,h*.393,0xdab78b);
    }
    f.box(roast,-.073,1.218,1.92,.104,.147,.109,0xffecc6);
    f.box(roast,.132,1.208,2.072,.098,.127,.093,j%2?0xc44223:0xddd2bc);
   }
   if([13,14,15].includes(j))continue;
   // Conical enamel shades, opal lower lip and curved brass counter foot.
   const h=2.304+.135*(j%3);
   rod(roast,f.p(0,h+.052,3.354),f.p(0,3.17,3.354),.015,0x291f20,5);
   rod(roast,f.p(0,h,3.354),f.p(0,h+.239,3.354),.191,veg?0xa84b31:0x21443d,12,.059,true);
   rod(lights,f.p(0,h-.027,3.354),f.p(0,h+.008,3.354),.153,lamp,12,.181,true);
   rod(lights,f.p(0,h-.105,3.354),f.p(0,h-.018,3.354),.05,new T.Color(3.87,2.31,.991),9,.083,true);
   if(j%3===2){
    f.box(roast,0,.44,3.91,1.264,.824,.492,0x51463a);
    for(let a=-2;a<=2;a++){
     const u=.197*a,z=3.81+.126*(a%2);
     rod(roast,f.p(u,.837,z),f.p(u*(.842+a*.1),1.37+.31*sin(j*41+a*.74),z+.148*a),.086,a%2?0x5f843e:0x44683b,5,.003);
    }
   }else{
    f.box(roast,0,.832,3.44,.894,.084,.712,0xcd8e49);
    for(const a of [-1,1]){
     f.box(roast,a*.323,.42,3.44,.059,.833,.093,0x392e2a);
     f.box(roast,a*.525,.484,3.61,.374,.076,.429,0x963b2c);
     f.box(roast,a*.688,.779,3.61,.058,.521,.432,0x63261d);
     f.box(roast,a*.556,.257,3.61,.093,.457,.096,0x2d2723);
     rod(roast,f.p(a*.169,.862,3.573),f.p(a*.169,.98,3.573),.058,0xf1dace,8,.074,true);
    }
    f.box(roast,0,.994,3.437,.158,.215,.017,veg?0x216277:0xdb452a);
    for(let row=0;row<3;row++)f.panel(roast,.018,1.053-row*.03,3.45,.095,.009,0xffe7c0);
   }
   if(j%2===0)spill(f,0,4.63,4.67,4.185,0xf1a453);
  }
  const bar=frame(...ctr,PI+.33);
  bar.box(roast,0,1.357,1.763,1.074,.439,.54,0xa83327);
  bar.box(roast,0,1.293,2.051,.96,.236,.065,0x452d23);bar.box(roast,0,1.568,1.874,1.113,.077,.456,0xefe2c8);
  for(let j=-2;j<=2;j++)bar.box(roast,j*.158,1.657,1.942,.114,.096,.119,0xfce2bb);
  shell(base,loop(4.438),0,.389,0x782326);shell(base,loop(4.629),3.18,4.663,0xf9ebd9);
  for(const [r,y] of [[4.7,3.177],[4.71,4.677],[4.619,4.865]])shell(steel,loop(r),y,y+.121,0x59262b);
  for(let i=0;i<24;i++){
   const q=frame(...ctr,-PI/2+TAU*i/24);q.box(steel,0,1.706,4.422,.104,3.218,.181,0x922223);
   q.box(steel,0,.416,4.411,.117,.815,.197,0x411921);
   q.box(steel,0,2.821,4.416,1.167,.068,.083,0x5b2221);
  }
  for(const [k,str] of ['SHOREDITCH GRIND','COFFEE & COCKTAILS'].entries()){
   for(let i=0;i<str.length;i++){
    const q=frame(...ctr,-.819+PI*k-(.142*(i-(str.length-1)/2)));
    q.box(lights,0,3.94,4.639,.666,.887,.062,0xedd8b7);
    if(str[i]!==' ')sign(q,0,3.94,4.684,.665,.892,text(str[i],'#edd8b7','#421f24','bold 100px Arial',68,96),signage);
   }
  }
  const q=frame(...ctr,-.863);doors(q.shift(0,4.251),0,1.841,2.73);
  q.box(steel,0,5.031,0,7.19,.228,.4,iron);
  for(let i=0;i<5;i++){
   q.box(steel,(i-2)*1.37,5.61,0,.082,1.24,.087,iron);
   const side='GRIND'[i];q.box(steel,(i-2)*1.37,6.174,0,1.31,1.82,.17,0x5b2029);
   sign(q,(i-2)*1.37,6.174,.094,1.293,1.815,text(side,'#9e1930','#ffe2b9','100px Sign, sans-serif',79,94));
  }
  // The second entrance to St Agnes Well.
  const exit=edge([-37.19,-27.2],[-32.93,-24.13]);
  for(const s of [-1,1]){
   exit.box(base,s*2.068,.44,-4.67,.312,.956,10.03,0x617077);exit.box(steel,s*2.068,1.022,-4.67,.328,.097,10.03,nickel);
   exit.box(steel,s*2.05,1.842,0,.154,3.59,.154,iron);
  }
  exit.box(base,0,.041,-4.71,3.8,.092,9.81,iron);exit.box(steel,0,3.45,0,4.4,.652,.129,rail);
  mark(exit,0,3.45,.077,4.39,.649,'↓   Old Street','#122778','#fff');roundel(exit,0,4.732,.027,.878);
  blocks.push(exit.rect(0,-4.67,4.37,10.1));
 }
 grind();
 // St Agnes Well and the brick workshops off City Road. The shop-depth bays, signage,
 // lintels, recessed lights and blind boxes are separate from the shell.
 function warehouse(id,floors,k,tall=false){
  const ring=replace(id),sides=edges(ring),y0=4.19,step=tall?3.69:3.284,top=y0+floors*step+.42;
  shell(masonryEC,ring,-.15,top,k,0x484b4a);
  for(const [j,q] of sides.entries()){
   if(q.w<1.14)continue;
   q.box(base,0,top,.086,q.w+.135,.417,.401,0xb09371);
   q.box(base,0,4.31,.118,q.w+.11,.297,.316,0xb28d68);
   if(q.w<2.36)continue;
   const bays=max(1,round(q.w/(tall?3.21:2.65))),dx=q.w/bays;
   if(id===154856383&&j===12){mural(q,0,13.41,.071,q.w-.57,16.7,0);continue}
   if(id===156211811&&j===3){mural(q,0,6.65,.25,q.w-.43,7.354,1);continue}
   for(let i=0;i<bays;i++){
    const u=dx*(i+.5)-q.w/2,w=dx*(tall?.705:.582),h=step*.69;
    for(let n=0;n<floors;n++){
     const y=y0+step*(n+.543);
     q.panel(base,u,y,.026,w+.228,h+.181,0x3d3430);
     panes(q,u,y,.061,w,h,tall?3:2,2,n%2?0x354049:0x66554a);
     q.box(base,u,y-h*.5-.09,.101,w+.43,.173,.39,0xb4a184);
     q.box(detail,u,y+h*.5+.156,.094,w+.38,.227,.218,0xca8d68);
     q.panel(detail,u,y,.075,w,.057,0x242f30);
     if(tall)q.panel(detail,u,y+.544,.077,w,.059,iron);
    }
    if(tall&&i%2===0)q.box(base,u-dx*.49,(top+4.32)/2,.057,.374,top-4.27,.427,0x774538);
    if(i%4===0){
     const dx=u-w*.576;q.box(base,dx,top+.617,0,1,1.63,.67,k);q.box(base,dx,top+1.46,0,1.178,.211,.841,0x77594b);
     for(let s of [-1,1])pillar(...q.pt(dx+.238*s),.596,.147,0xb66146,top+1.5,6,.127);
    }
   }
   if(q.w>5.76){
    q.box(steel,-q.w*.486,top*.5,.31,.128,top,.137,0x423832);
    for(let i=0;i<floors;i++)q.box(detail,-q.w*.486,y0+i*step,.31,.206,.123,.194,0x6a6154);
   }
  }
  return sides;
 }
 const storefronts=[['#1f3232','#f4c48c',0x315147],['#832535','#fcdbbe',0x9b182c],['#f9cd35','#312644',0xd5983a],['#12264c','#f5eedd',0x28418b],['#e99f9a','#2f1938',0xda6967],['#f3eee0','#273941',0xc8b292]];
 function shop(f,title,j=0,trim=false){
  const [bg,fg,k]=storefronts[j%6],w=f.w-.14,n=max(2,round(w/1.64));
  f.box(base,0,.321,.121,w,.657,.28,k);
  panes(f,0,1.964,.141,w,2.752,n,1,0x523d34);
  f.box(steel,0,3.715,.172,w,.818,.418,k);
  f.box(detail,0,4.075,.18,w+.079,.129,.47,ink);
  sign(f,0,3.704,.395,min(w*.958,11.6),.684,text(title,bg,fg,j%2?'100px Sign, sans-serif':'bold 100px Arial',280,56));
  for(let i=0;i<=n;i++){
   const x=w*(i/n-.5);
   f.box(detail,x,1.974,.24,.125,2.839,.187,k);
   f.box(steel,x,.397,.22,.254,.783,.224,k);
   if(i===n)continue;
   const u=x+w*.5/n;
   f.box(lights,u,3.241,.266,w/n*.902,.056,.099,lamp);
   if(i>0&&i%4!==1){
    f.box(detail,u,1.28,.249,w/n*.966,.089,.092,0x574739);
    for(let l=0;l<6;l++){
     const s=u+(l-2.5)*.178;f.box(detail,s,1.414,.241,.116,.175+rand()*.13,.109,[0xca7353,0x845139,0x3c635f,0xe6be83][l%4]);
    }
    if(i%2===0)f.box(lights,u,2.47,.237,.329,.116,.148,lamp);
   }
  }
  doors(f.shift(0,.245),-w/2+w*.53/n,min(1.58,w/n*.83),2.692);
  if(trim){
   for(let i=0;i<n*3;i++){
    const x=w*(i/(3*n)-.5),q=x+w/(3*n),c=i%2?k:ivory;
    base.q(f.p(x,3.32,.329),f.p(q,3.32,.329),f.p(q,2.79,1.06),f.p(x,2.79,1.06),c);
    f.panel(detail,(x+q)/2,2.694,1.061,q-x,.215,c);
   }
  }
  spill(f,0,1.14,min(w,12),3.998,j%2?0xe18a56:0x85a3c9);
 }
 const works=warehouse(154856383,6,0x89543b,true);
 // An edition of the artist's own screenprint wraps the bakehouse alley.
 // A shallow rail carries the wash of light down to its damp brick plinth.
 {
  const f=works[11],spot=4.059;
  f.box(steel,spot,2.195,.098,5.65,3.221,.105,0x35343c);
  mural(f,spot,2.194,.177,5.457,3.061,0);
  for(const off of [-2.69,2.69])f.box(steel,spot+off,2.167,.221,.081,3.199,.083,0x6a5741);
  for(const off of [-1.82,0,1.82]){
   f.box(steel,spot+off,3.969,.318,.059,.083,.754,ink);
   f.box(steel,spot+off,3.896,.661,.73,.163,.186,iron);
   f.panel(lights,spot+off,3.887,.763,.648,.068,led);
  }
  spill(f,spot,1.13,8.919,5.248,0x45afd8);
 }
 for(const [j,str,i] of [[0,'C I T Y   R O A D',3],[4,'COFFEE  ROASTERS',1],[9,'THE YARD',2],[10,'FRESH  BREAD',0],[12,'EAST LONDON PRESS',0]])if(works[j].w>3)shop(works[j],str,i,j%2===0);
 for(const [j,id] of [156211811,156211813,156211817,156211818,156211821,156211826,156211829,156211832].entries()){
  const e=warehouse(id,j===7?3:2,[0x985038,0xac7c53,0x804639][j%3]);
  shop(e[j===4?1:0],['CITY BAGELS','BIGOLI','CHICKEN HUB','PASTA E PIZZA','C H A M P I O N','BARBE VERTE','N1 • PRINT','VINYL SHOP'][j],j,j%3===0);
 }
 const stalls=[157258529,157258526,157258537,157258532,157258520,157258547];
 for(const [j,id] of stalls.entries()){
  const ring=replace(id);shell(masonryEC,ring,0,4.398,0x8e4c39,iron);
  shop(edges(ring)[j===5?3:0],['SNACK BAR','T4  TEA','SAMEER','CREAMS','SMASHIO','THE BEST KEBAB'][j],j+3,j===2||j===5);
 }
 const corner=warehouse(157258565,1,0x9a6043);shop(corner[1],'FISH & CHIPS',0,true);
 for(const [i,str] of ['CITY CYCLES','RED  LANTERN','THE NIGHT BUS'].entries())shop({...corner[0].shift((i-1)*corner[0].w/3,0),w:corner[0].w/3},str,2*i+1,i===2);
 const pub=warehouse(157258551,2,0x733d31);shop(pub[0],'S I M M O N S   /   OLD STREET',1,true);
 const pass=warehouse(630379337,4,0x826244,true);shop(pass[3],'P A S S O',0,true);
 const club=warehouse(155362965,1,0x533935,true);shop(club[4],'X  O  Y  O',3);mural(club[4],0,6.16,.49,11.94,3.17,1);
 // The small stairs on the south-east corner are not another sixteen-metre office block.
 const stair=replace(971973854),exit2=edges(stair)[0];
 shell(base,stair,0,.63,0x65737b,ink);
 for(const f of edges(stair)){
  f.box(base,0,3.08,0,f.w+.22,.34,.348,iron);f.box(steel,f.w/2,1.58,0,.146,3.17,.156,nickel);
  f.panel(glass,0,1.742,.06,f.w,2.4,0x749cab);f.box(steel,0,1.06,.066,f.w,.085,.168,iron);
 }
 cap(base,stair,3.19,pewter);roundel(exit2,0,4.32,.106,.906);mark(exit2,0,2.683,.254,4.33,.53,'↓  Old Street','#102677','#fff');
 // Street furniture is aligned to the individual crossings, not a regular grid.
 const enamel=(str,code)=>patch('road'+str,460,126,()=>{
  rect(0,0,460,126,'#151c21');rect(6,6,448,114,'#ece8df');rect(12,12,436,102,'#1b2530');rect(15,15,430,96,'#f4f1e8');
  word('LONDON BOROUGH OF ISLINGTON',201,33,319,14,'#252a34');word(str,177,77,302,48,'#111d26');word(code,388,82,89,36,'#c52837');
  for(let x of [21,439])for(let y of [19,107])circle(x,y,2,'#63757c');
 });
 const oldSt=enamel('OLD STREET','EC1'),cityRd=enamel('CITY ROAD','EC1');
 const speedUV=patch('20',118,118,()=>{rect(0,0,118,118,'#40464c');circle(59,59,58,'#f1292a');circle(59,59,47,'#fcfced');word('20',59,59,76,51,'#141d20')});
 const blueUV=patch('arrow',114,114,()=>{rect(0,0,114,114,'#e3e5d8');circle(57,57,52,'#1558ad');word('↙',57,55,66,76,'#fff')});
 const stopUV=patch('bus',133,153,()=>{
  rect(0,0,133,153,'#f4f1e4');circle(66.5,57,46,'#e82931');circle(66.5,57,30,'#f4f1e4');rect(8,46,117,21,'#e82931');word('BUS STOP',66,57,100,13,'#fff');
  word('Old Street',66,130,117,16,'#1a2830');
 });
 const dots=patch('press',72,112,()=>{
  rect(0,0,72,112,'#f2c843');rect(7,7,58,96,'#21252c');word('WAIT',36,27,44,13,'#ea993a');word('PRESS',36,50,35,7,'#eee');circle(36,79,16,'#8a8c83');circle(36,79,12,'#313842');
 });
 function plaque(f,y,uv){f.box(steel,0,y,0,2.462,.683,.112,iron);sign(f,0,y,.068,2.45,.672,uv)}
 function fingers(f,axis=0){
  const [x,z]=f.pt(0);pillar(x,z,4.42,.069,0x3d4d57,-.1);post(x,z);
  f.box(steel,0,.328,0,.189,.771,.19,iron);
  const signs=axis?['←  Old Street','Angel   ↑','↗  Hoxton']:['←   Shoreditch','City Road   ↗','↓   Moorgate'];
  for(let i=0;i<3;i++){
   const dir=i===1?-1:1,y=3.63-i*.323,q=f.shift(0,0,(i-1)*.172);
   q.box(base,.866*dir,y,0,1.68,.297,.112,0x172532);
   mark(q,.866*dir,y,.062,1.634,.278,signs[i],'#132434',i===0?'#ffcd38':'#f4f4ec');
   mark(q.shift(.866*dir,0,PI),0,y,.062,1.634,.278,signs[2-i],'#132434','#f4f4ec');
   q.box(steel,0,y,.017,.17,.103,.119,nickel);
  }
  plaque(f,4.207,axis?cityRd:oldSt);
 }
 fingers(frame(-26.07,-7.15,-2.917));fingers(frame(16.87,-7.07,-2.768),1);fingers(frame(-49.52,-23.94,-.46));
 fingers(frame(-9.43,42.51,-2.48),1);fingers(frame(42.13,18.67,1.19));
 directory(frame(-17.21,-7.094,PI-.34));directory(frame(6.02,16.55,-1.724));directory(frame(-43.67,-22.48,-.26));
 const grating=patch('timetable',87,158,()=>{
  rect(0,0,87,158,'#ecede4');rect(0,0,87,26,'#c52837');word('55   135  243',43,13,75,11,'#fff');
  for(let i=0;i<12;i++)rect(8,32+i*10,53+rand()*19,3,i%2?'#7f8788':'#a8b0af');
 });
 function stop(f){
  const [x,z]=f.pt(0);pillar(x,z,3.7,.063,0xcc1f2b,-.091);post(x,z);
  f.box(steel,0,3.01,0,.663,.765,.114,0xc0c7be);f.box(steel,0,1.684,0,.439,.803,.143,iron);
  for(const a of [0,PI]){const q=f.shift(0,0,a);sign(q,0,3.01,.066,.65,.751,stopUV);sign(q,0,1.684,.077,.419,.786,grating)}
 }
 for(const [x,z,a] of [[-126.8,17.61,-.17],[-34.51,-86.54,-1.798],[102.98,-52.56,-.391],[141.77,-45.15,2.68]])stop(frame(x,z,a));
 // Street lighting: swept outreach, ballast housing, warm LED diffuser and a low bounce.
 function light(x,z,a,h,arms=1){
  const f=frame(x,z,a);pillar(x,z,h,.118,0x4d5a65,-.131,8,.068);pillar(x,z,1.493,.155,0x34444c,-.14,8,.136);post(x,z,.118);
  for(let i=0;i<arms;i++){
   const q=f.shift(0,0,i*PI),u=h>8?1.87:.984;
   rod(steel,q.p(0,h-.81),q.p(u*.38,h-.06),.065,pewter);rod(steel,q.p(u*.38,h-.06),q.p(u,h+.061),.069,pewter);
   q.box(steel,u+.314,h+.06,0,1.02,.132,.417,iron);q.box(lights,u+.31,h-.029,0,.816,.062,.374,i?led:lamp);
   q.box(steel,u+.016,h+.169,0,.328,.123,.2,pewter);
  }
  for(const y of [1.43,1.59])f.box(detail,0,y,0,.202,.068,.202,nickel);
  spill(f,1.12,0,h*1.51,h*1.41,0xe1ad67);
 }
 for(const p of [[-32.24,-4.17,.74,6.27,2],[-24.35,-30.01,.051,7.36],[-4.31,-20.69,.89,7.019,2],[16.21,-.89,1.14,7.231,2],[5.91,22.78,.36,7.49],[-19.63,20.16,1.039,6.714],[-49.91,6.52,1.49,7.944],[-77.11,10.62,1.46,8.46],[-38.31,-17.51,.56,6.39,2],[-35.19,22.56,-1.17,9.52],[17.68,47.19,2.33,9.537],[41.72,8.93,-2.76,9.3],[57.35,-10.27,-1.61,10.37],[77.26,-38.96,1.11,8.53],[11.24,-42.77,1.89,9.93],[-14.6,-64.01,2.91,9.1],[-32.37,-78.13,-.24,8.39],[32.15,-23.39,.821,9.09],[-8.61,66.09,-.06,8.71],[1.67,90.21,3.11,8.5],[-60.23,22.66,-1.71,8.79],[-99.23,14.71,1.45,8.9]])light(...p);
 const lamps=[new T.Color(3.69,.047,.032),new T.Color(3.92,1.68,.026),new T.Color(.016,2.914,1.602)];
 const lenses=make('Unlit signal glass',new T.MeshStandardMaterial({...props,metalness:.14,roughness:.283}),false);
 function signal(x,z,a,ped=0,tall=false){
  const f=frame(x,z,a),ground=survey.ground(x,z),height=tall?5.971:3.994;
  pillar(x,z,height-ground,.078,ink,ground-.07,7,.063);post(x,z,.108);
  function head(u,y,v,d,phase){
   const q=f.shift(u,v,d),off=0x1c2327;
   q.box(base,0,y,.116,.582,1.321,.141,ivory);q.box(steel,0,y,.198,.523,1.264,.125,off);
   q.box(steel,0,y,.024,.29,1.114,.269,0x111e28);
   for(let i=0;i<3;i++){
    const h=y+.392*(1-i);
    rod(detail,q.p(0,h,.259),q.p(0,h,.303),.16,ink,11,.145,true);
    const k=i===phase?lamps[i]:0x101419;
    rod(i===phase?lights:lenses,q.p(0,h,.307),q.p(0,h,.342),.13,k,12,.128,true);
    for(let n=0;n<5;n++){
     const p=(j,l)=>q.p(.155*cos(PI*j/5),h+.158*sin(PI*j/5),l);
     detail.q(p(n,.31),p(n+1,.31),p(n+1,.488),p(n,.488),0x151c21);
    }
   }
  }
  head(0,3.244,0,0,ped===2?0:2);
  if(tall){
   rod(steel,f.p(0,5.75),f.p(-3.119,5.75),.087,iron);rod(steel,f.p(0,4.683),f.p(-2.01,5.75),.053,iron);
   head(-3.04,5.25,0,0,2);
  }
  const q=f.shift(0,0,ped?PI*.46:-PI*.46);
  q.box(base,0,1.115,.123,.196,.33,.14,amber);sign(q,0,1.115,.199,.185,.309,dots);
  if(ped){
   // These are live traffic routes. Only the red waiting figure has an emissive lens.
   q.box(base,0,2.176,.132,.407,.727,.173,ink);
   const y=2.336;
   for(const v of [y,y-.324])q.panel(lenses,0,v,.221,.323,.296,0x0b0e11);
   q.panel(lights,0,y+.097,.228,.057,.055,0xff241d);q.panel(lights,0,y+.012,.228,.062,.106,0xff241d);
   for(const s of [-1,1]){
    rod(lights,q.p(s*.017,y-.029,.23),q.p(s*.033,y-.111,.23),.013,0xff241d,4);
    rod(lights,q.p(s*.027,y+.038,.23),q.p(s*.054,y-.017,.23),.012,0xff241d,4);
   }
  }
 }
 for(const p of [[-51.92,7.28,-1.5],[-15.3,22.06,1.989,1],[-17.88,33.5,-1.02,1],[-1.96,28.28,2.13,1],[-7.46,38.316,2.253,2],[5.79,49.69,-2.69,1],[-5.47,52.16,.385,1],[9.36,52.51,-2.521,2],[18.76,52.05,-2.58,1],[18.86,31.32,-2.547,1],[30.204,2.331,.616,1],[20.103,3.319,.562,2],[45.22,13.25,-2.652,1],[47.391,3.163,-2.713,1],[50.55,-8.6,1.317,1],[54.68,-21.76,1.132,1],[39.82,-28.15,-1.11,2],[29.46,-25.05,-1.079,0,true],[1.02,-34.3,2.201,1],[4.524,-47.826,-.93,1],[-9.734,-27.02,2.157,1],[-9.67,-42.29,-.692,1],[1.566,23.813,1.842,1],[-63.82,9.87,1.46,1],[-60.121,18.86,-1.762,2]])signal(...p);
 for(const [x,z,a] of [[-27.29,-56.71,-1.63],[-59.75,6.34,1.43],[2,74,-.058],[68.21,-17.14,1.287]]){
  const f=frame(x,z,a);pillar(x,z,3.397,.06,iron,-.071);post(x,z);f.box(steel,0,2.966,.04,.81,.81,.158,pewter);sign(f,0,2.966,.124,.806,.806,speedUV);
 }
 for(const [x,z,a] of [[-3.84,-41.07,2.087],[27.71,16.44,.57],[32.711,8.55,-2.596],[29.170,-.334,.461],[49.27,-19.303,1.151],[5.78,53.05,.34],[-4.37,62.312,-.034]]){
  const q=frame(x,z,a);q.box(base,0,.459,0,.51,.978,.326,0xdccfa7);q.box(steel,0,.114,0,.606,.268,.456,ink);
  q.panel(lights,0,.391,.165,.453,.338,0xffce39);sign(q,0,.73,.169,.432,.432,blueUV);post(x,z,.231);
 }
 // Rain gardens, timber stools and scattered blades of purple moor-grass.
 const sprigs=make('Rain gardens',new T.MeshLambertMaterial({...props,emissive:0x101805}),false);
 function garden(x,z,a,w,tree=0){
  const f=frame(x,z,a),depth=1.47,corners=.46;
  const ring=[[-w/2+corners,depth/2],[w/2-corners,depth/2],[w/2,.18],[w/2,-.18],[w/2-corners,-depth/2],[-w/2+corners,-depth/2],[-w/2,-.18],[-w/2,.18]].map(p=>f.pt(...p));
  blocks.push(f.rect(0,.176,w,depth+.487));
  shell(base,ring,0,.471,0x6d665d,0x493532);
  for(const q of edges(ring)){q.box(steel,0,.459,0,q.w+.023,.091,.117,0xa48c76);q.panel(detail,0,.097,.009,q.w,.043,0x393230)}
  for(let j=0;j<5;j++)f.box(base,0,.505,.691+j*.104,w-.941,.081,.09,j%2?0x996441:0xac8156);
  for(const s of [-1,1]){
   f.box(steel,s*(w/2-.782),.392,.936,.067,.127,.432,ink);f.box(steel,s*(w/2-.782),.613,.926,.05,.054,.482,iron);
   for(const d of [.756,1.131])f.box(steel,s*(w/2-.782),.563,d,.052,.225,.044,iron);
  }
  f.box(lights,0,.347,.753,w-1.463,.037,.031,0xffac56);spill(f,0,1.19,w,.981,0xea8849);
  for(let j=0;j<w*18;j++){
   const x=(rand()-.5)*(w-.702),z=rand()*1.065-.6,h=.173+rand()*.496,k=[0x688346,0x85995a,0x425e38,0x5d812e,0x647042][j%5];
   const p=f.p(x,.472,z);
   for(let i=0;i<6;i++){
    const a=TAU*rand(),r=.071+rand()*.11,d=cos(a)*r,b=sin(a)*r,u=x+d*.53,v=z+b*.53;
    const q=f.p(u-b*.19,.472+h*.63,v+d*.19),s=f.p(u+b*.19,.472+h*.61,v-d*.19);
    sprigs.q(p,q,f.p(x+d*1.61,.47+h*(.79+rand()*.43),z+b*1.61),s,k);
   }
   if(j%4===0){
    const k=rand()>.36?0xe0b666:0xba79b8;
    sprigs.q(f.p(x-.011,.59+h*.53,z),f.p(x+.026,.59+h*.48,z),f.p(x+.079,.6+h*1.49,z+.012),f.p(x+.042,.6+h*1.38,z+.022),k);
   }
  }
  if(tree)extraTrees.push([x,z,tree,1974+extraTrees.length*317]);
 }
 for(const p of [[-31.21,-15.81,-.31,4.53,6.91],[-23.61,-6.53,-.199,3.253],[-40.12,-4.37,-.166,6.14,8.57],[-58.44,1.39,-.141,6.143,7.611],[-51.18,-17.21,-.191,4.705,6.64],[-21.38,-31.81,1.109,4.482,7.09],[-6.24,-21.661,.544,3.537],[.826,-18.8,.587,3.51],[17.468,-11.11,.294,3.963,6.314],[-22.497,2.98,.89,4.334,6.451],[11.521,5.112,2.116,4.289],[-40.01,2.508,-.17,4.108],[-25.12,-28.012,-.741,3.826],[-45.85,-19,.072,3.7],[-63.76,-11.294,-.146,3.653],[26.119,42.54,2.036,3.904,6.6],[49.115,-3.051,2.1,3.572],[34.32,-39.282,.471,3.21,5.81]])garden(...p);
 function bin(f){
  let [x,z]=f.pt(0);post(x,z,.312);pillar(x,z,.942,.308,ink,0,12,.292);
  for(const h of [.097,.666,.91])pillar(x,z,.031,.312,0xc29749,h,12);
  rod(steel,f.p(0,.935),f.p(0,1.084),.318,0x364044,12,.202,true);
  for(const side of [0,PI]){
   const q=f.shift(0,0,side);
   q.box(base,0,.793,.27,.342,.165,.092,0x111419);
   sign(q,0,.527,.315,.346,.089,text('L I T T E R','#222932','#ffda85','bold 100px Arial',117,36));
  }
 }
 for(const p of [[-18.39,-6.31,-2.71],[-33.77,-13.07,-.74],[6.25,12.77,-.37],[-14.17,14.93,.62],[-47.6,-21.98,-.591],[16.21,-8.57,2.24],[48.56,-1.64,.243],[-4.81,-24.867,.371]])bin(frame(...p));
 function hoop(f){
  const p=(x,h)=>f.p(x,h,0);for(const s of [-1,1]){
   rod(steel,p(.395*s,0),p(.395*s,.741),.037,pewter,6);
   rod(steel,p(.395*s,.741),p(.31*s,.839),.037,nickel,6);
   rod(steel,p(.395*s,.521),p(.395*s,.617),.039,0xe8a42d,6);
  }
  rod(steel,p(-.31,.84),p(.31,.84),.036,nickel,6);rod(steel,p(-.395,.32),p(.395,.32),.024,iron,6);
 }
 // Different locked frames: chain stays, spokes, tyres, step-through tubes and delivery boxes.
 function bike(f,k,n){
  const p=(x,y,z=0)=>f.p(x,y,z),tube=(a,b,r,col)=>rod(detail,p(...a),p(...b),r,col,5);
  for(const x of [-.52,.52]){
   const point=(a,d,z)=>p(x+cos(a)*d,.332+sin(a)*d,z);
   for(let i=0;i<22;i++){
    const a=i*TAU/22,b=(i+1)*TAU/22;
    for(const side of [-.023,.023]){
     detail.q(point(a,.331,side),point(b,.331,side),point(b,.289,side),point(a,.289,side),0x171d21);
     detail.q(point(a,.293,side),point(b,.293,side),point(b,.279,side),point(a,.279,side),0xb6bbbd);
    }
    detail.q(point(a,.331,.023),point(b,.331,.023),point(b,.331,-.023),point(a,.331,-.023),ink);
    if(i%2===1)detail.q(p(x,.326,-.03),point(a,.29,0),point(a+.028,.29,0),p(x,.335,.03),pewter);
   }
  }
  const a=[-.52,.332],b=[-.081,.28],c=[-.183,.834],d=[.373,.811],e=[.52,.332];
  for(const [x,y] of [[a,b],[a,c],[b,c],[b,d],[n%2?[-.142,.533]:c,d],[d,e]])tube(x,y,.031,k);
  tube([-.183,.828],[-.211,.941],.022,nickel);tube(d,[.322,1.041],.023,ink);
  tube([.336,1.041,-.256],[.336,1.041,.256],.019,iron);
  f.box(detail,-.211,.943,0,.226,.059,.166,ink);f.box(detail,.434,.841,0,.076,.076,.098,ivory);
  tube([-.08,.28,-.098],[-.08,.28,.101],.059,iron);tube([-.08,.28,.101],[.003,.149,.101],.015,pewter);
  f.box(steel,.006,.142,.143,.056,.032,.112,ink);
  if(n%3===1){f.box(base,-.58,.801,0,.386,.267,.349,k);f.box(detail,-.58,.942,0,.391,.03,.361,ink);f.box(lights,-.789,.771,0,.019,.068,.147,0xea3937)}
 }
 function rack(x,z,a,n){
  const q=frame(x,z,a);blocks.push(q.rect(0,0,n*.97,1.947));
  for(let i=0;i<n;i++){
   const f=q.shift((i-(n-1)/2)*.97,0,PI/2);hoop(f);
   if(i%4!==2)bike(f.shift(0,-.183,rand()<.5?PI:0),[0xaaeb22,0xf14a28,0x0cabb3,0x4852a2,0xf8c75b][i%5],i);
  }
 }
 for(const p of [[-31.42,-18.49,-.176,4],[-35.47,-3.026,.124,4],[-46.024,1.273,-.127,6],[10.816,-15.713,.44,4],[-16.35,9.489,1.121,3],[1.817,17.177,-.354,3],[-57.298,-15.27,-.117,5]])rack(...p);
 // Independent print culture: paste-ups, tiny event listings and a pavement handbill rack.
 const posters=[];
 for(let i=0;i<5;i++)posters.push(patch('event'+i,192,266,c=>{
  const bg=['#652aa5','#ffe823','#f44536','#123534','#231b3c'][i],fg=['#d6f335','#1d1a21','#fff3d8','#ed8972','#88ebe9'][i];
  rect(0,0,192,266,bg);word('E C 1   /   F R I   2 2 : 0 0',96,15,163,10,fg,'100px Mono');
  c.save();c.translate(96,108);
  for(let j=0;j<13;j++){
   c.rotate(.506+i*.018);c.fillStyle=j%3?fg:'#fff3d8';c.beginPath();c.ellipse(47,0,33,4+j*.69,.24,0,TAU);c.fill();
  }
  circle(0,0,32,bg);circle(0,0,22,fg);circle(0,0,12,bg);circle(-1,0,4,fg);c.restore();
  word(['FLOODLIGHT','RECORD FAIR','LOST SIGNAL','OPEN STUDIOS','ELECTRO!'][i],96,201,171,39,fg,'100px Sign, sans-serif');
  word(['F O U R   F L O O R S','D I G   T I L   D A W N','A F T E R   H O U R S','S C R E E N   P R I N T','A L L   N I G H T'][i],96,239,163,9,fg,'100px Mono');
  for(let k=0;k<187;k++)rect(192*rand(),266*rand(),rand()*4,rand()*1.4,'#fbeeae5a');
  for(let k=0;k<4;k++)rect(12+42*k,253,29,2,fg);
 }));
 function pasted(f,u,y,v,w,count,first){
  const b=w/count;
  f.box(base,u,y,v,w+.051,b*1.478,.064,iron);
  for(let i=0;i<count;i++){
   const k=(first+i)%5,x=u+(i-(count-1)/2)*b;
   sign(f,x,y,v+.042,b*.989,b*1.399,posters[k],painted);
   if(i%3===1)sign(f,x-b*.28,y-b*.26,v+.051,b*.518,b*.751,posters[(k+2)%5],painted);
  }
 }
 const lift=frame(4.79,-13.38,-2.109);pasted(lift.shift(0,0,PI*.5),0,1.599,2.895,3.367,3,1);
 pasted(lift.shift(0,0,-PI*.5),0,1.674,2.9,3.379,3,3);
 const tube=frame(-6.03,5.13,PI-.268);pasted(tube.shift(6.68,0,-PI/2),3.748,1.709,.298,3.969,4,3);
 pasted(tube.shift(-6.68,0,PI/2),-3.948,1.634,.318,3.691,4,1);
 pasted(works[4],-4.71,1.48,.426,4.181,4,2);pasted(corner[2],0,1.84,.251,6.97,6,2);
 const flyer=frame(-24.332,-11.486,-2.927);
 function newspaper(q,j){
  const k=[0x193e7c,0xb92331,0x2f8175][j];
  q.box(steel,0,.516,0,.563,1.055,.423,k);q.box(steel,0,1.079,0,.606,.122,.47,ink);
  q.box(detail,0,.823,.185,.501,.268,.093,ink);q.box(detail,0,.762,.193,.39,.132,.117,ivory);
  sign(q,0,.362,.219,.367,.492,posters[j],painted);sign(q.shift(0,0,PI),0,.489,.217,.493,.678,posters[j+2],painted);
  mark(q,0,1.018,.227,.487,.109,['THE CITY','LONDON','EAST • FREE'][j],['#173274','#bb1737','#14705e'][j],'#fff');
 }
 for(let i=0;i<3;i++)newspaper(flyer.shift((i-1)*.638,0),i);blocks.push(flyer.rect(0,0,1.94,.492));
 // The promenade's bands of stainless studs lead into the entrance.
 const queue=frame(-6.03,5.13,PI-.268);
 for(const s of [-1,1]){
  for(let i=0;i<14;i++)queue.flat(detail,s*4.134,.012,6.49+i*.398,.277,.064,0x9c9e97);
  for(let i=0;i<2;i++){
   const u=s*(6.431+i*1.717),v=11.808;const [x,z]=queue.pt(u,v);
   pillar(x,z,.953,.094,0x65737c,0,9);pillar(x,z,.094,.096,ivory,.751,9);
   rod(steel,[x,.936,z],[x,.987,z],.098,nickel,9,.041,true);post(x,z,.103);
  }
 }
 // Payphone-red post box at the west end of the plaza.
 const box=frame(-46.03,-18.27,-.432);post(...box.pt(0),.344);
 for(const [h,y,r,k] of [[.201,0,.33,ink],[1.044,.2,.311,0xd62330],[.093,1.237,.357,scarlet],[.076,1.33,.335,scarlet]])pillar(...box.pt(0),h,r,k,y,18);
 rod(steel,box.p(0,1.399),box.p(0,1.453),.326,scarlet,18,.13,true);box.box(detail,0,1.07,.304,.369,.092,.059,ink);
 sign(box,0,.743,.325,.22,.295,grating);box.box(steel,.188,.483,.247,.049,.091,.043,amber);
 // Movement follows the two-way carriageways, not the former gyratory. Westbound traffic
 // crosses the east side on the outer carriageway, with the protected track outside it.
 const inbound=[[-172,32.19],[-98,19.27],[-69,14.31],[-55,11.04],[-46,9.93],[-39.2,10.75],[-33.75,12.88],[-19.3,22.26],[-8.31,30],[-1.62,34.37],[3.18,37.08],[5.89,37.61],[8.54,34.24],[16.66,20.67],[21.46,12.37],[24.11,7.21],[26.5,.61],[28.39,-5.16],[26.99,-10.85],[29.18,-14.66],[38.3,-16.02],[44.71,-21.63],[57.91,-25.65],[65.07,-27.12],[107.61,-44.1],[120.63,-53.2],[138,-56.24],[178,-71.2]];
 const outbound=[[181,-68.28],[139,-51.86],[120.13,-41.1],[110.24,-40.9],[93.03,-34.23],[63.51,-20.47],[52.4,-12.11],[48.21,-9.73],[43.44,-4.88],[37.61,4.47],[29.52,17.99],[21.25,30.74],[16.46,36.93],[12.01,40.34],[8.38,41.27],[5.48,41.82],[.22,39.07],[-12.36,31.05],[-34.79,15.98],[-42.79,13.33],[-50.71,13.67],[-75.88,18.73],[-119.23,26.69],[-179,37.05]];
 const south=[[-72.12,-186.38],[-66.79,-180.42],[-57.27,-166.83],[-49.96,-146.16],[-40.82,-135.41],[-32.65,-111],[-27.06,-93.8],[-18.01,-58.65],[-14.89,-52.6],[-10.46,-49.8],[-3,-47.18],[7.55,-41.5],[8.77,-36.02],[20.78,-26.37],[27.98,-21.52],[34.32,-17.95],[38.62,-15.63],[41.07,-10.73],[44.89,-2.81],[42.09,2.67],[37.31,11.42],[29.6,23.14],[23.95,32.48],[19.98,39.1],[10.17,56.43],[8.04,60.1],[2.21,64.44],[.043,71.04],[-1,82.3],[-.89,98.11],[2.43,130.62],[7.09,175.12]];
 const north=[[7.55,211],[4.22,185.73],[.22,145.58],[-3.99,99.41],[-4.32,78.1],[-2.8,68.8],[-.85,62.34],[-.88,52.35],[-.11,49.21],[7.69,41.26],[11.42,35.43],[19.58,21.93],[24.57,14.51],[29.39,8.21],[33.4,3.46],[34.86,-.46],[36.56,-9.18],[34.42,-12.21],[25.79,-15.54],[17.61,-20.44],[6.38,-28.19],[-1.7,-33.32],[-10.41,-39.37],[-13,-42.9],[-15.45,-47.44],[-20.99,-55.66],[-30.74,-93.59],[-37.83,-117.62],[-45.65,-125.77],[-52.61,-140.62],[-61.31,-161.59]];
 const cycle=[[-75.1,22.67],[-51.1,20.13],[-46.31,20.58],[-41.74,21.65],[-37.06,23.72],[-19.11,35.41],[-8.73,31.66],[.97,28.96],[5.99,27.15],[11.3,23.06],[21.71,5.28],[26.7,-.29],[28.9,-5.06],[25.37,-7.43],[5.99,-24.04],[6.11,-26.86]];
 const other=[[89.51,-24.28],[65.37,-14.5],[62.33,-12.67],[59.3,-10.18],[55.58,-6.78],[52.95,-3.33],[48.76,4.94],[45.21,10.76],[17.39,50.31],[17.01,53.46],[14.15,58.17],[12.6,60.6],[5.47,70.19],[3.72,73.91],[1.95,78.96]];
 const cycleN=[[-12.62,-60.18],[-9.21,-59.71],[-1.01,-53.87],[8.42,-47.91],[33.11,-32.42],[39.72,-29.55],[45.08,-28.93],[54.61,-31.31],[63.9,-35.09],[104.71,-51.67]];
 // The motor routes cross at two signals. Stagger the entry points and lock headways
 // so successive vehicles keep their slots through both junctions, even after a wrap.
 const traffic=[inbound,outbound,south,north,cycle,other,cycleN].map((points,i)=>{
  const count=[9,10,8,9,6,6,4][i];
  const length=points.reduce((s,p,j)=>s+(j?dist(points[j-1],p):0),0);
  const speed=i<4?length/(count*7.3):[4.42,4.68,4.31][i-4];
  // Double-deckers use the outer bend: the inside refuge is too tight for their wheelbase.
  const fleet=i>3?['bike']:i===0?['van','car','cab','car','cab']:i%2?['cab','bus','car','van','car']:['bus','car','cab','car','van'];
  return {points,count,speed,fleet};
 });
 // Keep the full painted track through the crossing, but end the animated streams
 // at the give-way points: the shared cyclist animation cannot wait for a green.
 traffic[4].points=cycle.slice(0,6);traffic[4].count=3;
 traffic.push({points:cycle.slice(7,11),count:3,speed:4.08,fleet:['bike']});
 const paint=roadPainter(ctx,data,survey,make),white=0xefeadd;
 function stripe(a,b,d,k=white,h=.012,roadOnly=false){const f=edge(a,b);paint(f.rect(0,0,f.w,d),k,h,roadOnly)}
 function along(line,step,fn,start=0){
  let offset=start;
  for(let i=1;i<line.length;i++){
   const f=edge(line[i-1],line[i]);if(f.w<.001)continue;
   for(;offset<f.w;offset+=step)fn(f.shift(offset-f.w/2,0));offset-=f.w;
  }
 }
 function ribbon(line,offset,w,k,h=.012,roadOnly=false){
  const points=line.map((p,i)=>{
   const a=span(line[max(0,i-1)],line[i?i:1]),b=span(line[i<line.length-1?i:i-1],line[min(i+1,line.length-1)]);
   let x=-sin(a)-sin(b),z=cos(a)+cos(b),s=2/max(1.1,x*x+z*z);
   return [-1,1].map(d=>[p[0]+x*(offset+d*w/2)*s,p[1]+z*(offset+d*w/2)*s]);
  });
  for(let i=1;i<points.length;i++)paint([points[i-1][0],points[i-1][1],points[i][1],points[i][0]],k,h,roadOnly);
 }
 function glyph(f){
  const point=(x,z)=>f.pt(x*1.56,z*1.02),stick=(a,b,w=.062)=>stripe(point(...a),point(...b),w,white,.015);
  for(const x of [-.424,.424]){
   const p=t=>point(x+.26*cos(t),.26*sin(t));for(let i=0;i<14;i++)stripe(p(i*TAU/14),p((i+1)*TAU/14),.057,white,.014);
  }
  for(const [a,b] of [[[.42,0],[.12,-.36]],[[.11,-.36],[.26,-.54]],[[-.42,0],[-.17,-.38]],[[-.17,-.38],[.18,-.28]],[[-.22,-.5],[-.05,.07]],[[-.29,-.51],[-.1,-.51]],[[-.424,0],[-.05,.07]],[[-.05,.07],[.18,-.28]]])stick(a,b);
  for(const s of [-1,1])stripe(f.pt(1.78,0),f.pt(1.24,s*.43),.109,white,.016);
 }
 const bikeWest=[[-113.21,30.22],[-84.17,25.26],[-75.1,22.67],[-51.1,20.13],[-46.31,20.58],[-41.74,21.65],[-37.06,23.72],[-19.11,35.41],[-8.73,31.66],[.97,28.96],[5.99,27.15],[11.3,23.06],[21.71,5.28],[26.7,-.29],[28.9,-5.06]];
 for(const [track,width,colour] of [[bikeWest,2.31,0x2286a2],[other,2.458,0x2b8bad],[cycleN,1.925,0x237f96],[cycle.slice(-4).reverse(),1.866,0x217993],[[[6.58,40.95],[6.1,27.1]],2.07,0x23778b]]){
  ribbon(track,0,width,colour,.005);
  for(const side of [-1,1])ribbon(track,side*(width/2-.051),.109,white,.01);
  along(track,18.21,glyph,5.26);
 }
 function dash(line,d=2.02,r=5.73,w=.139){along(line,r,f=>paint(f.rect(0,0,d,w),white,.014,true),1.36)}
 const west=[[-147,29.79],[-96.79,20.76],[-60.3,13.86],[-50.82,12.04],[-45.33,11.6],[-38.52,12.71],[-34.9,14.12],[-26.2,19.61],[-11.39,29.77],[-2.74,35.95],[6.58,40.95]];
 const nx=[[-42.3,-125.72],[-35.88,-117.31],[-31.93,-104.94],[-27.54,-89.45],[-20.77,-60.48],[-18.25,-53.55],[-13.45,-47.83],[-5.76,-47.46],[7.81,-40.41],[25.34,-31.34],[36.72,-25.2],[45.17,-22.6]];
 const sx=[[-2.67,80.65],[-1.83,70.67],[1.52,63.47],[.7,51.89],[1.38,49.78],[6.58,40.95],[10.05,34.69],[23.02,13.64],[26.67,-.29]];
 const es=[[43.62,-3.32],[40.81,1.81],[36.36,10.04],[28.29,22.22],[22.77,31.6]];
 const streetE=[[64.89,-25.26],[71.77,-27.63],[92.94,-36.3],[105.19,-41],[111.85,-43.8]];
 for(const line of [west,nx,sx,es,streetE,[[4.27,162.6],[.52,126.99],[-2.41,95.9],[-2.67,80.65]],[[7.81,-40.41],[8.28,-35.11],[22.43,-25.09],[34.46,-18.14]],[[45.17,-22.6],[57.92,-26.63],[64.89,-25.26]],[[60.3,-18.9],[40.83,-10.5],[26.22,-15.69],[17.65,-20.37]]])dash(line);
 for(const line of [west,nx.slice(6),es,sx.slice(0,7)])for(const k of [-1,1])for(const d of [2.863,3.104])ribbon(line,d*k,.084,0xc03638,.013,true);
 for(const [line,d] of [[nx.slice(0,5),6.38],[streetE,6.83]])for(const k of [-1,1]){
  for(const b of [d-.22,d])ribbon(line,b*k,.093,0xbb3136,.013,true);
  along(line,6.12,f=>paint(f.rect(0,k*3.14,2.06,.13),white,.017,true));
 }
 // Interlocked yellow hatching, confined to the carriageway rather than across the refuges.
 for(const [x,z,w,d,a] of [[39.5,-13.76,15.44,11.82,.485],[8.87,39.6,9.11,8,.496],[-17.04,-52.51,8.62,7.28,.562]]){
  const f=frame(x,z,a),k=0xf0b62c;
  for(const s of [-1,1]){
   for(let i=-w/2-d/2+.661;i<w/2+d/2;i+=2.05){
    const l=max(-d/2,-w/2-i),r=min(d/2,w/2-i);stripe(f.pt(i+l,s*l),f.pt(i+r,s*r),.117,k,.017,true);
   }
   paint(f.rect(s*w/2,0,.141,d),k,.017,true);paint(f.rect(0,s*d/2,w,.141),k,.017,true);
  }
 }
 function arrow(x,z,a,turn=0){
  const f=frame(x,z,a);paint(f.rect(-.41,0,2.25,.186),white,.017,true);
  paint([f.pt(.47,-.493),f.pt(1.77,0),f.pt(.47,.493),f.pt(.681,0)],white,.018,true);
  if(turn){stripe(f.pt(-.69,0),f.pt(.08,.793*turn),.16,white,.016,true);paint([f.pt(-.35,.881*turn),f.pt(.583,1.231*turn),f.pt(.167,.426*turn)],white,.017,true)}
 }
 for(const a of [[-32.4,13.67,.599],[-59.38,15.15,2.961],[-26,29.1,-2.572],[11.34,35.16,-1.04],[19.51,16.94,-1.047,-1],[31.58,19.99,2.141],[34.99,13.61,2.141,1],[24.48,-30.12,.51],[61.67,-26,-.14],[66.18,-22.08,2.8],[17.7,-19.13,-2.62],[.76,58.8,-1.58],[-.23,92.85,1.506],[-22.55,-76,1.351],[-24.6,-69,-1.837]])arrow(...a);
 const crossText=text('L O O K   R I G H T   →','#383d42','#eeeedd','bold 100px Arial',310,46);
 function crossing(a,b){
  const f=edge(a,b);
  for(const s of [-1,1]){
   const n=round(f.w/.734);for(let i=0;i<n;i++)paint(f.rect(f.w*((i+.5)/n-.5),s*1.958,.231,.212),white,.021,true);
   paint(f.rect(f.w*s*.204,s*3.161,f.w*.416,.239),white,.019,true);
   const x=(f.w*.5+.354)*s,y=survey.ground(...f.pt(x));
   paint(f.rect(x,0,1.023,3.89),0xc3886e,.014);
   for(let i=0;i<4;i++)for(let j=0;j<21;j++)f.flat(detail,x+i*.22-.331,y+.021,-1.773+.175*j,.067,.067,0x854935);
   f.shift(s*(f.w/2-.54),0,PI/2*s).flat(painted,0,survey.ground(...f.pt(s*(f.w/2-.54)))+.03,0,2.652,.447,ivory,crossText);
  }
 }
 for(const [a,b] of [[[-4.4,27.2],[-15.7,38.54]],[[5.12,53.98],[-5.47,48.98]],[[15.29,58.7],[7.05,54.87]],[[46.73,11.65],[31.22,2.63]],[[29.44,1.5],[22.22,-2.64]],[[-5.43,-26.72],[1.66,-37.69]],[[2.37,-38.76],[9.67,-49.79]],[[-63.32,10.68],[-61.95,18.59]]])crossing(a,b);
 const paths=[];
 function lane(count,points,spread=.51,still=false){paths.push({points,count,spread,still})}
 lane(18,[[-88.65,1.4],[-60.07,-3.17],[-34.61,-8.04],[-21.04,-10.16],[-14.81,-10.44],[-10.42,-9.94],[-9.21,-6.22]]);
 lane(14,[[-34.65,-8.6],[-26.18,-13.45],[-13.83,-18.61],[-11.15,-20.83],[-5.43,-26.72]]);
 lane(14,[[-34.02,-87.4],[-27,-57.89],[-24.04,-44.81],[-16.74,-27.97],[-11.15,-20.83],[.1,-11.14],[6.19,-5.55],[13.46,-4.57],[19.65,-4.81]]);
 lane(11,[[-28.137,-14.312],[-21.93,-16.6],[-16.72,-15.97],[-11.08,-13.58],[-6.2,-11.92],[1.34,-8.08],[8.78,-4.1]]);
 lane(12,[[-74,-7.23],[-53.3,-10.66],[-42.6,-15.65],[-38.18,-21.28],[-29.51,-24.08],[-20.17,-19.42],[-14.05,-16.58]]);
 lane(12,[[-63.21,5.73],[-43.76,4.73],[-36.31,5.88],[-30.09,9.79],[-21.4,17.66],[-16.29,20.73],[-11.09,21.33],[-4.1,26.6]]);
 lane(10,[[20,-2.56],[8.33,19.49],[4.15,23.43],[-3.799,26.37],[-11.09,21.33],[-24.91,3.58],[-34.61,-8.04]]);
 lane(10,[[7.21,-2.78],[4.45,1.73],[7.26,11.5],[7.55,16.93],[2.83,20.61],[-6.66,22.3]]);
 lane(10,[[-60.1,23.74],[-50.7,23.58],[-42.22,26.5],[-29.19,35.21],[-18.34,41.43],[-9.4,47.23],[-11.07,51.72],[-10.92,57.16]]);
 lane(10,[[3.46,96.68],[2.96,79.82],[8.09,69.07],[16.28,59.16],[24.58,47.33],[29.73,40.52],[34.15,33.19],[40.45,22.18],[47.52,12.08],[51.24,6.42],[57.15,-5.62],[62.52,-10.07]]);
 lane(10,[[-16.33,-80.88],[-12.89,-67.05],[-6.02,-64.07],[2.32,-57.55],[26.17,-41.94],[39.21,-34.43],[47.27,-32.01],[66.46,-36.99],[92.86,-48.85]],.34);
 lane(5,[[-17.25,-11.68],[-14.91,-12.28],[-10.05,-12.57]],0,true);
 lane(4,[[-37.54,-28.1],[-39.88,-24.81]],0,true);
 lane(4,[[16.57,-2.74],[17.7,-.39]],0,true);
 lane(5,[[-10.47,23.84],[-5.05,25.6]],0,true);
 const views=[
  {name:'Silicon Roundabout',x:-22.36,z:-20.88,yaw:2.482,pitch:.224},
  {name:'City Road',x:15.23,z:4.87,yaw:-1.033,pitch:.218},
  {name:'White Collar Factory',x:-6.12,z:-16.06,yaw:-2.453,pitch:.405},
  {name:'Bézier',x:9.63,z:15.44,yaw:2.63,pitch:.39},
  {name:'Atlas Building',x:-15.74,z:-22.98,yaw:-.058,pitch:.241}
 ];
 const route=[[-27.37,-14.75],[-22.36,-20.88],[-15.74,-22.98],[-11.6,-19.45],[-6.12,-16.06],[-2.98,-10.47],[6.49,-4.29],[15.23,.82],[15.23,4.87],[9.63,15.44],[5.16,19.44],[-1.63,20.8],[-10.56,21.91],[-22.71,9.44],[-27.95,-4.39],[-27.37,-14.75]];
 for(const skin of skins)skin.emit(scene);
 return {views,blocks,blockers,omit,paths,traffic,route,bounds:[-132,-119,151,117],trees:[...data.trees,...extraTrees],
  postcard:{name:'Old Street roundel',at:target,range:107},
  update({time,night,reduced}){motion.value=reduced?2.4:time;lights.mat.color.setScalar(.99+night*.47);painted.mat.emissiveIntensity=.083+.371*night}
 };
}
