import {clamp} from './city.mjs';
import {tills,points,atTill,boxPhone,inSquare} from './metroPlan.mjs';
import {canEncore,star} from './legends.mjs';
import {deskCount,turnBack,atPhone} from './roam.mjs';
import {money} from './double.mjs';
import {kerbside,destination} from './kerb.mjs';
import {toys,sevenAt,canPlay,showing} from './arcade.mjs';
const $=id=>document.getElementById(id);
const set=(id,text)=>{const n=$(id);if(n.textContent!==text)n.textContent=text};
const meters=(p,a)=>Math.hypot(p.x-a.x,p.z-a.z);
const arrows=['↑','↗','→','↘','↓','↙','←','↖'];
function bearing(t,a){
 const dx=a.x-t.who.x,dz=a.z-t.who.z;
 return arrows[(8+Math.round((Math.atan2(dx,-dz)-t.yaw)*4/Math.PI)%8)%8]+' '+Math.round(Math.hypot(dx,dz))+' m';
}
export function bindCity(t,showMap){
 $('turnDoor').onclick=()=>turnBack(t);$('routePin').onclick=showMap;
 $('popDraw').onclick=()=>t.draw();$('popSwap').onclick=()=>t.draw(true);$('popFire').onclick=()=>t.fire();
}
function arcadeUI(t){
 const dock=$('popDock'),pip=$('popPip');
 dock.hidden=!canPlay(t);pip.hidden=true;
 if(dock.hidden)return;
 const a=t.city.toy,b=$('popDraw'),swap=$('popSwap');
 b.setAttribute('aria-pressed',String(a.out));
 b.lastElementChild.textContent=a.out?'Stow':'Draw';swap.hidden=$('popFire').hidden=!a.out;
 dock.dataset.toy=a.next;swap.lastElementChild.textContent=toys[a.next];
 $('popFire').style.setProperty('--reload',`${clamp(a.cool/(a.kind?.48:.348))*100}%`);
 pip.hidden=!showing(t)||t.city.inside>=0;
 if(!pip.hidden)pip.classList.toggle('bonus',(a.hover=sevenAt(t))>=0);
}
export function cityUI(t){
 const c=t.city,h=$('hud'),card=$('streetCard'),pin=$('routePin'),turn=$('turnDoor'),act=$('interact');
 h.classList.toggle('city',!!c);card.hidden=pin.hidden=turn.hidden=true;arcadeUI(t);
 if(!c){h.removeAttribute('data-street');act.style.removeProperty('--bag');return}
 const touch=matchMedia('(pointer:coarse)').matches,p=t.who,running=c.phase==='run',busted=c.phase==='busted';
 const inside=c.inside>=0?c.inside:-1,byDoor=tills.findIndex(a=>meters(p,a)<12&&(p.z-a.z)*a.dir>=0);
 const i=inside>=0?inside:byDoor,s=c.stores[i],a=tills[i],driving=t.driving;
 const nearby=s&&!driving,interacting=nearby&&inside>=0,packing=s?.stage==='bagging';
 const held=c.caught>.02,recent=c.notice&&t.time-c.notice.at<4.2;
 const call=c.phase==='idle'&&c.until>t.time&&meters(p,boxPhone)<6.4;card.classList.toggle('call',!!call);
 const selected=destination(c,c.pin),high=canEncore(t),car=kerbside(t),steal=car&&!car.taken;
 const carHint=car?`${touch?'':'F · '}${steal?'Steal':'Drive'} ${car.name.toLowerCase()}`:'';
 h.dataset.street=busted?'busted':interacting?s.stage:running?'wanted':nearby?'shop':'city';
 h.style.setProperty('--danger',(t.world.reduced?0:clamp(c.caught*.85)).toFixed(2));
 $('hints').hidden||=running||busted||!!interacting||!!nearby;
 $('driverHints').hidden||=busted||running;
 if(driving&&running&&!t.motor.kind)$('bridgeDash').hidden=true;
 $('subdistrict').textContent=(nearby?a.code:'FREE ROAM')+'   /   MAP [M]';
 let caption='',headline='',body='',progress=-1;
 if(busted){
  caption='BUSTED';headline=c.lost?money(c.lost)+' lost':'Empty bag';body='Wallet · '+money(t.wallet);
  $('hints').hidden=$('driverHints').hidden=$('pedals').hidden=$('carBtn').hidden=$('speedo').hidden=true;
  $('interact').hidden=c.after<.62;$('swapBusted').hidden=c.after<.62;
  h.dataset.chase='busted';set('verdict','BUSTED');$('verdict').hidden=false;
 }else if(call){
  caption='JUBILEE SQ.  /  1999';headline=c.caller;body=c.message;progress=(c.until-t.time)/6.7;
 }else if(!running&&!interacting&&!driving&&c.toy.out&&c.toy.age<4.5){
  caption='ARCADE  /  '+toys[c.toy.next].toUpperCase();headline='Pop the gold 7s';body=touch?'Tap a token · +£100':'Click a token · +£100';
 }else if(nearby){
  caption=(a.kind+' / '+a.code).toUpperCase();headline=a.name;
  if(s.stage==='idle'){
   const here=atTill(p)===i;
   body=inside<0?steal?(touch?`Walk in or steal a ${car.kind}`:`Walk in  /  ${carHint}`):'Open · Walk inside':here?c.toy.out?'Till · '+money(a.total):'Draw first · '+money(a.total):'Walk to the counter';
  }else if(s.stage==='empty'){
   caption='TILL OPEN · '+a.name.toUpperCase();headline='Cashier counting';
   body='On counter · '+money(Math.max(0,deskCount(s))*a.total/4);progress=s.emptied;
  }else if(s.stage==='ready'||packing){
   caption=a.name.toUpperCase()+' / TILL';headline=s.paid===4?'Zipping up':money(Math.max(0,deskCount(s))*a.total/4)+' on counter';
   body=packing?'Filling your bag':atTill(p,true)===i?touch?'Hold the cash button':'Hold E to collect':'Move closer to the till';
   progress=s.bagged;
  }else if(running&&s.paid===4&&i===c.last){
   caption='IN THE BAG';headline=money(c.bag);body=interacting?touch?'Turn to face the exit':'X · Turn to the exit':car?carHint:'Choose your own way';
  }else body=s.cool>0?'Restocking · '+Math.ceil(s.cool)+'s':'Out of cash · Step outside';
 }else if(recent){
  caption='WANTED CLEARED';headline=c.notice.value?`+${money(c.notice.value)} banked`:'In the clear';body='Wallet · '+money(t.wallet);progress=1;
 }else if(running&&!driving){
  if(held){caption='POLICE';headline='Being caught';body='Keep moving';progress=c.caught}
  else if(car){caption='FREE ROAM';headline=carHint;body='Same chase · any road'}
  else{caption='FREE ROAM';headline=t.tag;body=high?(touch?'★ · Distract the crowd':'H · Signature distraction'):touch?'Full stick to sprint':'Shift · Sprint    Q · Look back'}
 }else if(!running&&car?.kind){
  caption=steal?'STREET CAR':'PARKED';headline=car.name;body=steal?`${touch?'Steal':'F · Steal'}  /  ★★`:carHint;
 }else if(!running&&!driving&&inSquare(p)&&(t.time-c.entered<9||atPhone(t))){
  caption='OLD STREET  /  EC1';headline='Jubilee Square';body=atPhone(t)?'Phone box · 1999':'The red phone is ringing';
 }else if(!running&&t.time-c.entered<9&&!driving){
  caption='FREE ROAM / LONDON';headline='Four open shops';body=touch?'Tap the map to choose':'M · Pin a shop on the map';
 }
 if(headline){
  card.hidden=false;set('streetKicker',caption);set('streetTitle',headline);set('streetHint',body);
  $('cashBar').hidden=progress<0;$('cashFill').style.transform=`scaleX(${clamp(progress)})`;
  card.classList.toggle('danger',busted||held);
 }
 if(!busted&&selected&&!interacting&&!selected.active){
  pin.hidden=false;set('pinLabel',selected.name||'Your car');set('pinDist',bearing(t,selected));
 }
 act.style.setProperty('--bag',(packing?s.bagged*100:0).toFixed(2)+'%');
 if(interacting&&!busted){turn.hidden=false;$('jumpPad').hidden=true}
 if(!busted&&atPhone(t))$('jumpPad').hidden=true;
 $('rear').hidden=!running||!!interacting||busted;
 $('rear').classList.toggle('active',t.keys.has('KeyQ'));
 if(running){
  $('wanted').hidden=false;$('wanted').classList.toggle('hot',held);
  $('stars').setAttribute('role','img');$('stars').setAttribute('aria-label',`${c.stars} of 3 wanted stars`);
  set('stars','★'.repeat(c.stars)+'☆'.repeat(3-c.stars));set('takings',money(c.bag));
  set('risk',held?'BEING CAUGHT':c.heroBeat!=null?'STARSTRUCK':s?.alarm&&inside>=0?'ALARM':c.cooling?'LOSING HEAT':'PURSUIT');
  $('encore').title='Signature move · Make the officers pause';
  $('encore').hidden=!high;if(high)set('encore',(touch?'★ ':'H · ')+star(t)[3]);
  $('wanted').style.setProperty('--remaining',((held?c.caught:c.score/3)*100).toFixed(2)+'%');
 }
}
