// London • four shop counters. Local +Z is the customer's side. Everything
// here is a pose, not a timer: the two clocks and the bag hand-off belong
// to the caller. Even a backwards seek only moves the same four packets.
import * as T from 'three';

const {PI,sin,cos,sqrt,abs,sign,min,max,atan2,hypot}=Math, sides=[-1,1];
const clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,u)=>a+(b-a)*u;
function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const v=(...p)=>new T.Vector3(...p),q=()=>new T.Quaternion(),M=()=>new T.Matrix4();
const angles=new T.Euler(0,0,0,'YXZ');
const turn=(x=0,y=0,z=0)=>q().setFromEuler(angles.set(x,y,z));
const origin=-7.8,ink=0x19232c,brass=0xffbd62,ivory=0xffefd2,white=0xffffff;
const staff=[
 // The eye line, lip line and projection differ across the people-kit heads.
 {name:'DOT',shop:'BOSSMAN’S',face:7,hair:'bob02',cut:1,coat:0xffd8a1,skin:0xffe6d7,hand:0xe3ab8c,dye:0xe1c1ae,trim:0x066864,accent:0xffac37,eye:1.681,lip:1.618,z:.127},
 {name:'JAY',shop:'NEEDLE DROP',face:2,hair:'short04',cut:6,coat:0x583873,skin:0xffe7d8,hand:0x83462f,dye:0x986955,trim:0x2e214b,accent:0xff6535,eye:1.687,lip:1.614,z:.146},
 {name:'LEN',shop:'PLATFORM NEWS',face:6,hair:'short01',cut:0,coat:0xdf9b3e,skin:0xecc0a4,hand:0xb97b60,dye:0xe8ded0,trim:0x6b2039,accent:0xffda89,eye:1.684,lip:1.613,z:.148},
 {name:'KIT',shop:'NIGHT OWL',face:1,hair:'ponytail01',cut:1,coat:0x4f969f,skin:0xffe9d4,hand:0xe9ae87,dye:0xc9633a,trim:0x233a54,accent:0x9ae7cc,eye:1.682,lip:1.618,z:.132}
];

// One shared print sheet, including the original wardrobe at reduced scale.
// Preserve full resolution on eyes and brows. The notes are fictional London
// designs: the tower and a little Thames sunset, not photographs of money.
const sheets=new WeakMap();
const paper=[[8,1552,520,246],[544,1552,520,246]];
const label=i=>[1550,548+i*144,340,130],screen=i=>[1090,1552+i*119,378,105];
function print(ctx){
 if(sheets.has(ctx))return sheets.get(ctx);
 const img=document.createElement('canvas');img.width=img.height=2048;
 const c=img.getContext('2d'),src=ctx.tex('peopleWardrobe').image;
 c.imageSmoothingQuality='high';c.drawImage(src,0,0,1536,1536);
 c.drawImage(src,1536,3584,256,256,1540,0,256,256);c.drawImage(src,1792,3584,256,256,1540,264,256,256);
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 function type(text,x,y,px,w,col,font='900'){c.fillStyle=col;c.font=font+' '+px+'px Arial';c.fillText(text,x,y,w)}
 function disc(x,y,r,col){c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=col;c.fill()}
 function stamp([x,y,w,h],draw){c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();draw(w,h);c.restore()}
 for(const [x,y] of [[1614,182],[1720,76]]){
  disc(x,y,29,'#291b20');disc(x,y+2,24,'#674237');disc(x,y+6,19,'#8e5d38');disc(x,y,16,'#120f19');
  disc(x-9,y-10,6,'#fffaf4');disc(x+12,y+9,3,'#ffe3ac');
 }
 // Freckles on the cheek islands of the fair complexion.
 for(const s of sides)for(let j=0;j<24;j++)disc(718+5*sin(j*17.716+s),967+s*(7+j*.91),.27+.35*cos(j)**2,'#81241260');
 for(let j=0;j<2;j++)stamp(paper[j],(w,h)=>{
  const [dark,mid,pale,num]=j?['#073f47','#39af90','#c5ffde','10']:['#43116f','#9666ce','#edd4ff','20'];
  rect(0,0,w,h,pale);rect(8,8,w-16,h-16,dark);rect(15,15,w-30,h-30,pale);
  for(let i=-5;i<32;i++){
   c.beginPath();for(let k=16;k<w-15;k+=3)c.lineTo(k,i*10+19*sin(k*.044+i*.37)+11*cos(k*.088-i*.55));
   c.lineWidth=1.8;c.strokeStyle=mid;c.stroke();
  }
  rect(23,34,198,175,pale);type('GTS • LONDON',31,66,25,178,dark);type('£'+num,25,179,130,190,dark,'900');rect(31,192,179,6,dark);
  disc(336,121,95,dark);disc(336,121,88,mid);disc(336,121,73,pale);disc(336,121,56,'#f6b255');
  rect(311,88,50,114,dark);rect(302,87,68,9,dark);c.beginPath();c.moveTo(306,84);c.lineTo(336,31);c.lineTo(366,84);c.fill();
  disc(336,120,20,pale);type('7',324,134,38,24,dark,'italic 900');
  for(let i=0;i<4;i++)rect(318+i*11,148,4,36,pale);
  rect(429,13,78,220,dark);type(num,435,83,73,64,pale);type('£',439,215,96,56,pale);
  for(let i=0;i<9;i++)rect(439,95+4*i,57,2,mid);
 });
 staff.forEach(({name,shop,trim,accent},i)=>{
  const bg='#'+new T.Color(trim).getHexString(),fg='#'+new T.Color(accent).getHexString();
  stamp(label(i),(w,h)=>{rect(0,0,w,h,'#ffefd5');rect(8,8,98,h-16,bg);type(shop[0],15,101,95,80,fg,'italic 900');type(name,119,84,91,204,'#141d27');type(shop,120,116,25,201,bg)});
  stamp(screen(i),(w,h)=>{rect(0,0,w,h,'#071e24');type(shop,15,45,44,w-30,'#ffdf9b');type('£  0.00',160,94,48,w-175,'#88ffd5');rect(16,66,88,5,'#57c2ac');rect(16,79,63,5,'#57c2ac')});
 });
 // Canvas bib: selvage, double topstitch, gusseted pocket and house mark.
 for(const i of [0,3])stamp([1540,1140+i*149,500,438],(w,h)=>{
  rect(0,0,w,h,'#ffffff');
  for(let j=0;j<w;j+=4)rect(j,0,2,h,'#ddd');
  for(let j=0;j<w;j+=25)rect(j,0,i?3:1,h,'#bbb');
  rect(0,1,w,14,'#c0c0c0');rect(65,155,370,191,'#7c7c7c');rect(67,149,366,185,'#fefefe');rect(68,161,364,8,'#cfcfcf');
  c.strokeStyle='#a6a6a6';c.lineWidth=3;c.setLineDash([7,4]);c.strokeRect(74,178,352,149);c.strokeRect(12,20,w-24,h);
  c.textAlign='center';type(i?'NIGHT OWL':'BOSSMAN’S',250,262,54,322,'#999','italic 900');
  type(i?'•  S O H O  •':'•  O L D  S T  •',250,295,25,280,'#aaa');
 });
 const map=new T.CanvasTexture(img);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.name='Checkout • wardrobe and print';
 sheets.set(ctx,map);return map;
}

