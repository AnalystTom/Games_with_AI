// A waterman's passage, not a simulation of safe navigation. Follow the ebb
// through the open span at 21 m, clear of the fixed scenery and moored craft.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';
import {clamp} from './city.mjs';
import {head,upstreamStart,upstreamEnd} from './estuary.mjs';
import {wherryCostume} from './marketLife.mjs';
const {PI,sin,cos,abs}=Math;
const ramp=(a,b,v)=>{const f=clamp((v-a)/(b-a));return f*f*(3-2*f)};
export const notes=[
 {name:'Nonsuch House',z:41.5,view:1,evidence:'An ornate house stood over the former drawbridge. Visscher’s 1616 panorama already shows the domes. A later drawing shows the turrets and passage in detail.',guess:'The paint, gilding, heraldry and sundials are an interpretation of later engravings.'},
 {name:'Chapel House',z:-14,view:2,evidence:'The old chapel had ceased to be a place of worship in 1548. By 1553 it was leased as a house, shop and warehouse.',guess:'The carved façade follows a retrospective drawing. The grape sign, shopkeeper and stock are imagined.'},
 {name:'Stone Gate',z:115,view:6,evidence:'Visscher’s 1616 panorama shows this southern gate on the approach from Southwark. The grisly display above the gate is omitted here.',guess:'You can walk straight through here. The gradient, gate furniture and street width are adjusted for access.'},
 {name:'The starlings',z:21,ride:true,evidence:'Timber piles and massive stone supports narrowed the flowing Thames, making the ride through the bridge notorious.',guess:'The white water represents a strong ebb, not a measured water level. Our boat is guided; the line and timing are invented.'}
];
export function sampleTide(o,t){
 // Current gathers just before the arch then falls away on the downstream side.
 // Bleed off speed into the downstream eddy instead of hitting a hard stop.
 const u=t+5.65-.049*Math.max(0,t-12.9)**2,x=-43+u*3.676+13.2*ramp(6.5,11.2,u)+10.5*ramp(10,15,u);
 const wall=head*ramp(upstreamStart,upstreamEnd,x)*(1-ramp(-3.4,8.55,x));
 const rapid=ramp(-5,8,x)*(1-ramp(16,27,x));
 o.x=x;o.z=21+.33*sin(u*.561)+.7*sin(.172*u);o.y=-8.25+wall+.053*sin(t*2.42)+rapid*(.235+.116*sin(t*5.93));
 o.yaw=PI*.5+.034*cos(.46*u)+rapid*.029*sin(t*4);
 o.roll=.023*sin(t*1.645)+rapid*.067*sin(t*4.47);o.pitch=.009*cos(2.19*t)+rapid*.06*cos(5.12*t)-.091*ramp(-5,2,x)*(1-ramp(4,11,x));
 // The same stroke drives the hands, blade tracks in the water and sound.
 // Ship both sculls along the hull before entering the narrow span.
 const phase=2*PI*(t/2.37+.029),fold=ramp(-20,-13,x)*(1-ramp(14.5,23,x));
 const catchWater=ramp(-.08,.29,sin(phase))*(1-fold);
 o.sweep=.506*cos(phase)*(1-fold)+fold*1.133;
 o.dip=.153+.264*catchWater-.053*fold;
 o.stroke=catchWater;o.scullX=-1.553+1.864*sin(o.sweep)*cos(o.dip);
 o.scullZ=.709+1.864*cos(o.sweep)*cos(o.dip);
 o.t=t;o.rapid=rapid;return o;
}
export function seeTide(trip,camera,ratio){
 const r=trip.passage,fp=trip.first||trip.photo;
 trip.who.visible=false;
 const x=r.x,turn=ramp(16,44,x),approach=ramp(-33,-8,x),climb=ramp(24,58,x);
 const lean=trip.world.reduced?0:1;
 // Narrow the third-person orbit in the arch. A passenger can still
 // turn freely, without steering a six-metre camera boom into the stone.
 const clearance=ramp(5,21,abs(x));
 const pan=Math.atan2(sin(r.pan),cos(r.pan));
 const yaw=trip.yaw=r.yaw+turn*(-PI+.321)+(fp?pan-.045*(1-turn):clamp(pan,-.103-clearance*PI,.103+clearance*PI));
 const pitch=.218-.226*approach+.149*turn+r.tilt+(fp?.39*r.pitch*lean-.068*(1-turn):0);
 const crane=(fp?0:1)*(1-ramp(-20,-1,x)*(1-ramp(5,28,x)));
 let d=fp?-2.412:-6.74-3.84*crane;
 if(!fp){
  d*=1-.43*ramp(-17,-1,x)*(1-ramp(0,14,x));
  // Draw the camera *out* as well as up: keep the wherry in the lower
  // third without losing the roofline or the face of the bridge.
  d-=18.16*climb;
 }
 // Seat the passenger aft, just to one side of the waterman. Free look
 // turns the head at that seat, not the seat through the waterman's back.
 const cy=r.y+(fp?1.477-.96*r.pitch*lean:2.31+2.284*crane+9.98*climb);
 const axis=fp?r.yaw:yaw,side=fp?.414:0;
 camera.position.set(r.x+sin(axis)*d+side*cos(axis),cy,r.z-cos(axis)*d+side*sin(axis));
 const follow=pitch-.116-.165*crane-.138*climb;
 const reveal=Math.atan2(r.y+.32-cy,-d)+.246+r.tilt;
 camera.rotation.set(fp?pitch:follow+(reveal-follow)*ramp(27,44,x),-yaw,(fp?.46:.21)*r.roll*lean,'YXZ');
 camera.fov=((fp?70:57)+(ratio<1?16:0))/trip.zoom;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
export function buildWherry(work,ctx){
 const boat=new T.Group();boat.name='1630 · ride the ebb';work.root.add(boat);
 const g=work.frame(),beam=x=>.83*Math.max(0,1-(x/3.378)**2)**.72+.019;
 const plank=(x,s,v)=>[x,.062+.512*v+.297*(x/3.36)**2,s*beam(x)*(.72+.28*v)];
 const tone=[0x4c3325,0x78412a,0x764331,0x804935,0x865c36,0x915d3e,0x2b4840,0xc39950];
 for(let i=0;i<30;i++){
  const a=-3.358+i*.2238,b=a+.2238;
  for(let s of [-1,1]){
   for(let j=-3;j<8;j++){
    const p=plank(a,s,j/8),q=plank(b,s,j/8),u=plank(b,s,(j+1)/8),v=plank(a,s,(j+1)/8);
    u[2]+=s*.008;v[2]+=s*.008;
    g.q('wood',tone[Math.max(0,j)],s>0?[p,q,u,v]:[q,p,v,u]);
    const inner=[p,q,u,v].map(([x,y,z])=>[x,y,z-s*.023]);
    g.q('wood',j===7?0x6c462b:0x583725,s>0?inner.reverse():inner);
   }
   g.brace('wood',0xb5874a,beam((a+b)*.5)*s,.069,a,plank(a,s,1)[1],b,plank(b,s,1)[1],.037);
  }
  g.q('wood',0x523a23,[plank(a,-1,.15),plank(a,1,.15),plank(b,1,.15),plank(b,-1,.15)]);
 }
 for(let x=-2.89;x<3;x+=.467){
  g.box('wood',0x624027,x,.167+.27*(x/3.36)**2,0,.059,.062,beam(x)*1.56);
  for(let s of [-1,1]){
   const p=plank(x,s,.19),q=plank(x,s,1),a=g.sub(x,0,-PI/2);
   a.brace('wood',0x7e502a,0,.065,p[2]-s*.051,p[1],q[2]-s*.05,q[1],.054);
  }
 }
 for(let x of [-2.32,-1.23,.76,1.86,2.72]){
  const y=.426+.211*(x/3.36)**2;
  g.box('wood',0x986944,x,y,0,.302,.059,beam(x)*1.78);
  for(let s of [-1,1])g.lathe('metal',0x514832,x+.07,s*beam(x)*.788,[[.015,y+.023],[.013,y+.037]],8);
 }
 // An irregular laid coil with two free ends on the forward thwart.
 const line=[new T.Vector3(1.96,.54,.55),new T.Vector3(1.76,.54,.35)];
 for(let j=0;j<87;j++){
  const a=j*.363,r=.25-j*.00144;
  line.push(new T.Vector3(1.84+(.53*r+.006*cos(3*a))*sin(a),.549+.00029*j+.005*cos(a*2.11),.012+r*cos(a)));
 }
 line.push(new T.Vector3(1.96,.592,.048),new T.Vector3(2.136,.473,-.186),new T.Vector3(2.327,.277,-.142));
 const coil=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(line),247,.0121,7,false),new LitSurface({color:0xa88451,roughness:.93}));
 coil.castShadow=coil.receiveShadow=true;boat.add(coil);
 // A horn lantern clips to the prow; the waterman sits by the paired oars.
 g.lathe('wood',0x4a311d,3.26,0,[[.066,.38],[.054,.973],[.066,1.045]],8);
 g.box('metal',0x442d1c,2.807,.736,0,.19,.047,.181);
 g.box('wick',0xffd48a,2.807,.866,0,.132,.224,.132);
 g.lathe('metal',0x463426,2.807,0,[[.14,.973],[.142,1.003],[.061,1.087],[.036,1.1]],4,1,true,PI/4);
 for(let a of [-1,1])for(let b of [-1,1])g.box('metal',0x33272b,2.807+a*.075,.866,.075*b,.022,.248,.022);
 for(const s of [-1,1]){
  g.box('metal',0x402e24,2.807,.857,s*.078,.147,.014,.014);
  g.box('metal',0x402e24,2.739,.857,s*.036,.014,.217,.009);
  g.box('wood',0x433434,-1.504,.547,s*.116,.534,.164,.162);
  g.brace('wood',0x473330,s*.119,.14,-1.733,.541,-1.875,.199,.143);
  g.box('wood',0x281f1b,-1.935,.212,s*.119,.263,.093,.145);
  for(const x of [-1.49,-1.617])g.lathe('wood',0x60442b,x,.709*s,[[.021,.64],[.019,.826]],7);
 }
 work.flush('Passage · lamp and wherry',boat);boat.visible=false;
 const row=waterman(boat,work,ctx);
 // The chapter's street lighting is already baked before this moving boat
 // exists. Give its boards a separate local bake from the little horn lamp.
 boat.traverse(m=>{
  if(!m.isMesh||m.isSkinnedMesh||!m.material.vertexColors||!m.material.isMeshStandardMaterial)return;
  const p=m.geometry.attributes.position,spill=new Uint8Array(p.count);
  if(m.parent===boat)for(let i=0;i<p.count;i++){
   const d=(p.getX(i)-2.81)**2+(p.getY(i)-.86)**2+p.getZ(i)**2;
   spill[i]=Math.round(255*clamp((1-d/3)*.41/(.37+d)));
  }
  m.geometry.setAttribute('spill',new T.BufferAttribute(spill,1,true));
 });
 return ride=>{
  boat.visible=!!ride;if(!ride)return;
  boat.position.set(ride.x,ride.y,ride.z);boat.rotation.set(ride.roll,PI*.5-ride.yaw,ride.pitch,'YZX');row(ride);
 };
}

