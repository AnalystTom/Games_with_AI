import {routes,bag,canSwitch,changeRoute,cabStop,nearCounter} from './caper.mjs';
import {clamp} from './city.mjs';
import {star,canEncore,poseForCamera} from './legends.mjs';
const $=id=>document.getElementById(id);
const notes=['↑','↗','→','↘','↓','↙','←','↖'];
const flat=a=>Math.atan2(Math.sin(a),Math.cos(a));
const pounds=n=>'£'+(n||0).toLocaleString('en-GB');
const text=(id,word)=>{const node=$(id);if(node.textContent!==word)node.textContent=word};
export function caperMap(c,t,atlas,k){
 const r=t.take;
 if(!r||r.phase==='won')return;
 c.save();c.lineCap='round';c.lineJoin='round';
 const tracing=(path,width,colour)=>{
  c.strokeStyle=colour;c.lineWidth=width/k;c.beginPath();for(const p of routes[path].points)c.lineTo(...p);c.stroke();
 };
 if(atlas&&canSwitch(r)){c.setLineDash([7/k,8/k]);tracing(1-r.path,5,'#fff8d9aa');c.setLineDash([])}
 tracing(r.path,atlas?12:10,'#121c2b');tracing(r.path,atlas?6:5,'#ffca4f');
 const disc=([x,z],color,size,rim='#241a12')=>{c.beginPath();c.arc(x,z,size/k,0,Math.PI*2);c.fillStyle=color;c.fill();c.strokeStyle=rim;c.lineWidth=2/k;c.stroke()};
 disc(cabStop,'#fbfaf4',atlas?12:10);disc(bag,'#ffc648',9);
 for(const b of r.cars){
  c.save();c.translate(b.x,b.z);c.rotate(-b.yaw);c.scale(1/k,1/k);
  c.fillStyle='#081c42';c.fillRect(-10,-16,20,32);c.fillStyle='#337dff';c.fillRect(-8,-13,16,26);
  c.fillStyle='#b3f6ff';c.fillRect(-6,-11,12,8);c.fillStyle='#ff6155';c.fillRect(-6,4,12,6);c.restore();
 }
 for(const a of r.officers){
  const offset=atlas?1:Math.max(1,24/k/Math.max(.1,Math.hypot(a.x-t.who.x,a.z-t.who.z)));
  disc([t.who.x+(a.x-t.who.x)*offset,t.who.z+(a.z-t.who.z)*offset],'#ff443e',atlas?7:11,'#ffdedb');
 }
 c.restore();
}
export function bindNight(t,active,interact,refresh){
 const choose=()=>{changeRoute(t);refresh()};
 $('pathBtn').onclick=choose;
 $('encore').onclick=()=>{poseForCamera(t);refresh()};
 document.addEventListener('keydown',e=>{if(!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&e.code==='KeyX'&&active())choose()});
 // Start on press, not on the synthetic click after a long touch. Capture
 // survives the label changing from Rob the shop to Release to run.
 const act=$('interact'),rear=$('rear');
 let suppress=null;
 function hold(button,key,allowed,press){
  let id=null;
  button.onpointerdown=e=>{
   if(id!==null||e.button!==0||!active()||!allowed())return;
   id=e.pointerId;button.setPointerCapture(id);t.keys.add(key);press?.(id);
  };
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
   if(e.pointerId===id){id=null;t.keys.delete(key);refresh()}
  };
  button.oncontextmenu=e=>e.preventDefault();
 }
 const pressable=()=>t.city?!!t.ready():t.ready()==='Rob the shop';
 hold(act,'KeyE',pressable,id=>{suppress=id;interact()});
 act.addEventListener('pointerdown',e=>{if(!pressable())suppress=null},true);
 act.onclick=e=>{if(e.detail&&suppress!==null){suppress=null;return}interact()};
 hold(rear,'KeyQ',()=>t.take?.phase==='run'||t.hot?.phase==='run'||t.city?.phase==='run');
}
export function caperUI(t){
 const r=t.take,ui=$('nightHUD'),hud=$('hud');ui.hidden=!r;
 const jump=!!t.jumpCue,back=t.keys.has('KeyQ');
 hud.dataset.chase=r?.phase||'';hud.classList.toggle('fanClub',!!r?.closeUp&&r?.phase==='run');
 $('jumpPad').classList.toggle('now',jump);$('rear').hidden=r?.phase!=='run';
 $('swapBusted').hidden=r?.phase!=='busted';
 if(!r){$('wanted').hidden=$('verdict').hidden=true;hud.style.setProperty('--danger','0');return}
 const find=r.phase==='find',lift=r.phase==='lift',dash=r.phase==='run',won=r.phase==='won',caught=r.phase==='busted',end=won||caught;
 const touch=matchMedia('(pointer:coarse)').matches;
 const turn=flat((r.angle||0)-t.yaw),arrow=notes[(Math.round(turn*4/Math.PI)+8)%8];
 const inside=find&&nearCounter(t),path=routes[r.path],choice=canSwitch(r)&&!lift;
 const sprint=touch?'Full stick to sprint':'W + Shift to sprint';
 const danger=dash?clamp((4.2-r.nearest)/3.9)*.35+r.caught*.64:0;
 hud.style.setProperty('--danger',(t.world.reduced?0:danger).toFixed(2));
 ui.dataset.phase=r.phase;ui.classList.toggle('hurry',dash&&r.caught>.2);ui.classList.toggle('now',jump);
 $('rear').classList.toggle('active',back);
 $('wanted').hidden=!(dash||lift);$('wanted').classList.toggle('hot',r.caught>.14);
 text('stars','★'.repeat(r.heat)+'☆'.repeat(3-r.heat));$('stars').setAttribute('aria-label',`${r.heat} of 3 wanted stars`);
 text('takings',pounds(r.cash));
 const encore=dash&&r.heroBeat!=null,ability=canEncore(t);
 $('encore').hidden=!ability;
 if(ability)text('encore',`${touch?'★ ':'H · '}${star(t)[3]}`);
 text('risk',lift?(r.alarm?'ALARM':'TAKINGS'):encore?'STARSTRUCK':r.caught>.14?'BEING CAUGHT':r.nearest<30?`POLICE  ${Math.ceil(r.nearest)} m`:'WANTED');
 $('pathBtn').hidden=!choice;
 if(choice)text('pathBtn',`${touch?'⇄':'X  ⇄'}  ${path.name} · ${Math.round(path.length)} m`);
 const shown=dash&&r.spill&&r.elapsed-r.spill.at<1.16,clean=dash&&r.clean>0&&r.elapsed-r.last<.87;
 const split=r.delta!=null&&r.elapsed-r.splitTime<1.5;
 const mistimed=dash&&r.mistime&&r.elapsed-r.mistime.at<.94;
 text('slate',find?'OLD STREET  /  NIGHT RUN':end?`NIGHT RUN  /  ${path.name.toUpperCase()}`:lift?'ROBBERY IN PROGRESS':t.manualRun?'GETAWAY  /  MANUAL':`GETAWAY  /  ${path.name.toUpperCase()}`);
 text('objective',find?(inside?'Rob the shop':r.left>7.58?'Enter Bossman’s':'Go to the counter'):won?`Escaped with ${pounds(r.value)}`:caught?`${pounds(r.cash)} seized`:lift?r.loading?'Hold for more cash':'Get to the cab':back?'Looking back':`${arrow}  Black cab · ${Math.ceil(r.left)} m`);
 const help=encore?'They stopped! Run!':r.caught>.18&&ability?(touch?'Tap ★ to break free':'H · Break free'):r.caught>.18?(touch?'Full stick!':'Sprint! W + Shift'):jump?(touch?'Tap Jump':'Space to jump')+' · Keep cash':mistimed?r.mistime.early?'Jumped too early':shown?'Late! · −£150':'Jumped too late':shown?'−£150 · Cash dropped':clean?'Clean jump  ✓':r.elapsed-r.alert<1.45?'More police arriving':split?`Split  ${r.delta>0?'+':'−'}${Math.abs(r.delta).toFixed(2)} s`:r.off>5.8?touch?'Tap the map':'M · Open map':touch?'Jump at the barriers':'Space: Jump · Q: Look back';
 text('prompt',find?(inside?`${touch?'Tap':'E'}: £1,200 · Hold: £3,600`:`${arrow} ${Math.round(r.left)} m · ${touch?'Left stick':'W'} to move`):won?`${r.medal} · ${r.elapsed.toFixed(2)} s${r.newBest?' · Best!':''}`:caught?'Busted · Cash lost':lift&&r.loading?'Release to run':lift||r.elapsed<2.29?sprint:help);
 const result=$('takeResult');result.hidden=!end;
 const courier=$('deliverCut');courier.hidden=$('buyPaint').hidden=!won||r.after<3.91;
 if(!courier.hidden)text('deliverCut',touch?'The Last Boat →':'The Last Boat   [B]');
 if(end){
  const details=won?`${r.clean} clean · ${pounds(r.lost)} dropped`:'Nothing banked';
  text('takeResult',`${details}\nWallet  ${pounds(t.wallet)}${touch?'':'   R · Retry'}`);
 }
 $('verdict').hidden=!end||r.after<(caught?.43:.67)||r.after>(caught?5:3.14);
 if(end)text('verdict',caught?'BUSTED':'ESCAPED');
 const value=lift?r.cash/3600:dash?r.caught>.06?r.caught:1-clamp(r.left/path.length):1;
 $('raceTime').style.transform=`scaleX(${value})`;
 if(!back&&(dash||find&&!inside)){
  $('bearing').hidden=dash?Math.abs(turn)<.519:Math.abs(turn)<.32;
  $('bearing').style.setProperty('--turn',turn+'rad');
 }
}