// Like nightUnit, use small uniform palettes rather than one mesh per trim,
// note or joint. All three opaque batches share the shop-local key and rim.
function material(map,kind,matrices,light){
 const uniform={atlas:{value:map},joint:{value:matrices},light,face:{value:v()},features:{value:v()},acting:{value:new T.Vector4()},grip:{value:new T.Vector2()},fasten:{value:0}};
 return new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:uniform,
  defines:{CLERK:kind==='staff'?1:0,BAG:kind==='bag'?1:0,JOINTS:matrices.length},
  vertexShader:`
   attribute vec4 bone,weight;attribute float key;
   uniform mat4 joint[JOINTS];uniform vec3 face,features;uniform vec4 acting;uniform vec2 grip;uniform float fasten;
   varying vec3 dye,N,eye,viewN;varying vec2 st;varying float glow;
   void main(){
    vec3 p=position,n=normal;st=uv;dye=color;glow=max(key,0.);
    mat4 m=joint[int(bone.x)];
    #if CLERK
     m=m*weight.x+joint[int(bone.y)]*weight.y+joint[int(bone.z)]*weight.z+joint[int(bone.w)]*weight.w;
     float r=abs(p.x),worry=face.x,blink=face.y,lift=face.z;
     if(key<-.5){
      if(key>-1.5){
       float dy=p.y-features.x,lid=(1.-smoothstep(.006,.016,abs(dy)))*(1.-smoothstep(.012,.022,abs(r-.032)))*smoothstep(.076,.098,p.z);
       p.y+=dy*lid*(.19+.82*worry);p.y=mix(p.y,features.x-.002,blink*lid);p.z+=.005*blink*lid;
       dye*=1.-lid*(.13+.23*blink);glow=.105*smoothstep(1.55,1.6,p.y);
       float cheek=smoothstep(.065,.11,p.z)*smoothstep(1.565,1.6,p.y);
       p.y+=cheek*(.004*acting.z*smoothstep(.01,.034,r)*(1.-smoothstep(.006,.04,abs(p.y-features.y)))-.011*worry*(1.-smoothstep(features.y-.02,features.y+.004,p.y)));
      }else if(key>-2.5){
       st-=acting.xy/2048.;p.y=mix(p.y,features.x-.002,blink);p.z+=.001+.0016*worry-.016*blink;glow=.19+.14*worry;
      }else if(key>-3.5){
       float inner=1.-smoothstep(.01,.057,r);p.y+=lift*(.002+.012*inner)+acting.w*sign(p.x)*.004-.002*blink;p.z+=.004*inner*lift+.001;
      }else if(key>-8.5){
       float u=p.x/.025,row=-key-4.,arch=sqrt(max(0.,1.-u*u));
       float target=row<1.5?-.014:row<2.5?.002:row<3.5?.006:.006;
       p.y+=u*u*(.006*acting.z-.004*lift)+.0018*u*acting.w+target*arch*worry;
       p.x*=1.+.07*acting.z-.29*worry;p.z+=.002*worry-.0015*acting.z*u*u;
      }else{
       // Uncurl the fingers away from the packet after the wrist lets go.
       float open=1.-(bone.x<10.?grip.y:grip.x);
       // The folded and extended knuckle rings correspond one to one.
       p+=open*vec3(key+10.,st);st=vec2(-1.);
       float a=open*smoothstep(.028,.09,p.z)*1.42;n.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*n.yz;
       dye*=.77+.23*smoothstep(-.01,.057,p.y);
      }
     }
    #elif !BAG
     // Give the loose sheet a little curl at either end as a packet lifts.
     if(key<-.5){
      float lift=smoothstep(1.09,1.23,m[3].y)*(1.-smoothstep(1.32,1.43,m[3].y));
      float edge=smoothstep(.031,.111,abs(p.x));
      p.y+=edge*(.002+lift*(.008+.042*p.z));n.x-=sign(p.x)*edge*.21*lift;
      dye*=1.-.31*(1.-edge)*lift;
     }
    #elif BAG
     // The two lips meet just behind the slider, not all at once.
     float zip=1.-smoothstep(fasten-.052,fasten+.025,p.x);
     if(key<-.5){
      if(key>-1.5){float top=smoothstep(.041,.126,p.y);p.z*=1.-.965*zip*top;p.y+=zip*top*.029;}
      else if(key>-2.5){float pull=smoothstep(.091,.177,p.y)*smoothstep(.03,.48,fasten+.3);p.y+=pull*.065;p.z*=1.-.79*pull;}
     }
    #endif
    p=(m*vec4(p,1.)).xyz;n=mat3(m)*n;
    vec4 mv=modelViewMatrix*vec4(p,1.);eye=-mv.xyz;N=n;viewN=normalMatrix*n;gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   uniform sampler2D atlas;uniform vec2 light;varying vec3 dye,N,eye,viewN;varying vec2 st;varying float glow;
   void main(){
    vec4 tex=st.x<0.?vec4(1.):texture2D(atlas,st);if(tex.a<.36)discard;
    vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
    float edge=max(0.,dot(n,vec3(-.71,.53,-.46)));
    float key=max(0.,.21+.79*dot(n,vec3(.44,.62,.65)));
    float rim=pow(1.-clamp(abs(dot(normalize(viewN),normalize(eye))),0.,1.),3.);
    vec3 direct=mix(vec3(1.02,.94,.86),vec3(1.14,.84,.66),light.x);
    vec3 base=tex.rgb*dye;
    vec3 col=base*(vec3(.305,.29,.305)+key*direct+edge*vec3(.95,.61,.29)+glow);
    col+=rim*(.18+edge)*vec3(.116,.079,.055);
    float warmth=light.y*(edge+.12*rim);col.gb*=1.-warmth*.49;col.r+=warmth*(.14+.67*base.r+.36*rim);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`});
}
class Cut {
 constructor(){this.xyz=[];this.n=[];this.col=[];this.uv=[];this.key=[];this.bones=[];this.weights=[];this.idx=[];this.tint=new T.Color();this.bone=0;this.frame=M()}
 point(p,n,c,u=-1,t=0,key=0,bones=null,weights=null){
  const i=this.xyz.length/3;this.xyz.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.tint.set(c).toArray(this.col,i*3);
  this.uv.push(u,t);this.key.push(key);
  if(bones){this.bones.push(...bones);this.weights.push(...weights)}else{this.bones.push(this.bone,0,0,0);this.weights.push(1,0,0,0)}return i;
 }
 at(x,y,z,r,draw){const saved=this.frame;this.frame=saved.clone().multiply(M().makeRotationFromQuaternion(r).setPosition(x,y,z));draw();this.frame=saved}
 quad(points,c,uv=null,k=0){
  const p=points.map(a=>v(...a).applyMatrix4(this.frame));
  const n=v().subVectors(p[1],p[0]).cross(v().subVectors(p[3],p[0])).normalize(),i=this.xyz.length/3;
  for(let j=0;j<4;j++){
   const u=uv?(uv[0]+(j===1||j===2?uv[2]-1:1))/2048:-1,t=uv?1-(uv[1]+(j<2?uv[3]-1:1))/2048:0;
   this.point(p[j],n,c,u,t,Array.isArray(k)?k[j]:k);
  }
  this.idx.push(i,i+1,i+2,i,i+2,i+3);
 }
 panel(x,y,z,w,h,c,uv,k){this.quad([[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]],c,uv,k)}
 box(x,y,z,w,h,d,c,k=0){
  const a=x-w/2,b=x+w/2,l=y-h/2,r=y+h/2,f=z+d/2,t=z-d/2;
  const p=[[a,l,f],[b,l,f],[b,r,f],[a,r,f],[a,l,t],[b,l,t],[b,r,t],[a,r,t]];
  for(const face of [[0,1,2,3],[5,4,7,6],[1,5,6,2],[4,0,3,7],[3,2,6,7],[4,5,1,0]])this.quad(face.map(i=>p[i]),c,null,k);
 }
 // Loft along any axis, with round end sections and tapered or rolled edges.
 rod(a,b,r,c,n=7,r2=r,k=0,caps=true){
  const A=v(...a).applyMatrix4(this.frame),B=v(...b).applyMatrix4(this.frame),axis=v().subVectors(B,A).normalize();
  const u=v().crossVectors(axis,abs(axis.y)>.94?v(1,0,0):v(0,1,0)).normalize(),w=v().crossVectors(axis,u),i=this.xyz.length/3;
  for(let j=0;j<n;j++){
   const t=j*2*PI/n,N=u.clone().multiplyScalar(cos(t)).addScaledVector(w,sin(t));
   this.point(A.clone().addScaledVector(N,r),N,c,-1,0,k);this.point(B.clone().addScaledVector(N,r2),N,c,-1,0,k);
   const s=i+j*2,e=i+((j+1)%n)*2;this.idx.push(s,e,e+1,s,e+1,s+1);
   if(caps&&n<16&&j>0&&j<n-1)this.idx.push(i,e,s,i+1,s+1,e+1);
  }
  if(caps&&n>=16){
   const start=this.xyz.length/3,back=axis.clone().negate();
   for(let j=0;j<n;j++){
    const a=start+2*j;
    this.point(v().fromArray(this.xyz,3*(i+2*j)),back,c,-1,0,k);
    this.point(v().fromArray(this.xyz,3*(i+2*j+1)),axis,c,-1,0,k);
    if(j>1)this.idx.push(start,a,a-2,start+1,a-1,a+1);
   }
  }
 }
 path(points,r,c,n=6,key=0){for(let j=1;j<points.length;j++)this.rod(points[j-1],points[j],r,c,n,r,key,false)}
 ball(x,y,z,w,h,d,c,k=0,cols=10,rows=6){
  const start=this.xyz.length/3;
  for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++){
   const a=2*PI*i/cols,b=PI*(j/rows-.5),u=cos(b)*sin(a),t=sin(b),s=cos(b)*cos(a);
   this.point(v(x+w*u,y+h*t,z+d*s).applyMatrix4(this.frame),v(u/w,t/h,s/d).transformDirection(this.frame),c,-1,0,k);
   const p=start+j*cols+i,l=start+j*cols+(i+1)%cols;
   if(j<rows)this.idx.push(p,l,l+cols,p,l+cols,p+cols);
  }
 }
 mesh(parent,name,mat,bounds){
  const g=new T.BufferGeometry();g.setIndex(this.idx);
  for(const [key,arr,n] of [['position',this.xyz,3],['normal',this.n,3],['color',this.col,3],['uv',this.uv,2],['key',this.key,1],['weight',this.weights,4]])g.setAttribute(key,new T.Float32BufferAttribute(arr,n));
  g.setAttribute('bone',new T.Uint8BufferAttribute(this.bones,4));
  g.boundingSphere=new T.Sphere(v(...bounds.slice(0,3)),bounds[3]);
  const mesh=new T.Mesh(g,mat);mesh.name=name;parent.add(mesh);return mesh;
 }
}