// The rower faces aft. Each grip is attached to its scull, not the sleeve.
// Solve the elbows from the two end points so the hands stay on the looms.
function waterman(boat,work,ctx){
 const part=name=>{const p=new T.Group();p.name=name;boat.add(p);return p};
 const g=work.frame(),torso=part('Waterman · doublet');torso.position.set(-1.258,.518,0);
 const look=wherryCostume(ctx,torso);
 const limb=(name,a,b,cuff)=>{
  const p=part(name);g.lathe('lime',0x973d21,0,0,[[a,.0],[a*1.14,.14],[b*1.13,.74],[b,1.02]],9);
  if(cuff)g.lathe('lime',0xe7c995,0,0,[[b*1.2,.789],[b*1.07,.92]],9);
  work.flush(name,p);return p;
 };
 const up=new T.Vector3(0,1,0),v=new T.Vector3();
 const connect=(p,a,b)=>{v.subVectors(b,a);p.position.copy(a);p.scale.y=v.length();p.quaternion.setFromUnitVectors(up,v.normalize())};
 const rigs=[-1,1].map(s=>{
  const oar=part(s<0?'Port scull':'Starboard scull');oar.position.set(-1.553,.742,.709*s);
  const shaft=g.sub(0,0,-PI/2);
  shaft.brace('wood',0xb98148,0,.049,-.641,0,1.796,0,.055);
  for(const [a,b,t,c] of [[-.613,-.398,.049,0x654327],[-.081,.103,.074,0x593a29],[.101,.15,.066,0xc9a970],[.161,.18,.065,0x903729]])shaft.brace('wood',c,0,t,a,0,b,0,t);
  shaft.slab('wood',0x9a602c,0,.037,[[1.457,-.022],[2.068,-.098],[2.068,.098],[1.457,.022]]);
  shaft.brace('wood',0x6b4628,0,.052,1.45,0,1.916,0,.041);
  shaft.brace('wood',0x673821,0,.044,1.991,0,2.07,0,.191);
  g.lathe('lime',0xc78b5f,0,-.523,[[.018,-.05],[.049,-.026],[.047,.035],[.018,.055]],8,1.27);
  work.flush('Wherry · oar',oar);
  return {s,oar,upper:limb('Sleeve',.081,.058,false),lower:limb('Cuff',.062,.048,true)};
 });
 const shoulder=new T.Vector3(),hand=new T.Vector3(),mid=new T.Vector3(),dir=new T.Vector3(),bend=new T.Vector3();
 return r=>{
  look(r);torso.rotation.z=.064+.293*sin(r.sweep);torso.rotation.x=.013*sin(3.66*r.t)-.34*r.roll;
  for(const {s,oar,upper,lower} of rigs){
   oar.rotation.set(r.dip,s>0?r.sweep:PI-r.sweep,s*(1-r.stroke)*1.29,'YXZ');
   hand.set(0,0,-.523).applyQuaternion(oar.quaternion).add(oar.position);
   shoulder.set(-.02,.45,s*.182).applyQuaternion(torso.quaternion).add(torso.position);
   dir.subVectors(hand,shoulder);const d=dir.length();dir.normalize();
   bend.set(.34,-1,s*.71);bend.addScaledVector(dir,-bend.dot(dir)).normalize();
   mid.lerpVectors(shoulder,hand,.5).addScaledVector(bend,Math.sqrt(Math.max(.0001,.305**2-.25*d*d)));
   connect(upper,shoulder,mid);connect(lower,mid,hand);
  }
 };
}
