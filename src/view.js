// The visitor's hands. The controls are ordinary accessible HTML so the
// paintings can be visited by touch, keyboard or mouse without a login.
const drawings=[
 '<path d="M24 2v5m-2 0h4M14 16c5-2 9-5 10-9 1 4 5 7 10 9M11 14q1 4 13 4t13-4M17 18v4M31 18v4M23 19v3m3-3v3M8 22q4 4 16 4t16-4m-29 2 6-2h14l6 2M15 26v5m18-5v5m-12-5v4m6-4v4M5 30q4 5 19 5t19-5M8 32l7-2h18l7 2m-27 3v6m22-6v6m-14 0v-5h6v5M8 42h32"/>',
 '<path d="M3 32c8-3 11-13 21-13s13 10 21 13M5 36h7a12 12 0 0 1 24 0h7M4 27c8-3 11-14 20-14s12 11 20 14M6 23v7m5-12v8m6-13v8m7-11v9m7-6v8m6-3v8m5-3v7M3 40h13m16 0h13M20 38h8"/>',
 '<path d="M5 17q8 0 13-9 5 9 13 9M4 15l1 4h26l1-4M8 20v6m20-6v5m-15-4v5m5-5v5m5-5v5M2 24l3 4h23M6 29v11m5-11v10m6-10v11m5-11v10M2 40h23M33 17l9 6h3M40 24v3"/><circle cx="34" cy="33" r="9"/><circle cx="34" cy="33" r="1.8"/><path d="M34 24v7m0 4v7m-9-9h7m4 0h7m-15-6 5 5m2 2 5 5m-12 0 5-5m2-2 5-5"/>',
 '<path d="M3 14q2 4 8 2c6-2 7-6 13-6s8 5 13 6q6 2 8-2M4 18q3 3 8 1c4-1 8-6 12-6s8 5 12 6q5 2 8-1M6 20v18h14a10 10 0 1 1 8 0h14V20M3 39h12m18 0h12M20 42h8M17 37a12.5 12.5 0 1 1 14 0"/><path d="m10 24 1.8 2-1.8 2-1.8-2Zm28 0 1.8 2-1.8 2-1.8-2Z"/>',
 '<circle cx="24" cy="21" r="14"/><ellipse cx="24" cy="21" rx="8" ry="14" transform="rotate(28 24 21)"/><ellipse cx="24" cy="21" rx="18" ry="5.5" transform="rotate(17 24 21)"/><path d="M24 2v5m0 28v5M10 25v12h28v-9M8 41h32M21 21h6m-3-3v6"/>'
];
const symbols=[
 '<path d="M14 12c-7-4-2-11 1-10 3 1 4 4 2 9 6-7 12-2 10 1-1 3-4 4-8 3 8 3 4 11 0 9-3-1-4-5-4-7-1 8-8 10-9 5-1-3 1-6 6-7-8 1-13-6-7-8 3-1 6 2 9 5Z"/><circle cx="15" cy="14" r="2"/>',
 '<path d="M5 24c4-7 10-7 17-17M8 21C1 8 14 9 24 3c0 14-5 22-16 18ZM12 17l-1-4m4 2 4 .5"/>',
 '<path d="M14 27V12m0 11L4 20l2-2-4-6 6 1 1-2 3 4L10 8l2 1 2-7 2 7 2-1-2 7 3-4 1 2 6-1-4 6 2 2-10 3Z"/>',
 '<path d="M14 2v24M4 8l20 12M4 20 24 8M10 5l4 3 4-3m-8 18 4-3 4 3M4 12l5-1-1-5m12 16-1-5 5-1m-20 0 5 1-1 5M20 6l-1 5 5 1"/>'
];
const seasons=['Spring','Summer','Autumn','Winter'];
const stories=[
 'Touch the pagoda to swing its bronze bell. Turn on sound to hear it carry across the lake.',
 'Touch the bridge or the skiff to send the boat through the arch. Touch it again to bring it back.',
 'Touch the mill to speed up the wheel, stir the water and light the tea room.',
 'Touch the moon gate to send a cloud of butterflies up through the opening.',
 'Touch the armillary sphere to spin its bronze rings and send lanterns into the night.'
];
const tips=['Tap the pagoda to ring its bell','Tap the bridge to send the boat through','Tap the mill to turn its wheel','Tap the gate to release butterflies','Tap the sphere to turn the sky'];
const covers=/*FALLBACK*/[];
let tabButtons=[],pointers=new Map(),lastTap=null,idleTimer,tipTimer,noticeTimer,hasGL=false,requested=0,requestedBook=PLANS;
const bdy=document.body,help=$('help'),photo=$('photo'),distance=(p,q)=>hypot(p.x-q.x,p.y-q.y);
function setChapter(){
 const g=PLANS[mode];bdy.classList.toggle('shore',!!g.shore);
 $('english').textContent=g.title;$('han').textContent=g.han||'';
 $('region').textContent=g.shore||'';$('plate').textContent=romanNumerals[mode];
 $('help-region').textContent=g.shore?'Five Shores · '+g.shore:'山水五境';
 if(g.shore)$('help-region').removeAttribute('lang');else $('help-region').lang='zh-Hans';
 $('help-title').textContent=g.title;$('perform').textContent=g.shore?featureLabels[mode]:g.action;
 $('shoal-label').textContent=g.shore?'Call the fish':'Call the koi';
 if(!still&&location.hash!==`#${g.name}`){try{history.replaceState(null,'','#'+g.name)}catch{try{location.hash=g.name}catch{}}}
 $('intro').textContent=hasGL?(g.story||stories[mode]):'You are seeing still views. Open in a browser with WebGL 2 to turn the islands and explore them.';
 document.title=g.title+' · '+(g.shore?'Five Shores':'Five Gardens on Water');
 $('still').alt=g.title+(g.shore?' · '+g.shore:'');paintTabs();
 if(hasGL)paintBower(true);
}
function updateSeasonControls(){
 $('season-name').textContent=seasons[season];$('season-icon').innerHTML=`<svg viewBox="0 0 28 28">${symbols[season]}</svg>`;
 $('season').setAttribute('aria-label',seasons[season]+' · Change to '+seasons[(season+1)%4]);
}
function notify(s,time=2100){
 clearTimeout(noticeTimer);$('note').textContent=s;$('note').classList.add('on');noticeTimer=setTimeout(()=>$('note').classList.remove('on'),time);
}
function hint(first=false){
 dismissHint();if(!hasGL)return;
 $('prompt').textContent=(first?'Drag to turn  ·  ':'')+(PLANS[mode].tip||tips[mode]);
 $('prompt').classList.add('on');tipTimer=setTimeout(dismissHint,first?6100:3900);
}
function dismissHint(){clearTimeout(tipTimer);$('prompt').classList.remove('on')}
function wake(){
 clearTimeout(idleTimer);bdy.classList.remove('calm');bdy.classList.add('awake');
 idleTimer=setTimeout(()=>{if(!pointers.size){bdy.classList.add('calm');bdy.classList.remove('awake')}},5400);
}
function refresh(seconds=.7){dirtyView=3;until=max(until,clock+seconds);wake()}
function toggleClean(){
 bdy.classList.toggle('clean');wake();dismissHint();if(bdy.classList.contains('clean'))$('restore').focus({preventScroll:true});else canvas.focus({preventScroll:true});
}
function stillView(id){
 mode=id;hasGL=false;bdy.classList.add('static');$('still').hidden=false;$('noGL').hidden=false;
 const src=covers[bookIndex(PLANS,id)];if(src)$('still').src=src;setChapter();
}
function chapter(id,book=requestedBook){
 id=(id+5)%5;requested=id;requestedBook=book;
 if(activeChange)return;
 if(id===mode&&PLANS===book){if(hasGL){centerView();refresh();hint()}return}
 activeChange=true;dismissHint();bdy.classList.add('changing');pointers.clear();
 setTimeout(()=>{
   const next=requested;PLANS=requestedBook;lastTap=null;
   try{
    if(hasGL){install(next);draw(0,true)}else stillView(next);
   }catch(err){console.error(err);stillView(next)}
   if(!muted){if(PLANS===SHORES)shoreNote(next,7,.64);else pluck([220,196,164.81,246.94,130.81][next],.71)}
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
     bdy.classList.remove('changing');was=performance.now();activeChange=false;
     refresh(.1);hint();if(requested!==mode||requestedBook!==PLANS)chapter(requested);
   }));
 },reduced?1:342);
}
function changeSeason(){
 if(!hasGL||activeChange)return;
 dismissHint();chooseSeason((season+1)%4,reduced&&paused);if(reduced&&paused)setPalette();paintBower();
 if(!muted)pluck([293.66,392,329.63,261.63][season],.73);
 refresh(5.98);
}
function runFeature(hit){
 const g=garden,p=hit||g.at;
 dismissHint();actionAt=clock;life.flight=clock;
 if(g.shore){touchShore(p);return}
 glowOn=!glowOn;
 if(mode===1){g.sailing=1-g.sailing;ripple(0,0,.62);glowOn=false}
 else if(mode===0){scatter([.815,2.08,-.14],35,3);ripple(1.53,3,.51)}
 else if(mode===2){scatter([2.548,.427,1.645],23,0);ripple(2.51,1.809,1.21)}
 else if(mode===3){scatter([0,1.45,.302],84,1);ripple(.227,2.426,.65)}
 else{scatter([-.845,4.044,-.399],77,3);ripple(1.136,2.852,.74)}
 sing();refresh(mode===4?12.6:7.22);
}
const ray=new T.Raycaster(),surfacePlane=new T.Plane(new T.Vector3(0,1,0),0);
function pointRay(x,y){
 const m=new T.Vector2(x/width*2-1,1-y/height*2);
 ray.setFromCamera(m,camera);
 return ray.ray.intersectPlane(surfacePlane,new T.Vector3());
}
function distance2D(p,x,y){const a=vec(p).project(camera);return hypot((a.x+1)*width*.5-x,(1-a.y)*height*.5-y)}
function hitAt(x,y){
 const point=pointRay(x,y),hits=ray.intersectObjects(solids.children,false);
 const h=hits.find(k=>k.object.visible&&k.point.y>=-.018);
 if(!h)return {point};
 const kind=h.object.geometry.getAttribute('pigment').getW(h.face.a);
 return {p:h.point.toArray(),kind,tag:h.object.userData.tag,point};
}
function touchGarden(x,y){
 if(!hasGL||activeChange)return;
 const now=performance.now();
 if(lastTap&&now-lastTap.at<305&&distance(lastTap,{x,y})<21){
   centerView();refresh(.98);lastTap=null;return;
 }
 lastTap={at:now,x,y};
 const {p,point,kind:k,tag}=hitAt(x,y);
 const onGate=!garden.shore&&mode===3&&distance2D([0,1.899,.02],x,y)<1.102*U.focalPixels.value/camera.position.distanceTo(vec([0,1.899,.02]))/dpr;
 dismissHint();refresh(4.8);
 if(p){touched=clock;U.uTouch.value.set(...p,0)}
 if(onGate||['bell','boat','wheel','orbits','lantern','diya','wreath','barque','fountain'].includes(tag)){runFeature(p);return}
 if(!p&&garden.shore&&distance2D(garden.at,x,y)<.81*U.focalPixels.value/camera.position.distanceTo(vec(garden.at))/dpr){runFeature();return}
 if(!p){
   if(!point||abs(point.x)>70||abs(point.z)>70)return;
   food={x:point.x,z:point.z,t:clock};
   for(let j=0;j<3;j++)ripple(point.x,point.z,1.1-.154*j,j*.303);
   voice(545,.071,.018,.364,0,1333);voice(673,.048,.016,.316,.089,1217);return;
 }
 if(tag==='crane'){life.flight=clock;chirp();scatter(p,9,0);return}
 if([K.bark,K.twig,K.leaf,K.bloom,K.needle,K.willow,K.evergreen,K.birch,K.fan].includes(k)||(garden.shore&&k===K.flower&&p[1]>2)){ 
    scatter(p,62,k===K.bloom||season===0?1:0);changeSeason();return;
 }
 if(k===K.pad||k===K.lotus){
   openingAt=clock;ripple(p[0],p[2],.8);scatter(p,23,1);pluck(493.88,.44);pluck(659.26,.32,.117);return;
 }
 if([K.rock,K.turf,K.grass,K.reeds,K.flower].includes(k)){
    scatter(p,k===K.rock?43:25,season===0?1:0);
    if(p[1]<.456)ripple(p[0],p[2],.759);
    pluck([196,220,293.66,329.63,392][floor(rand()*5)],.45);return;
 }
 if(!garden.shore&&k===K.light&&mode!==4){
   glowOn=!glowOn;flashed=clock;scatter(p,21,3);pluck(440,.5);pluck(659.255,.35,.226);return;
 }
 runFeature(p);
}
function pauseToggle(){
 paused=!paused;
 if(paused)until=clock;else{reduced=false;until=clock+.05}
 $('pause').textContent=paused?'Resume motion':'Pause motion';wake();
}
function front(){
 if(!visited){goalAngle+=orbit;angle+=orbit;visited=true;orbit=0}
}
function setupInput(){
 let moving=false,lastRain=0,pinch;
 const getPoint=e=>({x:e.clientX,y:e.clientY});
 canvas.addEventListener('pointerdown',e=>{
  if(!hasGL||activeChange||e.button>1)return;
  wake();front();canvas.setPointerCapture(e.pointerId);
  let q=getPoint(e);pointers.set(e.pointerId,{...q,start:q});
  if(pointers.size===1)moving=false;
  else if(pointers.size===2){moving=true;let [a,b]=[...pointers.values()];pinch={r:distance(a,b),z:goalZoom}}
 });
 canvas.addEventListener('pointermove',e=>{
  if(!hasGL||activeChange)return;
  const x=e.clientX,y=e.clientY;lookX=x/width-.5;lookY=y/height-.5;
  if(pointers.has(e.pointerId)){
    let prev=pointers.get(e.pointerId),dx=x-prev.x,dy=y-prev.y;
    prev.x=x;prev.y=y;
    moving=moving||distance(prev,prev.start)>4;
    if(!moving)return;
    canvas.classList.add('moving');dismissHint();
    if(pointers.size===2&&pinch){let [a,b]=[...pointers.values()];goalZoom=clamp(pinch.z*distance(a,b)/max(1,pinch.r),.71,2.36)}
    else if(e.shiftKey||e.buttons===4){panToX=clamp(panToX-dx*.012/zoom,-3.7,3.7);panToY=clamp(panToY+dy*.012/zoom,-1.95,3.36)}
    else{goalAngle-=dx*4.94/max(491,width);goalPitch=clamp(goalPitch+dy*1.72/height,.219,1.17)}
    refresh(.89);
  }else{
    if(e.pointerType!=='mouse')return;
    const p=pointRay(x,y),near=p&&abs(p.x)<8&&abs(p.z)<7.5;
    let interactive=distance2D(garden.at,x,y)<.275*min(width,height);
    for(let tree of garden.trees)interactive||=distance2D(tree.slice(0,3),x,y)<min(width,height)*.193;
    canvas.classList.toggle('over',interactive);
    if(!interactive&&near&&!paused&&!reduced&&clock-lastRain>.36&&(abs(p.z)>3.22||abs(p.x)>5.94)){
      lastRain=clock;ripple(p.x,p.z,.23);
    }
  }
 });
 function release(e){
  const p=pointers.get(e.pointerId);if(!p)return;pointers.delete(e.pointerId);
  if(!pointers.size){canvas.classList.remove('moving');pinch=null;
    if(!moving&&e.type==='pointerup'&&distance(p.start,getPoint(e))<8)touchGarden(e.clientX,e.clientY);
    moving=false;wake();
  }
 }
 canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
 canvas.addEventListener('wheel',e=>{
   if(!hasGL||activeChange)return;
   e.preventDefault();front();dismissHint();
   let scale=e.deltaMode===1?18:1;
   goalZoom=clamp(goalZoom*exp(-e.deltaY*(e.ctrlKey?.0083:.00127)*scale),.712,2.36);
   if(goalZoom<1.03)panToX=panToY=0;refresh(.98);
 },{passive:false});
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||help.open||photo.open||$('library').open)return;
   const k=e.key.toLowerCase();
   if(k==='arrowleft'||k==='arrowright'){e.preventDefault();chapter(requested+(k==='arrowright'?1:-1))}
   else if(/^[1-5]$/.test(k))chapter(+k-1);
   else if(k==='h'||(k==='escape'&&bdy.classList.contains('clean')))toggleClean();
   else if(k==='m')soundToggle();
   else if(k==='b')openBook();
   else if(k==='?'||k==='g')help.showModal();
   else if(hasGL){
     if(k==='s')changeSeason();
     else if(k==='r'||k==='home'){centerView();refresh()}
     else if(k==='+'||k==='='||k==='-'){goalZoom=clamp(goalZoom*(k==='-'?.9:1.111),.712,2.36);refresh()}
     else if(k===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();pauseToggle()}
     else if(k==='enter'&&e.target.tagName!=='BUTTON'&&!activeChange)runFeature();
   }
 });
 setupBook();
 for(let i=0;i<5;i++){
  let b=document.createElement('button');
  b.onclick=()=>chapter(i);tabButtons.push(b);$('pages').insertBefore(b,$('next'));
 }
 $('next').onclick=()=>chapter(requested+1);$('prev').onclick=()=>chapter(requested-1);
 $('season').onclick=changeSeason;$('sound').onclick=soundToggle;$('hide').onclick=$('restore').onclick=toggleClean;
 $('camera').onclick=photograph;
 $('guide').onclick=()=>{dismissHint();help.showModal()};
 $('home').onclick=()=>{centerView();refresh();help.close()};$('pause').onclick=()=>{pauseToggle();help.close()};
 for(let d of [help,photo,$('library')]){
    d.querySelector('.close').onclick=()=>d.close();$('close-'+d.id).onclick=()=>d.close();
    d.addEventListener('click',e=>{
      if(e.target!==d)return;const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)d.close();
    });
    d.addEventListener('close',()=>{wake();if(d===photo)$('print').removeAttribute('src')});
 }
 window.addEventListener('resize',()=>{if(hasGL){fit();refresh(.28)}});
 window.addEventListener('pointermove',wake,{passive:true});window.addEventListener('focus',wake);document.addEventListener('visibilitychange',()=>{lakeSound();was=performance.now()});
}
function photograph(){
 if(!hasGL||activeChange||!bower)return;
 const res=document.createElement('canvas');
 try{
   hq=true;fit();res.width=canvas.width;res.height=canvas.height;
   const ctx=res.getContext('2d');draw(0,true);ctx.drawImage(canvas,0,0);
   ctx.drawImage(bower.el,-.028*res.width,-.056*res.height,1.056*res.width,1.056*res.height);
 }finally{hq=false;fit();draw(0,true)}
 const src=res.toDataURL('image/png');$('print').src=src;$('save').href=src;$('save').download=`${garden.name}-${seasons[season].toLowerCase()}.png`;
 $('photo-title').textContent=garden.title+' · '+seasons[season];photo.showModal();
}
function start(){
 const place=findGarden();PLANS=requestedBook=place?.book||SHORES;
 setupInput();requested=place?.id??clamp(floor(+params.get('id')||0),0,4);let id=requested;
 window.addEventListener('hashchange',()=>{const p=findGarden();if(p&&(p.id!==mode||p.book!==PLANS))chapter(p.id,p.book)});
 try{
   hasGL=initRenderer();
   if(hasGL){
     install(id);if(reduced){paused=true;$('pause').textContent='Resume motion'}
     draw(0,true);was=performance.now();if(!still)loop(was);
     canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frameID);stillView(mode)});
   }else stillView(id);
 }catch(e){console.error(e);stillView(id)}
 bdy.classList.add('ready');window.ready=true;wake();if(!still)setTimeout(()=>hint(true),679);
}
start();
