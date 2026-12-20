// Hand-set atlas labels over the *same* pavement and building rings used in
// the world. Choosing a destination never calls Trip.place or Trip.chapter.
import {tills,points,cols,rows} from './metroPlan.mjs';
import {markPlace} from './roam.mjs';
import {motorMap} from './garage.mjs';
import {destination,pinID} from './kerb.mjs';
const {sin,cos,PI,min,max,hypot,round}=Math;
const carID=points.length;
const yellow='#ffcc69',mint='#c1ff62',paper='#faf7e8',water='#153343';
const charts=new WeakMap();
function background(d){
 const b=document.createElement('canvas');b.width=2480;b.height=2160;
 const c=b.getContext('2d');c.fillStyle=water;c.fillRect(0,0,b.width,b.height);c.scale(2.1,2.1);c.translate(530,555);
 const ring=p=>{c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath()};
 const poly=(a,fill)=>{c.fillStyle=fill;for(const loops of a){c.beginPath();for(const q of loops)ring(q);c.fill('evenodd')}};
 poly(d.data.land,'#354246');poly(d.data.street,'#9aa9aa');poly(d.data.grass,'#476652');
 c.fillStyle='#57705a';c.fillRect(-193,12,70,66);c.fillRect(-357,-416,104,93);
 c.strokeStyle='#76a272';c.lineWidth=3;
 for(let i=0;i<2;i++){
  c.beginPath();for(let j=0;j<=30;j++){
   const u=j/30,k=sin(2*PI*u);c.lineTo(i?-306+4*k:-357+104*u,i?-416+93*u:-369+3.24*k);
  }c.stroke();
 }
 c.fillStyle='#9aa9aa';c.fillRect(33,-10.4,290,20.8);
 for(const ob of d.shapes){
  c.beginPath();ring(ob.ring);c.fillStyle='#232d36';c.fill();c.strokeStyle='#4e5962';c.lineWidth=.84;c.stroke();
 }
 for(const [x,z,X,Z,style] of d.plan.plots){
  c.fillStyle=style==='rail'?'#394652':style==='east'?'#39354a':style==='west'?'#3e3541':'#46403e';
  c.fillRect(x,z,X-x,Z-z);c.strokeStyle='#273138';c.lineWidth=1.25;c.strokeRect(x,z,X-x,Z-z);
  const a=X-x,b=Z-z;
  if(a>43&&b>34){c.fillStyle='#223039';c.fillRect(x+11.6,z+10.45,a-23.2,b-20.9)}
 }
 c.fillStyle='#936347';c.fillRect(-39,-376.88,43,53.88);
 c.fillStyle='#8b735b';c.fillRect(-80,21,123,252);c.fillRect(-298,-505,192,56);
 c.fillStyle='#866d57';c.fillRect(-60,-64,72,48);c.fillRect(350,-241,59,216);
 c.lineWidth=4.8;c.strokeStyle='#6f969d';c.beginPath();c.arc(323,-285,32,0,2*PI);c.stroke();
 c.lineWidth=2;c.strokeStyle='#405d69';c.setLineDash([8,14]);
 c.beginPath();c.moveTo(172,442);c.lineTo(185,-102);c.lineTo(218,-503);c.stroke();c.setLineDash([]);
 c.fillStyle='#a3b2b337';c.lineWidth=1;
 for(const x of cols)for(const z of rows){c.fillRect(x-6.4,z-6.4,12.8,12.8)}
 charts.set(d,b);return b;
}
function spot(c,x,z,r,fill,outline='#101920',edge=3){
 c.fillStyle=fill;c.lineWidth=edge;c.strokeStyle=outline;c.beginPath();c.arc(x,z,r,0,2*PI);c.fill();if(edge>0)c.stroke();
}
function label(c,text,x,z,size=19,ink=paper,align='center',angle=0){
 c.save();c.translate(x,z);c.rotate(angle);c.textAlign=align;c.textBaseline='middle';c.font=`bold ${size}px Arial, sans-serif`;
 c.lineWidth=5;c.strokeStyle='#0c1a22e6';c.lineJoin='round';c.strokeText(text,0,0);c.fillStyle=ink;c.fillText(text,0,0);c.restore();
}
const fixed=[
 ['KING’S CROSS',-199,-470],['PRIMROSE',-303,-384],['HILL',-303,-361],
 ['JUBILEE SQ',-20,-391],['OLD STREET',-63,-278],['OXFORD ST',-226,-178],['SOHO',-167,-143],['PICCADILLY',-314,-67],
 ['WESTMINSTER',-110,107],['ABBEY',-179,181],['BIG BEN',-22,46],['BRIDGE',179,-33],
 ['LONDON EYE',403,-297],['SOUTH BANK',416,65]
];
export function drawTown(img,t,atlas=false,play){
 const r=t.city,p=t.who,d=t.world.district,w=img.width,h=img.height,c=img.getContext('2d');
 const k=atlas?min(w/1028,h/876):t.driving?1.528:2.14,xx=atlas?56:p.x,zz=atlas?-66:p.z;
 const centre={x:(p.x-xx)*k,y:(p.z-zz)*k},markers=[];
 const chart=charts.get(d)||background(d);
 c.save();c.clearRect(0,0,w,h);c.translate(w/2,h/2);
 if(!atlas){c.beginPath();c.arc(0,0,w*.472,0,2*PI);c.clip()}
 c.fillStyle=water;c.fillRect(-w,-h,w*2,h*2);
 c.save();if(!atlas)c.rotate(-t.yaw);c.scale(k,k);c.translate(-xx,-zz);
 c.drawImage(chart,-530,-555,chart.width/2.1,chart.height/2.1);
 const loc=destination(r,r.pin);
 if(loc){
  c.save();c.lineWidth=3.5/k;c.strokeStyle=mint;c.setLineDash([4/k,9/k]);c.beginPath();
  c.moveTo(p.x,p.z);c.lineTo(loc.x,loc.z);c.stroke();c.restore();
 }
 if(atlas){
  for(const [text,x,z] of fixed)label(c,text,x,z,20,'#edf1e8');
  label(c,'T H A M E S',204,-209,19,'#86c3da','center',-1.49);
 }
 for(const [j,a] of points.entries()){
  const pin=r.pin===j,x=a.x,z=a.z;
  markers.push({x:(x-xx)*k,y:(z-zz)*k,j});
  if(j>=4){
   if(pin||atlas||hypot(x-p.x,z-p.z)<95){
    spot(c,x,z,(pin?10:5)/k,pin?mint:paper,'#1d2730',2/k);
   }continue;
  }
  const s=r.stores[j],hue=s.stage==='spent'?'#718083':s.alarm?'#ff7064':a.hue;
  c.save();c.translate(x,z);if(!atlas)c.rotate(t.yaw);
  const radius=(atlas?21:15)/k;
  spot(c,0,0,radius,hue,pin?mint:'#11171b',pin?5/k:3/k);
  c.fillStyle='#0b1820';c.textAlign='center';c.textBaseline='middle';c.font=`bold ${radius*1.42}px Arial`;
  c.fillText(s.stage==='spent'?'–':atlas?String(j+1):'£',0,.06*radius);c.restore();
 }
 for(const a of r.officers)if(a.visible&&a.responding)spot(c,a.x,a.z,(atlas?5.8:7.1)/k,'#ff6257','#240d16',2/k);
 for(const a of r.cars){
  if(!a.responding)continue;
  c.save();c.translate(a.x,a.z);c.rotate(a.yaw);c.scale(1/k,1/k);
  c.fillStyle='#478eff';c.strokeStyle='#f0f9ff';c.lineWidth=2;c.beginPath();c.roundRect(-6,-10,12,20,2);c.fill();c.stroke();c.restore();
 }
 for(const m of r.fleet){
  if(m.active)continue;
  const j=pinID(m),selected=r.pin===j;
  markers.push({x:(m.x-xx)*k,y:(m.z-zz)*k,j});
  if(selected)spot(c,m.x,m.z,19/k,mint,'#11171b',2/k);
  if(j===carID)continue;
  c.save();c.translate(m.x,m.z);c.rotate(m.yaw);c.scale(1/k,1/k);
  c.fillStyle=m.taken?'#99efff':yellow;c.strokeStyle='#101b24';c.lineWidth=2.1;
  c.beginPath();c.roundRect(-6.8,-11,13.6,22,3.5);c.fill();c.stroke();
  c.fillStyle='#1d2c33';c.fillRect(-4,-6,8,4);c.fillRect(-4,5,8,2);c.restore();
 }
 motorMap(c,t,atlas,k);
 c.restore();
 if(loc){
  // A compass bearing only. The player still chooses every turn and may
  // cross alleys, visit other shops or change the destination at any time.
  const x=(loc.x-xx)*k,y=(loc.z-zz)*k,len=hypot(x,y);
  if(!atlas&&len>w*.393){
   c.save();c.rotate(atan(x,y)-t.yaw);c.translate(0,-w*.401);
   c.fillStyle=mint;c.strokeStyle='#101b24';c.lineWidth=3;c.beginPath();c.moveTo(0,-15);c.lineTo(14,10);c.lineTo(0,6);c.lineTo(-14,10);c.closePath();c.fill();c.stroke();c.restore();
  }else{c.save();if(!atlas)c.rotate(-t.yaw);c.strokeStyle=mint;c.lineWidth=3;c.beginPath();c.arc(x,y,atlas?27:22,0,2*PI);c.stroke();c.restore()}
 }
 if(atlas){c.save();c.translate(centre.x,centre.y);c.rotate(t.yaw);c.scale(.84,.84)}
 c.lineWidth=5;c.strokeStyle='#0c171e';c.fillStyle=mint;c.beginPath();c.moveTo(0,-22);c.lineTo(15,15);c.lineTo(0,10);c.lineTo(-15,15);c.closePath();c.stroke();c.fill();
 if(atlas){
  c.restore();label(c,'100 m',-w/2+94,h/2-54,19);
  c.strokeStyle=paper;c.lineWidth=3;c.beginPath();c.moveTo(41-w/2,h/2-29);c.lineTo(41-w/2+100*k,h/2-29);c.stroke();
  label(c,'↑ N',w/2-54,52-h/2,26);
  img.onclick=e=>{
   const box=img.getBoundingClientRect(),x=(e.clientX-box.left)*w/box.width-w/2,y=(e.clientY-box.top)*h/box.height-h/2;
   const closest=markers.map(a=>({...a,d:hypot(a.x-x,a.y-y)})).sort((a,b)=>a.d-b.d)[0];
   if(closest.d<=46){markPlace(t,closest.j);play?.()}
  };
 }else{
  c.beginPath();c.arc(0,0,w*.463,0,2*PI);c.lineWidth=6;c.strokeStyle=r.stars?'#ffbd7e':'#d5e3d7b7';c.stroke();
  c.rotate(-t.yaw);c.translate(0,-w*.369);c.rotate(t.yaw);spot(c,0,0,16,'#17232a','#e9e7d27a',2);label(c,'N',0,.6,19);
 }
 c.restore();
}
const atan=(x,z)=>Math.atan2(x,-z);
export function streetAtlas(page,t,play){
 const r=t.city,mark=(a,i)=>{
  const store=r.stores[i];
  const status=!store?'':store.stage==='spent'?(store.cool>0?`Restocking · ${Math.ceil(store.cool)}s`:'Out of cash · Step outside'):
   store.stage==='idle'?'Open':store.stage==='empty'?'Till open':'Cash on counter';
  const metres=round(hypot(t.who.x-a.x,t.who.z-a.z));
  return `<button data-pin="${i}" aria-pressed="${r.pin===i}" style="--hue:${a.hue||'#e2ebef'}"><i>${store?i+1:i===carID?'P':i>carID?a.taken?'✓':'↗':'·'}</i><span><b>${a.name}</b><small>${a.district||''}${store?' · '+status:''}</small></span><em>${r.pin===i?'Clear':metres+' m'}</em></button>`;
 };
 page.innerHTML=`<div class="walkHead"><h1>London</h1><button id="resumeCity">Resume ↗</button></div>
 <div id="streetMap"><div class="mapKey">FREE ROAM &nbsp; / &nbsp; ${t.townVisits.size} OF 4 SHOPS &nbsp; / &nbsp; £${(t.wallet||0).toLocaleString('en-GB')}</div>
 <canvas id="atlas" width="1160" height="988" aria-label="Free-roam London. Choose a shop or landmark to pin it."></canvas>
 <p>Choose a pin, then walk or drive there. The dotted line points towards it, not along a set route.</p>
 <div class="shopPins">${points.slice(0,4).map(mark).join('')}${r.fleet[0].active?'':mark({...r.fleet[0],hue:'#ff837a'},carID)}</div>
 <h2>Street cars</h2><p>Gold cars can be stolen with F or the Steal button. Blue cars are yours to drive again. Choose a car to pin it.</p>
 <div class="shopPins rides">${r.rides.filter(m=>!m.active).sort((a,b)=>hypot(t.who.x-a.x,t.who.z-a.z)-hypot(t.who.x-b.x,t.who.z-b.z)).map(m=>mark({...m,hue:m.taken?'#99efff':yellow},pinID(m))).join('')}</div>
 <h2>Landmarks</h2><div class="placePins">${points.slice(4).map((a,i)=>mark(a,i+4)).join('')}</div>
 <p>Sunset and night share this map. The streets north of Parliament Square compress several London neighbourhoods into a fictional grid. The four survey walks and historical chapters are separate.</p></div>`;
 drawTown(page.querySelector('canvas'),t,true,play);page.querySelector('#resumeCity').onclick=play;
 for(const b of page.querySelectorAll('[data-pin]'))b.onclick=()=>{markPlace(t,+b.dataset.pin);play()};
}
