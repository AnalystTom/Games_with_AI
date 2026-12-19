// A waterman's passage, not a simulation of safe navigation. Follow the ebb
// through the open span at 21 m, clear of the fixed scenery and moored craft.
import * as T from 'three';
import {clamp} from './city.mjs';
import {head,upstreamStart,upstreamEnd} from './estuary.mjs';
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
 const u=Math.min(t+5.65,23.5),x=-43+u*3.676+13.2*ramp(6.5,11.2,u)+10.5*ramp(10,15,u);
 const wall=head*ramp(upstreamStart,upstreamEnd,x)*(1-ramp(-3.4,8.55,x));
 const rapid=ramp(-5,8,x)*(1-ramp(16,27,x));
 o.x=x;o.z=21+.33*sin(u*.561)+.7*sin(.172*u);o.y=-8.25+wall+.053*sin(t*2.42)+rapid*(.235+.116*sin(t*5.93));
 o.yaw=PI*.5+.034*cos(.46*u)+rapid*.029*sin(t*4);
 o.roll=.023*sin(t*1.645)+rapid*.067*sin(t*4.47);o.pitch=.009*cos(2.19*t)+rapid*.06*cos(5.12*t)-.091*ramp(-5,2,x)*(1-ramp(4,11,x));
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
 const yaw=trip.yaw=r.yaw+turn*(-PI+.321)+(fp?pan:clamp(pan,-.103-clearance*PI,.103+clearance*PI));
 const pitch=.218-.226*approach+.149*turn+r.tilt+(fp?.39*r.pitch*lean:0);
 const crane=(fp?0:1)*(1-ramp(-20,-1,x)*(1-ramp(5,28,x)));
 let d=fp?.37:-6.74-3.84*crane;
 if(!fp){
  d*=1-.43*ramp(-17,-1,x)*(1-ramp(0,14,x));
  // Draw the camera *out* as well as up: keep the wherry in the lower
  // third without losing the roofline or the face of the bridge.
  d-=18.16*climb;
 }
 const cy=r.y+(fp?1.25:2.31+2.284*crane+9.98*climb);
 camera.position.set(r.x+sin(yaw)*d,cy,r.z-cos(yaw)*d);
 const follow=pitch-.116-.165*crane-.138*climb;
 const reveal=Math.atan2(r.y+.32-cy,-d)+.246+r.tilt;
 camera.rotation.set(fp?pitch:follow+(reveal-follow)*ramp(27,44,x),-yaw,(fp?.46:.21)*r.roll*lean,'YXZ');
 camera.fov=((fp?65:57)+(ratio<1?16:0))/trip.zoom;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
export function buildWherry(work){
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
 const rub=new T.MeshStandardMaterial({color:0xb99b6c,roughness:.92});
 for(let i=0;i<5;i++){
  const m=new T.Mesh(new T.TorusGeometry(.163+i*.015,.011,6,32),rub);
  m.rotation.x=PI/2;m.scale.x=1.31;m.position.set(1.845,.552+.0038*i,.029);boat.add(m);
 }
 // A horn lantern clips to the prow; the waterman sits by the paired oars.
 g.lathe('wood',0x4a311d,3.26,0,[[.066,.38],[.054,.973],[.066,1.045]],8);
 g.box('metal',0x442d1c,2.807,.736,0,.19,.047,.181);
 g.box('wick',0xffd48a,2.807,.866,0,.132,.224,.132);
 g.lathe('metal',0x463426,2.807,0,[[.14,.973],[.142,1.003],[.061,1.087],[.036,1.1]],4,1,true,PI/4);
 for(let a of [-1,1])for(let b of [-1,1])g.box('metal',0x33272b,2.807+a*.075,.866,.075*b,.022,.248,.022);
 g.lathe('lime',0x5d3d2c,-1.28,0,[[.235,.49],[.226,.955],[.14,1.114]],10);
 g.lathe('lime',0x984e26,-1.28,0,[[.201,.714],[.226,.93],[.135,1.091]],9);
 g.lathe('lime',0xe2c392,-1.28,0,[[.087,1.03],[.172,1.117],[.093,1.165]],10);
 g.lathe('lime',0xa77b52,-1.274,0,[[.091,1.108],[.114,1.27],[.089,1.384]],10);
 g.lathe('wood',0x281e1c,-1.274,0,[[.193,1.284],[.191,1.323],[.118,1.331],[.091,1.461]],9);
 for(let s of [-1,1]){
  g.brace('lime',0x854128,.178*s,.141,-1.24,.949,-.899,.71,.136);
  g.box('wood',0x433434,-1.027,.538,s*.104,.42,.133,.144);
  const a=g.sub(-.913,.138*s,-PI/2-.346*s);
  a.brace('wood',0xa1764b,0,.065,0,.701,2.074*s,.115,.071);a.brace('wood',0x7e512c,0,.13,1.992*s,.145,2.51*s,-.052,.114);
 }
 work.flush('Passage · lamp and wherry',boat);boat.visible=false;
 return ride=>{boat.visible=!!ride;if(!ride)return;boat.position.set(ride.x,ride.y,ride.z);boat.rotation.set(ride.roll,PI*.5-ride.yaw,ride.pitch,'YZX')};
}
