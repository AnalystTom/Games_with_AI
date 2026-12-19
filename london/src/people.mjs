// London / people. Metres, Y up, local +Z forward (heading conversion at the root).
// CC0 MakeHuman derivatives, credits and rebuild: tools/people-credits.md.
import * as T from 'three';
import {luggage,accessories} from './wardrobe.mjs';

const {sin,cos,sqrt,PI,min,max,abs}=Math, TAU=2*PI;
const clamp=(x,a=0,b=1)=>min(b,max(a,x));
const mix=(a,b,t)=>a+(b-a)*t;
function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const V=T.Vector3, Q=T.Quaternion;
const H=.970,K=.530,A=.090,S=1.445,E=1.161,F=.893, L=.440;
const rest=[new V(0,H,0),new V(0,1.093,0),new V(0,1.305,0),new V(0,1.549,.021)];
for(const s of [1,-1])for(const [x,y] of [[.106,H],[.106,K],[.106,A],[.198,S],[.198,E],[.198,F]])rest.push(new V(x*s,y,0));

// The same indexed clothing, hair, heads, etc. can be mixed without material
// groups. Unpack straight into a single interleaved-outfit draw per person.
function library(buffer){
  const view=new DataView(buffer), header=view.getUint32(0,true);
  const index=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,header)));
  const bytes=new Uint8Array(buffer);
  function parts(style,level){
    const l=''+level, h=style.face;
    const list=[style.look+l,h+l,style.hands+l,style.shoes+l,style.hair+l];
    if(style.extra)list.push(style.extra+l);
    if(!level&&style.curls)list.push('afro010');
    if(level<2)list.push(h+'eye'+l,h+'brow'+l);
    return list.map(k=>index[k]);
  }
  function assemble(style,level){
    const pieces=parts(style,level),n=pieces.reduce((v,p)=>v+p[0],0);
    const xyz=new Float32Array(n*3), nor=new Int8Array(n*3), uv=new Uint16Array(n*2);
    const color=new Uint8Array(n*3), bones=new Uint8Array(n*4), weights=new Uint8Array(n*4);
    const elements=new Uint16Array(pieces.reduce((v,p)=>v+p[1]*3,0));
    const colors=style.palette.map(c=>new T.Color(c).toArray());
    let start=0,cursor=0;
    for(const [count,tris,offset] of pieces){
      let p=4+header+offset;
      for(let i=start;i<start+count;i++,p+=22){
        const light=bytes[p+14]/200, tint=colors[bytes[p+13]];
        for(let j=0;j<3;j++){
          xyz[3*i+j]=view.getInt16(p+j*2,true)/16000;
          nor[3*i+j]=bytes[p+10+j];
          color[3*i+j]=min(255,Math.round(tint[j]*light*255));
        }
        uv[2*i]=view.getUint16(p+6,true);uv[2*i+1]=view.getUint16(p+8,true);
        for(let j=0;j<4;j++)bones[4*i+j]=bytes[p+15+j];
        weights[4*i]=bytes[p+19];weights[4*i+1]=bytes[p+20];weights[4*i+2]=bytes[p+21];
        weights[4*i+3]=255-bytes[p+19]-bytes[p+20]-bytes[p+21];
      }
      const faces=new Uint16Array(buffer,p,tris*3);
      for(let i=0;i<faces.length;i++)elements[cursor++]=start+faces[i];
      start+=count;
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(xyz,3));
    g.setAttribute('normal',new T.BufferAttribute(nor,3,true));
    g.setAttribute('uv',new T.BufferAttribute(uv,2,true));
    g.setAttribute('color',new T.BufferAttribute(color,3,true));
    g.setAttribute('skinIndex',new T.BufferAttribute(bones,4));
    g.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true));
    g.setIndex(new T.BufferAttribute(elements,1));
    return g;
  }
  return {assemble,cost:(style,level)=>parts(style,level).reduce((s,p)=>s+p[1],0)};
}

