// Bossman’s Local, Old Street. +Z faces the aisle. The shop, Dot and the
// money are driven by the same grab clock; none of them owns the runner.
import * as T from 'three';
import {counterAlarm} from './bossman.mjs';
const {PI,sin,cos,abs,sqrt,min,max,hypot,atan2}=Math,both=[-1,1];
const v=(...a)=>new T.Vector3(...a),rot=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
const mix=(a,b,k)=>a+(b-a)*k,clamp=(x,a=0,b=1)=>min(b,max(a,x));
function ease(a,b,x){const k=clamp((x-a)/(b-a));return k*k*(3-2*k)}
const brass=0xe79a40,cream=0xfff1d3,white=0xffffff;
const twenties=[0,525,696,330],tens=[712,525,696,330],badge=[1472,536,512,208];

// Reuse the local people-kit (see tools/people-credits.md). Only the crops
// we wear, a name badge and two deliberately imaginary London notes.
function print(ctx){
 const page=document.createElement('canvas');page.width=2048;page.height=1024;
 const c=page.getContext('2d'),src=ctx.tex('peopleWardrobe').image;
 c.imageSmoothingQuality='high';
 const patch=(x,y,l,u,w,size)=>{c.drawImage(src,x,y,l,l,u,w,size,size);return [x,y,u,w,size/l]};
 const cuts={coat:patch(0,0,2048,0,0,512),dot:patch(1024,2048,1024,512,0,512),
  hair:patch(2048,3072,512,1024,0,384),shoe:patch(1024,3584,512,1408,0,256),
  eye:patch(1536,3584,256,1408,256,256),brow:patch(1792,3584,256,1664,256,256)};
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function type(str,x,y,h,col,w,weight='900'){c.font=weight+' '+h+'px Arial';c.fillStyle=col;c.fillText(str,x,y,w)}
 function circle(x,y,r,col){c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=col;c.fill()}
 function note([x,y,w,h],num,ink,pale,mid){
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
  rect(0,0,w,h,pale);rect(12,12,w-24,h-24,ink);rect(22,22,w-44,h-44,pale);
  for(let j=-5;j<32;j++){
   c.beginPath();for(let i=0;i<=w;i+=4)c.lineTo(i,j*13+27*sin(i*.032+j*.43)+12*sin(i*.071-j*.28));
   c.strokeStyle=mid;c.lineWidth=2.4;c.stroke();
  }
  rect(31,42,270,238,pale);type('G T S   •   L O N D O N',42,81,29,ink,240);
  type('£'+num,35,241,171,ink,262);rect(40,256,248,8,ink);
  // A tiny clock tower, a sunrise and the game’s winged seven.
  circle(424,162,124,ink);circle(424,162,112,mid);circle(424,162,94,pale);
  c.save();c.translate(424,162);
  for(let i=0;i<24;i++){c.rotate(PI/12);rect(-3,65,6,44,mid)}c.restore();
  rect(384,132,80,127,ink);rect(374,122,100,12,ink);
  c.beginPath();c.moveTo(380,119);c.lineTo(424,49);c.lineTo(468,119);c.fill();
  circle(424,171,31,pale);type('7',407,192,58,ink,32,'italic 900');
  for(let i=0;i<5;i++)rect(396+i*13,214,5,38,pale);
  rect(555,20,119,289,ink);type(num,561,110,97,pale,109);type('£',577,280,127,pale,94);
  for(let i=0;i<9;i++)rect(569,127+i*5,90,2,mid);
  for(let i=0;i<4300;i++)rect((i*3671.3)%w,(i*83.17)%h,1+i%4,1.5,i%2?'#35211026':'#fff6e142');
  c.restore();
  // Bridge on the reverse. Leave a gutter between both sides at low mip levels.
  c.save();c.translate(x/2,857);c.scale(.5,.5);
  rect(0,0,w,h,pale);rect(12,12,w-24,h-24,ink);rect(23,23,w-46,h-46,mid);
  circle(353,167,130,pale);
  for(const x of [222,450]){
   rect(x,102,48,168,ink);rect(x-8,91,64,14,ink);
   for(const d of [0,36])rect(x+d,59,12,36,ink);
   for(let j=0;j<3;j++)rect(x+13,124+j*26,22,14,pale);
  }
  rect(264,116,190,11,ink);rect(61,211,574,20,ink);
  for(let i=0;i<6;i++)rect(48,250+7*i,602,4,i%2?mid:ink);
  type('£'+num,42,148,112,ink,149);type(num,518,148,112,ink,129);
  c.restore();
 }
 note(twenties,'20','#38126a','#e3caff','#9979ce');note(tens,'10','#003d49','#b5f7df','#41c79b');
 for(const [x,y] of [[1482,438],[1589,332]]){
  circle(x-8,y-9,5.7,'#fff6df');circle(x+6,y+6,2.5,'#ffc59e');
 }
 c.translate(badge[0],badge[1]);rect(0,0,512,208,'#fff4d7');rect(14,14,153,180,'#114d49');
 type('B',31,158,155,'#ffb323',122,'italic 900');type('DOT',186,139,131,'#111723',305);type('BOSSMAN’S   LOCAL',190,183,33,'#111723',300);
 const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return {cuts,map,alarm:{value:0}};
}

