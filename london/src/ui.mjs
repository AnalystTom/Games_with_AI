import {course,angles} from './sim.mjs';
import {drawTown,streetAtlas} from './cityAtlas.mjs';
import {bindCity,cityUI} from './roamUI.mjs';
import {turnBack} from './roam.mjs';
import {clamp} from './city.mjs';
import {sources} from './export.mjs';
import {openDiary} from './diary.mjs';
import {Soundscape} from './sound.mjs';
import {Vector3} from 'three';
import {notes} from './tideRide.mjs';
import {places} from './walks.mjs';
import {canJump} from './stride.mjs';
import {caperUI,caperMap,bindNight} from './nightUI.mjs';
import {modern,players,star,canPose,canEncore,poseForCamera} from './legends.mjs';
import {motorMap,driveUI,garageKeys,garage} from './garage.mjs';
import {doubleMap} from './double.mjs';
import {bindHot,hotUI} from './hotUI.mjs';
import {exhibitionPlan,exhibitionDots} from './hallGuide.mjs';
import {impression,openGuide,guideHUD,operaPrint} from './impressions.mjs';
import {subject,expose,contactSheet,destinations,streetPlan} from './album.mjs';
const $=id=>document.getElementById(id),click=(id,f)=>$(id).onclick=f;
const line=(text,body,num,attr)=>`<button class="line" ${attr}><i>${num}</i><strong>${text}${body?`<small>${body}</small>`:''}</strong><span>↗</span></button>`;
function bind(root,attr,fn){root.querySelectorAll('['+attr+']').forEach(b=>b.onclick=()=>fn(b.getAttribute(attr)))}
function url(data,name,type){const a=document.createElement('a');const u=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.href=u;a.click();setTimeout(()=>URL.revokeObjectURL(u),14000);}
const formatN=i=>('0'+i).slice(-2);
// Keep the optional postcard hunt in session; never request a photo upload or location.
const cards=[['Clock tower',0,54.9,29,0,294],['London Eye',323,63,-283,5,424],['Westminster Abbey',-182,31,159,7,143]];
function postcard(world){
 const {trip,camera}=world;if(trip.lost||trip.boating||trip.crystal)return null;
 if(trip.area)return subject(world);
 let best=Infinity,card=null;
 for(let [name,x,y,z,id,limit] of cards){
  const p=new Vector3(x,y,z);const d=p.distanceTo(camera.position);p.project(camera);
  const score=Math.hypot(p.x,p.y)*.7+d/limit;
  if(id===7&&camera.position.x>-96||id===5&&camera.position.x<34&&camera.position.z>0)continue;
  if(p.z>0&&p.z<1&&Math.abs(p.x)<.846&&Math.abs(p.y)<.925&&d<limit&&score<best){card=name;best=score}
 }
 return card;
}
function cartography(world,onJump){
 const {data}=world;const canvas=document.createElement('canvas');canvas.width=canvas.height=2100;const c=canvas.getContext('2d');
 c.fillStyle='#182c39';c.fillRect(0,0,2100,2100);c.translate(858,1090);c.scale(1.74,1.74);
 function ring(p){c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath()}
 const poly=(a,col)=>{c.fillStyle=col;for(let p of a){c.beginPath();for(let q of p)ring(q);c.fill('evenodd')}};
 poly(data.land,'#374348');poly(data.street,'#a3acac');poly(data.grass,'#566c57');c.fillStyle='#a3acac';c.fillRect(32,-13.4,292,26.8);
 c.fillStyle='#526856';c.fillRect(-192,11,72,69);
 for(let [id,h,style,line] of data.buildings){c.fillStyle=h>24?'#58605f':'#4d5659';c.beginPath();ring(line);c.fill()}
 c.fillStyle='#826d58';c.fillRect(-61,26,105,260);c.fillRect(350,-245,63,217);
 let stop,plan;
 return (img,atlas=false)=>{
  const trip=world.trip,a=trip.current,w=img.width,h=img.height,ct=img.getContext('2d');
  if(trip.city){drawTown(img,trip,atlas);return}
  if(stop!==trip.area){stop=trip.area;plan=trip.crystal?exhibitionPlan():stop?streetPlan(world.away):null}
  const k=atlas?(plan?.k??(trip.lost?1.53:.716)):plan?(trip.crystal?4.323:trip.take?.phase==='run'?6.22:3.58):trip.boating?.77:trip.lost?2.45:1.263;
  ct.clearRect(0,0,w,h);ct.save();ct.translate(w/2,h/2);
  if(!atlas){ct.beginPath();ct.arc(0,0,w*.474,0,Math.PI*2);ct.clip()}
  ct.fillStyle='#192b31';ct.fillRect(-w,-h,w*2,h*2);ct.save();
  let xx=atlas?(plan?.x??(trip.lost?0:99)):a.x,zz=atlas?(plan?.z??(trip.lost?0:-66)):a.z;
  if(!atlas)ct.rotate(-trip.yaw);
  ct.scale(k,k);ct.translate(-xx,-zz);
  const markers=[],clear=[];
  if(atlas)clear.push({x:(a.x-xx)*k,y:(a.z-zz)*k});
  if(trip.lost){
    ct.fillStyle='#8e7c60';ct.fillRect(-11,-170,22,340);ct.fillStyle='#cec1a5';ct.fillRect(-2.2,-167,4.4,334);
    ct.fillStyle='#54615e';for(let s of [-1,1])ct.fillRect(-580,s<0?-578:143,1160,435);
    ct.strokeStyle='#d9caa8';ct.lineWidth=1.9;ct.setLineDash([3,5]);ct.beginPath();ct.moveTo(-43,21);ct.lineTo(68,21);ct.stroke();ct.setLineDash([]);
    for(let [i,a] of notes.entries()){ct.fillStyle=trip.found.has(i)?'#bced85':'#e3b878';ct.fillRect(a.ride?-24:4,a.z-2.6,5.2,5.2)}
  }
  else if(plan){
   ct.drawImage(plan.canvas,-835/1.5,-835/1.5,1670/1.5,1670/1.5);
   if(atlas&&!trip.take){
    ct.save();ct.lineCap='round';ct.lineJoin='round';ct.lineWidth=7/k;ct.strokeStyle='#141e28a5';ct.stroke(plan.trail);
    ct.lineWidth=4/k;ct.strokeStyle='#bcff69';ct.setLineDash([6/k,9/k]);ct.stroke(plan.trail);ct.restore();
   }
   for(const item of world.away.presents||[]){
    if(trip.gifts.has(item.name))continue;
    if(atlas)clear.push({x:(item.x-xx)*k,y:(item.z-zz)*k});
    const r=(atlas?12:7)/k;ct.fillStyle='#ffd68d';ct.strokeStyle='#6f1517';ct.lineWidth=2/k;
    ct.save();ct.translate(item.x,item.z);ct.rotate(Math.PI/4);ct.fillRect(-r,-r,2*r,2*r);ct.strokeRect(-r,-r,2*r,2*r);ct.restore();
   }
  }else ct.drawImage(canvas,-858/1.74,-1090/1.74,2100/1.74,2100/1.74);
  if(trip.crystal)exhibitionDots(ct,trip,k,atlas);
  if(trip.take)caperMap(ct,trip,atlas,k);
  motorMap(ct,trip,atlas,k);doubleMap(ct,trip,k,atlas);
  if(trip.boating||trip.mode==='pier'){
    ct.strokeStyle='#c7ff56';ct.lineWidth=(atlas?3:4)/k;ct.beginPath();ct.moveTo(316,60);ct.lineTo(283,60);for(let [x,z] of course)ct.lineTo(x,z);ct.stroke();
    let next=trip.waypoint;if(next){ct.beginPath();ct.arc(...next,10/k,0,Math.PI*2);ct.fillStyle='#f7ffdc';ct.fill();ct.stroke()}
  }
  for(let [i,loc] of trip.views.entries()){
   let x=(loc.x-xx)*k,y=(loc.z-zz)*k;
   if(atlas){
    // Keep labels off the player, parcels and one another; draw a leader
    // from every displaced label so the map still shows the real location.
    for(let j=0;j<70&&clear.some(m=>Math.hypot(m.x-x,m.y-y)<54);j++){
     const r=55+Math.floor(j/12)*27,ang=(j%12)*2.618;
     x=(loc.x-xx)*k+r*Math.sin(ang);y=(loc.z-zz)*k-r*Math.cos(ang);
    }
    clear.push({x,y});
    ct.strokeStyle='#ffffffa6';ct.lineWidth=2/k;ct.beginPath();ct.moveTo(loc.x,loc.z);ct.lineTo(xx+x/k,zz+y/k);ct.stroke();
   }
   markers.push({x,y,i});
  }
  for(const {x,y,i} of markers){
   const mx=xx+x/k,mz=zz+y/k;
   ct.fillStyle=trip.routeDone.has(stop?stop+':'+i:i)?'#c1ff57':'white';ct.beginPath();ct.arc(mx,mz,atlas?21/k:5/k,0,Math.PI*2);ct.fill();
   if(atlas){ct.strokeStyle='#0b1822';ct.lineWidth=2/k;ct.stroke();ct.fillStyle='#152120';ct.font=`bold ${26/k}px Arial`;ct.textAlign='center';ct.fillText(i+1,mx,mz+9/k)}
  }
  if(atlas)img.onclick=e=>{
   const box=img.getBoundingClientRect(),x=(e.clientX-box.left)*w/box.width-w/2,y=(e.clientY-box.top)*h/box.height-h/2;
   const closest=markers.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
   if(closest&&Math.hypot(closest.x-x,closest.y-y)<37)onJump(closest.i);
  };
  ct.restore();ct.save();if(atlas){ct.translate((a.x-xx)*k,(a.z-zz)*k);ct.rotate(trip.yaw);ct.scale(.726,.726)}
  ct.fillStyle='#c1ff57';ct.lineWidth=4;ct.strokeStyle='#121b20';ct.beginPath();ct.moveTo(0,-22);ct.lineTo(14,15);ct.lineTo(0,9);ct.lineTo(-14,15);ct.closePath();ct.stroke();ct.fill();ct.restore();
  if(atlas){
   const dist=trip.lost?50:plan?25:100;
   ct.save();ct.translate(41-w/2,h/2-40);ct.font='bold 21px Arial';ct.textAlign='left';ct.fillStyle='#0c1d26db';ct.fillRect(-19,-21,dist*k+127,47);
   ct.fillStyle='#fff';ct.fillRect(0,0,dist*k,3);ct.fillRect(0,-6,3,8);ct.fillRect(dist*k-3,-6,3,8);ct.fillText(dist+' m',dist*k+16,10);ct.restore();
   ct.save();ct.translate(w/2-52,53-h/2);ct.fillStyle='#0c1d26db';ct.beginPath();ct.arc(0,0,37,0,Math.PI*2);ct.fill();ct.rotate(-trip.north);
   ct.fillStyle='white';ct.font='bold 22px Arial';ct.fillText('N',0,-6);ct.beginPath();ct.moveTo(0,-2);ct.lineTo(12,23);ct.lineTo(0,18);ct.lineTo(-12,23);ct.closePath();ct.fill();ct.restore();
  }else{ct.beginPath();ct.arc(0,0,w*.468,0,Math.PI*2);ct.lineWidth=6;ct.strokeStyle='#e7f2e09c';ct.stroke();ct.rotate(-trip.yaw-trip.north);ct.translate(0,-w*.388);ct.rotate(trip.yaw+trip.north);ct.fillStyle='#121f26';ct.beginPath();ct.arc(0,0,20,0,Math.PI*2);ct.fill();ct.fillStyle='white';ct.font='bold 24px Arial';ct.textAlign='center';ct.fillText('N',0,8)}ct.restore();
 };
}
export function interfaceFor(world,pack,raw){
 const {trip}=world,screen=$('screen'),page=$('page'),map=cartography(world,i=>{trip.go(i);play()});let mode='home',from='home',soundOn=false,toast=0,lastMap=-100,hints=0,tab='world';
 const ui={auto:true,paused:false,locked:false};
 const mix=new Soundscape(world);let hasAudio=false,activated=false,haptics=true;
 const buzz=typeof navigator.vibrate==='function'&&window.top===window.self;
 trip.onAction=name=>{
  mix.action(name);
  if(!world.reduced&&buzz&&haptics&&mode==='play'){
   const pulse=name==='touchdown'?Math.round(9+23*trip.who.jump.impact):name==='snatch'||name==='cab'?30:name==='bonus'?13:name==='arrest'?[61,40,82]:name==='grabbed'||name==='spill'?24:name==='bundle'?8:name==='comet'?17:name==='bubbles'?[7,28,7]:0;
   if(pulse)try{navigator.vibrate(pulse)}catch{}
  }
 };
 const castPage=players(trip,pack),roadKey=garageKeys(trip,panel),hotKey=bindHot(trip,play);
 for(const [el,key] of [['heistBtn','night'],['driveBtn','drive'],['squareBtn','jubilee'],['glassBtn','crystal']]){
  const img=pack.resources[key==='jubilee'?'jubilee-wide':'view-'+key];
  if(img)$(el).style.setProperty('--shot',`url(data:image/${img[0]==='jpg'?'jpeg':img[0]};base64,${img[1]})`);
 }
 function sound(set){
  if(hasAudio===set)return;hasAudio=set;
  $('audio').style.color=set?'var(--acid)':'';$('audio').setAttribute('aria-pressed',String(set));
  mix.enable(set).then(ok=>{if(set&&!ok&&hasAudio){hasAudio=soundOn=false;$('audio').style.color=''}});
 }
 window.addEventListener('pagehide',ev=>{if(!ev.persisted)mix.dispose()});
 let closeDiary;
 function clearFilm(){closeDiary?.();closeDiary=null}
 function state(m){
  mode=m;document.body.dataset.mode=mode;$('home').hidden=m!=='home';$('hud').hidden=m!=='play';$('modal').hidden=m!=='menu';$('cameraHUD').hidden=m!=='photo';ui.paused=m==='menu';
  if(m!=='menu')clearFilm();trip.stop();if(m!=='play'&&document.pointerLockElement)document.exitPointerLock();
  if(m==='play'){screen.focus({preventScroll:true});lastMap=-100;if(!activated)soundOn=true;sound(soundOn);if(!activated&&soundOn)mix.action('start');activated=true;}
  if(m==='home')sound(false);
 }
 function play(){state('play');hints=trip.time+13.5;if(ui.tick)ui.tick(0)}
 function start(){trip.chapter('roamBridge');play()}
 function close(){state(from==='home'?'home':'play')}
 function message(text){$('notify').textContent=text;$('notify').hidden=false;toast=trip.time+2.6}
 function soundChange(){activated=true;soundOn=!soundOn;sound(soundOn);if(soundOn)mix.action('bell')}
 trip.onMessage=message;
 trip.onImpression=a=>impression(world,a);trip.onGuide=panel;
 trip.onOpera=()=>{photo();$('cameraHUD').classList.add('opera');$('camInfo').textContent='HYDE PARK   /   1851';$('flip').hidden=true;trip.zoom=1.6;$('zoom').textContent='1.6×'};
 function photo(){$('cameraHUD').classList.remove('opera');trip.togglePhoto();state(trip.photo?'photo':'play');$('zoom').textContent='1×';$('flip').hidden=trip.riding||trip.boating||trip.driving||!!trip.passage;$('flip').textContent='Selfie';$('focusHint').textContent='';$('camInfo').textContent=`${trip.tag}   /   ${trip.showingTime}`;}
 function flip(){if($('cameraHUD').classList.contains('opera'))return;trip.flip();$('zoom').textContent='1×';$('flip').textContent=trip.selfie?(trip.crystal?'Hall':'Street'):'Selfie'}
 function take(){
  world.render(0,true);trip.onAction('shutter');const name=postcard(world);
  if(name&&trip.area){
   expose(trip,screen,name);
   $('camInfo').textContent=`${name}  /  ${trip.stamps.size===4?'Four walks complete · Save print in Four walks':trip.stamps.size+' of 4'}`;
  }else if(name){trip.goals.add(name);$('camInfo').textContent=`${name}  /  ${trip.goals.size===3?'Set complete':trip.goals.size+' of 3'}`;}
  const opera=$('cameraHUD').classList.contains('opera'),tag=opera?'From the gallery':name||trip.tag;
  (opera?operaPrint(world,screen):screen).toBlob(blob=>{if(blob)url(blob,'GTS7 London - '+tag+'.jpg','image/jpeg')},'image/jpeg',.957);
  if(!world.reduced)$('cameraHUD').animate([{background:'#fff9'},{background:'transparent'}],280);
 }
 function connectWalks(){
  bind(page,'data-travel',key=>{trip.chapter(key);play()});
  if($('printWalks'))click('printWalks',()=>contactSheet(trip.stamps,url));
  if($('otherWalks'))click('otherWalks',()=>panel('walks'));
 }
 function panel(next){
  if(mode!=='menu')from=mode;
  clearFilm();state('menu');tab=next;page.scrollTop=0;page.dataset.tab=next;
  for(const el of document.querySelectorAll('[data-tab]'))el.classList.toggle('active',el.dataset.tab===(tab==='walks'?'map':tab));
  if(tab==='actors')castPage(page,close,play,from==='home');
  else if(tab==='garage')garage(page,trip,play,close);
  else if(tab==='walks'){
   page.innerHTML=`<h1>Four walks in London</h1>`+destinations(world,pack)+
    `<div class="albumCopy"><strong>Photo album · ${trip.stamps.size} / 4</strong><button id="printWalks" class="tileLink" ${trip.stamps.size===4?'':'disabled'}>Save print ↓</button></div>`+
    `<p>Frame a landmark on each walk with the camera. When its name appears, take a photo. Collect all four to save a print of your own shots.</p>`+
    line('Return to Westminster','Westminster Bridge, Parliament Square and the South Bank.','SW1','data-travel="free"');
   connectWalks();
  }else if(tab==='world'){
   const city=trip.city?line('Resume free roam',trip.city.stars?'Wanted · Leaving free roam forfeits unbanked cash.':'One map · Continue where you are.','↗','data-mode="roam"'):
    line('Free roam','Walk from Big Ben to King’s Cross. Four open shops. One continuous city.','01','data-mode="roamBridge"')+
    line('Shop hold-up','Old Street · Draw an arcade blaster, visit the till or steal a black cab.','02','data-mode="roam"')+
    line('Drive London','Start at the wheel on Westminster Bridge. Park anywhere and continue on foot.','03','data-mode="roamDrive"')+
    line('After hours','Jubilee Square, Old Street. Follow the sound of the red phone box.','EC1','data-mode="roamSquare"');
   page.innerHTML=`<h1>Choose a chapter</h1><div class="modeHead"><button id="chooseBtn" class="glass">${star(trip)[1]} · Switch</button><button class="glass" id="paintsBtn">Garage · £${(trip.wallet||0).toLocaleString('en-GB')}</button></div>`+city+'<h2>Separate chapters</h2>'+line('Double Down','Arcade time trial · A standalone race to Big Ben with a £700 prize.','09','data-mode="double"')+line('Crystal Palace','1851 · Step inside the Great Exhibition, climb the gallery and print a souvenir.','04','data-mode="crystal"')+line('Four walks in London','Oxford Street at Christmas, King’s Cross, Old Street and Primrose Hill.','✦','id="otherWalks"')+line('Westminster after rain','Today · Parliament Square to the London Eye. Walk, ride or photograph the city.','01','data-mode="free"')+line('Lost London','1630 · Explore Bridge Row, then board a wherry to ride the rapids.','02','data-mode="lost" '+(world.artists.buildLost?'':'disabled'))+line('The last boat','South Bank · Take the reel down the pier. Race the 21:00 ferry.','03','data-mode="pier" '+(world.artists.buildBoats?'':'disabled'))+`<br><button id="resume" class="primary">${from==='home'?'Free roam':'Resume'} ↗</button>`;
   click('chooseBtn',()=>panel('actors'));click('paintsBtn',()=>panel('garage'));
   connectWalks();bind(page,'data-mode',m=>{trip.chapter(m);play()});click('resume',from==='home'?start:play);
  }else if(trip.crystal&&['guide','handbill','optics'].includes(tab)){
   openGuide(page,trip,pack,tab,close,play,panel,url);
  }else if(tab==='notes'){
   page.innerHTML=`<h1>London, c. 1630</h1><p>Walk through the three landmarks and ride a wherry under the arches to fill this field book. ${trip.found.size} / 4 visited.</p><button class="primary" id="returnWalk">Return ↗</button>`+
   notes.map((a,i)=>`<article class="leaf"><h2>${trip.found.has(i)?'✓ ':''}${a.name}</h2><b>Evidence</b><p>${a.evidence}</p><b>Interpretation</b><p>${a.guess}</p><button class="tileLink" data-note="${i}">${a.ride?'Ride the tide':'Visit on foot'} ↗</button></article>`).join('')+
   '<h2>Across the centuries</h2><p>In 1630, a wherry could take you across the Thames at Westminster. The first Westminster Bridge would not open until 1750.</p><h2>Reading the evidence</h2><p>Based on engravings, paintings and published accounts, not a property survey. No archive image is used as a texture.</p><button class="tileLink" id="sourcesBtn">View historical sources</button><pre id="chronicle" hidden></pre>';
   $('chronicle').textContent=pack.lost;click('sourcesBtn',()=>{$('chronicle').hidden=!$('chronicle').hidden});click('returnWalk',close);
   bind(page,'data-note',n=>{const note=notes[n];if(note.ride){trip.go(9);trip.action()}else trip.go(note.view);play()});
  }else if(tab==='map'&&trip.city){
   streetAtlas(page,trip,play);
  }else if(tab==='map'){
   page.innerHTML=`<div class="walkHead"><h1>${trip.area?trip.tag:trip.lost?'The old bridge':'Across the Thames'}</h1><button id="otherWalks">Four walks ↗</button></div><canvas id="atlas" width="984" height="584" aria-label="Map of numbered viewpoints"></canvas><p>Choose a numbered viewpoint to travel there.</p>`+trip.views.map((p,i)=>line(p.name,null,formatN(i+1),`data-jump="${i}"`)).join('')+(trip.crystal?'':`<h2>Compare with today</h2><p>${trip.geo.map(v=>v.toFixed(6)).join(', ')} · ${Math.round(trip.compass)%360}°</p><a href="${trip.maps}" target="_blank" rel="noopener noreferrer" class="tileLink">Google Street View ↗</a><a class="tileLink" href="https://www.google.com/maps/search/?api=1&query=${trip.geo.join('%2C')}" target="_blank" rel="noopener noreferrer">Google Maps ↗</a><p>Opens Google Maps at the nearest available panorama. If links are blocked by the preview, copy this URL:</p><input readonly value="${trip.maps}"><p>The local 3D map uses OpenStreetMap survey data. No Google imagery or tiles are stored in the game.</p>`);
   const atlas=$('atlas');map(atlas,true);
   if(trip.lost){atlas.insertAdjacentHTML('afterend','<button class="tileLink" id="notesBtn">Evidence & interpretation ↗</button>');click('notesBtn',()=>panel('notes'))}
   if(trip.crystal){
    atlas.insertAdjacentHTML('afterend','<button id="guideBook" class="tileLink">1851 visitor’s guide</button><p>Hyde Park · Summer 1851. The gold path is the gallery and the red strips mark its stairs. The palace no longer stands here. This plan is an interpretation.</p>');
    click('guideBook',()=>panel('guide'));
   }else if(trip.area){
    const card=world.away.art.postcard;
    if(trip.area==='old'){
     atlas.insertAdjacentHTML('afterend','<button class="tileLink" id="newTake">Open free roam ↗</button><p>This is the survey walk. Switch to the joined London map for the four playable shops.</p>');
     click('newTake',()=>{trip.chapter('roam');play()});
    }
    const gifts=world.away.presents||[];
    const errands=gifts.length?`<h2>Christmas list · ${trip.gifts.size}/${gifts.length}</h2><p>Find the gold diamonds. Collect each gift with E or tap the prompt outside the shop.</p>`+gifts.map(v=>`<div class="giftRow"><b>${trip.gifts.has(v.name)?'✓':'◆'}</b>${v.name}<small>${v.store}</small></div>`).join(''):'';
    atlas.insertAdjacentHTML('afterend',`<p>${places[trip.area].copy} The dotted line marks a suggested walk.</p>${errands}<h2>${trip.stamps.has(trip.area)?'✓ ':''}Photograph: ${card.name}</h2><p>Use P or the camera button to save your view. Open Four walks to see your progress.</p>`);
   }
   connectWalks();
   if(!trip.lost&&!trip.area)atlas.insertAdjacentHTML('afterend',`<h2>Make three postcards · ${trip.goals.size}/3</h2><p>Frame the clock tower, the Eye and the Abbey. Use P for the camera and save a shot. Selfies count too.</p>`+cards.map(([name,x,y,z,id])=>`<button class="tileLink" data-jump="${id}">${trip.goals.has(name)?'✓ ':''}${name}</button>`).join(''));
   bind(page,'data-jump',v=>{trip.go(+v);play()});if(!trip.crystal)page.querySelector('input').onclick=e=>e.target.select();
  }else if(tab==='films'){
   sound(false);closeDiary=openDiary(page,pack.clips,raw,url);
  }
  else if(tab==='prompt'){
    page.innerHTML=pack.gameOnly?'<h1>GTS7 London</h1><p>The game and its editable project work offline. Save the source to change the city and rebuild it.</p><button id="project" class="tileLink">Source project ↓</button><pre id="director"></pre>':'<h1>Build another chapter</h1><button class="tileLink" id="copy">Copy prompt</button><button class="tileLink" id="save">Save Markdown ↓</button><button id="project" class="tileLink">Source project ↓</button><br><button id="review" class="tileLink">Read the critique</button><pre id="director"></pre>';
    $('project').hidden=!pack.sources;click('project',async()=>{const archive=await sources(pack,raw);if(archive)url(archive,'GTS7-London-source.zip','application/zip')});
    if(pack.gameOnly){$('director').textContent=pack.readme;return}
    let reviewing=false;click('review',()=>{reviewing=!reviewing;$('director').textContent=reviewing?pack.review:pack.prompt;$('review').textContent=reviewing?'Read the prompt':'Read the critique'});
    if(pack.resources['jubilee-wide']&&pack.resources['jubilee-tall']){
     $('director').insertAdjacentHTML('beforebegin','<section id="afterPrints"><h2>After hours · Jubilee Square</h2><div></div><small>Free roam · In-game stills · Save JPEG</small></section>');
     for(const [format,shape] of [['wide','16:9'],['tall','4:5']]){
      const jpg=pack.resources['jubilee-'+format][1],b=document.createElement('button');b.id='still-'+format;
      b.innerHTML=`<img alt="" src="data:image/jpeg;base64,${jpg}"><span>${shape} ↓</span>`;
      b.setAttribute('aria-label','Save Jubilee Square · '+shape+' JPEG');
      b.onclick=()=>url(raw(jpg),'GTS7-Jubilee-Square-'+format+'.jpg','image/jpeg');
      $('afterPrints').querySelector('div').appendChild(b);
     }
    }
    $('director').textContent=pack.prompt;click('copy',async()=>{try{await navigator.clipboard.writeText(pack.prompt);$('copy').textContent='Copied'}catch{const r=document.createRange();r.selectNodeContents($('director'));getSelection().removeAllRanges();getSelection().addRange(r);$('copy').textContent='Selected · copy to keep'}});click('save',()=>url(pack.prompt,'GTS7-London.md','text/markdown'));
  }else{
    page.innerHTML=`<h1>Controls &amp; settings</h1><p>WASD or arrows to walk. Hold Shift to run. Space jumps on modern streets. Drag to look or double-click to capture the pointer. V toggles first and third person. M opens the local map. L opens Four walks. T changes weather. N toggles sound. Esc opens the menu. Z or the GTS7 badge switches characters; H strikes their signature pose on modern streets.</p><p><b>Drive</b> · F enters or leaves a parked car at rest. On the map, gold cars can be stolen: black cabs, hot hatches and delivery vans. Taking one starts a pursuit. Your red compact stays where you left it. W accelerates, S brakes then reverses. A/D steer, Space is the handbrake, V changes camera and R resets the car. Use J to tune in to either original radio station. A personal best on the 150 m bridge sprint earns £250. Spend cash on paint in the Garage (K).</p><p><b>Free roam</b> · Four shops, one city. M or the radar opens the map. Select any shop, car or landmark to pin it without moving. Walk or drive between them. Shop hold-up starts outside the Old Street grocer. After hours starts in Jubilee Square, just along the pavement. Try answering its red phone. Press T to cycle to this light anywhere in free roam. </p><p><b>Arcade blasters</b> · G draws or puts away your toy. B swaps Starburst and Bubble Rush. Click or tap to shoot, or use Enter or the Shoot button to fire straight ahead. Drag to look. The bursts only pop floating gold 7s, never people. Each 7 takes off one wanted star or pays £100 when you’re in the clear.</p><p><b>Shops</b> · Draw first, then press E at the counter to start a hold-up. The cashier moves four bundles out of the register. When the money is on the counter, press and hold E again to put it in your yellow bag. Release to stop or leave with a partial bag. X faces the exit. Nothing steers you or chooses where to go.</p><p><b>Wanted</b> · The same stars, money and police follow you on foot and in the car. Q looks back. H or ★ performs your signature move once per pursuit. Clear the stars to bank your bag. Getting caught or leaving free roam costs unbanked money. Shops restock during play. E after arrest continues in the same city.</p><p>On touch screens use the stick, drag to look, tap the prompt to interact, and hold it to collect. Push the stick fully to sprint. Turn faces the door.</p><p><b>Double Down</b> · A separate arcade race across Westminster Bridge. Cross the gold arrows for bonuses.</p><p><b>Crystal Palace</b> · Open the 1851 guide with H. Use E at the fountain, stereoscope, clock and loom in any order, then at the press for your handbill. Press E again at the stereoscope to see the card. Move or look to leave a close-up. Climb the red stairs and press E on the gallery to use the opera glass.</p><p><b>Four walks</b> · Visit King’s Cross, Old Street, Primrose Hill and Christmas on Oxford Street. Follow the gold diamonds at the shops. Press E to collect a gift. Photograph all four landmarks to make a print.</p><p><b>Westminster</b> · E boards or leaves a bus by the main road. P opens the camera, V flips the lens and Enter takes a postcard.</p><p><b>Lost London</b> · H opens the field book. E visits the landing, boards a wherry or takes you back to the street.</p><p><b>The last boat</b> · E takes the parcel from the courier, then boards the launch at the bottom of the ramp. W or Go accelerates, A/D steer and S slows. Cross each pair of green lights. Reach the ferry within 48 seconds. After the catch, B replays your run, V changes the camera and E returns you to the finish. R retries.</p><button class="tileLink" id="quality">Quality · ${ui.auto?'Auto':'High'}</button><button class="tileLink" id="setAudio">Audio · ${soundOn?'On':'Off'}</button><button class="tileLink" id="setSky">${trip.light}</button><button class="tileLink" id="reduce">Camera shake &amp; flashes · ${world.reduced?'Off':'On'}</button>${buzz?`<button class="tileLink" id="vibe">Haptics · ${haptics&&!world.reduced?'On':'Off'}</button>`:''}<h2>About the city</h2><p>Original, unofficial exploration game. About ${world.ctx.stats.buildings.toLocaleString('en-GB')} surrounding building footprints plus hand-modelled landmarks. Free roam connects the surveyed Thames to a condensed, fictional West End and north London. The original survey walks, historic bridge and Great Exhibition are separate chapters. The development films show earlier versions of the game. Heights without survey tags, elevations, street details, traffic and weather are interpretations.</p><p>Geometry © <a target="_blank" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank">ODbL 1.0</a>. London extract via Geofabrik, 17 December 2026; coordinates in projected metres. Current panoramas open separately on Google Maps. CC0 environments and material sources by Poly Haven. Three.js, MIT. Fonts: Anton, Manrope and DM Mono, OFL 1.1.</p><button class="tileLink" id="survey">Survey data ↓</button><button class="tileLink" id="license">Credits &amp; licences</button><pre id="legal" hidden></pre>`;
    if($('vibe'))click('vibe',()=>{haptics=!haptics;panel('help')});
    click('quality',()=>{ui.auto=!ui.auto;world.resize(1);panel('help')});click('setAudio',()=>{soundChange();panel('help')});click('reduce',()=>{world.reduced=!world.reduced;panel('help')});click('setSky',()=>{trip.changeWeather();world.render(0,true);panel('help')});
    click('survey',()=>url(JSON.stringify(world.data),'London-ODbL.json','application/json'));$('legal').textContent=pack.readme+'\n'+pack.lost+'\n'+pack.hyde+'\n'+Object.values(pack.credits).join('\n\n');click('license',()=>{$('legal').hidden=!$('legal').hidden});
  }
 }
 function interact(){trip.action();lastMap=-100}
 function deliverCut(){if(trip.take?.phase==='won'){trip.chapter('pier');play()}}
 const events={enter:start,deliverCut,brand:()=>panel('actors'),swapBusted:()=>panel('actors'),buyPaint:()=>panel('garage'),driveBtn:()=>{trip.chapter('roamDrive');play()},heistBtn:()=>{trip.chapter('roam');play()},squareBtn:()=>{trip.chapter('roamSquare');play()},glassBtn:()=>{trip.chapter('crystal');play()},tripsBtn:()=>panel('walks'),shopping:()=>panel('map'),field:()=>panel(trip.crystal?trip.handbill?'handbill':'guide':'notes'),menuBtn:()=>panel('world'),chapters:()=>panel('world'),mapBtn:()=>panel('map'),filmsBtn:()=>panel('films'),promptBtn:()=>panel('prompt'),aboutBtn:()=>panel('help'),homeBtn:()=>{trip.chapter('free');state('home')},light:()=>trip.changeWeather(),audio:soundChange,snap:photo,exitCamera:photo,capture:take,flip,replay:()=>{trip.watchRun();lastMap=-100},zoom:()=>{trip.zoom=trip.zoom===1?1.6:trip.zoom===1.6?2.6:1;$('zoom').textContent=trip.zoom+'×'},interact,camPad:()=>trip.switch(),close};
 for(let [id,f] of Object.entries(events))click(id,f);bind($('tabs'),'data-tab',panel);$('modal').onclick=e=>{if(e.target===$('modal'))close()};
 bindNight(trip,()=>mode==='play',interact,()=>{lastMap=-100});
 bindCity(trip,()=>panel('map'));
 document.addEventListener('keydown',e=>{
  const c=e.code;if(e.metaKey||e.ctrlKey||e.altKey||(['INPUT','SELECT'].includes(e.target.tagName)&&c!=='Escape'))return;
  if(c==='Escape'){if(!e.repeat)mode==='menu'?close():mode==='photo'?photo():panel('world');return}
  if(mode==='menu'&&tab==='films')return; // Keep keyboard playback, seeking and buttons native.
  if((c==='Space'||c==='Enter')&&e.target.closest?.('button,a')&&(mode==='home'||mode==='menu'||e.target.matches(':focus-visible')))return;
  if(c==='Space'||c.startsWith('Arrow'))e.preventDefault();
  if(mode==='menu'){
   if(tab==='actors'&&/^Digit[1-6]$/.test(c))document.querySelectorAll('#headshots button')[+c.at(-1)-1].click();
   else if(!e.repeat&&((tab==='actors'&&c==='KeyZ')||(tab==='garage'&&c==='KeyK')))close();
   return;
  }
  if(!e.repeat&&c==='KeyZ'&&mode!=='photo'&&modern(trip)){panel('actors');return}
  if(mode==='home'&&(c==='Enter'||c==='Space'||['KeyW','KeyA','KeyS','KeyD'].includes(c))){start();if(c==='Space'||c==='Enter')return}
  if(mode==='photo'){if(!e.repeat){if(c==='Space'||c==='Enter')take();if(c==='KeyV')flip();if(c==='KeyP')photo();if(c==='KeyL'){photo();panel('walks')}}return}
  trip.keys.add(c);if(e.repeat)return;
  if(trip.city){
   if(c==='KeyX'){turnBack(trip);return}
   if(c==='KeyG'||c==='KeyB'){trip.draw(c==='KeyB');return}
   if(c==='Enter'){trip.fire();return}
   if(trip.city.phase==='busted'&&(c==='KeyR'||c==='KeyE')){interact();return}
  }
  if(hotKey(c)||roadKey(c))return;
  if(c==='KeyH'&&(canPose(trip)||canEncore(trip))){poseForCamera(trip);return}
  if(c==='KeyB'&&trip.take?.phase==='won'){deliverCut();return}
  if(c==='Space')trip.jump();else if(c==='KeyR'&&trip.take){trip.retryTake();lastMap=-100}else if(c==='KeyG'&&trip.take){trip.manualRun=!trip.manualRun;trip.onMessage(trip.manualRun?'Manual steering':'Steering assist')}else if(c==='KeyV'||c==='KeyC')trip.switch();else if(c==='KeyM')panel('map');else if(c==='KeyL')panel('walks');else if(c==='KeyP')photo();else if(c==='KeyT')trip.changeWeather();else if(c==='KeyE')interact();else if(c==='KeyN')soundChange();else if(c==='KeyH'&&(trip.lost||trip.crystal))panel(trip.crystal?'guide':'notes');else if(c==='KeyB'&&trip.boating)trip.watchRun();else if(c==='KeyR'&&trip.missionActive)trip.chapter('pier');else if(/^Digit[1-8]$/.test(c)){trip.go(+c.at(-1)-1);play()}
 });
 window.addEventListener('keyup',e=>trip.keys.delete(e.code));window.addEventListener('blur',()=>trip.stop());
 let drag;
 screen.onpointerdown=e=>{
  if(mode==='menu'||e.button!==0)return;
  if(mode==='home')start();
  if(document.pointerLockElement===screen){if(mode==='play')trip.fire();return}
  screen.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:0};
 };
 screen.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id||document.pointerLockElement)return;
  const k=e.pointerType==='touch'?.0056:.00342,x=e.clientX-drag.x,y=e.clientY-drag.y;
  drag.moved+=Math.hypot(x,y);trip.look(x*k,-y*k);drag.x=e.clientX;drag.y=e.clientY;
 };
 screen.onpointerup=e=>{
  if(drag?.id===e.pointerId&&drag.moved<7&&mode==='play')trip.fire(e.clientX/innerWidth*2-1,1-2*e.clientY/innerHeight);
 };
 screen.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
 screen.ondblclick=()=>{if(mode==='play'&&!trip.city?.toy.out)try{screen.requestPointerLock?.()?.catch(()=>message('Drag to look around'))}catch{}};
 document.addEventListener('mousemove',e=>{if(document.pointerLockElement===screen&&mode==='play')trip.look(e.movementX*.0023,-e.movementY*.0023)});
 screen.onwheel=e=>{if(mode==='photo'){trip.zoom=clamp(trip.zoom-e.deltaY*.001,1,3.4);$('zoom').textContent=trip.zoom.toFixed(1)+'×'}};
 let stick=$('thumb');function steer(e){let b=stick.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*2-1,y=(e.clientY-b.top)/b.height*2-1,l=Math.max(1,Math.hypot(x,y));trip.stick=[x/l,y/l];stick.firstChild.style.transform=`translate(${x/l*74}%,${y/l*74}%)`}
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)};stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)};stick.onlostpointercapture=()=>{trip.stick=[0,0];stick.firstChild.style.transform=''};
 $('jumpPad').onpointerdown=e=>{e.preventDefault();trip.jump()};
 $('jumpPad').onclick=e=>{if(e.detail===0)trip.jump()};
 $('fastPad').onpointerdown=e=>{if(trip.passage){interact();return}e.target.setPointerCapture(e.pointerId);if(trip.boating)trip.keys.add('KeyW');else trip.sprint=true};$('fastPad').onlostpointercapture=()=>{trip.sprint=false;trip.keys.delete('KeyW')};
 if(pack.gameOnly){
  $('filmsBtn').hidden=document.querySelector('[data-tab="films"]').hidden=true;
  $('promptBtn').textContent='Source & credits';document.querySelector('[data-tab="prompt"]').textContent='Source';
  $('aboutBtn').textContent='How to play';
 }else $('count').textContent=Object.keys(pack.clips).length+' / 4';
 ui.tick=dt=>{
  mix.tick(mode==='play'?dt:0);
  if(mode==='photo'){
   const c=postcard(world),done=trip.area?trip.stamps.has(trip.area):trip.goals.has(c);
   $('focusHint').textContent=trip.crystal?'Hyde Park · 1851':c?(done?'✓  ':'◇  ')+c:trip.area?`Find: ${world.away.art.postcard.name}`:trip.lost?'1630  /  Old London Bridge':trip.boating?'River Thames':`Postcards   ${trip.goals.size} / 3`;
  }
  if(mode!=='play')return;
  if(trip.time-lastMap<(trip.take?.phase==='run'?.021:.054))return;
  lastMap=trip.time;map($('radar'));$('time').textContent=trip.showingTime;$('weatherIcon').textContent=(trip.crystal?['◒','☀','☁','☂']:['◒','☀','☾','ϟ','◐'])[trip.weather];
  $('district').textContent=trip.mode==='pier'?'Pier 07':trip.tag;$('subdistrict').textContent=(trip.crystal?'1851':trip.area?places[trip.area].code:trip.lost?'1630':trip.boating?'THAMES':trip.who.x>300?'SE1':'SW1')+'   /   MAP [M]';$('hints').hidden=hints<trip.time||!!trip.take&&trip.take.phase!=='find';
  $('leapHint').hidden=$('jumpPad').hidden=!canJump(trip);
  $('notify').hidden=trip.time>toast||!$('notify').textContent;
  let ready=trip.ready();$('interact').hidden=!ready;$('interact').lastChild.textContent=ready;
  $('field').classList.toggle('guide',trip.crystal);
  if(!trip.crystal){$('field').hidden=!trip.lost;$('field').textContent=`Field book   ${trip.found.size}/4`;$('field').title='Field book · H'}
  $('fastPad').textContent=trip.boating?'Go':trip.passage?'Exit':'Run';
  $('shopping').hidden=trip.area!=='oxford'||!world.away.presents?.length;
  if(!$('shopping').hidden){
   const g=trip.shopping;
   $('listCount').textContent=`Christmas list  ·  ${trip.gifts.size}/${world.away.presents.length}`;
   const angle=g?angles(Math.atan2(g.x-trip.who.x,trip.who.z-g.z),trip.yaw):0;
   const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(8+Math.round(4*angle/Math.PI))%8];
   $('gift').textContent=g?`${arrow} ${g.store} · ${Math.round(g.distance)} m`:'All gifts collected ✓';
  }
  $('route').hidden=!trip.missionActive;$('bearing').hidden=true;
  caperUI(trip);driveUI(trip);hotUI(trip);cityUI(trip);
  $('brand').disabled=!modern(trip);$('hud').classList.toggle('posing',trip.who.poseAge!=null);
  if(trip.crystal)guideHUD(trip);else $('hud').classList.remove('studying');
  if(!$('route').hidden){let g=trip.waypoint,v=trip.current;let dist=g?Math.hypot(g[0]-v.x,g[1]-v.z):0;
    let err=g?angles(Math.atan2(g[0]-v.x,v.z-g[1]),trip.yaw):0;
    if(g&&trip.boating){
     const point=new Vector3(g[0],-6.93,g[1]).project(world.camera);
     $('bearing').hidden=point.z<1&&point.z>0&&Math.abs(point.x)<.82&&Math.abs(point.y)<.87;
     $('bearing').style.setProperty('--turn',err+'rad');
    }
    $('mission').textContent=trip.playback?'REPLAY  /  THE LAST BOAT':trip.haul?`NIGHT RUN  /  £${trip.haul.cash.toLocaleString('en-GB')}`:'03 / THE LAST BOAT';$('replay').hidden=!trip.canReplay;const remaining=Math.max(0,trip.limit-trip.mission);
    $('route').classList.toggle('urgent',remaining<=10&&trip.mode==='run');
    $('target').textContent=trip.mode==='run'?`${trip.intro<trip.boardFrom?.end?'Casting off':trip.gate===8?'Reach the ferry':`Gate ${trip.gate+1}/${course.length-1}`} · ${remaining.toFixed(1)} s`:trip.mode==='finish'?`${trip.newRecord?'New best':'Delivered'} · ${trip.mission.toFixed(1)} s`:trip.mode==='miss'?'Missed the ferry':trip.atPier?`Board RIB 07 · ${remaining.toFixed(1)} s`:trip.haul?'Meet the courier':'Collect the film';
    $('direction').textContent=trip.playback&&trip.mode==='finish'?'Delivery complete':trip.mode==='run'&&trip.intro<trip.boardFrom?.end?'Get ready · through the lights':trip.mode==='finish'&&trip.haul?'Package delivered':  ['finish','miss'].includes(trip.mode)?(trip.best?'Best '+trip.best.toFixed(1)+' s  ·  ':'')+'Retry [R]':(Math.abs(err)<.222?'↑ Ahead':Math.abs(err)>2.56?'↶ Turn back':err>0?'→ Right':'← Left')+' · '+Math.round(dist)+' m'+(trip.boating?'   /   '+Math.round(Math.abs(trip.launch.speed)*1.944)+' kn':'');
  }
 };
 state('home');return Object.assign(ui,{panel,play,close,state,getMode:()=>mode});
}
