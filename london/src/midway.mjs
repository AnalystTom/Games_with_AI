// The arcade counter at the end of a British seaside pier: pearlescent
// enamel, tangerine vinyl, spinning prize lights and a handful of paper stars.
// Both views share the same toy, pose clock and point of emission.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {clamp} from './city.mjs';
import {tokens,coinY} from './arcade.mjs';
const {sin,cos,PI,abs,sqrt,min,max}=Math,TAU=PI*2,V=T.Vector3;
const easing=x=>x*x*(3-2*x),mix=(a,b,t)=>a+(b-a)*t;
const wrist=new V(),elbow=new V(),line=new V(),pole=new V();
// Keep the upper arm and sleeve at their rest lengths through the draw,
// the little overshoot, the relaxed walking pose and the return to the hip.
export function liftToy(actor,p,reach,time){
 const a=p.toy;if(!a?.raise||p.packing>.13||p.poseAge!=null||a.busy)return;
 const b=actor.joints,w=easing(a.raise),q=sin(w*PI),pop=sin(PI*a.pop)*a.pop;
 const root=b[13].position,swing=clamp((p.speed-1.5)/5.2),stride=sin(actor.phase*TAU);
 const lift=clamp(a.pitch,-.49,.79)*.31+.045*sin(PI*a.raise*1.36)+.056*pop;
 const aim=clamp(a.yaw,-1,1);
 wrist.set(-.21-.078*q-.154*aim-.044*swing,1.352+lift-.125*swing+.007*sin(time*3.9)+.043*swing*stride,
  .49-.064*pop-.061*abs(aim)-.11*swing-.19*q);
 wrist.y+=.69*(root.y-1.445);wrist.z+=root.z;
 wrist.lerp(b[15].position,1-w);
 line.subVectors(wrist,root);const d=clamp(line.length(),.14,.55),u=(.284**2-.268**2+d*d)/(2*d);
 line.normalize();wrist.copy(root).addScaledVector(line,d);
 pole.set(-.62,-1,-.54);pole.addScaledVector(line,-pole.dot(line)).normalize();
 elbow.copy(root).addScaledVector(line,u).addScaledVector(pole,sqrt(max(0,.284**2-u*u))).lerp(b[14].position,1-w);
 reach(b,13,wrist.x,wrist.y,wrist.z,elbow.x,elbow.y,elbow.z);
 // Tuck the open fingers inside the modelled glove for the duration of
 // this pose. The normal hand returns before a bag, wave or signature.
 b[15].scale.setScalar(1-.78*clamp(a.raise*3));
 b[15].rotation.set(mix(b[15].rotation.x,-1.38-lift,w),-.063-.3*w*aim,-.09*w);
 b[3].rotation.x-=.104*w*a.pitch;b[3].rotation.y-=.47*w*aim;
}
const pearl=0xfff0c2,brass=0xffad43,ink=0x162338,navy=0x2c3c5c,black=0x0b1727;
const skins=[{base:0xff5121,lip:0x197e9b,lamp:0x6afaff,centre:0xffd543},
 {base:0xf44890,lip:0x633aa8,lamp:0x76ffb9,centre:0xfeaadf}];
