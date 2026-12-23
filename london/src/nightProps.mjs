// A delivery ramp, stacked timber skids and two trenches under repair.
// Footing, pedestrian clearance and trim share the same four footprints.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';
import {routes,hurdles,lineAt,surface,pickup} from './caper.mjs';
import {clamp,rng} from './city.mjs';
import {doorLeaf} from './cabRide.mjs';
const {PI,sin,cos,abs}=Math;
function print(w,h,paint){
 const img=document.createElement('canvas');img.width=w;img.height=h;
 paint(img.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(img);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function works(root){
 const r=rng(11465),crate=print(512,146,(c,w,h)=>{
  c.fillStyle='#dacba4';c.fillRect(0,0,w,h);c.lineWidth=7;c.strokeStyle='#372e25';c.strokeRect(10,10,w-20,h-20);
  c.fillStyle='#372e25';c.font='bold 106px Arial';c.fillText('↑↑',24,101);c.font='bold 49px Arial';c.fillText('CITY FRUIT',146,68);c.font='bold 28px monospace';c.fillText('LONDON  •  EC1',149,108);
  for(let i=0;i<1700;i++){c.fillStyle=r()>.5?'#15202736':'#eee5dc55';c.fillRect(r()*w,r()*h,.6+r()*3,.4+r()*2)}
 });
 const label=new T.MeshBasicMaterial({map:crate,color:0x9d927e,side:T.DoubleSide});
 const silver=new LitSurface({metalness:.37,roughness:.32,emissive:0x0c1015});
 const wood=new LitSurface({roughness:.65,emissive:0x0e0906});
 for(const mat of [wood,silver])mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 localNormal=inverseTransformDirection(normal,viewMatrix);
   outgoingLight+=diffuseColor.rgb*(vec3(.43,.255,.112)*max(0.,dot(localNormal,vec3(.42,.64,-.64)))+vec3(.093,.149,.227)*max(0.,dot(localNormal,vec3(-.67,.41,.62))));
   #include <opaque_fragment>`);
 };
 const bright=new T.MeshBasicMaterial(),box=new T.BoxGeometry(),plane=new T.PlaneGeometry();
 const lists=new Map(),o=new T.Object3D(),q=new T.Matrix4();
 const add=(mat,x,y,z,w,h,d,c,a=0)=>{
   o.position.set(x,y,z);o.rotation.set(0,0,a);o.scale.set(w,h,d);o.updateMatrix();
   if(!lists.has(mat))lists.set(mat,[]);
   lists.get(mat).push([q.clone().multiply(o.matrix),new T.Color(c)]);
 };
 const pine=()=>[0xab7e50,0xc09159,0x845332,0xb48457,0xae7948][Math.floor(5*r())];
 for(const {x,z,w,d,h,type,angle} of hurdles){
  q.makeRotationY(angle).setPosition(x,0,z);
  if(type==='works'){
   const red=0xfc481c,coal=0x1f2630;
   for(const s of [-1,1]){
    const v=s*(d*.5-.205);
    add(wood,0,.049,v,w,.086,.284,coal);add(silver,0,.119,v,w*.531,.071,.241,0x3a4044);
    add(wood,0,h*.5,v,.117,h-.017,.131,red);add(bright,0,h-.046,v,.134,.055,.156,0xffae25);
    for(let i=0;i<3;i++)add(silver,.125*(i-1),.098,v,.021,.022,.283,0x6f7377);
    add(wood,.18*s,h*.39,0,.043,.081,d-.061,0xbf3619);
    add(wood,.18*s,h-.141,0,.071,.201,d-.04,red);
    for(let j=0;j<10;j++)add(bright,.223*s,h-.144,(j-4.5)*d/10,.017,.131,d/10-.008,j%2?0xdd301d:0xdad4c5);
   }
   for(let j=-6;j<=6;j++)add(wood,-.018,.281,j*.249,.126,.238,.088,0xda3c20);
   continue;
  }
  const ramp=type==='ramp',slab=ramp?5.52:0,slope=Math.atan2(h,slab);
  const length=w-slab,left=slab-w/2;
  if(ramp){
   const hyp=Math.hypot(slab,h);
   add(wood,-w/2+slab/2,h/2-.038,0,hyp,.091,d,0x382e29,slope);
   for(let i=0;i<24;i++){
    const u=(i+.5)/24;
    add(wood,-w/2+u*slab,h*u-.019,0,hyp/24-.008,.055,d-.124,pine(),slope);
    if(i%4===2)add(silver,-w/2+u*slab,h*u+.018,0,.023,.016,d-.105,0x807f76,slope);
    for(const s of [-1,1]){
     add(wood,-w/2+u*slab,h*u+.011,s*(.61+r()*.058),hyp/24-.004,.008,.184,0x7d5538,slope);
     add(silver,-w/2+u*slab,h*u+.012,s*(d/2-.133),.018,.012,.029,0x686469,slope);
    }
   }
   for(const side of [-1,1]){
    add(silver,-w/2+slab/2,h/2-.145,side*(d/2-.084),hyp,.17,.119,0x262c30,slope);
    add(wood,-w/2+slab/2,h/2+.009,side*(d/2-.058),hyp,.019,.079,0xe5a336,slope);
    for(let i=1;i<7;i++){
     const k=i/6;
     add(silver,-w/2+slab*k,h*k/2-.031,side*(d/2-.112),.092,h*k-.045,.098,0x474747);
    }
   }
  }
  const n=ramp?1:3,lw=length/n,stacks=ramp?6:5,dy=h/stacks;
  for(let j=0;j<n;j++)for(const side of [-1,1]){
   const v=side*d/4,l=left+lw*(j+.5),bw=d/2-.039;
   for(let a=0;a<stacks;a++){
    const y=dy*a,drift=(r()-.5)*.044,offset=(r()-.5)*.024;
    for(const u of [-1,0,1]){
     add(wood,l+u*(lw/2-.087)+drift,y+dy*.484,v+offset,.122,.702*dy,bw-.014,pine());
     add(wood,l+drift,y+dy*.127,v+offset+u*(bw/2-.067),lw-.042,dy*.23,.120,pine());
    }
    for(let i=0;i<8;i++)add(wood,l+drift,y+.87*dy,v+offset+(i-3.5)*bw/8,lw-.049,.26*dy,bw/8-.027,pine());
   }
   for(const t of [-1,1]){
    add(wood,l+t*lw*.303,h/2,v,.036,h+.019,bw+.026,0x0a625d);
    add(silver,l+t*lw*.303,h*.66,v+side*(bw/2+.018),.046,.065,.01,0x989483);
   }
   if(!ramp&&!j){const f=q.clone();q.multiply(new T.Matrix4().makeRotationY(-PI/2));
    add(label,v,h*.56,-l+lw/2+.013,bw*.642,bw*.183,1,0xffffff);q.copy(f)}
  }
 }
 for(const [mat,list] of lists){
  const b=new T.InstancedMesh(mat===label?plane:box,mat,list.length);b.name='Old Street · market deliveries and roadworks';
  list.forEach(([m,c],i)=>{b.setMatrixAt(i,m);b.setColorAt(i,c)});
  b.castShadow=b.receiveShadow=mat===wood||mat===silver;root.add(b);
 }
}
function looseCash(root,district){
 const ink=print(176,90,(c,w,h)=>{
  c.fillStyle='#dcc5ff';c.fillRect(0,0,w,h);c.fillStyle='#654099';c.strokeStyle='#71469a';c.lineWidth=4;c.strokeRect(6,6,164,78);
  c.font='bold 41px Georgia';c.fillText('£20',15,53);c.font='bold 11px monospace';c.fillText('CITY OF SEVEN',16,70);
  c.beginPath();c.arc(136,44,24,0,6.29);c.fill();c.fillStyle='#f1da98';c.fillRect(92,2,8,h-4);
 });
 const mat=new T.MeshBasicMaterial({map:ink,side:T.DoubleSide}),b=new T.InstancedMesh(new T.PlaneGeometry(.206,.111,3,1),mat,19),o=new T.Object3D();
 b.frustumCulled=false;b.name='Night Run · dropped cash';root.add(b);
 return (r,p,reduced)=>{
  const busted=r.phase==='busted',s=busted?{x:p.x,y:p.y+.98,z:p.z}:r.spill,elapsed=busted?r.after:r.elapsed-(s?.at||0);
  b.visible=!!s&&(busted||r.phase==='run'&&elapsed<2.13);if(!b.visible)return;
  b.count=busted?19:9;
  for(let i=0;i<b.count;i++){
   const k=reduced?1:clamp((elapsed-i*.0071)/(.611+.316*sin(135*i)**2)),f=1-(1-k)**2;
   const x=s.x+(.218+.61*sin(8*i)**2)*sin(2.4*i)*f,z=s.z+(.32+.61*cos(17*i)**2)*cos(2.4*i)*f;
   const ground=(surface(x,z)||district.ground(x,z))+.019+i*.0009;
   const y=Math.max(ground,s.y*(1-k*k)+ground*k*k+sin(k*PI)*(.07+.36*cos(i*56)**2));
   o.position.set(x,y,z);o.rotation.set(1.571+(1-k)*sin(13*k+i)*3.62,2.41*i+3.74*k,(1-k)*cos(13*k+i),'YXZ');
   o.scale.setScalar(busted?1:clamp((2.13-elapsed)*3.6));o.updateMatrix();b.setMatrixAt(i,o.matrix);
  }
  b.instanceMatrix.needsUpdate=true;
 };
}
export function setPieces(scene,district){
 const collection=new T.Group();collection.name='Old Street • night market';scene.add(collection);
 works(collection);const door=doorLeaf(collection),flutter=looseCash(collection,district);
 const o=new T.Object3D(),arrow=print(128,128,c=>{
  c.lineJoin='round';c.lineCap='round';c.lineWidth=12;c.strokeStyle='#ffffff';
  c.beginPath();c.moveTo(19,90);c.lineTo(64,42);c.lineTo(109,90);c.stroke();
 });
 const marks=routes.map(({length},path)=>{
  const a=[];
  for(let s=4.28;s<length-2;s+=5.07){
   const [x,z]=lineAt(s,path),[u,v]=lineAt(s+.11,path),h=surface(x,z);
   const slope=Math.atan2(surface(u,v)-h,.11);
   if(abs(surface(...lineAt(s+.51,path))-surface(...lineAt(s-.51,path)))>.295)continue;
   o.position.set(x,(h||district.ground(x,z))+.07,z);o.rotation.set(PI*1.5+slope,-Math.atan2(u-x,z-v),0,'YXZ');o.updateMatrix();
   a.push({s,m:o.matrix.clone()});
  }return a;
 });
 const laneMat=new T.MeshBasicMaterial({map:arrow,transparent:true,side:T.DoubleSide,opacity:.676,depthWrite:false});laneMat.forceSinglePass=true;
 const lane=new T.InstancedMesh(new T.PlaneGeometry(.813,.968),laneMat,7);lane.frustumCulled=false;lane.renderOrder=5;collection.add(lane);
 const hue=new T.Color(),cabArrow=new T.Sprite(new T.SpriteMaterial({map:arrow,rotation:PI,depthWrite:false,color:0xffc32b}));
 cabArrow.scale.setScalar(1.12);cabArrow.position.set(pickup[0],2.53,pickup[1]+1.24);collection.add(cabArrow);
 return ({take:r,player,reduced,photo,cab,manualRun})=>{
   collection.visible=!!r;if(!r)return;door(cab);flutter(r,player,reduced);
   const guide=!photo&&r.phase==='run';
   cabArrow.visible=guide&&Math.hypot(player.x-pickup[0],player.z-pickup[1])<34;
   lane.count=0;
   if(guide&&!manualRun&&r.off<6)for(const b of marks[r.path]){
    if(b.s<r.along+1.15||b.s>r.along+21.34)continue;
    hue.setRGB(1.67,1.13,.221).multiplyScalar(clamp((23-(b.s-r.along))/11));
    lane.setColorAt(lane.count,hue);lane.setMatrixAt(lane.count++,b.m);
   }
   lane.visible=lane.count>0;
   if(lane.visible)lane.instanceMatrix.needsUpdate=lane.instanceColor.needsUpdate=true;
 };
}