// Derived from nightUnit's 16-joint rig. Keep the original people-kit bind
// pose and sleeve weights, but build the hands in packet space below.
const bind=[v(0,.97,0),v(0,1.093,0),v(0,1.305,0),v(0,1.549,.021)];
for(const s of [1,-1])for(const [x,y] of [[.106,.97],[.106,.53],[.106,.09],[.198,1.445],[.198,1.161],[.198,.893]])bind.push(v(s*x,y,0));
const down=v(0,-1,0),wrist=v(0,.073,-.112);
function skeleton(){
 const m=bind.map(M),p=bind.map(a=>a.clone()),r=bind.map(q);
 const dir=v(),pole=v(),axis=v(),centre=v(),twist=q(),spin=q();
 function link(i,j){p[i].subVectors(bind[i],bind[j]).applyQuaternion(r[j]).add(p[j])}
 function aim(i){r[i].setFromUnitVectors(down,axis.subVectors(p[i+1],p[i]).normalize())}
 function body(x,z,lean,turn,tilt,gaze,nod,roll,dip){
  p[0].set(x,.957-dip,z);r[0].setFromEuler(angles.set(lean*.32,turn*.35,tilt*.25));
  link(1,0);r[1].setFromEuler(angles.set(lean*.76,turn*.62,tilt*.6));
  link(2,1);r[2].setFromEuler(angles.set(lean,turn,tilt));link(3,2);r[3].setFromEuler(angles.set(nod,gaze,roll));
  for(const s of sides){
   const i=s>0?4:10;link(i,0);p[i+2].set(s*.164,.09,s*.052-.055);
   p[i+1].lerpVectors(p[i],p[i+2],.5);p[i+1].x+=.023*s;p[i+1].z+=.057+.079*lean+.74*dip;
   aim(i);aim(i+1);r[i+2].setFromEuler(angles.set(0,s*.155,0));
  }
 }
 function arm(s,hand){
  const i=s>0?7:13;link(i,2);const shoulder=p[i];
  p[i+2].copy(wrist).applyQuaternion(hand.r).add(hand.p);
  dir.subVectors(p[i+2],shoulder);const reach=dir.length();dir.normalize();
  // Small clavicle protraction on the long pushes. Never detach the fingers
  // to enforce a reach clamp: they share one transform with the bundle.
  shoulder.addScaledVector(dir,clamp(reach-.542,0,.065));
  const d=max(.115,shoulder.distanceTo(p[i+2]));
  // On the two cross-body reaches let the elbow swing in front of the
  // apron. A fixed rearward pole would take a shortcut through the ribs.
  const cross=smooth(.034,.251,s*(shoulder.x-p[i+2].x))*smooth(.504,.168,p[i+2].z-shoulder.z);
  pole.set(s*(.76+.52*cross),-.73-.22*cross,-1.24+1.59*cross);
  pole.addScaledVector(dir,-dir.dot(pole)).normalize();
  const a=(d*d+.284**2-.268**2)/(2*d);
  p[i+1].copy(shoulder).addScaledVector(dir,a).addScaledVector(pole,sqrt(max(.0004,.284**2-a*a)));
  aim(i);aim(i+1);
  // Share pronation using the sine of the twist. Unlike shortest-arc
  // interpolation this stays continuous as the palm rolls past 180°.
  twist.copy(r[i+1]).invert().multiply(hand.r);
  r[i+1].multiply(spin.set(0,.42*twist.y*twist.w,0,1).normalize());
  m[i+2].makeRotationFromQuaternion(hand.r).setPosition(hand.p);
 }
 function finish(){
  for(let i=0;i<16;i++)if(i!==9&&i!==15)m[i].makeRotationFromQuaternion(r[i]).setPosition(centre.copy(bind[i]).applyQuaternion(r[i]).negate().add(p[i]));
 }
 return {m,body,arm,finish,neck:p[3],head:r[3]};
}
function costume(g,ctx,who,index){
 const d=new DataView(ctx.bytes('people-kit')),header=4+d.getUint32(0,true);
 const parts=JSON.parse(new TextDecoder().decode(new Uint8Array(d.buffer,4,header-4)));
 const palette=[white,who.coat,0x2e3440,who.skin,who.dye,ivory].map(c=>new T.Color(c));
 function cut(name,mode=0){
  const [count,tris,offset]=parts[name],start=g.xyz.length/3;let p=header+offset;
  for(let i=0;i<count;i++,p+=22){
   const a=v(d.getInt16(p,true),d.getInt16(p+2,true),d.getInt16(p+4,true)).multiplyScalar(1/16000);
   const n=v(d.getInt8(p+10),d.getInt8(p+11),d.getInt8(p+12)).normalize();
   const c=palette[d.getUint8(p+13)].clone().multiplyScalar(d.getUint8(p+14)/200);
   const b=[0,1,2,3].map(j=>d.getUint8(p+15+j)),w=[0,1,2].map(j=>d.getUint8(p+19+j)/255);w.push(1-w[0]-w[1]-w[2]);
   const {x,y,z}=a,r=abs(x);
   if(mode===-1){
    const blush=smooth(.035,.003,abs(r-.044))*smooth(.032,0,abs(y-1.652))*smooth(.061,.092,z);
    c.g*=1-.36*blush;c.b*=1-.22*blush;a.z+=blush*.003;
    if(index===1)c.multiplyScalar(1.19);
   }
   if(mode===-3)a.y+=.003;
   if(name==='short010'){
    // Salt at the temples; keep the crown dark.
    const grey=smooth(1.807,1.704,y)*smooth(.035,.073,r);c.multiplyScalar(1.27+6*grey);
   }
   if(name==='bob020'){
    const sweep=smooth(.084,.123,z)*smooth(.029,-.01,x)*smooth(-.083,-.044,x)*smooth(1.755,1.657,y);
    a.y+=.061*sweep;a.x-=.026*sweep;a.z-=.012*sweep;c.lerp(new T.Color(0xfff4e3),smooth(.045,.084,r)*smooth(1.782,1.706,y));
   }
   if(name.startsWith('look')){
    if(index===2&&y>1.004&&r<.208&&b[0]<4&&y<1.314+r*1.39)c.copy(new T.Color(0x413447));
    if(index===1&&b[0]<4&&y>1.02&&r<.187)c.copy(new T.Color(0x9867c3));
    for(let j=0;j<4;j++)if(b[j]===9||b[j]===15)b[j]--;
    if(y<.99&&(b[0]===8||b[0]===14)){
     const hem=smooth(.99,.88,y);a.y=mix(y,.929+(y-.88)*.17,hem);a.x=mix(x,sign(x)*.198,.34*hem);a.z*=1-.31*hem;
    }
   }
   const u=d.getUint16(p+6,true)/65535,t=1-d.getUint16(p+8,true)/65535;
   const detail=mode===-2||mode===-3;
   g.point(a,n,c,detail?(1540+4096*u-(mode===-2?1536:1792))/2048:u*.75,detail?1-(4096*t-3584+(mode===-2?0:264))/2048:1-t*.75,mode,b,w);
  }
  for(let i=0;i<tris*3;i++)g.idx.push(start+d.getUint16(p+2*i,true));
 }
 const face='face'+who.face;
 cut('look'+who.cut+'0');cut(face+'0',-1);cut(face+'eye0',-2);cut(face+'brow0',-3);cut(who.hair+'0');cut('shoes041');
 if(index===1)cut('afro010');
}
function tailor(g,who,index){
 const {trim,accent,eye,lip,z}=who;
 g.bone=2;
 if(index===0||index===3){
  // Bound bib, stitched pocket, pressed brass slides and pencil.
  const hem=g.xyz.length/3;
  const rows=[[.993,.18,.163],[1.098,.182,.166],[1.19,.17,.177],[1.30,.149,.186],[1.378,.124,.166]];
  function cloth(i,u,off=0){const [y,w,z]=rows[i];return [u*w,y,z-.028*u*u+.002*cos(u*15+i)+off]}
  for(let j=0;j<4;j++)for(let i=-8;i<8;i++){
   const a=i/8,b=a+.125;g.quad([cloth(j,a),cloth(j,b),cloth(j+1,b),cloth(j+1,a)],new T.Color(trim).multiplyScalar(1.13+.058*cos(i*4.7+j)));
   for(let k=0;k<4;k++){
    const l=g.uv.length-8+2*k;
    g.uv[l]=(1790+247*(k===1||k===2?b:a))/2048;g.uv[l+1]=1-(1576+149*index-108*(j+(k>1?1:0)))/2048;
   }
  }
  for(const s of sides){
   for(const f of [.94,1])g.path(rows.map((_,j)=>cloth(j,s*f,.001)),f===1?.003:.001,f===1?ink:accent,5);
   const braces=[[1.35,.16],[1.397,.149],[1.46,.112],[1.505,.09],[1.519,.012],[1.477,-.085],[1.31,-.135]];
   const pt=(j,w)=>[s*(.102+w),...braces[j]];
   for(let i=1;i<braces.length;i++)g.quad([pt(i-1,-.016),pt(i-1,.016),pt(i,.016),pt(i,-.016)],trim);
   g.path(braces.slice(0,5).map(([y,z])=>[.114*s,y,z+.002]),.0016,accent);
   g.box(.103*s,1.388,.155,.038,.012,.007,brass);g.rod([.102*s,1.355,.154],[.102*s,1.355,.165],.006,brass);
  }
  for(let i=hem;i<g.xyz.length/3;i++){
   const low=smooth(1.229,.995,g.xyz[3*i+1]);g.bones[4*i+1]=1;g.weights[4*i]=1-low;g.weights[4*i+1]=low;
  }
  g.rod([-.086,1.243,.175],[-.078,1.327,.178],.006,index?accent:0xe94031);g.box(-.074,1.308,.184,.003,.032,.003,ivory);
  g.path([[-.13,1.247,.167],[-.08,1.243,.181],[0,1.241,.188],[.08,1.243,.181],[.13,1.247,.167]],.003,accent);
 }
 if(index===0){
  const scarf=(i,k)=>{const a=i*PI/24;return [.08*sin(a),1.51-.013*k-.055*cos(a)**2,.018+(.103+k*.008)*cos(a)]};
  for(let i=-11;i<11;i++)for(let k=0;k<3;k++)g.quad([scarf(i,k+1),scarf(i+1,k+1),scarf(i+1,k),scarf(i,k)],k===1?0xff7758:0xc61a27);
  for(let j=-8;j<=8;j++)g.ball(...scarf(j,1.5),.0029,.0029,.0038,ivory,0,6,4);
  g.rod([-.057,1.43,.135],[-.031,1.451,.139],.021,0xc92a25);g.quad([[-.093,1.376,.16],[-.062,1.39,.156],[-.035,1.45,.148],[-.058,1.449,.13]],0xde3429);
 }else if(index===1){
  // Two-tone placket and chain over a violet shirt.
  for(const s of sides){
   g.path([[.069*s,1.52,.082],[.046*s,1.464,.117],[0,1.399,.148]],.004,brass,7,.19);
   g.path([[.058*s,1.5,.103],[.103*s,1.463,.129],[.158*s,1.451,.104]],.006,accent);
   g.path([[.06*s,1.49,.108],[.103*s,1.45,.133],[.158*s,1.438,.107]],.0025,ivory);
  }
  g.rod([0,1.39,.147],[0,1.39,.155],.013,brass,16);g.rod([0,1.39,.155],[0,1.39,.157],.008,ink,10);
  // A vinyl record with a tangerine label.
  g.at(-.04,1.312,.162,turn(-.15,-.19,.13),()=>{
   g.rod([0,0,0],[0,0,.006],.063,0x10101a,28);g.rod([0,0,.006],[0,0,.008],.024,accent,20);g.rod([0,0,.008],[0,0,.009],.005,ivory,10);
   for(const r of [.04,.051,.056])g.path(Array.from({length:29},(_,i)=>[r*sin(i*PI/14),r*cos(i*PI/14),.0065]),.0009,0x494054,4);
  });
 }else if(index===2){
  for(const s of sides){
   g.quad([[0,1.477,.113],[s*.046,1.408,.14],[s*.086,1.485,.1],[s*.063,1.528,.077]],0xeccfa0);
   g.path([[s*.086,1.485,.1],[s*.046,1.408,.14],[0,1.477,.113]],.002,ivory);
   g.path([[s*.129,1.49,.092],[s*.108,1.444,.12],[s*.061,1.38,.146],[0,1.298,.16]],.011,0x302639);
   g.path([[s*.129,1.49,.104],[s*.108,1.444,.132],[s*.061,1.38,.158],[0,1.298,.172]],.002,accent);
  }
  g.quad([[-.023,1.305,.151],[.023,1.305,.151],[.012,1.425,.146],[-.012,1.425,.146]],trim);
  g.ball(0,1.439,.14,.021,.024,.016,trim);g.box(0,1.353,.158,.049,.006,.005,brass);
  for(let j=0;j<4;j++)g.rod([0,1.259-j*.054,.14],[0,1.259-j*.054,.157],.009,brass,12);
 }
 g.at(index===1?.092:index===2?.087:.064,1.314,index===1?.151:index===2?.154:.186,turn(.11,.18,-.048),()=>{
  g.box(0,0,0,.115,.049,.006,accent);g.panel(0,0,.0034,.11,.043,white,label(index),.24);
 });
 g.bone=3;
 const tone=index===1?[0x874039,0x27151c,0xdbb59b,0x53262a]:[index===2?0x994a3b:0xbf5754,0x351521,0xe6c0ae,index===2?0x70352d:0x923638];
 function mouth(t,j){
  const arch=1-t*t,top=j===4?.0014*cos(10*abs(t)):0;
  return [.025*t,lip+([-.005,-.0008,.0003,.0003,.0047][j]-top)*arch,z-.013*t*t-.002+.0017*arch*sin(j*PI/4)];
 }
 for(let j=0;j<4;j++)for(let i=-9;i<9;i++){
  const a=i/9,b=(i+1)/9;g.quad([mouth(a,j),mouth(b,j),mouth(b,j+1),mouth(a,j+1)],tone[j],null,[-4-j,-4-j,-5-j,-5-j]);
 }
 if(!index){
  // Enamel cherry slides in Dot's swept fringe.
  g.at(-.068,1.725,.12,turn(.15,-.48,.21),()=>{
   g.path([[-.01,0,0],[0,.021,0],[.01,.007,0]],.0017,brass);
   for(const s of sides){g.ball(.009*s,.003*s,0,.009,.01,.008,0xab1727);g.ball(.009*s-.002,.003*s+.004,.007,.002,.002,.002,ivory)}
   g.ball(.008,.021,0,.012,.005,.004,trim);
  });
 }
 if(index===0||index===2){
  const frame=index===0?0x58212a:0x263039,depth=index===0?.126:.151;
  for(const s of sides){
   const ring=[];for(let j=0;j<=24;j++){
    const a=j*PI/12,x=.034+.027*cos(a),h=index===0?.021*sin(a)+.004*cos(a):.018*sign(sin(a))*abs(sin(a))**.63;
    ring.push([s*x,eye+h,depth-.016*(x/.061)**2]);
    if(j)g.rod(ring[j-1],ring[j],j<=12?.0029:.00155,j<=12?frame:brass,6);
   }
   g.path([[s*.061,eye+.003,depth-.016],[s*.072,eye+.006,depth-.027],[s*.084,eye,.021]],.002,frame);
   g.ball(s*.06,eye+.006,depth-.015,.0034,.0034,.0034,brass);
   if(!index)g.ball(s*.079,1.627,.023,.006,.007,.006,brass);
   else g.at(s*.013,lip+.014,z-.003,turn(0,s*.51,-s*.25),()=>{
    g.ball(0,0,0,.018,.006,.004,0x593d32);
    for(let j=-3;j<5;j++)g.rod([s*.003*j,.004,.003],[s*(.003*j+.004),-.004,.004],.00064,0x79533f,4,.0003);
   });
  }
  g.path([[-.008,eye+.002,depth],[0,eye+.005,depth+.004],[.008,eye+.002,depth]],.002,brass);
 }else if(index===1){
  // Break the silhouette of the hair cards with two scalloped rows.
  for(let j=-10;j<=10;j++)for(let row=0;row<2;row++){
   const a=.14*j+.073*row,d=.019+.003*sin(7*j+row);
   g.ball(.098*sin(a),1.77+.034*row+.006*cos(j*7.8)-.032*sin(a)**2,.035+(.108-.013*row)*cos(a),d,d*1.28,d,j%3?0x211823:0x2e1f2b,0,6,4);
  }
  // The arch rides over the curls; the pads and hinges move with the head.
  for(const s of sides){
   g.ball(.101*s,1.665,.013,.026,.063,.052,ink);g.ball(.119*s,1.667,.013,.022,.055,.046,accent);
   g.rod([s*.135,1.667,.013],[s*.143,1.667,.013],.028,ink,18);g.box(s*.118,1.727,.014,.014,.062,.03,brass);
  }
  for(const f of [-.013,.013])g.path(Array.from({length:19},(_,i)=>[.121*cos(i*PI/18),1.736+.127*sin(i*PI/18),f+.014]),.009,ink);
 }else{
  const band=(j,k)=>{const a=j*PI/20;return [(.084-.005*k)*sin(a),1.725+.026*k+.006*cos(a)-.01*sin(a),.023+(.105-.008*k)*cos(a)]};
  for(let j=-20;j<20;j++)g.quad([band(j,0),band(j+1,0),band(j+1,1),band(j,1)],accent);
  for(let j=-10;j<10;j++){
   g.quad([band(j,.08),band(j+1,.08),band(j+1,.18),band(j,.18)].map(([x,y,z])=>[x*1.007,y,z+.0007]),trim);
   const [x,y,z]=band(j+.5,.56);g.ball(x,y,z,.0036,.0036,.0036,0x286360,0,6,4);
  }
  g.ball(.06,1.747,.097,.012,.013,.013,trim);
  for(const s of sides)g.at(.059+s*.017,1.763,.09-s*.009,turn(0,.3,-s*.77),()=>{
   g.ball(0,0,0,.013,.025,.009,accent);g.ball(0,.004,.006,.007,.014,.004,0x33706a);
  });
  for(const s of sides)g.path(Array.from({length:17},(_,i)=>[s*(.083+.012*cos(i*PI/8)),1.619+.017*sin(i*PI/8),.022]),.0021,brass);
 }
}
function hands(g,who,index){
 for(const s of sides){
  const x=.198*s,c=who.hand;
  g.bone=s>0?8:14;
  g.rod([x,.889,0],[x,.954,0],.029,c,12,.035);
  g.rod([x,.917,0],[x,.956,0],.042,who.trim,14,.047);
  g.rod([x,.922,0],[x,.929,0],.0435,who.accent,14,.044);
  if(s<0){
   g.rod([x,.895,0],[x,.916,0],.035,ink,12);
   g.at(x,.906,0,turn(0,-1.17),()=>{
    g.rod([0,0,.031],[0,0,.041],.019,brass,16);g.rod([0,0,.041],[0,0,.042],.015,ink,16);
    g.path([[-.007,.005,.043],[0,0,.043],[.005,.011,.043]],.0014,ivory);
   });
  }
  g.bone=s>0?9:15;
  // A single skin from wrist to knuckle, then tapered digits. Store the
  // uncurled position in the unused UV and key channels (millimetres here).
  const nail=new T.Color(c).lerp(new T.Color(index===3?0x9e203e:0xffccc0),index===3?.82:.26);
  function loft(rows,digit=false){
   const n=digit?10:16,start=g.key.length;
   rows.forEach(([x,y,z,w,h,angle=0,dx=0,dy=0,dz=0],i)=>{
    for(let j=0;j<n;j++){
     const a=j*2*PI/n,b=sin(a),f=cos(a),u=f*cos(angle),t=f*sin(angle);
     const p=v(s*x+w*b,y+h*u,z+h*t).multiplyScalar(.001),normal=v(b*h/w,u,t).normalize();
     const finish=digit&&i>=rows.length-3&&i<rows.length-1&&f>.65;
     const id=g.point(p,normal,finish?nail:c,dy*.001+h*(f-u)*.001,dz*.001-h*t*.001,-10+s*dx*.001);
     if(i){const k=start+i*n+(j+1)%n;g.idx.push(id-n,id,k,k,k-n,id-n)}
    }
   });
  }
  loft([[0,74,-124,24,24],[0,70,-99,28,25],[-2,61,-71,35,24],[-2,54,-42,43,23],[0,50,-14,42,19],[0,48,6,40,15],[0,47,15,35,7],[0,47,16,31,.2]]);
  loft([[-18,53,-61,18,18],[-33,43,-54,17,15,.1,-6,2,14],[-41,28,-62,13,13,.6,-15,9,43],[-40,15,-65,12,12,1.4,-22,19,56],[-35,3,-64,11,11,1.6,-32,29,68],[-32,-3,-63,9,9,1.6,-36,35,73],[-31,-7,-62,1,1,1.6,-38,39,75]],true);
  for(let j=0;j<4;j++){
   const x=(j-1.5)*20,d=[4,0,3,12][j],w=10.4-j*.47,l=.25*x;
   loft([[x,49,-10,11,14],[x,48,7,11,12],[x,46,26,w,w,.1,l*.25,0,-d*.4],
    [x,44,40,w,w,.3,l*.4,1,1-d*.6],[x,40,51,w,w,.59,l*.6,4,3-d*.7],
    [x,29,61,w,w,1.18,l*.8,14,6-d*.8],[x,19,64,w*.91,w*.88,1.5,l,23,13-d],
    [x,11+d*.5,64,w*.9,w*.88,1.58,l,30-d*.5,21-d],[x,3+d*.6,63,w*.81,w*.8,1.61,l,37-d*.6,29-d],
    [x,-2+d*.6,62,1,1,1.64,l,42-d*.6,35-d]],true);
   if(j===2&&s===-1&&index!==1)g.rod([s*x*.001,.047,.014],[s*x*.001,.047,.019],.0116,brass,10);
  }
 }
}