// One indexed draw for Dot; one for the counting tray, its contents and the
// loose paper. Both use a small uniform palette instead of skeleton textures.
function finish(sheet,rig){
 const mat=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,
  defines:{GROCER:rig.expression?1:0},uniforms:{sheet:{value:sheet.map},alarm:sheet.alarm,joint:{value:rig.m},
   ...(rig.expression?{expression:{value:rig.expression}}:{})},
  vertexShader:`
   attribute float key;attribute vec4 bone,weight;uniform mat4 joint[16];
   varying vec2 st;varying vec3 dye,N,V;varying float lit;
   #if GROCER
    uniform vec3 expression;
   #endif
   void main(){
    vec3 p=position,n=normal;st=uv;dye=color;lit=max(0.,key);
    #if GROCER
     float r=abs(p.x),fear=expression.x,blink=expression.y;
     if(key<-.5){
      if(key>-1.5){
       float cheek=smoothstep(.001,.028,r)*(1.-smoothstep(.029,.06,r))*(1.-smoothstep(.0,.042,abs(p.y-1.618)));
       p.y+=cheek*(.004-.009*fear);
       float lid=(1.-smoothstep(.005,.014,abs(p.y-1.681)))*(1.-smoothstep(.012,.021,abs(r-.032)))*smoothstep(.085,.098,p.z);
       p.y+=(p.y-1.681)*lid*(.13+1.22*fear);
       p.y=mix(p.y,1.681,blink*lid);p.z+=.006*blink*lid;
       float jaw=(1.-smoothstep(1.594,1.622,p.y))*smoothstep(1.53,1.568,p.y)*smoothstep(.044,.093,p.z);
       p.y-=.012*fear*jaw;
      }else if(key>-2.5){
       p.y=mix(p.y,1.681,blink);p.z+=.0008+.002*fear-.015*blink;
       lit=.09+.31*fear;
      }else if(key>-3.5){
       float inner=1.-smoothstep(.01,.057,r);
       p.y+=expression.z*(.004+.013*inner);p.z+=.005*inner*expression.z;
      }else{
       // Pull the smile flat, then down. The dark inside opens independently
       // of the narrow enamel edge so an intake of breath never reads as teeth.
       float u=r/.025,arch=sqrt(max(0.,1.-u*u));
       float row=-key-4.;
       float target=row<.5?-.020:row<1.5?-.016:row<2.5?.006:row<3.5?.008:.011;
       float worry=smoothstep(.12,.81,expression.z);
       p.y=mix(p.y,1.615-.008*u*u+target*arch*fear,worry);
       p.x*=1.-.22*fear;p.z+=worry*(.004*u*u-.004*max(0.,-target*55.));
      }
     }
    #endif
    mat4 m=joint[int(bone.x)]*weight.x+joint[int(bone.y)]*weight.y+joint[int(bone.z)]*weight.z+joint[int(bone.w)]*weight.w;
    p=(m*vec4(p,1.)).xyz;n=mat3(m)*n;
    vec4 mv=modelViewMatrix*vec4(p,1.);V=-mv.xyz;N=normalMatrix*n;gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   uniform sampler2D sheet;uniform float alarm;
   varying vec2 st;varying vec3 dye,N,V;varying float lit;
   void main(){
    vec2 uv=st;
    #if !GROCER
     if(uv.x>0.&&!gl_FrontFacing){
      float offset=step(704./2048.,uv.x)*712.;
      uv=vec2((696.+2.*offset-uv.x*2048.)/4096.,(167.-.5*(499.-uv.y*1024.))/1024.);
     }
    #endif
    vec4 tex=uv.x<0.?vec4(1.):texture2D(sheet,uv);if(tex.a<.34)discard;
    vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.),eye=normalize(V);
    float rim=pow(1.-clamp(dot(n,eye),0.,1.),3.);
    vec3 w=n*mat3(viewMatrix),base=tex.rgb*dye;
    float key=max(0.,.23+.77*dot(w,vec3(.58,.56,.59)));
    float edge=max(0.,dot(w,vec3(-.75,.53,-.39)));
    vec3 lum=vec3(.29,.257,.24)+key*vec3(1.24,.88,.61)+edge*vec3(1.36,.71,.32);
    vec3 shine=(.18+edge)*rim*vec3(.154,.084,.037);
    float red=alarm*max(0.,dot(w,vec3(-.73,.49,-.48)));
    vec3 result=base*(lum+lit)+shine;
    #if GROCER
     red+=alarm*rim*.31;
     result.gb*=1.-red*.67;result.r+=red*(.24+1.04*base.r+.86*rim);
    #else
     result.gb*=1.-red*.32;result.r+=red*(.17+.61*base.r+.38*rim);
    #endif
    gl_FragColor=vec4(result,1.);
   }`});return mat;
}
class Pieces{
 constructor(){this.xyz=[];this.n=[];this.uv=[];this.c=[];this.idx=[];this.key=[];this.bones=[];this.weights=[];this.frame=new T.Matrix4();this.bone=0;this.col=new T.Color()}
 point(p,n,c,u=-1,w=0,k=0,b=null,weight=null){
  const i=this.xyz.length/3;this.xyz.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.uv.push(u,w);
  this.col.set(c).toArray(this.c,i*3);this.key.push(k);
  if(b){this.bones.push(...b);this.weights.push(...weight)}else{this.bones.push(this.bone,0,0,0);this.weights.push(1,0,0,0)}return i;
 }
 place(x,y,z,q,draw){const save=this.frame;this.frame=save.clone().multiply(new T.Matrix4().makeRotationFromQuaternion(q).setPosition(x,y,z));draw();this.frame=save}
 quad(points,c,uv=null,k=0){
  const p=points.map(a=>v(...a).applyMatrix4(this.frame)),n=v().subVectors(p[1],p[0]).cross(v().subVectors(p[3],p[0])).normalize();
  const i=this.xyz.length/3;
  for(let j=0;j<4;j++){
   const u=uv?(uv[0]+(j===1||j===2?uv[2]-2:2))/2048:-1,t=uv?1-(uv[1]+(j<2?uv[3]-2:2))/1024:0;
   this.point(p[j],n,c,u,t,Array.isArray(k)?k[j]:k);
  }this.idx.push(i,i+1,i+2,i,i+2,i+3);
 }
 panel(x,y,z,w,h,c,uv,k){this.quad([[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]],c,uv,k)}
 box(x,y,z,w,h,d,c,k=0){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+d/2,a=z-d/2;
  const points=[[l,b,f],[r,b,f],[r,t,f],[l,t,f],[l,b,a],[r,b,a],[r,t,a],[l,t,a]];
  for(const face of [[0,1,2,3],[5,4,7,6],[1,5,6,2],[4,0,3,7],[3,2,6,7],[4,5,1,0]])this.quad(face.map(i=>points[i]),c,null,k);
 }
 rod(a,b,r,c,n=7,r2=r,k=0,caps=true){
  const A=v(...a).applyMatrix4(this.frame),B=v(...b).applyMatrix4(this.frame),axis=v().subVectors(B,A).normalize();
  const u=v().crossVectors(axis,abs(axis.y)>.94?v(1,0,0):v(0,1,0)).normalize(),w=v().crossVectors(axis,u),i=this.xyz.length/3;
  for(let j=0;j<n;j++){
   const phi=j*2*PI/n,N=v().addScaledVector(u,cos(phi)).addScaledVector(w,sin(phi));
   this.point(A.clone().addScaledVector(N,r),N,c,-1,0,k);this.point(B.clone().addScaledVector(N,r2),N,c,-1,0,k);
   const s=i+j*2,t=i+((j+1)%n)*2;this.idx.push(s,t,t+1,s,t+1,s+1);
   if(caps&&j>0&&j<n-1)this.idx.push(i,t,s,i+1,s+1,t+1);
  }
 }
 path(points,r,c,n=6){for(let i=1;i<points.length;i++)this.rod(points[i-1],points[i],r,c,n,r,0,false)}
 mesh(root,name,mat,reach){
  const g=new T.BufferGeometry();for(const [key,a,n] of [['position',this.xyz,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2],['key',this.key,1],['weight',this.weights,4]])g.setAttribute(key,new T.Float32BufferAttribute(a,n));
  g.setAttribute('bone',new T.Uint8BufferAttribute(this.bones,4));g.setIndex(this.idx);g.computeBoundingSphere();g.boundingSphere.radius+=reach;
  const o=new T.Mesh(g,mat);o.name=name;root.add(o);return o;
 }
}

