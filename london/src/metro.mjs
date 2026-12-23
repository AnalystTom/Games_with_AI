// Free roam reuses the real bridge, river, Palace, Westminster Abbey, South
// Bank, clock, sky, actors and traffic. Replace only the approach streets.
// No scene streaming, fast travel or hidden transitions between the shops.
import * as T from 'three';
import {LitMatte} from './pbr.mjs';
import {District,streets,rng,clamp} from './city.mjs';
import {tills,cols,rows,townPlan,streetName,cityLines,parkTop,rect} from './metroPlan.mjs';
import {HighStreet} from './walkers.mjs';
import {parades} from './parades.mjs';
import {crossroads} from './crossroads.mjs';
import {streetKit} from './streetKit.mjs';
import {precinct} from './precinct.mjs';
import {afterHours} from './afterHours.mjs';
import {cashier} from './cashier.mjs';
import {shopfront} from './shopfronts.mjs';
import {townCars} from './townCars.mjs';
import {kerbArt} from './kerbArt.mjs';
const {floor,cos,sin,hypot,abs,PI}=Math;
const empty=[];
export class London extends District {
 constructor(data,plan){
  super(data);this.roam=true;this.extent=[-383,-449,498,335];this.plan=plan;
  for(const poly of plan.walls)this.block(poly);
 }
 // The pedestrian path planner tests many short segments; a lamp at King's
 // Cross should never enter that query at Big Ben. Include adjacent cells.
 indexPosts(){
  this.posts=new Map();
  for(const p of this.blockers){
   for(let i=floor((p[0]-p[2]-1.6)/12);i<=floor((p[0]+p[2]+1.6)/12);i++)
    for(let j=floor((p[1]-p[2]-1.6)/12);j<=floor((p[1]+p[2]+1.6)/12);j++){
     const k=1024*i+j;if(!this.posts.has(k))this.posts.set(k,[]);this.posts.get(k).push(p);
    }
  }
 }
 nearPosts(x,z){return this.posts?this.posts.get(1024*floor(x/12)+floor(z/12))||empty:this.blockers}
 ground(x,z){return parkTop(x,z)||super.ground(x,z)}
 region(x,z){return streetName(x,z)||super.region(x,z)}
}
function townData(original,plan){
 const rand=rng(71942),replaced=(x,z)=>x<106&&x> -438&&z< -6&&z> -601;
 const outside=([id,h,type,p])=>!p.some(([x,z])=>replaced(x,z));
 const buildings=original.buildings.filter(outside),trees=original.trees.filter(([x,z])=>!replaced(x,z));
 // Compact service yards and a second, set-back silhouette above the parades.
 for(const [i,[a,b,c,d,s]] of plan.plots.entries()){
  if(c-a<32||d-b<30)continue;
  const high=s==='east',mass=high?22+rand()*29:s==='rail'?23:10+rand()*9;
  // Keep the clock and its stepped brick crown against the sky, not
  // against one of the deep office roofs that fill the neighbouring blocks.
  const h=high&&b===-416?12.4:mass;
  buildings.push([-10400-i,h,high?1:3,rect(a+9,b+11,c-9,d-10)]);
  if(high&&b< -201&&b!==-416&&rand()>.26)buildings.push([-11000-i,72+rand()*32,1,rect(a+21,b+14,a+49,b+31)]);
 }
 for(let j=0;j<17;j++){
  const x=-463+rand()*21,z=-460+j*33;
  buildings.push([-11400-j,18+rand()*33,j%4,rect(x,z,x+26,z+31)]);
 }
 function tree(x,z,h){trees.push([x,z,h,Math.round(rand()*1234567),parkTop(x,z)])}
 for(const x of cols)for(let i=0;i<4;i++)for(const k of [-1,1]){
  const z=rows[i],next=rows[i+1]||-25;
  if(x===-115&&k>0&&i===1||x===-240&&k>0&&i===2)continue;
  for(let a=z+25+rand()*12;a<next-16;a+=23+rand()*17)tree(x+k*11.43,a,6.3+rand()*4.15);
 }
 for(let i=0;i<3;i++)for(const z of rows)for(const k of [-1,1]){
  if(z===-198&&i<2||z===-429&&k<0)continue;
  for(let x=cols[i]+25;x<cols[i+1]-16;x+=27+rand()*18){
   if(tills.some(s=>abs(x-s.x)<10&&abs(z+11.23*k-s.z)<20))continue;
   if(z===-92&&i===1||z===-310&&i===2&&x< -65)continue;
   tree(x,z+11.31*k,7+rand()*3.34);
  }
 }
 for(let j=0;j<66;j++){
  const x=-355+rand()*98,z=-413+rand()*87;
  if(abs(x+307)<4||abs(z+369)<5||parkTop(x,z)>5||trees.some(q=>hypot(q[0]-x,q[1]-z)<4.1))continue;
  tree(x,z,7+rand()*10);
 }
 const props=original.props.filter(([,x,z])=>!replaced(x,z));
 return {...original,...original.metro,buildings,trees,props};
}
function park(scene,ctx){
 // Raised common with a winding hoggin path. Use the same analytic surface
 // for the summit, moving feet, tree roots and the pursuit navigation grid.
 const g=new T.PlaneGeometry(104,93,112,100).rotateX(-PI/2).translate(-305,0,-369.5);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,parkTop(p.getX(i),p.getZ(i))+.014);
 g.computeVertexNormals();const lawn=new T.Mesh(g,ctx.grass);lawn.receiveShadow=true;
 lawn.name='Primrose Hill · the common';scene.add(lawn);
 const pos=[],ind=[],col=[];
 for(let axis=0;axis<2;axis++)for(let j=0;j<=116;j++){
  const t=j/116,base=pos.length/3;
  for(const offset of [-1.69,-1.49,-1.306,1.306,1.49,1.69]){
   const x=axis?-306+4*sin(2*PI*t)+offset:-357+104*t;
   const z=axis?-416+93*t:-369+3.24*sin(2*PI*t)+offset;
   pos.push(x,parkTop(x,z)+.046+.009*axis,z);
   const c=abs(offset)>1.48?abs(offset)>1.57?0x6a6b46:0xbaa077:0xd1b27e;
   col.push(...new T.Color(c).toArray());
  }
  if(j)for(let i=base;i<base+5;i++)ind.push(i-6,i-5,i,i-5,i+1,i);
 }
 const path=new T.BufferGeometry();path.setAttribute('position',new T.Float32BufferAttribute(pos,3));path.setAttribute('color',new T.Float32BufferAttribute(col,3));path.setIndex(ind);path.computeVertexNormals();
 const walk=new T.Mesh(path,new LitMatte({vertexColors:true,side:T.DoubleSide}));walk.receiveShadow=true;
 walk.name='Primrose Hill · two footpaths';scene.add(walk);
}
export function buildMetro(parent,ctx,data,artists){
 const scene=new T.Group();scene.name='Free roam · Greater London';parent.add(scene);
 const interiors=new T.Group();interiors.name='Free roam · shop interiors';parent.parent.add(interiors);
 const plan=townPlan(),geo=townData(data,plan),d=new London(geo,plan),art=cityLines(plan);
 const local={...ctx,district:d,stats:{}};
 streets(scene,local,d,{...artists,courtOmit:[],terracesOmit:[]});
 for(const ring of [...artists.squareBlocks||[],...artists.southBlocks||[]])d.block(ring);
 const furniture=artists.buildFurniture?.(scene,local,geo.props);
 const kit=streetKit(scene,local),tree=artists.buildTrees?.(scene,local,geo.trees);
 const jubilee=precinct(scene,local),vintage=afterHours(scene,local);
 d.blockers.push(...furniture?.blocks||[],...kit.blockers,...vintage.blockers,...geo.trees.map(([x,z])=>[x,z,.176]));
 d.indexPosts();park(scene,local);
 const frontages=parades(scene,local,plan.fronts),icons=crossroads(scene,local);
 const shops=tills.map((s,i)=>{
  const shop=new T.Group();shop.name=s.name;shop.position.set(s.x,0,s.z);shop.rotation.y=s.dir===1?0:PI;
  interiors.add(shop);const dress=shopfront(shop,local,i);
  const desk=new T.Group();desk.name='Checkout · '+s.name;shop.add(desk);
  const serve=cashier(desk,local,i);
  return (state,store)=>{
   const eye=state.camera.position,dx=eye.x-s.x,dz=eye.z-s.z;
   // Keep the exterior intact down a long street. Only the detailed hands,
   // till and merchandise need regular work in the foreground.
   const range=hypot(dx,dz);
   shop.visible=range<258&&(!state.shut||state.counter===i);if(!shop.visible)return;
   desk.visible=range<43&&dz*s.dir> -10;
   dress(state,store);if(desk.visible){const wrist=serve(state,store);if(wrist&&store.atBag>0)state.wrist=wrist}
  };
 });
 const cars=townCars(scene,local),rides=kerbArt(scene,local);
 const crowd=new HighStreet({key:'roam',art,district:d});
 function update(state,city){
  for(let i=0;i<shops.length;i++)shops[i](state,city.stores[i]);
  if(state.shut){state.peds=[];return}
  cars(state);rides(state);frontages(state);icons(state);kit.update(state);jubilee(state);vintage.update(state);furniture?.update?.(state);tree?.(state);
  state.peds=crowd.update(state);
 }
 return {scene,interiors,art,district:d,crowd,update};
}