// A compact enamel till on the left. Its tray runs *across* the counter so
// the operator and the street camera both have a clear view of the wells.
const tillX=-.812,trayZ=.526,travel=.524;
function register(g,index){
 const accent=staff[index].accent,body=index===1?0x453957:index===3?0x275659:0xd6c5a5,steel=0x607077;
 g.at(tillX,1,trayZ,turn(),()=>{
  g.box(0,.013,0,.554,.026,.42,ink);g.box(0,.028,0,.548,.009,.419,steel);
  for(const s of sides){g.box(0,.077,s*.201,.548,.104,.021,ink);g.box(0,.111,s*.212,.541,.01,.003,steel)}
  g.box(-.263,.072,0,.022,.094,.412,ink);g.box(0,.142,0,.557,.048,.428,body);g.box(0,.166,0,.548,.008,.423,accent);
  // Sloping key bank with an inset surround, three function keys and total.
  g.at(.094,.199,-.022,turn(0,0,-.17),()=>{
   g.box(0,0,0,.288,.066,.317,body);g.box(0,.034,0,.261,.009,.286,ink);
   for(let j=0;j<6;j++)for(let i=0;i<5;i++){
    const x=(i-2)*.049,z=(j-2.5)*.044;
    g.box(x,.043,z,.042,.014,.037,j===5?accent:i===0?steel:ivory);
    if(j<5)g.box(x,.0505,z,.012,.001,.004,i===0?ivory:steel);
   }
  });
  g.box(-.16,.224,-.028,.194,.119,.361,body);g.box(-.162,.283,-.054,.035,.006,.191,ink);
  g.at(-.177,.319,-.054,turn(0,PI/2,.08),()=>{
   g.panel(0,0,0,.152,.083,ivory);for(let j=0;j<7;j++)g.panel(0,.026-j*.008,.001,.114-.016*(j%4),.002,ink);
  });
  for(let i=0;i<11;i++)g.box(-.226+i*.014,.208,.154,.006,.038,.005,ink);
  g.box(-.082,.243,.168,.068,.17,.049,ink);g.box(-.083,.335,.166,.367,.132,.042,ink);
  g.box(-.083,.334,.189,.343,.111,.008,steel);g.panel(-.083,.334,.194,.334,.101,white,screen(index),.65);
  g.box(.172,.14,.215,.099,.018,.005,ink);g.box(.203,.14,.219,.026,.009,.003,0x62fccc,.75);
 });
 g.bone=1;
 g.box(0,1.04,0,.514,.014,.367,ink);g.box(0,1.048,0,.495,.004,.347,0x314147);
 for(const s of sides){
  g.box(.25*s,1.071,0,.012,.065,.367,ink);g.box(0,1.063,.177*s,.509,.048,.012,ink);
  g.box(0,1.088,.177*s,.509,.004,.012,steel);g.box(s*.25,1.105,0,.013,.004,.367,brass);
  g.box(.12*s,1.059,0,.229,.025,.009,ink);
 }
 g.box(0,1.064,0,.009,.031,.347,ink);g.box(.258,1.073,0,.012,.094,.378,steel);
 // A return on the end of the pull takes the operator's right hand.
 g.box(.273,1.083,.024,.029,.037,.116,ink);g.box(.293,1.085,.024,.014,.039,.126,brass);
 for(const s of sides)g.box(-.023,1.028,s*.154,.493,.016,.023,steel);
 for(const s of sides)for(const d of sides){
  const x=.12*s,z=.081*d;
  for(const u of sides)g.box(x+u*.065,1.052,z,.005,.004,.095,0x899196);
  g.box(x,1.052,z,.066,.004,.006,steel);
 }
}
function banknotes(g){
 for(let i=0;i<4;i++){
  g.bone=i+2;const j=(i===0||i===3)?0:1,edge=j?0x419c82:0x8654aa,stock=j?0xb3ebc9:0xe1ccf0;
  g.box(0,0,0,.204,.054,.108,stock,.13);
  for(let k=0;k<8;k++){
   const z=.0009*sin(k*4+i);g.box(.0011*cos(k*2+i),-.025+.007*k,z,.205,.0014,.109,k%3?edge:ivory,.08);
  }
  g.at(0,-.0276,0,turn(PI/2),()=>g.panel(0,0,0,.207,.109,white,paper[j],.19));
  const [x,y,w,h]=paper[j];
  g.at(0,.0276,0,turn(-PI/2),()=>{
   for(let k=0;k<8;k++)g.panel((k-3.5)*.026,0,0,.026,.109,white,[x+w*k/8,y,w/8+1,h],-1);
  });
  g.box(.007,0,0,.031,.057,.111,ivory,.2);g.box(.015,0,0,.004,.058,.112,0xd47923,.18);
 }
}