// Keep silhouette, complexion and hair independent of coat colour. The list
// deliberately alternates ages, cuts, heights and weights, not every other sex.
const casting=[
// face, haircut, outfit, top, trousers, hair colour, skin tint, height, width, shoes
  [3,'ponytail01',1,0xb26642,0x323448,0x785448,0xffeee7,.948,.94,5],
  [0,'short04',2,0x202d45,0x435474,0xc69771,0xffeee5,1.022,1.05,4],
  [5,'bob01',0,0x356360,0xe0d3ba,0x675350,0xf3d6bb,.901,.89,5],
  [2,'short01',0,0xc3c7bb,0x3c4346,0x716359,0xddb8ab,1.061,1.02,5],
  [7,'bob02',1,0x73344b,0x373746,0xe1dace,0xfff8f7,.918,1.09,4],
  [4,'short04',3,0x50708e,0x313641,0x524749,0xeac3a3,.984,.93,5],
  [1,'ponytail01',3,0xb8d0dc,0x344d6e,0xe1b67a,0xfff2ee,.975,.93,5],
  [6,'short01',2,0x514946,0x4e4c51,0xe4dccc,0xe3b591,.964,1.11,4],
  [2,'short04',2,0x394758,0x3a4454,0x6c6155,0xffd4b8,.992,.92,4],
  [5,'bob02',1,0xc9aa7d,0x272631,0x45383a,0xc38663,.929,1,4],
  [1,'bob01',0,0x8c3b33,0x374960,0xf0b071,0xfff0ec,.963,.97,5],
  [0,'short01',3,0xd6cabb,0x303e4d,0x9d7245,0xb97656,1.018,.98,5],
  [3,'bob02',3,0x5e819c,0x272936,0x493939,0xf9e5db,.991,.96,5],
  [4,'short04',1,0x405248,0x252c40,0x5a4741,0xfad5b9,.945,1.03,5],
  [6,'short04',0,0x9c805f,0x4b525c,0xc3b2a2,0xf0cdb1,1.012,1.12,4],
  [1,'ponytail01',1,0x30567c,0x785546,0xbb845e,0xfbe0d3,.898,.87,5],
  [5,'bob01',2,0x59505e,0x34323a,0x624e45,0xedb58f,.982,.97,4],
  [2,'short01',1,0xc29045,0x344356,0x655344,0xfcd9bb,.980,1.13,5],
  [7,'bob02',3,0x968391,0x3b4956,0xe1d7cb,0xe8c4b4,.91,1.03,4],
  [0,'short04',0,0x435973,0x957354,0x936851,0xffddbb,1.039,.98,5],
];
const hero={look:'hero',face:'heroFace',hands:'heroHands',hair:'short02',shoes:'shoes05',height:1,width:1,
  extra:'knit',palette:[0xffffff,0xe09a48,0x424e63,0xf5d1b8,0x95593e,0xeeeeee,0x243246]};
