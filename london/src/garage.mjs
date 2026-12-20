// The same session wallet pays for paint on either of the two modern road
// maps. No persistence, network, store or external currency.
import {Color} from 'three';
import {clamp} from './city.mjs';
import {kerbside} from './kerb.mjs';
const $=id=>document.getElementById(id);
const paints=[['Signal red',0xda101a,0],['British racing green',0x07604d,0],['Chelsea blue',0x285bf2,700],['Carnaby pink',0xff3b88,1200],['Royal purple',0x7637b8,1800],['Sovereign gold',0xffb72b,3200]];
const money=q=>'£'+(q||0).toLocaleString('en-GB');
const radio=['City FM','Soho Jazz','Radio off'];
export function paintwork(scene){
 const shell=scene.getObjectByName('Signal red • Old English white');
 const colours=shell.geometry.attributes.color,indices=[],red=new Color(paints[0][1]),c=new Color();
 for(let i=0;i<colours.count;i++){
  c.fromBufferAttribute(colours,i);
  if(Math.abs(c.r-red.r)+Math.abs(c.g-red.g)+Math.abs(c.b-red.b)<.0001)indices.push(i);
 }
 let last=0;
 return (id=0,cabin)=>{
  const tint=cabin??paints[id][1];
  if(tint===last)return;last=tint;c.set(tint);
  for(const i of indices)colours.setXYZ(i,c.r,c.g,c.b);
  colours.needsUpdate=true;
 };
}
export function garage(page,t,play,close){
 const owned=t.colours??=new Set([0,1]);
 function draw(){
  const moneyLeft=t.wallet||0;
  page.innerHTML=`<h1>Seven Motors</h1><div class="garageCash"><small>SESSION WALLET</small> <strong>${money(moneyLeft)}</strong></div>
   <p>Respray your personal compact. The street fleet keeps its original paint. Each finish is yours for this session. Spend your free-roam earnings or set a personal best across Westminster Bridge.</p><div id="swatches"></div><button class="primary" id="westDrive">${t.city?'Resume free roam':t.driving?'Back to the car':'Drive London'} ↗</button><button class="tileLink" id="eastDrive" ${t.city?'hidden':''}>Old Street shop</button><p>F to get in or out when stopped. Hold the handbrake to slide. R resets the car. J tunes the radio.</p>`;
  paints.forEach(([name,colour,price],id)=>{
   const b=document.createElement('button'),mine=owned.has(id),active=(t.paint||0)===id;
   b.dataset.paint=id;b.disabled=!mine&&moneyLeft<price;b.setAttribute('aria-pressed',String(active));
   b.style.setProperty('--paint','#'+colour.toString(16).padStart(6,'0'));
   b.innerHTML=`<i></i><b>${name}</b><span>${active?'Fitted':mine?'Fit':`${b.disabled?'':'Buy · '}${money(price)}`}</span>`;
   b.onclick=()=>{
    if(!owned.has(id)){
     if((t.wallet||0)<price)return;
     t.wallet-=price;owned.add(id);t.onAction('bundle');
    }else t.onAction('stamp');
    t.paint=id;draw();t.world.render(0,true);
   };
   $('swatches').append(b);
  });
  $('westDrive').onclick=()=>{if(!t.driving&&!t.city)t.chapter('roamDrive');play()};
  $('eastDrive').onclick=()=>{t.chapter('roam');play()};
 }
 draw();
}
export function stretch(t,previous){
 const m=t.motor;if(t.area||!m?.active)return;
 // A rolling start in either direction. Use the interpolated crossing
 // instants, not the first whole rendered frames on the far side.
 const dx=m.x-previous;if(!dx)return;
 const cross=x=>t.time-t.poseDt+clamp((x-previous)/dx)*t.poseDt;
 if(!m.timed){
  const right=dx>0,x=right?47:197,target=right?197:47;
  if((x-previous)*dx>=0&&(x-m.x)*dx<0&&Math.abs(m.z)<6.56){
   m.timed={start:cross(x),target,sign:Math.sign(dx)};
  }
 }else{
  const r=m.timed,d=(r.target-m.x)*r.sign;
  if(d>153||Math.abs(m.z)>7.25){m.timed=null;return}
  if(d>0)return;
  const time=cross(r.target)-r.start,record=!t.bridgeBest||time<t.bridgeBest;
  if(record){t.bridgeBest=time;t.wallet=(t.wallet||0)+250}
  m.timed=null;m.result={time,record,at:t.time};t.onAction(record?'bonus':'stamp');
 }
}
export function garageKeys(t,panel){
 function channel(){t.radio=((t.radio||0)+1)%radio.length;t.onAction('tune')}
 $('carBtn').onclick=()=>t.driveCar();$('radioBtn').onclick=channel;
 $('garageBtn').onclick=()=>panel('garage');$('wheelCam').onclick=()=>t.switch();
 for(const [id,key] of [['footbrake','KeyS'],['gas','KeyW'],['drift','Space']]){
  const button=$(id);let pid;
  button.onpointerdown=e=>{e.preventDefault();if(pid!=null)return;pid=e.pointerId;button.setPointerCapture(pid);t.keys.add(key);button.classList.add('down')};
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
   if(pid===e.pointerId){t.keys.delete(key);pid=null;button.classList.remove('down')}
  };
  button.oncontextmenu=e=>e.preventDefault();
 }
 return code=>{
  if(code==='KeyF'){t.driveCar();return true}
  if(!t.driving)return false;
  if(code==='KeyR')t.resetCar();else if(code==='KeyK')panel('garage');else if(code==='KeyJ')channel();else if(code==='Space')return true;else return false;
  return true;
 };
}
export function motorMap(c,t,atlas,k){
 const m=t.city?.fleet[0]??t.motor;if(!m||t.riding||t.take&&t.take.phase!=='find')return;
 c.save();
 if(m.timed){
  const s=m.timed.target;c.strokeStyle='#ffcf54';c.lineWidth=6/k;c.beginPath();c.moveTo(s,-7);c.lineTo(s,7);c.stroke();
 }else if(!m.active){
  c.translate(m.x,m.z);c.rotate(-m.yaw);c.scale(1/k,1/k);c.fillStyle='#251c24';c.fillRect(-11,-16,22,32);
  c.fillStyle='#fe5446';c.fillRect(-9,-14,18,28);c.fillStyle='#fffbea';c.fillRect(-7,-7,14,15);
 }
 c.restore();
}
export function driveUI(t){
 const m=t.motor,active=t.driving,btn=$('carBtn');
 $('hud').classList.toggle('motoring',active);btn.hidden=!active&&!t.nearCar;
 const nearby=kerbside(t),steal=nearby&&!nearby.taken;
 btn.lastChild.textContent=active?(t.city&&Math.abs(m.speed)>1.2?'Brake first':'Exit car'):steal?'Steal':'Drive';
 btn.classList.toggle('steal',!!steal);
 btn.title=active?'Brake to a stop, then leave the car · F':`${steal?'Steal':'Enter'} ${nearby?.name||'the car'} · F`;
 $('driverHints').hidden=$('pedals').hidden=$('speedo').hidden=!active;
 if(!active)return;
 $('hints').hidden=true;
 $('mph').textContent=String(Math.round(2.23694*Math.abs(m.speed))).padStart(2,'0');
 $('gear').textContent=m.gear===-1?'R':m.gear||'N';
 $('speedo').querySelector('i b').style.transform=`scaleX(${clamp(m.rpm/6250)})`;
 $('radioBtn').textContent='♫  '+radio[t.radio||0];
 const line=$('bridgeDash');line.hidden=!!t.area||!!t.city&&(t.city.stars>0||Math.abs(m.z)>18||m.x< -18||m.x>326);
 if(line.hidden&&m.kind){line.hidden=false;line.textContent=m.name.toUpperCase()}
 else if(!line.hidden){
  const r=m.result;
  line.textContent=m.timed?`BRIDGE · ${Math.ceil(Math.abs(m.timed.target-m.x))} m  /  ${(t.time-m.timed.start).toFixed(1)} s`:r&&t.time-r.at<5?`${r.time.toFixed(2)} s  /  ${r.record?'BEST +£250':'FINISH'}`:t.bridgeBest?`BEST  /  ${t.bridgeBest.toFixed(2)} s`:'WESTMINSTER · 150 m';
 }
}
