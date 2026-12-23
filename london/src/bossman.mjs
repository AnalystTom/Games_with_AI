// BOSSMAN’S • EC1. In metres relative to the open door. +Z faces the pavement.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';
const X=-57.5,Z=-47.45, floorY=.022, tillY=1.09;
const {PI,cos,sin,abs,max,min}=Math, tau=2*PI;
const ink=0x073939, petrol=0x10534d, bottle=0x12645b, iron=0x172029, black=0x10131a,
 brass=0xbf8539, steel=0xabb5b3, chalk=0xfaf1d4, red=0xcd3021, orange=0xff6a1a, amber=0xffbb36,
 white=0xffffff, oak=0x92512a, wood=0x65301e;
const both=[-1,1];
// The same local light drives the room, the grocer and the cash. No timers:
// the first frame of the alarm is already hot, including when seeking or pausing.
export function counterAlarm({take,player,reduced}){
 const age=player?.grab??0;
 if(!player||!take||(take.phase!=='lift'&&take.phase!=='run')||!(take.alarm??(age>=.19)))return 0;
 const d=Math.hypot(player.x-X,player.z-(Z-8)),k=min(1,max(0,(d-4)/12));
 const pulse=reduced?.83:.54+.46*(.5+.5*cos(8.15*(age-.19)))**2;
 return pulse*(1-k*k*(3-2*k));
}
const tint=(hex,k)=>new T.Color(hex).multiplyScalar(k);
// Rectangles in the original, pre-downsampled signwriter's sheet.
const sign=[0,0,2048,256], header=i=>[i*512,256,512,128], dept=i=>[256*i,384,256,128],
 poster=i=>[i*256,512,256,384], label=i=>[(i%16)*128,i<16?896:1152,128,i<16?256:192],
 small=i=>[i*256,1344,256,192], strip=i=>[i*512,1536,512,64], price=i=>[128*(i%16),1600,128,64];
const sub=([x,y,w,h],u,v,s,t)=>[x+w*u,y+h*v,w*s,h*t];
const col=new T.Color();
// One indexed draw per finish. Flat normals at joins, UV islands inside the print bleed.
class Batch {
 constructor(name,mat){this.name=name;this.mat=mat;this.pos=[];this.rgb=[];this.uv=[];this.idx=[]}
 q(a,b,c,d,color,cell,edge=2){
  const i=this.pos.length/3;this.pos.push(...a,...b,...c,...d);this.idx.push(i,i+1,i+2,i,i+2,i+3);
  const {r,g,b:blue}=col.set(color);for(let j=0;j<4;j++)this.rgb.push(r,g,blue);
  if(this.mat.defines?.SOFT)this.uv.push(-1,-1,1,-1,1,1,-1,1);
  if(this.mat.uniforms?.printSheet){
   const [x,y,w,h]=cell;const l=(x+edge)/2048,r=(x+w-edge)/2048,t=1-(y+edge)/1664,v=1-(y+h-edge)/1664;
   this.uv.push(l,v,r,v,r,t,l,t);
  }
 }
 emit(root){
  if(!this.idx.length)return;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
  if(this.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setIndex(this.idx);g.computeVertexNormals();
  const mesh=new T.Mesh(g,this.mat);mesh.name=this.name;root.add(mesh);
  mesh.receiveShadow=!!this.mat.isMeshStandardMaterial;
  mesh.castShadow=mesh.receiveShadow||this.mat.defines?.FINISH===4;
  this.pos=this.rgb=this.uv=this.idx=null;
 }
}
// Reusable local drawing plane: +u to the right, +v towards the customer.
function plane(x=0,z=0,a=0){
 const c=cos(a),s=sin(a),p=(u,y,v)=>[x+c*u+s*v,y,z-s*u+c*v];
 function shift(u,v,angle=0){return plane(x+c*u+s*v,z-s*u+c*v,a+angle)}
 function face(m,u,y,v,w,h,k,cell,lean=0){
  const b=y-h/2,t=y+h/2,l=u-w/2,r=u+w/2;
  m.q(p(l,b,v),p(r,b,v),p(r,t,v-lean),p(l,t,v-lean),k,cell);
 }
 function flat(m,u,y,v,w,d,k,cell){
  m.q(p(u-w/2,y,v+d/2),p(u+w/2,y,v+d/2),p(u+w/2,y,v-d/2),p(u-w/2,y,v-d/2),k,cell);
 }
 function box(m,u,y,v,w,h,d,k){
  const b=y-h/2,t=y+h/2,l=u-w/2,r=u+w/2,f=v+d/2,g=v-d/2;
  const A=p(l,b,f),B=p(r,b,f),C=p(r,b,g),D=p(l,b,g),E=p(l,t,f),F=p(r,t,f),G=p(r,t,g),H=p(l,t,g);
  m.q(A,B,F,E,k);m.q(B,C,G,F,k);m.q(C,D,H,G,k);m.q(D,A,E,H,k);m.q(E,F,G,H,k);m.q(D,C,B,A,k);
 }
 function round(m,u,y,v,r,k,cell,n=32){
  const centre=p(u,y,v),pt=t=>p(u+r*cos(t),y+r*sin(t),v);
  for(let i=0;i<n;i++){
   const a=tau*i/n,b=tau*(i+1)/n;m.q(centre,pt(a),pt(b),centre,k,cell);
   if(cell){const [x,h,w,d]=cell,uv=t=>[(x+w*(.5+.5*cos(t)))/2048,1-(h+d*(.5-.5*sin(t)))/1664],cx=(x+w/2)/2048,cy=1-(h+d/2)/1664;
    m.uv.splice(-8,8,cx,cy,...uv(a),...uv(b),cx,cy)}
  }
 }
 // A turned profile, [height, radius, colour of the band below].
 function lathe(m,u,y,v,profile,n=12){
  const pt=(j,i)=>p(u+profile[j][1]*sin(tau*i/n),y+profile[j][0],v+profile[j][1]*cos(tau*i/n));
  for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++)m.q(pt(j-1,i),pt(j-1,i+1),pt(j,i+1),pt(j,i),profile[j][2]);
 }
 return {p,shift,box,face,flat,round,lathe};
}
const world=plane(),{box,face,flat,round,lathe}=world;
function wire(m,start,end,width,k,n=6){
 const d=new T.Vector3(...end).sub(new T.Vector3(...start)).normalize(),u=new T.Vector3(0,1,0);
 if(abs(d.y)>.94)u.set(1,0,0);u.cross(d).normalize().multiplyScalar(width);
 const v=new T.Vector3().crossVectors(d,u);
 const at=(pt,t)=>[pt[0]+cos(t)*u.x+sin(t)*v.x,pt[1]+cos(t)*u.y+sin(t)*v.y,pt[2]+cos(t)*u.z+sin(t)*v.z];
 for(let i=0;i<n;i++){const a=tau*i/n,b=tau*(i+1)/n;m.q(at(start,a),at(start,b),at(end,b),at(end,a),k)}
}

// Private analytic light field. The ceiling strips, warm pendant pools, and the
// cool bank of chillers have corresponding highlight lobes in the polished floor.
// No render target samples, dynamic lights, environment captures or shadow passes inside.
const vertexShader=`
varying vec3 P,N,C,V; varying vec2 st;
void main(){P=position;N=normal;C=color;st=uv;vec4 w=modelMatrix*vec4(position,1.);
 V=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const fragmentShader=`
