// Playable caricatures. Same foot controller, jump windows, cash and police
// state, irrespective of who is wearing the bag. No voices or photo textures.
import {clamp} from './city.mjs';
const {sin,cos,PI}=Math;
const $=id=>document.getElementById(id);
export const lineup=[
 ['local','The Londoner','Local','Salute'],['queen','Queen Elizabeth II','Elizabeth II','Royal wave'],
 ['freddie','Freddie Mercury','Freddie','Encore'],['amy','Amy Winehouse','Amy','Pin-up'],
 ['will','William Shakespeare','Shakespeare','Soliloquy'],['charlie','Charlie Chaplin','Chaplin','Hat tip']
];
export const star=t=>lineup.find(item=>item[0]===t.who.hero)||lineup[0];
export const modern=t=>!t.lost&&!t.crystal;
export const canPose=t=>modern(t)&&(!t.city||t.city.phase==='idle')&&!t.driving&&!t.photo&&!t.boating&&!t.riding&&(!t.take||t.take.phase==='find'||t.take.arrived)&&!t.who.jump.air&&!(t.mode==='pier'&&t.hasFilm);
export const canEncore=t=>{const r=t.city||t.take;return r?.phase==='run'&&r.encore==null&&r.nearest<15&&!t.photo&&!t.driving&&!(r.city&&r.inside>=0)};
export function poseForCamera(t){
 if(canEncore(t)){
  // A single moment of recognition per run. Works on the move; stand
  // still to get a two-shot with the nearest member of the fan club.
  const r=t.city||t.take;r.encore=r.elapsed;r.celeb=t.who.hero||'local';r.heroBeat=0;
  r.closeUp=!t.first&&!t.world.reduced&&!t.who.jump.air&&!t.keys.has('KeyW')&&!t.keys.has('ArrowUp')&&Math.hypot(...t.stick)<.17&&r.nearest<4.57;
  t.onAction('encore');t.world.lens.reset=true;return;
 }
 if(!canPose(t))return;
 const p=t.who;t.first=false;p.poseAge=0;p.poseFrom=p.yaw;p.poseLook=t.yaw+PI+.22;
 t.vx=t.vz=t.moving=p.speed=0;t.lookLag=0;t.world.lens.reset=true;t.onAction('pose');
}
export function endPose(t){
 const p=t.who;if(p.poseAge==null)return;p.yaw=p.poseFrom;p.poseAge=null;t.world.lens.reset=true;
}
export function keepPose(t,dt,forward,side,turn){
 const p=t.who;if(p.poseAge==null)return false;
 p.poseAge+=dt;
 if(!canPose(t)||p.poseAge>2.92||turn||t.lookLag||p.jump.queued||Math.abs(forward)+Math.abs(side)>.18){endPose(t);return false}
 const q=clamp(p.poseAge/.265),k=q*q*(3-2*q),a=p.poseLook-p.poseFrom;
 p.yaw=p.poseFrom+Math.atan2(sin(a),cos(a))*(t.world.reduced?1:k);return true;
}
export function portraitLens(t,camera,ratio){
 const p=t.who,h=p.hero==='queen'||p.hero==='amy'||p.hero==='charlie'?1.334:1.409;
 const vertical=ratio<1;
 const a=t.yaw+(t.world.reduced?0:.126-.102*p.poseAge),arm=(vertical?1.807+clamp((.738-ratio)*3.82)*.57:2.02)+(p.hero==='freddie'?.29:p.hero==='will'?.133:0);
 let back=.32;
 for(let d=.37;d<=arm;d+=.064){
  if(!t.valid(p.x-sin(a)*d,p.z+cos(a)*d,.154))break;back=d;
 }
 const y=p.y+h-(vertical?.197:.047)-(t.world.reduced?0:.061*sin(p.poseAge));
 camera.position.set(p.x-sin(a)*back,y,p.z+cos(a)*back);
 camera.lookAt(p.x,p.y+h+.013,p.z);camera.fov=(vertical?49:42)+clamp(arm-back-.18)*19;
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true);p.visible=true;
}
export function signatures(b,p,reach,a=p.poseAge){
 const u=clamp((a-.147)/.367)*clamp((2.86-a)/.404),k=u*u*(3-2*u);
 if(k<=0)return;
 function lift(i,...targets){
  const old=b.slice(i,i+3).map(j=>[j.quaternion.clone(),j.position.clone()]);
  reach(b,i,...targets);
  for(let j=0;j<3;j++){
   const bone=b[i+j];bone.quaternion.slerp(old[j][0],1-k);bone.position.lerp(old[j][1],1-k);
  }
 }
 const wave=sin(a*9.1);
 switch(p.hero){
  case 'queen':
   lift(13,-.347+.053*wave,1.684,.394+.047*wave,-.391,1.36,.172);
   b[15].rotation.set(-3.12*k,1.34*k,-.28*wave*k);b[3].rotation.z-=.053*k;break;
  case 'salute':
   lift(7,.117,1.665,.231,.421,1.473,.059);b[3].rotation.z-=.037*k;break;
  case 'freddie':
   lift(13,-.371,2.011+.024*wave,.143,-.285,1.719,.121);b[3].rotation.x-=.138*k;
   lift(7,.198,1.081,.171,.423,1.208,-.01);break;
  case 'amy':
   lift(7,.155,1.677,.117,.366,1.479,.249);
   lift(13,-.179,1.087,.177,-.412,1.212,-.036);b[3].rotation.z-=.128*k;break;
  case 'will':
   lift(13,-.326,1.515+.046*sin(3*a),.499,-.357,1.312,.221);
   lift(7,.043,1.363,.217,.35,1.197,.168);b[3].rotation.y-=.294*k;break;
  case 'charlie':
   lift(13,-.114,1.735,.159,-.361,1.512,.246);b[3].rotation.x+=.184*k*sin(PI*clamp((a-.69)/1.31));break;
  default:lift(13,-.174,1.63,.254,-.432,1.407,.16);break;
 }
}
export function players(t,pack){
 const icon=id=>{const img=pack.resources['player-'+id];return img?`url(data:image/webp;base64,${img[1]})`:'none'};
 function update(){
  const [chosen,name]=star(t);
  $('currentName').textContent=name;$('actorDot').style.backgroundImage=icon(chosen);
  $('brand').title=`${name} · Switch character [Z]`;
  for(const btn of document.querySelectorAll('[data-hero]'))btn.setAttribute('aria-pressed',String(btn.dataset.hero===chosen));
 }
 function choose(id){endPose(t);t.who.hero=id;t.onAction('swap');t.world.lens.reset=true;update()}
 function mount(parent,after){
  parent.replaceChildren();
  for(const [id,name,short] of lineup){
   const b=document.createElement('button');b.dataset.hero=id;b.setAttribute('aria-label','Play as '+name);b.title=name;
   b.style.setProperty('--face',icon(id));b.innerHTML=`<span>${short}</span>`;b.onclick=()=>{choose(id);after?.()};parent.append(b);
  }
  update();
 }
 mount($('players'));
 return (page,close,play,fromHome)=>{
  const action=star(t)[3];
  page.innerHTML=`<h1>Choose your Londoner</h1><div id="headshots"></div><p>Playable caricatures · fictional parody. Your pick follows you through modern London. Switch at any time with Z.</p>
   <button id="backToCity" class="primary">${fromHome?'Return':'Resume'} ↗</button> ${!fromHome&&canPose(t)?`<button id="pose" class="tileLink">${action} · H</button>`:''}`;
  mount($('headshots'),()=>{close();if(!fromHome)t.onMessage(star(t)[1])});
  $('backToCity').onclick=close;
  if($('pose'))$('pose').onclick=()=>{play();poseForCamera(t)};
 };
}