// The first and third lifts are with the left hand (+X), the other two with
// the right. The near row leaves first. A small slide after release makes a
// staggered spread facing the player rather than four identical stamps.
//            lift  set   endX    Z     yaw   height   roll
const beats=[[.81,1.31, .423,.897,-.22, .232,-.17],
             [1.48,1.98,.132,.912, .13, .207, .15],
             [2.15,2.65,.386,.707,-.05, .267,-.21],
             [2.83,3.32,.136,.716, .21, .218, .13]];
const prop=()=>({p:v(),r:q(),grip:0});
function transfer(note,i,age,drawer,reduced){
 const [start,stop,x,z,yaw,rise,roll]=beats[i];
 // Ease off the paper bed and brake before contact. The horizontal
 // follow-through is independent: the packet still slides under the fingers.
 const f=clamp((age-start)/(stop-start)),u=smooth(.053,.93,f),arc=sin(mix(f,smooth(0,1,f),.77)*PI),push=smooth(stop-.035,stop+.139,age);
 const sx=drawer+(i%2?-.12:.12),sz=trayZ+(i<2?.081:-.081),slide=i<2?.122:.048,side=i===3?.016:.049;
 note.p.set(mix(sx,x-side,u)+side*push,mix(1.083,1.03,smooth(.12,1,f))+rise*arc,mix(sz,z-slide,u)+slide*push+(i<2?-.014:.054)*arc);
 note.r.setFromEuler(angles.set((reduced?.085:.28)*arc,mix(0,yaw,u)+(i%2?.27:-.31)*arc,roll*arc*(1.39-.84*f)));
}
function performer(parent,map,ctx,index,light,shadows){
 const g=new Cut(),who=staff[index],rig=skeleton();costume(g,ctx,who,index);tailor(g,who,index);hands(g,who,index);
 const mat=material(map,'staff',rig.m,light),u=mat.uniforms;
 shadows.push(rig.m[9],rig.m[15]);
 g.mesh(parent,who.name+' • '+who.shop,mat,[0,.97,.13,1.19]);u.features.value.set(who.eye,who.lip,who.z);
 const hand=prop(),target=prop(),look=v(),twist=q(),seq=[0,1,2,3];
 function palm(forward,back){
  const z=forward.normalize(),x=v().crossVectors(back,z).normalize(),y=v().crossVectors(z,x);
  return q().setFromRotationMatrix(M().makeBasis(x,y,z));
 }
 const collar=palm(v(-.76,.58,-.2),v(0,0,1)),open=palm(v(-.33,.9,.25),v(-.35,-.17,-1));
 const hello=palm(v(.22,.96,.12),v(.15,.12,-1)),cans=palm(v(-.29,.86,-.31),v(.95,.14,.34));
 const watch=palm(v(.91,.25,.24),v(-.1,.66,-.7)),flick=palm(v(-.26,.89,.39),v(.39,0,-1));
 const style=[.86,1.12,.72,1.03][index],bias=[-.056,.049,-.018,.068][index];
 function approach(a,k,grip){hand.p.lerp(a.p,k);hand.r.slerp(a.r,k);hand.grip=mix(hand.grip,grip,k)}
 return (state,age,notes,drawer,atBag,spent)=>{
  const {reduced,player,camera}=state,t=reduced?0:(state.time||0)+index*1.81;
  if(player&&Number.isFinite(player.x)&&Number.isFinite(player.z))look.set(player.x,player.y||0,player.z);
  else if(camera)camera.getWorldPosition(look);else look.set(0,1.7,3).applyMatrix4(parent.matrixWorld);
  parent.worldToLocal(look);
  const range=hypot(look.x,look.z),near=smooth(10,2,range),gaze=clamp(atan2(look.x,max(.6,look.z)),-.79,.79)*near;
  const breathe=sin(t*2.11),notice=smooth(0,.178,age),startle=notice*smooth(.5,.171,age),work=smooth(.156,.56,age)*smooth(3.6,3.24,age);
  const wait=smooth(3.334,3.6,age),pull=smooth(.083,.33,age)*smooth(.91,.594,age);
  // No event latch: a held toy attracts a curious look, the fading confetti
  // gives a blink, then a double take. Leave the actual exchange in charge.
  const toy=state.patrol?.toy,close=smooth(5.6,2.5,range)*smooth(.1,1.1,look.z)*(1-notice+.54*wait);
  const show=close*clamp(toy?.raise||0),pop=reduced?0:clamp(toy?.pop||0);
  const snap=close*smooth(0,.62,pop)*smooth(1,.69,pop),peek=show*(1-.82*snap);
  const phase=t%(7.43+.39*index),idle=1-notice,free=idle*(1-max(show,snap));
  const routine=reduced?0:smooth(.62,1.33,phase)*smooth(2.72,2.04,phase);
  const habit=routine*free;
  // Fade through the lifted hand, not back via the worktop. Otherwise a
  // demand midway through an idle gesture would send the elbow on a detour.
  const gesture=routine*(1-max(show,snap))*(1-smooth(.193,.327,age));
  const check=habit*(index===2?1:0),beat=index===1&&!reduced?sin(t*9.74)*free:0;
  const scan=reduced?0:smooth(4.17,4.56,phase)*smooth(5.81,5.25,phase)*(free+wait*.54)*(1-.67*near);
  const recoil=reduced?0:smooth(.025,.157,age)*smooth(.36,.184,age)*style;
  const settled=spent?1-atBag:0;
  let shift=0,stretch=0,head=0,reach=0,glance=0;
  for(const i of seq){
   const [a,b]=beats[i],away=smooth(a-.21,a+.09,age)*smooth(b+.23,b-.012,age),swing=smooth(a+.03,b-.025,age);
   const load=smooth(a-.28,a-.02,age)*smooth(a+.26,a+.017,age);
   shift+=away*swing;stretch+=away*swing*(i<2?1:.35);reach+=load;
   head+=smooth(a-.26,a+.03,age)*smooth(b+.09,b-.157,age)*smooth(a-.142,b-.147,age);
   glance+=smooth(a-.08,a+.14,age)*smooth(b+.09,b-.12,age)*(i===1||i===3?1:0);
  }
  const back=smooth(1.995,2.155,age)*smooth(2.49,2.217,age);
  const x=.009*sin(1.19*t)-.047*pull-.065*reach+.079*shift-.028*wait+.021*free*cos(.85*t)+.022*recoil;
  const lean=.079+.015*breathe-.127*startle+(.286-.097*smooth(1.98,2.19,age))*work+.169*stretch+.042*reach+.077*pull-.105*wait-.126*back;
  const turnBody=-.071-.228*pull-.176*reach+.262*shift-.074*wait+.09*free*sin(.93*t)+.084*peek;
  const focus=work*(1-.71*glance),side=index%2?1:-1;
  const yaw=mix(gaze+.031*sin(t*.91),-.416+.792*head-.14*pull,focus)+.28*atBag+.62*side*scan-.22*check+.093*snap;
  const nod=.12-.089*near+.014*breathe-.114*startle+(.506-.31*glance)*work+.033*wait+.23*atBag+.18*settled
   +.39*check+.034*beat+.112*peek-.148*snap+.042*habit;
  const tilt=bias*(idle+wait)+.022*sin(1.73*t)+.098*recoil+.032*reach-.049*shift+.064*peek-.138*snap;
  rig.body(x,-.026+.081*work+.032*stretch-.061*wait-.041*back,lean-.087*snap-.034*peek+.048*settled,turnBody,.012*breathe+.05*reach-.043*shift+.026*beat,
   yaw,nod,tilt,.008+.034*work+.017*stretch+.022*wait-.017*recoil-.014*snap);
  // The eyes lead the head to the handle. Eyebrows, jaw and smile corners
  // are separate controls so the first intake of breath can settle quickly.
  const glanceDown=smooth(.133,.225,age)*smooth(.529,.29,age),flinch=close*smooth(.51,.79,pop)*smooth(1,.84,pop);
  const blink=reduced?0:max(flinch,smooth(.082,.009,abs((t+.4)%3.67-1.014))*(1-startle),smooth(.076,.014,abs(age-.257)));
  const mouth=.62*style*startle+(.105+.065*breathe+.1*glance)*notice+.109*wait-.09*settled+.098*peek+.45*snap+.081*habit;
  u.face.value.set(clamp(mouth),blink,.065+.79*startle+.36*notice+.19*wait+.28*peek+.42*snap-.21*settled);
  u.acting.value.set(-11*glanceDown+6*side*scan+3.7*sin(2.1*t)*free+5.4*atBag,-9*glanceDown-5.7*focus-7*peek+4*snap-6*atBag-2*check,
   free*(.29+.23*near+.19*breathe+.31*habit)-.25*wait+.2*settled,side*(.19+.26*habit+.45*peek+.28*startle));
  for(const s of sides){
   hand.p.set(s*(.294+.023*index)+.013*sin(.92*t+s),.983+.002*breathe,.453+s*.046+.017*cos(t*.97+s));
   hand.r.setFromEuler(angles.set(.135,-s*.18,-s*.026));hand.grip=.066;
   // Four small routines, all released by the same pose weight: straighten
   // a scarf, cup one headphone, check a watch or wave across the counter.
   if(s>0){
    if(index===0){target.p.set(.017,1.389+.017*sin(5*t),.199);target.r.copy(collar)}
    if(index===1){
     target.p.set(.131,.11,.003).applyQuaternion(rig.head).add(rig.neck);
     target.r.copy(rig.head).multiply(cans);
    }
    if(index===3){target.p.set(.324+.04*sin(t*9),1.478,.303);target.r.copy(hello).multiply(twist.setFromAxisAngle(down,.37*sin(9*t)))}
    if(index!==2){
     approach(target,gesture,index===0?.47:.14);
     hand.p.z+=gesture*(1-gesture)*.235;
    }
   }else{
    target.p.set(-.087,1.26,.354);target.r.copy(watch);if(index===2)approach(target,gesture,.52);
   }
   // The off hand travels inward to meet the drawer, not out to the side.
   const hover=s>0?shift:head;
   target.p.set(s*(.268+.039*hover)+.018*shift,1.163+.016*s+.009*breathe+.044*hover,.432+.018*s+.063*hover);
   target.r.setFromEuler(angles.set(.094,-s*.44,-s*.27));
   approach(target,s>0&&index!==2?mix(notice,smooth(.1,.305,age),gesture):notice,.47);
   if(s>0){
    target.p.set(.236+.046*index,1.318+.094*style,.337);target.r.copy(flick);
    approach(target,max(.55*snap*idle,smooth(.031,.239,age)*smooth(.591,.326,age)),.115);
   }
   if(s<0){
    target.p.set(drawer+.294,1.075,trayZ+.024);target.r.setFromEuler(angles.set(.07,.16*pull,0));
    approach(target,smooth(.069,.316,age)*smooth(.886,.616,age),smooth(.213,.335,age)*smooth(.684,.589,age));
    hand.p.y+=.048*recoil+.126*smooth(.61,.716,age)*smooth(.922,.708,age);
    hand.p.x-=.096*smooth(.589,.709,age)*smooth(.864,.717,age);
   }
   for(let i=s>0?0:1;i<4;i+=2){
    const [a,b]=beats[i],k=smooth(a-(s>0?.304:.348),a-.012,age)*smooth(b+(i===1?.266:.31),b+.009,age);
    if(k>0){
     approach(notes[i],k,smooth(a-.131,a-.007,age)*smooth(b+.113,b-.012,age));
     hand.p.y+=k*(1-k)*.253;
     if(i===2)hand.p.z+=.31*k*(1-k);
     if(s>0)hand.r.multiply(twist.setFromAxisAngle(down,.15*k*smooth(a+.01,a-.12,age)));
    }
   }
   if(s>0){
    target.p.set(.073+.011*breathe+.063*index,1.403+.01*breathe-.044*index,.158+.04*index);target.r.copy(collar);
   }else{
    target.p.set(-.328+.021*index,1.298+.009*breathe+.067*style-.055*atBag,.28+.048*atBag);target.r.copy(open);
   }
   approach(target,wait,.14+.17*atBag);
   target.p.set(s*.237+.06,1.156+.014*breathe+.038*s,.329+.05*s);target.r.setFromEuler(angles.set(.44,-.67*s,-.3*s));
   approach(target,settled,.55);rig.arm(s,hand);
   if(s<0)u.grip.value.x=hand.grip;else u.grip.value.y=hand.grip;
  }
  rig.finish();return look.x;
 };
}

