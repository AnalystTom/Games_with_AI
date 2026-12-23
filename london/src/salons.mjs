// Hyde Park, 1851. Court studies after the Illustrated London News panorama
// (India, France, Belgium, Turkey & Persia) and the views of Pugin's court.
// The goods and their order are a staging, not a facsimile of the catalogue.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';

const {min,max,sin,cos,abs,PI,sqrt}=Math, turn=2*PI, sides=[-1,1];
const swatch=(x,y,w,h,p=4)=>[(x+p)/2048,1-(y+h-p)/2048,(w-2*p)/2048,(h-2*p)/2048];
const title=i=>swatch(i%4*512,(i>>2)*84,512,84,3), ticket=i=>swatch(i%8*256,672+(i>>3)*92,256,92),
 rug=i=>swatch(i*256,1040,256,392), enamel=i=>swatch(320*i,1432,320,216),
 damask=i=>swatch(1280+i*256,1432,256,216), colour=i=>swatch(i*192,1648,192,112,3),
 vine=swatch(1536,1648,512,112), oak=swatch(0,1760,512,288,8), silk=swatch(512,1760,512,288,8),
 marble=swatch(1024,1760,512,288,8), solid=swatch(1740,1824,64,64);
const white=0xffffff, cream=0xffebc4, gold=0xffc15d, gilt=0xffde89, bronze=0xc27c35,
 silver=0xd7e4ea, copper=0xe39355, brass=0xdb9740, wood=0x9f5932, walnut=0x6f3723, ebony=0x3d2420,
 dark=0x272729, red=0xb02737, plum=0x80213c, indigo=0x234775, teal=0x19636a, celadon=0x499794,
 biscuit=0xfff6dc, azure=0x4d8fb1, emerald=0x265749, wine=0x6c1c23, zinc=0x43505b;
const lustre=new Map([[gold,245],[gilt,225],[brass,235],[bronze,215],[silver,227],[copper,220],[zinc,179],[biscuit,142],[cream,80],[wood,74],[walnut,81],[ebony,78]]);
const loom=[red,indigo,teal,plum,cream,celadon,bronze,emerald,wine,azure];
// Bay numbers start at the crossing. First row runs down the nave, second
// down the transept. The elbow is a single pavilion with two public fronts.
const courts=[
 {x:-1,z: 1,n:[0,3,2,4,1,5,6,1,10,2,5,9],t:[0,1,4,2,3,6,7],body:walnut,cloth:red,trim:gold},
 {x:-1,z:-1,n:[8,15,14,12,10,9,13,11,30,13,14,12],t:[8,10,9,11,13,30,12],body:wood,cloth:emerald,trim:brass},
 {x: 1,z: 1,n:[16,17,18,19,16,20,31,22,21,23,18,28],t:[16,18,17,19,20,31,23],body:cream,cloth:indigo,trim:gold},
 {x: 1,z:-1,n:[24,29,25,26,27,21,28,22,23,31,27,19],t:[24,25,27,29,26,28,22],body:teal,cloth:plum,trim:gilt}
];