const details=[['pack',0x263548],null,['wrap',0xa96842],['watchcap',0x8f4830],null,['pack',0x4a392f],['wrap',0x762c42],null,null,['watchcap',0x34333a],['pack',0x243031],['watchcap',0x494745],null,null,['wrap',0x455569],null,null,['pack',0x434444],['wrap',0xe3c898],['watchcap',0xc88637]];
const wool=[0xa82833,0xefc780,0xb0b8ac,0xd76237,0x1e5061,0x354238,0x65817e,0x7d3842,0x516885,0x9d782e,0xf5dcae,0x483e4a,0x274c55];
function outfit(i,winter=false){
  if(i<0)return hero;
  const batch=Math.floor(i/casting.length),which=i%casting.length;
  const [f,hair,cut,,jeans,tint,skin,height,width,shoe]=casting[which];
  const j=(i+7*batch)%casting.length;
  const [extra,trim]=details[(i+11*batch)%details.length]||[null,0x30343a];
  const curls=which===17||which===8;
  const layer=winter?['wrap','watchcap','wrap','pack',null,'watchcap','wrap'][(i+batch*4)%7]:extra;
  const colour=winter&&i%3!==2?wool[(i*9+batch*7)%wool.length]:casting[j][3];
  const wardrobe=winter?(cut===3?i%2:cut):cut;
  const fit=1+Math.sin(i*41.21)*.027;
  return {look:'look'+(wardrobe*2+f%2),face:'face'+f,hands:'hands'+(f<4?f:f%2),hair,shoes:'shoes0'+shoe,
    height:height*fit,width:width*(winter?1.042:1),extra:layer,curls:curls&&layer!=='watchcap',
    palette:[0xffffff,colour,jeans,skin,curls?0xe5c7aa:tint,0xe3ded5,winter?wool[(i*7+batch)%wool.length]:trim,0xd2b489]};
}

// Independent model-space bones. Absolute poses avoid accumulating drift and
// a closed form two-link solve allows precise sole contact without a mixer.
function rig(geometry,material,style,id){
  const mesh=new T.SkinnedMesh(geometry,material);
  mesh.name=id<0?'London • Player':'London • Walker '+id;
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.boundingSphere=new T.Sphere(new V(0,.94,0),1.22);
  const joints=rest.map((p,k)=>{const b=new T.Bone();b.name='joint'+k;b.position.copy(p);mesh.add(b);return b});
  mesh.bind(new T.Skeleton(joints));if(id<0)luggage(joints[2]);
  mesh.scale.set(style.height*style.width,style.height,style.height);
  return {mesh,joints,style,id,phase:id<0?0:(id*.618034+.161)%1,offset:id<0?0:18.42*id+2.1,level:-1,
    feet:[new V(),new V()],velocity:null};
}
const temp=new V(), axis=new V(), down=new V(0,-1,0), roll=new Q();
function fromParent(b,j,k){
  b[j].position.copy(rest[j]).sub(rest[k]).applyQuaternion(b[k].quaternion).add(b[k].position);
}
function aim(bone,to,twist){
  axis.subVectors(to,bone.position).normalize();
  bone.quaternion.setFromUnitVectors(down,axis).multiply(roll.setFromAxisAngle(down,twist));
}
function spline(a,b,da,db,t){return mix(a,b,t*t*(3-2*t))+t*(1-t)*((1-t)*da-t*db)}

