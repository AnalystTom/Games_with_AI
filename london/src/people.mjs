// London / people. Metres, Y up, local +Z forward (heading conversion at the root).
// CC0 MakeHuman derivatives, credits and rebuild: tools/people-credits.md.
import * as T from 'three';
import {luggage,accessories} from './wardrobe.mjs';
import {kitbag} from './acrobat.mjs';
import {runner,uniform,dress,palms} from './nightCast.mjs';
import {iconA} from './iconsA.mjs';
import {iconB} from './iconsB.mjs';
import {belt} from './belt.mjs';
import {signatures} from './legends.mjs';
import {midway,liftToy} from './midway.mjs';
import {seatRails} from './kerb.mjs';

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
    const list=[style.look+l,h+l,style.hands+l,style.shoes+l];
    if(style.hair)list.push(style.hair+l);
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
    for(const piece of pieces){
      const [count,tris,offset]=piece,glove=style.gloves&&piece===pieces[2]?new T.Color(style.gloves).toArray():null;
      let p=4+header+offset;
      for(let i=start;i<start+count;i++,p+=22){
        const light=bytes[p+14]/200, tint=glove||colors[bytes[p+13]];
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
  mesh.bind(new T.Skeleton(joints));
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

// Keep the foot already coming through at take-off as the lead. All the
// envelopes use simulation ages (including on a frozen photo frame). The
// last part of extension follows clearance, not a presumed flight duration:
// stepping down a kerb or landing on a higher surface changes the timing.
function airborne(actor,player,cadence,dt,run){
  const j=player.jump,air=!!j?.air,land=j?.land??99;
  const age=air?j.age??max(0,(6.385-j.vy)/18.75):99;
  if(air){
    // A buffered jump can relaunch in the same simulation step. Come back
    // out of the brace rather than briefly showing the old running frame.
    if(!actor.flying||age<actor.flightAge){
      actor.rebound=actor.flying||actor.land<.065;
      if(!actor.rebound)actor.lead=actor.velocity<.3||cos(TAU*actor.phase+.67)>=0?1:-1;
    }
  }else if(land<.45){
    // Some frames straddle the short impact hold. Advance only for the
    // seconds the root actually moved, not the renderer's whole interval.
    if(actor.flying||actor.land==null||actor.land>land){
      actor.phase=actor.lead===-1?.5:0;
      dt=land;
    }else dt=land-actor.land;
  }
  actor.flying=air;actor.land=land;actor.flightAge=age;
  if(!air)actor.phase=(actor.phase+dt*cadence)%1;
  if(!air&&land>=.45)return null;
  const vy=j.vy,clearance=max(0,player.y-j.ground),lead=actor.lead??1;
  const takeoff=air&&!actor.rebound?smooth(0,.126,age):1;
  const brace=actor.rebound?1-smooth(0,.141,age):0;
  const extend=air?max(brace,smooth(-.3,-2.5,vy)*smooth(.19,.018,clearance/max(1,-vy))):1;
  const float=air&&!j.off?smooth(5.65,.63,vy)*(1-extend):0;
  const fall=air?max(extend,smooth(1.65,-5.5,vy)):1;
  const travel=smooth(.17,3.35,actor.velocity);
  const weight=air?takeoff:1-smooth(.018,.345-.145*run,land);
  const load=.38+.62*clamp(j.impact??1),low=.097-.034*run;
  const dip=air?0:load*smooth(0,low,land)*(1-smooth(low,.369-.161*run,land));
  return {air,land,lead,takeoff,extend,float,fall,travel,weight,dip};
}

// Strike -> heel rocker -> fixed flat sole -> toe rocker -> swing. During
// stance d(local Z)/dt = -speed. At toe-off and impact, match that derivative
// into the free swing. The running curve has a flight interval and heel kick.
function step(b,base,s,t,stride,stance,motion,run,hipYaw,foot,jump){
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
  let lateral=mix(.122,.074-.019*run,motion)+.021*motion*sin(PI*v);
  let yaw=s*mix(.122,.063-.046*run,motion);
  z+=s*.045*(1-motion);
  let free=0,liftOff=0,settle=0;
  if(jump){
    const {air,land,lead,takeoff,extend,float,travel}=jump,frontLeg=s===lead;
    // On contact the lead foot enters the ordinary strike curve immediately.
    // The other one rolls onto its toe a beat later, or folds into the next
    // swing if still moving. Hold the wider base under a standing landing.
    if(!air){
      const reset=frontLeg?smooth(.293,.441,land):smooth(.156,.293,land);
      const stagger=(1-motion)*(1-reset);
      lateral+=.02*stagger;
      z+=stagger*((frontLeg?.092:-.114)-s*.045);
      settle=.071*reset*stagger;
    }
    if(air||!frontLeg){
      free=air?takeoff:1-smooth(.003,mix(.063,.137,motion),land);
      const strikeZ=frontLeg?front+heel*(1-cos(strike))+A*sin(strike)+.092*(1-motion):-.114-.237*motion;
      const tuckZ=frontLeg?.113+.148*travel+.077*float:-.282-.205*travel+.099*float;
      z=mix(z,mix(tuckZ,strikeZ,extend),free);
      const toeDown=frontLeg?.38-.135*float:.98+.178*travel+.145*float;
      pitch=mix(pitch,mix(toeDown,frontLeg?strike:.25+.635*motion,extend),free);
      const split=frontLeg?.143+.041*float:.137+.028*float;
      lateral=mix(lateral,mix(split,frontLeg?mix(.142,.074-.019*run,motion):.142-.044*motion,extend),free);
      yaw=mix(yaw,s*mix(.105+.071*float,mix(.122,.063-.046*run,motion),extend),free);
      const tuck=frontLeg?.055+.087*travel+.225*float:.061+.099*travel+.144*float;
      liftOff=mix(tuck,frontLeg?0:.031+.063*motion,extend);
    }
  }
  // Derive the ankle height from the lower convex hull of the actual soles
  // (baked Y,Z pairs). Roll around heel and toe without driving either through
  // the pavement. Free swing clears the forefoot even at a shuffling pace.
  const cp=cos(pitch), sp=sin(pitch);
  const ground=A*cp+(pitch<0?
    max(-.009*sp,-.0335*sp-.0015*cp,-.058*sp-.00645*cp):
    max(.1573*sp,.175*sp-.00268*cp,.1914*sp-.00616*cp,.204*sp-.01091*cp));
  const contactHeight=t<=stance?ground:max(ground,y+(ground-y)*(1-smooth(0,.085,min(v,1-v))));
  ankle.set(s*lateral,mix(contactHeight,ground+liftOff,free)+settle,z);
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

function pose(actor,time,dt,player,surrender=0,panic=0,loading=0){
  const {joints:b,offset,style}=actor;
  const speed=actor.velocity/style.height;
  const run=smooth(1.82,3.15,speed), motion=smooth(.015,.66,speed);
  // The cadence tracks actual distance per cycle, not wall time. Adjust both
  // stance duration and stride length when crossing from walk into flight.
  const stride=mix(.75+min(2.45,speed)*.47,1.29+.365*min(6.5,speed),run);
  const stance=mix(.625-.017*min(speed,2),.405-.025*min(6.5,speed),run);
  // At very low speeds shorten the stride instead of skating between steps.
  // Bound cadence approaching rest, where both feet settle into the idle.
  const cadence=min(speed/(stride*max(motion,.001)),max(.68,speed/stride));
  const jump=player&&airborne(actor,player,cadence,dt,run);
  if(!player)actor.phase=(actor.phase+dt*cadence)%1;
  const phase=actor.phase, beat=TAU*phase, t=time+offset;
  const breath=sin(1.72*t+.31*sin(.61*t)),shift=sin(.81*t+.4*sin(.52*t));
  const idle=1-motion, swing=cos(beat-.08)*motion, sway=sin(beat-.18)*motion;
  let hipYaw=-.117*swing-.036*idle, tilt=-.041*sway+.022*idle*shift;
  const walkHeight=.928-.025*cos(2*beat-.33)-.04*clamp(speed-1.26,0,1.13);
  const runHeight=.878-.047*cos(2*beat-TAU*stance);
  const idleHeight=.956+.002*breath-.003*shift*shift;
  b[0].position.set(.022*idle*shift+sway*mix(.030,.012,run),mix(idleHeight,mix(walkHeight,runHeight,run),motion),-.011*idle);
  let pelvis=.028+run*.077,lean=.021+.031*motion+.2*run-.007*breath;
  let counter=swing*(.099+.082*run)+idle*(.048+.025*shift);
  const glance=(.07+.18*idle)*sin(.78*t+.65*sin(1.2*t))*smooth(-.23,.59,sin(.61*t+offset));
  let nod=.008+.043*run+.018*sin(1.2*t)-.021*motion*sin(2*beat),look=glance+.22*counter;
  if(jump){
    const {lead,travel,extend,fall,float,weight:w,dip}=jump,hips=b[0].position;
    // Pelvis leads the drive, ribcage counters it; sit back into flexed
    // knees, then let the shoulders and head finish the recovery.
    hips.x=mix(hips.x,lead*(.012+.023*fall),w);
    hips.y=mix(hips.y,.933-.046*travel-.059*float+.006*extend,w)-dip*(.204-.098*run);
    hips.z=mix(hips.z,-.014-.022*float+.026*travel,w)-dip*(.081-.063*run);
    hipYaw=mix(hipYaw,-lead*(.083+.11*travel+.065*float-.057*fall),w);
    tilt=mix(tilt,lead*(.026+.064*float-.056*fall),w);
    pelvis=mix(pelvis,.082+.068*travel+.095*float,w)+.115*dip;
    lean=mix(lean,.094+.169*travel+.128*float-.053*fall,w)+.414*dip;
    counter=mix(counter,lead*(.107+.127*travel+.062*float-.092*fall),w)-lead*.081*dip;
    nod=mix(nod,-.038+.103*float+.156*fall,w)+.104*dip;
    look=mix(look,-.039*lead,w);
  }
  // Reach past the counter with the right shoulder. Follow the lift with
  // the eyes, then uncoil into the cross-body sling as the runner turns.
  const age=player?.packBeat!=null?player.packBeat:player?.carry?player.grab??99:99;
  const touch=smooth(0,.159,age)*(1-smooth(.19,.315,age));
  const pull=smooth(.19,.315,age)*(1-smooth(.315,.438,age));
  if(touch||pull){
    b[0].position.z+=.102*touch;b[0].position.y-=.055*touch+.033*pull;
    pelvis+=.223*touch;hipYaw+=.123*touch-.109*pull;
    lean+=.583*touch+.089*pull;counter+=.373*touch-.182*pull;
    tilt+=.038*touch-.066*pull;nod+=.242*touch+.182*pull;look-=.103*touch+.359*pull;
  }
  // A held lift continues after the sling has settled. Scoop on the
  // bundle beat, then follow the notes back towards the bag with the eyes.
  const scoop=loading?loading*(.5+.5*cos(TAU*(age-.707)/.325)):0;
  if(loading){
    b[0].position.y-=.021*loading+.038*scoop;b[0].position.z+=.057*scoop;
    lean+=.13*loading+.247*scoop;counter+=.24*scoop-.067*loading;
    nod+=.247*loading+.061*scoop;look-=.31*loading-.107*scoop;
  }
  if(surrender){
    b[0].position.y-=.033*surrender;lean+=.059*surrender;
    nod+=surrender*(.205+.026*breath);look*=1-.78*surrender;counter*=1-surrender;
  }
  // Startle in place, then hunch into the escape stride. Keep the foot
  // solve driven by the walker's own speed rather than inventing motion.
  const recoil=panic*(1-run),flinch=actor.id%2?1:-1;
  if(panic){
    b[0].position.y-=.049*recoil;lean+=.087*panic-.22*recoil;
    tilt+=flinch*.083*recoil;counter-=flinch*.14*recoil;nod+=.127*panic;
  }
  if(actor.officer){lean+=.052*run;look*=.28;nod-=.038*run}
  b[0].rotation.set(pelvis,hipYaw,tilt,'YXZ');
  fromParent(b,1,0);b[1].rotation.set(lean*.7,.27*counter,-.26*tilt,'YXZ');
  fromParent(b,2,1);b[2].rotation.set(lean,counter,-.89*tilt,'YXZ');b[2].position.y+=breath*.003;
  fromParent(b,3,2);
  b[3].rotation.set(nod,look,-tilt*.34+.021*idle*sin(.94*t),'YXZ');
  for(let i=0;i<2;i++){
    const base=4+i*6,s=i?-1:1,arm=base+3;
    step(b,base,s,(phase+i*.5)%1,stride,stance,motion,run,hipYaw,actor.feet[i],jump);
    fromParent(b,arm,2);
    b[arm].position.y+=.026*surrender+.031*recoil;
    const drive=s*motion*cos(beat-.226), pump=.28+.085*min(speed,2)+.301*run;
    const relaxed=idle*(.024*sin(1.61*t+s)+s*.034);
    let upper=.117+relaxed+.286*run+drive*pump;
    let lower=-.127+relaxed-.78*run+drive*(pump+.085)+s*.092*sway;
    let open=.144+.052*run+.032*drive+.014*s*shift,elbow=.071-.113*run;
    let turn=.58*counter-s*run*.115,twist=.065+.206*run,wrist=.8;
    if(jump){
      const {weight:w,travel,lead,fall,float,dip}=jump,back=s===lead;
      // Opposite arm drives up, then both arms fan out to balance the drop.
      const driveUp=back?-.279+1.35*travel:-1.08-.105*travel;
      const reachUp=back?-1.19+1.28*travel:-2.027-.211*travel;
      upper=mix(upper,mix(driveUp,back?.69:.026,fall),w)+.43*dip;
      lower=mix(lower,mix(reachUp,back?.132:-.72,fall),w)+.325*dip;
      open=mix(open,(back?.55:.505)+.323*float+.195*fall,w)-.128*dip;
      elbow=mix(elbow,.114+.376*fall+.215*float,w);
      turn=mix(turn,-s*(back?.167:.153),w);twist=mix(twist,.214-.122*fall,w);wrist+=.17*w;
    }
    if(player?.carry){
      // Leave room for the wide end panel behind the right elbow.
      const right=s<0,clear=smooth(.04,.88,upper)*(right?1:.36)*(1-.74*(jump?.weight??0));
      open+=.34*clear;elbow+=.163*clear;turn-=s*clear*.41;
      upper-=.56*clear;lower-=.31*clear;
      if(touch||pull){
        const release=1-touch-pull;
        upper=upper*release+(right?-1.427:.193)*touch+(right?.82:-.49)*pull;
        lower=lower*release+(right?-1.895:-.801)*touch+(right?-1.479:-1.687)*pull;
        open=open*release+(right?.167:.52)*touch+(right?.935:.43)*pull;
        elbow=mix(right?.1:.22,elbow,release);turn=mix(-s*.103,turn,release);
        twist=twist*release+(right?.223:.285)*touch+(right?-.143:.31)*pull;
        wrist=mix(.87,wrist,release);
      }
    }
    if(loading){
      const right=s<0;
      upper=mix(upper,right?.24:-.27,loading)-(right?1.295:.14)*scoop;
      lower=mix(lower,right?-.69:-1.33,loading)-(right?.87:.34)*scoop;
      open=mix(open,right?.58:.28,loading)-(right?.29:0)*scoop;
      turn=mix(turn,-s*.13,loading);twist=mix(twist,.21,loading);
    }
    if(panic){
      const high=s===flinch;
      upper=mix(upper,high?-.71:-.46,recoil);lower=mix(lower,high?-2.33:-1.59,recoil)-.19*panic*run;
      open+=.38*recoil+.12*panic;elbow-=.12*recoil;twist+=.42*recoil;
    }
    const lapel=actor.officer&&s>0&&actor.id%3===0?idle:0;
    if(actor.officer){
      // Shoulders forward at speed. At rest the lead officer settles a
      // hand by the lapel while the others relax out of their run.
      open+=.081;upper=mix(upper,-.232,lapel);lower=mix(lower,-2.57-.025*breath,lapel);
      elbow+=.285*lapel;twist+=.27*lapel;wrist+=.116*lapel;
    }
    if(surrender){
      // Lead with the elbows, then open the palms above the hood. All
      // angles are absolute, so pausing the game also pauses the gesture.
      const u=surrender,v=smooth(.08,1,u);
      upper=mix(upper,-.31-.06*s,u)-.58*sin(PI*u);lower=mix(lower,-2.97+.068*s,v);
      open=mix(open,1.87+.048*s+.022*breath,u);elbow=mix(elbow,.29+.04*s,v);
      turn*=1-u;twist=mix(twist,-.46,v);
    }
    b[arm].rotation.set(upper,turn,s*open,'YZX');
    fromParent(b,arm+1,arm);
    b[arm+1].rotation.set(lower,-s*twist,s*elbow,'YZX');
    fromParent(b,arm+2,arm+1);
    b[arm+2].rotation.set(mix(lower*wrist-.033+s*.048*sway,-3.29,surrender),
      s*mix(-.08-.15*run,1.49,surrender)-lapel*.43,s*mix(.053,.12,surrender),'YZX');
  }
}

// During the lift the palm must follow the moving grip, not interpolate
// straight through the canvas. Solve to the centre of the closed fingers;
// limit extension so an early interaction never stretches the sleeve.
const elbowTarget=new V(),palm=new V(),armRot=new Q();
function grasp(b,bag,age){
  const hold=smooth(.19,.224,age)*(1-smooth(.315,.397,age));
  if(!hold)return;
  palm.set(0,.156,.048).applyQuaternion(bag.quaternion).add(bag.position);
  const root=b[13].position,dir=temp.subVectors(palm,root).normalize();
  const d=clamp(root.distanceTo(palm),.124,.632),arm=S-E,fore=E-F+.085;
  const u=(arm*arm-fore*fore+d*d)/(2*d);
  axis.set(-1,-.28,-.67);axis.addScaledVector(dir,-dir.dot(axis)).normalize();
  elbowTarget.copy(root).addScaledVector(dir,u).addScaledVector(axis,sqrt(max(0,arm*arm-u*u)));
  armRot.setFromUnitVectors(down,axis.subVectors(elbowTarget,root).normalize());
  b[13].quaternion.slerp(armRot,hold);fromParent(b,14,13);
  armRot.setFromUnitVectors(down,axis.subVectors(palm,elbowTarget).normalize());
  b[14].quaternion.slerp(armRot,hold);fromParent(b,15,14);
  b[15].quaternion.slerp(armRot,hold);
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
function atHelm(actor,boat,launch,t,boarding,reel,dt){
 // Use the same airborne rig as the street jump, then plant the feet on
 // the deck and blend into the articulated wheel hold. No extra character.
 let blend=boarding?.settle??1;
 if(boarding){
  const a=actor,{mesh:m}=a,p=boarding;
  a.velocity=p.speed;m.position.set(p.x,p.y,p.z);m.rotation.set(0,PI-p.yaw,0);
  pose(a,t,dt,p);
  if(blend<=0)return;
  a.deck??=[m,...a.joints].map(b=>({b,v:new V(),q:new Q()}));
  for(const {b,v,q} of a.deck){v.copy(b.position);q.copy(b.quaternion)}
 }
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
 if(blend<1)for(const {b,v,q} of actor.deck){b.position.lerp(v,1-blend);b.quaternion.slerp(q,1-blend)}
 if(reel){
  const a=reel.beat,load=smooth(.001,.074,a),send=smooth(.074,.167,a),back=smooth(.232,.55,a);
  const weight=1-back;
  b[2].rotation.y-=.27*load*weight;b[3].rotation.y-=.79*load*weight;
  const x=mix(-.339,-.412+.168*load-.617*send,weight),y=mix(1.158,1.134-.12*load+.466*send,weight),z=mix(.487,.253+.226*load-.30*send,weight);
  reach(b,13,x,y,z,-.463-.144*send*weight,1.154+.232*send*weight,.116+.126*load);
  reel.hand=new V(x-.052,y+.051,z+.02).multiply(mesh.scale).applyQuaternion(mesh.quaternion).add(mesh.position);
 }
}
// Keep the selected Londoner's actual face, hair, outfit and hands. Pull a
// leg in behind the sill, duck below the header and follow the wheel. The
// animation is a passenger of the physics, never the other way round.
const coachTurn=new T.Euler(),coachQ=new Q(),seatQ=new Q(),up=new V(0,1,0);
function atWheel(a,m,time,reduced,leaving=false){
 const {mesh,joints:b,style}=a,[z,hip,y,room]=seatRails[m.kind];
 const age=reduced||m.doorAt==null?1:clamp((time-m.doorAt)/.73),t=leaving?1-age*1.27:age;
 const w=smooth(.045,.785,t),bend=sin(PI*w),swing=1-smooth(.31,.94,t);
 const rock=reduced?0:m.lean,pitch=reduced?0:m.nod,turn=m.lock||0;
 const size=style.height*mix(1,room,w),height=mix(H*size+.112,hip,smooth(0,.73,t))-.08*bend;
 mesh.scale.set(size*style.width,size,size);a.atWheel=true;
 coachQ.setFromEuler(coachTurn.set(pitch,0,rock,'ZXY'));
 seatQ.setFromAxisAngle(up,-m.yaw);
 mesh.position.set(.398+1.063*(1-w),.006,z+.242*(1-w)).applyQuaternion(coachQ);
 mesh.position.x+=rock*.45;mesh.position.z+=pitch*.37;
 mesh.position.applyQuaternion(seatQ).add(temp.set(m.x,m.y,m.z));
 mesh.quaternion.copy(seatQ).multiply(coachQ).multiply(roll.setFromAxisAngle(up,PI+1.115*swing));
 const lean=.066+.646*bend+.102*abs(turn)+.74*pitch;
 b[0].position.set(0,height/size,0);b[0].rotation.set(.132*bend,-.142*swing,0);
 fromParent(b,1,0);b[1].rotation.set(.84*lean,-.088*swing,.18*bend);
 fromParent(b,2,1);b[2].rotation.set(lean,.21*swing,rock*1.16+.38*bend);
 fromParent(b,3,2);b[3].rotation.set(-.012+.44*bend+.019*cos(time*2.1),-.6*turn+.33*swing+.04*sin(time*1.61),.171*bend);
 for(const s of [1,-1]){
  const i=s>0?4:10,k=smooth(s>0?.01:.31,s>0?.62:.91,t),rise=sin(PI*k);
  fromParent(b,i,0);const h=b[i].position.y;
  b[i+1].position.set(s*(.137+.071*rise),h+mix(-.43,.065,k)+.122*rise,.088+.32*k+.086*rise);
  b[i+2].position.set(s*(.153+.143*rise),mix(.159,max(.172,hip-.31)/size,k)+rise*.304,.062+.47*k-.166*rise);
  aim(b[i],b[i+1].position,-.11*s);aim(b[i+1],b[i+2].position,s*.092);b[i+2].rotation.set(.25*k,.067*s,0);
  const angle=.38-s*turn*1.49,grip=s>0?1:1-swing;
  const x=s*.158*cos(angle),dy=(y+.151*sin(angle)-hip)/size;
  reach(b,i+3,mix(-.42,x,grip),h+mix(.24,dy-.042,grip),mix(.11,.301/size,grip),s*.253,h+.134+.092*bend,.099+.055*bend);
  b[i+5].rotation.set(-1.94+.19*turn,-s*.087,-s*.26);
 }
}
function stepOut(a,m,time){
 // Blend back into the live foot pose, even when the player starts moving
 // before the door shuts. Never carry a walker across another traffic lane.
 const k=smooth(.17,.54,time-m.doorAt),mesh=a.mesh;
 if(k>=1||(mesh.position.x-m.x)*cos(m.yaw)+(mesh.position.z-m.z)*sin(m.yaw)<.91)return;
 const snapshots=a.exitPose??=[mesh,...a.joints].map(b=>({b,v:new V(),q:new Q()}));
 for(const {b,v,q} of snapshots){v.copy(b.position);q.copy(b.quaternion)}
 atWheel(a,m,time,false,true);
 for(const {b,v,q} of snapshots){b.position.lerp(v,k);b.quaternion.slerp(q,k)}
}
function gesture(a,kind,props,time){
 const b=a.joints;
 if(kind==='bag'||kind==='case'){
   const train=kind==='case',cycle=Math.cos(a.phase*TAU)*Math.min(1,a.velocity);
   const both=!train&&a.id>=0&&a.id%5===0;
   for(const s of both?[1,-1]:[a.id%2===0?1:-1]){
    const hand=s>0?7:13;
    // Let the Oxford carrier ride the shoulder through a jump. Otherwise
    // a deep landing leaves the elbow fixed up beside the collar.
    const load=a.id<0&&!train?(a.flying?smooth(0,.123,a.flightAge):1-smooth(.12,.42,a.land)):0;
    const shoulder=b[hand].position;
    const z=train?-.213:.038+.094*cycle*s+load*shoulder.z*.62;
    const x=s*(train?.323:.309+.081*load);
    const y=train?.964:.942-.021*Math.min(a.velocity,1)+.016*cycle*cycle+min(0,shoulder.y-1.397)*load;
    reach(b,hand,x,y,z,s*(.281+.074*load),y+.233,z*.59-.078);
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
  const mat=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,opacity:.59,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const g=new T.PlaneGeometry(1,1).rotateX(-PI/2),batch=new T.InstancedMesh(g,mat,3*94);
  const tint=new T.InstancedBufferAttribute(new Float32Array(batch.instanceMatrix.count*4).fill(1),4);
  g.setAttribute('color',tint.setUsage(T.DynamicDrawUsage));
  batch.name='London • Foot contact';batch.frustumCulled=false;batch.count=0;batch.renderOrder=-2;scene.add(batch);
  const matrix=new T.Matrix4(),size3=new V();
  return {clear(){batch.count=0},add(actor,jump){
    const {mesh,feet,style}=actor;
    // Keep the penumbra on the actual floor, widening and softening as the
    // player rises. Shoe contacts vanish well before the core shadow does.
    const floor=jump?.ground??mesh.position.y,height=max(0,mesh.position.y-floor);
    temp.copy(mesh.position);temp.y=floor+.009;
    size3.set(1.04,1,1.34).multiplyScalar(style.height*(1+.33*min(1.6,height)));
    tint.setW(batch.count,1/(1+.94*height));
    batch.setMatrixAt(batch.count++,matrix.compose(temp,mesh.quaternion,size3));
    for(const p of feet){
      const alpha=1-smooth(0,.24,p.y+height);if(alpha<.06)continue;
      temp.copy(p).multiply(mesh.scale).applyQuaternion(mesh.quaternion).add(mesh.position);temp.y=floor+.012;
      size3.set(.435*alpha,1,.695*alpha).multiplyScalar(style.height);
      tint.setW(batch.count,jump?alpha:1);
      batch.setMatrixAt(batch.count++,matrix.compose(temp,mesh.quaternion,size3));
    }
  },finish(){batch.visible=batch.count>0;batch.instanceMatrix.needsUpdate=tint.needsUpdate=true}};
}

export async function buildPeople(scene,ctx){
  const [bytes,map,normals]=await Promise.all([ctx.bytes('people-kit'),ctx.tex('peopleWardrobe'),ctx.tex('peopleFolds')]);
  const lib=library(bytes);map.anisotropy=4;normals.colorSpace=T.NoColorSpace;normals.anisotropy=4;
  const material=new T.MeshStandardMaterial({map,vertexColors:true,alphaTest:.37,roughness:.81,side:T.DoubleSide});
  const close=material.clone();close.normalMap=normals;close.normalScale.set(.85,.85);
  // Soft sky and street spill for characters only. Keep fabric colour and
  // directional fold detail in deep shadow; never add a light to the world.
  const spill={value:0},shopLight={value:0},districtLight={value:0};
  const characterLight=shader=>{
    shader.uniforms.peopleNight=spill;shader.uniforms.shopLight=shopLight;shader.uniforms.districtLight=districtLight;
    shader.fragmentShader='uniform float peopleNight,shopLight,districtLight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float wrap = 0.5 + 0.5 * dot(normal,vec3(-0.47,0.64,0.60));
      float rim = pow(1.0 - clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);
      outgoingLight += diffuseColor.rgb * (0.21 + wrap*wrap) *
        (vec3(0.019,0.022,0.027) + peopleNight * vec3(0.076,0.093,0.132));
      outgoingLight += rim * peopleNight * vec3(0.008,0.012,0.022);
      vec3 worldNormal=inverseTransformDirection(normal,viewMatrix);
      // Window, pavilion and pier light on the skinned position. The
      // skin above an orange collar also catches a small warm bounce.
      if(districtLight!=0.&&peopleNight>.01){
        vec3 pos=cameraPosition-vViewPosition*mat3(viewMatrix);
        if(districtLight<0.){
          vec3 key=vec3(317.35,2.63,56.31)-pos;
          float k=1.-smoothstep(2.32,5.68,length(key));
          float b=.23+.83*max(0.,dot(normalize(key),worldNormal));
          float foot=1.-smoothstep(5.,10.,distance(pos.xz,vec2(285.2,60.)));
          outgoingLight+=peopleNight*(k*b*(diffuseColor.rgb*vec3(1.09,.806,.565)+vec3(.017,.009,.005))
            +foot*(.33+.5*wrap)*(diffuseColor.rgb*vec3(.305,.34,.392)+rim*vec3(.024,.041,.058)));
        }else{
          float pools=max(1.-smoothstep(5.,13.,distance(pos.xz,vec2(-16.,-19.87))),1.-smoothstep(4.,16.,length(pos.xz-vec2(13.,-.8))));
          vec3 tint=mix(vec3(.169,.282,.435),vec3(.51,.31,.195),smoothstep(-19.,8.,pos.x));
          outgoingLight+=peopleNight*pools*((.216+.802*wrap)*tint*diffuseColor.rgb+(.064*tint+.014)*rim);
        }
      }
      float windowLight=abs(worldNormal.z)*.55+.14+.21*wrap;
      outgoingLight += shopLight * windowLight * (diffuseColor.rgb*vec3(.52,.291,.142)+rim*vec3(.036,.018,.006));
      #include <opaque_fragment>`);
  };
  // An overhead amber pool inside the shop, grazing the player as they
  // leave. A much cooler street-side edge keeps navy fabric off the black
  // point at night. Costume and luggage share the light, not the crowd.
  const store={value:new T.Vector4(0,1,0,0)};
  const heroLight=shader=>{
    characterLight(shader);shader.uniforms.store=store;
    shader.fragmentShader='uniform vec4 store;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float bounce=.22+.78*max(0.,dot(worldNormal,store.xyz)*.73+.27);
      outgoingLight+=store.w*(bounce*diffuseColor.rgb*vec3(.97,.56,.245)
        +(.12+.88*rim)*vec3(.045,.021,.006));
      outgoingLight+=peopleNight*(.38+wrap)*(.42+rim)*
        (diffuseColor.rgb*vec3(.107,.135,.193)+rim*vec3(.022,.045,.079));
      // Grazing shop-window edge on dark outfits against the wet street.
      if(districtLight>0.)outgoingLight+=peopleNight*(1.-.7*store.w)*sqrt(rim)*
        mix(vec3(.038,.092,.193),vec3(.188,.105,.061),smoothstep(-.45,.48,normal.x));
      #include <opaque_fragment>`);
  };
  // Retroreflective fabric picks up more of the night spill. Share the
  // pedestrian programme and atlas, rather than adding lights to the scene.
  const highVis=material.clone();
  highVis.onBeforeCompile=material.onBeforeCompile=characterLight;close.onBeforeCompile=heroLight;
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
  // Player slots 0 and 1 are both full resolution; change the skin on
  // the same skeleton so the jump cycle and the travelling bag survive.
  const main=slot(-1),robber=runner(hero),officers=[];
  // The body and trim change together. Retain a single player rig, pose,
  // contact shadow and bag, including through a mid-stride character switch.
  const looks=new Map([['local',{style:hero,meshes:main.meshes,costs:main.costs}]]);
  function cast(id='local'){
    if(main.selected===id)return;
    main.palms?.(0);
    if(!looks.has(id)){
      const {geometry,style}=(id==='queen'||id==='amy'?iconA:iconB)(id,lib);
      const n=geometry.index.count/3;
      looks.set(id,{meshes:[geometry,geometry],costs:[n,n],style});
    }
    Object.assign(main,looks.get(id),{selected:id,icon:id!=='local',palms:null});
    if(!main.actor)return;
    const a=main.actor,s=main.style;a.level=-1;a.style=s;
    a.mesh.scale.set(s.height*s.width,s.height,s.height);
  }
  const targetHand=new V(),armDelta=new V();
  function show(entry,state,level,time,dt,helm=null,gestureName=null,boarding=null,reel=null,take=null,wrist=null,ride=null,reduced=false){
    const {id,meshes,officer}=entry,nightRun=id<0&&!!take;
    const style=nightRun&&!take.city&&!entry.icon?robber:entry.style;
    if(!meshes[level]){
      const base=lib.assemble(style,nightRun?0:level);
      meshes[level]=nightRun&&!take.city||officer?dress(base,style,level):base;
      entry.costs[level]=meshes[level].index.count/3;
    }
    if(!entry.actor){
      entry.actor=rig(meshes[level],id<0?close:officer?highVis:material,style,id);people.add(entry.actor.mesh);
      if(officer){entry.actor.officer=true;entry.actor.mesh.name='Night Run • Police '+(id-240)}
      if(id<0){
        const chest=entry.actor.joints[2];luggage(chest);
        entry.wear=kitbag(entry.actor,chest.children[0],heroLight);
      }
    }
    const a=entry.actor,m=a.mesh;
    if(a.level!==level){m.geometry=meshes[level];a.level=level}
    if(nightRun&&!entry.costumed){
      entry.costume=belt(a.joints[0]);entry.costumed=true;
    }
    const speed=clamp((state.speed||0)*(1-.781*(state.attention||0)),0,id<0||officer?7.25:5.8);
    a.velocity=a.velocity===null||time-a.last>.25?speed:mix(a.velocity,speed,1-Math.exp(-dt*22));
    a.last=time;m.visible=true;
    if(id<0)a.joints[15].scale.setScalar(1);
    if(ride?.active){atWheel(a,ride,time,reduced);a.velocity=0;entry.wear(null,true);return}
    if(a.atWheel){m.scale.set(style.height*style.width,style.height,style.height);a.atWheel=false}
    if(helm){atHelm(a,ctx.launchMesh,helm,time,boarding,reel,dt);entry.wear(null);return}
    m.position.set(state.x,state.y||0,state.z);m.rotation.set(0,PI-(state.yaw||0),0);
    const surrender=nightRun&&take.phase==='busted'?smooth(0,.51,take.after??0):0;
    const loading=take?.city?state.packing||0:nightRun&&take.phase==='lift'&&(take.loading||take.depart>.52)?
      smooth(.491,.674,state.grab)*(1-smooth(0,.163,state.grab-(take.depart??state.grab))):0;
    const cue=state.poseAge??(nightRun&&take.phase==='run'?take.heroBeat:null);
    const wave=state.hero==='queen'&&cue!=null?smooth(.16,.5,cue)*(1-smooth(2.42,2.83,cue)):0;
    if((wave||surrender)&&!entry.palms)entry.palms=palms(m.geometry);
    if(id<0)entry.palms?.(wave||surrender);
    pose(a,time,dt,id<0?state:null,surrender,state.panic||0,loading);
    if(id<0&&wrist&&loading>0){
     const b=a.joints,s=b[13].position,h=b[15].position,e=b[14].position;
     const g=m.worldToLocal(targetHand.copy(wrist)),delta=armDelta.subVectors(g,s);
     if(delta.length()>.815)g.copy(s).add(delta.setLength(.815));
     reach(b,13,mix(h.x,g.x,loading),mix(h.y,g.y,loading),mix(h.z,g.z,loading),
      mix(e.x,(g.x+s.x)*.5-.071,loading),mix(e.y,(g.y+s.y)*.5-.082,loading),mix(e.z,(g.z+s.z)*.46,loading));
    }
    if(id<0&&state.asking>0){
     // An open hand towards the countertop. The player stays mobile.
     const v=state.asking,b=a.joints,h=b[9].position,e=b[8].position;
     reach(b,7,mix(h.x,.266,v),mix(h.y,1.235,v),mix(h.z,.61,v),mix(e.x,.417,v),mix(e.y,1.126,v),mix(e.z,.283,v));
    }
    if(id<0&&state.toy&&!gestureName)liftToy(a,state,reach,time);
    if(id<0&&cue!=null)signatures(a.joints,state,reach,cue);
    if(officer&&state.encore!=null)signatures(a.joints,{hero:state.fan?'freddie':'salute'},reach,state.encore);
    if(gestureName)gesture(a,gestureName,props,time);
    if(state.attention){
     const b=a.joints;b[3].rotation.y-=(state.glance||0)*.87;b[3].rotation.x-=state.attention*.076;
     if(state.wave&&!state.panic&&!gestureName){
      const u=state.wave,w=Math.sin(time*14.3+a.offset),hand=b[9].position,elbow=b[8].position;
      reach(b,7,mix(hand.x,.47+.179*w,u),mix(hand.y,1.93+.033*w,u),mix(hand.z,.192,u),mix(elbow.x,.433,u),mix(elbow.y,1.638,u),mix(elbow.z,.119,u));
     }
    }
    if(reel?.carrying){
     reach(a.joints,13,-.181,1.101,.326,-.357,1.12,.054);
     reel.hand=new V(-.18,1.16,.409).multiply(m.scale).applyQuaternion(m.quaternion).add(m.position);
    }
    if(ride&&!reduced&&ride.doorAt!=null&&time-ride.doorAt<.54&&!state.toy?.out&&!state.jump.air&&cue==null&&!gestureName&&surrender===0){
     stepOut(a,ride,time);
     if(a.atWheel&&time-ride.doorAt<.34){entry.wear(null,true);return}
    }
    const bag=entry.wear?.(state,nightRun||entry.icon||state.inCity);
    if(bag&&state.grab<.4&&!gestureName)grasp(a.joints,bag,state.grab);
    if(level!==2)contact.add(a,id<0?state.jump:null);
  }
  let arcade;
  return function update(frame){
    let {time,dt,player,peds=[],camera,night=0,driving=false,launch,boarding,reel,selfie=false,shower=0,place,shopping=false,take,insideShop=false,wrist=null,patrol=null}=frame;
    if(patrol?.toy&&!arcade)arcade=midway(people,ctx);
    dt=clamp(dt||0,0,.1);contact.clear();props.clear();spill.value=night;
    material.emissive.setRGB(.002+night*.007,.002+night*.008,.003+night*.013);
    close.emissive.copy(material.emissive).multiplyScalar(1.3);
    highVis.emissive.copy(material.emissive);highVis.color.setScalar(1+1.17*night);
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
    shopLight.value=winter?night:0;districtLight.value=place==='old'?1:place?0:-1;
    const lamp=store.value;lamp.w=0;
    if(place==='old'&&player){
      const dx=-57.5-player.x,dz=-47.45-player.z;
      const inside=smooth(-3.9,.98,dz)*(1-smooth(9.4,10.6,dz))*(1-smooth(5.7,6.68,abs(dx)));
      lamp.set(clamp(dx,-1.8,1.8),2,clamp(dz-1,-3,1.3),0).normalize();
      lamp.w=inside*(.43+.57*night);
      const spill=(1-smooth(2.8,12.17,abs(player.x+44.7)))*(1-smooth(1.42,5.7,abs(player.z+40.25)));
      if(spill>0){lamp.set(-.872,.885,-.869,0).normalize();lamp.w=.492*night*spill}
    }
    if(insideShop)lamp.set(.31,.66,.68,.68+.32*night);
    // Allow room for instanced accessories and soft contact patches as well
    // as the bodies in the 200k ordinary-walk budget.
    let remaining=busy&&!ctx.compact?287000:188400;
    cast(player?.hero);
    if(driving&&ctx.launchMesh){show(main,player,0,time,dt,launch,null,boarding,reel);remaining-=main.costs[0]}
    else if(patrol&&frame.motor?.active&&frame.motor.kind&&!frame.cockpit){
      show(main,player,0,time,dt,null,null,null,null,take,null,frame.motor,frame.reduced);
      remaining-=main.costs[0];
    }else if(player&&player.visible!==false){
      const level=take&&!take.city?1:0;
      show(main,player,level,time,dt,null,selfie&&take?.phase!=='busted'?'selfie':shopping?'bag':null,null,reel,take,wrist,
       patrol&&frame.motor?.kind&&!frame.motor.active?frame.motor:null,frame.reduced);
      remaining-=main.costs[level];
    }else if(main.actor)main.actor.mesh.visible=false;
    main.costume?.(!!take&&!take.city&&!main.icon&&!driving&&take.phase!=='busted');
    camera.updateWorldMatrix(true,false);cameraPos.setFromMatrixPosition(camera.matrixWorld);
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    // Officers have stable IDs and take priority over background walkers,
    // including when there is no crowd or the player is in first person.
    for(const e of officers)if(e?.actor)e.actor.mesh.visible=false;
    for(const p of patrol?.officers||take?.officers||[]){
      if(!p.visible)continue;
      bounds.center.set(p.x,(p.y||0)+.94,p.z);
      const d=cameraPos.distanceToSquared(bounds.center);
      if(d>92*92||!frustum.intersectsSphere(bounds))continue;
      if(Math.abs(cameraPos.y-p.y-1.29)<1.04&&(cameraPos.x-p.x)**2+(cameraPos.z-p.z)**2<.234)continue;
      const e=officers[p.id]??(officers[p.id]={id:240+p.id,style:uniform(p.id%3),officer:true,costs:[],meshes:[]});
      const level=d<(e.actor?.level===0?15:13)**2?0:d<(e.actor?.level===1?37:33)**2?1:2;
      show(e,p,level,time,dt);remaining-=e.costs[level];
    }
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
      const holding=entry.state.panic>.05?null:entry.state.waiting?'rushes':shower>.23+(entry.id*17%53)/70&&entry.id%3!==0?'rain':
        entry.state.shop?'bag':entry.state.train?'case':!entry.state.wave&&(entry.state.pause||entry.id%8===1&&entry.distance<25*25)?'phone':null;
      remaining-=entry.costs[level];show(entry,entry.state,level,time,dt,null,holding);
    }
    arcade?.(frame,main.actor);
    contact.finish();props.finish();
  };
}