export function salons(root,ctx,hall){
 const B=hall.bay, atlas=ctx.tex('salons'), lots=[];
 // One finish channel lets a turned vase, its gilt collar and the velvet it
 // stands on share the same indexed draw, but catch the light differently.
 const finish=new LitSurface({map:atlas,vertexColors:true,side:T.DoubleSide});
 finish.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`float polish=vColor.a;
    float roughnessFactor=.94-.73*smoothstep(.06,.92,polish);`)
   .replace('#include <metalnessmap_fragment>',`float metalnessFactor=.04+.46*smoothstep(.61,.94,polish);`)
   .replace('#include <opaque_fragment>',`// The sky map has no ironwork. A soft analytic reflection of a
    // clerestory catches on the swept metal, glaze and shellac under the deck.
    if(polish>.265){
      vec3 V=normalize(vViewPosition),R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
      float edge=1.-max(dot(normal,V),0.0);
      float panes=smoothstep(.08,.35,abs(fract((R.x-R.z)*5.8)-.5));
      float band=smoothstep(.04,.21,R.y)*(1.-smoothstep(.42,.56,R.y));
      float glint=pow(max(0.,1.-abs(R.x+R.z*.56-.42)),24.);
      vec3 tint=mix(vec3(.96,.96,1.),diffuseColor.rgb,metalnessFactor);
      outgoingLight+=tint*polish*polish*((.27+.53*panes)*band*(.14+1.3*glint)+.26*edge*edge);
    }
    #include <opaque_fragment>`);
 };
 const glaze=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false});glaze.forceSinglePass=true;
 const tones=new Map(),shade=()=>({p:[],uv:[],rgb:[],ix:[[],[],[]],coarse:[],fine:[]});
 let batch,veil=shade(),level=0;
 // The frame's +Z points INTO a court, +X to a visitor's right, Y up.
 let X,Z,A,C,D,E,Y=0;
 function front(q,side,i,depth=11.04,y=0){
  const u=(i+2)*B;X=q.x*(side?depth:u);Z=q.z*(side?u:depth);
  A=side?0:-q.z;C=side?q.x:0;D=side?q.x:0;E=side?0:q.z;Y=y;
 }
 function turnAt(x,z,p,draw){
  const a=A,c=C,d=D,e=E,ox=X,oz=Z,r=cos(p),s=sin(p);
  X+=x*a+z*d;Z+=x*c+z*e;A=a*r+d*s;C=c*r+e*s;D=d*r-a*s;E=e*r-c*s;
  draw();X=ox;Z=oz;A=a;C=c;D=d;E=e;
 }
 const detail=(n,draw)=>{const old=level;level=max(n,level);draw();level=old};
 function flush(part,name,glass=false,rear=false){
  if(!part.p.length)return;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(part.p,3));
  geo.setAttribute('color',new T.Uint8BufferAttribute(part.rgb,4,true));
  if(!glass)geo.setAttribute('uv',new T.Float32BufferAttribute(part.uv,2));
  // At distance the folded surfaces and turnings reuse every other ring.
  // A continuous subrange serves each distance, without rebuilding the mesh.
  const [l,m,h]=part.ix,full=l.concat(part.fine,m,h),skip=part.coarse.length;
  geo.setIndex(full);if(!glass)geo.computeVertexNormals();
  if(skip)geo.setIndex(part.coarse.concat(full));geo.setDrawRange(skip,full.length);
  geo.computeBoundingBox();geo.computeBoundingSphere();
  const ob=new T.Mesh(geo,glass?glaze:finish);ob.name=name;ob.receiveShadow=ob.castShadow=!glass;root.add(ob);
  lots.push({ob,box:geo.boundingBox,skip,mid:full.length-h.length,far:l.length+skip,full:full.length,glass,rear});
 }
 function vert(x,y,z,t,u,v,k=1,alpha=-1){
  const g=alpha<0?batch:veil, id=g.p.length/3;
  g.p.push(X+A*x+D*z,Y+y,Z+C*x+E*z);if(alpha<0)g.uv.push(u,v);
  let rgb=tones.get(t);if(!rgb){rgb=new T.Color(t);tones.set(t,rgb)}
  g.rgb.push(min(255,Math.round(rgb.r*k*255)),min(255,Math.round(rgb.g*k*255)),min(255,Math.round(rgb.b*k*255)),alpha<0?lustre.get(t)??27:alpha);
  return id;
 }
 function quad(a,b,c,d,t,map=solid,k=1,al=-1){
  const [u,v,w,h]=map, j=vert(...a,t,u,v,k,al);
  vert(...b,t,u+w,v,k,al);vert(...c,t,u+w,v+h,k,al);vert(...d,t,u,v+h,k,al);
  (al<0?batch:veil).ix[level].push(j,j+1,j+2,j,j+2,j+3);
 }
 function panel(x,y,z,w,h,t,map=solid,k=1){
  const l=x-w/2,r=x+w/2,b=y-h/2,u=y+h/2;
  quad([l,b,z],[r,b,z],[r,u,z],[l,u,z],t,map,k);
 }
 function box(x,y,z,w,h,d,t,map=solid,back=true){
  const l=x-w/2,r=x+w/2,f=z-d/2,s=z+d/2,b=y-h/2,u=y+h/2;
  const a=[l,b,f],e=[r,b,f],c=[r,u,f],i=[l,u,f],j=[l,b,s],k=[r,b,s],m=[r,u,s],n=[l,u,s];
  quad(a,e,c,i,t,map);quad(e,k,m,c,t,map,.84);quad(j,a,i,n,t,map,.9);quad(i,c,m,n,t,map);
  if(back){quad(k,j,n,m,t,map,.77);quad(j,k,e,a,t,map,.42)}
 }
 function grid(cols,rows,t,map,point){
  const [u,v,w,h]=map,inc=cols>=6?2:1,rise=rows>=5?2:1;
  const decimate=!level&&(inc+rise>2),ix=decimate?batch.fine:batch.ix[level];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const a=i/cols,b=j/rows,[x,y,z,k]=point(a,b,j,i),p=vert(x,y,z,t,u+a*w,v+b*h,k);
   if(i&&j)ix.push(p-cols-2,p-cols-1,p,p-cols-2,p,p-1);
   if(decimate&&i&&j&&(!(i%inc)||i===cols)&&(!(j%rise)||j===rows)){
    const dx=i%inc||inc,dy=(cols+1)*(j%rise||rise);
    batch.coarse.push(p-dy-dx,p-dy,p,p-dy-dx,p,p-dx);
   }
  }
 }
 // Radius/height sections, from foot to lip. A horizontal ellipse makes
 // salvers, domes, finials, boulle feet and even a ship's hull.
 function lathe(x,y,z,r,h,section,t,n=10,map=solid,depth=1){
  const count=section.length/2-1;
  const start=batch.uv.length;
  grid(n,count,t,map,(a,b,j)=>{
   const s=section[2*j]*r;return [x+sin(turn*a-PI)*s,y+section[2*j+1]*h,z-cos(turn*a-PI)*s*depth,.54+min(1,b*4)*.46];
  });
  if(map!==solid)for(let j=0;j<=count;j++)for(let i=0;i<=n;i++)batch.uv[start+2*(j*(n+1)+i)+1]=map[1]+map[3]*section[2*j+1];
 }
 const ball=(x,y,z,r,t,h=r,n=8)=>lathe(x,y-h,z,r,h*2,[0,0,.86,.25,1,.55,.69,.88,0,1],t,n);
 function rod(x,y,z,x1,y1,z1,r,t,n=5){
  const u=x1-x,v=y1-y,w=z1-z,L=sqrt(u*u+v*v+w*w)||1,b=sqrt(u*u+w*w),a=b?w/b:1,c=b?-u/b:0;
  grid(n,1,t,solid,(f,g)=>{
   const i=r*cos(turn*f),j=r*sin(turn*f)/L;
   return [x+u*g+a*i+c*v*j,y+v*g+(w*a-u*c)*j,z+w*g+c*i-a*v*j];
  });
 }
 function contact(x,y,z,w,d,opacity=136){
  // Two feather widths: the hard bite of the foot and the ambient penumbra.
  const points=[[-1,-1],[1,-1],[1,1],[-1,1]],ix=veil.ix[level],id=veil.p.length/3;
  for(let i=0;i<3;i++)for(const [a,b] of points){
   const pad=i===0?-.016:i===1?min(.051,d*.08):min(.33,.367*d);
   const j=vert(x+a*(w*.5+pad),y+.009,z+b*(d*.5+pad),0x29151a,0,0,1,i===0?opacity:i===1?opacity*.7:0);
   const p=veil.p; // Do not feather into a return stair or through the outer glazing.
   p[3*j]=Math.sign(X)*max(11.01,abs(p[3*j]));p[3*j+2]=Math.sign(Z)*min(62.15,max(11.01,abs(p[3*j+2])));
   if(i){const l=j-4,m=j-id===4*i?j+3:j-1;ix.push(l,m-4,j,m-4,m,j)}
  }
  ix.push(id,id+1,id+2,id,id+2,id+3);
 }
 function gleam(x,y,z,w,h,k=1){
  const l=x-w/2,r=x+w/2,b=y-h/2,u=y+h/2;
  quad([l,b,z],[r,b,z],[r,u,z],[l,u,z],0xb0dbea,solid,1,13*k);
  for(const [s,d] of [[.07,.057],[.15,.008],[.61,.023]]){
   const f=l+w*s,g=f+w*.29;
   quad([f,b,z],[f+d*w,b,z],[g+d*w,u,z],[g,u,z],0xfff9ea,solid,1,22*k);
  }
 }
 function card(x,y,z,i,w=.42){
  box(x,y,z,w+.028,.362*w+.028,.032,bronze);panel(x,y,z-.018,w,.362*w,white,ticket(i));
 }
 function banner(x,y,z,w,i){
  const h=w*.176;
  box(x,y,z,w+.064,h+.064,.105,bronze);panel(x,y,z-.055,w,h,white,title(i));
  detail(1,()=>{for(const s of sides)box(x,y+s*(h/2+.015),z-.052,w+.14,.028,.045,gilt)});
 }
 function flag(x,y,z,f,s=1,w=1.67){
  // Project diagonally into views ALONG the arcade. Weighted, falling cloth,
  // not wind-blown on the indoor staffs. The flag's top at the hoist is y.
  rod(x,y-1.64,z,x,y+.11,z,.026,brass);ball(x,y+.15,z,.09,gilt,.135,6);
  for(const v of [y-1.58,y-.07])rod(x,v,z,x-s*.535,v+.136,.09,.026,brass);
  grid(10,3,white,colour(f),(a,b)=>{
   const u=s>0?a:1-a,t=u*w,g=sin(u*10+.9*b+.61*f);
   return [x+s*(t*.76+.042*g),y-w*.6*(1-b)-u*.22-.13*sin(u*PI)+u*.044*g,z-.57*t+g*(.11*u+.032),.84+.16*g];
  });
 }
 function festoon(x,y,z,w,h,drop,t,pattern=silk,n=24){
  // Continuous ogee folds include the bullion edging. Pull the cloth out at
  // the belly of the curve, tuck it tightly against the rosettes at the ends.
  function fold(a,b){
   const arch=4*a*(1-a),r=sin(17*PI*a+.8*b+2),f=sin(11*b+2*a);
   return [x+w*(a-.5),y-drop*arch-h*(1-b)*(.34+.66*arch)+.022*r,z-.09*arch+.062*r+.041*f,.82+.135*r+.045*f];
  }
  grid(n,5,t,pattern,fold);grid(n,1,gilt,solid,(a,b)=>{const p=fold(a,0);p[1]+=(b-.9)*.049;p[2]-=.012;return p});
 }
 function curtain(x,y,z,w,h,s,t){
  grid(10,7,t,silk,(a,b)=>{
   const k=(a-.5)*w*(.22+abs(b-.29)*1.34),r=sin(a*26+.7*b);
   return [x+k+s*w*(.1-.72*(b-.28)**2),y+h*b+.032*r,z+.075*r*(.39+abs(b-.29)),.8+.19*r];
  });
  detail(1,()=>{box(x+s*w*.1,y+h*.29,z-.064,w*.31,.091,.11,gold);rod(x,y+h*.29,z-.14,x-.075*s,y+h*.29-.34,z-.14,.019,gold);ball(x-.075*s,y+h*.29-.39,z-.14,.063,gilt,.147,6)});
 }
 function hanging(x,y,z,w,h,i){
  grid(10,3,white,rug(i),(a,b)=>{
   const f=sin(23*a+.71*b);return [x+w*(a-.5),y+b*h+.034*f,z+.052*f-.09*(1-b)**2,.91+.09*f];
  });
  detail(1,()=>rod(x-w*.56,y+h+.01,z,x+w*.56,y+h+.01,z,.04,brass));
  detail(2,()=>{for(let j=0;j<18;j++){const u=x+((j+.5)/18-.5)*w,v=y+.034*sin(23*j/18);panel(u,v-.06,z-.092,w/33,.14,cream)}});
 }
 function post(x,y,z,h,t,r=.083){
  lathe(x,y,z,r,h,[1.35,0,1.35,.09,.82,.13,.73,.89,1.45,.94,1.45,1],t,8);
  detail(1,()=>{for(const v of [.105,.895,.96])lathe(x,y+h*v,z,r*1.55,.066,[.8,0,1,.42,1,.91,.72,1],gold,8)});
 }
 // Common joinery. Individual marquetry fronts divided by raised stiles. Some
 // cases have a second, enclosed, order with glints in the sheets of glass.
 function casework(x,y,z,w,h,d,t,i,fronts=3,glass=0){
  contact(x,y,z,w+.112,d+.119,190);const f=z-d/2;
  box(x,y+.068,z,w+.115,.136,d+.115,ebony,oak,false);
  box(x,y+h*.5,z,w,h-.11,d,t,oak);
  detail(1,()=>{
   box(x,y+.139,z,w+.081,.026,d+.081,brass,solid,false);
   if(fronts>1)for(const s of sides)box(x+s*(w/2-.013),y+h*.5,f,.077,h-.226,.078,bronze);
  });
  box(x,y+h-.053,z,w+.14,.106,d+.135,t===cream?cream:walnut,t===cream?marble:oak);
  box(x,y+h-.126,z,w+.068,.036,d+.068,brass,solid,false);
  for(let j=0;j<fronts;j++){
   const u=x+((j+.5)/fronts-.5)*w,v=y+h*.5;
   const a=w/fronts-.111,b=h-.336;
   panel(u,v,f-.004,a,b,white,t===cream?vine:rug(6),.76);
   detail(1,()=>{box(u,v,f-.036,.075,.11,.059,gold);box(u,v+.049,f-.064,.156,.02,.036,brass)});
   detail(2,()=>{for(const s of sides){
    box(u,v+b*s*.5,f-.017,a+.027,.026,.038,s===1?ebony:bronze,solid,false);
    box(u+a*s*.5,v,f-.017,.024,b,.029,brass,solid,false);
   }});
  }
  if(i!==null)detail(1,()=>card(x,y+h-.255,f-.106,i,min(.56,w*.39)));
  if(glass){
   box(x,y+h+glass,z,w+.075,.082,d+.06,brass);box(x,y+h+glass-.056,z,w,.031,d,ebony);
   for(const s of sides)for(const j of sides)box(x+s*(w*.5-.026),y+h+glass*.5,z+j*(d*.5-.026),.041,glass,.041,gilt);
   gleam(x,y+h+glass*.5,f+.02,w-.068,glass);
   detail(1,()=>{
    for(const s of sides){
     box(x+s*w*.295,y+h+glass*.5,f+.018,.021,glass,.028,brass);
     finial(x+s*w*.47,y+h+glass+.036,z,.102);
    }
    panel(x,y+h+glass-.013,f-.033,w,.091,white,vine);
   });
  }
 }
 const urns=[
  [.53,0,.61,.055,.37,.13,.41,.22,.86,.38,1,.62,.89,.76,.47,.86,.49,.96,.63,1],
  [.68,0,.69,.05,.59,.11,.93,.38,1,.58,.87,.69,.32,.81,.27,.94,.4,1],
  [.55,0,.62,.1,.49,.2,.5,.34,.89,.49,1,.78,1,.88,.74,.96,.89,1],
  [.69,0,.72,.085,.37,.17,.26,.42,.73,.53,1,.72,.93,.95,1,1]
 ];
 function vase(x,y,z,h,k,form=0,rich=false,r=.32){
  const a=urns[form],w=h*r,top=a[a.length-2]*w;
  lathe(x,y,z,w,h,a,biscuit,rich?18:9,enamel(k));
  if(rich)detail(1,()=>contact(x,y,z,w*1.21,w*1.21,129));
  lathe(x,y+h*.985,z,top,.053*h,[1.08,0,1.11,.59,.89,.89,0,.54],gold,rich?14:9);
  detail(1,()=>lathe(x,y,z,a[0]*w,h*.065,[1.16,0,1.16,.79,1,1],brass,10));
  if(rich){
   if(form===2||form===1){lathe(x,y+h,z,top,.2*h,[1,0,.91,.34,.36,.7,0,.74],biscuit,12,enamel(k));ball(x,y+1.161*h,z,.064*h,gilt)}
   if(form!==1)for(const s of sides){
    let u=x+s*.88*w,v=y+h*.57;
    for(let j=1;j<=7;j++){
     const b=j/7,p=x+s*w*(.88+.48*sin(PI*b)-.37*b),q=y+h*(.57+.34*b-.057*sin(turn*b));
     rod(u,v,z,p,q,z,.024*h,gold,5);u=p;v=q;
    }
   }
   detail(2,()=>{for(const j of [2,4,6])lathe(x,y+a[j+1]*h,z,w*a[j]*1.038,.021*h,[.98,0,1,.54,.96,1],gilt,14)});
  }
 }
 function finial(x,y,z,r,t=gold){
  lathe(x,y,z,r,3.9*r,[1,0,.6,.13,.92,.28,.85,.48,.44,.62,.05,1],t,7);
 }
 function pottery(i,x,z,kind){
  const high=i===17||i===27||i===23, silverware=i===9||i===30||i===22;
  const pedestal=high?.68:.93,w=high?3.64:3.94;
  casework(x,0,z,w,pedestal,1.21,kind,i,4,high?0:1.34);
  box(x,pedestal-.003,z,w-.136,.01,1.089,i===17?indigo:kind===cream?plum:emerald,silk,false);
  for(let j=-1;j<=1;j++){
   const a=x+j*(high?1.19:1.26),v=high?(j?1.15:1.71):(j?.77:1.04);
   if(silverware)lathe(a,pedestal,z+.13,v*.37,v,urns[3],i===9?silver:celadon,12);
   else vase(a,pedestal,z+.14,v,i===17?1:i===27||i===10?0:i===0?2:3,j?1:0,true,.307);
  }
  detail(1,()=>{
   for(let j=-4;j<=4;j++){
    const u=x+j*w*.105,h=j%2?.3:.22;
    detail(2,()=>contact(u,pedestal,z-.39,.163,.163,148));
    if(silverware)lathe(u,pedestal,z-.384,h*.37,h,urns[3],j%2?gilt:silver,8);
    else lathe(u,pedestal,z-.39,.121,h,[.76,0,.57,.14,.95,.48,1,.8,.63,1,0,1],biscuit,8,enamel((j+6)%3));
   }
  });
 }
 function bell(x,y,z,h,t){
  lathe(x,y,z,.5*h,h,[1,0,.99,.05,.86,.12,.69,.33,.55,.78,.48,.89,.33,.97,0,1],t,16);
  for(const [v,r] of [[.087,.93],[.704,.595],[.746,.59]])lathe(x,y+h*v,z,h*r*.513,h*.022,[1,0,1,1],gilt,14);
  box(x,y+h,z,.24*h,.19*h,.23*h,bronze);
 }
 function pipes(x,z,base,w,h,t){
  casework(x,base,z,w,.98,1.03,t,12);
  for(let j=-2;j<=2;j++){
   const u=x+j*w/5,v=h*[1,.78,.92,.78,1][j+2],f=z-.15;
   box(u,base+v/2+.39,f,w*.196,v-.78,.55,t,oak);
   panel(u,base+v/2+.48,f-.28,w*.17,v-1.1,ebony);
   for(let k=-2;k<=2;k++){
    const a=u+w*.033*k,m=v-1.16-abs(k)*.178,b=base+1;
    lathe(a,b,f-.367,.017*w,m,[.1,0,.97,.15,.97,1],k%2?silver:gilt,7);
    detail(1,()=>panel(a,b+.167*m,f-.367-w*.018,.023*w,.069,ebony));
   }
   box(u,base+v,f-.03,w*.212,.12,.81,gold);finial(u,base+v+.057,f-.19,.124);
  }
 }
 function ships(x,z,i){
  // Rigged display models: clinker hull, contrasting gunwale, masts, yards,
  // stays and curved panels of sailcloth with deliberately unequal reefing.
  casework(x,0,z,4.65,.79,1.27,walnut,i,4);
  for(const s of sides)box(x+.82*s,.942,z,.135,.31,.46,ebony);
  lathe(x,1.06,z,1.89,.677,[.6,0,.83,.24,.96,.73,1,1],walnut,18,oak,.256);
  lathe(x,1.591,z,1.92,.159,[.958,0,1,.52,1,.83,0,.83],brass,18,solid,.26);
  rod(x+1.54,1.58,z,x+2.46,2.14,z,.043,wood);
  for(let j=-1;j<2;j++){
   const u=x+1.05*j,v=4.03-.47*abs(j)+j*.064;
   rod(u,1.68,z,u,v,z,.033,wood,6);
   for(let k=0;k<3;k++){
    const a=1.89+(v-2.17)*(k+.91)/3,w=1.065-.197*k,h=(v-2.17)*.311;
    rod(u-w*.54,a,z-.041,u+w*.54,a,z-.041,.027,walnut);
    grid(4,3,cream,silk,(b,c)=>[u+(b-.5)*w*(1+.09*c),a-h*c-.049*sin(b*PI),z-.052-.182*sin(PI*c)-.076*(b-.5)]);
   }
   for(const s of sides)rod(u,v-.076,z,u+.51*s,1.71,z-.32,.009,ebony,3);
   detail(1,()=>rod(u,v,z,u+1.03,v-.5*(j<0?-1:1),z,.011,ebony,3));
  }
  // The blue strake follows the sheer of the hull. Stay-sails on the
  // bowsprit and a folded ensign keep it from reading like a flat cut-out.
  lathe(x,1.357,z,1.809,.145,[.94,0,.991,1],indigo,18,solid,.259);
  lathe(x,1.338,z,1.782,.044,[.955,0,.98,1],gold,18,solid,.261);
  for(let j=-6;j<=6;j++)panel(x+j*.201,1.43,z-.465+.128*(j/6)**2,.114,.076,ebony);
  rod(x+1.05,3.627,z,x+2.475,2.145,z,.014,walnut);
  grid(4,3,biscuit,silk,(a,b)=>[x+1.398+.909*a,2.051+.041*a+b*(1-a)*1.166,z-.074-.127*sin(a*PI)]);
  grid(5,2,white,colour(i===11?0:6),(a,b)=>[x-1.68+.63*a,3.236-.14*(1-a)+b*.323,z-.098+.066*sin(a*8)]);
  detail(2,()=>{
   for(const s of sides)for(let j=-1;j<=1;j++){
    const a=x+j*1.05;
    for(let k=0;k<3;k++)rod(a+s*(.37+.092*k),1.754,z-.421,a,3.12-.19*j*j,z-.229,.008,ebony,3);
    box(a,1.793,z+.211*s,.494,.133,.193,wood,oak);
   }
  });
 }
 function machinery(x,z){
  casework(x,0,z,4.85,.61,1.63,walnut,13,4);
  for(let j=-1;j<2;j++){
   const a=x+j*1.6,r=j?.615:.957,b=.69+r,f=z-.48+.42*abs(j),t=j?zinc:emerald;
   box(a,b-.09,z+.44,.366,1.61*r,.34,t);rod(a,b,f-.25,a,b,z+.58,.093,brass,8);
   for(let k=0;k<10;k++){
    const p=k*turn/10;rod(a,b,f,a+r*.93*sin(p),b+r*.93*cos(p),f,.034,t);
   }
   for(const s of sides)grid(30,1,s===1?t:bronze,solid,(u,v)=>[a+(r-.098*v)*sin(turn*u),b+(r-.098*v)*cos(turn*u),f+.107*s]);
   grid(30,1,t,solid,(u,v)=>[a+r*sin(turn*u),b+r*cos(turn*u),f+(v-.5)*.214]);ball(a,b,f-.18,.154,brass);
  }
 }
 function couch(x,y,z,w,t,back=true){
  const seat=w<1.2;
  for(const s of sides)for(const k of sides){
   const u=x+s*(w*.5-.13),v=z+k*.38;
   if(seat)grid(6,4,gold,solid,(a,b,j)=>{
    const r=[.064,.034,.049,.074,.063][j];return [u+r*cos(turn*a)+s*.035*cos(b*turn),y+.336*b,v+r*sin(turn*a)+.062*k*cos(turn*b)];
   });else post(u,y,v,.36,walnut,.062);
  }
  box(x,y+.346,z,w,.136,1.025,brass);box(x,y+.51,z,w-.078,.21,1.04,t,silk);
  detail(1,()=>{
   for(const v of [.458,.583])rod(x-w*.47,y+v,z-.522,x+w*.47,y+v,z-.522,.012,gilt);
   panel(x,y+.349,z-.514,w-.066,.081,white,vine);
  });
  if(back&&seat){
   // Volute frame and a convex, buttoned medallion back on the fauteuils.
   for(const s of sides)rod(x+s*.414,y+.574,z+.421,x+s*.325,y+1.292,z+.48,.047,bronze);
   grid(20,3,gold,solid,(u,v)=>[x+(.421+.074*v)*sin(turn*u),y+1.124+(.517+.074*v)*cos(turn*u),z+.453-.088*sin(PI*v)]);
   grid(20,4,t,silk,(u,v)=>[x+.446*sin(turn*u)*v,y+1.124+.54*cos(turn*u)*v,z+.447-.173*(1-v*v),1-.39*v*v]);
   detail(2,()=>{
    for(let j=0;j<5;j++)ball(x+.215*sin(j*1.257),y+1.131+.276*cos(j*1.257),z+.305,.021,gilt,.023,5);
    finial(x,y+1.664,z+.462,.068);
   });
  }else if(back){box(x,y+.921,z+.476,w,.95,.144,walnut,oak);panel(x,y+1.005,z+.39,w-.18,.674,white,vine)}
  for(const s of sides){
   const a=x+s*(w*.5-.155);
   turnAt(a,z,PI/2,()=>grid(12,1,t,silk,(u,v)=>[v-.5,y+.748+.165*sin(turn*u),.165*cos(turn*u)]));
   ball(a,y+.747,z-.495,.161,t,.158);ball(a,y+.747,z-.64,.048,gilt);
  }
  contact(x,y,z,w,1.02,90);
 }
 function alcove(x,z){
  box(x,.11,z,4.52,.22,2.63,walnut,oak);panel(x,.142,z-1.318,4.43,.112,white,vine);
  couch(x,.22,z,3.46,red,false);
  grid(12,4,white,rug(0),(u,v,j)=>[x+(u-.5)*2.24,[.475,.763,.842,.85,.849][j]+.021*cos(u*turn*3),z+[-.669,-.591,-.459,.02,.491][j]]);
  box(x,.389,z-.635,3.56,.041,.09,brass);
  for(const s of sides)for(const k of sides){post(x+s*1.916,.22,z+k*1.06,3.56,brass,.108);finial(x+s*1.916,3.88,z+k*1.06,.155)}
  box(x,3.796,z,4.28,.188,2.48,gilt);
  for(const s of sides){curtain(x+s*1.816,.22,z-1.054,.88,3.51,s,cream);festoon(x+s*.991,3.76,z-1.17,1.98,.465,.254,red)}
  for(let j=-1;j<=1;j++)hanging(x+j*1.175,.77,z+.946,1.183,2.956,(j+1)*2);
  lathe(x,3.877,z,2.12,.848,[1,0,.72,.37,.41,.63,0,1],red,16,damask(0),.583);finial(x,4.63,z,.159);
  card(x,.139,z-1.336,4,.52);
 }
 function silkStand(x,z,i){
  casework(x,0,z,4.08,.815,1.19,walnut,i,4);
  for(let j=0;j<6;j++){
   const u=x+(j-2.5)*.624,c=[0,2,4,1][(j+i)%4];
   for(let n=0;n<3+(j%3);n++)box(u,.875+n*.106,z+.09,.59,.1,.899,loom[(i+j+n*2)%10],silk);
   if((i+j)%3!==0){
    const v=1.14+.106*(j%3);
    grid(5,4,white,rug(c),(a,b,k)=>[u+(a-.5)*.533,v-[0,0,.044,.13,.709][k]+.012*cos(turn*a),z+[.29,-.51,-.613,-.701,-.76][k]+.024*sin(a*11)]);
   }
  }
 }
 function scent(x,z){
  casework(x,0,z,3.47,.878,1.479,teal,24,3);
  for(let j=0;j<4;j++){
   const m=10-j*2,y=.878+j*.295,f=z-.54+.344*j;
   if(j)box(x,y-.148,f+.161,(m+.51)*.32,.295,.629,red,silk);
   for(let k=0;k<m;k++){
    const u=x+(k-(m-1)*.5)*.319,t=[celadon,gold,plum,azure,copper][(j+k)%5],h=.22+j*.065;
    lathe(u,y,f,.102,h,[.59,0,.99,.42,.82,.66,.31,.78,.3,1],t,7);
    detail(1,()=>ball(u,y+.99*h,f,.047,gilt,.071,6));
   }
  }
 }
 function pierGlass(x,y,z,h,w){
  const a=h*.5,b=w*.5;
  // Slight crown to the silvered glass; a pale clerestory reflection in
  // the top and the warm oak floor below the eye line.
  grid(32,4,silver,solid,(u,v)=>[x+b*v*sin(u*turn),y+a*v*cos(u*turn),z-.054*(1-v*v),1.13+.71*v*cos(u*turn)]);
  detail(1,()=>{
   for(const f of [-.173,-.093,.26]){
    const w=f===-.173?.048:.021;
    quad([x+f-.208,y-.69,z-.055],[x+f+w-.208,y-.69,z-.055],[x+f+w+.184,y+.789,z-.055],[x+f+.184,y+.789,z-.055],0xfffbed,solid,1,35);
   }
  });
  grid(32,4,gold,solid,(u,v)=>[x+(b+.112*v)*sin(u*turn),y+(a+.112*v)*cos(u*turn),z-.083*sin(v*PI)]);
  detail(1,()=>{for(let i=0;i<20;i++)ball(x+(b+.115)*sin(i*turn/20),y+(a+.115)*cos(i*turn/20),z,.053,gilt,.071,5)});
  for(const s of sides){rod(x+s*b*.71,y-a*.529,z+.054,x+s*b*.71,y-a-.37,z+.16,.061,bronze);ball(x+s*b*.312,y+a+.116,z,.163,gold,.129)}
  finial(x,y+a+.056,z,.142);
 }
 function salon(x,z,i){
  box(x,.12,z,4.7,.24,2.53,wood,oak);contact(x,0,z,4.78,2.6);
  casework(x,.24,z+.589,2.76,.733,.729,cream,i,3);
  pierGlass(x,2.261,z+.61,2.19,1.44);
  for(const s of sides){
   turnAt(x+s*1.589,z-.54,s*.43,()=>couch(0,.24,0,1.135,i===18?plum:indigo));
   const u=x+s*1.176;lathe(u,.975,z+.568,.145,1.073,[1,0,.95,.096,.38,.156,.53,.24,.25,.64,.54,.79,.31,.934,.42,1],gold,9);
   for(let j=-1;j<=1;j++){
    rod(u,1.71,z+.568,u+j*.23,2.126,z+.568,.03,brass);rod(u+j*.23,2.121,z+.568,u+j*.23,2.434-.12*abs(j),z+.568,.045,biscuit);
   }
  }
  card(x,.139,z-1.279,i,.47);
 }
 function timepieces(x,z,i){
  casework(x,0,z,4.28,.83,1.027,walnut,i,4);
  for(let j=-2;j<=2;j++){
   const a=x+j*.795,h=1.89-.317*abs(j),w=.7;
   box(a,.83+h*.5,z,w,h,.56,walnut,oak);panel(a,.83+h*.5,z-.283,w-.04,h-.1,white,rug(7));
   for(const s of sides){box(a+s*w*.47,.83+h*.5,z-.31,.046,h,.049,brass);finial(a+s*w*.475,.91+h,z-.115,.063)}
   box(a,.85+h,z,w+.08,.105,.69,gilt);finial(a,.86+h,z,.129,bronze);
  }
 }
 // A Gothic reredos in oak. The two halves of each cusp are struck from
 // separate centres. Applied coloured glass sits behind the raised tracery.
 function gothic(x,z,w,h,n=3){
  const r=w/(2*n);
  for(let j=0;j<n;j++){
   const u=x-w*.5+r*(2*j+1),v=h-(j%2===0?.52:0);
   box(u,v*.42,z,2*r-.034,.84*v,.29,walnut,oak);
   panel(u,v*.523,z-.161,1.77*r,v*.556,white,rug(5));
   for(const s of sides){
    grid(8,1,brass,solid,(a,b)=>[u+s*(r*(1-a**1.85)+b*.073),v*(.69+.312*a),z-.237]);
    quad([u,.815*v,z-.15],[u+s*r,.815*v,z-.15],[u+s*r*.51,.914*v,z-.15],[u,v,z-.15],wood,oak);
    box(u+s*r*.932,.37*v,z-.19,.109,v*.731,.159,wood,oak);
    detail(1,()=>{finial(u+s*r*.936,.734*v,z-.19,.111);box(u+s*r*.937,.36*v,z-.276,.039,.706*v,.036,gold)});
   }
   finial(u,v-.034,z-.21,.1);panel(u,v*.84,z-.174,r*.51,.236,white,damask(1));
  }
 }
 function bellStand(x,z){
  box(x,.102,z,4.78,.204,2.016,wood,oak);contact(x,0,z,4.89,2.1);
  for(const s of sides){box(x+s*2.21,1.657,z,.212,2.954,.214,walnut,oak);rod(x+s*2.21,2.755,z,x+s*1.314,3.088,z,.082,brass)}
  box(x,3.142,z,4.74,.226,.26,walnut,oak);
  for(let j=-1;j<=1;j++){
   const u=x+j*1.563,h=j?1.155:1.726;
   bell(u,2.89-h,z,h,j?brass:bronze);rod(u,2.89,z,u,3.12,z,.068,zinc);
  }
  card(x,.156,z-1.02,7,.478);
 }
 function cupboard(x,z,i){
  casework(x,0,z,4.062,.957,1.238,wood,i,4);
  for(let j=-1;j<=1;j++){
   const a=x+j*1.275,h=j?1.44:2.081;
   box(a,.96+h/2,z+.221,1.24,h,.779,walnut,oak);
   panel(a,.96+h/2,z-.177,1.065,h-.21,white,rug(6));
   for(const s of sides){post(a+s*.565,.96,z-.244,h,wood,.045);finial(a+s*.524,1.053+h,z-.095,.066)}
   box(a,.96+h,z+.171,1.357,.138,.961,wood,oak);
   detail(1,()=>vase(a,h+1.035,z+.169,j?.49:.851,i===2?2:0,1));
  }
 }
 function arch(x,y,z,w,h,t,shape){
  // Indian cusps, rounded French arches and a pointed horseshoe, each
  // with its own moulding carried round the intrados.
  function bottom(u){
   const c=abs(2*u-1);
   return y-h*(shape===2?1-sqrt(max(0,1-c*c)):shape===0?c**1.8+.144*abs(sin(9*u*PI)):.46*c+.54*c**5);
  }
  const n=shape===0?36:20;
  grid(n,1,t,silk,(u,v)=>[x+(u-.5)*w,v?y+.333:bottom(u),z]);
  grid(n,1,shape===2?brass:gilt,solid,(u,v)=>[x+(u-.5)*w,bottom(u)+v*.083,z-.031]);
  grid(n,1,bronze,solid,(u,v)=>[x+(u-.5)*w,bottom(u),z+.281*v]);
 }
 function canopy(z,w,h,q,i,large=false){
  const len=large?3.85:2.31;
  for(const s of sides){
   post(s*w*.5,0,z,h,q.body,.128);post(s*w*.5,0,z+len,h,q.body,.092);
   box(s*w*.5,h-.12,z+len*.5,.185,.319,len+.122,q.body,oak);
   if(large)finial(s*w*.5,h+.12,z,.148,q.trim);
  }
  box(0,h,z+len*.5,w+.295,.143,len+.262,q.body,oak);
  box(0,h-.171,z,w+.35,.2,.352,q.trim);
  panel(0,h-.171,z-.18,w+.234,.157,white,vine);
  if(i===0||i===3||i===2){
   arch(0,h-.674,z-.075,w,large?1.15:.834,q.body,i);
   if(large){
    for(const s of sides)curtain(s*(w*.5-.13),.098,z-.124,.976,h-1.062,s,q.cloth);
    for(const s of sides)turnAt(s*w*.5,z+len/2,-s*PI/2,()=>arch(0,h-.674,-.1,len,1.016,q.body,i));
   }
  }else{
   for(let j=-1;j<=1;j++)festoon(j*w/3,h-.343,z-.18,w/3,.57,.39,q.cloth,silk,16);
  }
 }
 function awning(z,h,w,t,stripes){
  const len=2.683;
  for(const s of sides){
   rod(s*w*.5,.03,z,s*w*.5,h+.09,z,.068,brass);rod(s*w*.5,h,z,s*w*.5,h+.9,z+len,.05,walnut);
   rod(s*w*.5,0,z+len,s*w*.5,h+.92,z+len,.056,wood);
  }
  rod(-w*.5,h,z,w*.5,h,z,.064,bronze);
  for(let j=0;j<stripes;j++){
   const x=w*(j/stripes-.5),d=w/stripes,c=j%2?cream:t;
   grid(3,4,c,silk,(u,v)=>[x+d*u,h+.89*v-.206*sin(v*PI)-.034*sin(u*PI),z+len*v]);
   grid(6,1,c,silk,(u,v)=>[x+d*u,h-(1-v)*(.148+.19*sin(PI*u)),z-.011-.075*sin(PI*u)]);
  }
 }
 function lamp(x,y,z,h){
  rod(x,y,z,x,y-h,z,.014,brass);const a=y-h;
  lathe(x,a-.92,z,.372,.923,[0,0,.39,.15,.82,.27,.99,.48,.88,.74,.32,.91,.16,1],gilt,10,enamel(3));
  detail(1,()=>{ball(x,a-.967,z,.098,gold,.153);for(let j=0;j<6;j++){
   const u=x+sin(j*turn/6)*.355,w=z+cos(j*turn/6)*.355;
   rod(u,a-.522,w,x,a+.23,z,.016,bronze);ball(u,a-.57,w,.05,cream,.106,5);
  }});
 }
 const silkIDs=[1,5,6,19,20,25,26,29,31];
 function goods(q,i,v,z){
  const x=0;
  if(i===7)bellStand(x,z);
  else if(i===3||i===11)ships(x,z,i);
  else if(i===2||i===14)cupboard(x,z,i);
  else if(i===4)alcove(x,z+.46);
  else if(i===12)pipes(x,z,0,4.57,4.327,wood);
  else if(i===13)machinery(x,z);
  else if(i===15||i===8){
   gothic(x,z+.959,4.34,4.462,3);casework(x,0,z,4.48,.804,1.022,walnut,i,4);
   for(let j=-2;j<=2;j++){
    const u=.818*j,a=z-.184;
    if(i===8){box(u,1.118,a,.586,.649,.18,wood,oak);panel(u,1.118,a-.093,.531,.588,white,damask((j+2)%3))}
    else vase(u,.804,a,.696-.11*abs(j),1,2);
   }
  }else if(i===18||i===16)salon(x,z+.54,i);
  else if(i===21||i===28)timepieces(x,z,i);
  else if(i===24)scent(x,z);
  else if(silkIDs.includes(i)){
   if((i===25||i===29)&&v%2){
    box(0,.1,z,4.589,.2,1.83,walnut,oak);couch(0,.2,z,3.576,plum);card(0,.19,z-.931,i);
   }else silkStand(x,z,i);
   for(let j=-1;j<=1;j++){
    const u=j*1.51,a=4.067-abs(j)*.529,f=z+1.26+.17*abs(j);
    const textile=i===31&&!j?3:[0,1,2,4][(i+j+v)%4];
    hanging(u,.583,f,1.411,a-.583,textile);rod(u,a,f,u,5.191,z+1.375,.023,brass);
   }
   rod(-2.382,5.18,z+1.375,2.382,5.18,z+1.375,.041,bronze);
  }else pottery(i,x,z,q.body);
 }
 function adjunct(x,z,q,j,i){
  // Smaller exhibits sit close enough to study at the rope; the taller,
  // paired works and name-boards establish a second rhythm behind them.
  const h=.687+.167*(j%3),t=q.body;
  casework(x,0,z,.924,h,.941,t,null,1);
  if(i===12||i===13||i===7)bell(x,h,z,.7,brass);
  else if(i===3||i===11||i===2||i===14||i===21||i===28){
   box(x,h+.412,z,.699,.824,.638,wood,oak);panel(x,h+.433,z-.322,.642,.753,white,rug(i===28||i===21?7:6));
   box(x,h+.846,z,.791,.06,.706,brass);finial(x,h+.872,z,.101);
  }else if(silkIDs.includes(i)){
   for(let u=0;u<6;u++)box(x,h+.055+.115*u,z,.818,.111,.83,loom[(u+i+j)%10],silk);
   hanging(x,h+.174,z-.467,.651,.543,[0,2,4,1][(i+j)%4]);
  }else vase(x,h,z,.82+.127*(j%4),(j+i)%4,(j+i)%4,true);
  detail(1,()=>card(x,h-.246,z-.512,i,.409));
 }
 function colours(i){
  if(i===24||i===29)return 3;
  if(i===28)return 5;
  if(i===31||i===20)return 2;
  if(i===21||i===22)return 4;
  if(i>=16&&i<=19)return 1;
  if(i===27||i===25||i===26||i===23)return 6+i%2;
  return 0;
 }
 function bay(q,k,side,j){
  const i=(side?q.t:q.n)[j],v=j*7+side*3+k*11,txt=silkIDs.includes(i),
   frame=i!==4&&i!==15&&i!==12&&i!==13&&i!==11&&!txt&&v%4!==0;
  front(q,side,j);
  const z=(i===18||i===16||i===4||i===7?1.77:1.17)+(v%3)*.35;
  if(frame)canopy(.831,5.21,4.97+v%3*.205,q,k);
  else if(txt||i===7||i===11||i===13)awning(.92,5.09,5.164,v%2?q.cloth:teal,9+v%2*2);
  goods(q,i,v,z);
  // The typographic hierarchy follows a catalogue: court, class, specimen.
  const h=frame?4.52+v%3*.205:5.26+(v%3)*.172,w=2.87+.374*(v%3);
  const signZ=frame?.49:.291;
  for(const s of sides)rod(w*.403*s,h+.172,signZ,w*.403*s,frame?h+.506:6.652,frame?.831:.096,.019,brass);
  banner(0,h,signZ,w,i);
  const s=v%2?1:-1;
  const stairs=!k&&(side?j<=3:j>=5&&j<=8);
  if(v%3!==1||txt)flag(s*3.067,5.93,stairs?1.219:.971,colours(i),-s,1.516);
  if(v%4===1||txt)festoon(0,6.044,.756,6.914,.45,.402,q.cloth);
  for(const d of sides){
   // Leave one in three intercolumniations clear for long, oblique views.
   if(d===s||v%3===2)turnAt(d*(frame?2.903:2.771),frame?1.687:.866+((v+d)%3)*.149,d*.079,()=>adjunct(0,0,q,v+(d===s?0:1),i===18||i===16?17:i));
  }
  if(!frame&&!txt&&i!==4&&i!==12&&i!==15&&v%2)for(const s of sides)curtain(s*2.37,.2,z+1.536,1.065,4.917,s,q.cloth);
  // Staggered back benches leave repeated sight-lines into the next aisle.
  for(const d of sides){
   const u=d*1.649,f=5.72+.47*d*sin(v),height=2.22+((v+d)%4)*.541;
   turnAt(u,f,.269*d,()=>{
    box(0,.45,0,2.768,.9,1.095,q.body,oak,false);
    if(v%2===0||txt){
     const panelIndex=k===1?5:k===2?(d===1?3:4):[0,2,1,4][(v+d)%4];
     box(0,height*.5,.485,2.72,height,.133,walnut,oak);panel(0,(height+.9)*.5,.411,2.59,height-.986,white,rug(panelIndex),.87);
     box(0,height,.485,2.868,.12,.322,q.trim);
    }
    for(let a=-1;a<=1;a++)lathe(a*.839,.9,-.08,.289,.73+.429*((v+a+d+2)%3),[.5,0,.93,.43,.69,.81,.32,1],biscuit,6,enamel((v+a+2)%4));
   });
  }
 }
 function elbow(q,k){
  // Pavilions turn a full ninety degrees at the transept. The middle is a
  // shared object seen in the round, not two displays backed into one another.
  front(q,0,0);const mid=2*B-11.04;
  if(k!==1)canopy(mid-1.925,3.85,4.34,q,k,true);
  if(k===1){
   for(let j=0;j<4;j++)turnAt(0,mid,j*PI/2,()=>gothic(0,-1.25,2.584,j%2?5.22:5.64));
   lathe(0,4.44,mid,1.962,1.78,[1,0,.09,1],emerald,4);finial(0,6.095,mid,.145);
  }else{
   const t=k===0?red:k===2?indigo:teal;
   lathe(0,4.391,mid,1.928,1.267,[1,0,.993,.187,.83,.46,.53,.672,.27,.791,.101,1],t,24,damask(k%3));
   lathe(0,4.423,mid,1.963,.215,[1,0,1,.4,.984,.9],gilt,24);finial(0,5.619,mid,.2);
   box(0,.19,mid,2.62,.38,2.63,q.body,oak);contact(0,0,mid,2.76,2.75);
   if(k===3){couch(0,.38,mid,2.46,red);lamp(0,4.22,mid,.93)}
   else vase(0,.38,mid,2.412,k===0?2:1,k===0?2:0,true,.348);
   for(const s of sides)hanging(s*.751,.392,mid+1.617,1.413,3.103,k===0?(s===1?0:4):k===2?(s===1?3:4):1);
  }
  for(const side of [0,1]){
   front(q,side,0);const s=q.x*q.z*(side?-1:1),i=q.n[0];
   // The inward ends stop short of the adjoining case at the return.
   if(k===3)scent(-s*.271,.903);
   else if(k===1){
    casework(-s*.339,0,.752,4.325,.906,1.021,wood,i,5);
    for(let j=-2;j<=2;j++){
     const u=-s*.339+j*.794;box(u,1.309,.75,.726,.825,.16,wood,oak);panel(u,1.311,.665,.646,.76,white,damask((j+side+2)%3));
     detail(1,()=>finial(u,1.736,.734,.107));
    }
   }else pottery(i,-s*.325,.841,q.body);
   for(const a of sides)rod(1.534*a,5.007,.316,1.534*a,6.651,.09,.025,brass);
   festoon(0,5.997,.855,6.68,.712,.482,q.cloth);banner(0,5.053,.316,3.824,i);
   flag(-s*3.176,5.933,1.032,colours(i),s,1.682);
   if(k===3)lamp(s*2.643,5.945,1.029,2.489);
  }
 }
 function high(q,k,side,j){
  // Great hanging specimens inside the second rank of columns, visible from
  // the upper walk. Every suspension goes up to a rail between two posts.
  front(q,side,j,19.982);
  const t=(side?q.t:q.n)[j],a=(j+side*5+k*3),h=7.65+2.61*(.5+.5*sin(a*1.6)),c=q.cloth;
  if(a%4===0){
   for(const s of sides){box(s*2.94,h*.5,0,.17,h,.171,q.body);box(s*2.94,h*.5,4.5,.17,h,.171,q.body)}
   for(let j=0;j<9;j++)grid(1,5,j%2?cream:c,silk,(u,v)=>[-3.146+(j+u)*.699,h+1.07*sin(v*PI),4.66*v]);
   for(let j=-1;j<=1;j++)festoon(j*2.022,h,0,2.061,.473,.329,c,silk,12);
   box(0,h-.028,0,6.314,.139,.24,bronze);
  }else{
   const n=a%3===0?5:3;
   for(const s of sides){box(s*3.014,h*.5,.15,.157,h,.192,q.body);finial(s*3.014,h,.15,.171)}
   box(0,h,.15,6.348,.236,.287,brass);
   for(let j=0;j<n;j++){
    const u=(j-(n-1)*.5)*5.922/n,w=5.66/n,low=3.427+.984*sin(j*4+a);
    const print=k===1?(j%2?6:5):k===2?[4,3,4,6][(j+a)%4]:[0,1,2,4][(j+a)%4];
    grid(5,2,white,rug(print),(p,v)=>[u+w*(p-.5),low+v*(h-low),.09+.104*sin(10*p+j)]);
   }
  }
  if(a%2===0){
   banner(0,h-.49,-.287,3.864,t);
   for(const s of sides)rod(1.369*s,h,.15,1.369*s,h-.148,-.287,.032,gold);
  }
  if(k===0){
   for(const s of sides){
    // Fringe and turned bosses above the visitor's eye on the gallery.
    const d=s*2.811;finial(d,h+.031,.15,.169);ball(d,h-.178,-.012,.127,gilt,.152,6);
    if(a%4)festoon(s*1.446,h-.127,-.081,2.889,.541,.278,a%2?teal:red,silk,16);
   }
  }
  for(let u=-2;u<=2;u++){
   const x=u*1.24;box(x,1.04,2.078,1.19,2.08,1.151,q.body,oak,false);
   panel(x,1.04,1.488,1.013,1.79,white,rug((u+2+a)%7));
  }
 }
 function pavilion(x,z,h,t){
  // In the SW court a row of much taller silk trophies reads across the
  // walk: radial seams, weighted lambrequins, a pierced top and gilt knop.
  X=-x;Z=z;Y=0;A=-1;C=D=0;E=1;
  for(let j=0;j<12;j++){
   const p=j*turn/12,r=3.009;
   const edge=u=>p+u*turn/12;
   grid(3,5,j%2?cream:t,silk,(u,v,m)=>{
    const b=edge(u),d=[3.25,3.081,2.39,1.367,.868,.739][m]-.071*sin(PI*u);
    return [d*sin(b),h+2.147*v,d*cos(b)];
   });
   grid(5,1,t,solid,(u,v)=>[3.249*sin(edge(u)),h-(1-v)*(.224+.32*sin(u*PI)),3.249*cos(edge(u))]);
   if(!(j%2)){
    const a=r*sin(p),b=r*cos(p);
    box(a,h/2,b,.147,h,.147,walnut,oak);finial(a,h-.113,b,.178);
    grid(4,2,white,rug((j/2)%3),(u,v)=>[a+(u-.5)*.994*cos(p),h-2.78+v*2.643,b-(u-.5)*.994*sin(p)]);
   }
  }
  lathe(0,h-.164,0,3.27,.194,[1,0,1,.9,.986,1],gold,24);
  lathe(0,h+2.107,0,.758,.985,[1.08,0,1,.148,.685,.397,.316,.663,.1,1],brass,12);
  finial(0,h+3.013,0,.164,gilt);
 }
 function deep(q,k,side,j,depth){
  front(q,side,j,depth);const a=j+k*3+side,h=2.41+1.53*(a%3);
  box(0,.501,0,5.934,1.002,1.37,q.body,oak,false);
  for(let u=-2;u<=2;u++)panel(u*1.157,h*.5+1.021,.35,1.089,h,white,rug((a+u+2)%7));
  box(0,1+h,.376,6.099,.16,.61,brass);
  for(const s of sides)box(s*2.98,h*.5+.561,.326,.133,h+1.121,.17,wood,oak,false);
  if(a%2===1)panel(0,h+.716,.057,3.138,.583,white,title(q.n[j%q.n.length]));
 }
 function recession(q,k){
  // Simplified silhouettes from 99 m out to the last bays. Full-depth ledges,
  // pockets of open floor, then narrow standards disappearing into the haze.
  for(let j=q.n.length;j<36;j++){
   const v=j+k*5,i=q.n[v%q.n.length],h=2.56+(v%4)*.666;
   front(q,0,j);
   box(0,.449,1.414,5.694,.898,1.48,q.body,oak,false);
   panel(0,2.157,4.33,6.414,4.28,white,rug(v%7));
   for(const s of sides){
    box(s*2.697,h*.5,1.69,.163,h,.17,wood,oak,false);
    panel(s*1.946,1.653,1.71,1.413,1.496,white,damask((v+s)%3));
   }
   if(v%3===0)lathe(0,.9,1.355,.576,1.95,[.66,0,1,.48,.46,1],cream,6,enamel(v%4));
   else panel(0,1.811,1.13,1.677,1.831,white,rug(v%8));
   box(0,h,1.957,5.729,.25,2.802,q.cloth,solid,false);
   panel(0,h-.121,.542,3.335,.662,white,title(i));
   if(v%2===0)quad([1.396,4.139,.405],[3.193,4.63,1.201],[3.193,5.963,1.201],[1.396,5.49,.405],white,colour(colours(i)));
  }
 }
 for(let k=0;k<4;k++){
  const q=courts[k],name=['India & manufactures','British industry','France & Belgium','International courts'][k];
  batch=shade();elbow(q,k);flush(batch,name+' · transept');
  for(const side of [0,1]){
   const row=side?q.t:q.n;
   for(let j=1;j<row.length;j+=2){
    batch=shade();bay(q,k,side,j);if(j+1<row.length)bay(q,k,side,j+1);
    flush(batch,name+(side?' · cross ':' · nave ')+j);
   }
  }
  batch=shade();
  for(let j=1;j<q.n.length;j++)high(q,k,0,j);
  for(let j=2;j<q.t.length;j++)high(q,k,1,j);
  for(let d=2;d<=6;d++)for(let j=2;j<14;j++){
   if(!k&&(d===2&&[2,5,8].includes(j)||j===2&&d===4))pavilion((j+2)*B,(d+2)*B,8.469+(d+j)%3*.534,(j+d)%2?indigo:red);
   deep(q,k,0,j,14.64+d*B);
  }
  flush(batch,name+' · inner ranks',false,true);batch=shade();recession(q,k);flush(batch,name+' · perspective');
  flush(veil,name+' · glass and contact',true);veil=shade();
 }
 // One batch per pair of near bays. Retain the silhouette and title at
 // distance; shed gilded beads, fringe and small wares in two stages.
 return {update({camera}){
  for(const a of lots){
   const d=a.box.distanceToPoint(camera.position);
   // From the main avenue the back benches are mostly occluded. Their
   // full set of folds and turned details is for the raised walk instead.
   const near=d<(ctx.compact?9:12),mid=d<(a.rear?15:ctx.compact?19:24);
   a.ob.visible=d<(a.glass?45:274);a.ob.castShadow=!a.glass&&d<(ctx.compact?40:48);
   a.ob.geometry.setDrawRange(mid?a.skip:0,near?a.full:mid?a.mid:a.far);
  }
 }};
}