// Strike -> heel rocker -> fixed flat sole -> toe rocker -> swing. During
// stance d(local Z)/dt = -speed. At toe-off and impact, match that derivative
// into the free swing. The running curve has a flight interval and heel kick.
function step(b,base,s,t,stride,stance,motion,run,hipYaw,foot){
  fromParent(b,base,0);
  const hip=b[base].position,knee=b[base+1].position,ankle=b[base+2].position;
  const u=t/stance,v=clamp((t-stance)/(1-stance));
  const reach=stride*stance*motion, front=reach*mix(.425,.390,run), back=front-reach;
  const strike=mix(-.23,-.105,run)*motion, lift=mix(.72,.98,run)*motion;
  const heel=-.047,toe=.185;
  let pitch,z,y;
  if(t<=stance){
    pitch=strike*(1-smooth(0,.205,u))+lift*smooth(mix(.67,.54,run),1,u);
    const pivot=pitch<0?heel:toe;
    z=front-reach*u+pivot*(1-cos(pitch))+A*sin(pitch);
    y=A*cos(pitch)+pivot*sin(pitch);
  }else{
    const start=back+toe*(1-cos(lift))+A*sin(lift), end=front+heel*(1-cos(strike))+A*sin(strike);
    const y0=A*cos(lift)+toe*sin(lift), y1=A*cos(strike)+heel*sin(strike);
    const dx=stride*motion*(1-stance), kick=mix(.206,.238,run), pass=mix(.836,.806,run);
    const rear=start-dx*kick*.48, ahead=end+dx*(1-pass)*mix(.42,.267,run);
    const peak=mix(A,mix(.229,.545,run),motion),carry=mix(A,mix(.133,.265,run),motion);
    if(v<kick){
      const p=v/kick;
      z=spline(start,rear,-dx*kick,0,p);
      y=spline(y0,peak,0,0,p);
    }else if(v<pass){
      const p=(v-kick)/(pass-kick);
      z=spline(rear,ahead,0,0,p);
      y=spline(peak,carry,0,mix(-.098,-.63,run)*motion,p);
    }else{
      const p=(v-pass)/(1-pass);
      z=spline(ahead,end,0,-dx*(1-pass),p);
      y=spline(carry,y1,mix(-.098,-.63,run)*motion*(1-pass)/(pass-kick),0,p);
    }
    pitch=mix(lift,mix(.84,1.38,run)*motion,smooth(0,kick,v));
    pitch=mix(pitch,strike,smooth(kick,.83,v));
  }
  const lateral=mix(.122,.074-.019*run,motion)+.021*motion*sin(PI*v);
  // Derive the ankle height from the lower convex hull of the actual soles
  // (baked Y,Z pairs). Roll around heel and toe without driving either through
  // the pavement. Free swing clears the forefoot even at a shuffling pace.
  const cp=cos(pitch), sp=sin(pitch);
  const ground=A*cp+(pitch<0?
    max(-.009*sp,-.0335*sp-.0015*cp,-.058*sp-.00645*cp):
    max(.1573*sp,.175*sp-.00268*cp,.1914*sp-.00616*cp,.204*sp-.01091*cp));
  const contactHeight=t<=stance?ground:max(ground,y+(ground-y)*(1-smooth(0,.085,min(v,1-v))));
  ankle.set(s*lateral,contactHeight,s*.045*(1-motion)+z);
  const yaw=s*mix(.122,.063-.046*run,motion);
  b[base+2].rotation.set(pitch,yaw,0,'YXZ');
  const distance=temp.subVectors(ankle,hip).length(); temp.multiplyScalar(1/distance);
  const bend=axis.set(s*.093,0,1);bend.addScaledVector(temp,-temp.dot(bend)).normalize();
  // Exponential soft extension removes the derivative singularity at a
  // straight knee, without moving the foot away from its contact point.
  const soft=distance<.847?distance:.847+.032*(1-Math.exp(-31.25*(distance-.847)));
  const h=sqrt(L*L-.25*soft*soft);
  knee.lerpVectors(hip,ankle,.5).addScaledVector(bend,h);
  aim(b[base],knee,-yaw*.7-hipYaw*.44);aim(b[base+1],ankle,-yaw);
  foot.set(0,-A,.055).applyQuaternion(b[base+2].quaternion).add(ankle);
}

