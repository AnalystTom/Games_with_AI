// Two paused video decoders, not a second set of rendered images. The first
// model takes ten seconds to fly the path that later cuts cover in 5.97 s.
// Match distance down that path, not the timecode or the last frame of a cut.
export function compareFilms(page,clips,raw,labels,current,back){
 const ids=Object.keys(clips),latest=ids.at(-1);
 const selected=[ids[0],current===ids[0]?latest:current];
 const choices=ids.map(id=>`<option value="${id}">${labels[id]}</option>`).join('');
 page.innerHTML=`<h1>Compare builds</h1>
 <div class="pair"><label>Earlier<select id="earlier">${choices}</select></label><span>→</span><label>Later<select id="later">${choices}</select></label></div>
 <div id="compareScene" style="--wipe:44%">
  <canvas width="1280" height="592" aria-hidden="true"></canvas><canvas width="1280" height="592" aria-hidden="true"></canvas>
  <i aria-hidden="true"></i><input id="wipe" type="range" min="0" max="100" value="44" aria-label="Reveal earlier view on the left">
 </div>
 <p id="compareInfo" role="status">Reading the films…</p>
 <div class="videos angles"><button class="glass" data-mark="0">Skyline</button><button class="glass" data-mark="1">River</button><button class="glass" data-mark="2">Clock tower</button></div>
 <p>These are frames from the original films. The cameras follow the same route, but the lenses, light and details change. © OpenStreetMap contributors.</p>
 <button class="primary" id="returnFilm">Back to film</button>`;
 page.scrollTop=0;
 const get=id=>page.querySelector('#'+id),frame=get('compareScene'),bar=get('wipe'),info=get('compareInfo');
 const canvases=frame.querySelectorAll('canvas'),menus=[get('earlier'),get('later')],marks=page.querySelectorAll('[data-mark]');
 let mark=2,active=true;
 const sides=Array.from(canvases,c=>({c:c.getContext('2d',{alpha:false}),video:null,link:null,id:null,request:0,ready:false}));
 function clear(side){
  const v=side.video;if(!v)return;
  v.onloadedmetadata=v.onseeked=v.onerror=null;v.pause();v.removeAttribute('src');v.load();URL.revokeObjectURL(side.link);
  side.video=side.link=null;
 }
 function status(){
  const ready=sides.every(s=>s.ready);
  frame.dataset.ready=String(ready);info.textContent=ready?'Drag the line to compare. Use the arrow keys for a closer look.':'Reading the films…';
 }
 function seek(side){
  const v=side.video;
  if(!active||!v||v.readyState<1)return;
  const clip=clips[side.id],frames=Math.round(24*clip.seconds);
  const scale=side.id==='10m'?1:5.97/clip.seconds;
  const n=Math.round((frames-1)*scale*mark/3);
  // Seek just inside a frame so rounding cannot select its predecessor.
  side.request=(n+.24)/24;v.currentTime=side.request;
 }
 function update(){
  marks.forEach((m,i)=>{m.classList.toggle('selected',i===mark);m.setAttribute('aria-pressed',String(i===mark))});
  sides.forEach((side,i)=>{
   const id=selected[i];menus[i].value=id;
   Array.from(menus[i].options).forEach((o,j)=>o.disabled=i?j<=ids.indexOf(selected[0]):j>=ids.indexOf(selected[1]));
   side.ready=false;
   if(side.id===id)return seek(side);
   clear(side);side.id=id;
   const v=side.video=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
   v.onloadedmetadata=()=>seek(side);
   v.onseeked=()=>{
    if(!active||side.video!==v||v.seeking||Math.abs(v.currentTime-side.request)>.02)return;
    // Leave out the lower caption strip; the two dates stay above the image.
    side.c.drawImage(v,0,0);side.ready=true;status();
   };
   v.onerror=()=>{if(active&&side.video===v)info.textContent='Cannot read this clip. Open the downloaded game in Chrome.'};
   v.src=side.link=URL.createObjectURL(new Blob([raw(clips[id].film)],{type:'video/mp4'}));
  });
  status();
 }
 menus.forEach((m,i)=>m.onchange=()=>{selected[i]=m.value;update()});
 marks.forEach((m,i)=>m.onclick=()=>{if(i!==mark){mark=i;update()}});
 bar.oninput=()=>frame.style.setProperty('--wipe',bar.value+'%');
 get('returnFilm').onclick=()=>back(selected[1]);update();
 return ()=>{active=false;sides.forEach(clear)};
}
