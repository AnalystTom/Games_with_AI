// The guide distinguishes documented processes from their arrangement here.
// Four impressions can be made in any order. The printing press is always
// operable, including before the player has seen any of the other exhibits.
import {clamp} from './city.mjs';
const {PI,hypot,abs,atan2}=Math;
export const exhibits=[
 {id:'glass',view:3,name:'Osler’s fountain',label:'The Fountain',verb:'Open the fountain jets',x:0,z:0,y:3.7,reach:10.85,duration:7.4,span:9.7,
  story:'F. & C. Osler of Birmingham balanced nearly four tons of flint glass on silvered supports at the crossing. The facets scatter the water and the light alike. Accounts give both 24 and 27 feet for its height.'},
 {id:'stereo',view:5,name:'Stereoscope',label:'The Stereoscope',verb:'Try the stereoscope',x:25,z:-6.15,y:1.785,reach:7.45,duration:6.6,span:6.74,
  story:'Each eye sees a slightly different picture. The brain turns that difference into depth. The Paris firm Duboscq-Soleil exhibited Brewster’s stereoscope here. The virtual card gives the two eyes a fresh view of this hall.'},
 {id:'clock',view:6,name:'Musical clock',label:'The Musical Clock',verb:'Strike the eight bells',x:48,z:6.3,y:3.43,reach:8.21,duration:8.1,span:8.71,
  story:'A music barrel lifts the hammers. Listen for the alternate bells, starting on the left. Our mechanism brings together features of clocks from Baden and Switzerland listed separately in the 1851 catalogue.'},
 {id:'loom',view:4,name:'Jacquard loom',label:'The Figured Silk',verb:'Weave the silk',x:-43,z:6.2,y:2.03,reach:7.75,duration:6.4,span:6.87,
  story:'Holes in successive cards choose which threads rise. Watch the shuttle pass and the reed beat the new thread home. Mechanised weaving was on show in 1851. This example uses a pattern designed for this game.'},
 {id:'press',view:7,name:'Cylinder press',label:'The Press',verb:'Run the press',x:-26,z:-6.45,y:1.676,reach:7.38,duration:6.24,span:7.61,
  story:'Real steam presses printed loose sheets at the Exhibition. Workers fed in paper and collected the impressions. This smaller press and its illustrated handbill are inventions. Visit the four other displays first for a souvenir of your own.'}
];
export const four=exhibits.slice(0,4),press=exhibits[4];
export function locateExhibit(t){
 const p=t.who;if(!t.crystal||p.y>.38)return null;
 let best=null,closest=1;
 for(const a of exhibits){
  const d=hypot(p.x-a.x,p.z-a.z)/a.reach;
  if(d<closest){best=a;closest=d}
 }
 return best;
}
export function demoAge(t){return t.demo?t.time-t.demo.start:Infinity}
const onGallery=t=>t.crystal&&t.who.y>7.302&&t.who.x<-11.11&&t.who.z>11.11;
export function exhibitPrompt(t){
 if(onGallery(t))return 'Use the opera glass';
 const near=locateExhibit(t);if(!near)return '';
 const active=t.demo?.id===near.id,age=demoAge(t);
 if(near===press){
  if(t.handbill)return 'Open the handbill';
  if(active&&t.demo.print)return '';
  if(t.impressions.size===4)return 'Print my handbill';
 }
 if(near.id==='stereo'&&t.pair&&active&&age>.85)return 'Look through the lenses';
 return active&&age<near.duration?'':near.verb;
}
export function operate(t){
 if(onGallery(t)){t.onOpera?.();return}
 const a=locateExhibit(t);if(!a||!exhibitPrompt(t))return;
 if(a===press&&t.handbill){t.onGuide?.('handbill');return}
 if(a.id==='stereo'&&t.pair&&t.demo?.id==='stereo'&&demoAge(t)>.85){t.onGuide?.('optics');return}
 const print=a===press&&t.impressions.size===4;
 t.demo={id:a.id,start:t.time,x:t.who.x,z:t.who.z,look:t.yaw,tilt:t.pitch,print,centre:true};
 if(a!==press)t.impressions.add(a.id);
 if(t.pinExhibit===a.id)t.pinExhibit=null;
 t.onAction('stamp');t.onImpression?.(a);
 t.onMessage(a===press?print?'Printing your four views…':'A proof sheet · four views make a handbill':a.id==='stereo'?'Card fitted · look through the lenses':`${a.name}   ·   ${t.impressions.size} of 4 impressions`);
}
export function develop(t){
 const demo=t.demo;if(!demo)return;
 if(demo.print&&demoAge(t)>=1.41&&!t.handbill){
   t.handbill=true;t.onAction('print');t.onMessage('Handbill ready · open the 1851 guide');
 }
 if(abs(t.yaw-demo.look)>.033||abs(t.pitch-demo.tilt)>.034||hypot(t.who.x-demo.x,t.who.z-demo.z)>.37)demo.centre=false;
}
export function exhibitLens(t,camera,ratio){
 const d=t.demo;if(!d?.centre||t.photo||t.filming||t.world.reduced)return;
 const a=exhibits.find(s=>s.id===d.id);if(!a)return;
 const age=demoAge(t);if(age>a.duration+.49)return;
 // Leave the visitor in place. Reframe with a short dolly and release at
 // once on look/walk input. Angles are measured from the actual viewing spot.
 const u=clamp(Math.min(age/.47,(a.duration+.49-age)/.51)),k=u*u*(3-2*u);
 if(k<=0)return;
 const saved=camera.quaternion.clone(),p=t.who;
 const dx=p.x-a.x,dz=p.z-a.z,L=hypot(dx,dz);
 const target=Math.max(a.reach*.772,Math.min(a.reach,L));
 let v=Math.max(0,(target-L));
 while(v>0&&!t.valid(p.x+dx*v/L,p.z+dz*v/L,.17))v=Math.max(0,v-.173);
 const dist=L+v;
 camera.position.x+=(p.x+dx*v/L-camera.position.x)*k;
 camera.position.z+=(p.z+dz*v/L-camera.position.z)*k;
 camera.position.y+=(1.585-camera.position.y)*k;
 camera.lookAt(a.x,a.y,a.z);camera.quaternion.slerp(saved,1-k);
 const tall=a.id==='clock'||a.id==='glass';
 const f=Math.min(104,Math.max(42,360/PI*atan2((tall?.629:.573)*a.span,dist*clamp(ratio,tall?.72:.41,tall?1:1.14))));
 camera.fov+=(f-camera.fov)*k;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 if(k>.145)p.visible=false;
}
export function nextExhibit(t){
 const next=t.pinExhibit&&exhibits.find(a=>a.id===t.pinExhibit);
 return next||four.find(a=>!t.impressions.has(a.id))||press;
}
export function exhibitionPlan(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1670;
 const c=canvas.getContext('2d');c.translate(835,835);c.scale(1.5,1.5);
 c.fillStyle='#233a39';c.fillRect(-557,-557,1114,1114);
 c.fillStyle='#443535';c.fillRect(-282,-62.18,564,124.36);
 c.fillStyle='#856547';c.fillRect(-77,-10.84,154,21.68);c.fillRect(-10.84,-59,21.68,121.17);
 c.fillStyle='#536c47';c.fillRect(-43.21,62.18,86.42,41);
 c.fillStyle='#907657';c.fillRect(-4,62,8,41);
 c.strokeStyle='#ad9869';c.lineWidth=.5;
 for(let i=-12;i<12;i++)for(let j=-8;j<8;j++){
  if(abs(i)<2||abs(j)<2)continue;
  c.strokeRect((i-.5)*7.315,(j-.5)*7.315,7.315,7.315);
 }
 c.fillStyle='#b28e51';c.fillRect(-73.7,11.17,62.74,4.83);c.fillRect(-16,11.17,4.91,43.64);
 c.fillStyle='#cf7154';c.fillRect(-10.82,17.19,3.71,18.82);c.fillRect(-73.12,7.23,18.84,3.83);
 for(const [x,z] of [[3.3,28],[-3.45,44],[-2.9,-24],[3.4,-40]]){c.fillStyle='#527644';c.beginPath();c.arc(x,z,2.64,0,2*PI);c.fill()}
 c.fillStyle='#7dd1db';c.beginPath();c.arc(0,0,4.55,0,PI*2);c.fill();
 c.strokeStyle='#dbca95';c.strokeRect(-77,-62,154,124);
 for(const p of exhibits.slice(1)){c.fillStyle='#494044';c.fillRect(p.x-3,p.z-2,6,4)}
 return {canvas,trail:new Path2D(),k:3.21,x:0,z:20};
}
export function exhibitionDots(c,t,k,atlas){
 for(const a of exhibits){
  const seen=a===press?t.handbill:t.impressions.has(a.id);
  c.beginPath();c.arc(a.x,a.z,(atlas?9:8)/k,0,2*PI);c.fillStyle=seen?'#d4fe74':a===nextExhibit(t)?'#ffe29f':'#bbad8e';c.fill();c.lineWidth=2/k;c.strokeStyle='#182829';c.stroke();
 }
}