// Batch every rigid piece once. The spin and the cuff are the only separate
// draws; the prismatic highlights come from the same street as the traffic.
class Parts{
 pieces=[];
 add(g,hex,x,y,z,shine=.35,light=0){
  if(g.index)g=g.toNonIndexed();g.deleteAttribute('uv');g.translate(x,y,z);
  const n=g.attributes.position.count,col=new T.Color(hex),rgb=new Float32Array(n*3),style=new Float32Array(n*2);
  for(let i=0;i<n;i++){col.toArray(rgb,i*3);style[2*i]=shine;style[2*i+1]=light}
  g.setAttribute('color',new T.BufferAttribute(rgb,3));g.setAttribute('finish',new T.BufferAttribute(style,2));this.pieces.push(g);
 }
 oval(col,x,y,z,w,h,d,shine,light){this.add(new T.SphereGeometry(1,20,13).scale(w,h,d),col,x,y,z,shine,light)}
 pill(col,x,y,z,w,h,d,r,tilt=0,shine,light){this.add(new RoundedBoxGeometry(w,h,d,2,r).rotateX(tilt),col,x,y,z,shine,light)}
 hoop(col,z,r,thick,light=0,y=0,x=0){this.add(new T.TorusGeometry(r,thick,8,36),col,x,y,z,.68,light)}
 charm(col,x,y,z,r,light){
  const shape=new T.Shape();
  for(let j=0;j<=10;j++){const a=j*PI/5,h=r*(j%2?.486:1);shape[j?'lineTo':'moveTo'](h*sin(a),h*cos(a))}
  this.add(new T.ExtrudeGeometry(shape,{depth:.004,bevelThickness:.001,bevelSize:.001,bevelSegments:2}),col,x,y,z,.62,light);
 }
 mount(parent,mat,name){const m=new T.Mesh(mergeGeometries(this.pieces),mat);parent.add(m);m.name=name;return m}
}
function vinyl(ctx){
 const sky=ctx.tex('trafficReflections');sky.wrapS=T.RepeatWrapping;
 return new T.ShaderMaterial({vertexColors:true,uniforms:{city:{value:sky},night:ctx.u.night,pop:{value:0}},
  vertexShader:`attribute vec2 finish;varying vec2 surface;varying vec3 dye,n,p;
   void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;n=mat3(modelMatrix)*normal;
    dye=color;surface=finish;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float night,pop;uniform sampler2D city;varying vec2 surface;varying vec3 dye,n,p;
   void main(){vec3 N=normalize(n),V=normalize(cameraPosition-p),R=reflect(-V,N);
    float rim=pow(1.-max(0.,dot(N,V)),3.0),key=.48+.52*dot(N,normalize(vec3(.2,.8,.43)));
    vec3 env=texture2D(city,vec2(.5+atan(R.z,R.x)*.15915,.52+.44*R.y)).rgb;
    float band=smoothstep(.36,.42,R.y)*(1.-smoothstep(.43,.51,R.y));
    float gleam=pow(max(0.,dot(R,normalize(vec3(.44,.78,.36)))),91.);
    vec3 enamel=dye*(.19+.34*max(N.y,0.)+.84*key*key)*(1.-.27*night);
    enamel+=surface.x*((.16+rim)*env+band*vec3(.28,.38,.52)+gleam*1.38+rim*vec3(.29,.41,.58));
    enamel+=surface.y*dye*(1.4+pop*1.54)+vec3(.025,.185,.29)*pop*max(0.,N.y);
    gl_FragColor=vec4(enamel,1.);
    #include <colorspace_fragment>
   }`});
}
function prize(rig,mat,k){
 const {base,lip,lamp,centre}=skins[k],g=new T.Group(),b=new Parts(),moving=new Parts();rig.add(g);
 // Moulded shell, translucent prize globe, foil inset and edge binding.
 b.pill(lip,0,-.037,.004,.064,.19,.083,.021,.22);
 b.pill(brass,0,-.063,-.017,.079,.024,.092,.01,.22,.81);
 b.oval(ink,0,0,.085,.082,.084,.155,.58);
 b.oval(base,0,.001,.053,.086,.091,.134,.68);
 b.oval(pearl,0,.006,.112,.079,.079,.132,.76);
 b.pill(brass,0,.083,.078,.056,.021,.122,.01,.059,.77);
 b.pill(ink,0,.09,.078,.05,.015,.116,.007,.059,.16);
 for(let i=0;i<4;i++)b.pill(i===3?centre:lamp,0,.101-.0013*i,.047+.021*i,.032,.006,.012,.003,0,.67,.84);
 if(!k){
  b.oval(lip,0,.077,-.006,.031,.027,.037,.72);
  b.oval(brass,0,.091,-.006,.026,.022,.031,.86);
  b.oval(lamp,0,.104,-.009,.02,.019,.024,.79,.64);
 }
 for(const s of [-1,1]){
  b.oval(lip,s*.076,0,.087,.012,.043,.088,.73);
  b.oval(brass,s*.086,0,.045,.006,.032,.032,.86);
  b.oval(ink,s*.091,0,.045,.004,.026,.026);
  for(let i=0;i<3;i++)b.pill(lamp,.087*s,.004,.097+i*.018,.004,.035,.008,.002,-.39,.5,.81);
  b.add(new T.TorusGeometry(.021,.003,6,24).rotateY(PI/2),lamp,s*.094,0,.045,.81,1.36);
  b.pill(lip,.064*s,.047,-.007,.017,.044,.099,.008,.395,.65);
  b.pill(brass,.064*s,.065,-.002,.015,.011,.102,.005,.395,.8);
  b.pill(lamp,.064*s,.044,-.057,.012,.039,.008,.005,.395,.5,.53);
 }
 b.hoop(ink,-.047,.058,.011);b.hoop(brass,-.053,.053,.005);
 b.oval(lip,0,0,-.049,.053,.053,.027,.86);b.hoop(lamp,-.065,.041,.0026,1.46);
 b.charm(centre,0,0,-.079,.034,.68);
 b.hoop(lip,.177,.067,.012);b.hoop(brass,.19,.062,.006);
 b.hoop(lamp,.203,.057,.005,1.53);
 if(k){
  b.oval(lamp,0,0,.236,.051,.051,.066,.9,.37);
  for(let j=0;j<7;j++){
   const a=TAU*j/7,x=.061*cos(a),y=.061*sin(a);
   moving.hoop(base,.304,.029,.008,0,y,x);moving.hoop(lamp,.305,.020,.0025,1.14,y,x);
  }
  moving.hoop(brass,.302,.033,.005);moving.hoop(centre,.303,.027,.003,1.53);
  b.oval(brass,0,.072,.014,.047,.018,.053,.69);
  b.oval(centre,0,.096,.014,.037,.037,.038,1,.25);
 }else{
  b.oval(lamp,0,0,.241,.044,.044,.069,.91,.52);
  for(let j=0;j<5;j++){
   const q=TAU*j/5,x=.063*cos(q),y=.063*sin(q);
   moving.add(new T.BoxGeometry(.012,.024,.085).rotateZ(q),lip,x,y,.245,.64);
   moving.oval(brass,x,y,.245,.012,.012,.035,.78);
  }
  moving.hoop(base,.292,.064,.012);moving.hoop(brass,.301,.061,.005);moving.hoop(lamp,.304,.051,.004,1.83);
  moving.hoop(lamp,.248,.047,.003,.78);
 }
 b.mount(g,mat,k?'Bubble Rush • sorbet':'Starburst • tangerine');
 const rotor=moving.mount(g,mat,'Prize lights');return {g,rotor};
}
function gloves(rig,mat){
 const b=new Parts(),sleeve=new Parts();
 b.oval(ink,-.009,-.102,-.009,.051,.057,.067,.16);
 b.oval(navy,-.037,-.103,-.004,.031,.049,.055,.24);
 for(let j=0;j<4;j++){
  const f=1-j*.054;
  b.pill(ink,.001,-.072-j*.023,.041,.089*f,.029,.035,.014,0,.19);
  b.oval(navy,.033*f,-.071-j*.023,.033,.021,.015,.023,.19);
  b.oval(0x32425c,-.037*f,-.073-j*.023,.033,.023,.015,.023,.19);
 }
 b.oval(navy,.03,-.098,-.035,.028,.044,.034,.16);
 b.pill(black,-.007,-.126,-.062,.107,.094,.091,.029,-.18,.14);
 b.pill(brass,-.007,-.126,-.083,.11,.096,.012,.006,-.18,.83);
 sleeve.pill(ink,-.064,-.218,-.228,.143,.146,.361,.052,-.52,.14);
 sleeve.pill(navy,-.029,-.161,-.113,.127,.131,.104,.039,-.52,.17);
 for(let j=0;j<4;j++)sleeve.pill(j===2?brass:ink,-.029,-.154-.008*j,-.106-.014*j,.13,.13,.011,.005,-.52,.17);
 b.mount(rig,mat,'Arcade glove');return sleeve.mount(rig,mat,'Ribbed cuff');
}
function prizeToken(root,mat){
 const b=new Parts();b.add(new T.CylinderGeometry(.462,.462,.08,48).rotateX(PI/2),brass,0,0,0,.81,.38);
 b.hoop(0xffda76,.049,.418,.035,.69);b.hoop(0xff8b21,.042,.352,.018,.41);
 b.oval(0x412458,0,0,.036,.335,.335,.028,.5);
 for(let j=0;j<18;j++)b.oval(pearl,.397*cos(j*TAU/18),.397*sin(j*TAU/18),.012,.012,.052,.012,.64,.42);
 b.pill(0xffef8d,0,.178,.071,.316,.084,.024,.008,0,.61,1.14);
 b.add(new T.BoxGeometry(.096,.42,.029).rotateZ(-.51),0xffef8d,.008,-.029,.074,.61,1.14);
 b.pill(0xffef8d,.015,-.019,.075,.193,.045,.021,.007,0,.61,.9);
 return b.mount(root,mat,'Gold 7');
}
// One small RGBA atlas on camera-facing cards. Only the changing centres,
// sizes and spins are uploaded; replaying a clock value repeats the burst.
function sheet(){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
 const c=canvas.getContext('2d');c.translate(64,64);
 function disc(r,fill){c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle=fill;c.fill()}
 function glow(stops){const g=c.createRadialGradient(0,0,0,0,0,63);stops.forEach(([v,col])=>g.addColorStop(v,col));disc(63,g)}
 glow([[0,'#fff'],[.16,'#ffffffe6'],[.47,'#ffffff48'],[1,'#ffffff00']]);
 c.translate(128,0);c.fillStyle='white';c.beginPath();
 for(let j=0;j<=10;j++){const r=j%2?24:60;c.lineTo(r*sin(j*PI/5),r*cos(j*PI/5))}c.fill();
 c.translate(128,0);glow([[0,'#98d8f10d'],[.64,'#71c8ff28'],[.84,'#fcb9fe56'],[.9,'#88f4ffc6'],[.93,'#ffffffef'],[.96,'#8d80ff6a'],[.98,'#ffffff00']]);
 for(const [col,w,r,a,h] of [['#ffffffed',7,48,3.58,4.45],['#9affdd',4,49,4.64,4.88],['#ffaaed',5,51,.34,1.85],['#ffffffed',3,53,1.99,2.57]]){
  c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.arc(0,0,r,a,h);c.stroke();
 }
 c.translate(-22,-28);disc(6,'#fff');c.translate(150,28);
 c.fillStyle='white';c.fillRect(-9,-55,18,110);c.fillRect(-55,-9,110,18);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
}
function carnival(parent){
 const geom=new T.InstancedBufferGeometry(),base=new T.PlaneGeometry(1,1);
 geom.index=base.index;geom.setAttribute('position',base.attributes.position);geom.setAttribute('uv',base.attributes.uv);
 const attr=(k,n)=>{const x=new T.InstancedBufferAttribute(new Float32Array(n*480),n).setUsage(T.DynamicDrawUsage);geom.setAttribute(k,x);return x};
 const centre=attr('centre',4),tint=attr('tint',4),fx=attr('fx',2);
 const mat=new T.ShaderMaterial({uniforms:{sheet:{value:sheet()}},depthWrite:false,transparent:true,
 vertexShader:`attribute vec4 centre,tint;attribute vec2 fx;varying vec2 st;varying vec4 dye;
 void main(){float a=cos(fx.y),b=sin(fx.y);vec4 eye=modelViewMatrix*vec4(centre.xyz,1.);
  eye.xy+=centre.w*mat2(a,b,-b,a)*position.xy;gl_Position=projectionMatrix*eye;
  st=vec2((fx.x+.016+.968*uv.x)*.25,uv.y);dye=tint;}`,
 fragmentShader:`uniform sampler2D sheet;varying vec2 st;varying vec4 dye;
 void main(){gl_FragColor=texture2D(sheet,st)*dye;
  #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(geom,mat);mesh.frustumCulled=false;mesh.name='Fairground • paper stars and bubbles';mesh.renderOrder=8;parent.add(mesh);
 const col=new T.Color(),v=new V();let n=0;
 function card(p,size,shape,colour,alpha=1,spin=0,dx=0,dy=0,dz=0){
  if(n>=480||size<.0005||alpha<=0)return;
  col.set(colour);centre.setXYZW(n,p.x+dx,p.y+dy,p.z+dz,size);fx.setXY(n,shape,spin);
  tint.setXYZW(n++,col.r*1.69,col.g*1.69,col.b*1.69,alpha);
 }
 const paper=[0xffdf40,0xf85b64,0x68eeff,0xffa5ec,0x8bff61,0xfffcde];
 return (a,time,reduced)=>{
  n=0;
  if(a.tip&&a.raise>.67&&!reduced)card(a.tip,.106+.125*a.pop,0,skins[a.kind].lamp,.26+.36*a.pop);
  for(const s of a.shots){
   const age=time-s.at,u=clamp(age/s.travel),t=age-s.travel,bubble=s.kind;
   const scale=(s.token>=0?1.68:1)*(reduced?.54:1);
   for(let j=0;j<(reduced?3:14);j++){
    const x=(age-j*.011)/s.travel;if(x<0||x>1)continue;
    const k=1-j/15;v.lerpVectors(s.from,s.to,x);v.y+=sin(PI*x)*(bubble?.27:.14);
    const r=sin(x*PI)*(bubble?.25:.122),theta=x*14.5+s.id;
    v.x+=r*cos(theta);v.y+=r*sin(theta);v.z+=r*sin(theta+2.03);
    card(v,(bubble?.269:.38)*k,bubble?2:0,bubble?0xffffff:0x52f5ff,.87*k,age*4+j*.4);
    if(!bubble&&j%3===0)card(v,.179*k,1,paper[(s.id+j)%6],k,age*14+j);
   }
   if(u<1)continue;
   if(!reduced)card(s.to,scale*(.57+t*2.3),0,skins[bubble].lamp,.67*clamp(1-t*4.1));
   for(let j=0;j<(reduced?8:32);j++){
    const h=(j*73%37)/37,q=j*2.3999+s.id*4.72,life=t/(.524+h*.676);
    if(life>=1)continue;
    const r=scale*(.19+.83*h)*(1-(1-life)**3),rise=bubble?.52*t:.45*t-1.45*t*t;
    const sz=(bubble?.14+.16*h:j%4?.051+.07*h:.145)*scale*(1-life**3);
    card(s.to,sz,bubble&&j%3?2:j%4?1:3,bubble?0xffffff:paper[j%6],clamp(3-3*life),q+t*(bubble?.68:6),
     sin(q)*r,cos(q)*r+rise,r*sin(j*7.49));
   }
  }
  mesh.visible=n>0;geom.instanceCount=n;
  if(n)centre.needsUpdate=tint.needsUpdate=fx.needsUpdate=true;
 };
}
export function midway(scene,ctx){
 const root=new T.Group(),rig=new T.Group();root.name='London • penny arcade';scene.add(root);root.add(rig);
 const mat=vinyl(ctx),pieces=[0,1].map(i=>prize(rig,mat,i)),cuff=gloves(rig,mat);
 const spray=carnival(root),medal=prizeToken(root,mat),coins=[medal];
 const offset=new V(),rotate=new T.Euler(0,0,0,'YXZ'),turn=new T.Quaternion(),tip=new V();
 return (state,actor)=>{
  const {camera,player:p,patrol:c,time,reduced,photo}=state,a=c?.toy;
  root.visible=!!a&&!photo&&c.phase!=='busted'&&(a.raise>0||a.shots.length>0);
  if(!root.visible)return;
  const fp=!p.visible,w=easing(a.raise),k=a.kind,lower=1-w,spin=reduced?0:a.pop;
  rig.visible=!!w&&p.poseAge==null&&!a.busy&&p.packing<.13;
  if(rig.visible){
   const bob=reduced?0:sin(state.step*.57)*clamp(p.speed*.23);
   const pop=sin(spin*PI)*spin,drop=sin(w*PI),lean=(reduced?0:sin(2.45*time)*.011);
   const grip=fp?.77:.922*actor.mesh.scale.y;
   rig.scale.setScalar(grip*clamp(a.raise*3));cuff.visible=fp;
   if(fp){
    const mobile=clamp((1.2-camera.aspect)*1.33),z=-.403-.037*mobile+.071*pop;
    offset.set(.224-.102*mobile+.013*bob,-.174-.058*mobile-.42*lower+.008*bob+lean*.4,z);
    rig.position.copy(camera.position).add(offset.applyQuaternion(camera.quaternion));
    rotate.set(.036-.27*pop+.87*lower,PI+.253-.123*mobile,-.088+lean-.46*drop+.043*bob,'YXZ');
    rig.quaternion.copy(camera.quaternion).multiply(turn.setFromEuler(rotate));
   }else{
    offset.copy(actor.joints[15].position);
    rig.position.copy(actor.mesh.localToWorld(offset));
    const tilt=.073+lower*.95-clamp(a.pitch,-.49,.79)-.21*pop+.22*clamp((p.speed-2)/4);
    rotate.set(tilt,-clamp(a.yaw,-.9,.9),.11-.37*drop+lean,'YXZ');
    rig.quaternion.copy(actor.mesh.quaternion).multiply(turn.setFromEuler(rotate));
    rig.position.add(offset.set(.007,.12,.063).applyQuaternion(rig.quaternion).multiplyScalar(rig.scale.x));
   }
   pieces.forEach(({g,rotor},i)=>{
    g.visible=k===i;if(g.visible)rotor.rotation.z=(reduced?0:time*(k?.83:-.65)+a.serial*2.51-2.51*spin**2);
   });
   a.tip=rig.localToWorld(tip.set(0,0,.323));
  }else a.tip=null;
  mat.uniforms.pop.value=spin;
  let count=0;
  if(a.out&&a.raise>.55&&c.inside<0&&!a.busy)for(const [i,[x,z]] of tokens.entries()){
   const dist=Math.hypot(p.x-x,p.z-z);if(dist>30||a.cleared.has(i))continue;
   const coin=coins[count]??(coins[count]=medal.clone());count++;
   if(!coin.parent)root.add(coin);
   coin.visible=true;coin.position.set(x,coinY(i,time,ctx.district),z);coin.quaternion.copy(camera.quaternion);
   coin.rotateY(reduced?0:.58*sin(time*2.81+i));coin.scale.setScalar(clamp(30-dist)*w);
  }
  for(let i=count;i<coins.length;i++)coins[i].visible=false;
  spray(a,time,reduced);
 };
}
