// London through time. With the exception of the establishing fly-in,
// every cut is made on the live chapters. Never set the score, move the
// launch to a gate, or substitute a spline for the recorded delivery.
import {clamp} from './city.mjs';
import {mixPrint} from './sound.mjs';
export const seconds=38;
const fps=24,dt=1/fps,beat=dt/3,last=seconds*fps-1;
const requireShot=(ok,desc)=>{if(!ok)throw Error('Cannot film '+desc)};
const ease=f=>{const n=clamp(f);return n*n*(3-2*n)};
const rolls=new WeakMap();
function director(world){
 const t=world.trip,k=t.keys,c=world.camera;
 let previous=-1,read=[],due,ending,launchTime,passageStart;
 const cue=name=>read.push(name);
 const push=()=>{k.add('KeyW');k.add('ShiftLeft')};
 const advance=(seconds,step=beat,fn=d=>t.tick(d))=>{
  for(let a=0;a+1e-8<seconds;a+=step)fn(Math.min(step,seconds-a));
 };
 const insert=(x,y,z,at,fov)=>{
  c.position.set(x,y,z);c.lookAt(...at);c.fov=fov;c.updateProjectionMatrix();return world.render(dt,true,true);
 };
 // Take the same live cue as a player. Three input samples per picture
 // avoid accidental variable-speed footage at non-integer game ticks.
 function foot(d){
  if(t.jumpCue&&due==null)due=t.time+.26;
  if(due!=null&&t.time>=due){t.jump();due=null}
  t.tick(d);
 }
 function shop(){t.chapter('night');t.time=2.36;t.manualRun=false;t.first=false;push();due=null}
 function ready(){
  if(t.take?.phase!=='find')shop();
  for(let i=0;!t.ready()&&i<370;i++)t.tick(beat);
  requireShot(t.ready(),'the counter');t.stop();t.who.visible=true;read=[];
 }
 function lift(){ready();t.action();push()}
 function runTo(s){
  if(!t.take||t.take.phase==='find'||t.take.elapsed>s+.001)lift();
  for(let i=0;i<120&&t.take.phase==='lift';i++)foot(beat);
  requireShot(t.take.phase==='run','the chase');advance(s-t.take.elapsed,beat,foot);
  read=[];world.lens.reset=true;
 }
 function courier(){
  t.chapter('pier');t.time=12.2;push();
  for(let i=0;i<480&&!t.ready();i++)t.tick(.02);
  requireShot(t.ready()===(t.haul?'Take the package':'Take the reel'),'Pier 07');t.stop();t.who.visible=true;read=['chapter'];
 }
 function gangway(){
  if(t.mode!=='pier'||t.atPier){courier();advance(28*dt)}
  t.action();push();advance(2.37,.02);read=['gate'];
 }
 function board(){
  if(t.mode!=='pier'||!t.atPier)gangway();
  for(let i=0;i<265&&!t.ready();i++)t.tick(.02);
  requireShot(t.ready()==='Board the launch','the gangway');
  t.stop();t.camera(c,16/9);t.action();
  // Complete the course once, then use only the game's B / Replay run API.
  for(let f=0;f<3800&&t.mode==='run';f++){
   const [x,z]=t.waypoint,l=t.launch,a=Math.atan2(x-l.x,l.z-z)-l.yaw;
   const turn=Math.atan2(Math.sin(a),Math.cos(a));k.clear();
   if(Math.abs(turn)<.61)k.add('KeyW');
   if(Math.abs(turn)>.035)k.add(turn>0?'KeyD':'KeyA');
   t.tick(beat);
  }
  requireShot(t.mode==='finish'&&t.gate===9&&t.splits.length===9,'the recorded delivery');
  ending=0;for(let i=0;i<t.tape.steps.length;i+=3)ending+=t.tape.steps[i];
  t.stop();advance(3.01);requireShot(t.canReplay,'a replayable tape');
  read=[];t.watchRun();launchTime=t.time;
 }
 function replayTo(offset){
  if(!t.playback||t.time-launchTime>offset+.001)throw Error('Out of order replay');
  // Warm the wake from real game states rather than splicing a line between
  // positions on opposite sides of an edit. No hidden frames enter the mix.
  advance(offset-(t.time-launchTime),dt,d=>{
   t.tick(d);
   if(t.time-launchTime>offset-2.22)world.riverTraffic?.({time:t.time,dt:d,night:1,launch:t.launch,camera:c});
  });read=[];world.lens.reset=true;
 }
 function play(i,seek){
  const at=n=>i===n||seek;
  const slate=(part,detail='')=>{t.slate={part,detail}};
  t.filming=false;
  if(i<117){
   if(t.mode!=='free')t.chapter('free');
   t.filming=true;t.yaw=-1.663;t.motor=null; // no parked car in the three matching comparison frames
   // Retain the six-hour opening's exact 117 camera samples, including
   // its inclusive last sample. The diary wipe uses 0, 48 and 96.
   const s=i*24/575,u=s/5.97;if(i===0)read=['start'];
   slate('WESTMINSTER','THE THAMES');
   return world.pose({x:386-268*u,y:182-177*u,z:146-135*u,at:[70-68*u,20+6*u,5+19*u],time:s+.43,dt});
  }
  if(i<264){
   const wide=i>=212;
   if(at(117)){
    t.chapter('lost');t.go(9);t.weather=0;t.time=5.415;t.action();
    requireShot(t.passage,'the waterman');passageStart=t.time;
   }
   if(!wide){
    const f=(i-117)/94;
    advance(.085+4.865*f-(t.time-passageStart));
    // Hold on the oarsman before the arch fills the eye line.
    t.zoom=1.232-.232*ease(f*1.59);
    t.passage.tilt=-.275*(1-ease(f*1.82))-.065;
    t.passage.pan=-.219*(1-ease(f*1.43));
   }else if(at(212)){
    advance(10.814+(i-212)*dt-(t.time-passageStart));
    t.first=false;t.zoom=1;t.passage.pan=t.passage.tilt=0;t.world.lens.reset=true;read=[];
   }else advance(dt);
   slate('1630   /   OLD LONDON BRIDGE','A WHERRY ON THE EBB');return world.render(dt,true);
  }
  if(i<394){
   if(at(264)){t.chapter('crystal');t.time=13.04;t.weather=0}
   slate('1851   /   CRYSTAL PALACE','THE GREAT EXHIBITION');
   if(i<306){
    if(at(264)){t.go(0);t.first=false;k.add('KeyW');advance((i-264)*dt)}else advance(dt);
    return world.render(dt,true);
   }
   if(i<345){
    if(at(306)){
     t.place({x:.05,z:9.76,yaw:0,pitch:.213});t.first=true;t.action();
     requireShot(t.demo?.id==='glass','the fountain');advance(.96+(i-306)*dt);
    }else advance(dt);
    const f=(i-306)/38;t.who.visible=false;
    return insert(-1.155+f*2.174,1.467+.299*ease(f),9.94-.389*f,[0,3.86,0],56-.82*f);
   }
   if(at(345)){
    t.go(7);t.first=true;t.who.visible=false;t.action();requireShot(t.demo?.id==='press','the cylinder press');advance(.059+(i-345)*dt);
   }else advance(dt);
   const f=ease((i-345)/48);
   // Pan from the flywheel to the actual sheet emerging from the cylinder.
   return insert(-22.67-.267*f,2.285+.153*f,-2.63-1.027*f,[-25.638+1.429*f,1.448-.269*f,-6.204+.927*f],44-12.5*f);
  }
  if(i<590){
   if(i<417){
    if(at(394)){shop();advance(.197+(i-394)*dt)}else advance(dt);
    slate('OLD STREET   /   NIGHT RUN','BOSSMAN’S LOCAL');return world.render(dt,true);
   }
   if(i<448){
    if(i===417||seek){ready();advance((Math.min(i,425)-417)*dt)}
    else if(i<425)advance(dt);
    if(i>=425){if(at(425)){lift();advance((i-425)*dt,beat,foot)}else advance(dt,beat,foot)}
    // Keep the grocer, lifted notes and the alarm glow in one composition.
    const f=ease((i-417)/30);t.who.visible=true;
    slate('OLD STREET   /   NIGHT RUN',t.take.alarm?'ALARM    /    £1,200':'BOSSMAN’S LOCAL');
    return insert(-56.226-.169*f,1.742-.052*f,-53.625+.335*f,[-57.511,1.279,-54.959],56);
   }
   const cut=i<491?448:i<521?491:i<550?521:550;
   if(at(cut)){
    const start=cut===448?2.985:cut===491?7.919:cut===521?13.578:24.985;
    runTo(start);advance((i-cut)*dt,beat,foot);
   }else advance(dt,beat,foot);
   const r=t.take;
   requireShot(r&&r.phase!=='busted'&&(i!==589||r.phase==='won'&&r.clean===3),'three clean jumps');
   if(cut===491)k.add('KeyQ');else k.delete('KeyQ');
   const result=r.phase==='won'?`ESCAPED    /    £${r.value.toLocaleString('en-GB')}    /    ${r.elapsed.toFixed(2)} s`:`POLICE IN PURSUIT   /   ${r.heat} ${r.heat===1?'STAR':'STARS'}`;
   slate('OLD STREET   /   NIGHT RUN',result);return world.render(dt,true);
  }
  if(i<618){
   if(at(590)){courier();advance((i-590)*dt)}else advance(dt);
   const f=(i-590)/27;slate('THE LAST BOAT   /   PIER 07','MEET THE COURIER');
   return insert(317.576-.124*f,1.715+.193*f,56.568-.112*f,[315.791,1.346,57.4],46.4);
  }
  if(i<651){
   if(at(618)){gangway();advance((i-618)*dt,.02)}else advance(dt,.02);
   slate('THE LAST BOAT   /   PIER 07','BOARD THE LAUNCH');
  }else{
   if(at(651))board();
   if(i<692){if(at(651))replayTo(.499+(i-651)*dt);else t.tick(dt)}
   else if(i<773){if(at(692))replayTo(t.boardFrom.end+6.367+(i-692)*dt);else t.tick(dt)}
   else if(at(773))replayTo(ending-1.145+(i-773)*dt);
   else t.tick(dt);
   requireShot(t.playback&&t.mode!=='miss','recorded input');
   if(i===last)requireShot(t.mode==='finish'&&t.delivered>4.54&&Math.abs(t.best-t.mission)<1e-6,'the catch and farewell');
   slate('THE LAST BOAT   /   REPLAY',t.mode==='finish'?`DELIVERED   ${t.mission.toFixed(2)} s`:t.gate?`GATE ${t.gate}/8    SPLIT ${t.splits[t.gate-1].toFixed(2)} s`:'CAST OFF');
   if(t.mode==='finish'&&t.delivered>=2.91){
    const f=clamp((t.delivered-2.91)/1.773);t.who.visible=false;
    return insert(265.62-.954*f,-4.747+.549*f,-362.715+1.818*f,[270.486,-6.15,-379.755],47.3);
   }
  }
  return world.render(dt,true);
 }
 return q=>{
  const i=Math.round(clamp(q)*last),saved=t.onAction;
  read=[];t.onAction=cue;
  try{const view=play(i,previous+1!==i);previous=i;return {view,cues:[...new Set(read)]}}
  finally{t.onAction=saved}
 };
}
export function frame(world,q){
 if(!rolls.has(world))rolls.set(world,director(world));
 return rolls.get(world)(q).view;
}
// Copy, never retain live mutable emitters at an earlier timestamp.
export function audioFrame(world,cues){
 const {trip:t,selection,camera,traffic}=world,{x,z}=camera.position,p=t.who;
 const vehicles=traffic.vehicles.filter(b=>b.visible!==false&&Math.hypot(x-b.x,z-b.z)<58).map(({x,z,id,type,speed})=>({x,z,id,type,speed}));
 const trip={time:t.time,area:t.area,step:t.step,who:{x:p.x,z:p.z,speed:t.first||p.visible?p.speed:0,jump:{...p.jump},grab:p.grab},
  launch:{...t.launch},passage:t.passage?{...t.passage}:null,demo:t.demo?{...t.demo}:null,
  take:t.take?{...t.take,cars:t.take.cars.map(({x,z})=>({x,z})),officers:t.take.officers.map(({x,z})=>({x,z}))}:null,
  motor:t.driving?{speed:t.motor.speed,active:true,rpm:t.motor.rpm,throttle:t.motor.throttle,gear:t.motor.gear,drift:t.motor.drift,handbrake:t.motor.handbrake}:null,driving:t.driving,radio:t.radio,
  hot:t.hot?{phase:t.hot.phase,lead:t.hot.lead,elapsed:t.hot.elapsed,after:t.hot.after,units:t.hot.units.map(({x,z})=>({x,z}))}:null,
  riding:t.riding,boating:t.boating,lost:t.lost,gate:t.gate,yaw:t.yaw,busID:t.riding?t.bus?.id:null};
 return {cues,trip,selection:{...selection},camera:{position:{x,z},matrixWorld:{elements:camera.matrixWorld.elements.slice()}},vehicles};
}
// A separate, input-driven recorder for vertical gameplay edits. No HUD,
// shot list, scores or position data flow from the recorder into the game.
export function recordPlay(world){
 const moments=[];let cues=[];
 world.trip.onAction=name=>cues.push(name);
 return {clear(){cues=[]},print:fps=>mixPrint(moments,fps),capture(){
  const frame=audioFrame(world,[...new Set(cues)]);moments.push(frame);cues=[];return frame.cues;
 }};
}
export function record(world){
 let moments=[];const run=director(world);
 function draw(q){if(q===0)moments=[];const {view,cues}=run(q);moments.push(audioFrame(world,cues));return view}
 return {draw,seconds,sound:fps=>mixPrint(moments,fps)};
}
