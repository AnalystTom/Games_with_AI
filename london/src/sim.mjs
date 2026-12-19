import {clamp,rng,bank,inverse} from './city.mjs';
import {places,coordinates} from './walks.mjs';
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
export const skies=[['After rain',0,0,0,.77,'18:42'],['High summer',1,0,0,.087,'14:18'],['Blue hour',0,1,0,.917,'21:06'],['Thunderstorm',.16,.62,1,1,'19:53']];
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
export const course=[[252,57],[211,47],[176,24],[176,-24],[192,-91],[238,-158],[218,-240],[259,-314],[266,-374.5]];
export const pontoon=[287.82,60];
const boarding=[315.4,60];
const isBoat=st=>st==='run'||st==='finish'||st==='miss';
export class Trip{
 constructor(world){this.world=world;this.mode='free';this.who={speed:0,x:0,z:0,y:0,yaw:0,visible:true};this.launch={x:292,y:-8.25,z:81,yaw:-1.57,speed:0,roll:0,visible:false};this.first=false;this.keys=new Set();this.stick=[0,0];this.time=0;this.weather=0;this.step=0;this.snap=0;this.onMessage=()=>{};this.onAction=()=>{};this.place(views[0]);this.jumpTime=0;this.sprint=false;this.photo=false;this.zoom=1;this.glide=0;this.routeDone=new Set();this.goals=new Set();this.stamps=new Map();this.gifts=new Set();this.found=new Set();this.passage=null}
 get lost(){return this.mode==='lost'}
 get boating(){return isBoat(this.mode)}
 get riding(){return this.mode==='bus'}
 get area(){return this.world.away?.key}
 get views(){return this.world.away?.art.views??(this.lost?this.world.lost.views:views)}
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
  if(!this.missionActive)return places[this.area]?.times?.[this.weather]??skies[this.weather][5];
  const t=Math.min(21*3600,Math.floor(this.clock));return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':');
 }
 get geo(){if(this.area)return coordinates(this.world.away.data.origin,this.current.x,this.current.z);if(this.lost)return [51.50803-this.current.z/111257,-.08765+this.current.x/69435];return inverse(this.current.x,this.current.z)}
 get north(){return this.area?this.world.away.data.origin[2]:this.lost?0:.0548}
 get compass(){return ((this.yaw+this.north)*180/PI%360+360)%360}
 get maps(){let h=this.compass;return 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+this.geo.map(a=>a.toFixed(7)).join('%2C')+'&heading='+h.toFixed(1)+'&pitch='+(this.pitch*180/PI).toFixed(1)+'&fov=82'}
 valid(x,z,r=.26){return this.lost?this.world.lost.walk(x,z):this.world.district.valid(x,z,r)}
 place(view){
  if(!view)return;this.passage=null;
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
  this.photo=false;this.selfie=false;this.zoom=1;this.stop();this.snap=1;this.world.lens.reset=true;this.moving=0;this.lookLag=0;this.cameraMode='walk';
 }
 go(id){if(!this.lost&&!this.area){this.mode='free';if(this.savedWeather!=null){this.weather=this.savedWeather;this.savedWeather=null}}this.launch.visible=false;this.place(this.views[id%this.views.length]);this.onMessage(this.views[id%this.views.length].name)}
 chapter(mode){
  if(this.area&&this.homeLight!=null&&!places[mode]){this.weather=this.homeLight;this.homeLight=null}
  this.mode=mode;this.first=this.lost;this.world.setArea(mode);this.launch.visible=mode==='pier';this.boatCam=0;this.onAction('chapter');
  if(this.area){
   this.homeLight??=this.savedWeather??this.weather;this.savedWeather=null;
   const stop=places[this.area];this.weather=stop.weather;
   this.place(this.views[0]);this.onMessage('');return;
  }
  if(mode==='pier'){
   this.savedWeather??=this.weather;this.weather=2;
   this.mission=0;this.gate=0;this.limit=48;Object.assign(this.launch,{x:283.08,z:60,roll:0,speed:0,yaw:0,lift:0});
   this.atPier=false;this.hasFilm=false;this.intro=0;this.hit=0;this.chaseYaw=null;this.scored=false;this.warned=false;this.newRecord=false;this.delivered=-1;this.departure=0;this.splits=[];this.moving=0;
   this.place({x:317.71,z:31.6,yaw:-3.079,pitch:-.081});this.onMessage('Collect the last reel at Pier 07.');
  }else{if(this.savedWeather!=null){this.weather=this.savedWeather;this.savedWeather=null}this.place(this.views[0]);this.onMessage(this.lost?'Explore Bridge Row   ·   1630':'Westminster Bridge')}
 }
 get light(){return this.area==='oxford'?['Winter sun','Midday','Christmas lights','Winter storm'][this.weather]:skies[this.weather][0]}
 changeWeather(i){this.weather=i??(this.weather+1)%skies.length;this.onMessage(this.light+'   ·   '+this.showingTime);this.world.lens.reset=true}
 look(x,y){this.lookLag=2.9;if(this.passage){const a=this.passage;a.pan+=x/this.zoom;a.tilt=clamp(a.tilt+y/this.zoom,-.78,.74);return}if(this.boating){this.boatCam=clamp(this.boatCam+x,-1.788,1.788);this.pitch=clamp(this.pitch+y,-.49,.36);return}this.yaw+=x/this.zoom;this.pitch=clamp(this.pitch+y/this.zoom,-1.23,1.315);this.snap=1;}
 switch(){this.first=!this.first;this.world.lens.reset=true;this.onMessage(this.first?'First person':'Third person')}
 togglePhoto(){this.photo=!this.photo;this.selfie=false;this.zoom=1;this.stop();this.world.lens.reset=true;if(this.photo)this.oldYaw=this.who.yaw;else if(Number.isFinite(this.oldYaw))this.who.yaw=this.oldYaw}
 flip(){if(!this.photo||this.riding||this.boating||this.passage)return;this.selfie=!this.selfie;this.who.yaw=this.selfie?this.yaw+PI:this.oldYaw;this.zoom=1;this.world.lens.reset=true}
 stop(){this.keys.clear();this.stick=[0,0];this.sprint=false}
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
  if(this.area){const item=this.shopping;return item&&item.distance<3.75?'Collect '+item.name:''}
  if(this.mode==='pier')return this.atPier&&this.onLanding&&hypot(this.who.x-pontoon[0],this.who.z-pontoon[1])<2.51?'Board the launch':!this.atPier&&hypot(this.who.x-boarding[0],this.who.z-60)<4?'Take the reel':'';
  if(this.boating)return this.mode==='run'?'Leave boat':'Run again';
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
   if(!this.atPier){this.atPier=true;this.hasFilm=true;this.yaw=-PI/2;this.pitch=-.178;this.who.yaw=this.yaw;this.who.z=60;this.vx=this.vz=0;this.onAction('gate');this.onMessage('Take the reel down the gangway.');return}
   this.boardFrom={p:this.world.camera.position.clone(),r:this.world.camera.quaternion.clone(),fov:this.world.camera.fov};
   this.mode='run';this.first=false;this.boatCam=0;this.pitch=-.141;this.launch.x=280.12;this.launch.yaw=-1.486;this.yaw=this.chaseYaw=this.launch.yaw;
   this.onAction('board');this.gate=0;this.intro=0;this.stop();this.world.lens.reset=true;this.onMessage('Follow the lights. Last ferry at nine.');return;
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
 boat(dt,input,steer){
  const l=this.launch,prior=l.speed;
  if(this.mode==='run')this.mission+=dt;
  if(this.mode==='miss'||this.delivered>=0&&this.delivered<2.75)input=steer=0;
  this.intro+=dt;this.hit=Math.max(0,this.hit-dt);
  if(this.mode==='finish')this.delivered+=dt;
  if(this.mode==='miss')this.departure+=dt;
  l.speed=clamp(l.speed+dt*(input>=0?input*10.413:input*14.2)-dt*l.speed*.434,-5,21.5);
  l.lift+=(clamp((l.speed-prior)/(dt||1)/7)*.106-l.lift)*(1-exp(-dt*5.78));
  const desired=steer*1.58*(.47+.53*clamp(abs(l.speed)/5));l.yaw+=dt*desired;l.roll+=(-desired*.102-l.roll)*(1.-exp(-dt*3.8));
  let x=l.x+sin(l.yaw)*l.speed*dt,z=l.z-cos(l.yaw)*l.speed*dt;
  const banks=this.world.district.river;
  if(x<bank(banks[0],z)+12||x>bank(banks[1],z)-12||z< -449||z>358||abs(z)<16.3&&[75,116,157,198,239,280].some(k=>abs(x-k)<6.13)||x>282.7&&abs(z-60)<13||abs(x-277)<6.36&&abs(z+381+this.departure*5.5)<18.6){
   if(!this.hit&&abs(l.speed)>4&&this.mode==='run'){this.mission+=1.5;this.hit=.61;this.onMessage('Hull contact   +1.5 s');this.onAction('miss')}
   l.speed*=-.32;
  }else{l.x=x;l.z=z}
  if(this.mode==='run'){
   if(!this.scored&&this.gate===3&&Math.abs(l.z)<3&&Math.abs(l.x-177.5)<4.4){this.scored=true;this.mission=Math.max(0,this.mission-1);this.onMessage('Centre arch   −1.0 s');this.onAction('gate')}
   const [gx,gz]=course[this.gate],last=this.gate===course.length-1;
   if(hypot(gx-l.x,gz-l.z)<(last?8.95:12.8)){
    const split=this.champion?.[this.gate];this.splits.push(this.mission);this.gate++;this.onAction('gate');
    if(split&&!last){let diff=this.mission-split;this.onMessage(`${diff<0?'Ahead':'Behind'} by ${Math.abs(diff).toFixed(1)} s`)}
   }
   if(this.mission>=this.limit){this.mode='miss';this.onAction('miss');this.onAction('bell');this.onMessage('The ferry left. Try again?');}
   else if(this.gate===course.length){
    this.mode='finish';this.delivered=0;this.newRecord=!this.best||this.mission<this.best;
    if(this.newRecord){this.best=this.mission;this.champion=this.splits.slice()}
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
  const down=(...s)=>s.some(v=>k.has(v))?1:0;
  const forward=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')-this.stick[1];const side=down('KeyD')-down('KeyA')+this.stick[0];
  const turn=down('ArrowRight')-down('ArrowLeft');let run=this.sprint||k.has('ShiftLeft')||k.has('ShiftRight');
  this.time+=dt;this.lookLag=Math.max(0,this.lookLag-dt);
  if(this.passage){
   const a=this.passage;sampleTide(a,a.t+dt);
   if(abs(a.x)<4.5)this.discover(3);
   if(!this.lookLag){a.pan*=exp(-dt*2.47);a.tilt*=exp(-dt*1.45)}
   if(a.t>22.7)this.action();return;
  }
  if(this.lost)for(let i=0;i<3;i++)if(abs(p.z-notes[i].z)<7.7)this.discover(i);
  if(this.mode==='pier'&&this.hasFilm){this.mission=Math.min(this.limit,this.mission+dt);if(this.mission>=this.limit){this.chapter('pier');this.onAction('bell');this.onMessage('Missed the ferry. Collect a fresh reel.');return}}
  if(this.missionActive&&this.limit-this.mission<10&&!this.warned){this.onAction('bell');this.warned=true}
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
  const norm=Math.max(1,hypot(forward,side)),speed=(run?5.81:2.262)/norm;
  const dx=(sin(this.yaw)*forward+cos(this.yaw)*side)*speed,dz=(-cos(this.yaw)*forward+sin(this.yaw)*side)*speed;
  if(dt>0){
   const res=1-exp(-dt*14.7);this.vx+=(dx-this.vx)*res;this.vz+=(dz-this.vz)*res;
   if(hypot(this.vx,this.vz)>.1){const angle=heading(this.vx,this.vz);p.yaw+=angles(angle,p.yaw)*(1.-exp(-dt*15));}
   const ox=p.x,oz=p.z;let chunks=Math.ceil(dt/.0295);
   for(let s=0;s<chunks;s++){
    let x=p.x+dt*this.vx/chunks,z=p.z+dt*this.vz/chunks;
    if(this.valid(x,z)){p.x=x;p.z=z;continue;}
    // Slide along the tangent of a bollard, trunk or lamp. A glancing contact should
    // never pin someone walking straight down a pavement with the keyboard.
    let shaped=false;
    if(!this.lost)for(let [a,b,r] of this.world.district.blockers){
      const px=x-a,pz=z-b,len=hypot(px,pz)||.0001,rad=r+.263;
      if(len>=rad)continue;
      const ax=a+px*rad/len,az=b+pz*rad/len;
      if(this.valid(ax,az)){p.x=ax;p.z=az;shaped=true;break}
    }
    if(!shaped){if(this.valid(x,p.z))p.x=x;if(this.valid(p.x,z))p.z=z;}
   }
   p.speed=hypot(p.x-ox,p.z-oz)/dt;this.step+=p.speed*dt*(run?4.25:5.327);
   p.y+=(this.lost?0-p.y:this.world.district.ground(p.x,p.z)-p.y)*(1-exp(-dt*(this.onLanding?83:28.6)));
   if(this.mode==='pier'&&p.x>309&&this.onLanding&&!this.atPier){this.atPier=this.hasFilm=true;this.onAction('gate');this.onMessage('Reel collected · down to Pier 07')}
   this.moving+=(clamp((p.speed-.18)/1.72)-this.moving)*(1-exp(-dt*3.12));
   if(!this.lookLag&&this.moving>.21&&!this.first&&!this.onLanding){this.pitch+=(-.052-this.pitch)*(1-exp(-dt*.716*this.moving));}
   if(!this.lost&&!this.riding&&p.speed>1.03){
    for(const [i,loc] of this.views.entries()){
     const key=this.area?this.area+':'+i:i;
     if(hypot(loc.x-p.x,loc.z-p.z)<8.07&&!this.routeDone.has(key)){
      this.routeDone.add(key);if(i!==0)this.onMessage(loc.name);
     }
    }
   }
  }
 }
 camera(camera,ratio){
  if(this.passage)return seeTide(this,camera,ratio);
  const p=this.who;let fp=this.first||this.photo;let yaw=this.yaw,pitch=this.pitch,roll=0;
  p.visible=(!fp||this.selfie)&&!this.boating&&!this.riding&&(!this.lost||!!this.world.cast);
  let {x,z,y}=p;let bob=clamp(p.speed/2,0,1)*(fp?.037:.018)*sin(this.step);
  const follow=this.moving||0;
  const portrait=clamp((.84-ratio)*2.76);
  let distance=fp?0:4.254-.623*follow+.788*portrait,yPos=y+(fp?1.668:1.798)+bob;
  if(!fp)yPos-=Math.sin(pitch)*1.84;
  if(this.selfie){
    const side=clamp(.31*ratio,.084,.398);distance=.873;yPos=y+1.597;
    p.yaw=yaw+PI-Math.atan2(side,distance)+.091;
    x+=cos(yaw)*side;z+=sin(yaw)*side;
  }
  if(this.boating){
    const l=this.launch,drive=clamp(l.speed/18),arch=clamp((26-abs(l.z))/16);x=l.x;z=l.z;distance=fp?0:10.14-1.05*drive;
    yPos=-8.25+(fp?1.953:4.184-1.299*drive-.32*arch)+.04*sin(this.time*1.811)+this.hit*.25*sin(this.time*56);roll=l.roll*.366;
    pitch+=.33*(l.lift||0)+this.hit*.033*sin(this.time*75)+(fp?.052:.035*drive);
    if(fp){x-=cos(l.yaw)*.216+sin(l.yaw)*.206;z-=sin(l.yaw)*.216-cos(l.yaw)*.206;}
  }else if(this.riding){
    const b=this.bus;distance=fp?0:14.6;yPos=fp?3.53:5.16;
    if(fp){
     x+=sin(b.yaw)*4.554;z-=cos(b.yaw)*4.554;x-=cos(b.yaw)*.489;z-=sin(b.yaw)*.489;
    }
  }else if(!fp){
    // Sweep the actual off-centre shoulder arm (including the near plane).
    // Testing the centreline and adding the offset afterwards clips shop glass.
    const slope=(.363+.133*follow)*clamp(ratio,.61,1)/distance;
    const dx=cos(yaw)*slope-sin(yaw),dz=sin(yaw)*slope+cos(yaw);
    const steps=Math.ceil(distance/.19);
    for(let i=1;i<=steps;i++){
     const k=distance*i/steps;
     if(!this.valid(x+k*dx,z+k*dz,.14)){distance=Math.max(0,k-.25);break}
    }
    if(distance<.822){p.visible=false;distance=0;yPos=y+1.668;}
    else{x+=cos(yaw)*slope*distance;z+=sin(yaw)*slope*distance;}
  }
  const camX=x-sin(yaw)*distance,camZ=z+cos(yaw)*distance;
  if(this.area==='hill')yPos=Math.max(this.world.district.ground(camX,camZ)+.45,yPos);
  if(this.onLanding&&!this.boating&&!fp){const floor=this.world.district.ground(camX,camZ);yPos=floor+1.622+Math.max(-.34,Math.min(.33,-pitch*.91));pitch-=Math.atan2(floor-y,Math.max(.25,distance))*.73;}
  camera.position.set(camX,Math.max(this.boating||this.onLanding?-6.87:.58,yPos),camZ);
  camera.rotation.set(pitch,-yaw,roll,'YXZ');
  let fov=fp?this.riding?66.5:this.selfie?66:64.5:65.25-7.21*follow;if(ratio<1)fov+=Math.min(17,(1-ratio)*33.2)+(this.area?9*portrait:0);
  if(this.boating){
   fov+=(fp?.22:.62)*clamp(this.launch.speed,0,21.5)-(fp?0:9.85);
   if(!fp&&this.intro<.83&&this.boardFrom){
    let a=clamp(this.intro/.83);a=a*a*(3-2*a);const from=this.boardFrom;
    camera.position.lerp(from.p,1-a);camera.position.y-=sin(PI*a)*.151;camera.quaternion.slerp(from.r,1-a);fov+=(from.fov-fov)*(1-a);
   }
   if(!fp&&this.mode==='finish'&&this.delivered<2.78){
    const t=this.delivered,b=clamp((t-2.16)/.62),a=1-b*b*(3-2*b);
    const from=camera.quaternion.clone(),p=camera.position.clone();
    if(t<.573){
     camera.position.set(269.62-t,-5.338,-361.33-t*2.735);camera.lookAt(269.684,-6.561,-374.27);fov=42;
    }else{
     const u=clamp((t-.577)/1.59);
     camera.position.set(268.678+u*1.615,-5.45-.33*u,-371.452-1.1*u);camera.lookAt(272.687,-5.509,-374.092);fov+=a*(37+u*3.5-fov);
    }
    camera.position.lerp(p,1-a);camera.quaternion.slerp(from,1-a);
   }
  }
  camera.fov=fov/this.zoom;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 }
}
