import * as T from 'three';
import {buildCity,clamp} from './city.mjs';
import {environment,makeUniforms,materials,thames} from './outdoor.mjs';
import {Lens} from './lens.mjs';
import {neighbourhood} from './walks.mjs';
import {HighStreet} from './walkers.mjs';
import {Trip,views,skies,Crowd,course} from './sim.mjs';
import {interfaceFor} from './ui.mjs';
import {courseLights} from './reel.mjs';
import {frame as direct,record} from './director.mjs';
const $=s=>document.getElementById(s),pack=window.PACK,now=()=>performance.now();
const lab=location.hash==='#diary'||location.hash==='#lab';
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const pause=()=>new Promise(r=>setTimeout(r,12));
function raw(str){if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(str);const s=atob(str),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a}
async function store(){
 const images=new Map();
 await Promise.all(Object.entries(pack.resources).map(async([key,[ext,b]])=>{
  if(ext==='bin'||ext==='glb')return;
  const img=new Image();img.src=`data:image/${ext==='jpg'?'jpeg':ext};base64,${b}`;await img.decode();images.set(key,img);
 }));
 function tex(key){key=key.replace(/\.(webp|png|jpg)$/,'');const i=images.get(key);if(!i)throw Error('Missing '+key);const t=new T.Texture(i);t.name=key;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;return t}
 function bytes(k){return raw(pack.resources[k][1]).buffer}
 const inflate=key=>new Response(new Blob([bytes(key)]).stream().pipeThrough(new DecompressionStream('deflate'))).json();
 const [data,areas]=await Promise.all([inflate('borough'),pack.resources.walks?inflate('walks'):{}]);
 data.areas=areas;
 return {ctx:{tex,bytes,u:makeUniforms(),compact:!lab&&(matchMedia('(pointer:coarse)').matches||innerWidth<750),stats:{}},data};
}
class Studio{
 constructor(ctx,artists){
  this.ctx=ctx;this.artists=artists;this.lens=new Lens($('screen'),ctx);
  this.camera=new T.PerspectiveCamera(62,innerWidth/innerHeight,.095,4350);
  this.scene=new T.Scene();this.here=new T.Group();this.here.name='Westminster';this.scene.add(this.here);
  this.sky=environment(this.scene,ctx);this.water=thames(this.scene,ctx);materials(ctx);this.updates=[];this.lastInfo={};
  this.selection={night:0,day:0,shower:0,wet:.77};this.reduced=!lab&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 }
 async populate(data,progress){
  const {here,ctx,artists}=this;this.data=data;
  Object.assign(this,buildCity(here,ctx,data,artists));ctx.district=this.district;
  for(let i of data.trees)this.district.blockers.push([i[0],i[1],.168]);
  this.centre=this.district;
  this.shared=new T.Group();this.shared.name='London • Travellers';this.scene.add(this.shared);
  this.crowd=new Crowd(this);const roster=['Palace','Bridge','Southbank','Square','Furniture','Trees','Traffic','Boats','People','Horizon','Court','Terraces'];
  for(let [i,name] of roster.entries()){
   const f=artists['build'+name];if(!f)continue;
   progress('Building '+({Palace:'the clock tower',Southbank:'the South Bank',Square:'Parliament Square',Trees:'the canopy',People:'the crowd',Bridge:'the bridge',Boats:'the river',Traffic:'London traffic',Furniture:'the pavements'}[name]||name),.26+i*.053);await pause();
   const mobile=name==='People'||name==='Traffic';
   const o=await f(mobile?this.shared:here,ctx,name==='Trees'?data.trees:name==='Furniture'?data.props:['Horizon','Court','Terraces'].includes(name)?data:undefined);
   if(name==='People'){this.people=o;continue}
   if(name==='Traffic'){this.traffic=o;continue}
   if(name==='Furniture'&&o?.blocks)this.district.blockers.push(...o.blocks);
   if(typeof o==='function')this.updates.push(o);else if(o?.update)this.updates.push(o.update);
  }
  this.buildGates();this.buoys=courseLights(here);
  this.storm=artists.buildCloudburst?.(this.scene,this.ctx);this.ferry=artists.buildFerry?.(here,ctx,data);
  this.trip=new Trip(this);this.trip.time=2.33;this.resize();
 }
 buildGates(){
  const target=new T.Group();target.name='Last boat • next timing gate';
  const mat=new T.MeshBasicMaterial({color:new T.Color(1.47,2.43,.19),transparent:true,opacity:.91});
  const ring=new T.Mesh(new T.TorusGeometry(1.39,.068,8,64),mat);ring.position.y=3.47;target.add(ring);
  const marker=new T.Mesh(new T.ConeGeometry(.398,.592,4),mat);marker.position.y=3.38;marker.rotation.z=Math.PI;target.add(marker);
  const rope=new T.Mesh(new T.CylinderGeometry(.009,.017,2.04),mat);rope.position.y=1.02;target.add(rope);
  this.here.add(target);this.target=target;target.visible=false;
 }
 setArea(mode){
  const old=mode==='lost',builder=this.artists.walks?.[mode];
  if(old&&!this.lost){this.then=new T.Group();this.then.name='Old London Bridge';this.lost=this.artists.buildLost(this.then,this.ctx);this.cast=this.artists.buildMarketLife?.(this.then,this.ctx,this.lost);this.rapids=this.artists.buildRapids?.(this.then,this.ctx,this.water);this.scene.add(this.then)}
  if(this.away?.key!==mode){
   this.away?.dispose();this.away=null;
   if(builder){
    this.away=neighbourhood(mode,builder,this.data.areas[mode],this.ctx,this.artists.buildTrees);
    this.away.crowd=new HighStreet(this.away);this.scene.add(this.away.scene);
   }
   this.ctx.district=this.district=this.away?.district??this.centre;
   this.traffic?.routes(this.away?this.away.art.traffic||[]:null,this.district);
  }
  this.shared.visible=!old;this.here.visible=!old&&!this.away;if(this.then)this.then.visible=old;
  this.lens.reset=true;this.newArea=true;
 }
 resize(scale=1){
  this.scale=scale;const w=innerWidth,h=innerHeight,cap=this.ctx.compact?960:1770;
  this.ratio=lab?1:Math.min(devicePixelRatio,cap/Math.max(w,h),Math.sqrt(2100000/(w*h)))*scale;
  this.lens.resize(w,h,this.ratio);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
 }
 render(dt,force=false,locked=false){
  const trip=this.trip,camera=this.camera,scene=this.scene,ctx=this.ctx;
  const s=skies[trip.weather],blend=force||this.newArea?1:1-Math.exp(-dt*2.37);this.newArea=false;
  for(let [i,k] of ['day','night','shower','wet'].entries())this.selection[k]+=(s[i+1]-this.selection[k])*blend;
  const t=trip.time;
  if(!locked)trip.camera(camera,innerWidth/innerHeight);
  camera.updateMatrixWorld(true);
  const phase=(t+12.97)%16.3;const burst=this.reduced?0:this.selection.shower*Math.max(0,1-Math.abs(phase-.9)*10,1-Math.abs(phase-1.1)*7.5);
  const state={...this.selection,place:trip.area,burst,camera,time:t,dt,player:trip.who,launch:trip.launch,era:trip.lost,boating:trip.boating,driving:trip.boating&&!trip.first&&!trip.photo,aboard:trip.riding&&(trip.first||trip.photo),selfie:trip.selfie,passage:trip.passage,clock:trip.clock,reduced:this.reduced,force,focus:0};
  this.sky.update(state);state.sun=ctx.u.sun.value;this.storm?.(state);
  if(this.away){
   state.shopping=trip.area==='oxford'&&trip.gifts.size>0;
   state.collected=trip.gifts;state.photo=trip.photo||trip.filming;
   state.peds=this.away.crowd.update(state);
   this.away.update(state);this.traffic?.update(state);this.people?.(state);
  }else if(!trip.lost){
   this.crowd.update(dt,t,trip.who,this.district,camera.position);state.peds=this.crowd.all;
   this.crowd.courier.visible=trip.mode==='pier'||trip.boating&&trip.intro<9;
   this.crowd.courier.waiting=trip.mode==='pier'&&!trip.atPier;
   this.traffic?.update(state);
   for(let f of this.updates)f(state);
   this.people?.(state);
   const dep=trip.departure||0;
   state.delivery={x:277,z:-381-5.5*dep,speed:dep>0?5.5:0,visible:trip.missionActive&&dep<55,cheers:trip.delivered??-1};
   this.ferry?.(state);this.buoys(trip,state);
   let next=trip.waypoint;
   this.target.visible=!!next&&!trip.photo&&!trip.filming;
   if(next){
    const range=Math.hypot(next[0]-camera.position.x,next[1]-camera.position.z);
    this.target.scale.setScalar(trip.boating?clamp(range/123,.342,.94):.356);
    this.target.position.set(next[0],trip.boating?-6.49:trip.atPier?-7.29:.789,next[1]);this.target.lookAt(camera.position.x,this.target.position.y,camera.position.z);
   }
   if(trip.boating){
    state.under=clamp((24-Math.abs(trip.launch.z))/15);
    state.spray=clamp((trip.launch.speed-9)/13)*(.64+Math.min(.36,Math.abs(trip.launch.roll)*2));
    if(trip.mode==='finish'&&trip.delivered<2.7&&!trip.first&&!trip.photo)state.focus=3.91+Math.abs(trip.delivered-1.26)*4.361;
   }
  }else{this.lost.update(state);this.cast?.(state);this.rapids?.(state);state.spray=trip.passage?.rapid||0}
  this.lastInfo=this.lens.render(scene,camera,this.water,state);return this.lastInfo;
 }
 pose({x,y,z,at=null,pitch=0,yaw=0,fov=60,time=13.16,weather=0,lost=false,area,player=false,first=true,dt=1/30,force=true}){
  const {trip,camera}=this;if(area!==trip.area||trip.lost!==lost)trip.chapter(area||(lost?'lost':'free'));
  trip.time=time;trip.weather=weather;trip.first=first;
  if(player){
   Object.assign(trip.who,{x,z,y:lost?0:this.district.ground(x,z),visible:!first,speed:player.speed||0,yaw:player.yaw??yaw});trip.yaw=yaw;trip.pitch=pitch;trip.camera(camera,innerWidth/innerHeight);
  }else{
   trip.who.visible=false;camera.position.set(x,y,z);camera.fov=fov;camera.updateProjectionMatrix();
   if(at)camera.lookAt(...at);else camera.rotation.set(pitch,-yaw,0,'YXZ');
  }
  return this.render(dt,force,true);
 }
 diary(q){return direct(this,q)}
}
export async function start(artists){
 const progress=(text,q)=>{$('progress').textContent=text;$('bar').style.width=100*q+'%'};
 progress('Reading the survey',.075);await pause();const {ctx,data}=await store();
 progress('Casting the skyline',.173);await pause();const world=new Studio(ctx,artists);await world.populate(data,progress);
 progress('Lighting Westminster',.855);await pause();const {trip}=world;
 window.GTS={world,trip,views,skies,pose:p=>world.pose(p),stats:ctx.stats};
 if(lab){
  world.lens.full=true;document.body.dataset.mode='lab';$('loading').hidden=true;
  if(location.hash==='#diary'){const take=record(world);window.draw=take.draw;window.soundPrint=take.sound;window.duration=take.seconds;}
  else window.draw=q=>world.diary(q);
  window.ready=true;return;
 }
 world.render(0,true);progress('Ready',1);await frame();
 const ui=interfaceFor(world,pack,raw);window.GTS.ui=ui;window.ready=true;
 $('loading').hidden=true;
 let last=now(),wake=0,ema=25,frames=0,lastLevel=last;
 function animate(){
  requestAnimationFrame(animate);const t=now(),elapsed=t-last;
  if(document.hidden)return;
  if(ui.paused&&t-wake<530)return;
  const dt=ui.paused?0:Math.min(.095,Math.max(0,elapsed*.001));last=t;wake=t;
  if(world.nextScale){world.resize(world.nextScale);world.nextScale=null}
  if(!ui.paused)trip.tick(dt);
  world.render(trip.photo?0:dt,false,ui.locked);ui.tick(dt);
  if(dt>0&&elapsed<240&&!ui.paused&&++frames>42){
   ema=.946*ema+elapsed*.054;
   if(t-lastLevel>4300&&ui.auto){
    let s=world.scale;if(ema>41&&s>.62)s*=.84;if(ema<19&&s<.99)s=Math.min(1,s*1.078);
    if(s!==world.scale){world.nextScale=s;lastLevel=t;}
   }
  }
 }
 window.addEventListener('resize',()=>world.resize(world.scale));requestAnimationFrame(animate);
}
