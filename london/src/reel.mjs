// The last boat · a film can crosses from street level to the ferry, with
// real paired channel markers visible at low angles and in the river mirror.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {course} from './sim.mjs';
import {clamp} from './city.mjs';
const {PI,sin,cos}=Math;
function shade(g,c,y){
 if(g.index)g=g.toNonIndexed();g.translate(0,y,0);g.deleteAttribute('uv');
 const colour=new T.Color(c),a=new Float32Array(g.attributes.position.count*3);
 for(let i=0;i<a.length;i+=3)colour.toArray(a,i);
 g.setAttribute('color',new T.BufferAttribute(a,3));return g;
}
function drum(a,b,h,y,c,n=16){return shade(new T.CylinderGeometry(a,b,h,n),c,y)}
function halo(){
 const w=128,d=document.createElement('canvas');d.width=d.height=w;
 const c=d.getContext('2d'),p=c.createRadialGradient(64,64,0,64,64,64);
 for(let [r,a] of [[0,1],[.092,.84],[.238,.46],[.418,.174],[.646,.054],[1,0]])p.addColorStop(r,`rgba(255,255,255,${a})`);
 c.fillStyle=p;c.fillRect(0,0,w,w);return new T.CanvasTexture(d);
}
function tin(){
 const group=new T.Group(),stock=mergeGeometries([
  drum(.177,.173,.071,.001,0x55595f,48),drum(.18,.18,.007,-.033,0xbec8c8,48),drum(.18,.18,.014,.032,0xd7d6c6,48),drum(.175,.175,.003,.041,0x909c9d,48),drum(.172,.172,.004,.043,0xe1ae35,48),drum(.178,.178,.022,0,0xe39021,48)
 ]);
 const body=new T.Mesh(stock,new T.MeshStandardMaterial({vertexColors:true,roughness:.316,metalness:.23}));body.castShadow=true;group.add(body);
 const d=document.createElement('canvas');d.width=d.height=384;const c=d.getContext('2d');c.translate(192,192);c.fillStyle='#ffbc56';c.fillRect(-192,-192,384,384);
 c.fillStyle='#18252e';c.font='900 37px Arial';c.textAlign='center';c.fillText('GTS7  LONDON',0,-45);c.fillRect(-140,-31,280,5);c.font='bold 56px Arial';c.fillText('REEL  07',0,36);c.font='bold 21px monospace';c.fillText('DELIVER BY 21:00',0,81);
 const label=new T.CanvasTexture(d);label.colorSpace=T.SRGBColorSpace;
 const top=new T.Mesh(new T.CircleGeometry(.159,40).rotateX(-PI/2),new T.MeshBasicMaterial({map:label}));top.position.y=.0456;group.add(top);group.name='07 · rushes';return group;
}
export function courseLights(scene){
 const group=new T.Group();group.name='Channel buoys • time trial';scene.add(group);
 const hull=mergeGeometries([
  drum(.444,.38,.222,.051,0x151b22),drum(.398,.371,.295,.217,0xfba329),drum(.22,.393,.174,.45,0x615852),drum(.089,.143,1.76,1.389,0x343e3d),
  drum(.097,.117,.356,1.737,0xe8e5ca),drum(.174,.167,.084,2.228,0x181d23),drum(.158,.152,.088,2.694,0x273833),drum(.085,.137,.105,2.781,0x93979a)
 ]);
 const posts=new T.InstancedMesh(hull,new T.MeshStandardMaterial({vertexColors:true,metalness:.22,roughness:.37}),6);
 const head=new T.InstancedMesh(new T.CylinderGeometry(.14,.14,.42,9).translate(0,2.456,0),new T.MeshBasicMaterial(),6);
 const glow=halo(),lamps=Array.from({length:6},()=>{
  const v=new T.Sprite(new T.SpriteMaterial({map:glow,depthWrite:false,transparent:true,blending:T.AdditiveBlending}));group.add(v);return v;
 });
 group.add(posts,head);posts.frustumCulled=head.frustumCulled=false;posts.receiveShadow=true;group.visible=false;
 const film=tin();scene.add(film);
 const m=new T.Matrix4(),c=new T.Color();
 return (trip,state)=>{
  const {time,launch}=state;group.visible=trip.mode==='run'&&!trip.photo&&!trip.filming;
  if(group.visible){
   let n=0;
   for(let i=trip.gate;i<Math.min(course.length,trip.gate+3);i++){
    let [x,z]=course[i],previous=i===0?[280,60]:course[i-1],next=course[i+1]||[269,-404];
    const h=i===3||i===2?0:Math.atan2(next[0]-previous[0],previous[1]-next[1]);
    for(let s of [-1,1]){
     if(i===8&&s===1)continue;
     let w=i===8?7.57:12.64,bx=x+s*cos(h)*w,bz=z+s*sin(h)*w;
     const y=-8.21+.034*sin(time*2+bx),a=i-trip.gate,on=a===0;
     m.makeRotationZ(.025*cos(time*1.56+i)).setPosition(bx,y,bz);posts.setMatrixAt(n,m);head.setMatrixAt(n,m);
     const brightness=on?(state.reduced?1:.91+.23*cos(time*4.09)):a===1?.46:.29;
     c.setHex(on?0xd4ff65:0xffbb59).multiplyScalar(brightness);head.setColorAt(n,c.clone().multiplyScalar(5.52));
     const lamp=lamps[n++];lamp.visible=true;lamp.position.set(bx,y+2.475,bz);lamp.scale.setScalar(on?4.68:3.25);lamp.material.color.copy(c);lamp.material.opacity=on?.942:.71;
    }
   }
   posts.count=head.count=n;posts.instanceMatrix.needsUpdate=head.instanceMatrix.needsUpdate=head.instanceColor.needsUpdate=true;
   for(;n<lamps.length;n++)lamps[n].visible=false;
  }
  const elapsed=trip.delivered;
  film.visible=trip.mode==='pier'&&!trip.atPier||trip.mode==='finish'&&elapsed<2.05;
  if(film.visible){
   if(trip.mode==='pier'){
    const courier=trip.world.crowd.courier;
    film.position.set(courier.x+.362,1.226+sin(time*1.728)*.008,courier.z-.154);film.rotation.set(.437,2.918,.162);
   }else{
    const u=clamp((elapsed-.16)/.551),v=sin(u*PI),[x,y,z]=trip.world.artists.ferryCatch?.(elapsed)||[-4.6,2.55,7];
    film.position.set(launch.x+(277+x-launch.x)*u,-6.84+(y-1.41)*u+1.656*v,launch.z+(-381+z-launch.z)*u);
    film.rotation.set(.072+.453*v,u*PI*2,.21-.43*v);
   }
  }
 };
}