function pose(actor,time,dt){
  const {joints:b,offset,style}=actor;
  const speed=actor.velocity/style.height;
  const run=smooth(1.82,3.15,speed), motion=smooth(.015,.66,speed);
  // The cadence tracks actual distance per cycle, not wall time. Adjust both
  // stance duration and stride length when crossing from walk into flight.
  const stride=mix(.75+min(2.45,speed)*.47,1.29+.365*speed,run);
  const stance=mix(.625-.017*min(speed,2),.405-.025*min(6.5,speed),run);
  // At very low speeds shorten the stride instead of skating between steps.
  // Bound cadence approaching rest, where both feet settle into the idle.
  actor.phase=(actor.phase+dt*min(speed/(stride*max(motion,.001)),max(.68,speed/stride)))%1;
  const phase=actor.phase, beat=TAU*phase, t=time+offset;
  const breath=sin(1.72*t+.31*sin(.61*t)),shift=sin(.81*t+.4*sin(.52*t));
  const idle=1-motion, swing=cos(beat-.08)*motion, sway=sin(beat-.18)*motion;
  const hipYaw=-.117*swing-.036*idle, tilt=-.041*sway+.022*idle*shift;
  const walkHeight=.928-.025*cos(2*beat-.33)-.04*clamp(speed-1.26,0,1.13);
  const runHeight=.878-.047*cos(2*beat-TAU*stance);
  const idleHeight=.956+.002*breath-.003*shift*shift;
  b[0].position.set(.022*idle*shift+sway*mix(.030,.012,run),mix(idleHeight,mix(walkHeight,runHeight,run),motion),-.011*idle);
  b[0].rotation.set(.028+run*.077,hipYaw,tilt,'YXZ');
  const lean=.021+.031*motion+.2*run-.007*breath;
  const counter=swing*(.099+.082*run)+idle*(.048+.025*shift);
  fromParent(b,1,0);b[1].rotation.set(lean*.7,.27*counter,-.26*tilt,'YXZ');
  fromParent(b,2,1);b[2].rotation.set(lean,counter,-.89*tilt,'YXZ');b[2].position.y+=breath*.003;
  fromParent(b,3,2);
  const glance=(.07+.18*idle)*sin(.78*t+.65*sin(1.2*t))*smooth(-.23,.59,sin(.61*t+offset));
  b[3].rotation.set(.008+.043*run+.018*sin(1.2*t)-.021*motion*sin(2*beat),glance+.22*counter,-tilt*.34+.021*idle*sin(.94*t),'YXZ');
  for(let i=0;i<2;i++){
    const base=4+i*6,s=i?-1:1,arm=base+3;
    step(b,base,s,(phase+i*.5)%1,stride,stance,motion,run,hipYaw,actor.feet[i]);
    fromParent(b,arm,2);
    const drive=s*motion*cos(beat-.226), pump=.28+.085*min(speed,2)+.301*run;
    const relaxed=idle*(.024*sin(1.61*t+s)+s*.034);
    const upper=.117+relaxed+.286*run+drive*pump;
    const lower=-.127+relaxed-.78*run+drive*(pump+.085)+s*.092*sway;
    const open=.144+.052*run+.032*drive+.014*s*shift;
    b[arm].rotation.set(upper,.58*counter-s*run*.115,s*open,'YZX');
    fromParent(b,arm+1,arm);
    b[arm+1].rotation.set(lower,-s*(.065+.206*run),s*(.071-.113*run),'YZX');
    fromParent(b,arm+2,arm+1);
    b[arm+2].rotation.set(lower*.8-.033+s*.048*sway,-s*(.08+.15*run),s*.053,'YZX');
  }
}

