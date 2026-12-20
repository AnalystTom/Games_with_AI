// The prints are made locally from the visitor's game. No source image is
// fetched, and neither the plates nor the route persist outside this session.
import {Vector3} from 'three';
import {rng,clamp} from './city.mjs';
import {exhibits,press,locateExhibit,nextExhibit,demoAge} from './hallGuide.mjs';
const {PI,min,max,hypot,atan2,sin,cos,round}=Math;
const $=id=>document.getElementById(id);
function canvas(w,h){const image=document.createElement('canvas');image.width=w;image.height=h;return image}
function copy(screen,w,h){
 const out=canvas(w,h),c=out.getContext('2d'),scale=min(screen.width/w,screen.height/h);
 c.imageSmoothingQuality='high';c.drawImage(screen,(screen.width-w*scale)/2,(screen.height-h*scale)/2,w*scale,h*scale,0,0,w,h);return out;
}
export function impression(world,a){
 const {trip:t,camera:c}=world;if(a===press)return;
 const screen=$('screen'),p=t.who,previous=p.visible;
 const baseW=screen.width,baseH=screen.height;
 // Do not print a 250-pixel crop blown up from a phone-sized canvas.
 // All three exposures share one temporary plate and the same frozen instant.
 const resize=baseW<844||baseH<706;
 const screenRatio=resize?1072/884:baseW/baseH;
 const dx=p.x-a.x,dz=p.z-a.z,dist=hypot(dx,dz),length=max(a.reach*.852,dist);
 const u=length/(dist||1);
 // Use the visitor's actual side of each stand, extending the eye point for
 // a wider plate if they're leaning right over the rail. Never shoot a wall.
 const seat=t.valid(a.x+dx*u,a.z+dz*u,.168)?u:1;
 function photograph(x,y,z,aim,vertical,w,h,eye=0){
  t.plate={x:aim[0],z:aim[2]};
  c.aspect=screenRatio;c.position.set(x,y,z);c.lookAt(...aim);
  // First fit the virtual plate, then account for its crop from the screen.
  c.fov=360/PI*Math.atan(Math.tan(vertical*PI/360)*max(1,w/h/screenRatio));
  c.updateProjectionMatrix();
  if(eye){
   const freeze=c.position.distanceTo(new Vector3(...aim));
   const centre=screen.height*.5/Math.tan(c.fov*PI/360);
   c.translateX(eye);
   c.setViewOffset(screen.width,screen.height,-eye*centre/freeze,0,screen.width,screen.height);
  }
  c.updateMatrixWorld(true);world.render(0,true,true);
  const image=copy(screen,w,h);if(eye)c.clearViewOffset();return image;
 }
 p.visible=false;
 try{
  if(resize)world.lens.resize(1072,884);
  const plate=photograph(a.x+dx*seat,1.65,a.z+dz*seat,[a.x,a.y,a.z],min(98,360/PI*atan2(a.span*.55,dist*seat)),748,515);
  t.plates.set(a.id,{image:plate,name:a.label});
  if(a.id==='stereo'){
   // Parallel, off-axis projection: a 112 mm horizontal base and zero
   // parallax at the crest of the lower bowl. Both lenses share one instant.
   t.pair=[-.056,.056].map(eye=>photograph(.055,1.56,9.724,[0,3.58,0],61.8,700,700,eye));
  }
 }finally{
  t.plate=null;c.clearViewOffset();c.aspect=baseW/baseH;p.visible=previous;
  if(resize)world.lens.resize(baseW,baseH);world.render(0,true);
 }
}
// Cross-hatch and a restrained unsharp edge. Keep the ruling density
// constant on the finished plate, even when the source is square.
function engraving(photo,ink='blue'){
 const {width:w,height:h}=photo,out=canvas(w,h),c=out.getContext('2d');c.drawImage(photo,0,0);
 const image=c.getImageData(0,0,w,h),v=image.data,light=new Float32Array(w*h),random=rng(1928241),size=748/w;
 for(let j=0;j<light.length;j++)light[j]=(.24*v[4*j]+.64*v[4*j+1]+.12*v[4*j+2])/255;
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  const centre=light[i],edge=x>1&&y>1&&x<w-2&&y<h-2?centre-(light[i-2]+light[i+2]+light[i-2*w]+light[i+2*w])*.25:0;
  const value=clamp(.105+centre*.971+edge*.922);
  const line=sin((x+.76*y)*.961*size+sin(x*.031*size)*.265),hatch=cos((x-y*.637)*.83*size);
  const t=clamp(value+(.077*line+.054*hatch)*(1-abs2(value-.5)*2)+(random()-.5)*.037);
  const blue=clamp((v[i*4+2]-v[i*4])/255+.18),k=t*(1-t)*4*blue;
  if(ink==='red'){v[i*4]=68+177*t+13*k;v[i*4+1]=29+197*t-32*k;v[i*4+2]=34+159*t-21*k}
  else if(ink==='umber'){v[i*4]=50+195*t;v[i*4+1]=34+195*t-8*k;v[i*4+2]=16+174*t-18*k}
  else{v[i*4]=32+211*t-42*k;v[i*4+1]=40+186*t-3*k;v[i*4+2]=39+149*t+24*k}
 }
 c.putImageData(image,0,0);return out;
}
const abs2=x=>x*x;
function lettering(c,x,y,txt,size,maxW,bold=false,italic=false){
 c.font=(italic?'italic ':'')+(bold?'bold ':'')+size+'px Georgia, Times New Roman, serif';
 c.textAlign='center';c.fillText(txt,x,y,maxW);
}
function stamp(c,x,y,r){
 c.save();c.translate(x,y);c.rotate(-.186);c.strokeStyle=c.fillStyle='#9a382a';
 for(const a of [1,.931,.677]){c.lineWidth=a===1?4:2;c.beginPath();c.arc(0,0,r*a,0,2*PI);c.stroke()}
 for(let i=0;i<32;i++){c.rotate(PI/16);c.beginPath();c.moveTo(0,-r*.86);c.lineTo(0,-r*.76);c.stroke()}
 lettering(c,0,-7,'ONE',r*.244,r*1.15,true);lettering(c,0,20,'SHILLING',r*.218,r*1.24,true);c.restore();
}
export function operaPrint(world,screen){
 const paper=canvas(1500,1650),c=paper.getContext('2d');
 const cam=world.camera,{aspect,fov}=cam,{width,height}=screen;
 let plate;
 try{
  // Keep the eyepiece's horizontal or vertical limiting angle exactly.
  const d=world.ctx.compact?1050:1274;
  world.lens.resize(d,d);cam.aspect=1;
  cam.fov=360/PI*Math.atan(Math.tan(fov*PI/360)*min(1,aspect));
  cam.updateProjectionMatrix();world.render(0,true,true);plate=copy(screen,1274,1274);
 }finally{
  world.lens.resize(width,height);cam.aspect=aspect;cam.fov=fov;cam.updateProjectionMatrix();world.render(0,true);
 }
 c.fillStyle='#f5e7c7';c.fillRect(0,0,1500,1650);c.strokeStyle=c.fillStyle='#25373d';
 for(const d of [49,63,74]){c.lineWidth=d===63?5:2;c.strokeRect(d,d,1500-2*d,1650-2*d)}
 c.save();c.beginPath();c.arc(750,768,633,0,2*PI);c.clip();
 c.drawImage(engraving(plate,'umber'),113,131);c.restore();
 for(const r of [634,647,653]){c.lineWidth=r===647?5:2;c.beginPath();c.arc(750,768,r,0,2*PI);c.stroke()}
 lettering(c,750,1493,'A VIEW FROM THE GALLERY',57,1194,true);
 lettering(c,750,1547,'The Great Exhibition     ·     Hyde Park     ·     1851',34,1160,false,true);
 return paper;
}
export function handbill(t,ink='blue'){
 const out=canvas(1800,1736),c=out.getContext('2d');c.fillStyle='#f3e6c5';c.fillRect(0,0,1800,1736);
 const weather=c.createRadialGradient(796,607,396,894,860,1220);weather.addColorStop(0,'#fff8dd66');weather.addColorStop(1,'#8d68252c');c.fillStyle=weather;c.fillRect(0,0,1800,1736);
 const random=rng(517381);for(let i=0;i<66119;i++){c.fillStyle=i%3?'#38210d17':'#fffbd32a';c.fillRect(1800*random(),1736*random(),.7+3*random(),1+random())}
 c.strokeStyle=c.fillStyle='#21383e';for(const [d,w] of [[38,2],[49,6],[68,2],[79,1]]){c.lineWidth=w;c.strokeRect(d,d,1800-2*d,1736-2*d)}
 for(const side of [-1,1])for(let i=0;i<75;i++){
  c.fillRect(900+side*841,72+i*21.48,2.1,9);c.fillRect(84+i*21.92,868+side*808,8.5,2.1);
 }
 lettering(c,900,145,'H Y D E   P A R K       ·       L O N D O N       ·       M D C C C L I',35,1166,true);
 lettering(c,900,240,'THE GREAT EXHIBITION',88,1160,true);
 lettering(c,900,319,'Four impressions of the Palace of Glass',52,1200,false,true);
 stamp(c,195,205,79);stamp(c,1605,205,79);
 c.fillRect(121,357,1558,5);c.fillRect(121,369,1558,1);
 for(const [i,{image,name}] of [...t.plates.values()].entries()){
  const x=129+(i%2)*785,y=399+Math.floor(i/2)*603;
  c.drawImage(engraving(image,ink),x,y,757,509);c.lineWidth=3;c.strokeRect(x-2,y-2,761,513);c.lineWidth=1;c.strokeRect(x-8,y-8,773,525);
  lettering(c,x+377,y+563,`${['I','II','III','IV'][i]}.   ${name}`,38,722,false,true);
 }
 c.fillRect(121,1591,1558,2);
 lettering(c,900,1633,'G T S 7    /    L O N D O N       ·       A   V I S I T O R ’ S   S O U V E N I R       ·       1 8 5 1',25,1528,true);
 return out;
}
function opticalCard(t,canvas,style){
 const pair=style==='pair',anaglyph=style==='red',w=canvas.width=1400,h=canvas.height=pair?879:1212;
 const c=canvas.getContext('2d');c.fillStyle='#231b16';c.fillRect(0,0,w,h);
 for(const [d,l] of [[20,4],[29,1],[45,1.7]]){c.lineWidth=l;c.strokeStyle='#dbaf66';c.strokeRect(d,d,w-d*2,h-2*d)}
 c.fillStyle='#fbe8af';lettering(c,700,116,'THE   CRYSTAL   PALACE     ·     1851',47,1154,true);
 const [left,right]=t.pair;let merged=left;
 if(anaglyph){
   const im=left.getContext('2d').getImageData(0,0,700,700),v=im.data,other=right.getContext('2d').getImageData(0,0,700,700).data;
   for(let i=0;i<v.length;i+=4){v[i]=.27*v[i]+.59*v[i+1]+.14*v[i+2];v[i+1]=v[i+2]=.27*other[i]+.59*other[i+1]+.14*other[i+2]}
   merged=document.createElement('canvas');merged.width=merged.height=700;merged.getContext('2d').putImageData(im,0,0);
 }
 for(const [i,eye] of (pair?[left,right]:[style==='right'?right:merged]).entries()){
  const x=pair?381+i*638:700,y=h/2,r=pair?293:454;
  c.save();c.translate(x,y);c.beginPath();c.arc(0,0,r,0,PI*2);c.clip();c.drawImage(eye,-r,-r,r*2,r*2);
  const rim=c.createRadialGradient(0,0,r*.56,0,0,r);rim.addColorStop(0,'#160b0000');rim.addColorStop(.82,'#170e041d');rim.addColorStop(1,'#160d04bb');c.fillStyle=rim;c.fillRect(-r,-r,2*r,2*r);c.restore();
  for(const [gap,l] of [[0,2],[7,7],[17,3]]){c.strokeStyle='#e4be79';c.lineWidth=l;c.beginPath();c.arc(x,y,r+gap,0,2*PI);c.stroke()}
 }
 lettering(c,700,h-81,pair?'LEFT VIEW                          THE FOUNTAIN                          RIGHT VIEW':anaglyph?'RED  /  CYAN':style==='right'?'RIGHT VIEW':'LEFT VIEW',33,1190,true);
}
export function openGuide(root,trip,pack,tab,close,play,go,download){
 const t=trip;
 if(tab==='optics'&&t.pair){
  root.innerHTML=`<div class="keepsake"><canvas class="albumLeaf" id="stereoCard" aria-label="Two views of Osler’s fountain from a pair of eye positions"></canvas><div class="pressControls"><h1>The stereoscope</h1><div class="plates">${[['pair','Pair'],['left','Left eye'],['right','Right eye'],['red','Red / cyan']].map(([id,text])=>`<button class="glass" data-glass="${id}">${text}</button>`).join('')}</div><button id="keepCard" class="tileLink">Save this view ↓</button><button class="tileLink" id="again">Back to the hall</button><button class="tileLink" id="binding">1851 guide</button><p>Watch the fountain’s rim against the girders as you switch eyes. The two cameras stood 11.2 cm apart. Try red / cyan glasses with red over your left eye.</p></div></div>`;
  const card=$('stereoCard'),select=key=>{opticalCard(t,card,key);for(const b of root.querySelectorAll('[data-glass]'))b.setAttribute('aria-pressed',String(b.dataset.glass===key))};
  for(const b of root.querySelectorAll('[data-glass]'))b.onclick=()=>select(b.dataset.glass);select('pair');
  $('keepCard').onclick=()=>card.toBlob(blob=>download(blob,'GTS7 London - Stereoscope.jpg','image/jpeg'),'image/jpeg',.965);
 }else if(tab==='handbill'&&t.handbill){
  root.innerHTML=`<div class="keepsake"><div id="sheet"></div><div class="pressControls"><h1>Your handbill</h1><div class="plates" role="group" aria-label="Choose an ink"><button data-ink="blue" class="glass">Prussian blue</button><button data-ink="red" class="glass">Carmine</button><button data-ink="umber" class="glass">Umber</button></div><button id="saveSheet" class="primary">Save handbill ↓</button><button class="tileLink" id="again">Back to the hall</button><button class="tileLink" id="binding">1851 guide</button><p>Choose the ink for your illustrated handbill. Your four views appear in the order you collected them on a shilling day at the Exhibition.</p></div></div>`;
  let c;const print=key=>{
    c=handbill(t,key);c.className='albumLeaf';c.setAttribute('aria-label','Your four illustrated impressions of the Great Exhibition');$('sheet').replaceChildren(c);
    t.ink=key;for(const b of root.querySelectorAll('[data-ink]'))b.setAttribute('aria-pressed',String(b.dataset.ink===key));
  };
  for(const b of root.querySelectorAll('[data-ink]'))b.onclick=()=>{if(t.ink!==b.dataset.ink){print(b.dataset.ink);t.onAction('print')}};
  print(t.ink||'blue');
  $('saveSheet').onclick=()=>c.toBlob(blob=>download(blob,'GTS7 London - Great Exhibition handbill.jpg','image/jpeg'),'image/jpeg',.965);
 }else{
  root.innerHTML=`<h1>The Great Exhibition</h1><div class="passCard"><div>HYDE PARK &nbsp; / &nbsp; 1851 &nbsp; · &nbsp; 1s</div><strong>${t.handbill?'Handbill printed':t.impressions.size===4?'Ready for the press':t.impressions.size+' of 4 impressions'}</strong><div class="notches">${exhibits.map((a,i)=>`<i class="${a===press?t.handbill?'marked':'':t.impressions.has(a.id)?'marked':''}">${['I','II','III','IV','P'][i]}</i>`).join('')}</div></div>
   <p>Visit the fountain, stereoscope, clock and loom in any order. Use E or tap the prompt to see each demonstration. The press turns your views into an illustrated handbill.</p>
   ${t.handbill?'<button class="primary" id="unfold">Open handbill</button>':''}${t.pair?'<button id="lenses" class="tileLink">View stereo card</button>':''}<button class="tileLink" id="again">Back to the hall</button><button class="tileLink" id="floorPlan">Floor plan</button>
   <h2>A shilling day</h2><p>From 26 May, a shilling bought admission on the first four days of the week. Special trains brought families and workers to a palace that had taken thousands of hands to raise. Paxton’s vaulted transept let mature elms stand inside. Look up to find them, then climb either red stair. On the high gallery, use E for the opera glass and save a circular engraving of your own view.</p>
   ${exhibits.map(a=>`<article class="leaf"><h2>${(a===press?t.handbill:t.impressions.has(a.id))?'✓ ':''}${a.name}</h2><p>${a.story}</p><button class="tileLink" data-visit="${a.view}">Visit ↗</button><button class="tileLink" data-pin="${a.id}">Guide me on foot</button></article>`).join('')}
   <h2>Whose industry?</h2><p>Facing north from the entrance, Britain and its empire were on the left. In the Indian Court, textiles testified to the skills of makers in Kashmir, Lahore and elsewhere. Britain exhibited those skills within its own account of empire. The size of each country’s display also reflected its trade with Britain.</p>
   <h2>How much is reconstructed?</h2><p>The grid, transept, broad arrangement and exhibits draw on plans, photographs and contemporary descriptions. The precise stalls, costumes, mechanisms and our gallery route are interpretations. The palace no longer stands in Hyde Park.</p><button class="tileLink" id="sources1851">Read the sources</button><pre id="history1851" hidden></pre>`;
  if($('unfold'))$('unfold').onclick=()=>go('handbill');if($('lenses'))$('lenses').onclick=()=>go('optics');
  $('floorPlan').onclick=()=>go('map');$('history1851').textContent=pack.hyde;
  $('sources1851').onclick=()=>{$('history1851').hidden=!$('history1851').hidden};
  for(const b of root.querySelectorAll('[data-visit]'))b.onclick=()=>{t.go(+b.dataset.visit);play()};
  for(const b of root.querySelectorAll('[data-pin]'))b.onclick=()=>{t.pinExhibit=b.dataset.pin;play()};
 }
 if($('binding'))$('binding').onclick=()=>go('guide');$('again').onclick=close;
}
export function guideHUD(t){
 const b=$('field'),a=nextExhibit(t),p=t.who,here=locateExhibit(t);
 const dx=a.x-p.x,dz=a.z-p.z,d=hypot(dx,dz),angle=atan2(dx,-dz)-t.yaw;
 const mark=['↑','↗','→','↘','↓','↙','←','↖'][(round(angle*4/PI)%8+8)%8];
 const label=t.handbill?'Open handbill':p.y>7.29?'High gallery':p.y>1?'Follow the red carpet':here===a?'At '+a.name:mark+' '+Math.round(d)+'m · '+a.name;
 const active=t.demo&&demoAge(t)<(exhibits.find(q=>q.id===t.demo.id)?.duration||0);
 const studying=!!(active&&t.demo.centre&&!t.photo);
 $('hud').classList.toggle('studying',studying);
 b.hidden=false;b.textContent=studying?`Guide · ${t.impressions.size}/4`:`Guide · 1851 · ${t.impressions.size}/4   |   ${label}`;b.title='Visitor’s guide · H';
 if(!t.handbill&&!active&&!here&&d>6&&t.pinExhibit){$('bearing').hidden=false;$('bearing').style.setProperty('--turn',angle+'rad')}
}
