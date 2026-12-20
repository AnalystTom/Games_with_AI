// A four-cylinder hum follows the actual gear changes. Two short, original
// radio arrangements run on the town clock: switch away and the song goes on.
const {abs,sin,max,min,floor}=Math;
export function inCar(m,t,wet){
 const a=t.motor,speed=min(1,abs(a.speed)/25),rpm=a.rpm*(a.voice??1),load=a.throttle;
 const whine=1+speed*.47,grip=speed*(a.handbrake?.84:0)+.69*a.drift;
 m.layer('seven-engine',350+rpm*.201,-1,.12+.095*load+.041*speed,-.12,.052,.566+rpm/2450,true);
 m.tone('seven-valves',rpm/30,.013+load*.018,.14,.041);
 m.layer('seven-road',578+766*speed,1,.062*speed+.091*speed*wet,.26,.092,whine);
 m.layer('seven-wind',1582+723*speed,.71,.043*speed,-.31,.13);
 m.layer('seven-slip',2310+599*grip,4,.067*speed+.127*grip,.33,.063);
 m.tone('seven-squeal',737+301*sin(4*t.time)+33*sin(17*t.time),.024*grip,-.18,.052);
 if(m.previousGear!=null&&a.gear!==m.previousGear&&rpm>1400){
  m.brush(0,171,.94,.22,.006,.176,-.06,81);m.note(.031,81,.047,.127,.15,47);
 }
 m.previousGear=a.gear;
 if(t.hot&&t.hot.phase!=='busted'){
  const h=t.hot,volume=Math.max(0,Math.min(1,1-h.after*.8))*(.28+.72/(1+h.lead*.058));
  for(const [i,v] of h.units.entries()){
   const f=t.time*(i?6.33:3.51),side=m.azimuth(v.x-t.who.x,v.z-t.who.z);
   const pitch=783+53*i+238*sin(f+Math.sin(f*.71));
   m.tone('motor-siren'+i,pitch,volume*(i?.024:.043),side,.041);
   m.tone('motor-siren-b'+i,pitch*2.003,volume*.008,.46*side,.036);
  }
 }
 if(t.radio===2)return;
 const jazz=t.radio===1,step=jazz?.1465:.1145,now=floor(t.time/step);
 if(m.tuned===t.radio&&m.barTime===now)return;
 m.tuned=t.radio;m.barTime=now;
 const j=now%16,bar=floor(now/16)%8,lag=jazz&&j%2?.047:0;
 const tone=(h,vol,len,side=0,fade=.006)=>m.note(lag,h,vol,len,side,h*(1-.002*len),fade);
 if(jazz){
  // Upright bass, small voicings, brushed snare and a swung cymbal.
  const root=[55,82.407,73.416,97.999,65.406,46.249,61.735,82.407][bar];
  if(j%4===0){const f=root*[1,1.498,1.1892,1.12246][j/4];tone(f,.082,.514,-.18);tone(2*f,.023,.32,-.13)}
  if([0,7,10,15].includes(j))for(const [i,x] of [2.9966,3.5636,4.49,5.34].entries()){
   const f=x*root;tone(f,.014,.93,.12*i-.3,.024);tone(f*2.006,.005,.435,-.24,.008);
  }
  if(j%2===0||j===7||j===15)m.brush(lag,7710,1.27,.043,.006,.36,.41,6880);
  if(j===4||j===12)m.brush(0,2004,.74,.102,.038,.32,-.32,730);
  if(bar%2&&[2,7,11,12].includes(j))tone(root*[6,7.13,5.99,4.49][[2,7,11,12].indexOf(j)],.025,.423,.16,.042);
 }else{
  // Two-step beat with a detuned chord stab and a sub on the upbeats.
  const root=[55,55,73.416,65.406,55,55,49,41.203][bar];
  if([0,3,6,10,14].includes(j)){
   const f=root*(j===3?1.498:j===10?2:j===14&&bar%2?1.122:1);
   tone(f,.086,j===0?.46:.213,-.17);tone(f*2,.017,.245,-.04);
  }
  if([0,6,9].includes(j))m.note(0,143,.107,.237,.11,32,.003);
  if(j===4||j===12){m.brush(0,1924,.84,.183,.009,.183,-.17,721);m.brush(.009,5823,.93,.074,.005,.164,.25)}
  if(j%2||j===14)m.brush(j%2?.011:0,7456,1.34,.048,.002,j===11?.227:.063,j%2?.37:-.29,4677);
  if([2,7,13].includes(j))for(const [i,u] of [4,4.7568,5.993,8.989].entries()){
   tone(root*u,.019,.336,i*.22-.31,.014);tone(root*u*1.006,.01,.46,.33-i*.22,.023);
  }
 }
}