uniform float night,alarm;
varying vec3 P,N,C,V;varying vec2 st;
#ifdef PRINTED
uniform sampler2D printSheet;
#endif
float hash(vec2 p){vec3 f=fract(p.xyx*.1031);f+=dot(f,f.yzx+33.33);return fract((f.x+f.y)*f.z);}
float noise(vec2 p){vec2 u=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(u),hash(u+vec2(1,0)),f.x),mix(hash(u+vec2(0,1)),hash(u+1.),f.x),f.y);}
float sq(float a){return a*a;}
float boxDistance(vec2 q,vec2 b){vec2 d=abs(q)-b;return length(max(d,0.))+min(0.,max(d.x,d.y));}
float line(float a,float w){return 1.-smoothstep(w*.34,w,abs(a));}
float lightPool(vec2 p){return exp(-dot(p,p));}
float stripLight(vec2 p,float blur){
 vec2 q=abs(vec2(mod(p.x+1.98,3.96)-1.98,mod(p.y+2.62,2.60)-1.30));
 float d=length(max(q-vec2(.097,.78),0.));return exp(-sq(d/blur))*float(abs(p.x)<5.83&&abs(p.y+4.0)<3.94);
}
void main(){
 vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.),v=normalize(V);vec3 r=reflect(-v,n);
 vec3 c=C;float alpha=1.;
 #ifdef PRINTED
 c*=texture2D(printSheet,st).rgb;
 #endif
 #if FINISH==0
 // Local colour of the painted fittings, enamel, stock and wrapping.
 float shelf=clamp(P.y*.48,0.,1.);float under=1.-smoothstep(-.7,.46,n.y);
 float front=.13*max(0.,n.z)+.06*abs(n.x);
 float pool=lightPool((P.xz-vec2(0.,-8.0))*vec2(.48,1.12));
 float lamp=lightPool((vec2(abs(P.x),P.z)-vec2(1.49,-7.87))*vec2(1.4,1.52));
 float ceiling=stripLight(P.xz,.61)*smoothstep(2.56,3.48,P.y);
 float key=.4+.37*shelf+.29*n.y+front+.14*cos(P.z*2.4)+.11*cos(P.x*1.62);
 key=(key+.29*pool+.89*lamp+1.6*ceiling)*(.83-.47*under);
 key*=1.-.52*smoothstep(2.43,3.42,P.y)*(1.-ceiling*.42);
 key*=1.-.39*smoothstep(8.88,10.07,-P.z);
 key*=1.-.32*smoothstep(4.38,6.11,abs(P.x));
 vec3 light=vec3(1.14,.795,.47)*max(.043,key)+vec3(.046,.052,.057);
 float cold=smoothstep(3.6,5.65,P.x)*(1.-smoothstep(2.94,3.42,P.y))*smoothstep(-9.7,-8.4,P.z)*(1.-smoothstep(-3.95,-3.25,P.z));
 light=mix(light,vec3(.65,1.07,1.36)*(.88+.33*n.y),cold);
 float bakery=smoothstep(4.3,5.61,P.x)*line(P.z+2.88,1.05)*line(P.y-1.65,.73);
 light+=vec3(1.48,.6,.12)*bakery;
 float window=smoothstep(-1.73,-.26,P.z);
 light+=window*mix(vec3(.55,.65,.72),vec3(.14,.11,.078),night);
 light+=window*vec3(.17,.066,.013)*line(P.y-2.52,.87);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),4.);
 vec2 grain=P.xz+vec2(.314,.897)*P.y;
 c*=light;
 if(P.y>3.23){
  float tile=smoothstep(.0,.09,min(abs(mod(P.x+.301,.602)-.301),abs(mod(P.z+.692,.602)-.301)));
  c*=.6+.38*tile+.083*hash(floor(P.xz*335.));
 }
 #ifdef GLOSS
 float spec=pow(max(0.,dot(r,normalize(vec3(-.26,.77,.42)))),29.);
 spec+=pow(max(0.,dot(r,normalize(vec3(.52,.61,-.41)))),48.);
 spec+=.44*line(abs(r.x)-.61,.12)*smoothstep(.1,.5,r.y);
 float strip=stripLight(P.xz+r.xz*((3.29-P.y)/max(.08,r.y)),.17)*smoothstep(.0,.49,r.y);
 c+=mix(vec3(1.,.83,.6),vec3(.68,.92,1.),cold)*(.19*spec+.046*edge+.215*strip);
 #ifdef PRINTED
 vec2 label=st*vec2(2048.,1664.);float height=1664.-label.y;
 float u=fract(label.x/128.),t=height>1152.?(height-1152.)/192.:(height-896.)/256.;
 float crinkle=noise(label*.183);float film=fract(u*.91+r.x*.15+crinkle*.076+.013*sin(51.*u));
 c*=.64+.29*smoothstep(.0,.185,min(t,1.-t))+.124*crinkle;
 c+=vec3(.19,.144,.111)*line(film-.24,.058)*(.4+.6*crinkle)*smoothstep(.031,.24,t);
 #endif
 #endif
 #ifdef WOVEN
 float cotton=noise(grain*vec2(156.,182.));
 float rub=smoothstep(.51,.88,noise(grain*27.))*(.32+.68*cotton);
 c*=.81+.24*hash(floor(grain*1330.))+.097*cotton;
 c=mix(c,vec3(.42,.193,.022),.21*rub);c+=vec3(.16,.11,.045)*edge;
 #endif
 #ifdef GRAIN
 vec2 timber=vec2(P.x+P.y*.4,P.z+P.y);
 float rings=noise(timber*vec2(5.,47.));
 c*=.64+.18*rings+.19*noise(timber*vec2(7.,237.)+3.*rings)+.13*hash(floor(grain*480.));
 c+=vec3(.042,.021,.009)*line(abs(r.x)-.23,.32)*max(r.y,0.);
 #endif
 // The wall above the till and the two rows of stock catch the red light.
 // Keep the food, the ochre bag and the shop windows legible outside its pool.
 if(alarm>0.&&P.z<-.25){
  vec3 delta=P-vec3(-.67,2.105,-9.65);
  float poolRed=exp(-dot(delta*delta,vec3(.26,.55,.185)));
  float kick=1./(.22+dot(delta,delta));
  float side=.46+.54*max(0.,dot(n,normalize(-delta)));
  float bounce=lightPool((P.xz-vec2(-.47,-7.55))*vec2(.46,.85));
  float spill=(.55*poolRed+kick)*side+.23*bounce;
  c.gb*=1.-min(.58,alarm*spill*.62);
  c.r+=alarm*spill*(.24+.92*c.r+.42*c.g);
  // Soft mirrored core on the varnished top, plus a broken streak on the lip.
  #if defined(GRAIN) || defined(GLOSS)
   vec2 image=delta.xz-v.xz*(max(0.,-delta.y)/max(.04,v.y));
   float glint=lightPool(image*vec2(2.7,1.43))*max(0.,n.y)*smoothstep(.04,.22,v.y);
   c+=vec3(1.,.016,.019)*alarm*(glint*2.1+.124*bounce*(.4+edge));
  #endif
 }
 #elif FINISH==1
 // Diffusers are authored above linear white for the game lens's halation.
 c*=mix(.91,1.08,night);
 #ifdef PRINTED
 // Slight falloff between the tubes inside the signwriter’s light boxes.
 c*=.86+.109*cos(P.x*4.81)+.082*noise(vec2(P.x*2.7,P.y*13.));
 c*=1.+.24*line(P.y-3.52,.43);
 #endif
 #elif FINISH==2
 vec2 p=P.xz,grid=p/.468+.5,f=fract(grid);vec2 tile=floor(grid);
 vec2 e=min(f,1.-f);float seam=smoothstep(.002,.012+min(.035,fwidth(grid.x)*.38),min(e.x,e.y));
 float bits=noise(p*115.)+.5*noise(p*312.);float tone=.69+.139*hash(tile)+.131*bits+.091*noise(p*9.);
 float chequer=mod(tile.x+tile.y,2.);vec3 stone=mix(vec3(.53,.43,.303),vec3(.373,.34,.252),chequer);
 if(abs(tile.x)==3.||abs(tile.x)==11.)stone=vec3(.045,.13,.118);
 float d=boxDistance(vec2(abs(p.x),p.y)-vec2(2.31,-3.59),vec2(.65,1.96));
 d=min(d,boxDistance(p-vec2(0.,-8.),vec2(2.64,.47)));d=min(d,5.6-abs(p.x));
 d=min(d,9.94+p.y);
 float occlusion=.23+.77*smoothstep(-.06,.72,d);
 float warmth=.426+.482*stripLight(p,1.13)+.49*lightPool((p-vec2(0,-7.37))*vec2(.45,1.12));
 c=stone*tone*mix(.39,1.,seam)*mix(vec3(1.13,.84,.55)*warmth,vec3(.45,.8,.91),smoothstep(3.7,5.8,p.x));
 vec2 refl=p-v.xz*(3.26/max(.067,v.y))+(bits-.75)*.051;
 float shine=stripLight(refl,.235)+.32*stripLight(refl,.68);
 vec2 pendant=p-v.xz*(2.66/max(.06,v.y));
 shine+=1.8*lightPool((vec2(abs(pendant.x),pendant.y)-vec2(1.49,-7.87))*vec2(2.7,1.8));
 // Broken reflections of the counter rail and the facing stock in the tile polish.
 float blur=(bits-.74)*.096+.024*noise(p*32.);
 float front=(-7.49-p.y)/min(-.001,-v.z);vec2 till=vec2(p.x-front*v.x,front*v.y+blur);
 float seen=float(front>0.&&v.z>.03)*(1.-smoothstep(2.6,2.8,abs(till.x)))*(1.-smoothstep(.84,1.28,till.y));
 float side=(1.668+sign(v.x)*p.x)/max(.001,abs(v.x));vec2 rail=vec2(p.y-side*v.z,side*v.y+blur);
 float stock=float(side>0.&&abs(p.x)<1.68)*line(rail.x+3.59,2.37)*(1.-smoothstep(1.35,1.83,rail.y));
 float polish=seam*(.16+.43*pow(1.-v.y,2.));
 c=mix(c,vec3(.059,.146,.106),seen*polish);
 c=mix(c,vec3(.235,.067,.018)+vec3(.34,.236,.17)*line(fract(rail.y/.293)-.5,.37),stock*polish*.84);
 c+=vec3(.49,.27,.13)*line(till.y-1.,.22)*seen*polish;
 c+=vec3(1.,.73,.455)*shine*polish*(1.-max(stock,seen));
 c+=vec3(.11,.17,.22)*smoothstep(4.,5.7,p.x)*line(mod(p.y+1.,1.06)-.53,.31)*seam*smoothstep(3.,4.,-p.y);
 if(alarm>0.){
  vec2 image=p-v.xz*(2.105/max(.067,v.y))-vec2(-.67,-9.65);
  float trail=lightPool((image+blur)*vec2(1.8,.73))+.4*lightPool(image*vec2(.59,.36));
  float wash=lightPool((p-vec2(-.43,-6.34))*vec2(.34,.38));
  float core=lightPool((image+blur*1.8)*vec2(4.6,1.69));
  c.gb*=1.-alarm*min(.51,.18*wash+.39*trail);
  c+=vec3(1.,.009,.012)*alarm*(.38*wash+polish*(trail*3.91+core*4.12));
 }
 c*=occlusion*mix(.46,1.,smoothstep(-.21,1.36,-p.y));
 #elif FINISH==3
 // Reflected transoms and ghost ceiling bars in the two layers of safety glass.
 float fres=pow(1.-abs(dot(v,n)),3.);float inside=float(V.z<0.||abs(n.x)>.5);
 vec2 q=vec2(abs(n.z)>.5?r.x:r.z,r.y)/max(.27,abs(dot(r,n)));
 float bar=line(mod(q.x*2.8+.05,1.)-.5,.049)*line(q.y-.28,.47);
 float sheen=pow(max(0.,r.y),2.)*.36+bar*.18;
 float ceiling=stripLight(P.xz+r.xz*((3.22-P.y)/max(r.y,.04)),.09)*smoothstep(.01,.14,r.y);
 c=mix(vec3(.14,.31,.43),vec3(.09,.216,.28),inside)+vec3(.51,.6,.78)*sheen+vec3(1.08,.92,.61)*ceiling;
 alpha=.062+.31*fres+.21*sheen+.26*ceiling;
 if(P.z>-.26){
  vec2 uv=q+vec2(.093,.148)*P.xy;float haze=noise(P.xy*vec2(15.,2.3));
  float lintel=line(uv.y-.28,.026)*line(uv.x-.081,.986);
  float glow=line(fract(uv.x*3.91)-.53,.24)*line(uv.y-.078,.101);
  c+=vec3(1.,.63,.39)*(.45*lintel+.32*glow);
  alpha+=(1.-inside)*(.064*haze+.135*lintel+.143*glow);
 }
 #elif FINISH==4
 // Stock brick: stagger, arris wear, sooted patches and lime beds, all in metres.
 vec2 u=vec2(abs(n.z)>.5?P.x:P.z,P.y);vec2 b=u*vec2(4.42,13.14);b.x+=.5*mod(floor(b.y),2.);
 float h=hash(floor(b));vec2 f=fract(b),d=min(f,1.-f)*vec2(3.,1.);
 float grit=hash(floor(u*151.));float mortar=smoothstep(.023,.081,min(d.x,d.y)+.04*grit);
 c=mix(vec3(.48,.397,.291),C*(.6+.68*h)+vec3(.08,-.016,-.014)*hash(floor(b)*1.9),mortar);
 c*=.57+.18*noise(u*2.2)+.2*noise(u*vec2(8.,1.))+.17*grit;
 c*=mix(vec3(.97,.94,.99),vec3(.17,.20,.29),night)*(.61+.24*n.z-.115*n.x);
 c+=vec3(.112,.049,.011)*exp(-abs(P.y-4.13)*2.23)*max(0.,n.z);
 #elif FINISH==5
 // The first metre of pavement catches the warm kick from the open threshold.
 c=vec3(1.,.464,.141);alpha=(.062+.21*line(P.x,1.88))*(1.-smoothstep(0.,.99,P.z))*night;
 alpha*=.68+.32*noise(P.xz*31.);
 #elif FINISH==6
 float d=length(max(abs(st)-vec2(.42,.27),0.)*vec2(1.63,1.32));
 alpha=(1.-smoothstep(.075,1.,d))*.75;
 #elif FINISH==7
 // Ribbed ruby glass. The core stays white-pink inside its red rim.
 float facing=clamp(dot(n,v),0.,1.),rib=.79+.21*cos(P.y*324.);
 c=C*(.24+.53*facing)*rib+vec3(.24,.121,.069)*pow(facing,12.);
 c+=alarm*rib*(vec3(3.42,.015,.035)+vec3(5.,1.41,.53)*pow(facing,6.));
 #elif FINISH==8
 float radius=dot(st,st);
 c=vec3(2.45,.012,.024);
 alpha=alarm*(.51*exp(-14.*radius)+.19*exp(-4.1*radius))*(1.-smoothstep(.6,1.,radius));
 #endif
 gl_FragColor=vec4(c,alpha);
}`;
function workshop(ctx,shop,bag,merchandise,alarm){
 const texture=ctx.tex('bossmanPrint'),night=ctx.u.night,all=[];
 const batch=(name,material,parent=shop)=>{const b=new Batch(name,material);all.push([b,parent]);return b};
 function finish(name,kind,features='',parent){
  const uniforms={night,alarm},defines={FINISH:kind};for(const f of features.split(' '))if(f)defines[f]=1;
  if(defines.PRINTED)uniforms.printSheet={value:texture};
  const transparent=kind===3||kind===5||kind===6||kind===8;
  const mat=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,transparent,depthWrite:!transparent,defines,uniforms,vertexShader,fragmentShader});
  if(kind===8)mat.blending=T.AdditiveBlending;
  mat.forceSinglePass=true;return batch(name,mat,parent);
 }
 const groups={
  masonry:finish('London stocks',4),outside:batch('Stone, slates and sashes',new LitSurface({vertexColors:true,roughness:.76,side:T.DoubleSide})),
  room:finish('Shop fittings',0),metal:finish('Enamel and steel',0,'GLOSS'),grain:finish('Joinery',0,'GRAIN'),
  glass:finish('Glazing',3),tiles:finish('Polished terrazzo',2),spill:finish('Door spill',5),
  glow:finish('Hot glass',1),lit:finish('Backlit lettering',1,'PRINTED'),paper:finish('Print',0,'PRINTED'),
  goods:finish('Wrappers',0,'PRINTED GLOSS',merchandise),stock:finish('Pantry',0,'GLOSS',merchandise),
  canvas:finish('Ochre canvas',0,'WOVEN',bag),patch:finish('Number seven',0,'PRINTED WOVEN',bag),
  hardware:finish('Zip and webbing',0,'GLOSS',bag),bagShade:finish('Duffel contact',6,'SOFT',bag),
  ruby:finish('Ruby glass',7),aura:finish('Red spill',8,'SOFT'),
  shade:finish('Contact shadows',6,'SOFT')
 };
 let seed=79831;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 return {...groups,rnd,emit:()=>{for(const [b,parent] of all)b.emit(parent)}};
}

// Wall returns, glazing and islands use the same dimensions for their footprints.
function footprints(){
 const blocks=[];
 function rect(x,z,w,d){blocks.push([[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>[X+x+u*w/2,Z+z+v*d/2]))}
 rect(0,-10.19,13.2,.22);
 rect(0,-9.965,5.88,.238); // display cubbies, leaving 1.336 m behind the till
 for(const s of both)rect(s*4.25,-10.001,2.62,.166);
 for(const s of both){
  rect(s*6.47,-5.15,.26,10.3);rect(s*4.05,-.14,5.1,.28);
  rect(s*5.94,-5.17,.82,9.24);rect(s*2.31,-3.59,1.34,4.04);
  if(s<0)rect(-4.947,-.607,1.139,.588);else rect(4.839,-.632,.828,.628);
 }
 rect(0,-8,5.4,1.02);
 return blocks;
}
function shell(m){
 const {outside,tiles,room,metal,glow,glass,lit,paper,spill}=m;
 box(outside,0,-.053,-5.15,13.2,.146,10.3,iron);flat(tiles,0,floorY,-5.15,13.16,10.3,white);
 box(room,0,1.83,-10.145,13.02,3.66,.13,0xd19d67);
 for(const s of both){
  box(room,s*6.425,1.82,-5.105,.17,3.64,10.21,0xbb9b64);
  const x=s*4.05;
  box(metal,x,.189,-.144,5.1,.378,.274,ink);box(metal,x,.388,-.134,5.1,.045,.268,brass);
  for(const dx of [1.551,3.09,4.772,6.29]){
   box(metal,dx*s,1.516,-.103,.102,3.032,.188,ink);box(metal,dx*s,1.52,-.006,.017,2.996,.01,brass);
  }
  box(metal,6.445*s,1.675,-.098,.31,3.35,.195,ink);
  for(const y of [.105,2.31,2.69,2.96])box(metal,x,y,-.118,5.06,.053,.17,ink);
  face(glass,x,1.665,-.131,4.91,2.527,white);
  // Both door leaves are parked behind the fixed panes.
  const dx=s*2.296;
  face(glass,dx,1.323,-.225,1.47,2.513,white);
  for(const u of [1.535,3.04])box(metal,s*u,1.332,-.234,.065,2.63,.066,steel);
  for(const y of [.084,2.627])box(metal,dx,y,-.233,1.524,.089,.084,steel);
  for(const y of [.902,1.472])for(let j=0;j<8;j++)round(room,s*(1.68+j*.174),y,-.207,.019,0xf3debc,null,8);
  box(metal,s*1.669,1.12,-.059,.035,.487,.044,brass);
  for(const y of [.915,1.33])box(metal,s*1.669,y,-.13,.035,.034,.127,brass);
  box(metal,x,2.49,-.109,4.931,.316,.158,ink);
  face(lit,s*4.04,2.488,-.022,4.85,.298,tint(0xffefcd,1.13),strip(s<0?0:1));
  plane(x,-.193,PI).face(paper,0,2.488,0,4.81,.291,white,strip(s<0?1:0));
  face(paper,s*4.04,1.347,-.095,.78,1.15,white,poster(s<0?0:1));
  for(const off of both)wire(metal,[s*4.04+off*.31,1.899,-.1],[s*4.04+off*.31,2.28,-.1],.004,iron,4);
 }
 box(metal,0,2.851,-.134,13.2,.316,.268,ink);box(metal,0,2.671,-.184,3.19,.081,.226,steel);
 face(lit,0,2.837,.003,2.755,.231,tint(0xffe4ad,1.54),strip(2));
 box(metal,0,3.54,-.143,13.2,1.135,.694,ink);
 box(metal,0,3.551,.199,13.03,1.004,.091,brass);
 face(lit,0,3.56,.25,12.958,.951,tint(0xffe0a0,1.56),sign);
 for(const [y,c] of [[3.016,red],[2.974,orange],[2.932,amber]])box(metal,0,y,.198,13.12,.041,.126,c);
 box(metal,0,4.1,.041,13.19,.132,.673,ink);
 box(metal,0,2.908,.248,13.07,.043,.665,brass);
 box(glow,0,2.879,.473,12.85,.028,.032,tint(0xffbe59,3));
 for(let i=-4;i<=4;i++)box(glow,i*1.493,2.876,.311,.21,.036,.084,tint(0xffe5a8,4));
 // Threshold, rubber brush mat and a narrow pool on the actual pavement.
 box(metal,0,.023,-.122,2.998,.01,.242,steel);
 flat(spill,0,.009,.495,12.92,.99,white);flat(room,0,.028,-.795,2.756,1.02,black);
 for(let i=-56;i<=56;i++)flat(room,i*.024,.029,-.795,.013,.965,0x3b3730);
 flat(paper,0,.031,-.796,1.878,.39,tint(0xeab780,.64),header(0));
 // Window letters, club notice and reverse-facing exit lintel.
 box(metal,2.29,1.928,-.32,1.187,.612,.057,iron);
 face(lit,2.29,1.928,-.286,1.146,.578,tint(white,3.15),small(0));
 face(paper,-2.29,1.998,-.096,.525,.415,white,small(7));
 plane(-2.29,-.102,PI).face(paper,0,1.998,0,.525,.415,white,small(5));
 const reverse=plane(0,0,PI);reverse.face(lit,0,2.816,.284,2.85,.267,tint(0xffdfaa,1.3),strip(3));
 for(const s of both)reverse.face(paper,s*4.04,1.347,.103,.78,1.15,white,poster(s>0?7:6));
 reverse.face(paper,-2.29,1.928,.351,1.114,.533,white,small(5));
}
function ceiling(m){
 const {room,metal,glow}=m;
 box(room,0,3.67,-5.17,13.16,.18,10.16,0xbfb493);
 for(let i=-10;i<=10;i++)box(room,i*.602,3.559,-5.14,.023,.04,10.03,0x77674d);
 for(let i=0;i<17;i++)box(room,0,3.557,-.391-i*.602,12.9,.043,.023,0x77674d);
 for(let i=-1;i<=1;i++)for(let j=0;j<4;j++){
  const x=i*3.96,z=-1.32-j*2.6;if(i===0&&j===3)continue;
  box(metal,x,3.483,z,.408,.153,1.847,steel);box(room,x,3.421,z,.362,.053,1.802,iron);
  for(const off of both){
   box(glow,x+off*.086,3.391,z,.064,.058,1.68,tint(i===1?0xd4f8ff:0xffe8b9,3.7));
   box(metal,x+off*.194,3.388,z,.019,.093,1.836,chalk);
  }
  for(let k=-5;k<=5;k++)box(metal,x,3.353,z+k*.153,.384,.023,.009,steel);
 }
 for(const x of [-2.105,2.105])for(const z of [-3.101,-7.315]){
  box(metal,x,3.532,z,.55,.052,.543,iron);
  for(let j=-6;j<=6;j++)box(room,x,3.5,z+j*.038,.5,.021,.019,steel);
 }
}
// Two flats over the shop. Recessed timber sashes, short brick arches, warm
// rooms with different blinds, soot-dark parapet, tiled roof and clay chimney pots.
function sash(m,f,y,w,seed){
 const {outside,glow,rnd}=m;
 const h=1.898,lit=seed%7===0||seed%5===1,paint=0xc6bfa5,stone=0xb9a78b;
 f.box(outside,0,y,.016,w+.224,h+.141,.032,0x332625);
 f.box(outside,0,y,.037,w+.093,h+.096,.031,paint);
 f.box(outside,0,y,.056,w,h,.015,0x231d1d);
 const panes=w>1.67?2:1;
 for(let j=0;j<panes;j++){
  const x=(j-(panes-1)*.5)*w/panes,W=w/panes-.081,H=h-.082;
  const shade=lit?0xffbb73:0x526a86;
  f.face(glow,x,y,.067,W,H,tint(shade,lit?.471:.221));
  for(let k=0;k<5;k++){
   const u=x+(k-2)*W/5,c=lit?.344+rnd()*.438:.108+.102*rnd();
   f.face(glow,u,y+.22,.068,W/5,1.372,tint(shade,c));
  }
  const drop=.16+.093*(seed%9);
  f.face(outside,x,y+.91-drop*.5,.0695,W,drop,lit?0x977750:0x564d44);
  for(let k=0;k<drop/.087;k++)f.box(outside,x,y+.899-k*.087,.078,W,.017,.014,0xb4a68b);
  for(const s of both){
   f.box(outside,x+s*W*.442,y,.073,W*.109,H,.01,lit?0xe0a862:0x423b3d);
   f.box(outside,x+s*W*.482,y,.097,.043,H,.045,paint);
  }
  f.box(outside,x,y,.087,.024,H,.03,paint);
  for(const k of [-.5,0,.5])f.box(outside,x,y+k*.886,.096,W,k===0?.079:.025,.046,paint);
 }
 for(const s of both)f.box(outside,s*(w*.5+.026),y,.077,.081,h+.07,.099,paint);
 if(panes>1)f.box(outside,0,y,.082,.112,h+.053,.103,paint);
 f.box(outside,0,y-1.026,.076,w+.38,.124,.152,stone);
 f.box(outside,0,y-1.112,.057,w+.24,.052,.113,0x614334);
 for(let i=-6;i<=6;i++){
  const u=i*(w+.18)/13;
  f.box(outside,u,y+1.118-.003*i*i,.043,(w+.18)/13-.005,.254,.087,i===0?stone:i%2?0x813623:0x9a4a2d);
 }
 if(seed%4===1){
  // A shallow zinc window trough, with sprays of geraniums.
  f.box(outside,0,y-.871,.111,w*.67,.168,.08,0x4a4834);
  for(let j=0;j<19;j++){
   const u=(rnd()-.5)*w*.64,v=.09+rnd()*.034,t=y-.804+rnd()*.22;
   outside.q(f.p(u,y-.819,v),f.p(u+.049,y-.807,v),f.p(u+.128,t,v+.019),f.p(u+.06,t-.013,v),j%3?0x425f31:0x73923f);
   if(j%3===1)f.round(outside,u+.083,t,v+.022,.033,red,null,6);
  }
 }
}
function upstairs(m){
 const {outside,masonry,metal,lit,glow}=m;
 box(masonry,0,7.169,-5.15,12.862,6.33,9.98,0xb38b69);
 for(const [j,f] of [plane(0,-.16),plane(6.431,-5.15,PI/2),plane(0,-10.14,PI),plane(-6.431,-5.15,-PI/2)].entries()){
  const w=j%2?9.98:12.862,n=j%2?3:4;
  if(j){
   // Dado and the recessed delivery bays close off the side and rear elevations.
   f.face(masonry,0,2.012,.103,w+.205,4.024,0xa37759);
   f.box(outside,0,.322,.115,w+.208,.64,.014,0x403836);
   for(let i=-1;i<=1;i++){
    const u=i*2.869;
    f.box(outside,u,2.438,.115,1.955,1.253,.02,0x534537);
    f.face(glow,u,2.438,.127,1.773,1.079,tint(0xb9a67a,.08));
    for(let k=-3;k<=3;k++)f.box(outside,u+k*.233,2.438,.134,.029,1.108,.012,iron);
    f.box(outside,u,2.438,.135,1.856,.039,.015,iron);
    f.box(outside,u,3.141,.129,2.092,.151,.061,0x9f8870);
   }
  }
  for(const [y,h,k] of [[4.148,.166,0xd2b796],[4.382,.08,0xa26341],[7.174,.094,0x9b6c51],[10.042,.094,0x72503c],[10.251,.117,0xb18e71],[10.363,.147,0x8d8274]])f.box(outside,0,y,.065,w+.232,h,.128,k);
  for(let i=0;i<n;i++){
   const u=(i-(n-1)/2)*w/(n+.083);
   for(let tier=0;tier<2;tier++)sash(m,f.shift(u,0),5.717+2.801*tier,j===0&&i%3===0?1.956:1.413,j*13+i+tier*4);
  }
  for(let k=0;k<w/.28;k++)f.box(outside,k*.28-w*.5+.096,10.131,.05,.126,.135,.091,0x8d654f);
  for(const s of both){
   const u=s*(w/2-.262);
   f.lathe(outside,u,4.154,.083,[[0,.052],[6.107,.052,iron]],8);
   for(let i=0;i<6;i++)f.box(outside,u,4.622+i*.947,.075,.137,.058,.144,iron);
  }
 }
 box(outside,0,10.252,-5.15,12.851,.116,9.94,0x403b37);
 for(const s of both){
  const f=plane(0,-5.15,s===1?0:PI);
  for(let j=0;j<27;j++)f.face(outside,0,10.305+.065*j,4.695-j*.174,12.487,.081,j%5===2?0x434955:0x39434d,.189);
  const side=plane(s*6.235,-5.15,s*PI/2);
  masonry.q(side.p(-4.724,10.259,0),side.p(4.724,10.259,0),side.p(0,12.089,0),side.p(0,12.089,0),0x995e3d);
  const x=s*5.697;
  box(masonry,x,11.516,-5.15,1.081,3.24,.785,0x9d6141);box(outside,x,13.151,-5.15,1.184,.204,.842,0x9b8065);
  for(let j=-1;j<=1;j++)lathe(outside,x+j*.31,13.245,-5.15,[[0,.131],[.361,.102,0xb96031],[.398,.123,0x974321],[.448,.117,0xae5829],[.449,.082,0xc67d46],[.244,.071,iron]],10);
 }
 box(outside,0,12.073,-5.15,12.54,.119,.217,0x865536);
 wire(outside,[4.14,11.49,-5.28],[4.14,13.669,-5.28],.016,iron);
 wire(outside,[3.549,13.638,-5.28],[4.624,13.638,-5.28],.014,steel);
 for(let j=0;j<6;j++)wire(outside,[3.59+.2*j,13.638,-5.584],[3.59+.2*j,13.638,-4.975],.009,steel,4);
 // Bullnose fascia supports and the two-sided illuminated blade sign.
 for(const s of both){
  const x=6.4*s;
  for(const y of [.138,2.754])box(metal,x,y,.02,.355,.201,.144,ink);
  for(const y of [.245,2.635,2.768])box(metal,x,y,.068,.367,.034,.075,brass);
  for(let i=-2;i<=2;i++)box(metal,x+i*.051,1.449,.008,.027,2.351,.046,petrol);
 }
 box(metal,-5.823,5.028,.38,.046,.063,1.119,iron);
 for(const dz of [.47,.851])box(metal,-5.823,4.905,dz,.022,.287,.02,iron);
 box(metal,-5.823,4.477,.643,.117,.621,.626,ink);
 for(const s of both){
  const f=plane(-5.823,.643,s*PI/2);
  f.round(metal,0,4.477,.062,.305,brass,null,28);f.round(lit,0,4.477,.064,.287,tint(0xffedae,1.86),[544,1344,192,192],28);
 }
}
// Planograms. A printed front, folded top and coloured returns keep each item
// legible close up. Behind the facing is a recessed, staggered reserve of stock.
const wrappers=[0xa5231e,0x2456a4,0xe89415,0x378045,0x482033,0xba2c17,0xe64572,0x53256e,
 0xd21e17,0x19476c,0xda711a,0x822944,0x29967c,0x74351a,0x20a699,0xa11129,
 0xb11e1f,0x88b229,0x164777,0x2b857a,0x83cce6,0xe6e8dc,0xde6415,0x7c9636,
 0x106051,0x284985,0xae4b1d,0x107570,0x581831,0xb83214,0x16857e,0x335991];
function carton(m,f,x,y,z,w,h,d,i,k=1){
 const {goods,stock}=m;
 f.box(stock,x,y+h*.5,z-d*.5,w,h,d,tint(wrappers[i],k*.74));
 f.face(goods,x,y+h*.5,z+.0009,w*.996,h*.998,tint(white,k),label(i));
 const side=f.shift(x+w*.501,z-d*.5,PI/2);
 side.face(goods,0,y+h*.51,0,d*.95,h*.94,tint(white,k*.67),sub(label(i),.24,0,.69,1));
}
function packet(m,f,x,y,z,w,h,i){
 const {goods,stock,rnd}=m,bg=wrappers[i],foil=label(i),u=f.shift(x,z,(rnd()-.5)*.18),bend=(rnd()-.5)*w*.2;
 const pt=(j,k)=>{
  const t=k/4,s=(j-1.5)/1.5,r=sin(t*PI);
  return u.p(w*.5*s*(.96-.08*r)+bend*t,y+h*t+.004*sin(2*j+i),.035*r*(1-s*s)-.039*s*s-.04*t+.005*sin(j*k+i));
 };
 for(let k=0;k<4;k++)for(let j=0;j<3;j++){
  const val=(k===0?.63:k===3?.85:1)*(.88+.2*rnd());
  goods.q(pt(j,k),pt(j+1,k),pt(j+1,k+1),pt(j,k+1),tint(white,val),sub(foil,j/3,(3-k)/4,1/3,.25),0);
 }
 for(const j of [0,3]){
  for(let k=0;k<4;k++){
   const a=pt(j,k),b=pt(j,k+1),fold=t=>u.p((j===0?-.27:.27)*w+bend*t/4,y+h*t/4,-.096-.036*sin(t*PI/4));
   stock.q(a,b,fold(k+1),fold(k),tint(bg,.66));
  }
 }
 u.box(stock,bend,y+h-.005,-.064,w,.013,.056,tint(bg,1.2));
}
function drink(m,f,x,y,z,r,h,i,bottle){
 const {stock,goods}=m,lo=.013,hi=h*(bottle?.68:.93),k=wrappers[i],n=8;
 const neck=bottle?[[0,r*.91],[lo,r,k],[hi,r,k],[h*.82,r*.56,k],[h*.91,.47*r,k],[h*.92,r*.52,white],[h,.52*r,i%3?red:blueCap],[h,0,i%3?red:blueCap]]:
  [[0,.9*r],[lo,r,steel],[hi,r,k],[h-.004,.909*r,steel],[h,.96*r,white],[h,0,steel]];
 f.lathe(stock,x,y,z-r,neck,n);
 const at=(j,v)=>f.p(x+(r+.001)*sin(j*PI/4),v,z-r+(r+.001)*cos(j*PI/4));
 for(let j=-2;j<2;j++)goods.q(at(j,y+lo),at(j+1,y+lo),at(j+1,y+hi),at(j,y+hi),white,sub(label(i),(j+2)/4,0,.25,1),0);
}
const blueCap=0x2c68af;
function rack(m,f,w,depth,rows,pitch,style,seed=0){
 const {room,metal,paper,stock,rnd,shade}=m,top=.15+rows*pitch;
 f.box(room,0,.089,-depth*.5,w-.012,.123,depth,iron);
 f.box(room,0,top*.5,-depth+.013,w,top,.026,style==='cold'?0x83adb8:0x4d3929);
 for(const s of both)f.box(metal,s*(w-.031)/2,top*.5,-depth+.024,.034,top,.046,steel);
 for(let j=0;j<rows;j++){
  const y=.163+j*pitch;
  f.box(metal,0,y-.021,-depth*.5,w-.011,.042,depth,0xc7bb9d);
  f.box(metal,0,y-.029,-.001,w-.008,.053,.025,style==='cold'?iron:ink);
  f.box(metal,0,y-.007,.011,w-.014,.009,.007,style==='cold'?steel:brass);
  f.flat(shade,0,y+.002,-.145,w*.97,.275,black);
  const seq=seed*3+j,crisps=style==='crisps',cold=style==='cold',tins=style==='grocer'&&seq%3===0;
  const count=Math.floor(w/(crisps?.169:cold?.105:tins?.119:style==='sweets'?.127:.156)),gap=(w-.026)/count;
  const base=crisps?0:cold?16:tins?27:style==='grocer'?24:8;
  const span=crisps||cold?8:tins?3:style==='grocer'?7:8;
  const faceHeight=pitch*(cold?.82:tins?.7:.81+.077*sin(seq*11));
  for(let a=0;a<count;a++){
   const x=(a-(count-1)*.5)*gap,i=base+(seq+(a>=count*.57?(seed%3+1):0))%span;
   const size=gap*(.85+rnd()*.093),h=faceHeight*(.962+.047*rnd());
   const z=-.035-.036*rnd(),r=size*.485;
   if(depth>.326){
    // A few empty facings reveal both the second row and the shelf behind it.
    const reserve=crisps?-.219:-.191;
    if(a%3===1)carton(m,f,x,y,reserve,gap*.91,h*.965,.113,i,.57);
    else f.box(stock,x,y+h*.47,reserve-.066,size,h*.94,.127,tint(wrappers[i],.46));
    if(rnd()<.061)continue;
   }
   if(crisps)packet(m,f,x,y,z,size,h,i);
   else if(cold||tins)drink(m,f,x,y,z,r,h,i,cold&&i>=19&&i<22);
   else carton(m,f,x,y,z,size,h,min(.121,depth*.63),i,.78+.18*rnd());
  }
  for(let a=0;a<4;a++){
   const x=(a-1.5)*w*.248;
   f.face(paper,x,y-.032,.0126,.102,.042,white,price((a<2?j:seq)+seed+a%2));
  }
 }
 f.box(metal,0,top,-depth*.5,w-.006,.033,depth,0xc8bda2);
 return top;
}
function magazines(m,f,w){
 const {room,metal,paper,grain}=m;
 f.box(grain,0,.806,-.254,w,1.56,.171,wood);
 f.box(metal,0,.143,-.171,w,.231,.335,ink);
 for(let j=0;j<4;j++){
  const y=.245+j*.304;
  f.box(room,0,y,-.083,w,.038,.172,0x472a18);
  for(let i=0;i<5;i++){
   const x=(i-2)*w*.191,sz=w*.176,h=.292+.035*sin(i*21+j),z=-.031;
   f.box(room,x,y+.13,z-.097,sz,.244,.083,0xbdb6a4);
   f.face(paper,x,y+.015+h*.5,z,sz,h,white,poster(2+(i+2*j)%5),.061);
  }
  for(const y0 of [.016,.105])f.box(metal,0,y+y0,-.011,w,.013,.014,steel);
  for(let i=-2;i<=2;i++)f.box(metal,i*w*.207,y+.055,-.012,.008,.105,.016,steel);
 }
}
function islands(m){
 const {metal,grain,paper,room}=m;
 for(const s of both){
  const x=s*2.31,z=-3.59;
  box(room,x,.81,z,.16,1.57,3.49,wood);
  for(const side of both){
   const f=plane(x+side*.64,z,side*PI/2),style=side===s?'grocer':s<0?'crisps':'sweets';
   for(let bay=-1;bay<=1;bay++)rack(m,f.shift(bay*1.114,0),1.114,.603,5,.293,style,4+bay+s);
   for(let i=-1;i<2;i++)f.box(metal,(i+.5)*1.114,.873,-.027,.019,1.476,.031,brass);
  }
  for(const end of both){
   const f=plane(x,z+end*1.991,end===1?0:PI),news=s<0&&end>0;
   if(news)magazines(m,f,1.271);
   else rack(m,f,1.266,.317,5,.293,end>0?'crisps':s>0?'sweets':'grocer',end>0?2:7+s);
   for(const side of both)f.box(grain,.64*side,.866,-.151,.047,1.683,.348,0x773c20);
   f.box(metal,0,1.682,-.128,1.287,.172,.249,ink);
   f.face(paper,0,1.679,.001,1.072,.159,white,dept(news?3:end>0?0:s>0?1:2));
  }
  box(grain,x,1.647,z,1.321,.085,3.358,wood);
  box(metal,x,1.698,z,1.329,.021,3.37,brass);
 }
}
function chiller(m,f,width,seed){
 const {metal,room,glass,glow,lit}=m;
 f.box(room,0,1.297,-.688,width,2.54,.18,0x26343d);
 rack(m,f.shift(0,-.101),width-.064,.498,6,.325,'cold',seed);
 for(const s of both){
  f.box(metal,s*(width/2-.026),1.165,-.055,.048,2.11,.102,iron);
  f.box(glow,s*(width/2-.063),1.172,-.075,.014,1.989,.02,tint(0xa9f5ff,2.48));
 }
 f.face(glass,0,1.166,-.027,width-.082,1.999,white);
 f.box(metal,0,.106,-.139,width,.155,.263,iron);
 f.box(metal,0,2.32,-.174,width,.414,.329,iron);
 f.box(metal,0,2.518,-.148,width,.024,.299,steel);
 f.face(lit,0,2.319,-.005,width-.079,.304,tint(0xd4f7ff,1.44),header(1));
 for(let i=0;i<4;i++)f.box(metal,0,.069+i*.027,-.003,width-.089,.011,.011,steel);
 f.box(metal,-width*.379,1.192,.018,.032,.69,.044,steel);
 for(const s of both)f.box(metal,-width*.379,1.192+s*.315,-.013,.04,.043,.065,iron);
}
function fruit(m,f,x,y,z,k){
 const {stock,rnd}=m,r=.05+rnd()*.016,h=r*(1.75+rnd()*.28),skin=tint(k,.75+.3*rnd());
 f.lathe(stock,x,y,z,[[0,.01],[h*.26,r*.89,skin],[h*.6,r,skin],[h*.92,r*.66,skin],[h,.003,skin]],7);
 if(rnd()<.45){
  const t=y+h,a=(rnd()-.5)*.147;
  stock.q(f.p(x,t,z),f.p(x+a*.57,t+.04,z-.021),f.p(x+a,t+.047,z),f.p(x+a*.5,t+.018,z+.019),0x4c7018);
 }
}
function produce(m,f,id){
 const {room,grain,metal,paper,lit,rnd}=m;
 f.box(room,0,1.148,-.681,1.516,2.261,.119,0x322b1f);
 f.box(grain,0,.337,-.35,1.497,.614,.655,wood);
 for(let k=-5;k<=5;k++)f.box(grain,k*.133,.363,-.014,.114,.54,.022,oak);
 for(const s of both)f.box(metal,s*.738,1.148,-.341,.031,2.256,.649,ink);
 const palette=[0xad2615,0xf38112,0xb3be1e,0xedc91c,0x6c9823,0xda3c11];
 for(let j=0;j<3;j++){
  const y=.661+j*.487;
  f.box(grain,0,y,-.337,1.428,.089,.636,oak);
  for(const s of both){
   const x=.355*s,k=palette[(id*3+j+(s>0?2:0))%6];
   f.box(grain,x,y+.08,-.023,.689,.129,.029,0xa4642e);
   f.box(metal,x,y+.096,-.007,.275,.118,.016,ink);f.face(paper,x,y+.095,.004,.225,.094,white,price(4*j+id));
   for(let a=0;a<5;a++)for(let b=0;b<3;b++){
    const u=x+(a-2)*.126+rnd()*.015,v=-.117-b*.152+rnd()*.022;
    fruit(m,f,u,y+.049+b*.039,v,k);
    if(b>0&&a>0&&rnd()<.74)fruit(m,f,u-.066,y+.141+b*.041,v+.056,k);
   }
  }
  for(let k=-1;k<=1;k++)f.box(grain,.703*k,y+.103,-.297,.028,.136,.56,0x77441f);
 }
 f.box(metal,0,2.225,-.318,1.52,.424,.63,ink);f.face(lit,0,2.226,.002,1.393,.367,tint(0xffe4c0,1.09),dept(5));
 f.box(m.glow,0,2.001,-.075,1.334,.022,.026,tint(0xffde89,2.82));
}
function cafe(m,f,coffee){
 const {metal,room,grain,glass,lit,glow,paper}=m;
 f.box(grain,0,.566,-.341,1.503,1.093,.681,wood);
 f.box(room,0,1.729,-.665,1.487,1.491,.052,0x452616);
 for(const s of both){
  f.box(grain,s*.368,.589,-.008,.699,.947,.038,0x794325);
  f.box(metal,s*.131,.892,.021,.166,.023,.024,brass);
 }
 f.box(metal,0,1.101,-.343,1.523,.071,.686,steel);
 f.box(room,0,2.377,-.331,1.526,.452,.658,iron);
 f.face(lit,0,2.376,.008,1.471,.371,tint(0xffdfbb,1.373),header(coffee?3:2));
 if(coffee){
  f.box(metal,-.149,1.535,-.487,.831,.79,.231,iron);
  f.box(metal,-.149,1.877,-.32,.883,.36,.518,0x41221c);
  f.face(lit,-.149,1.897,-.056,.639,.184,tint(0xffcf93,1.3),header(3));
  f.box(metal,-.149,1.175,-.302,.85,.067,.533,iron);
  for(let j=0;j<17;j++)f.box(metal,j*.046-.51,1.216,-.262,.023,.012,.412,steel);
  for(const s of both){
   const x=-.149+s*.21;
   f.lathe(metal,x,1.578,-.25,[[0,.027],[.081,.032,steel],[.092,.079,iron],[.132,.079,steel]],12);
   f.round(glow,x,1.759,-.054,.023,tint(0x98ee80,2));
   f.lathe(metal,x,1.211,-.25,[[0,.06],[.134,.079,chalk],[.145,.082,white],[.147,.071,white],[.031,.054,0x381f12]],14);
  }
  for(let j=0;j<2;j++)for(let k=0;k<10-j*4;k++){
   const y=1.14+k*.037;
   f.lathe(metal,.499,y,-.167-j*.178,[[0,.051],[.134,.069,j?ink:0xca8852],[.143,.072,chalk]],10);
  }
 }else{
  f.box(room,0,1.606,-.545,1.437,.928,.118,0x5d361f);
  for(const s of both)f.box(metal,.698*s,1.64,-.306,.037,1.018,.552,iron);
  for(let j=0;j<3;j++){
   const y=1.163+j*.301;
   f.box(metal,0,y,-.299,1.397,.042,.446,steel);
   f.box(glow,0,y+.271,-.221,1.321,.014,.056,tint(0xffa237,2.53));
   f.face(paper,0,y+.016,-.051,.197,.084,white,price(j+2));
   for(let k=-2;k<=2;k++){
    const x=k*.255;
    f.lathe(metal,x,y+.021,-.263,[[0,.09],[.073,.114,steel],[.084,.117,0xaa5317],[.126,.092,0xe29435],[.142,0,0xc37425]],11);
    for(let a=-1;a<=1;a++)f.box(grain,x+a*.044,y+.156,-.263,.009,.009,.064,0x6a3414);
   }
  }
  f.face(glass,0,1.642,-.038,1.384,1.007,white);
 }
}
function windowGoods(m){
 const {room,metal,grain,paper,stock}=m;
 // Citrus crates and a stack of nested hand baskets just inside the windows.
 const x=-4.947,z=-.607;
 box(grain,x,.402,z,1.124,.753,.57,wood);
 for(let j=0;j<5;j++)for(const s of both)box(grain,x,.157+j*.127,z+s*.282,1.128,.091,.021,0xb86e31);
 for(const s of both)box(grain,x+s*.529,.444,z,.062,.838,.563,oak);
 for(let j=0;j<3;j++)for(let i=0;i<8;i++){
  fruit(m,world,x+(i-3.5)*.129,.775,z+(j-1)*.137,i<4?0xe26f13:0xa0b122);
  if(i<7&&j>0)fruit(m,world,x+(i-3)*.129,.864,z+(j-1.5)*.137,i<4?0xea6d0e:0xa6c028);
 }
 face(paper,x,.531,z+.298,.946,.206,white,strip(0));
 const u=4.839,v=-.632;
 box(metal,u,.116,v,.801,.183,.603,iron);
 for(let j=0;j<9;j++){
  const y=.28+j*.084;
  box(room,u,y,v,.742,.17,.533,j%2?0xa32514:0xba3017);
  box(metal,u,y+.091,v,.798,.039,.574,red);
  for(const s of both){
   box(metal,u,y+.091,v+s*.285,.603,.023,.025,iron);
   for(let i=-5;i<=5;i++)face(room,u+.057*i,y+.049,v+s*.268,.027,.038,0x4c170f);
  }
 }
 flat(stock,u,1.073,v,.704,.509,0x5b170b);
}
function shelves(m){
 islands(m);windowGoods(m);
 for(const s of both){
  const f=plane(s*5.566,-5.17,-s*PI/2),w=1.528;
  for(let i=0;i<6;i++){
   const bay=f.shift((i-2.5)*w,0);
   if(s===1&&i<4){chiller(m,bay,w,i);continue}
   if(s===1){cafe(m,bay,i===5);continue}
   if(i<2){produce(m,bay,i);continue}
   rack(m,bay,w,.667,6,.353,i%2?'grocer':'sweets',i+2);
   bay.box(m.metal,0,2.447,-.317,w-.007,.334,.641,ink);
   bay.face(m.paper,0,2.45,.009,w-.099,.309,white,dept(i%2?2:6));
  }
 }
}
function rearWall(m){
 const {room,metal,grain,glow,paper,lit,stock,rnd}=m;
 box(room,0,1.711,-10.057,12.72,3.43,.04,0x653c21);
 for(let i=-16;i<=16;i++)box(grain,i*.172,1.598,-10.023,.165,3.146,.046,i%3?petrol:ink);
 for(const y of [.138,2.151,3.168]){
  box(metal,0,y,-10.012,12.696,.107,.107,ink);box(metal,0,y+.049,-9.949,12.67,.017,.017,brass);
 }
 for(const s of both){
  box(grain,s*2.881,1.612,-9.997,.135,3.189,.153,wood);
  box(metal,s*2.781,1.612,-9.984,.061,3.189,.155,brass);
 }
 // Backlit enamel over the hatch, a stopped clock and an asymmetric noticeboard.
 box(metal,0,2.663,-9.987,3.621,.897,.157,iron);box(metal,0,2.663,-9.899,3.569,.867,.041,brass);
 face(lit,0,2.663,-9.876,3.531,.82,tint(0xffdfb4,1.86),header(0));
 round(metal,2.313,2.652,-9.911,.328,iron,null,48);round(metal,2.313,2.652,-9.902,.307,brass,null,48);
 round(lit,2.313,2.652,-9.897,.284,tint(0xffe9c7,.83),[289,1345,190,190],48);
 for(let i=0;i<3;i++){
  box(grain,-2.343,2.426+.205*i,-9.942,.683,.172,.108,0x352720);
  face(paper,-2.343,2.426+.205*i,-9.883,.64,.132,white,strip(i));
 }
 box(grain,0,1.41,-9.971,1.494,1.211,.098,wood);
 face(room,0,1.423,-9.917,1.399,1.104,0x805232);
 const notes=[[-.421,1.632,.366,.544,poster(3)],[-.03,1.685,.317,.421,poster(6)],[.38,1.673,.428,.301,small(5)],[.408,1.281,.297,.439,poster(4)],[-.288,1.123,.453,.268,small(7)]];
 for(const [x,y,w,h,uv] of notes){
  face(paper,x,y,-9.901,w,h,tint(white,.71),uv);
  round(metal,x,y+h*.435,-9.891,.015,red,null,9);
 }
 for(const s of both){
  // Shallow cubbies stay clear of the 1.3 m passage behind the counter.
  const x=1.759*s;
  box(room,x,1.279,-10.003,1.925,1.557,.06,0x211716);
  for(const dx of [-.97,0,.97])box(grain,x+dx,1.332,-9.932,.041,1.537,.171,oak);
  for(let j=0;j<5;j++){
   const y=.635+.282*j;
   box(grain,x,y,-9.944,1.93,.047,.195,oak);box(metal,x,y+.006,-9.842,1.93,.014,.008,brass);
   for(let i=0;i<14;i++){
    const id=(s<0?[24,13,12,25,26,11]:[11,28,18,14,24,8])[(j+Math.floor(i/4))%6];
    if((j===1||j===4)&&rnd()<.16)continue;
    const u=x+(i-6.5)*.136+(i<7?-.009:.009),h=.168+.044*cos(j*7+i*.1);
    carton(m,world,u,y+.025,-9.87,.118,h,.105,id,.68);
   }
  }
  box(glow,x,2.08,-9.886,1.797,.024,.038,tint(0xffca77,1.71));
 }
 // Staff door with a dark green lower panel, lettered plaque, brass lever and transom.
 const x=3.696;
 box(grain,x,1.281,-10.001,1.361,2.542,.101,0x39231b);
 box(metal,x,1.198,-9.94,1.224,2.347,.034,ink);
 for(const y of [.624,1.69]){
  box(grain,x,y,-9.912,.998,.917,.04,bottle);box(grain,x,y,-9.888,.926,.841,.017,ink);
 }
 face(paper,x,1.683,-9.875,.412,.239,white,small(4));
 box(metal,x-.478,1.12,-9.84,.083,.242,.094,brass);box(metal,x-.401,1.16,-9.766,.206,.035,.059,brass);
 for(let j=0;j<4;j++)box(room,x,2.431+j*.047,-9.93,1.206,.027,.05,0x9eaa99);
 for(const [u,i] of [[4.963,1],[-3.582,0],[-4.837,7]]){
  box(grain,u,1.557,-9.992,1.064,1.594,.102,ink);face(paper,u,1.557,-9.929,.987,1.514,white,poster(i));
  box(glow,u,2.402,-9.879,.933,.024,.059,tint(0xffdd89,1.7));
 }
 for(const s of both)for(let i=0;i<3;i++){
  const h=3.078-i*.092;
  plane(6.324*s,-5.214,-s*PI/2).box(room,0,h,0,9.65,.083,.057,[red,orange,amber][i]);
 }
 // Green spun-steel lamps: folded rim, white liner and hot opal globe.
 for(const s of both){
  const x=s*1.49,z=-7.87;
  wire(metal,[x,3.559,z],[x,2.94,z],.012,iron,8);
  lathe(metal,x,2.659,z,[[0,.324],[.021,.321,brass],[.043,.312,ink],[.16,.205,petrol],[.203,.119,petrol],[.209,.079,ink],[.289,.058,brass],[.307,.051,iron],[.31,0,iron]],28);
  lathe(glow,x,2.655,z,[[-.056,0],[-.029,.054,tint(0xffe7ad,4.5)],[.003,.06,tint(0xffe7ad,4.5)],[.004,.314,tint(0xffd591,2.34)]],24);
  lathe(metal,x,3.5,z,[[0,0],[0,.061,iron],[.04,.094,brass],[.063,.091,iron]],12);
 }
}
function redLight({metal,ruby,aura}){
 const x=-.67,z=-9.65,y=2.005;
 box(metal,x,y,-9.78,.306,.042,.389,iron);
 lathe(metal,x,y,z,[[.018,.131],[.039,.133,ink],[.048,.122,brass],[.057,.117,iron]],24);
 lathe(ruby,x,y,z,[[.055,.11],[.068,.117,red],[.16,.105,red],[.186,.097,red],[.205,.074,red],[.211,0,red]],32);
 for(const h of [.078,.099,.12,.141])lathe(ruby,x,y,z,[[h,.118-h*.06],[h+.006,.114-h*.06,0xf64a36]],24);
 face(aura,x,y+.128,z+.136,1.43,1.28,white);
}
function terminal(m){
 const {room,metal,lit,glow,paper,shade}=m,base=tillY;
 const f=plane(-1.137,-8.037,.14);
 f.flat(shade,0,base+.003,0,.881,.737,black);
 f.box(metal,0,base+.082,0,.688,.162,.532,iron);f.box(metal,0,base+.063,.27,.639,.092,.022,black);
 f.box(metal,0,base+.134,.279,.509,.009,.016,steel);f.box(metal,0,base+.23,-.071,.104,.16,.107,steel);
 f.box(metal,0,base+.419,-.039,.637,.379,.067,iron);f.box(room,0,base+.42,.002,.597,.335,.04,black);
 for(let j=0;j<12;j++)f.box(metal,-.157+.029*j,base+.475,.024,.013,.072,.007,0x324045);
 f.face(paper,0,base+.343,.025,.219,.06,white,header(0));
 f.box(metal,.213,base+.268,.128,.046,.251,.052,steel);
 f.box(metal,.213,base+.404,.159,.341,.171,.046,iron);f.face(lit,.213,base+.404,.184,.298,.14,tint(0xd8ffff,1.62),small(6));
 f.box(glow,.264,base+.057,.285,.013,.009,.004,tint(0x16ffaa,2));
 // Separate, angled card reader with function keys, contactless display and flex.
 const r=plane(-.594,-7.737,.29);
 r.flat(shade,0,base+.004,0,.346,.416,black);
 r.box(metal,0,base+.066,0,.194,.132,.255,iron);r.box(metal,0,base+.153,-.067,.201,.115,.123,iron);
 r.face(lit,0,base+.177,.021,.168,.073,tint(white,1.15),small(6),.021);
 r.face(room,0,base+.078,.13,.124,.014,black);
 for(let i=0;i<4;i++)for(let j=0;j<3;j++)r.box(metal,(j-1)*.047,base+.139,.032+i*.025,.037,.012,.017,i<3?steel:[red,amber,0x29b65c][j]);
 wire(metal,[-.57,1.117,-7.837],[-.622,1.104,-7.973],.006,black);wire(metal,[-.622,1.104,-7.973],[-.937,1.107,-8.012],.006,black);
 box(metal,-1.698,1.204,-8.036,.277,.223,.31,iron);
 box(room,-1.698,1.321,-8.007,.251,.014,.06,black);
 face(room,-1.698,1.396,-7.992,.163,.161,chalk,null,.077);
 for(let i=0;i<9;i++)face(room,-1.698,1.331+.013*i,-7.997-.0062*i,.092+.031*sin(i),.002,iron);
}
function sweets(m){
 const {stock,metal,room,grain,glass,paper,shade,rnd}=m;
 const x=.69,z=-7.858;
 flat(shade,x,tillY+.004,z,.419,.415,black);
 lathe(metal,x,tillY,z,[[0,.105],[.013,.122,brass],[.041,.122,ink],[.051,.11,brass]],18);
 lathe(glass,x,tillY,z,[[.045,.101],[.071,.13,white],[.297,.129,white],[.342,.097,white]],20);
 for(let j=0;j<5;j++)for(let i=0;i<11;i++){
  const t=(i+j*.5)*tau/11,u=x+.094*sin(t),v=z+.094*cos(t),y=tillY+.053+.047*j+.012*rnd();
  const k=[red,amber,0x50a943,0xf87399,0x68cbd5,0xf6efdc][Math.floor(6*rnd())];
  lathe(stock,u,y,v,[[0,0],[.006,.016,k],[.018,.023,k],[.031,.023,k],[.042,.016,k],[.048,0,k]],9);
 }
 lathe(metal,x,tillY,z,[[.307,.11],[.321,.118,brass],[.357,.091,red],[.371,.031,red],[.389,.019,brass],[.405,0,brass]],16);
 face(paper,x,1.251,z+.131,.111,.054,white,price(11));
 const f=plane(1.433,-7.711,-.192);
 f.flat(shade,0,tillY+.002,-.18,1.077,.541,black);
 for(let j=0;j<3;j++){
  const v=-.124*j,h=tillY+.07*j;
  f.box(grain,0,h+.016,v-.06,.88,.033,.124,wood);
  for(let i=0;i<9;i++)carton(m,f,(i-4)*.092,h+.031,v-.019,.085,.149,.076,[13,14,11,15,10][(j+Math.floor(i/3))%5]);
  f.box(metal,0,h+.05,v,.879,.044,.012,ink);
  for(let i=0;i<3;i++)f.face(paper,(i-1)*.284,h+.05,v+.008,.093,.04,white,price(i+4*j));
 }
 for(const s of both)f.box(metal,s*.435,tillY+.144,-.188,.026,.288,.381,ink);
 f.box(metal,0,1.443,-.381,.879,.257,.032,ink);
 f.face(paper,0,1.477,-.363,.871,.177,white,dept(1));
 box(metal,2.294,1.21,-8.042,.49,.232,.288,brass);face(paper,2.294,1.212,-7.895,.458,.211,white,small(7));
}
function checkout(m){
 const {metal,grain,room,paper,glow}=m;
 rearWall(m);
 box(room,0,.525,-8.17,5.292,.969,.627,iron);box(grain,0,1.048,-8,5.4,.084,1.02,0x884823);
 box(metal,0,.988,-8,5.37,.035,1.014,brass);box(metal,0,1.067,-7.492,5.388,.009,.008,0xca8f48);
 box(metal,0,.101,-8,5.281,.146,.936,iron);box(metal,0,.177,-8,5.314,.045,.936,brass);
 box(room,0,.572,-7.686,1.986,.796,.323,ink);
 for(let i=-12;i<=12;i++)box(grain,i*.077,.578,-7.523,.071,.782,.022,i%3?bottle:petrol);
 for(const s of both){
  for(const u of [.975,2.591]){
   box(grain,s*u,.566,-7.685,.104,.839,.332,wood);box(metal,s*u,.569,-7.512,.031,.798,.008,brass);
  }
  for(let j=0;j<3;j++){
   const x=s*1.783,y=.203+.244*j;
   box(metal,x,y,-7.687,1.512,.032,.317,0x745333);
   for(let i=0;i<12;i++){
    const id=[9,11,13,15,14,10,24][(j+Math.floor(i/4)+s+2)%7];
    carton(m,world,x+(i-5.5)*.123,y+.016,-7.599,.11,.181,.098,id,.68);
   }
   box(metal,x,y+.03,-7.528,1.504,.045,.018,ink);
   for(let i=0;i<3;i++)face(paper,x+(i-1)*.436,y+.027,-7.516,.104,.039,white,price(5+i+j));
  }
  box(glow,s*1.787,.955,-7.559,1.468,.015,.02,tint(0xffda8b,1.39));
 }
 round(metal,0,.58,-7.503,.333,brass,null,48);round(paper,0,.58,-7.497,.309,white,[544,1344,192,192],48);
 terminal(m);sweets(m);redLight(m);
 flat(m.shade,.304,tillY+.002,-7.686,.557,.403,black);
}
// Cut the duffel like a soft piece of luggage, not a rigid cylinder. A common
// deformed cloth surface carries the welts, girth straps, needlework and zipper.
function duffel({canvas,patch,hardware,bagShade}){
 const y=tillY+.13,z=-8,web=0x211f1c,thread=0xd59832;
 flat(bagShade,0,tillY+.002,z,.769,.505,0x210e06);
 const power=x=>Math.sign(x)*abs(x)**.78;
 function cloth(x,a,h=0){
  const u=x/.285,e=max(0,abs(u)-.8)*5;
  const rib=sin(a*6+u*2.3)+.6*sin(a*11-u*3.8)+.48*cos(a*14+u*6.7);
  const fold=.0039*rib+.0023*cos(53*x+a*4.2)+.0036*sin(27*x-7*a);
  const k=1-.223*e**3-.024*u*u+fold*5.7;
  return [x,y+max(-.128-h*.6,(.14*k+h)*power(sin(a))+.005*cos(x*15)-.006*sin(11*x)),z+(.151*k+h)*power(cos(a))];
 }
 function band(m,x0,x1,a0,a1,n,h,k){
  for(let j=0;j<n;j++){
   const a=a0+(a1-a0)*j/n,b=a0+(a1-a0)*(j+1)/n;
   m.q(cloth(x0,a,h),cloth(x1,a,h),cloth(x1,b,h),cloth(x0,b,h),k);
  }
 }
 function seam(path,count,r,k){
  let prev=path(0);for(let j=1;j<=count;j++){const pt=path(j/count);wire(hardware,prev,pt,r,k,5);prev=pt}
 }
 const N=44;
 for(let i=0;i<N;i++){
  const x=-.285+i*.57/N;
  for(let j=0;j<40;j++){
   const a=j*tau/40,k=.79+.041*cos(i*.7+j*.5)+.055*sin(j*1.7+i*.47)+.09*cos(a);
   band(canvas,x,x+.57/N,a,a+tau/40,1,0,tint(0xffb310,k));
  }
 }
 for(const s of both){
  const x=s*.285,end=[x,y,z];
  for(let j=0;j<40;j++){
   const a=s*j*tau/40,b=s*(j+1)*tau/40;
   canvas.q(cloth(x,a),end,end,cloth(x,b),0xcc740e);
  }
  seam(t=>cloth(s*.255,t*tau,.002),40,.0033,0x794215);
  seam(t=>cloth(s*.25,t*tau,.002),40,.0016,thread);
  const mid=s*.155;
  band(hardware,mid-.021,mid+.021,0,tau,48,.006,web);
  for(const side of both){
   const at=mid+.016*side;
   for(let j=0;j<34;j++)band(canvas,at-.00078,at+.00078,j*tau/34,(j+.63)*tau/34,1,.0076,0x866131);
  }
  const buckle=cloth(mid,.697,.012);box(hardware,...buckle,.053,.037,.01,0x1a1b17);
  for(const v of both)box(hardware,buckle[0],buckle[1]+v*.014,buckle[2]+.006,.054,.004,.005,0xa78351);
  // Two folded webbing loops. Their straps settle against the loaded canvas.
  const handle=(t,offset,h)=>{
   const a=t*PI;return [-.155*cos(a),y+.095+.107*sin(a)**.85+h+.007*sin(3*a+s),z+s*(.116-.082*sin(a)) + offset];
  };
  for(let j=0;j<26;j++){
   const a=j/26,b=(j+1)/26;
   for(const side of both){
    hardware.q(handle(a,-.014,.006*side),handle(b,-.014,.006*side),handle(b,.014,.006*side),handle(a,.014,.006*side),web);
    hardware.q(handle(a,.014*side,-.006),handle(b,.014*side,-.006),handle(b,.014*side,.006),handle(a,.014*side,.006),0x393029);
   }
  }
  seam(t=>handle(t,.012,.006),26,.0011,0x906334);
 }
 // Waterproof zip and nickel slider, including individual teeth along the ridge.
 for(let i=0;i<N;i++){
  const x=-.278+i*.556/N;band(hardware,x,x+.556/N,1.514,1.628,2,.011,iron);
  band(hardware,x,x+.007,1.564,1.579,1,.013,steel);
 }
 const [px,py,pz]=cloth(.193,PI/2,.018);box(hardware,px,py,pz,.037,.012,.022,steel);
 wire(hardware,[px,py,pz],[px+.029,py-.019,pz+.054],.005,brass);
 for(const [a,r,k] of [[.002,.071,0x7f420d],[.004,.068,web]])round(canvas,0,y+.006,z+.161+a,r,k,null,36);
 round(patch,0,y+.006,z+.166,.064,white,[803,1347,186,186],36);
}
export function buildBossman(scene,ctx){
 const shop=new T.Group(),bag=new T.Group(),merchandise=new T.Group();
 shop.name='BOSSMAN’S';shop.position.set(X,0,Z);scene.add(shop);
 bag.name='Yellow duffel • 7';merchandise.name='Shelf stock';shop.add(bag,merchandise);
 const alarm={value:0},m=workshop(ctx,shop,bag,merchandise,alarm);
 shell(m);ceiling(m);upstairs(m);shelves(m);checkout(m);duffel(m);m.emit();
 function update(state){
  const {player,bagGone,camera,take}=state;
  alarm.value=counterAlarm(state);
  bag.visible=!(bagGone||take?.phase==='busted'||player?.carry&&player.grab>.19);
  // Skip the two most expensive batches behind the solid side/rear walls and
  // roof. From the street leave them visible even through the glass at grazing angles.
  const eye=camera?.position;
  merchandise.visible=!eye||eye.z>=Z||(eye.z>Z-10.3&&abs(eye.x-X)<6.6&&eye.y<3.68);
 }
 return {blocks:footprints(),blockers:[],update};
}