function wardrobe(g,sheet,ctx){
 const d=new DataView(ctx.bytes('people-kit')),header=4+d.getUint32(0,true);
 const index=JSON.parse(new TextDecoder().decode(new Uint8Array(d.buffer,4,header-4)));
 const palette=[white,0xffdfac,0x32454b,0xffe1d0,0xd9aa92,cream].map(x=>new T.Color(x));
 function cut(name,region,mode=0){
  const [count,tris,offset]=index[name],start=g.xyz.length/3,[x0,y0,u,v0,scale]=sheet.cuts[region];let p=header+offset;
  for(let j=0;j<count;j++,p+=22){
   const position=v(d.getInt16(p,true),d.getInt16(p+2,true),d.getInt16(p+4,true)).multiplyScalar(1/16000);
   const normal=v(d.getInt8(p+10),d.getInt8(p+11),d.getInt8(p+12)).normalize();
   const colour=palette[d.getUint8(p+13)].clone().multiplyScalar(d.getUint8(p+14)/200);
   const {x,y,z}=position,r=abs(x),bone=[0,1,2,3].map(i=>d.getUint8(p+15+i)),weights=[0,1,2].map(i=>d.getUint8(p+19+i)/255);
   weights.push(1-weights[0]-weights[1]-weights[2]);
   if(mode===-1){
    const blush=ease(.034,.003,abs(r-.047))*ease(.029,0,abs(y-1.652))*ease(.061,.092,z);
    colour.g*=1-.28*blush;colour.b*=1-.19*blush;position.z+=blush*.003;colour.multiplyScalar(.9);
   }
   if(region==='hair'){
    const sweep=ease(.084,.123,z)*ease(.029,-.01,x)*ease(-.083,-.044,x)*ease(1.755,1.657,y);
    position.y+=.061*sweep;position.x-=.026*sweep;position.z-=.012*sweep;
    colour.lerp(new T.Color(0xfff6eb),ease(.045,.084,r)*ease(1.782,1.706,y));
   }
   if(mode===-3)position.y+=.003;
   // Tuck the loose sleeve end into the new cuff when the wrist folds.
   if(name==='look10'&&y<.95&&(bone[0]===14||bone[0]===15)){
    const trim=ease(.95,.855,y);position.y+=trim*.062;
    position.x=mix(x,-.198,.28*trim);position.z*=1-.28*trim;
   }
   if(name==='hands10'){
    position.x+=Math.sign(x)*(.041*ease(.798,.744,y));
    position.z*=1+.47*ease(.842,.76,y);
   }
   const s=u+scale*(4096*d.getUint16(p+6,true)/65535-x0),t=v0+scale*(4096*(1-d.getUint16(p+8,true)/65535)-y0);
   g.point(position,normal,colour,s/2048,1-t/1024,mode,bone,weights);
  }
  for(let i=0;i<tris*3;i++)g.idx.push(start+d.getUint16(p+2*i,true));
 }
 cut('look10','coat');cut('face70','dot',-1);cut('face7eye0','eye',-2);cut('face7brow0','brow',-3);cut('bob020','hair');cut('hands10','dot');cut('shoes041','shoe');
}
const rest=[v(0,.97,0),v(0,1.093,0),v(0,1.305,0),v(0,1.549,.021)];
for(const s of [1,-1])for(const [x,y] of [[.106,.97],[.106,.53],[.106,.09],[.198,1.445],[.198,1.161],[.198,.893]])rest.push(v(x*s,y,0));
const down=v(0,-1,0);
function palm(s,fingers,facing){
 const y=fingers.normalize().negate(),z=v().crossVectors(facing,y).normalize().multiplyScalar(-s),x=v().crossVectors(y,z);
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
}
function rig(){
 const m=rest.map(()=>new T.Matrix4()),p=rest.map(a=>a.clone()),q=rest.map(()=>new T.Quaternion()),expression=v();
 function link(i,parent){p[i].subVectors(rest[i],rest[parent]).applyQuaternion(q[parent]).add(p[parent])}
 function arm(s,target,hand,pull){
  const i=s>0?7:13;link(i,2);const shoulder=p[i],dir=v().subVectors(target,shoulder),d=clamp(dir.length(),.16,.555);dir.normalize();
  const pole=v(s*(.87-.48*pull),-.76-.6*pull,-.76+.44*pull);pole.addScaledVector(dir,-dir.dot(pole)).normalize();
  const a=(d*d+.284**2-.268**2)/(2*d);
  p[i+1].copy(shoulder).addScaledVector(dir,a).addScaledVector(pole,sqrt(max(0,.284**2-a*a)));
  p[i+2].copy(shoulder).addScaledVector(dir,d);
  for(let j=i;j<i+2;j++){
   const axis=v().subVectors(p[j+1],p[j]).normalize();q[j].setFromUnitVectors(down,axis);
   if(j===i+1){const twist=q[j].clone().invert().multiply(hand);twist.x=twist.z=0;twist.normalize();q[j].multiply(new T.Quaternion().slerp(twist,.57))}
  }
  q[i+2].copy(hand);
 }
 function body(lean,turn,roll,look,nod,tilt,back,dip){
  p[0].set(-.078*back,.957-.034*lean-dip,.025*lean-.113*back);q[0].copy(rot(lean*.37,turn*.4));
  link(1,0);q[1].copy(rot(lean*.82,turn*.62,roll*.55));link(2,1);q[2].copy(rot(lean,turn,roll));
  link(3,2);q[3].copy(rot(nod,look,tilt));
  for(const s of both){const i=s>0?4:10;link(i,0);p[i+2].set(s*.147,.09,s*.088-(s<0?.228*back:0));
   p[i+1].lerpVectors(p[i],p[i+2],.5).add(v(.023*s,0,.066+.07*lean+.09*back));
   for(let j=i;j<i+2;j++)q[j].setFromUnitVectors(down,v().subVectors(p[j+1],p[j]).normalize());q[i+2].copy(rot(0,s*.13));
  }
 }
 function pose(){for(let i=0;i<16;i++){m[i].makeRotationFromQuaternion(q[i]);m[i].setPosition(v().copy(rest[i]).applyQuaternion(q[i]).negate().add(p[i]))}}
 return {m,expression,arm,body,pose,p,q};
}
function tailor(g){
 g.bone=2;
 // Petrol twill bib, twin-needle piping, pen, brass slides and enamel badge.
 const teal=0x05615f,edge=0xeda94e,rows=[[.986,.18,.15],[1.074,.184,.159],[1.175,.175,.182],[1.297,.148,.187],[1.376,.125,.166]];
 function bib(i,u,d=0){const [y,w,z]=rows[i];return [w*u,y,z-.026*u*u+.002*cos(u*15+i)+d]}
 for(let i=0;i<4;i++)for(let j=-8;j<8;j++){
  const a=j/8,b=a+.125;g.quad([bib(i,a),bib(i,b),bib(i+1,b),bib(i+1,a)],j%3?teal:0x105e5c);
 }
 for(const s of both){
  for(const u of [.94,1])g.path(rows.map((_,i)=>bib(i,u*s,.001)),u===1?.003:.0008,u===1?0x073c3c:edge,5);
  const braces=[[1.35,.16],[1.396,.15],[1.46,.114],[1.506,.091],[1.518,.012],[1.477,-.085],[1.31,-.135]];
  for(let i=1;i<braces.length;i++){
   const pt=(j,d)=>[s*(.102+d),...braces[j]];
   g.quad([pt(i-1,-.017),pt(i-1,.017),pt(i,.017),pt(i,-.017)],0x144a47);
  }
  g.box(s*.103,1.388,.155,.039,.012,.007,brass);g.rod([s*.101,1.354,.153],[s*.101,1.354,.164],.006,brass,9);
 }
 g.place(.052,1.308,.188,rot(.14,.13,-.05),()=>{g.box(0,0,0,.106,.045,.006,0xdd9038);g.panel(0,0,.0032,.1,.04,white,badge,.3)});
 g.rod([-.081,1.25,.179],[-.075,1.326,.177],.006,0xe94237);g.box(-.071,1.305,.183,.003,.033,.003,cream);
 g.path([[-.129,1.247,.167],[-.077,1.243,.181],[0,1.241,.19],[.081,1.243,.181],[.131,1.247,.167]],.004,edge);
 const scarf=(j,k)=>{const a=j*PI/23;return [.079*sin(a),1.51-.013*k-.054*cos(a)**2,.018+(.102+k*.008)*cos(a)]};
 for(let j=-10;j<10;j++)for(let k=0;k<3;k++)g.quad([scarf(j,k+1),scarf(j+1,k+1),scarf(j+1,k),scarf(j,k)],k===1?0xff6951:0xb82126);
 g.rod([-.057,1.432,.134],[-.031,1.452,.138],.021,0xca2727);
 g.quad([[-.1,1.384,.159],[-.064,1.392,.152],[-.035,1.451,.147],[-.058,1.45,.129]],0xde3429);
 g.bone=3;
 function lip(t,j){const arch=1-t*t;return [.025*t,1.619+.005*t*t+[-.0048,-.002,.0008,.0016,.0046][j]*arch,.127-.015*t*t+.0006*arch]}
 for(let j=0;j<4;j++)for(let i=-10;i<10;i++){
  const a=i/10,b=a+.1;g.quad([lip(a,j),lip(b,j),lip(b,j+1),lip(a,j+1)],[0xad514d,0x310e17,0xf3c5a1,0x883b38][j],null,[-4-j,-4-j,-5-j,-5-j]);
 }
 // Tortoiseshell upswept readers, brass hinges and a tiny stud on each ear.
 for(const s of both){
  const frame=[];for(let j=0;j<=20;j++){
   const a=j*PI/10,x=.034+.027*cos(a);frame.push([s*x,1.68+.021*sin(a)+.004*cos(a),.125-.014*(x/.061)**2]);
   if(j)g.rod(frame[j-1],frame[j],j<=10?.0024:.00145,j<=10?0x572028:0xab6b39,6,j<=10?.0024:.00145,0,false);
  }
  g.path([[s*.06,1.687,.111],[s*.071,1.688,.1],[s*.08,1.68,.021]],.0019,0x692b27);
  g.rod([s*.06,1.685,.11],[s*.06,1.685,.114],.0027,brass);
  g.rod([s*.08,1.632,.018],[s*.08,1.624,.023],.005,brass,8,.007);
 }
 g.path([[-.008,1.681,.125],[0,1.685,.128],[.008,1.681,.125]],.0018,brass);
 g.bone=14;g.rod([-.198,.886,0],[-.198,.966,0],.044,0xfbe1ab,14,.049);g.rod([-.198,.932,0],[-.198,.938,0],.049,0xc9854b,14);
 g.bone=8;g.rod([.198,.909,0],[.198,.932,0],.045,0x61352b,12);g.rod([.232,.921,0],[.246,.921,0],.019,brass,12);
}
function shopkeeper(root,sheet,ctx){
 const g=new Pieces(),a=rig();wardrobe(g,sheet,ctx);tailor(g);
 const dot=g.mesh(root,'Dot • local grocer',finish(sheet,a),.61);dot.position.set(-57.375,.022,-56.235);
 const guard=palm(-1,v(.58,.83,-.24),v(.85,0,-.88)),clutch=palm(1,v(-.91,.49,.05),v(-.1,0,-1));
 const restL=palm(-1,v(-.61,-.1,.78),v(0,-1,0)),restR=palm(1,v(.43,-.11,.83),v(0,-1,0));
 return ({time,player:p,take,reduced})=>{
  const t=reduced?0:time,phase=take?.phase,age=phase&&phase!=='find'?p.grab??99:0;
  const dx=p.x-dot.position.x,dz=p.z-dot.position.z,dist=hypot(dx,dz);
  const breath=sin(1.97*t),close=ease(7,2.55,dist),gaze=clamp(atan2(dx,max(1,dz)),-.67,.67)*ease(15,7,dist);
  // She notices the reach, draws breath, rocks onto the back foot, then
  // folds a hand to her collar. Her eyes follow the runner, not the money.
  const jolt=ease(.075,.233,age),back=ease(.095,.349,age),settle=ease(.36,1.17,age),hold=ease(1.4,3.1,age);
  const recoil=back*(1-.58*settle),shock=jolt*(1-.29*settle-.32*hold);
  const flinch=reduced?0:sin(age*21)*jolt*ease(.72,.26,age),shiver=reduced?0:sin(t*13)*back;
  const lean=.106+.014*breath+.063*close-.475*recoil-.14*settle;
  a.body(lean,-.137+.065*close-.35*back,-.018-.152*recoil+.039*settle,
   gaze+.035*sin(.93*t)+.069*jolt,.22-.143*close-.132*shock+.039*flinch+.092*settle+.016*breath,
   -.044+.164*recoil+.014*shiver,back,.049*back+.027*settle);
  const blink=reduced||age>0&&age<1.2?0:ease(.076,.012,abs((t+.4)%3.76-1.03));
  a.expression.set(shock,blink,.11+.89*jolt-.19*hold);
  const left=ease(.093,.321,age),right=ease(.109,.385,age);
  const L=v(-.361,1.114,.38),R=v(.292,1.111,.363);
  L.lerp(v(-.21+.078*settle,-.019+.013*flinch,.182-.021*settle).applyQuaternion(a.q[3]).add(a.p[3]),left);
  R.lerp(v(.156,.063+.006*shiver,.226).applyQuaternion(a.q[2]).add(a.p[2]),right);
  R.y+=.113*sin(PI*right);R.x+=.11*sin(PI*right);
  a.arm(-1,L,restL.clone().slerp(guard,left),left);a.arm(1,R,restR.clone().slerp(clutch,right),right);a.pose();
 };
}