// A soft open barrel in the runner's colours. Loft the sides, welts, webbing
// and two halves of the zip from the same section so they flex together.
const bagZ=1.137;
function duffel(parent,map,light){
 const g=new Cut(),joints=[M(),M()],mat=material(map,'bag',joints,light);
 const mustard=0xffc212,orange=0xf9910b,leather=0x763606,lining=0x342623;
 // Height, radius, sewn edge. The bag is hollow, including the end gussets.
 const section=[[-.14,0],[-.14,.083],[-.128,.119],[-.105,.142],[-.059,.153],[.001,.156],[.054,.15],[.091,.132],[.119,.111],[.13,.096]];
 function cloth(x,s,j,pad=0){
  const [h,d]=section[j],end=smooth(.215,.29,abs(x)),strap=smooth(.045,.014,abs(abs(x)-.154));
  const fold=.0031*sin(58*x+1.61*j+s)+.0023*cos(96*x-1.19*j)+.0012*sin(26*x+3.31*j);
  const r=pad+fold-.0045*strap-.028*end;
  return [x,max(-.14,h+(r+.0035*sin(x*22))*h/.14),s*(d+r*d/.155)*(1-(j>6?.79*(j-6)/3:0)*end)];
 }
 function strip(x,y,s,j,pad,c){
  const a=cloth(x,s,j,pad),b=cloth(y,s,j,pad),d=cloth(x,s,j+1,pad),e=cloth(y,s,j+1,pad);
  g.quad(s>0?[a,b,e,d]:[b,a,d,e],c,null,-1);
 }
 for(const s of sides){
  for(let i=0;i<36;i++)for(let j=0;j<9;j++){
   const x=(i-18)*.016,y=x+.016;
   const col=j<2?leather:abs(x)>.25?orange:mustard;
   strip(x,y,s,j,0,new T.Color(col).multiplyScalar(.89+.11*sin(i*.7+j*1.03)+.059*cos(j*2+i*3.7)+.05*s));
   if(j>=3)strip(x,y,s,j,-.007,lining);
  }
  for(const dir of sides){
   const mid=.154*dir;
   for(let j=0;j<7;j++){
    strip(mid-.021,mid+.021,s,j,.006,ink);
    for(const t of sides)strip(mid+.016*t-.001,mid+.016*t+.001,s,j,.008,0x907754);
   }
   const seam=section.map((_,j)=>cloth(.252*dir,s,j,.003));g.path(seam,.0037,leather,5,-1);
   g.box(mid,.065,s*.149,.047,.048,.015,ink);g.box(mid,.079,s*.159,.039,.005,.006,brass);
   g.box(mid,.057,s*.158,.035,.003,.006,0x755835);
   // Bound end and a gusseted exterior pocket.
   for(let j=0;j<9;j++){
    const a=cloth(dir*.288,s,j),b=cloth(dir*.288,s,j+1);
    g.quad([a,b,[b[0],b[1],0],[a[0],a[1],0]],orange,null,-1);
   }
  }
  g.ball(s*.282,-.031,0,.023,.079,.118,orange,0,16,9);
  g.box(s*.301,.014,0,.011,.012,.165,ink);g.box(s*.31,.004,.049,.008,.033,.015,brass);
  g.path([[s*.28,.058,-.045],[s*.318,.072,-.025],[s*.318,.072,.025],[s*.28,.058,.045]],.009,ink);
  // Keep the side handles folded outside the mouth until the zip comes up.
  const handle=(i,d)=>{const a=i*PI/24;return [-.154*cos(a),.077+.094*sin(a)**.79+d,s*(.144-.014*sin(a))]};
  for(let j=0;j<24;j++){
   g.quad([handle(j,-.013),handle(j+1,-.013),handle(j+1,.013),handle(j,.013)],ink,null,-2);
   g.rod(handle(j,.009),handle(j+1,.009),.00135,0x926b39,5,.00135,-2,false);
   if(j>=9&&j<15)g.rod(handle(j,0),handle(j+1,0),.015,0x34383c,8,.015,-2,false);
  }
  for(let j=0;j<42;j++){
   const pt=(j,pad)=>cloth(.288*(j/21-1),s,9,pad);
   g.rod(pt(j,0),pt(j+1,0),.009,ink,6,.009,-1,false);
   g.rod(pt(j,.007),pt(j+.59,.007),.004,brass,5,.004,-1,false);
  }
 }
 // Dark lining on the floor, then the same orange, crossed seven as kitbag.
 g.box(0,-.106,0,.56,.021,.25,lining);
 for(const [z,r,c] of [[.157,.079,leather],[.162,.074,brass],[.167,.069,ink]])g.rod([0,-.008,z-.005],[0,-.008,z],r,c,32);
 g.box(0,.028,.171,.083,.018,.008,orange,.18);g.at(-.003,-.012,.171,turn(0,0,-.53),()=>g.box(0,0,0,.021,.088,.009,orange,.18));
 g.box(-.005,-.009,.174,.047,.009,.007,orange,.18);
 g.bone=1;g.box(0,0,0,.034,.015,.026,brass);g.box(.019,.005,.015,.014,.011,.052,ink);g.box(.019,.005,.041,.015,.012,.014,orange);
 const bag=g.mesh(parent,'Yellow duffel • 7',mat,[0,.04,0,.452]);bag.visible=false;
 return (at,packed,x,reduced)=>{
  const zip=smooth(1.544,1.758,packed),slider=mix(-.28,.28,zip);
  mat.uniforms.fasten.value=mix(-.313,.34,zip);joints[1].makeTranslation(slider,.151-.023*smooth(.212,.28,abs(slider)),.006);
  bag.visible=at>.003;
  // First clear the lip vertically, then swing in. In reverse this keeps
  // the departing bag in front of, rather than passing through, the wood.
  const high=smooth(.01,.63,at),inward=smooth(.57,1,at),sway=reduced?0:sin(PI*inward);
  bag.position.set(x+.092*(1-inward),.61+.531*high+.041*sway,1.345-(1.345-bagZ)*inward);
  bag.rotation.z=-.096*(1-inward)+.047*sway;bag.scale.set(1,1,.124+.876*inward);
  bag.updateMatrix();return bag;
 };
}

