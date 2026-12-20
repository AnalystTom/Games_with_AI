// Double Down. Optional high-stakes drive after the cab; the same road run
// is available as a no-stake job. The car is always the player's compact.
import {clamp} from './city.mjs';
const {abs,cos,sin,exp,hypot,max,min,PI}=Math;
export const line=-85.7;
export const strips=[[142.6,1.75],[62.4,-2.09],[-18.4,3.31]];
export const money=n=>'£'+Math.round(n||0).toLocaleString('en-GB');
export const eligible=t=>t.take?.phase==='won'&&t.take.after>=3.91&&t.wallet>=t.take.value;
export function doubleDown(t,linked=false){
 const stake=linked&&eligible(t)?t.take.value:0,number=stake?t.take.number:null;
 if(linked&&!stake)return;
 t.chapter('drive');
 if(stake)t.wallet-=stake;
 t.savedWeather??=t.weather;t.weather=2;t.world.lens.reset=true;
 const m=t.motor;
 // Separate accelerations and steering, integrated at the same frequency as
 // the player. No cut or animation on a clock carries the compact to the end.
 const patrol=(gap,z,speed)=>({x:m.x+gap,z,speed,yaw:-PI/2,travel:0,dz:0});
 t.hot={stake,number,phase:'ready',elapsed:0,after:0,heat:2,passed:0,hits:0,earned:0,
  potential:stake?stake*2:700,bonusAt:-3,loss:0,pressure:0,lead:29.7,
  units:[patrol(29.7,-1.32,7.84),patrol(47.8,3.71,8.41)]};
}
export function inPlay(t){return !!t.hot&&t.hot.phase!=='won'}
export function quitHot(t){
 if(!t.hot)return;
 t.hot=null;t.stop();t.world.lens.reset=true;t.onMessage('Free drive');
}
// Pursue along the westbound crossing. Two independently steered cars
// follow the lane the player actually takes. Leave a physical gap between
// bumpers even when coming to a stop or rolling backwards.
function follow(t,dt){
 const h=t.hot,m=t.motor;
 for(const [i,a] of h.units.entries()){
  const front=i?h.units[0]:m;
  const gap=a.x-front.x,brake=gap<9.73?max(0,(10-gap)*3.9+.87*(a.speed-(i?front.speed:-m.speed*sin(m.yaw)))):0;
  const limit=(i?26.79:25.87)+(h.heat===3?.34:0);
  a.speed=clamp(a.speed+dt*((i?4.82:4.625)-brake),0,limit);
  const target=clamp(m.z+(i?(m.z>0?-3.48:3.48):.88*sin(h.elapsed*1.44)),-4.46,4.45);
  a.dz+=(clamp((target-a.z)*1.95,-3.83,3.83)-a.dz)*(1-exp(-dt*5.67));
  const z=a.z+clamp(a.dz,-a.speed*.31,a.speed*.31)*dt,x=max(front.x+(i?6.23:5.55),a.x-dt*a.speed);
  const travel=hypot(a.x-x,z-a.z);a.travel+=travel;
  if(travel>.002){const dir=Math.atan2(x-a.x,a.z-z);a.yaw+=clamp(dir-a.yaw,-.34,.34)*(1-exp(-dt*5.61))}
  if(x>=a.x-.001)a.speed=0;
  a.x=x;a.z=z;
 }
 const a=h.units[0];h.lead=hypot(a.x-m.x,a.z-m.z);
}
export function chaseDrive(t,dt,forward,side,drive){
 const h=t.hot,m=t.motor;
 if(h.phase==='busted'){h.after+=dt;return}
 if(h.phase==='won'){
  drive(t,dt,forward,side);h.after+=dt;
  for(const a of h.units){a.speed*=exp(-dt*1.51);a.x-=a.speed*dt;a.travel+=a.speed*dt}
  if(h.after>5.33)t.hot=null;return;
 }
 if(h.phase==='ready'){
  if(abs(forward)<.075)return;
  h.phase='run';t.onAction('radio');
 }
 const steps=Math.max(1,Math.ceil(dt*60-1e-6));dt/=steps;
 for(let j=0;j<steps;j++){
  h.elapsed+=dt;const before=m.x;
  drive(t,dt,forward,side);follow(t,dt);
  if(m.x<102&&h.heat<3){h.heat=3;t.onAction('radio')}
  if(h.passed<strips.length){
   const [x,z]=strips[h.passed];
   if(before>=x&&m.x<x){
    h.passed++;
    if(abs(m.z-z)<1.68){h.hits++;h.bonusAt=h.elapsed;h.potential+=150;t.onAction('bonus')}
   }
  }
  if(m.x<=line&&abs(m.z)<7.4){
   h.phase='won';h.earned=h.potential;h.heat=0;
   t.wallet=(t.wallet||0)+h.earned;t.onAction('finish');
   t.bestDrive=Math.min(t.bestDrive||Infinity,h.elapsed);
   return;
  }
  const caught=h.lead<8.4&&-m.speed*sin(m.yaw)<15.8;
  const pressure=h.pressure;
  h.pressure=clamp(h.pressure+dt*(caught?.675:-1.67));
  if(!pressure&&h.pressure>0)t.onAction('grabbed');
  if(h.pressure>=1||m.x>254||abs(m.z)>23){
   h.phase='busted';h.loss=h.stake;h.heat=0;
   m.speed=m.throttle=m.rate=m.slip=m.steer=m.drift=t.who.speed=0;m.gear=0;m.rpm=913;m.braking=true;
   for(const car of h.units)car.speed=0;
   t.stop();t.onAction('arrest');t.world.lens.reset=true;return;
  }
 }
}
export function rearView(t,camera,ratio){
 const h=t.hot,m=t.motor;
 if(!h||t.photo)return false;
 const busted=h.phase==='busted';
 if(!busted&&!t.keys.has('KeyQ'))return false;
 // Front tracking shot. Leave both the grille and the patrol in view.
 const swing=busted?1-exp(-h.after*1.48):0;
 const arm=ratio<1?6.44:6.29,dx=arm-swing*1.45;
 const side=(m.z>0?-1:1)*(1.44+2.7*swing);
 camera.position.set(m.x-dx,m.y+1.57+swing*.48,m.z+side);
 camera.lookAt(m.x+1.9,m.y+1.16,m.z-.37*side);
 camera.fov=ratio<1?58:46;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 return true;
}
export function doubleMap(c,t,k,atlas){
 const h=t.hot;if(!h||h.phase==='won')return;
 c.save();c.lineCap='round';c.strokeStyle='#fee272';c.lineWidth=4.6/k;
 c.beginPath();c.moveTo(t.motor.x,t.motor.z);
 for(let i=h.passed;i<strips.length;i++)c.lineTo(...strips[i]);c.lineTo(line,1.25);c.stroke();
 c.fillStyle='#bdff60';c.fillRect(line-3/k,-10/k,6/k,20/k);
 for(const a of h.units){
  const x=atlas?a.x:max(a.x,t.motor.x+19/k);
  c.fillStyle='#356de4';c.strokeStyle='#effaff';c.lineWidth=2/k;c.beginPath();c.arc(x,a.z,8/k,0,PI*2);c.fill();c.stroke();
 }
 c.restore();
}
