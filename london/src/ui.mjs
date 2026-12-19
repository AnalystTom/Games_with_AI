import {course,angles} from './sim.mjs';
import {clamp} from './city.mjs';
import {sources} from './export.mjs';
import {Soundscape} from './sound.mjs';
import {Vector3} from 'three';
import {notes} from './tideRide.mjs';
import {places} from './walks.mjs';
import {subject,expose,contactSheet,destinations,streetPlan} from './album.mjs';
const $=id=>document.getElementById(id),click=(id,f)=>$(id).onclick=f;
const line=(text,body,num,attr)=>`<button class="line" ${attr}><i>${num}</i><strong>${text}${body?`<small>${body}</small>`:''}</strong><span>↗</span></button>`;
function bind(root,attr,fn){root.querySelectorAll('['+attr+']').forEach(b=>b.onclick=()=>fn(b.getAttribute(attr)))}
function url(data,name,type){const a=document.createElement('a');const u=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.href=u;a.click();setTimeout(()=>URL.revokeObjectURL(u),14000);}
const formatN=i=>('0'+i).slice(-2);
// Keep the optional postcard hunt in session; never request a photo upload or location.
const cards=[['Clock tower',0,54.9,29,0,294],['London Eye',323,63,-283,5,424],['Westminster Abbey',-182,31,159,7,143]];
function postcard(world){
 const {trip,camera}=world;if(trip.lost||trip.boating)return null;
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
  if(stop!==trip.area){stop=trip.area;plan=stop?streetPlan(world.away):null}
  const k=atlas?(plan?.k??(trip.lost?1.53:.716)):plan?3.58:trip.boating?.77:trip.lost?2.45:1.263;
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
   if(atlas){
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
 const {trip}=world,screen=$('screen'),page=$('page'),map=cartography(world,i=>{trip.go(i);play()});let mode='home',from='home',soundOn=false,toast=0,lastMap=-100,hints=0,filmUrl=null,tab='world';
 const ui={auto:true,paused:false,locked:false};
 const mix=new Soundscape(world);let hasAudio=false,activated=false;trip.onAction=name=>mix.action(name);
 function sound(set){
  if(hasAudio===set)return;hasAudio=set;
  $('audio').style.color=set?'var(--acid)':'';$('audio').setAttribute('aria-pressed',String(set));
  mix.enable(set).then(ok=>{if(set&&!ok&&hasAudio){hasAudio=soundOn=false;$('audio').style.color=''}});
 }
 window.addEventListener('pagehide',ev=>{if(!ev.persisted)mix.dispose()});
 function clearFilm(){if(filmUrl){URL.revokeObjectURL(filmUrl);filmUrl=null}}
 function state(m){
  mode=m;document.body.dataset.mode=mode;$('home').hidden=m!=='home';$('hud').hidden=m!=='play';$('modal').hidden=m!=='menu';$('cameraHUD').hidden=m!=='photo';ui.paused=m==='menu';
  if(m!=='menu')clearFilm();trip.stop();if(m!=='play'&&document.pointerLockElement)document.exitPointerLock();
  if(m==='play'){screen.focus({preventScroll:true});lastMap=-100;if(!activated)soundOn=true;sound(soundOn);if(!activated&&soundOn)mix.action('start');activated=true;}
  if(m==='home')sound(false);
 }
 function play(){state('play');hints=trip.time+13.5}
 function start(){play()}
 function close(){state(from==='home'?'home':'play')}
 function message(text){$('notify').textContent=text;$('notify').hidden=false;toast=trip.time+2.6}
 function soundChange(){activated=true;soundOn=!soundOn;sound(soundOn);if(soundOn)mix.action('bell')}
 trip.onMessage=message;
 function photo(){trip.togglePhoto();state(trip.photo?'photo':'play');$('zoom').textContent='1×';$('flip').hidden=trip.riding||trip.boating||!!trip.passage;$('flip').textContent='Selfie';$('focusHint').textContent='';$('camInfo').textContent=`${trip.tag}   /   ${trip.showingTime}`;}
 function flip(){trip.flip();$('zoom').textContent='1×';$('flip').textContent=trip.selfie?'Street':'Selfie'}
 function take(){
  world.render(0,true);trip.onAction('shutter');const name=postcard(world);
  if(name&&trip.area){
   expose(trip,screen,name);
   $('camInfo').textContent=`${name}  /  ${trip.stamps.size===4?'Four walks complete · Save print in Four walks':trip.stamps.size+' of 4'}`;
  }else if(name){trip.goals.add(name);$('camInfo').textContent=`${name}  /  ${trip.goals.size===3?'Set complete':trip.goals.size+' of 3'}`;}
  const tag=name||trip.tag;screen.toBlob(blob=>{if(blob)url(blob,'GTS7 London - '+tag+'.jpg','image/jpeg')},'image/jpeg',.957);
  $('cameraHUD').animate([{background:'#fff9'},{background:'transparent'}],280);
 }
 function showFilms(id){
  const labels={'10m':'10 minutes','1h':'1 hour','6h':'6 hours','24h':'24 hours'};
  const ids=Object.keys(pack.clips);id=id||ids.at(-1);const clip=pack.clips[id];
  page.innerHTML=`<h1>Build diary</h1><p>Four stages, one opening shot. Each clip was filmed inside its own saved build. Greyed-out films have not been captured yet.</p><div class="videos">${Object.keys(labels).map(k=>`<button data-clip="${k}" class="glass ${id===k?'selected':''}" ${ids.includes(k)?'':'disabled'}>${labels[k]}</button>`).join('')}</div>`;
  if(!clip){page.innerHTML+='<p>Footage is being prepared.</p>';return}
  page.innerHTML+=`<video id="film" preload="auto" autoplay muted controls playsinline loop></video><p>${clip.caption} · ${clip.seconds} s · ${clip.sound?'Stereo · unmute to listen':'Silent'}<br>Saved ${new Date(clip.at).toISOString().slice(0,19).replace('T',' ')} UTC${clip.lateSeconds>60?' · captured '+Math.round(clip.lateSeconds/60)+' min late':''}.</p><button class="primary" id="saveFilm">Save MP4 ↓</button><p><br>Snapshot SHA-256: ${clip.sha256.slice(0,16)}…<br>Download the HTML and open it in Chrome for file export if the preview blocks downloads.</p>`;
  clearFilm();const film=raw(clip.film);filmUrl=URL.createObjectURL(new Blob([film],{type:'video/mp4'}));$('film').src=filmUrl;
  click('saveFilm',()=>url(film,'GTS7-London-'+id+'.mp4','video/mp4'));bind(page,'data-clip',showFilms);
 }
 function connectWalks(){
  bind(page,'data-travel',key=>{trip.chapter(key);play()});
  if($('printWalks'))click('printWalks',()=>contactSheet(trip.stamps,url));
  if($('otherWalks'))click('otherWalks',()=>panel('walks'));
 }
 function panel(next){
  if(mode!=='menu')from=mode;
  clearFilm();state('menu');tab=next;page.scrollTop=0;
  for(const el of document.querySelectorAll('[data-tab]'))el.classList.toggle('active',el.dataset.tab===(tab==='walks'?'map':tab));
  if(tab==='walks'){
   page.innerHTML=`<h1>Four walks in London</h1>`+destinations(world,pack)+
    `<div class="albumCopy"><strong>Photo album · ${trip.stamps.size} / 4</strong><button id="printWalks" class="tileLink" ${trip.stamps.size===4?'':'disabled'}>Save print ↓</button></div>`+
    `<p>Frame a landmark on each walk with the camera. When its name appears, take a photo. Collect all four to save a print of your own shots.</p>`+
    line('Return to Westminster','Westminster Bridge, Parliament Square and the South Bank.','SW1','data-travel="free"');
   connectWalks();
  }else if(tab==='world'){
   page.innerHTML=`<h1>Choose a chapter</h1>`+line('Four walks in London','Oxford Street at Christmas, King’s Cross, Old Street and Primrose Hill.','✦','id="otherWalks"')+line('Westminster after rain','Today · Parliament Square to the London Eye. Walk, ride or photograph the city.','01','data-mode="free"')+line('Lost London','1630 · Explore Bridge Row, then board a wherry to ride the rapids.','02','data-mode="lost" '+(world.artists.buildLost?'':'disabled'))+line('The last boat','South Bank · Take the reel down the pier. Race the 21:00 ferry.','03','data-mode="pier" '+(world.artists.buildBoats?'':'disabled'))+`<br><button id="resume" class="primary">${from==='home'?'Walk London':'Resume'} ↗</button>`;
   connectWalks();bind(page,'data-mode',m=>{trip.chapter(m);play()});click('resume',play);
  }else if(tab==='notes'){
   page.innerHTML=`<h1>London, c. 1630</h1><p>Walk through the three landmarks and ride a wherry under the arches to fill this field book. ${trip.found.size} / 4 visited.</p><button class="primary" id="returnWalk">Return ↗</button>`+
   notes.map((a,i)=>`<article class="leaf"><h2>${trip.found.has(i)?'✓ ':''}${a.name}</h2><b>Evidence</b><p>${a.evidence}</p><b>Interpretation</b><p>${a.guess}</p><button class="tileLink" data-note="${i}">${a.ride?'Ride the tide':'Visit on foot'} ↗</button></article>`).join('')+
   '<h2>Across the centuries</h2><p>In 1630, a wherry could take you across the Thames at Westminster. The first Westminster Bridge would not open until 1750.</p><h2>Reading the evidence</h2><p>Based on engravings, paintings and published accounts, not a property survey. No archive image is used as a texture.</p><button class="tileLink" id="sourcesBtn">View historical sources</button><pre id="chronicle" hidden></pre>';
   $('chronicle').textContent=pack.lost;click('sourcesBtn',()=>{$('chronicle').hidden=!$('chronicle').hidden});click('returnWalk',close);
   bind(page,'data-note',n=>{const note=notes[n];if(note.ride){trip.go(9);trip.action()}else trip.go(note.view);play()});
  }else if(tab==='map'){
   page.innerHTML=`<div class="walkHead"><h1>${trip.area?trip.tag:trip.lost?'The old bridge':'Across the Thames'}</h1><button id="otherWalks">Four walks ↗</button></div><canvas id="atlas" width="984" height="584" aria-label="Map of numbered viewpoints"></canvas><p>Choose a numbered viewpoint to travel there.</p>`+trip.views.map((p,i)=>line(p.name,null,formatN(i+1),`data-jump="${i}"`)).join('')+`<h2>Compare with today</h2><p>${trip.geo.map(v=>v.toFixed(6)).join(', ')} · ${Math.round(trip.compass)%360}°</p><a href="${trip.maps}" target="_blank" rel="noopener noreferrer" class="tileLink">Google Street View ↗</a><a class="tileLink" href="https://www.google.com/maps/search/?api=1&query=${trip.geo.join('%2C')}" target="_blank" rel="noopener noreferrer">Google Maps ↗</a><p>Opens Google Maps at the nearest available panorama. If links are blocked by the preview, copy this URL:</p><input readonly value="${trip.maps}"><p>The local 3D map uses OpenStreetMap survey data. No Google imagery or tiles are stored in the game.</p>`;
   const atlas=$('atlas');map(atlas,true);
   if(trip.lost){atlas.insertAdjacentHTML('afterend','<button class="tileLink" id="notesBtn">Evidence & interpretation ↗</button>');click('notesBtn',()=>panel('notes'))}
   if(trip.area){
    const card=world.away.art.postcard;
    const gifts=world.away.presents||[];
    const errands=gifts.length?`<h2>Christmas list · ${trip.gifts.size}/${gifts.length}</h2><p>Find the gold diamonds. Collect each gift with E or tap the prompt outside the shop.</p>`+gifts.map(v=>`<div class="giftRow"><b>${trip.gifts.has(v.name)?'✓':'◆'}</b>${v.name}<small>${v.store}</small></div>`).join(''):'';
    atlas.insertAdjacentHTML('afterend',`<p>${places[trip.area].copy} The dotted line marks a suggested walk.</p>${errands}<h2>${trip.stamps.has(trip.area)?'✓ ':''}Photograph: ${card.name}</h2><p>Use P or the camera button to save your view. Open Four walks to see your progress.</p>`);
   }
   connectWalks();
   if(!trip.lost&&!trip.area)atlas.insertAdjacentHTML('afterend',`<h2>Make three postcards · ${trip.goals.size}/3</h2><p>Frame the clock tower, the Eye and the Abbey. Use P for the camera and save a shot. Selfies count too.</p>`+cards.map(([name,x,y,z,id])=>`<button class="tileLink" data-jump="${id}">${trip.goals.has(name)?'✓ ':''}${name}</button>`).join(''));
   bind(page,'data-jump',v=>{trip.go(+v);play()});page.querySelector('input').onclick=e=>e.target.select();
  }else if(tab==='films')showFilms();
  else if(tab==='prompt'){
    page.innerHTML=pack.gameOnly?'<h1>GTS7 London</h1><p>The game and its editable project work offline. Save the source to change the city and rebuild it.</p><button id="project" class="tileLink">Source project ↓</button><pre id="director"></pre>':'<h1>Build another chapter</h1><button class="tileLink" id="copy">Copy prompt</button><button class="tileLink" id="save">Save Markdown ↓</button><button id="project" class="tileLink">Source project ↓</button><br><button id="review" class="tileLink">Read the critique</button><pre id="director"></pre>';
    $('project').hidden=!pack.sources;click('project',async()=>{const archive=await sources(pack,raw);if(archive)url(archive,'GTS7-London-source.zip','application/zip')});
    if(pack.gameOnly){$('director').textContent=pack.readme;return}
    let reviewing=false;click('review',()=>{reviewing=!reviewing;$('director').textContent=reviewing?pack.review:pack.prompt;$('review').textContent=reviewing?'Read the prompt':'Read the critique'});
    $('director').textContent=pack.prompt;click('copy',async()=>{try{await navigator.clipboard.writeText(pack.prompt);$('copy').textContent='Copied'}catch{const r=document.createRange();r.selectNodeContents($('director'));getSelection().removeAllRanges();getSelection().addRange(r);$('copy').textContent='Selected · copy to keep'}});click('save',()=>url(pack.prompt,'GTS7-London.md','text/markdown'));
  }else{
    page.innerHTML=`<h1>Controls &amp; settings</h1><p>WASD or arrows to walk. Hold Shift to run. Drag to look or double-click to capture the pointer. V toggles first and third person. M opens the local map. L opens Four walks. T changes weather. N toggles sound. Esc opens the menu.</p><p>On a touch screen, use the left stick and drag on the right. Tap the view button to change perspective.</p><p><b>Four walks</b> · Visit King’s Cross, Old Street, Primrose Hill and Christmas on Oxford Street. Follow the gold diamonds at the shops. Press E to collect a gift. Photograph all four landmarks to make a print.</p><p><b>Westminster</b> · E boards or leaves a bus by the main road. P opens the camera, V flips the lens and Enter takes a postcard.</p><p><b>Lost London</b> · H opens the field book. E visits the landing, boards a wherry or takes you back to the street.</p><p><b>The last boat</b> · E takes the reel, then boards the launch at the bottom of the ramp. W or Go accelerates, A/D steer and S slows. Deliver in 48 seconds. R retries.</p><button class="tileLink" id="quality">Quality · ${ui.auto?'Auto':'High'}</button><button class="tileLink" id="setAudio">Audio · ${soundOn?'On':'Off'}</button><button class="tileLink" id="setSky">${trip.light}</button><button class="tileLink" id="reduce">Flashes · ${world.reduced?'Off':'On'}</button><h2>About the city</h2><p>Original, unofficial exploration game. About ${world.ctx.stats.buildings.toLocaleString('en-GB')} surrounding building footprints plus hand-modelled landmarks. The Thames walk, four other neighbourhoods and the historic bridge are separate playable areas. Choose a destination to change areas; the streets between them are not modelled. Heights without survey tags, elevations, street details, traffic and weather are interpretations.</p><p>Geometry © <a target="_blank" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank">ODbL 1.0</a>. London extract via Geofabrik, 17 December 2026; coordinates in projected metres. Current panoramas open separately on Google Maps. CC0 environments and material sources by Poly Haven. Three.js, MIT. Fonts: Anton, Manrope and DM Mono, OFL 1.1.</p><button class="tileLink" id="survey">Survey data ↓</button><button class="tileLink" id="license">Credits &amp; licences</button><pre id="legal" hidden></pre>`;
    click('quality',()=>{ui.auto=!ui.auto;world.resize(1);panel('help')});click('setAudio',()=>{soundChange();panel('help')});click('reduce',()=>{world.reduced=!world.reduced;panel('help')});click('setSky',()=>{trip.changeWeather();world.render(0,true);panel('help')});
    click('survey',()=>url(JSON.stringify(world.data),'London-ODbL.json','application/json'));$('legal').textContent=pack.readme+'\n'+pack.lost+'\n'+Object.values(pack.credits).join('\n\n');click('license',()=>{$('legal').hidden=!$('legal').hidden});
  }
 }
 function interact(){trip.action();lastMap=-100}
 const events={enter:start,tripsBtn:()=>panel('walks'),shopping:()=>panel('map'),field:()=>panel('notes'),menuBtn:()=>panel('world'),chapters:()=>panel('world'),mapBtn:()=>panel('map'),filmsBtn:()=>panel('films'),promptBtn:()=>panel('prompt'),aboutBtn:()=>panel('help'),homeBtn:()=>{trip.chapter('free');state('home')},light:()=>trip.changeWeather(),audio:soundChange,snap:photo,exitCamera:photo,capture:take,flip,zoom:()=>{trip.zoom=trip.zoom===1?1.6:trip.zoom===1.6?2.6:1;$('zoom').textContent=trip.zoom+'×'},interact,camPad:()=>trip.switch(),close};
 for(let [id,f] of Object.entries(events))click(id,f);bind($('tabs'),'data-tab',panel);$('modal').onclick=e=>{if(e.target===$('modal'))close()};
 document.addEventListener('keydown',e=>{
  const c=e.code;if(e.metaKey||e.ctrlKey||e.altKey||e.target.tagName==='INPUT')return;
  if(c==='Escape'){if(!e.repeat)mode==='menu'?close():mode==='photo'?photo():panel('world');return}
  if(c==='Space'||c.startsWith('Arrow'))e.preventDefault();
  if(mode==='menu')return;
  if(mode==='home'&&(c==='Enter'||c==='Space'||['KeyW','KeyA','KeyS','KeyD'].includes(c)))start();
  if(mode==='photo'){if(!e.repeat){if(c==='Space'||c==='Enter')take();if(c==='KeyV')flip();if(c==='KeyP')photo();if(c==='KeyL'){photo();panel('walks')}}return}
  trip.keys.add(c);if(e.repeat)return;
  if(c==='KeyV'||c==='KeyC')trip.switch();else if(c==='KeyM')panel('map');else if(c==='KeyL')panel('walks');else if(c==='KeyP')photo();else if(c==='KeyT')trip.changeWeather();else if(c==='KeyE')interact();else if(c==='KeyN')soundChange();else if(c==='KeyH'&&trip.lost)panel('notes');else if(c==='KeyR'&&trip.missionActive)trip.chapter('pier');else if(/^Digit[1-8]$/.test(c)){trip.go(+c.at(-1)-1);play()}
 });
 window.addEventListener('keyup',e=>trip.keys.delete(e.code));window.addEventListener('blur',()=>trip.stop());
 let drag;screen.onpointerdown=e=>{if(mode==='menu')return;if(mode==='home')start();screen.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId}};
 screen.onpointermove=e=>{if(!drag||e.pointerId!==drag.id||document.pointerLockElement)return;const k=e.pointerType==='touch'?.0056:.00342;trip.look((e.clientX-drag.x)*k,(drag.y-e.clientY)*k);drag.x=e.clientX;drag.y=e.clientY};screen.onlostpointercapture=()=>drag=null;
 screen.ondblclick=()=>{if(mode==='play')try{screen.requestPointerLock?.()?.catch(()=>message('Drag to look around'))}catch{}};
 document.addEventListener('mousemove',e=>{if(document.pointerLockElement===screen&&mode==='play')trip.look(e.movementX*.0023,-e.movementY*.0023)});
 screen.onwheel=e=>{if(mode==='photo'){trip.zoom=clamp(trip.zoom-e.deltaY*.001,1,3.4);$('zoom').textContent=trip.zoom.toFixed(1)+'×'}};
 let stick=$('thumb');function steer(e){let b=stick.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*2-1,y=(e.clientY-b.top)/b.height*2-1,l=Math.max(1,Math.hypot(x,y));trip.stick=[x/l,y/l];stick.firstChild.style.transform=`translate(${x/l*74}%,${y/l*74}%)`}
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)};stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)};stick.onlostpointercapture=()=>{trip.stick=[0,0];stick.firstChild.style.transform=''};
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
   $('focusHint').textContent=c?(done?'✓  ':'◇  ')+c:trip.area?`Find: ${world.away.art.postcard.name}`:trip.lost?'1630  /  Old London Bridge':trip.boating?'River Thames':`Postcards   ${trip.goals.size} / 3`;
  }
  if(mode!=='play')return;
  if(trip.time-lastMap<.054)return;
  lastMap=trip.time;map($('radar'));$('time').textContent=trip.showingTime;$('weatherIcon').textContent=['◒','☀','☾','ϟ'][trip.weather];
  $('district').textContent=trip.mode==='pier'?'Pier 07':trip.tag;$('subdistrict').textContent=(trip.area?places[trip.area].code:trip.lost?'1630':trip.boating?'THAMES':trip.who.x>300?'SE1':'SW1')+'   /   MAP [M]';$('hints').hidden=hints<trip.time;
  $('notify').hidden=trip.time>toast||!$('notify').textContent;
  let ready=trip.ready();$('interact').hidden=!ready;$('interact').lastChild.textContent=ready;
  $('field').hidden=!trip.lost;$('field').textContent=`Field book   ${trip.found.size}/4`;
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
  if(!$('route').hidden){let g=trip.waypoint,v=trip.current;let dist=g?Math.hypot(g[0]-v.x,g[1]-v.z):0;
    let err=g?angles(Math.atan2(g[0]-v.x,v.z-g[1]),trip.yaw):0;
    if(g&&trip.boating){
     const point=new Vector3(g[0],-6.93,g[1]).project(world.camera);
     $('bearing').hidden=point.z<1&&point.z>0&&Math.abs(point.x)<.82&&Math.abs(point.y)<.87;
     $('bearing').style.setProperty('--turn',err+'rad');
    }
    $('mission').textContent='03 / THE LAST BOAT';const remaining=Math.max(0,trip.limit-trip.mission);
    $('route').classList.toggle('urgent',remaining<=10&&trip.mode==='run');
    $('target').textContent=trip.mode==='run'?`${trip.gate===8?'Reach the ferry':`Gate ${trip.gate+1}/${course.length}`} · ${remaining.toFixed(1)} s`:trip.mode==='finish'?`${trip.newRecord?'New best':'Delivered'} · ${trip.mission.toFixed(1)} s`:trip.mode==='miss'?'Missed the ferry':trip.atPier?`Board RIB 07 · ${remaining.toFixed(1)} s`:'Collect the film';
    $('direction').textContent=['finish','miss'].includes(trip.mode)?(trip.best?'Best '+trip.best.toFixed(1)+' s  ·  ':'')+'Retry [R]':(Math.abs(err)<.222?'↑ Ahead':Math.abs(err)>2.56?'↶ Turn back':err>0?'→ Right':'← Left')+' · '+Math.round(dist)+' m'+(trip.boating?'   /   '+Math.round(Math.abs(trip.launch.speed)*1.944)+' kn':'');
  }
 };
 state('home');return Object.assign(ui,{panel,play,close,state,getMode:()=>mode});
}