// A low counting tray alongside the duffel, brass rim and two wells of
// change. The banknote packets get thinner as loose leaves lift off them.
function countingTray(g){
 const dark=0x10222b,green=0x08554f;
 g.place(.262,0,.325,rot(),()=>{
  g.box(0,.014,0,.464,.025,.253,dark);g.box(0,.024,0,.454,.014,.24,green);
  for(const s of both){
   g.box(.226*s,.024,0,.012,.038,.25,dark);g.box(0,.024,s*.119,.459,.038,.012,dark);
   g.box(.226*s,.043,0,.012,.003,.25,brass);g.box(0,.041,s*.119,.459,.003,.012,brass);
  }
  g.box(0,.036,.033,.012,.02,.162,dark);g.box(0,.037,-.051,.45,.022,.008,dark);
  for(let i=0;i<9;i++){
   const x=-.186+i*.046;for(let j=0;j<(i*7)%5+2;j++){
    const y=.032+j*.005,z=-.084+.002*cos(j);g.rod([x,y,z],[x,y+.004,z],.019,i%3?brass:0xd6dfd7,12,.019,.24);
   }
  }
 });
 // Whole piles, then one liftable packet from each side. The paper band
 // continues round the back where it is seen from the exit-facing view.
 for(const i of [1,2,6,7]){
  g.bone=i;const purple=i===1||i===6;
  const note=purple?twenties:tens,edge=purple?0x9761b1:0x267e73;
  g.box(0,.036,0,.193,.071,.1,purple?0xceb7f2:0x9fdfd6,.08);
  const layers=i<3?12:4;
  for(let j=0;j<layers;j++)g.box(0,.004+j*.067/layers,0,.195,.0014,.102,edge);
  g.place(0,.073,0,rot(-PI/2),()=>g.panel(0,0,0,.196,.103,white,note,.29));
  if(i>2)g.place(0,-.001,0,rot(PI/2),()=>g.panel(0,0,0,.196,.103,white,note,.2));
  g.box(.018,.037,0,.034,.076,.105,cream,.12);g.box(.023,.038,0,.004,.077,.106,0xc66b30);
 }
}
// Project small soft contacts on the wood. Use the moving palette directly,
// not the scene shadow pass; fade them off at the edge of the worktop.
function paperShade(tray,m){
 const spots=new Pieces();
 for(let i=3;i<16;i++){
  if(i===12)continue;
  spots.bone=i;spots.panel(0,0,0,.29,.166,white,[0,0,2048,1024]);
 }
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{joint:{value:m}},
  vertexShader:`attribute vec4 bone;uniform mat4 joint[16];varying vec2 at;varying float fade,depth;
   void main(){mat4 m=joint[int(bone.x)];float h=m[3].y;at=uv*2.-1.;
    vec2 axis=m[0].xz;vec2 d=mat2(axis,vec2(-axis.y,axis.x))*position.xy;
    vec2 p=m[3].xz+d*(1.+h)-h*.13;depth=p.y;
    fade=.54/(1.+16.*h);gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,.003,p.y,1.);}`,
  fragmentShader:`varying vec2 at;varying float fade,depth;
   void main(){float r=length(max(abs(at)-vec2(.49,.35),0.));
    gl_FragColor=vec4(.055,.012,.006,fade*(1.-smoothstep(.06,.51,r))*(1.-smoothstep(.47,.508,depth)));}`});
 mat.forceSinglePass=true;return spots.mesh(tray,'Paper contact',mat,1.1);
}
function cash(root,sheet){
 const g=new Pieces(),m=Array.from({length:16},()=>new T.Matrix4());countingTray(g);
 // Separate curled strips catch the light in sequence as each sheet rolls.
 for(let i=3;i<16;i++){
  if(i===6||i===7||i===12)continue;
  g.bone=i;const purple=i>=8&&i<=11?i%2===0:i%2===1;
  const [x,y,w,h]=purple?twenties:tens;
  const point=(j,s)=>{const u=j/4-1;return [.103*u,.049*s,i<13?.019*u*u+.014*sin(4*u+i)+.008*u*s:.007*u*u+.003*sin(4*u+i)*s]};
  for(let j=0;j<8;j++)g.quad([point(j,-1),point(j+1,-1),point(j+1,1),point(j,1)],white,[x+w*j/8-2,y,w/8+4,h],.36);
 }
 const tray=g.mesh(root,'Takings • notes and small change',finish(sheet,{m}),1.96);
 tray.position.set(-57.5,1.09,-55.45);
 const shadow=paperShade(tray,m),centre=v(),scale=v(),angle=new T.Euler(),q=new T.Quaternion();
 function put(i,x,y,z,tilt,yaw,roll,s=1,height=s){
  m[i].compose(centre.set(x,y,z),q.setFromEuler(angle.set(tilt,yaw,roll,'YXZ')),scale.set(s,height,s));
 }
 return ({take,player:p,reduced})=>{
  const phase=take?.phase,age=phase&&phase!=='find'?p.grab??99:0;
  const end=phase==='won'||phase==='busted';
  const paid=age>=.19&&(take?.cash==null||take.cash>0),packs=take?.packs??0;
  shadow.visible=age>.19;
  // Arc to the runner's slung bag, rather than to a point fixed on screen.
  const yaw=p.yaw||0,c=cos(yaw),s=sin(yaw);
  const x=p.x-tray.position.x+.077*c-.267*s,z=p.z-tray.position.z+.267*c+.077*s;
  const reach=reduced?.48:1;
  function fly(i,n,f,sx,sz,rise,block=false){
   if(!paid||f<=0||f>=1||end){m[i].makeScale(0,0,0);return}
   const k=ease(.03,1,f),arc=sin(PI*f),drift=reach*arc*(.132*cos(n*2.8)+.062);
   // Clear the elbow on the way around to the zip. Rotate this bend of the
   // path with the player as they turn away, including a quick release.
   const bend=.345*ease(.28,.62,f)*(1-ease(.67,.975,f));
   const tilt=block?arc*.97:-PI/2+ease(0,.21,f)*1.16+.61*arc*sin(n*2.4+f*8)*reach;
   const size=(1-ease(.81,1,f))*ease(0,.079,f);
   put(i,mix(sx,x,k)+drift+c*bend,.089+reach*arc*rise-.061*k,mix(sz,z,k)+.106*arc+s*bend,
    tilt,.47+.64*arc*cos(n*4.5+6*f),arc*(sin(n*3.94)*.72+.55*cos(9*f+n))*reach,size,block?size*.27:size);
  }
  for(let n=0;n<3;n++){
   const f=(age-.19-n*.053)/(.431+.038*sin(n*5));
   fly(3+n,n,reduced&&n?0:f,[-.072,.152,.372][n],n===0?.051:.36,[.334,.24,.38][n]);
  }
  // Only awarded packs leave the tray. Match caper.counter's cadence without
  // advancing game state; a tap leaves both piles, eight packs empty them.
  for(let side=0;side<2;side++){
   const sx=side?.152:.372,count=clamp(Math.floor((packs+1-side)*.5),0,4),last=2*count-1+side;
   const t=count?age-(.382+.325*last):-1;
   const level=(4-count+(count?1-ease(0,.065,t):0))*.25*(1-.19*ease(.19,.44,age));
   put(1+side,sx,.032,.361,0,side?-.078:.052,0,level>0?1:0,level);
   fly(6+side,last,t/.392,sx,.36,.264,true);
   fly(8+side,last+3,reduced?0:(t-.034)/.46,sx,.36,.372);
   fly(10+side,last+7,reduced?0:(t-.102)/.413,sx,.36,.216);
  }
  // Uncollected notes settle on the exposed section of the counter.
  for(let i=13;i<16;i++){
   const n=i-13,f=clamp((age-.19-n*.042)/(.46+n*.173)),arc=reduced?0:sin(f*PI);
   const k=ease(0,1,f),size=ease(0,.09,f);
   put(i,mix(-.14+.143*n,-.263+.19*n,k),.006+arc*(.123+.046*n),mix(.04,[.29,.027,-.158][n],k),
    -PI/2+arc*(.73+.54*sin(8*f+n)),[-.36,.62,-.45][n]+arc*.9,arc*.74*cos(7*f+n),size*.89);
  }
 };
}
export function nightUnit(scene,ctx){
 const root=new T.Group();root.name='Bossman’s • checkout';scene.add(root);
 const sheet=print(ctx),dot=shopkeeper(root,sheet,ctx),notes=cash(root,sheet);
 return state=>{sheet.alarm.value=counterAlarm(state);dot(state);notes(state)};
}
