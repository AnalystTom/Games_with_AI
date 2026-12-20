import {eligible,inPlay,doubleDown,quitHot,line,money} from './double.mjs';
import {clamp} from './city.mjs';
const $=id=>document.getElementById(id);
const set=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text};
export function bindHot(t,play){
 const run=linked=>{doubleDown(t,linked);play()};
 $('riskCash').onclick=()=>run(true);$('pursueBtn').onclick=()=>run(false);
 $('cashRetry').onclick=()=>run(false);$('cashFree').onclick=()=>{quitHot(t);play()};
 return c=>{
  if(!t.city&&c==='KeyY'&&(eligible(t)||t.driving&&!t.hot)){run(eligible(t));return true}
  if(c==='KeyK'&&inPlay(t)){t.onMessage('Finish Double Down before a respray');return true}
  return false;
 };
}
export function hotUI(t){
 const h=t.hot,touch=matchMedia('(pointer:coarse)').matches,hud=$('hud');
 $('riskCash').hidden=!eligible(t);
 if(!$('riskCash').hidden){
  set('riskCash',`${touch?'':'Y · '}Risk ${money(t.take.value)} for 2×`);
  $('riskCash').title=`Drive for ${money(t.take.value*2)} plus bonuses. Your stake is lost if you are caught or leave.`;
 }
 $('pursueBtn').hidden=!t.driving||!!h||!!t.city;
 $('garageBtn').hidden=inPlay(t);$('radioBtn').hidden=inPlay(t)&&touch;
 $('hotHUD').hidden=!h;hud.dataset.hot=h?.phase||'';
 if(!h)return;
 const active=h.phase==='run',start=h.phase==='ready',won=h.phase==='won',fail=h.phase==='busted';
 $('bridgeDash').hidden=true;$('carBtn').hidden=!won;
 $('rear').hidden=!active;$('rear').classList.toggle('active',t.keys.has('KeyQ'));
 $('speedo').hidden=$('pedals').hidden=fail;$('driverHints').hidden=true;
 $('cashRetry').hidden=$('cashFree').hidden=!fail;
 const distance=Math.max(0,Math.ceil(t.motor.x-line)),under=h.pressure>.01;
 const bonus=h.elapsed-h.bonusAt<1.1;
 set('heatStrip',start?'DOUBLE DOWN':active?'★'.repeat(h.heat)+'☆'.repeat(3-h.heat)+' · '+money(h.potential):fail?'BUSTED':'ESCAPED');
 set('charge',start?h.stake?`${money(h.stake)} at risk`:'Run to Big Ben':fail?h.stake?`${money(h.stake)} lost`:'No payout':won?`Banked ${money(h.earned)}`:`Big Ben · ${distance} m`);
 set('salvage',start?touch?'Hold Go to start':'Hold W to start':fail?'Free retry · £700':won?`${h.elapsed.toFixed(2)} s · Wallet ${money(t.wallet)}`:under?'Police closing in':bonus?'Gold lane +£150':`Police ${Math.ceil(h.lead)} m${touch?'':' · Q: Rear'}`);
 set('lanes',won?`${h.hits}/3 gold lanes`:fail?`Wallet ${money(t.wallet)}`:start?'Gold lanes +£150':`${h.hits}/3 lanes · ${h.elapsed.toFixed(1)} s`);
 $('heatBar').style.transform=`scaleX(${under?h.pressure:won||fail?1:clamp(1-distance/295)})`;
 $('hotHUD').classList.toggle('tight',under||fail);hud.style.setProperty('--danger',t.world.reduced?'0':(h.pressure*.82).toFixed(2));
 $('verdict').hidden=!fail&&(!won||h.after>2.72)||h.after<.37;
 if(fail||won)set('verdict',fail?'BUSTED':'ESCAPED');
}
