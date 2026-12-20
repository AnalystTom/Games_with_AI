import {clamp,rng,bank,inverse} from './city.mjs';
import {startRoam,leaveRoam,cityAction,cityPrompt,advanceCity,standing,arrival,cityLens,markPlace,changeRide} from './roam.mjs';
import {drawToy,fireToy} from './arcade.mjs';
import {points} from './metroPlan.mjs';
import {places,coordinates} from './walks.mjs';
import {palaceLights} from './crystal.mjs';
import {operate,develop,exhibitLens,exhibitPrompt} from './hallGuide.mjs';
import {shopStart,nearCounter,newTake,startDash,stepTake,conclude,retry,jumpWindow} from './caper.mjs';
import {resetFeet,lowObstacle,feet,recover,queueJump,track,shoulder} from './stride.mjs';
import {pierSpace} from './waterloo.mjs';
import {park,nearMotor,toggleMotor,resetMotor,drive,driveLens} from './motor.mjs';
import {keepPose,endPose,portraitLens} from './legends.mjs';
import {chaseDrive,inPlay,rearView,doubleDown,quitHot} from './double.mjs';
import {stretch} from './garage.mjs';
import {stepAboard,unmoor,boardingLens,catchLens,letGo,received} from './embark.mjs';
import {sampleTide,seeTide,notes} from './tideRide.mjs';
const {sin,cos,hypot,abs,PI,exp}=Math;
export const views=[
 {name:'Westminster Bridge',x:109.82,z:10.475,yaw:-1.866,pitch:.211},
 {name:'Parliament Square',x:-155,z:51,yaw:1.46,pitch:.183},
 {name:'Westminster Station',x:-34,z:12.2,yaw:.335,pitch:.06},
 {name:'Big Ben',x:52,z:-10.7,yaw:-2.047,pitch:.478},
 {name:'The South Bank',x:311,z:10.45,yaw:-1.991,pitch:.052},
 {name:'London Eye',x:77.34,z:-10.792,yaw:.742,pitch:.142},
 {name:'County Hall',x:327.34,z:-129.8,yaw:.074,pitch:.14},
 {name:'Westminster Abbey',x:-194,z:63,yaw:3.083,pitch:.094},
];
export const skies=[['After rain',0,0,0,.77,'18:42'],['High summer',1,0,0,.087,'14:18'],['Blue hour',0,1,0,.917,'21:06'],['Thunderstorm',.16,.62,1,1,'19:53'],['After hours',0,.887,.077,.978,'20:17']];
export const angles=(a,b)=>Math.atan2(sin(a-b),cos(a-b));
const heading=(a,b)=>Math.atan2(a,-b);
const wrap=(x,l)=>((x%l)+l)%l;
export class Crowd{
 constructor(world){
  const rand=rng(733967);this.all=[];
  const stream=(pts,n,side=.445,stationary=false)=>{
   let L=0,pairs=[];for(let i=1;i<pts.length;i++){const [x,z]=pts[i-1],[a,b]=pts[i],len=hypot(a-x,b-z);pairs.push({x,z,dx:(a-x)/len,dz:(b-z)/len,len,base:L});L+=len;}
   for(let i=0;i<n;i++){
    let speed=stationary?0:1.085+rand()*.63,dist=(i+.28+.568*rand())*L/n;
    this.all.push({x:0,z:0,y:0,speed,yaw:0,offset:side+rand()*.144,visible:true,L,pairs,dist,dir:i%2===0?1:-1,pause:stationary,phase:rand()*PI*2});
   }
  };
  stream([[-92,10.97],[48,10.845],[287,10.725],[394,11.56]],27,.551);
  stream([[-76,-10.159],[35,-10.913],[277,-10.794],[397,-10.89]],19,.58);
  stream([[42,12.054],[291,12.132]],7,0,true);
  stream([[-123,15],[-178,15],[-182,76],[-146,77],[-119,74],[-117,14]],9,.493);
  stream([[327,-14],[330,-84],[326.3,-110],[329,-154],[332,-181],[341.8,-218],[347,-246],[358,-302]],13,.548);
  stream([[-93,132],[-92,55],[-94,-28],[-103,-77]],4,.53);
  // Street performers, local commuters and promenades on both banks. Give
  // passing the camera priority over re-spawning at an arbitrary ring radius.
  stream([[-76,10.46],[127,10.57],[284,10.28],[391,11.17]],22,.288);
  stream([[-76,-10.75],[2,-10.62],[232,-10.76],[373,-11.089]],23,.348);
  stream([[29,-12.09],[308,-12.09]],9,0,true);
  stream([[317.98,25],[318.63,64],[314.1,110],[307.17,165]],15,.416);
  stream([[328.5,-22],[326.5,-98],[332.8,-140],[342,-224],[354,-290]],15,.642);
  stream([[24,-22],[19,-58],[19,-106],[7,-184]],9,.34);
  stream([[-187,47],[-176,28],[-126,29],[-122,52],[-126,76],[-175,72]],13,.574);
  stream([[-81,-11.214],[-24,-10.094],[28,-10.774]],12,.328);
  this.courier={x:315.446,z:57.625,y:0,yaw:.735,speed:0,task:true,visible:false};this.all.push(this.courier);
 }
 update(dt,time,who,district,camera){
  // Give the hero and the short follow-camera arm a corridor on the bridge.
  // Travellers step across the path ahead of time, not through the lens.
  const cx=camera.x-who.x,cz=camera.z-who.z,arm=cx*cx+cz*cz;
  const follow=who.visible&&arm>.4&&arm<28;
  for(let i=0;i<this.all.length;i++){
    const p=this.all[i];if(p===this.courier)continue;p.dist+=dt*p.speed*p.dir;
    if(p.dist>p.L||p.dist<0){p.dir=-p.dir;p.dist=clamp(p.dist,0,p.L)}
    const seg=p.pairs.find(k=>k.base+k.len>=p.dist)||p.pairs.at(-1),d=p.dist-seg.base;
    let a=seg.x+d*seg.dx,b=seg.z+d*seg.dz,dd=(a-who.x)**2+(b-who.z)**2;
    const side=p.dir*(p.offset+.124*sin(p.phase+time*.697));
    const across=(who.z-b)*seg.dx-(who.x-a)*seg.dz;
    const escape=clamp((10.2-dd)/7.25)*clamp(.954-abs(side-across));
    let aim=side+escape*(side>across?1:-1);
    if(follow&&dd<60&&!p.pause){
     const along=clamp(((a-who.x)*cx+(b-who.z)*cz)/arm),dx=who.x+along*cx-a,dz=who.z+along*cz-b;
     const center=dz*seg.dx-dx*seg.dz,reach=clamp(1.33-.29*(dx*seg.dx+dz*seg.dz)**2);
     const bias=center<-.34?1:center>.34?-1:p.dir;
     const delta=(aim-center)*bias;
     if(delta<.91&&delta> -1.2)aim+=(.91-delta)*reach*bias;
    }
    p.avoid=(p.avoid??aim)+(aim-(p.avoid??aim))*(dt>0?1-exp(-dt*6.26):1);
    const q=p.pause?0:clamp(p.avoid,-1.29,1.29);
    p.x=a-q*seg.dz;p.z=b+q*seg.dx;p.y=district.ground(p.x,p.z);
    let target=p.pause?(-2.867+.395*sin(p.phase+.34*time)):heading(seg.dx*p.dir,seg.dz*p.dir);
    if(p.pause&&seg.z<0)target+=PI;
    if(Math.abs(p.x-who.x)+Math.abs(p.z-who.z)<1.38&&p.pause)target=heading(who.x-p.x,who.z-p.z);
    if(p.initialised)p.yaw+=angles(target,p.yaw)*(dt>0?1-exp(-dt*8):1);else{p.yaw=target;p.initialised=true;}
    p.visible=!(p.x>34&&p.x<322&&abs(p.z)>12.465)||p.pause;
    if(!district.valid(p.x,p.z,.098))p.visible=false;
    if(p.pause&&dd<.092)p.visible=false;
  }
 }
}
export const course=[[252,57],[211,47],[176,24],[176,-24],[192,-91],[238,-158],[218,-240],[243,-314],[266,-374.5]];
// Score against the line actually drawn by the two channel markers. The last
// stop has one light and a berth, not a gate that leads through the ferry.
export const gates=course.map(([x,z],i)=>{
 const before=course[i-1]||[280,60],after=course[i+1]||[269,-404];
 const yaw=i===2||i===3?0:Math.atan2(after[0]-before[0],before[1]-after[1]);
 return {x,z,dx:cos(yaw),dz:sin(yaw),width:i===course.length-1?7.57:12.64};
});
export function through(g,x0,z0,x1,z1){
 const a=g.dz*(x0-g.x)-g.dx*(z0-g.z),b=g.dz*(x1-g.x)-g.dx*(z1-g.z);
 if((a<0)===(b<0)||a===b)return false;
 const u=a/(a-b),x=x0+(x1-x0)*u-g.x,z=z0+(z1-z0)*u-g.z;
 return abs(x*g.dx+z*g.dz)<=g.width;
}
export const pontoon=[287.82,60];
const boarding=[315.4,60];
const isBoat=st=>st==='run'||st==='finish'||st==='miss';
export class Trip{
 constructor(world){this.world=world;this.mode='free';this.who={speed:0,x:0,z:0,y:0,yaw:0,visible:true};this.launch={x:292,y:-8.25,z:81,yaw:-1.57,speed:0,roll:0,visible:false};this.first=false;this.keys=new Set();this.stick=[0,0];this.time=0;this.weather=0;this.step=0;this.snap=0;this.onMessage=()=>{};this.onAction=()=>{};this.place(views[0]);this.jumpTime=0;this.sprint=false;this.photo=false;this.zoom=1;this.glide=0;this.routeDone=new Set();this.goals=new Set();this.stamps=new Map();this.gifts=new Set();this.found=new Set();this.passage=null;this.impressions=new Set();this.plates=new Map();this.handbill=false}
 get driving(){return !!this.motor?.active}
 get nearCar(){return nearMotor(this)}
 driveCar(){
  if(this.city?.phase==='busted')return;
  if(inPlay(this)){if(this.hot.phase==='busted')quitHot(this);else this.onMessage('Reach Big Ben to finish the drive');return}
  this.hot=null;endPose(this);if(!toggleMotor(this))return;
  this.onAction('carDoor');
  if(this.city)changeRide(this);else this.onMessage(this.driving?'':'Back on foot');
 }
 draw(swap=false){drawToy(this,swap)}
 fire(u,v){fireToy(this,u,v)}
 resetCar(){
  if(this.city?.stars){this.onMessage('No reset while wanted');return}
  if(this.hot){
   if(this.hot.phase==='run'||this.hot.phase==='ready'){this.onMessage('Finish the chase first');return}
   return doubleDown(this);
  }
  if(this.driving){resetMotor(this);this.onMessage('Car reset')}
 }
 get lost(){return this.mode==='lost'}
 get crystal(){return this.mode==='crystal'}
 get boating(){return isBoat(this.mode)}
 get riding(){return this.mode==='bus'}
 get area(){return this.world.away?.key}
 get views(){return this.city?points:this.world.away?.art.views??(this.lost?this.world.lost.views:views)}
 get tag(){return this.lost?'Old London Bridge':this.boating?'River Thames':this.world.district.region(this.who.x,this.who.z)}
 get current(){return this.boating?this.launch:this.passage||this.who}
 get onLanding(){const p=this.who;return !this.area&&p.x>284.6&&p.x<313.56&&abs(p.z-60)<10.4}
 get waypoint(){return this.mode==='run'?course[this.gate]:this.mode==='pier'?(this.atPier?pontoon:boarding):null}
 get missionActive(){return this.mode==='pier'||this.boating}
 get nearWherry(){return this.lost&&this.who.x<-.32&&this.who.x>-6.28&&abs(this.who.z-55)<2.71}
 get clock(){
  if(this.missionActive)return 21*3600-Math.max(0,this.limit-this.mission);
  const [h,m]=this.showingTime.split(':').map(Number);return 3600*h+60*m;
 }
 get showingTime(){
  if(this.crystal)return palaceLights[this.weather][5];
  if(!this.missionActive)return places[this.area]?.times?.[this.weather]??skies[this.weather][5];
  const t=Math.min(21*3600,Math.floor(this.clock));return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':');
 }
 get geo(){if(this.area)return coordinates(this.world.away.data.origin,this.current.x,this.current.z);if(this.lost)return [51.50803-this.current.z/111257,-.08765+this.current.x/69435];return inverse(this.current.x,this.current.z)}
 get north(){return this.city?0:this.area?this.world.away.data.origin[2]:this.lost?0:.0548}
 get compass(){return ((this.yaw+this.north)*180/PI%360+360)%360}
 get maps(){let h=this.compass;return 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+this.geo.map(a=>a.toFixed(7)).join('%2C')+'&heading='+h.toFixed(1)+'&pitch='+(this.pitch*180/PI).toFixed(1)+'&fov=82'}
 valid(x,z,r=.26){return this.lost?this.world.lost.walk(x,z):this.world.district.valid(x,z,r)}
 place(view){
  if(!view)return;endPose(this);this.passage=null;if(this.demo)this.demo.centre=false;
  const p=this.who;Object.assign(p,{x:view.x,z:view.z,y:0,yaw:view.yaw,speed:0,visible:true});this.yaw=p.yaw;this.pitch=view.pitch;this.vx=this.vz=0;
  if(!this.valid(p.x,p.z)){
   find:for(let r=.24;r<13;r+=.24)for(let k=0;k<19;k++){let x=view.x+r*sin(k*2.4),z=view.z+r*cos(k*2.4);if(this.valid(x,z)){p.x=x;p.z=z;break find}}
  }
  p.y=this.lost?0:this.world.district.ground(p.x,p.z);
  // Portrait framing has a much narrower horizontal lens. At the arrival only,
  // keep the landmark inside the frame; never force the player's gaze in motion.
  if(this.area&&this.world.camera.aspect<.91&&view===this.views[0]){
   const [tx,,tz]=this.world.away.art.postcard.at;
   const d=angles(heading(tx-p.x,tz-p.z),p.yaw),edge=this.world.camera.aspect*.32;
   this.yaw=p.yaw+=d-clamp(d,-edge,edge);
  }
  resetFeet(this);this.photo=false;this.selfie=false;this.zoom=1;this.stop();this.snap=1;this.world.lens.reset=true;this.moving=0;this.lookLag=0;this.cameraMode='walk';
 }
 go(id){if(this.city){markPlace(this,id);return}this.hot=null;this.endReplay();if(this.take){this.mode='old';this.take=null;this.who.carry=false;this.who.grab=99}if(!this.lost&&!this.area){this.mode='free';if(this.savedWeather!=null){this.weather=this.savedWeather;this.savedWeather=null}}this.launch.visible=false;this.place(this.views[id%this.views.length]);park(this);this.onMessage(this.views[id%this.views.length].name)}
 chapter(mode){
  if(mode==='double')return doubleDown(this);
  if(mode==='night'&&!this.world.archive)mode='roam';
  const entrance=mode,roam=['roam','roamBridge','roamDrive','roamSquare'].includes(entrance);
  if(this.city&&roam)return;
  leaveRoam(this);if(roam)mode='roam';
  this.hot=null;this.endReplay();this.tape=null;this.who.carry=false;this.who.grab=99;this.demo=null;this.motor=null;
  const wheels=mode==='drive'||mode==='citydrive';
  if(wheels)mode=mode==='drive'?'free':'old';
  const destination=mode==='night'?'old':mode;
  // A successful robbery can lead to the river job. Keep its identity on a
  // pier retry, but never credit the wallet twice (including during replay).
  if(mode!=='pier')this.haul=null;
  else if(this.take?.phase==='won')this.haul={number:this.take.number,cash:this.take.value};
  this.take=mode==='night'?newTake(this.preferredPath):null;
  if(this.area&&this.homeLight!=null&&!places[destination]&&mode!=='crystal'){this.weather=this.homeLight;this.homeLight=null}
  this.mode=mode;this.first=this.lost;this.world.setArea(destination);this.launch.visible=mode==='pier';this.boatCam=0;this.onAction('chapter');
  if(roam){
   this.savedWeather=null;this.homeLight=null;startRoam(this,entrance);
   const portrait=this.world.camera.aspect<.89;
   const square=portrait?{...arrival,x:-21.62,z:-335.43,yaw:.064,pitch:.096}:arrival;
   this.place(entrance==='roam'?standing:entrance==='roamSquare'?square:views[0]);park(this,entrance==='roamDrive');
   this.onMessage('');return;
  }
  if(this.area){
   this.homeLight??=this.savedWeather??this.weather;this.savedWeather=null;
   this.demo=null;this.weather=this.crystal?0:places[this.area].weather;
   this.place(this.take?shopStart:this.views[0]);park(this,wheels);this.onMessage('');return;
  }
  if(mode==='pier'){
   this.savedWeather??=this.weather;this.weather=2;
   this.mission=0;this.gate=0;this.limit=48;Object.assign(this.launch,{x:283.08,z:60,roll:0,speed:0,yaw:0,lift:0,slip:0});
   this.atPier=false;this.hasFilm=false;this.boardFrom=null;this.intro=0;this.hit=0;this.chaseYaw=null;this.scored=false;this.warned=false;this.newRecord=false;this.delivered=-1;this.departure=0;this.splits=[];this.moving=0;
   this.place({x:317.71,z:31.6,yaw:-3.079,pitch:-.081});this.onMessage(this.haul?'Your driver made it. Meet the courier on the pier.':'Collect the last reel at Pier 07.');
  }else{if(this.savedWeather!=null){this.weather=this.savedWeather;this.savedWeather=null}this.place(this.views[0]);park(this,wheels);this.onMessage(this.lost?'Explore Bridge Row   ·   1630':wheels?'':'Westminster Bridge')}
 }
 get light(){return this.crystal?palaceLights[this.weather][0]:this.area==='oxford'?['Winter sun','Midday','Christmas lights','Winter storm'][this.weather]:skies[this.weather][0]}
 changeWeather(i){this.weather=i??(this.weather+1)%(this.city?skies.length:4);this.onMessage(this.light+'   ·   '+this.showingTime);this.world.lens.reset=true}
 look(x,y){this.lookLag=2.9;if(this.passage){const a=this.passage;a.pan+=x/this.zoom;a.tilt=clamp(a.tilt+y/this.zoom,-.78,.74);return}if(this.boating){this.boatCam=clamp(this.boatCam+x,-1.788,1.788);this.pitch=clamp(this.pitch+y,-.49,.36);return}this.yaw+=x/this.zoom;this.pitch=clamp(this.pitch+y/this.zoom,-1.23,1.315);this.snap=1;}
 switch(){this.first=!this.first;this.world.lens.reset=true;this.onMessage(this.first?'First person':'Third person')}
 togglePhoto(){endPose(this);this.photo=!this.photo;this.selfie=false;this.zoom=1;this.stop();this.world.lens.reset=true;if(this.photo)this.oldYaw=this.who.yaw;else if(Number.isFinite(this.oldYaw))this.who.yaw=this.oldYaw}
 flip(){if(!this.photo||this.riding||this.boating||this.driving||this.passage)return;this.selfie=!this.selfie;this.who.yaw=this.selfie?this.yaw+PI:this.oldYaw;this.zoom=1;this.world.lens.reset=true}
 stop(){this.keys.clear();this.stick=[0,0];this.sprint=false;if(this.who.jump)this.who.jump.queued=0;if(this.city)this.city.toy.wait=null}
 jump(){queueJump(this)}
 get jumpCue(){return jumpWindow(this)?.lit&&!this.who.jump.air}
 retryTake(){if(this.take)retry(this)}
 get shopping(){
  if(this.area!=='oxford')return null;
  const p=this.who;
  let best=null;
  for(const item of this.world.away.presents||[]){
   if(this.gifts.has(item.name))continue;
   const d=hypot(item.x-p.x,item.z-p.z);
   if(!best||d<best.distance)best={...item,distance:d};
  }
  return best;
 }
 ready(){
  if(this.city)return cityPrompt(this);
  if(this.driving)return '';
  if(this.crystal)return exhibitPrompt(this);
  if(this.take?.phase==='busted'||this.take?.phase==='won')return 'Try again';
  if(this.take?.phase==='lift'&&this.take.loading)return 'Release to run';
  if(this.world.archive&&(!this.take||this.take.phase==='find')&&nearCounter(this)&&!this.who.jump.air)return 'Rob the shop';
  if(this.area){const item=this.shopping;return item&&item.distance<3.75?'Collect '+item.name:''}
  if(this.mode==='pier')return this.atPier&&this.onLanding&&hypot(this.who.x-pontoon[0],this.who.z-pontoon[1])<2.51?'Board the launch':!this.atPier&&hypot(this.who.x-boarding[0],this.who.z-60)<4?this.haul?'Take the package':'Take the reel':'';
  if(this.playback)return 'Return to finish';
  if(this.boating)return this.mode==='run'?'Restart from pier':'Run again';
  if(this.riding)return 'Leave the bus';if(this.lost)return this.passage?'Back to the street':this.nearWherry?'Ride the tide':'Visit wherry landing';
  if(abs(this.who.z)<19&&this.who.x> -200&&this.who.x<449)return 'Ride a bus';
  if(this.onLanding||hypot(this.who.x-boarding[0],this.who.z-60)<5.2)return 'Start The last boat';
  return '';
 }
 discover(index){
  if(this.found.has(index))return;this.found.add(index);this.onAction('gate');
  this.onMessage(`${notes[index].name}   /   ${this.found.size} of 4 notes`);
 }
 action(){
  if(this.city&&(!this.driving||this.city.phase==='busted'))return cityAction(this);
  endPose(this);if(this.driving)return this.driveCar();
  if(this.crystal)return operate(this);
  if(this.playback){this.endReplay();return}
  if(this.take?.phase==='busted'||this.take?.phase==='won'){this.retryTake();return}
  if(this.world.archive&&(!this.take||this.take.phase==='find')&&nearCounter(this)&&!this.who.jump.air){startDash(this);return}
  if(this.area){
   const item=this.shopping;if(!item||item.distance>=3.75)return;
   this.gifts.add(item.name);const total=this.world.away.presents.length,done=this.gifts.size===total;
   this.onAction(done?'finish':'parcel');this.onMessage(done?'Christmas shopping complete':`${item.name}   ·   ${this.gifts.size} of ${total}`);
   return;
  }
  if(this.lost){
   if(!this.passage&&!this.nearWherry){this.go(9);this.onMessage('West landing   ·   Take a wherry');return;}
   if(this.passage){const a=this.passage;this.yaw=a.from;this.first=a.fp;this.pitch=a.fromPitch;this.passage=null;this.onMessage('Back on Bridge Row')}
   else{this.passage=sampleTide({fp:this.first,from:this.yaw,fromPitch:this.pitch,pan:0,tilt:0},0);this.first=true;this.onMessage('A wherry on the ebb   ·   V to follow')}
   this.who.speed=0;this.vx=this.vz=0;this.stop();this.onAction('board');this.world.lens.reset=true;return;
  }
  if(this.riding){let p=this.who;this.mode='free';this.place({x:clamp(p.x,-182,436),z:this.bus.z<0?-10.25:10.33,yaw:this.bus.yaw,pitch:.04});this.first=this.preBus;this.onAction('stepOff');this.onMessage('Back on foot');return}
  if(this.mode==='pier'&&this.ready()){
   if(!this.atPier){this.atPier=true;this.hasFilm=true;this.yaw=-PI/2;this.pitch=-.178;this.who.yaw=this.yaw;this.who.z=60;this.vx=this.vz=0;this.onAction('gate');this.onMessage(this.haul?'Take the package to the launch.':'Take the reel down the gangway.');return}
   this.boardFrom=stepAboard(this.who);
   this.mode='run';this.first=false;this.boatCam=0;this.pitch=-.141;this.yaw=this.chaseYaw=this.launch.yaw;
   this.onAction('board');this.gate=0;this.intro=0;this.stop();this.world.lens.reset=true;
   this.tape={start:this.boatState(),steps:[]};this.onMessage('Pass between the green lights. Ferry at nine.');return;
  }
  if(this.boating){this.chapter('pier');return}
  if(this.mode==='free'&&this.ready()){
   if(this.who.z>42)return this.chapter('pier');
   const p=this.who,score=b=>Math.abs(p.x-b.x)+(Math.sign(b.z)===Math.sign(p.z)?0:152)+Math.max(0,Math.abs(b.x-153)-242)*3;
   this.bus=this.world.traffic?.vehicles.filter(b=>b.type==='bus'&&Math.abs(b.x-148)<274).sort((a,b)=>score(a)-score(b))[0];
   if(!this.bus)return;
   this.mode='bus';this.preBus=this.first;this.first=true;this.yaw=this.bus.yaw;this.pitch=.009;Object.assign(p,{x:this.bus.x,z:this.bus.z,speed:this.bus.speed});this.onAction('bus');this.world.lens.reset=true;this.onMessage('Top deck  ·  V for chase view');
  }
 }
 // Record steering, throttle and the exact integration intervals. Re-run the
 // same physics at any display rate. Never store frames or change a score on
 // playback. Surrounding traffic and the sky continue on their own clock.
 boatState(){
  const state={launch:{...this.launch},splits:[...this.splits]};
  for(const key of ['mode','mission','gate','first','yaw','pitch','chaseYaw','boatCam','hit','intro','scored','warned','newRecord','delivered','departure','landX','landZ','landYaw'])state[key]=this[key];
  return state;
 }
 get canReplay(){return this.mode==='finish'&&this.delivered>=2.8&&!this.playback&&!!this.tape?.steps.length}
 watchRun(){
  if(this.playback){this.endReplay();return}
  if(!this.canReplay)return;
  this.playback={resume:this.boatState(),index:0,budget:0};const {start}=this.tape;
  Object.assign(this,start,{launch:{...start.launch},splits:[]});this.stop();
  this.world.lens.reset=true;this.onAction('board');this.onMessage('Your run   ·   V to change camera');
 }
 endReplay(){
  if(!this.playback)return;
  Object.assign(this,this.playback.resume);this.playback=null;this.stop();
  this.world.lens.reset=true;this.onMessage('Back at the finish');
 }
 playInputs(dt){
  const p=this.playback,a=this.tape.steps;p.budget+=dt;
  while(p.index<a.length&&p.budget+1e-9>=a[p.index]){
   const i=p.index;p.index+=3;p.budget-=a[i];this.boat(a[i],a[i+1],a[i+2]);
  }
  if(p.index===a.length){
   if(this.mode!=='finish'){this.endReplay();return}
   if(p.budget>0)this.boat(p.budget,0,0);p.budget=0;
   if(this.delivered>=5.3)this.endReplay();
  }
 }
 boat(dt,input,steer){
  const l=this.launch,prior=l.speed,start=this.intro;
  if(this.mode==='run'){
   if(this.tape&&!this.playback&&dt>0){
    if(this.tape.steps.length<72000)this.tape.steps.push(dt,input,steer);else this.tape=null;
   }
   this.mission+=dt;
  }
  if(this.mode==='miss'||this.delivered>=0&&this.delivered<2.75)input=steer=0;
  this.intro+=dt;this.hit=Math.max(0,this.hit-dt);
  if(this.mode==='finish'){
   const was=this.delivered;this.delivered+=dt;
   if(was<letGo&&this.delivered>=letGo)this.onAction('arc');
   if(was<received&&this.delivered>=received)this.onAction('catch');
  }
  if(this.mode==='miss')this.departure+=dt;
  if(this.mode==='run'&&this.boardFrom&&start<this.boardFrom.end&&this.mission<this.limit){
   const b=this.boardFrom;unmoor(l,b,this.intro);this.yaw=this.chaseYaw=l.yaw;
   if(start<b.land&&this.intro>=b.land)this.onAction('deck');
   if(this.intro<=b.end)return;
   dt=this.intro-b.end;
  }
  const x0=l.x,z0=l.z;
  l.speed=clamp(l.speed+dt*(input>=0?input*10.413:input*14.2)-dt*l.speed*.434,-5,21.5);
  l.lift+=(clamp((l.speed-prior)/(dt||1)/7)*.106-l.lift)*(1-exp(-dt*5.78));
  const plane=clamp((abs(l.speed)-6)/15),desired=steer*(.78+.62*clamp(abs(l.speed)/6)-.74*plane);
  l.yaw+=dt*desired;l.roll+=(-desired*(.09+.127*plane)-l.roll)*(1.-exp(-dt*4.31));
  l.slip+=(-desired*.164*plane-l.slip)*(1.-exp(-dt*6.81));
  const courseYaw=l.yaw+l.slip;
  let x=l.x+sin(courseYaw)*l.speed*dt,z=l.z-cos(courseYaw)*l.speed*dt;
  const banks=this.world.district.river;
  if(pierSpace(x,z)<2.18||pierSpace(x+2.86*sin(l.yaw),z-2.86*cos(l.yaw))<1.85||pierSpace(x-2.86*sin(l.yaw),z+2.86*cos(l.yaw))<1.85||x<bank(banks[0],z)+12||x>bank(banks[1],z)-12||z< -449||z>358||abs(z)<16.3&&[75,116,157,198,239,280].some(k=>abs(x-k)<6.13)||x>282.7&&abs(z-60)<13||abs(x-277)<6.36&&abs(z+381+this.departure*5.5)<18.6){
   if(!this.hit&&abs(l.speed)>4&&this.mode==='run'){this.mission+=1.5;this.hit=.61;this.onMessage('Hull contact   +1.5 s');this.onAction('miss')}
   l.speed*=-.32;
  }else{l.x=x;l.z=z}
  if(this.mode==='run'){
   if(!this.scored&&this.gate===3&&Math.abs(l.z)<3&&Math.abs(l.x-177.5)<4.4){this.scored=true;this.mission=Math.max(0,this.mission-1);this.onMessage('Centre arch   −1.0 s');this.onAction('gate')}
   const [gx,gz]=course[this.gate],last=this.gate===course.length-1;
   if(last?hypot(gx-l.x,gz-l.z)<8.95:through(gates[this.gate],x0,z0,l.x,l.z)){
    const split=this.champion?.[this.gate];this.splits.push(this.mission);this.gate++;this.onAction('gate');
    if(split&&!last&&!this.playback){let diff=this.mission-split;this.onMessage(`${diff<0?'Ahead':'Behind'} by ${Math.abs(diff).toFixed(1)} s`)}
   }
   if(this.mission>=this.limit){this.mode='miss';this.onAction('miss');this.onAction('bell');this.onMessage('The ferry left. Try again?');}
   else if(this.gate===course.length){
    this.mode='finish';this.delivered=0;this.newRecord=!this.best||this.mission<this.best;
    if(this.newRecord&&!this.playback){this.best=this.mission;this.champion=this.splits.slice()}
    this.landX=l.x;this.landZ=l.z;this.landYaw=l.yaw;l.speed=0;
    this.onAction('finish');this.onMessage('Delivered  ·  '+this.mission.toFixed(1)+' s');
   }
  }
  if(this.mode==='finish'&&this.delivered<=2.82){
   const f=clamp(this.delivered/.86),a=1-(1-f)**3;
   l.x=this.landX+(267.41-this.landX)*a;l.z=this.landZ+(-373.46-this.landZ)*a;l.yaw=this.landYaw+angles(-.018,this.landYaw)*a;
  }
  const lag=clamp(abs(l.speed)/19);
  this.chaseYaw??=l.yaw;this.chaseYaw+=angles(l.yaw,this.chaseYaw)*(1-exp(-dt*(6.83-lag*2.51)));
  this.yaw=(this.first?l.yaw:this.chaseYaw)+this.boatCam;this.boatCam*=exp(-dt*1.88);
 }
 tick(dt){
  const p=this.who,k=this.keys;if(this.photo)return;
  // At low frame rates a pursuing officer must not get a frame’s head
  // start before the player moves. Integrate both at the same small step.
  if((this.city?.phase==='run'||this.take?.phase==='run')&&dt>.016667){
   const n=Math.ceil(dt*60-.00001);for(let i=0;i<n;i++)this.tick(dt/n);return;
  }
  const down=(...s)=>s.some(v=>k.has(v))?1:0;
  const forward=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')-this.stick[1];const side=down('KeyD')-down('KeyA')+this.stick[0];
  const turn=down('ArrowRight')-down('ArrowLeft');let run=this.sprint||k.has('ShiftLeft')||k.has('ShiftRight');
  this.time+=dt;this.poseDt=dt;this.lookLag=Math.max(0,this.lookLag-dt);
  if(this.city?.phase==='busted'){advanceCity(this,dt);return}
  if(this.driving){
   if(this.hot)return chaseDrive(this,dt,forward,side+turn,drive);
   const x=this.motor.x;drive(this,dt,forward,side+turn);if(!this.city?.stars)stretch(this,x);else this.motor.timed=null;
   if(this.city)advanceCity(this,dt);return;
  }
  if(keepPose(this,dt,forward,side,turn)){if(this.city)advanceCity(this,dt);return}
  if(this.crystal)develop(this);
  if(this.take&&stepTake(this,dt,forward,side,turn))return;
  if(this.passage){
   const a=this.passage;sampleTide(a,a.t+dt);
   if(abs(a.x)<4.5)this.discover(3);
   if(!this.lookLag){a.pan*=exp(-dt*2.47);a.tilt*=exp(-dt*1.45)}
   if(a.t>22.7)this.action();return;
  }
  if(this.lost)for(let i=0;i<3;i++)if(abs(p.z-notes[i].z)<7.7)this.discover(i);
  if(this.mode==='pier'&&this.hasFilm){this.mission=Math.min(this.limit,this.mission+dt);if(this.mission>=this.limit){this.chapter('pier');this.onAction('bell');this.onMessage(this.haul?'Missed the ferry. Meet the courier again.':'Missed the ferry. Collect a fresh reel.');return}}
  if(this.missionActive&&this.limit-this.mission<10&&!this.warned){this.onAction('bell');this.warned=true}
  if(this.playback){this.playInputs(dt);return}
  if(this.boating){this.boat(dt,clamp(forward,-1,1),clamp(side+turn,-1,1));return}
  this.yaw+=dt*turn*1.71;
  if(this.riding){
   const b=this.bus;b.at?.(this.time);
   if(this.first){this.pitch=clamp(this.pitch,-.46,.47);this.yaw=b.yaw+clamp(angles(this.yaw,b.yaw),-1.447,1.447)}
   if(Math.abs(b.x-144)>307){this.action();return}
   Object.assign(p,{x:b.x,y:0,z:b.z,speed:b.speed,yaw:b.yaw});return;
  }
  // Settle straight down the pavement only for the initial forwards push.
  // A manual look, turn or sidestep immediately yields full control.
  if(this.snap===1&&!this.lookLag&&this.mode==='free'&&forward>.12&&!turn&&!side&&Math.abs(p.z)<12.47&&p.x>93&&p.x<111&&Math.abs(this.yaw+1.571)<.4){
   this.yaw+=(-PI/2-this.yaw)*(1-exp(-dt*3.84));
  }else if(turn||side||this.lookLag>0)this.snap=0;
  dt=recover(this,dt);
  const dash=this.take?.phase==='run',quick=run||dash&&hypot(...this.stick)>.764;
  run=run||dash||!!this.city&&hypot(...this.stick)>.875;
  const slow=dash&&this.take.scramble?1-.526*clamp(this.take.scramble*3.6):1;
  const norm=Math.max(1,hypot(forward,side)),speed=(dash?quick?7.25:5.96:run?this.city?6.77:5.81:this.city?2.69:2.262)*slow/norm;
  const dx=(sin(this.yaw)*forward+cos(this.yaw)*side)*speed,dz=(-cos(this.yaw)*forward+sin(this.yaw)*side)*speed;
  if(dt>0){
   const res=1-exp(-dt*(p.jump.air?5.44:dash?10.7:14.7));this.vx+=(dx-this.vx)*res;this.vz+=(dz-this.vz)*res;
   if(hypot(this.vx,this.vz)>.1){const angle=heading(this.vx,this.vz);p.yaw+=angles(angle,p.yaw)*(1.-exp(-dt*15));}
   const ox=p.x,oz=p.z,precise=this.take||p.jump.air||p.jump.queued>0;
   const chunks=Math.ceil(dt/(precise ? .0095 : .0295));
   const can=(x,z)=>this.valid(x,z)&&!lowObstacle(this,x,z);
   for(let s=0;s<chunks;s++){
    let x=p.x+dt*this.vx/chunks,z=p.z+dt*this.vz/chunks;
    if(can(x,z)){p.x=x;p.z=z;feet(this,dt/chunks);continue;}
    // Slide along the tangent of a bollard, trunk or lamp. A glancing contact should
    // never pin someone walking straight down a pavement with the keyboard.
    let shaped=false;
    if(!this.lost)for(let [a,b,r] of this.world.district.nearPosts?.(x,z)||this.world.district.blockers){
      const px=x-a,pz=z-b,len=hypot(px,pz)||.0001,rad=r+.263;
      if(len>=rad)continue;
      const ax=a+px*rad/len,az=b+pz*rad/len;
      if(can(ax,az)){p.x=ax;p.z=az;shaped=true;break}
    }
    if(!shaped){if(can(x,p.z))p.x=x;if(can(p.x,z))p.z=z;}
    feet(this,dt/chunks);
   }
   p.speed=hypot(p.x-ox,p.z-oz)/dt;
   if(!p.jump.air)this.step+=p.speed*dt*(run?4.25:5.327);
   track(this,dt);
   if(this.mode==='pier'&&p.x>309&&this.onLanding&&!this.atPier){this.atPier=this.hasFilm=true;this.onAction('gate');this.onMessage(this.haul?'Package collected · down to Pier 07':'Reel collected · down to Pier 07')}
   this.moving+=(clamp((p.speed-.18)/1.72)-this.moving)*(1-exp(-dt*3.12));
   if(!this.lookLag&&this.moving>.21&&!this.first&&!this.onLanding){this.pitch+=(-.052-this.pitch)*(1-exp(-dt*.716*this.moving));}
   if(!this.city&&!this.lost&&!this.riding&&p.speed>1.03){
    for(const [i,loc] of this.views.entries()){
     const key=this.area?this.area+':'+i:i;
     if(hypot(loc.x-p.x,loc.z-p.z)<8.07&&!this.routeDone.has(key)){
      this.routeDone.add(key);if(i!==0&&!this.take)this.onMessage(loc.name);
     }
    }
   }
  }
  if(this.city)advanceCity(this,dt);
 }
 camera(camera,ratio){
  if(this.driving){if(!rearView(this,camera,ratio))driveLens(this,camera,ratio);if(this.city)cityLens(this,camera,ratio);return}
  if(this.who.poseAge!=null)return portraitLens(this,camera,ratio);
  if(this.passage)return seeTide(this,camera,ratio);
  const p=this.who;let fp=this.first||this.photo;let yaw=this.yaw,pitch=this.pitch,roll=0;
  if(!fp&&this.take?.phase==='run'&&!this.lookLag)yaw+=this.take.pan;
  p.visible=(!fp||this.selfie)&&!this.boating&&!this.riding&&(!this.lost||!!this.world.cast);
  let {x,z,y}=p;let bob=clamp(p.speed/2,0,1)*(fp?.037:.018)*sin(this.step);
  const follow=this.moving||0;
  const portrait=clamp((.84-ratio)*2.76);
  let distance=fp?0:4.254-.623*follow+.788*portrait,yPos=y+(fp?1.668:1.798)+bob;
  if(!fp)yPos-=Math.sin(pitch)*1.84;
  const rig=shoulder(this,ratio,distance,fp,pitch,yPos);
  if(!this.boating&&!this.riding){distance=rig.distance;pitch=rig.pitch;yPos=rig.high;roll=rig.tilt;}
  // Compose the prize toy over one shoulder *before* the wall sweep. At
  // running speed return most of the normal wide view of the pavement.
  const arcade=this.city&&!fp&&!this.photo&&!this.selfie?this.city.toy.focus*(1-clamp(p.speed/7)*.84)*(1-this.city.focus):0;
  if(arcade){
   distance-=(distance-2.075-portrait*.68)*arcade;
   rig.offset+=.52*arcade*clamp(ratio,.52,1);
   yPos-=.062*arcade;
  }
  if(this.selfie){
    const side=clamp(.31*ratio,.084,.398);distance=.873;yPos=y+1.597;
    p.yaw=yaw+PI-Math.atan2(side,distance)+.091;
    x+=cos(yaw)*side;z+=sin(yaw)*side;
  }
  if(this.boating){
    const l=this.launch,drive=clamp(l.speed/18),arch=clamp((26-abs(l.z))/16);x=l.x;z=l.z;distance=fp?0:10.14-1.05*drive;
    yPos=-8.25+(fp?2.104+.115*drive:4.184-1.299*drive-.32*arch)+.04*sin(this.time*1.811)+this.hit*.25*sin(this.time*56);roll=l.roll*.366;
    pitch+=.33*(l.lift||0)+this.hit*.033*sin(this.time*75)+(fp?.052:.035*drive);
    if(fp){x-=cos(l.yaw)*.216+sin(l.yaw)*.206;z-=sin(l.yaw)*.216-cos(l.yaw)*.206;}
    else if(!this.world.reduced){
     const swing=clamp(l.roll*6.8,-1,1)*drive*(1-.65*arch);
     distance+=.96*abs(swing)-.48*arch*drive;x+=cos(yaw)*swing;z+=sin(yaw)*swing;yPos+=.365*abs(swing);
    }
    // Prevent the boom swinging through the Eye's pontoon when a player
    // looks back after the last pair of lights. This also applies in replay.
    if(z< -146&&z> -368&&x>230){
     for(let d=1;d<=distance+.29;d+=.297)if(pierSpace(x-d*sin(yaw),z+d*cos(yaw))<1.05){distance=Math.max(.72,d-.395);break}
    }
  }else if(this.riding){
    const b=this.bus;distance=fp?0:14.6;yPos=fp?3.53:5.16;
    if(fp){
     x+=sin(b.yaw)*4.554;z-=cos(b.yaw)*4.554;x-=cos(b.yaw)*.489;z-=sin(b.yaw)*.489;
    }
  }else if(!fp){
    // Sweep the actual off-centre shoulder arm (including the near plane).
    // Testing the centreline and adding the offset afterwards clips shop glass.
    const slope=((.363+.133*follow)*clamp(ratio,.61,1)+rig.offset)/distance;
    const dx=cos(yaw)*slope-sin(yaw),dz=sin(yaw)*slope+cos(yaw);
    const steps=Math.ceil(distance/.19);
    for(let i=1;i<=steps;i++){
     const k=distance*i/steps;
     if(!this.valid(x+k*dx,z+k*dz,.14)){distance=Math.max(0,k-.25);break}
    }
    if(!this.crystal&&!this.lost&&!this.onLanding&&this.motion){
     if(distance<this.motion.arm&&distance<3.65)this.motion.arm=distance;
     else distance=Math.min(distance,this.motion.arm);
    }
    if(distance<.822){p.visible=false;distance=0;yPos=y+1.668;}
    else{x+=cos(yaw)*slope*distance;z+=sin(yaw)*slope*distance;}
  }
  const camX=x-sin(yaw)*distance,camZ=z+cos(yaw)*distance;
  if(this.crystal&&!fp&&!this.selfie){
   const floor=this.world.district.ground(camX,camZ);
   const slope=clamp((floor-y)/Math.max(1,distance),-.477,.477);
   if(Math.abs(slope)>.015){yPos+=clamp(floor-y,-1.2,2.1)*.84;pitch-=slope*.68}
  }
  if(this.city||this.area==='hill'||this.crystal)yPos=Math.max(this.world.district.ground(camX,camZ)+.56,yPos);
  if(this.area==='old'&&abs(camX+57.5)<6.74&&abs(camZ+52.56)<5.49)yPos=Math.min(yPos,2.756);
  if(this.onLanding&&!this.boating&&!fp){const floor=this.world.district.ground(camX,camZ);yPos=floor+1.622+Math.max(-.34,Math.min(.33,-pitch*.91));pitch-=Math.atan2(floor-y,Math.max(.25,distance))*.73;}
  camera.position.set(camX,Math.max(this.boating||this.onLanding?-6.87:.58,yPos),camZ);
  camera.rotation.set(pitch,-yaw,roll,'YXZ');
  let fov=fp?this.riding?66.5:this.selfie?66:64.5:65.25-7.21*follow;if(ratio<1)fov+=Math.min(17,(1-ratio)*33.2)+(this.area?9*portrait:0);
  if(this.boating){
   fov+=(fp?.22:.62)*clamp(this.launch.speed,0,21.5)-(fp?0:9.85);
   if(!fp){fov=boardingLens(this,camera,fov,ratio);fov=catchLens(this,camera,fov,ratio)}
  }
  if(!this.photo&&!this.riding&&!this.boating&&!this.lost&&!this.crystal){
   fov+=(this.world.reduced?0:this.motion.scroll*(fp?4.2:11.65));
   if(this.area==='old'&&p.x>-64.5&&p.x< -50.41)fov+=clamp((-p.z-44.74)/4.2)*(fp?7.3:6.7);
  }
  camera.fov=(fov-arcade*8.6)/this.zoom;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  if(this.city)cityLens(this,camera,ratio);
  if(this.take)conclude(this,camera,ratio);
  if(this.crystal)exhibitLens(this,camera,ratio);
 }
}
