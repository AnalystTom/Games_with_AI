// GLASSLAB=motor node london/tools/build.mjs && node london/tools/test-drive.mjs
// FILE=... can point at another self-contained build. Drive the real Trip in
// Chrome's #lab: no timeouts for simulated travel and no positional shortcuts.
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const dir=resolve('london/work/'+(process.env.SHOOT||'motor'));mkdirSync(dir,{recursive:true});
const file=pathToFileURL(resolve(process.env.FILE||(process.env.GLASSLAB?'london/work/motor/out.html':'london/work/live.html'))).href;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
 args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
try{
 const page=await browser.newPage({viewport:{width:1600,height:900},deviceScaleFactor:1});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Shader Error|CONTEXT_LOST/.test(m.text()))errors.push(m.text().slice(0,950))});
 await page.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
 await page.goto(file+'#lab');await page.waitForFunction(()=>window.ready,null,{timeout:68000});
 const shot=async name=>{
  const frame=await page.evaluate(()=>{
   const {world:w,trip:t}=GTS;w.traffic.update({time:t.time});w.render(1/60,true);
   const {camera:c}=w,root=w.scene.getObjectByName('GTS 7 • London compact');
   if(!root?.visible||t.who.visible||!t.driving)throw Error('missing car or duplicate walker');
   const m=t.motor,target=c.position.clone().set(m.x,m.y+.72,m.z).project(c);
   const seat=root.getObjectByName('Right-hand drive'),wheel=root.getObjectByName('Seven • steering wheel');
   if(seat.visible===t.first)throw Error('wrong seated driver visibility');
   for(const name of ['Left gauntlet','Right gauntlet']){
    const hand=root.getObjectByName(name);
    if(hand.visible!==t.first)throw Error('driver hands leaked between views');
    if(!t.first)continue;
    const p=hand.getWorldPosition(c.position.clone()).project(c);
    if(Math.abs(p.x)>.98||Math.abs(p.y)>1||Math.abs(p.z)>=1)throw Error(`${name} out of frame`);
   }
   if(t.first){
    const speed=root.getObjectByName('Seven • mph'),p=speed.getWorldPosition(c.position.clone()).project(c);
    if(Math.abs(p.x)>.36||p.y>-.18||p.y<-.81||Math.abs(p.z)>=1)throw Error('speedometer out of frame');
    if(Math.abs(m.lock)>.14&&Math.sign(wheel.rotation.z)!==-Math.sign(m.lock))throw Error('steering animation');
   }
   const thumb=document.createElement('canvas');thumb.width=96;thumb.height=54;
   const g=thumb.getContext('2d');g.drawImage(w.lens.renderer.domElement,0,0,96,54);
   const pixels=g.getImageData(0,0,96,54).data;let red=0,light=0;
   for(let i=0;i<pixels.length;i+=4){if(pixels[i]>82&&pixels[i]>pixels[i+1]*1.73&&pixels[i]>pixels[i+2]*1.31)red++;light+=pixels[i+1]}
   return {needle:root.getObjectByName('Seven • mph').rotation.z,wheel:wheel.rotation.z,first:t.first,visible:Math.abs(target.x)<.72&&Math.abs(target.y)<.78&&target.z<1,red,light,arm:m.arm,fov:c.fov};
  });
  assert(frame.light>20000&&frame.fov>34&&frame.fov<108,`${name}: blank or invalid lens`);
  assert(frame.first||frame.visible&&frame.red>11,`${name}: compact out of shot ${JSON.stringify(frame)}`);
  await page.screenshot({path:`${dir}/drive-${name}.jpg`,quality:95});return frame;
 };
 const input=(frames,...keys)=>page.evaluate(([frames,keys])=>{
  const {world:w,trip:t}=GTS;t.keys.clear();for(const key of keys)t.keys.add(key);
  for(let i=0;i<frames;i++){t.tick(1/60);w.traffic.update({time:t.time});t.camera(w.camera,innerWidth/innerHeight)}
  const m=t.motor;
  if(t.who.visible||t.who.x!==m.x||t.who.y!==m.y||t.who.z!==m.z||t.who.yaw!==m.yaw||t.who.speed!==Math.abs(m.speed))throw Error('trip out of sync');
  return {x:m.x,z:m.z,yaw:m.yaw,speed:m.speed,gear:m.gear,rpm:m.rpm,drift:m.drift,braking:m.braking,handbrake:m.handbrake,spin:m.spin,rear:m.rearSpin,arm:m.arm};
 },[frames,keys]);

 const start=await page.evaluate(()=>{
  const {world:w,trip:t}=GTS;t.chapter('free');w.render(0,true);
  if(!t.nearCar||t.driving||!t.ready().includes('bus'))throw Error('car should not replace the bus');
  t.driveCar();if(!t.driving||t.who.visible)throw Error('could not board at the kerb');
  t.driveCar();if(t.driving||!t.who.visible||!t.nearCar||!t.valid(t.who.x,t.who.z)||Math.abs(t.who.z)<9)throw Error('unsafe bridge exit');
  t.driveCar();if(!t.driving)throw Error('could not get back in');
  t.chapter('drive');t.time=1.63;return {x:t.motor.x,z:t.motor.z,yaw:t.motor.yaw};
 });
 assert(start.x>150&&start.x<322&&start.z>0&&Math.abs(start.yaw+Math.PI/2)<.01);
 await shot('westminster');
 const launch=await input(121,'KeyW');
 assert(start.x-launch.x>13&&launch.speed>12&&launch.gear>=2&&launch.rpm>2000);
 assert(await page.evaluate(()=>{GTS.trip.driveCar();return GTS.trip.driving}),'exit while moving');
 const roll=await input(15);assert(roll.speed<launch.speed&&roll.speed>launch.speed-1.5);
 const slide=await input(32,'KeyW','KeyD','Space');
 assert(slide.yaw>launch.yaw+.56&&slide.drift>.62&&slide.handbrake&&slide.braking);
 assert.equal(slide.rear,roll.rear);assert.notEqual(slide.spin,roll.spin);
 await shot('handbrake');
 const axles=await page.evaluate(()=>{
  const rims=[];GTS.world.scene.getObjectByName('GTS 7 • London compact').traverse(o=>{
   if(o.name==='Eight-spoke alloy')rims.push({spin:Math.abs(o.rotation.x),steer:Math.abs(o.parent.rotation.y)});
  });return rims;
 });
 assert.equal(axles.length,4);assert.equal(axles.filter(r=>r.steer>.015).length,2);
 assert.equal(axles.filter(r=>Math.abs(r.spin-Math.abs(slide.rear))<1e-6).length,2);
 const brake=await input(17,'KeyS');assert(brake.speed<slide.speed-3&&brake.braking);
 const reverse=await input(62,'KeyS');assert(reverse.speed<0&&reverse.gear===-1);
 await page.evaluate(()=>{const t=GTS.trip;t.resetCar();t.switch()});
 const reset=await input(0);assert.equal(reset.x,start.x);assert.equal(reset.speed,0);
 const idle=await shot('cockpit');
 await page.evaluate(()=>{const t=GTS.trip;t.who.hero='queen';t.time=2.83});
 await input(175,'KeyW');const cruise=await shot('cockpit-royal');
 assert(idle.needle-cruise.needle>1.7&&idle.wheel===cruise.wheel,'mph needle not following speed');
 await input(10,'KeyW','KeyD');const turned=await shot('cockpit-steer');
 assert(turned.wheel<-.3,'steering column not turning');
 await page.evaluate(()=>{const t=GTS.trip;t.who.hero='local';t.resetCar();t.togglePhoto();t.look(2.78,-.06)});
 await shot('bonnet');
 await page.evaluate(()=>{const t=GTS.trip;t.togglePhoto();t.resetCar()});
 const barrier=await input(230,'ArrowUp','ArrowLeft');
 assert(Math.abs(barrier.z)<5.6&&barrier.x<start.x-4,'protected cycle lane breached');

 // Reach the two pin sites on the throttle, without teleporting the car or
 // using reverse. Include the off-centre run after scraping the separator:
 // it can clip either the island tip or the angled kerb just beyond it.
 async function scrape(turn,hz){
  const result=await page.evaluate(({turn,hz})=>{
   const {world:w,trip:t}=GTS;t.chapter('drive');const m=t.motor,d=w.district;
   const dt=1/hz;let frames=0,hits=0,peak=0;
   function run(count,...keys){
    t.keys.clear();t.keys.add('KeyW');for(const k of keys)t.keys.add(k);
    for(let i=0;i<count;i++){
     if(++frames>26*hz)throw Error(`stalled on approach: ${m.x},${m.z}`);
     const x=m.x,z=m.z,a=m.yaw;t.tick(dt);t.camera(w.camera,innerWidth/innerHeight);
     if(m.contact>.1)hits++;
     peak=Math.max(peak,Math.abs(m.yaw-a)/dt);
     if(Math.hypot(x-m.x,z-m.z)>27*dt||!d.valid(m.x,m.z,.9))throw Error('invalid recovery step');
     const u=Math.sin(m.yaw),v=Math.cos(m.yaw);
     for(let j=-8;j<=8;j++)for(const side of [-1,0,1]){
      const f=m.length*j/16,r=side*m.width/2;
      const px=m.x+u*f+v*r,pz=m.z-v*f+u*r;
      if(d.ground(px,pz)>-.09||px>=34&&px<=322&&Math.abs(pz)>=6.4)throw Error(`off tarmac at ${px},${pz}`);
     }
    }
   }
   while(m.x>(turn?85:57))run(1);
   run(Math.round((turn?.7:.05)*hz),'KeyA');run(Math.round(.85*hz),'KeyA','Space');
   if(turn){while(m.x>turn)run(1);hits=0;run(1.5*hz,'KeyD')}
   run(hz);const x=m.x,z=m.z;run(3*hz);
   return {turn,hz,hits,peak,metres:Math.hypot(m.x-x,m.z-z),speed:m.speed};
  },{turn,hz});
  console.log('Kerb',result);
  assert(result.hits&&result.peak<3.5&&result.metres>10&&result.speed>3,'kerb pin or snap');
 }
 await scrape(0,60);await shot('bridge-clear');
 await scrape(-82,60);await scrape(-88,30);await shot('square-clear');

 // Run two connected itineraries using just analogue steering and pedals. Each
 // waypoint is an aim point, not a rail. Test the exact survey, fleet and camera
 // at every step without spending a GPU frame on every metre of the journey.
 async function tour(chapter,points){
  const result=await page.evaluate(({chapter,points})=>{
   const {world:w,trip:t}=GTS;t.chapter(chapter);const m=t.motor,c=w.camera,d=w.district;
   const old=chapter==='citydrive',clamp=v=>Math.max(-1,Math.min(1,v));
   let frames=0,travel=0,shortest=100,largestStep=0,lastArm=0,trafficTests=0;
   for(const [index,[x,z]] of points.entries()){
    let budget=850;
    while(Math.hypot(x-m.x,z-m.z)>3.8){
     if(--budget===0)throw Error(`${chapter}: stalled at ${m.x}, ${m.z} going to ${x}, ${z}`);
     const dx=x-m.x,dz=z-m.z,angle=Math.atan2(dx,-dz)-m.yaw;
     const err=Math.atan2(Math.sin(angle),Math.cos(angle));
     const target=old?7.8:index?8.3:Math.min(23,Math.max(8,Math.sqrt(Math.max(0,(m.x+95)*17))));
     t.stick=[clamp(2.22*err-.21*m.rate),clamp((m.speed-target)*.5)];
     t.tick(1/30);t.camera(c,innerWidth/innerHeight);
     if(!t.driving||!d.valid(m.x,m.z,.83)||d.ground(m.x,m.z)>-.09||!d.valid(c.position.x,c.position.z,.06))throw Error(`${chapter}: invalid position ${m.x}, ${m.z}`);
     if(!old&&m.x>34&&m.x<322&&Math.abs(m.z)>=5.6)throw Error('bridge boundary');
     shortest=Math.min(shortest,m.arm);if(lastArm)largestStep=Math.max(largestStep,Math.abs(m.arm-lastArm));lastArm=m.arm;
     const state={time:t.time,dt:1/30,player:t.who,camera:c,motor:m};
     if(old)w.away.crowd.update(state);else w.crowd.update(state.dt,t.time,t.who,d,c.position);
     w.traffic.update(state);
     for(const v of w.traffic.vehicles){
      if(!v.visible||Math.abs(v.x-m.x)>9||Math.abs(v.z-m.z)>9)continue;
      const cos=Math.abs(Math.cos(v.yaw-m.yaw)),sin=Math.abs(Math.sin(v.yaw-m.yaw));
      const u=v.x-m.x,h=v.z-m.z;
      const a=Math.abs(u*Math.cos(v.yaw)+h*Math.sin(v.yaw))-(v.width+m.width*cos+m.length*sin)*.5;
      const b=Math.abs(u*Math.sin(v.yaw)-h*Math.cos(v.yaw))-(v.length+m.length*cos+m.width*sin)*.5;
      if(Math.max(a,b)<0)throw Error(`overlap: ${v.type}`);trafficTests++;
     }
     travel+=Math.abs(m.speed)/30;frames++;
    }
   }
   return {chapter,frames,metres:Math.round(travel),trafficTests,shortest,largestStep};
  },{chapter,points});
  console.log(result);assert(result.trafficTests>50);assert(result.shortest>2&&result.largestStep<1.2,'camera boom jumped');return result;
 }
 const west=await tour('drive',[[-95,1.59],[-101,1.59],[-106,3],[-109,7],[-109,19],[-109,52],[-109.9,69],[-113.55,79],[-117,85],[-123,90],[-153,90],[-178,90],[-187,88],[-199.5,81.75],[-203,77],[-203,52],[-203,17],[-200.4,8],[-197,1],[-192,-2],[-157,-2],[-35,-2],[150,-2]]);
 assert(west.metres>825);await shot('return');
 await page.evaluate(()=>{const t=GTS.trip;t.chapter('drive');t.time=7.37;t.changeWeather(2)});
 await shot('blue-hour');
 await page.evaluate(()=>{const t=GTS.trip;t.chapter('citydrive');t.time=2.33;if(!t.driving||t.area!=='old')throw Error('wrong map')});
 await shot('old-street');
 const east=await tour('citydrive',[[-1,-45],[6,-42],[10,-35],[18,-28],[27,-21],[34,-17],[40,-11],[43,-5],[42,1],[37,10],[29,23],[16,36],[11,40],[7,40],[1,37],[-15,28],[-35,14],[-40,11],[-48,11],[-67,13],[-102,19],[-126,23]]);
 assert(east.metres>250);
 await page.evaluate(()=>{
  const {world:w,trip:t}=GTS;t.resetCar();w.render(0,true);t.driveCar();
  if(t.driving||!t.nearCar||!t.valid(t.who.x,t.who.z))throw Error('Old Street exit');
  t.chapter('night');if(!t.motor||t.motor.active||t.take?.phase!=='find')throw Error('shop parking');
  t.chapter('pier');w.render(0,true);if(t.motor||w.scene.getObjectByName('GTS 7 • London compact').visible)throw Error('car leaked into river chapter');
  t.chapter('drive');t.time=1.63;t.changeWeather(3);
 });
 await page.setViewportSize({width:430,height:844});await page.evaluate(()=>GTS.world.resize());
 await shot('portrait');
 await page.evaluate(()=>{const t=GTS.trip;t.changeWeather(2);t.who.hero='freddie';t.switch()});
 await input(150,'KeyW');await shot('portrait-cockpit');
 assert.deepEqual(errors,[]);console.log('Drive, camera, parking, map changes and screenshots passed');
}finally{await browser.close()}