// Reuse the walking rig for close interactions. Poses are in actor space,
// so an arm continues to meet the wheel as the whole boat rolls and pitches.
const riderY=new Q().setFromAxisAngle(new V(0,1,0),PI),propPos=new V();
function reach(b,i,x,y,z,dx,dy,dz){
 const s=i===7?1:-1;
 fromParent(b,i,2);b[i+1].position.set(dx,dy,dz);b[i+2].position.set(x,y,z);
 aim(b[i],b[i+1].position,s*.09);aim(b[i+1],b[i+2].position,-s*.1);
 b[i+2].quaternion.copy(b[i+1].quaternion);
}
function atHelm(actor,boat,launch,t){
 const {mesh,joints:b}=actor,r=launch.roll,lean=.182+clamp(launch.speed/17)*.13;
 mesh.quaternion.copy(boat.quaternion).multiply(riderY);
 mesh.position.set(-.335,0,.475).applyQuaternion(boat.quaternion).add(boat.position);
 b[0].position.set(0,1.029,.026);b[0].rotation.set(.16,0,0);
 fromParent(b,1,0);b[1].rotation.set(lean*.87,.026,r*.63);
 fromParent(b,2,1);b[2].rotation.set(lean,.026,r*.68);
 fromParent(b,3,2);b[3].rotation.set(-.013+.025*sin(t*1.42),r*1.55+.055*cos(t*1.61),-r*.16);
 for(let k=0;k<2;k++){
  const i=k*6+4,s=k?-1:1;
  fromParent(b,i,0);b[i+1].position.set(s*.202,.913,.412);b[i+2].position.set(s*.207,.604,.146);
  aim(b[i],b[i+1].position,-.112*s);aim(b[i+1],b[i+2].position,s*.091);b[i+2].rotation.set(.012,.211*s,0);
 }
 reach(b,7,.084,1.185,.474,.254,1.226,.237);reach(b,13,-.339,1.158,.487,-.396,1.245,.216);
}
function gesture(a,kind,props,time){
 const b=a.joints;
 if(kind==='bag'||kind==='case'){
   const train=kind==='case',cycle=Math.cos(a.phase*TAU)*Math.min(1,a.velocity);
   const both=!train&&a.id>=0&&a.id%5===0;
   for(const s of both?[1,-1]:[a.id%2===0?1:-1]){
    const hand=s>0?7:13;
    const z=train?-.213:.038+.094*cycle*s;
    const x=s*(train?.323:.309),y=train?.964:.942-.021*Math.min(a.velocity,1)+.016*cycle*cycle;
    reach(b,hand,x,y,z,s*.281,y+.233,z*.59-.078);
    propPos.set(x+s*.011,y-.082,z+.01);props.hold(a,kind,propPos);
   }
   return;
 }
 if(kind==='rushes'){
   b[3].rotation.set(.105,.24,-.051);reach(b,13,-.125,1.196,.361,-.269,1.175,.153);reach(b,7,.072,1.159,.392,.263,1.144,.115);return;
 }
 if(kind==='selfie'){
   b[3].rotation.set(.058,.093,-.039);reach(b,7,.332,1.315,.492,.274,1.238,.208);
   b[9].rotation.set(-1.437,.25,-.282);return;
 }
 const rain=kind==='rain',dy=.012*sin(time*5+a.offset);
 if(rain){
  reach(b,7,.206,1.302+dy,.28,.297,1.188+dy,.089);propPos.set(.192,1.329+dy,.32);
 }else{
  b[3].rotation.set(.155+.042*sin(time*.81),.153,-.046);
  reach(b,7,.073,1.376+dy,.387,.224,1.19+dy,.156);propPos.set(.054,1.438+dy,.428);
 }
 props.hold(a,kind,propPos);
}