// Four separate short moves, nearest first. No independent particles, count
// or award. On release, uncommitted paper comes back down to its own place;
// a packet already through the mouth stays in the bag, including on resume.
const order=[0,2,1,3];
function pack(m,note,i,clock,at,bag,reduced){
 const n=order[i],f=clamp((clock-.128-.347*n)/.372);
 if(f===0)return m.makeRotationFromQuaternion(note.r).setPosition(note.p);
 // As the bag leaves, the transition narrows to the instant of deposit.
 // At rest the interrupted frame is stable: no hanging paper or duplicates.
 const width=.26*at,phase=at>0?mix(smooth(.81-width,.81+width,f),f,smooth(0,.84,at)):Number(f>=.81);
 const x=n%2?-.109:.109,y=n<2?-.065:-.006;
 if(phase===1){
  if(!bag.visible)return m.makeScale(0,0,0);
  return m.makeTranslation(x,y,0).premultiply(bag.matrix);
 }
 const fly=smooth(.066,.755,phase),lift=smooth(0,.46,phase),drop=smooth(.61,1,phase);
 const arc=sin(PI*phase),roll=reduced?0:arc*(i%2?-.34:.29);
 // Centre over the open seam before dropping vertically past the handles.
 // The actual packets remain inside, two to a layer, until pickup.
 note.p.x=mix(note.p.x,bag.position.x+x,fly);note.p.z=mix(note.p.z,bag.position.z,fly);
 note.p.y=mix(note.p.y+lift*((reduced?.389:.429)+.027*(i%2)),bag.position.y+y,drop);
 note.r.setFromEuler(angles.set(arc*(reduced?.16:.58),beats[i][4]*(1-fly)+arc*.16,roll+drop*bag.rotation.z));
 m.makeRotationFromQuaternion(note.r).setPosition(note.p);
 // Compress depth along with the bag on a quick release against the lip.
 const depth=mix(1,bag.scale.z,fly),e=m.elements;e[2]*=depth;e[6]*=depth;e[10]*=depth;
 return m;
}

