// The build diary is a player for the archived bytes, not a second camera.
// Neither seeking, comparison nor either export renders any new footage.
import {archive} from './export.mjs';
import {compareFilms} from './comparison.mjs';

const labels={'10m':'10 minutes','1h':'1 hour','6h':'6 hours','24h':'24 hours'};
const notes={
 '10m':'The first pass over Westminster. The grey blocks show the street layout before the façades went in.',
 '1h':'The same approach to Westminster, now with a playable street below the camera.',
 '6h':'An edited tour by road and river, then four walks from King’s Cross to the Christmas lights on Oxford Street.',
 '24h':'Edited gameplay from before free roam. The scripted 25.05 s chase is condensed. The 35.24 s boat replay skips gates 5–7.'
};
const utc=iso=>new Date(iso).toISOString().replace('T',' ').replace('Z',' UTC');
const clock=sec=>`${Math.floor(sec/60)}:${String(Math.floor(sec%60)).padStart(2,'0')}`;
const file=id=>`GTS7-London-${id}.mp4`;

// Use the edit points logged by the renderer, not the mission's clock.
function chapters(clip){
 const rows=clip.slates||[];
 const starts=[['1630','1630'],['1851','1851'],['Night Run','BOSSMAN'],['Pier 07','MEET THE COURIER'],['Replay','CAST OFF'],['Catch','DELIVERED']];
 return starts.flatMap(([name,key])=>{
  const shot=rows.find(s=>s.part.startsWith(key)||s.detail.startsWith(key));
  return shot?[{name,sec:(shot.frame+.18)/clip.fps}]:[];
 });
}
export function openDiary(page,clips,raw,save){
 const ids=Object.keys(clips),find=id=>page.querySelector('#'+id);
 let release=()=>{},audible=false;
 function show(id){
  release();page.scrollTop=0;
  const clip=clips[id],scenes=clip?chapters(clip):[];
  const stages=Object.keys(labels).map(key=>`<button data-clip="${key}" aria-label="${labels[key]}" aria-pressed="${key===id}" ${clips[key]?'':'disabled'}>${key==='10m'?'10 min':labels[key]}</button>`).join('');
  if(!clip){page.innerHTML=`<h1>Build diary</h1><p>The preview contains no films. Open the release to watch the archived builds.</p>`;return}
  const title=clip.caption.split('/').at(-1).trim(),detail=clip.sound?'Stereo':'Silent';
  page.innerHTML=`<div id="diary">
   <div class="stages" role="group" aria-label="Choose a saved build">${stages}</div>
   <video id="film" aria-label="${labels[id]}: ${title}" preload="auto" autoplay muted controls playsinline loop></video>
   <div class="cutInfo">
    <div class="cutTitle"><h1>${title}</h1><small>${clip.seconds} s · ${detail}</small></div>
    <p id="cutNote">${notes[id]}</p>
    ${scenes.length?`<div class="cutNav" role="group" aria-label="Jump to a scene">${scenes.map(({name,sec},i)=>`<button data-scene="${i}" aria-label="${name}, ${clock(sec)}"><span>${clock(sec)}</span>${name}</button>`).join('')}</div>`:''}
   </div>
   <div class="filmTools"><button class="primary" id="saveFilm" aria-label="Save MP4, ${labels[id]}">Save MP4 ↓</button>${ids.length>1?`<button class="frost" id="compare">Compare builds</button><button class="frost" id="saveFilms" title="Download ${ids.length} original MP4 files together">All ${ids.length} · ZIP ↓</button>`:''}</div>
   <div class="cutFoot"><details><summary>Snapshot &amp; render times</summary>
    ${id==='24h'?'<p>24 hours marks the project’s age, not time spent playing. This offline render follows the rehearsal edit. The courier pickup is off-screen. The boat replay is in three excerpts with the original splits. The soundtrack comes from the game.</p>':''}
    <dl>${clip.created?`<dt>Build created</dt><dd>${utc(clip.created)}</dd>`:''}<dt>Build frozen</dt><dd>${utc(clip.at)}</dd><dt>Film rendered</dt><dd>${utc(clip.renderedAt)}</dd>
    <dt>Build SHA-256</dt><dd>${clip.sha256}</dd><dt>MP4 SHA-256</dt><dd>${clip.filmSHA256}</dd></dl></details>
    <p>${clip.sound?'Unmute the player for stereo. ':''}If the preview blocks downloads, open the saved HTML in Chrome.</p></div>
  </div>`;
  const bytes=raw(clip.film),v=find('film'),link=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
  v.muted=!clip.sound||!audible;v.src=link;
  v.onvolumechange=()=>{if(clip.sound)audible=!v.muted&&v.volume>0};
  v.onerror=()=>{find('cutNote').textContent='Playback failed in this browser. Save the MP4 or open the downloaded game in Chrome.'};
  page.querySelectorAll('[data-clip]').forEach(b=>b.onclick=()=>{
   const focus=b.matches(':focus-visible'),key=b.dataset.clip;show(key);
   if(focus)page.querySelector(`[data-clip="${key}"]`).focus({preventScroll:true});
  });
  page.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>{
   v.currentTime=scenes[Number(b.dataset.scene)].sec;v.play().catch(()=>{});
   // A scene link on a small display may be one swipe below the picture.
   if(v.getBoundingClientRect().top<page.getBoundingClientRect().top)page.scrollTop=0;
  });
  find('saveFilm').onclick=()=>save(bytes,file(id),'video/mp4');
  if(ids.length>1){
   find('saveFilms').onclick=()=>{
    const files=ids.map((k,i)=>[`0${i+1}-${file(k)}`,k===id?bytes:raw(clips[k].film)]);
    save(archive(files),'GTS7-London-films.zip','application/zip');
   };
   find('compare').onclick=()=>{release();release=compareFilms(page,clips,raw,labels,id,show)};
  }
  release=()=>{v.onvolumechange=v.onerror=null;v.pause();v.removeAttribute('src');v.load();URL.revokeObjectURL(link)};
 }
 show(ids.at(-1));return ()=>release();
}