// Soft shoe contact survives at night and when the world uses a wide, low
// resolution directional shadow. A single transparent draw for the whole cast.
function contacts(scene){
  const size=48,pixels=new Uint8Array(size*size*4);
  for(let j=0;j<size*size;j++){
    const x=(j%size+.5)*2/size-1,y=(Math.floor(j/size)+.5)*2/size-1;
    pixels[4*j+3]=Math.round(184*Math.pow(max(0,1-x*x-y*y),2.25));
  }
  const map=new T.DataTexture(pixels,size,size);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  const mat=new T.MeshBasicMaterial({map,transparent:true,opacity:.59,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const g=new T.PlaneGeometry(1,1).rotateX(-PI/2),batch=new T.InstancedMesh(g,mat,3*94);
  batch.name='London • Foot contact';batch.frustumCulled=false;batch.count=0;batch.renderOrder=-2;scene.add(batch);
  const matrix=new T.Matrix4(),size3=new V();
  return {clear(){batch.count=0},add(actor){
    const {mesh,feet,style}=actor;
    // One large, faint contact shadow under the body, two tighter shadows at
    // the animated shoes. This also grounds the lit side of a dark wet street.
    temp.copy(mesh.position);temp.y+=.009;
    size3.set(1.04,1,1.34).multiplyScalar(style.height);
    batch.setMatrixAt(batch.count++,matrix.compose(temp,mesh.quaternion,size3));
    for(const p of feet){
      const alpha=1-smooth(0,.24,p.y);if(alpha<.06)continue;
      temp.copy(p).multiply(mesh.scale).applyQuaternion(mesh.quaternion).add(mesh.position);temp.y=mesh.position.y+.012;
      size3.set(.435*alpha,1,.695*alpha).multiplyScalar(style.height);
      batch.setMatrixAt(batch.count++,matrix.compose(temp,mesh.quaternion,size3));
    }
  },finish(){batch.visible=batch.count>0;batch.instanceMatrix.needsUpdate=true}};
}

export async function buildPeople(scene,ctx){
  const [bytes,map,normals]=await Promise.all([ctx.bytes('people-kit'),ctx.tex('peopleWardrobe'),ctx.tex('peopleFolds')]);
  const lib=library(bytes);map.anisotropy=4;normals.colorSpace=T.NoColorSpace;normals.anisotropy=4;
  const material=new T.MeshStandardMaterial({map,vertexColors:true,alphaTest:.37,roughness:.81,side:T.DoubleSide});
  const close=material.clone();close.normalMap=normals;close.normalScale.set(.85,.85);
  // Soft sky and street spill for characters only. Keep fabric colour and
  // directional fold detail in deep shadow; never add a light to the world.
  const spill={value:0},shopLight={value:0};
  const characterLight=shader=>{
    shader.uniforms.peopleNight=spill;shader.uniforms.shopLight=shopLight;
    shader.fragmentShader='uniform float peopleNight,shopLight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float wrap = 0.5 + 0.5 * dot(normal,vec3(-0.47,0.64,0.60));
      float rim = pow(1.0 - clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);
      outgoingLight += diffuseColor.rgb * (0.21 + wrap*wrap) *
        (vec3(0.019,0.022,0.027) + peopleNight * vec3(0.076,0.093,0.132));
      outgoingLight += rim * peopleNight * vec3(0.008,0.012,0.022);
      vec3 worldNormal=inverseTransformDirection(normal,viewMatrix);
      float windowLight=abs(worldNormal.z)*.55+.14+.21*wrap;
      outgoingLight += shopLight * windowLight * (diffuseColor.rgb*vec3(.52,.291,.142)+rim*vec3(.036,.018,.006));
      #include <opaque_fragment>`);
  };
  material.onBeforeCompile=close.onBeforeCompile=characterLight;
  const people=new T.Group();people.name='London • People';scene.add(people);
  const contact=contacts(people),props=accessories(people),frustum=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere(new V(),1.18);
  const slots=[],active=[],cameraPos=new V();
  let winter=false;
  function slot(id,task=false){
    const style=outfit(task?3:id,winter);
    if(task){style.height=.998;style.palette[1]=0xf8601a;style.palette[6]=0x1f364b;style.extra='watchcap'}
    const costs=id<0?[lib.cost(style,0)]:[0,1,2].map(i=>lib.cost(style,i));
    return {id,style,costs,actor:null,meshes:[],distance:0,state:null};
  }
  const main=slot(-1);
  function show(entry,state,level,time,dt,helm=null,gestureName=null){
    const {style,id,meshes}=entry;
    if(!meshes[level])meshes[level]=lib.assemble(style,level);
    if(!entry.actor){entry.actor=rig(meshes[level],id<0?close:material,style,id);people.add(entry.actor.mesh)}
    const a=entry.actor,m=a.mesh;
    if(a.level!==level){m.geometry=meshes[level];a.level=level}
    const speed=clamp(state.speed||0,0,5.8);
    a.velocity=a.velocity===null||time-a.last>.25?speed:mix(a.velocity,speed,1-Math.exp(-dt*22));
    a.last=time;m.visible=true;
    if(helm){atHelm(a,ctx.launchMesh,helm,time);return}
    m.position.set(state.x,state.y||0,state.z);m.rotation.set(0,PI-(state.yaw||0),0);
    pose(a,time,dt);if(gestureName)gesture(a,gestureName,props,time);if(level!==2)contact.add(a);
  }
  return function update({time,dt,player,peds=[],camera,night=0,driving=false,launch,selfie=false,shower=0,place,shopping=false}){
    dt=clamp(dt||0,0,.1);contact.clear();props.clear();spill.value=night;
    material.emissive.setRGB(.002+night*.007,.002+night*.008,.003+night*.013);
    close.emissive.copy(material.emissive).multiplyScalar(1.3);
    const busy=place==='oxford'||place==='kings';
    if(winter!==(place==='oxford')){
      // Recut the clothes, but never retain two casts in GPU memory.
      for(const entry of slots){
        const m=entry.actor?.mesh;
        if(m){m.removeFromParent();m.skeleton.dispose()}
        for(const mesh of entry.meshes)mesh?.dispose();
      }
      slots.length=0;winter=place==='oxford';
    }
    shopLight.value=winter?night:0;
    let remaining=busy&&!ctx.compact?287000:198000;
    if(driving&&ctx.launchMesh){show(main,player,0,time,dt,launch);remaining-=main.costs[0]}
    else if(player&&player.visible!==false){show(main,player,0,time,dt,null,selfie?'selfie':shopping?'bag':null);remaining-=main.costs[0]}
    else if(main.actor)main.actor.mesh.visible=false;
    camera.updateWorldMatrix(true,false);cameraPos.setFromMatrixPosition(camera.matrixWorld);
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    active.length=0;
    for(let i=0;i<max(slots.length,min(240,peds.length));i++){
      const p=peds[i],entry=slots[i]??(slots[i]=slot(i,p?.task));
      if(entry.actor)entry.actor.mesh.visible=false;
      if(!p||p.visible===false)continue;
      bounds.center.set(p.x,(p.y||0)+.94,p.z);
      const d=cameraPos.distanceToSquared(bounds.center);
      if(d>92*92||!frustum.intersectsSphere(bounds))continue;
      // At a tight turn the camera can sweep through the head of a nearby
      // pedestrian. Cull a lens intersection, not the entire passing crowd.
      if(Math.abs(cameraPos.y-p.y-1.25)<.97&&(p.x-cameraPos.x)**2+(p.z-cameraPos.z)**2<.182)continue;
      entry.state=p;entry.distance=d;active.push(entry);
    }
    active.sort((a,b)=>a.distance-b.distance);
    active.length=min(active.length,busy?(ctx.compact?50:winter?89:76):(ctx.compact?29:48));
    // Reserve a readable middle silhouette for the whole near group before
    // spending the rest on close-ups. In a crush, downgrade the farthest first.
    let reserve=0;
    for(const e of active){
      e.base=e.distance<(e.actor?.level===1?34:30)**2?1:2;
      reserve+=e.costs[e.base];
    }
    for(let i=active.length-1;reserve>remaining&&i>=0;i--){
      const e=active[i];if(e.base===2)continue;
      reserve-=e.costs[1]-e.costs[2];e.base=2;
    }
    for(const entry of active){
      reserve-=entry.costs[entry.base];
      const near=entry.distance<(entry.actor?.level===0?13:11)**2;
      const level=near&&entry.costs[0]+reserve<=remaining?0:entry.base;
      if(entry.costs[level]>remaining)break;
      const holding=entry.state.waiting?'rushes':shower>.23+(entry.id*17%53)/70&&entry.id%3!==0?'rain':
        entry.state.shop?'bag':entry.state.train?'case':entry.state.pause||entry.id%8===1&&entry.distance<25*25?'phone':null;
      remaining-=entry.costs[level];show(entry,entry.state,level,time,dt,null,holding);
    }
    contact.finish();props.finish();
  };
}