// Project a little soft contact onto the counter. The footprints follow the
// actual palette, including the last push; no scene lights or shadow maps.
function contacts(parent,joints){
 const g=new Cut();
 for(let i=0;i<joints.length;i++){
  g.bone=i;const w=i===0?.73:i===1?.65:i===6?.78:i>6?.142:.287,h=i===0?.56:i===1?.455:i===6?.421:i>6?.214:.166;
  g.panel(i===0?tillX:0,i===0?trayZ:0,0,w,h,white,[0,0,2048,2048]);
 }
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{joint:{value:joints}},
  vertexShader:`attribute vec4 bone;uniform mat4 joint[${joints.length}];varying vec2 local;varying float opacity;
   void main(){int i=int(bone.x);mat4 m=joint[i];local=uv*2.-1.;
    vec2 axis=m[0].xz;float h=i<2?0.:max(0.,m[3].y-1.03);
    opacity=i>6?.34*(1.-smoothstep(.978,1.16,m[3].y)):i==6?.45*clamp((1.324-m[3].z)*6.,0.,1.):.56/(1.+18.*h);
    vec2 p=m[3].xz+mat2(axis,vec2(-axis.y,axis.x))*position.xy;
    p.y=clamp(p.y,.281,1.319);gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,1.002,p.y,1.);
   }`,fragmentShader:`varying vec2 local;varying float opacity;
   void main(){float d=length(max(abs(local)-vec2(.54,.41),0.));
    gl_FragColor=vec4(.018,.005,.003,opacity*(1.-smoothstep(.05,.47,d)));
    #include <colorspace_fragment>
   }`});
 mat.forceSinglePass=true;g.mesh(parent,'Checkout • contacts',mat,[0,1,.8,1.62]);
}

export function cashier(root,ctx,index){
 const station=new T.Group();station.name=staff[index].shop+' • checkout';station.position.z=origin;root.add(station);
 const map=print(ctx),light={value:new T.Vector2()},joints=Array.from({length:7},M);
 const shadows=joints.slice(),pose=performer(station,map,ctx,index,light,shadows),moveBag=duffel(station,map,light);
 const g=new Cut();register(g,index);banknotes(g);
 g.mesh(station,'Till • drawer and four packets',material(map,'till',joints,light),[0,1.22,.751,1.38]);contacts(station,shadows);
 const notes=beats.map(prop),grip=v(),next=v();
 function update(state,store){
  const stage=store.stage,idle=stage==='idle',empty=stage==='empty',spent=stage==='spent';
  const age=idle?0:empty?3.6*clamp(store.emptied||0):3.6;
  const packed=idle||empty?0:spent?1.8:1.8*clamp(store.bagged||0);
  const at=idle||empty?0:clamp(store.atBag??(stage==='bagging'?1:0));
  const pull=smooth(.32,.631,age),drawer=tillX+travel*pull;
  light.value.set(state.night||0,store.alarm?(state.reduced?.34:.44+.31*sin((state.time||0)*6.4)):0);
  joints[1].makeTranslation(drawer,0,trayZ);
  for(let i=0;i<4;i++)transfer(notes[i],i,age,drawer,state.reduced);
  const playerX=pose(state,age,notes,drawer,at,spent);
  const bag=moveBag(at,packed,.811+clamp(playerX*.071,-.04,.081),state.reduced);
  if(bag.visible)joints[6].copy(bag.matrix);else joints[6].makeScale(0,0,0);
  for(let i=0;i<4;i++)pack(joints[i+2],notes[i],i,packed,at,bag,state.reduced);
  // The player's wrist and each bundle share one animated target. Ease the
  // hand back to the next pickup, then follow the zip across the opening.
  if(at>.001){
   const now=clamp((packed-.128)/.347,0,3.9999),n=Math.floor(now),f=now-n;
   grip.setFromMatrixPosition(joints[order.indexOf(n)+2]);
   if(n<3){
    next.setFromMatrixPosition(joints[order.indexOf(n+1)+2]);
    const t=smooth(.66,.995,f);grip.lerp(next,t);grip.y+=sin(t*PI)*.045;
   }else{
    next.set(bag.position.x+mix(-.28,.28,smooth(1.544,1.758,packed)),bag.position.y+.162,bag.position.z);
    grip.lerp(next,smooth(1.43,1.54,packed));
   }
   grip.z+=.119;grip.y+=.051;return station.localToWorld(grip);
  }
 }
 update({reduced:true},{stage:'idle'});
 return update;
}
