// Small pieces of close-range costume which read against a busy street.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const up=new T.Vector3(0,1,0),v=new T.Vector3(),q=new T.Quaternion();
function parts(){
 const items=[];
 function part(g,tint,position,quaternion){
  if(g.index)g=g.toNonIndexed();g.deleteAttribute('uv');
  const color=new T.Color(tint),colors=new Float32Array(g.getAttribute('position').count*3);
  for(let i=0;i<colors.length;i+=3)color.toArray(colors,i);
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  if(quaternion)g.applyQuaternion(quaternion);
  if(position)g.translate(...position);items.push(g);
 }
 function line(a,b,r,c,flat=false){
  const l=v.subVectors(b,a).length();q.setFromUnitVectors(up,v.normalize());
  part(flat?new T.BoxGeometry(r,l,.007):new T.CylinderGeometry(r,r,l,6),c,v.lerpVectors(a,b,.5).toArray(),q);
 }
 function box(x,y,z,w,h,d,r,c){part(new RoundedBoxGeometry(w,h,d,2,r),c,[x,y,z]);}
 return {part,box,line,done:()=>mergeGeometries(items)};
}
export function luggage(spine){
 const g=parts(),p=(...args)=>new T.Vector3(...args);
 // Strap runs from the left shoulder through coloured tape to an offset waxed
 // canvas camera bag; both follow the animated spine, not the actor's root.
 const path=[p(.119,.188,.008),p(.105,.171,-.088),p(.072,.103,-.139),p(-.021,-.013,-.153),p(-.133,-.159,-.14)];
 for(let i=1;i<path.length;i++)g.line(path[i-1],path[i],.046,0x192732,true);
 g.line(p(.117,.188,.008),p(.104,.147,.101),.047,0x192732,true);
 g.line(p(.105,.147,.101),p(.018,.027,.165),.046,0x172433,true);
 g.line(p(.018,.027,.165),p(-.164,-.181,.115),.046,0x172433,true);
 g.box(-.07,-.188,-.161,.324,.18,.11,.047,0x142331);
 g.box(-.07,-.174,-.202,.326,.104,.05,.016,0x344353);
 g.box(-.07,-.183,-.23,.291,.009,.005,.002,0xcf7650);
 g.box(.028,-.198,-.23,.053,.041,.012,.006,0xe3cd94);g.box(.028,-.198,-.238,.04,.028,.004,.002,0x39434e);
 g.box(-.148,-.195,-.234,.032,.085,.008,.004,0x131b25);
 const m=new T.Mesh(g.done(),new T.MeshStandardMaterial({vertexColors:true,roughness:.72}));m.name='Day bag • waxed canvas';m.receiveShadow=true;spine.add(m);
}
function brolly(){
 const g=parts(),p=(...args)=>new T.Vector3(...args);
 const colour=0xd8e2eb,w=0.62;
 g.line(p(0,-.089,0),p(0,.931,0),.008,0x8b98a1);
 g.line(p(0,-.151,0),p(0,.037,0),.019,0x344354);
 g.line(p(0,.864,0),p(0,.946,0),.014,0x283239);
 const pp=(t,r)=>{
  const x=t*Math.PI*.25,bow=Math.sin((t%1)*Math.PI);
  return p(Math.sin(x)*r*w,.892-.25*r*r+.042*r*bow,Math.cos(x)*r*w);
 };
 const xyz=[];for(let i=0;i<8;i++){
  for(let k=0;k<3;k++)for(let j=0;j<4;j++){
   const s=i+j/4,r=k/3;let a=pp(s,r),b=pp(s+.25,r),c=pp(s+.25,r+1/3),d=pp(s,r+1/3);
   for(let t of [a,b,d,b,c,d])xyz.push(...t.toArray());
  }
  for(let k=0;k<3;k++)g.line(pp(i,k/3),pp(i,(k+1)/3),.0034,0x6e7879);
  g.line(p(0,.661,0),pp(i,.49),.0036,0x38414d);
 }
 const skin=new T.BufferGeometry();skin.setAttribute('position',new T.Float32BufferAttribute(xyz,3));skin.computeVertexNormals();g.part(skin,colour);return g.done();
}
// Small props use the animated hand as the origin. The same indexed instance
// budget covers a street full of shoppers; no individual stabilising lights.
function paperBag(){
 const g=parts(),point=(...a)=>new T.Vector3(...a);
 const face=0xfff8e6;
 for(const side of [-1,1]){
  g.part(new T.BoxGeometry(.006,.313,.358),face,[side*.061,-.289,0]);
  g.part(new T.BoxGeometry(.006,.021,.361),0xb9a47f,[side*.064,-.401,0]);
  g.part(new T.BoxGeometry(.006,.011,.363),0xffefe0,[side*.064,-.371,0]);
  g.part(new T.BoxGeometry(.006,.012,.087),0x5c483c,[side*.064,-.244,0]);
  g.part(new T.BoxGeometry(.006,.012,.04),0x5c483c,[side*.064,-.268,0]);
  g.part(new T.BoxGeometry(.124,.315,.006),0xbbb096,[0,-.289,side*.179]);
  for(const sign of [-1,1]){
   g.line(point(.062*side,-.165,sign*.081),point(.023*side,-.026,sign*.058),.0054,0xb9a177);
   g.line(point(.023*side,-.026,sign*.058),point(.012*side,0,0),.0054,0xfef4d1);
  }
 }
 g.part(new T.BoxGeometry(.126,.013,.358),0x655553,[0,-.146,0]);
 g.part(new T.OctahedronGeometry(.074).scale(.55,1.05,1.63),0xfff1d9,[.018,-.14,-.054]);
 return g.done();
}
function weekendCase(){
 const g=parts(),pt=(...a)=>new T.Vector3(...a);
 // The long handle is extended and angled back towards the wheels.
 for(const s of [-1,1]){
  g.line(pt(s*.067,0,0),pt(s*.067,-.422,-.196),.009,0xb8bfbe);
  g.part(new T.CylinderGeometry(.044,.044,.042,9).rotateZ(Math.PI/2),0x222327,[s*.143,-.799,-.483]);
 }
 g.line(pt(-.086,0,0),pt(.086,0,0),.016,0x16171b);
 g.part(new RoundedBoxGeometry(.364,.499,.223,1,.037).rotateX(.455),0xb3bdc8,[0,-.568,-.324]);
 for(let i=-2;i<=2;i++)g.part(new T.BoxGeometry(.018,.393,.009).rotateX(.455),0x687785,[i*.059,-.519,-.423]);
 g.part(new T.BoxGeometry(.067,.113,.008).rotateX(.543),0xffec93,[-.095,-.39,-.365]);
 return g.done();
}
export function accessories(scene){
 const device=parts();device.box(0,0,0,.079,.162,.011,.009,0x202428);device.box(0,.001,-.006,.069,.15,.0015,.001,0x3382ae);
 device.box(-.019,.051,.006,.032,.045,.006,.003,0x090b0f);
 const phone=new T.InstancedMesh(device.done(),new T.MeshStandardMaterial({vertexColors:true,roughness:.29}),60);
 const umbrella=new T.InstancedMesh(brolly(),new T.MeshStandardMaterial({vertexColors:true,roughness:.433,side:T.DoubleSide}),64);
 const col=[0x541736,0x182634,0x1c4c5c,0x963e22,0x253049,0xf2b050,0x551d2d,0x346053,0x34334a,0x2d2935].map(x=>new T.Color(x));
 const bags=new T.InstancedMesh(paperBag(),new T.MeshStandardMaterial({vertexColors:true,roughness:.6}),128);
 const cases=new T.InstancedMesh(weekendCase(),new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.18}),48);
 const paper=[0xefe3bf,0x9b1029,0x375843,0xffc733,0x95dce7,0x422143,0xd8483e,0xffe4da].map(c=>new T.Color(c));
 const batches=[phone,umbrella,bags,cases];
 for(let m of batches){m.frustumCulled=false;m.receiveShadow=true;m.castShadow=true;scene.add(m);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0}
 phone.name='City • phones';umbrella.name='City • shower shelters';bags.name='West End • paper carriers';cases.name='Terminus • cabin luggage';
 const transform=new T.Matrix4(),size=new T.Vector3();
 return {clear(){for(const b of batches)b.count=0},hold(actor,kind,pos){
  const rain=kind==='rain',shop=kind==='bag',train=kind==='case',batch=shop?bags:train?cases:rain?umbrella:phone;
  if(batch.count>=batch.instanceMatrix.count)return;
  const i=batch.count++,m=actor.mesh;
  v.copy(pos).multiply(m.scale).applyQuaternion(m.quaternion).add(m.position);
  if(shop||train){
   const id=actor.id<0?3:actor.id,side=pos.x>0?1:-1;
   const scale=shop?.84+.068*(id%5):1;
   const sway=shop?.154*Math.sin(6.283*actor.phase)*Math.min(actor.velocity,1)*side:0;
   q.setFromEuler(new T.Euler(sway,m.rotation.y+side*(shop?.116:.044),side*(shop?.089:.012),'YXZ'));
   size.set(scale,train?(v.y-m.position.y)/.842:scale,scale);
   transform.compose(v,q,size);batch.setMatrixAt(i,transform);
   batch.setColorAt(i,shop?paper[(id*5+(side<0?3:0))%paper.length]:col[(id*7+4)%col.length]);
   return;
  }
  q.setFromEuler(new T.Euler(rain?-.139:-.32,m.rotation.y,rain?-.095:.081,'YXZ'));
  transform.makeRotationFromQuaternion(q);transform.setPosition(v);batch.setMatrixAt(i,transform);
  if(rain)batch.setColorAt(i,col[actor.id%col.length]);
 },finish(){for(let m of batches){m.visible=!!m.count;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}};
}
