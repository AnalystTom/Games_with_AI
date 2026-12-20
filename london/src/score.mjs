import {tills,interior} from './metroPlan.mjs';
// Small, diegetic scores. The mix and the offline film print call the same
// functions. Everything here is made of tuned noise, oscillators or motor loops.
const {sin,cos,min,max,abs,hypot,exp,PI,floor}=Math;
const unit=x=>max(0,min(1,x));
export function underCover(trip){
 const p=trip.who;
 if(trip.city){const s=tills[interior(p.x,p.z,.15)];return s?unit(((s.z-p.z)*s.dir+.15)*1.38):0}
 return trip.area==='crystal'?unit((63.26-p.z)*.49):trip.area==='old'?unit((-46.93-p.z)*.833)*unit(6.78-abs(p.x+57.5))*unit(p.z+58.36):0;
}
export function signal(m,id,t){
 switch(id){
  case 'jump':
   m.brush(0,174,1.1,.336,.008,.123,-.12,73);m.brush(.019,524,.79,.131,.042,.308,.11,2384);
   m.note(.015,115,.026,.089,.11,144);break;
  case 'touchdown':{
   const kick=.22+.78*(t.who.jump?.impact??.8);
   m.note(0,99,.138*kick,.192,-.095,42,.002);
   for(const side of [-1,1]){
    const d=side<0?0:.036;
    m.brush(d,258+side*47,1.46,.585*kick,.004,.19,.16*side,73);
    m.brush(d+.031,1280,1.24,.185*kick,.009,.19,side*.31,722);
    if(!underCover(t))m.brush(d+.026,2716,1,.14*kick,.027,.34,.31*side,5890);
   }break;
  }
  case 'snatch':
   m.brush(.084,892,2.54,.218,.109,.36,.2,3516);
   for(let i=0;i<8;i++)m.brush(.111+.014*i,2217+128*i,3,.126,.001,.014,.34-.041*i);
   m.brush(.343,165,1.86,.39,.012,.215,-.27,86);
   m.note(.347,587.33,.036,.31,-.17);m.note(.38,880,.022,.37,-.09);break;
  case 'encore':
   // A tiny four-note fanfare, played by the synth rather than a sample.
   for(const [j,n] of [293.66,392,493.88,587.33].entries()){
    const when=j*.137;
    m.note(when,n,.055,j===3?.786:.363,.18,n,.018);
    m.note(when,n*.5,.046,.441,-.27,n*.499,.016);
    m.note(when,n*2.002,.019,.239,.23,n*2,.011);
   }
   m.brush(.01,865,.88,.142,.029,.47,-.17,3342);break;
  case 'pose':
   m.brush(.036,811,.76,.21,.014,.181,-.11,3413);m.note(.074,493.88,.032,.312,-.233);m.note(.152,739.99,.027,.43,.26);break;
  case 'swap':
   m.note(0,261.63,.053,.21,.05,330);m.brush(0,272,1.97,.231,.023,.217,.21,3720);break;
  case 'tune':
   m.brush(0,5116,.85,.19,.011,.233,.076,971);m.note(.081,1046,.021,.161,-.15);break;
  case 'drawer':
   m.brush(0,140,.82,.57,.007,.204,-.34,53);m.brush(.053,1830,3,.173,.025,.273,.06,3120);
   for(let j=0;j<4;j++)m.note(.147+j*.023,1280+348*(j%3),.014,.13,-.43+j*.09);break;
  case 'paper':
   m.brush(.014,2767,2.68,.224,.043,.141,.15,6820);m.brush(.079,182,1.71,.265,.019,.126,.14,111);break;
  case 'alarm':
   m.brush(0,2610,2.3,.224,.005,.114,.31,613);m.note(0,1765,.045,.264,.23,1515);
   m.note(.06,78,.115,.471,-.13,39);break;
  case 'bundle':
   m.brush(0,2640,1.11,.193,.009,.127,.13,1250);m.brush(.045,900,2,.131,.003,.129,-.13,2551);
   m.note(.053,534+(t.city?.packs||t.take?.packs||0)*32,.021,.144,-.19,720);break;
  case 'radio':
   m.brush(0,1980,2.1,.122,.007,.235,-.52);m.note(.045,892,.032,.147,-.474);m.note(.112,1300,.027,.197,-.432);
   for(const [i,hz] of [972,701,1293,1367,822].entries())m.brush(.158+i*.055,hz,4.8,.207,.031,.125,-.43);
   m.brush(.467,3220,2.11,.15,.004,.13,-.41);break;
  case 'grabbed':m.note(0,128,.115,.472,.04,44);m.brush(0,243,.68,.311,.024,.31,.11,91);break;
  case 'spill':
   m.note(0,485,.042,.213,.21,137);m.brush(.08,237,1.41,.176,.001,.154,-.163,88);
   for(let j=0;j<6;j++)m.brush(j*.047,1701+243*j,1.34,.075,.006,.112,.48-.15*j,5617);break;
  case 'arrest':
   m.brush(0,377,.77,.719,.004,1.13,-.171,77);
   for(const [i,v] of [146.83,110,69.296,55].entries()){
    m.note(i*.122,v,.095,1.63,.28-i*.173,v*.893,.018);m.note(i*.122,v*2.02,.031,.916,-.193+i*.078,v*1.77);
   }
   for(const a of [.54,.636]){m.brush(a,2301,1.16,.372,.002,.139,.26,719);m.note(a,1065,.037,.24,.212,892)}break;
  case 'bonus':
   for(const [i,hz] of [880,1108.73,1318.51].entries()){
    m.note(i*.043,hz,.03,.331,-.25+i*.24);m.note(.004+i*.043,hz*2.016,.009,.258,.22-i*.15);
   }break;
  case 'unfold':
   m.brush(0,650,1.21,.18,.038,.26,.29,3170);
   for(const [i,f] of [293.66,440,880].entries())m.note(.064+i*.067,f,.032,.192,.34,f*1.024,.012);break;
  case 'stow':
   m.brush(0,2850,1.78,.18,.033,.27,.25,460);m.note(.094,415,.026,.143,.26,207);break;
  case 'comet':
   m.note(0,1244,.054,.226,.13,207);m.note(.009,497,.056,.279,.34,61);
   m.brush(0,355,1.33,.336,.006,.21,.2,4107);
   for(let i=0;i<4;i++)m.note(.109+i*.034,1568+i*233,.012,.21,.39-i*.23);break;
  case 'bubbles':
   for(const [i,h] of [392,586,466,698,831].entries())m.note(i*.051,h*.5,.055,.144,i*.22-.43,h*1.63,.005);break;
  case 'ignition':
   for(const tick of [0,.19]){m.note(tick,737,.055,.135,-.35,830);m.brush(tick,850,6,.205,.014,.118,.26,887)}
   m.note(.086,52,.098,.63,.22,133,.057);break;
  case 'carDoor':
   m.brush(.014,176,1.46,.47,.008,.218,-.33,61);m.brush(.059,1218,1.14,.144,.006,.126,-.31,303);
   m.note(.055,93,.085,.182,-.117,53);break;
  case 'cab':
   m.brush(.11,81,.9,.735,.01,.38,.18,52);m.note(.131,84,.089,.244,.23,57);
   m.brush(.135,1498,1.36,.197,.003,.13,.25,244);
   [220,293.66,369.99,440,587.33].forEach((hz,i)=>m.note(.235+i*.074,hz,.046,.88,-.3+.16*i));break;
  case 'run':m.note(0,110,.094,.398,-.12,54);m.brush(.031,214,.64,.27,.005,.33,.15,66);break;
  case 'stamp':m.brush(.046,1040,1.91,.143,.006,.09,.27,243);m.note(.083,208,.026,.186,.19,126);break;
  case 'print':m.brush(.01,2246,.78,.099,.049,.47,-.11,739);m.note(.05,880,.025,.41,.12);break;
  default:return false;
 }
 return true;
}
export function streetScore(m,t,inside){
 const r=t.city||t.take,p=t.who;
 if(inside>.5!==m.inShop){
  m.inShop=inside>.5;
  if(t.city||p.z< -44.7&&p.z>-49.6&&abs(p.x+57.5)<1.87){
   // The little two-note bell by the door.
   for(const [j,h] of [1479.98,1174.66].entries())for(const part of [1,2.317])m.note(.061+j*.095,h*part,.023/part,.817/part,.31-j*.12);
  }
 }
 if(inside>0){
  m.layer('cold-room',103+1.2*sin(t.time*41),12,.137*inside,m.azimuth(-52-p.x,-52-p.z),.19);
  m.layer('compressor',461,1.8,.049*inside,.79,.21,.62);
  if(m.due('cooler',2.4,5.7))m.brush(0,3413,2,.029*inside,.025,.187,.64,2282);
 }
 if(r?.alarm){
  const door=r.city?tills[r.last]:null;
  const x=(door?door.x:-57.46)-p.x,z=(door?door.z-7*door.dir:-55.93)-p.z,d=hypot(x,z),age=door?r.elapsed:p.grab??r.elapsed;
  const gain=unit((36-d)/23.6)/Math.sqrt(1+(d/9)**2)*(.44+inside*.56);
  const f=age%.382,pan=m.azimuth(x,z),beat=f<.238?1:.069;
  m.tone('shop-alarm',f<.16?1070:840,.048*beat*gain,pan,.014);
  m.tone('alarm-harmonic',f<.16?2149:1689,.013*beat*gain,pan,.019);
  m.layer('alarm-edge',1792,16,.119*gain*beat,pan,.029);
 }
 if(!r||r.phase==='idle'||r.phase==='find'||r.phase==='lift'){m.pulse=-1;return}
 if(r.phase==='busted')return;
 let nearest=110,side=0;
 for(const v of r.cars||[]){
  if(v.responding===false)continue;
  const x=v.x-p.x,z=v.z-p.z,d=hypot(x,z);
  if(d<nearest){nearest=d;side=m.azimuth(x,z)}
 }
 const run=r.elapsed+r.after,passing=.32+.68*unit((54-nearest)/38),heat=unit((r.heat||1)/3);
 const volume=(r.phase==='won'?unit(1-r.after/.97):1)*unit(run/.41)*(.54+heat*.46)*passing*(1-.64*inside);
 const urgent=nearest<17,cycle=run*(urgent?2.55:.473),wave=.5-.5*cos(2*PI*cycle);
 const pitch=urgent?644+527*wave:521+594*wave;
 m.tone('blue-light',pitch,.048*volume,side,urgent?.021:.036);
 m.tone('blue-wash',pitch*1.993,.011*volume,side*.66,.041);
 if(r.heat>1)m.tone('second-unit',673+179*sin(run*3.13),.012*volume,-side*.51,.051);
 if(r.phase==='run'&&r.nearest<8){
  const level=unit((9-r.nearest)/8),beat=floor(run*3.79);
  if(beat!==m.boots){
   const a=r.officers.reduce((v,a)=>!v||hypot(a.x-p.x,a.z-p.z)<hypot(v.x-p.x,v.z-p.z)?a:v,null);
   const pan=a?m.azimuth(a.x-p.x,a.z-p.z):0;m.boots=beat;
   m.brush(.024,164,1.47,.337*level,.003,.133,pan,73);m.brush(.046,2539,1,.076*level,.006,.139,pan,682);
   if(r.caught>.21)m.note(0,76,.073,.297,.016,48);
  }
 }
 if(r.phase==='won'){
  const d=r.after;
  if(d<4.52){
   const gain=unit((d-.53)/.45)*unit((4.51-d)*.64);
   m.layer('cab',710+215*sin(1.41*d),-.31,.187*gain,.13+.54*sin(.38*d),.093,.527+min(d,2.4)*.206,true);
   m.layer('cab-rain',1930,1.2,.077*gain,.37,.22);
  }
  return;
 }
 if(r.phase!=='run'||t.driving&&t.radio!==2)return;
 const i=floor(r.elapsed/.125),bar=i%16,active=unit(p.speed*.244);
 if(m.pulse!==i){
  m.pulse=i;
  // A two-bar syncopation goes from a dry, muted bass under the shop
  // lights to a brighter top line as the station comes into view.
  const root=[55,55,65.4064,49][floor(i/16)%4],edge=unit((r.elapsed-4)/13);
  const g=(.78+.22*active)*(1-.49*inside);
  if([0,3,7,10,14].includes(bar)){
   let f=root*(bar===7?1.5:bar===14?2:1);
   m.note(0,f,.067*g,bar===0?.46:.277,.07,f*.987,.013);
   m.note(.003,f*2,.017*g,.217,-.09,f*2.007,.007);
  }
  if(bar%4===0){m.note(.001,108,.055*g,.133,.01,47,.003);m.brush(0,273,1,.071*g,.002,.12,-.19,117)}
  if(i%8===4)m.brush(0,1464,.82,.067*g,.009,.158,-.23,637);
  if(i%2||edge>.55)m.brush(.004,6148,1.8,.024*g*(1+edge),.002,bar===11?.121:.048,i%2?.52:-.46,3037);
  if([2,5,9,13].includes(bar)&&edge>.15){
   const f=root*[8,12,9,16][[2,5,9,13].indexOf(bar)];
   m.note(0,f,.017*g*edge,.369,.31-.052*bar);m.note(.193,f*.994,.006*g*edge,.284,-.37+bar*.044);
  }
 }
 m.layer('runner',389+252*active,1.48,.051*active,.12*sin(3.461*t.time),.11,1.27);
}
const exhibits={loom:[-43,6.2],press:[-26,-6.45],stereo:[25,-6.15],clock:[48,6.3],glass:[0,0]};
export function concert(m,t,x,z,indoor){
 const now=t.time,demo=t.demo,id=demo?.id,age=now-(demo?.start??-1000);
 const pan=(a,b)=>m.azimuth(a-x,b-z);
 const tap=(a,b,r)=>1/(1+((x-a)**2+(z-b)**2)/(r*r));
 const g=tap(0,0,10),water=g*(1+(id==='glass'&&age<7.4?.77*sin(age*PI/7.4):0));
 const source=pan(0,0),shimer=sin(now*3.23);
 m.layer('basin',436+31*shimer,1.25,.238*water,source*.84,.275);
 m.layer('cascade',1847+189*shimer,.74,.114*water,source*.62-.24,.196);
 m.layer('spray',3830+420*cos(5.217*now),1.4,.061*water,source*.59+.29,.15);
 if(water>.18&&m.due('drip',.088,.48)){
  const p=unit(.34+.29*m.rand()+.38*source)*2-1;
  m.brush(.015,2207,1.71,.075*water,.004,.13,p,578);
  m.note(.044,810+604*m.rand(),.012*water,.056,p,1699);
 }
 const cloth=.39+.061*sin(2.3*now);
 for(const s of [-1,1]){
  // Chatter and silk rustle along the two courts. No actual speech samples.
  m.layer('hall-low'+s,291+43*sin(now*.34+s),2.6,(.144+cloth*.047)*indoor,s*.57,.26);
  m.layer('hall-high'+s,657+53*cos(now*.58+s),3.1,(.038+.029*cloth)*indoor,s*.72,.41);
  m.layer('trees'+s,1176+131*cos(now*.87),1.5,.032*(1-indoor),s*.64,.34);
 }
 if(m.due('silk',.57,1.32)){
  const p=m.rand()*1.54-.77;
  m.brush(.047,3176,1.8,.036,.116,.435,p,1051);m.brush(.046,368,1.4,.102,.01,.208,p,162);
  m.brush(.324,242,1.27,.082,.009,.154,p*.81,119);
 }
 const fly=tap(-26,-6.45,8),shuttle=tap(-43,6.2,8),gong=tap(48,6.3,8);
 m.layer('flywheel',107+19*sin(now*3.84),3.46,(id==='press'&&age<6.24?.479:.218)*fly,pan(-26,-6.45),.11);
 m.layer('harness',547+49*sin(now*4.8),2.82,.092*shuttle,pan(-43,6.2),.27);
 if(gong>.08&&m.due('tick',.5,.5)){const r=pan(48,6.3);m.brush(.002,2029,3.8,.149*gong,.003,.072,r,916);m.note(.013,1208,.013*gong,.093,r)}
 if(!exhibits[id]||age>8.22)return;
 if(m.demoStart!==demo.start||m.demoId!==id){m.demoStart=demo.start;m.demoId=id;m.demoTime=-.01}
 const [a,b]=exhibits[id],k=pan(a,b),f=tap(a,b,8);
 const strike=(when,fn)=>{if(when>m.demoTime&&when<=age&&age-when<.154)fn()};
 if(id==='loom')for(let i=0;i<16;i++){
  const p=k*.73+(i%2?.215:-.215),t=i*.4;
  strike(t+.26,()=>{m.brush(0,1207,2.3,.22*f,.002,.071,p,731);m.note(.006,316,.024*f,.079,p,241)});
  strike(t+.33,()=>{m.brush(0,297,1.2,.401*f,.004,.099,k,140);m.brush(.031,2700,1,.11*f,.026,.087,k,1860)});
 }else if(id==='press')for(let i=0;i<3;i++){
  strike(i*2.08+.162,()=>{m.brush(0,228,1.14,.582*f,.009,.394,k,92);m.note(.021,151,.102*f,.268,k,68);m.brush(.055,1274,1.27,.24*f,.004,.11,k-.23,597)});
  strike(i*2.08+.4,()=>m.brush(0,1731,1.4,.217*f,.136,.77,k,887));
  strike(i*2.08+1.41,()=>{m.brush(0,326,1.3,.354*f,.004,.17,k,97);m.brush(.04,2037,1.1,.178*f,.102,.54,k,4241)});
 }else if(id==='clock')for(let i=0;i<8;i++)strike(.5+i,()=>{
  const p=.71*k+(i%2?.23:-.23),freq=[329.628,493.883,369.994,415.305,329.628,369.994,246.942,329.628][i];
  for(const [r,amp] of [[1,.064],[1.997,.023],[3.876,.01],[5.43,.004]])m.note(.006,freq*r,amp*f,1.85/r**.54,p);
  m.brush(0,1792,2.23,.128*f,.004,.104,p,1116);
 });else if(id==='stereo'){
  strike(0,()=>m.brush(0,671,2,.116*f,.058,.23,k,2438));
  strike(.85,()=>m.note(0,941,.022*f,.378,k));
 }else if(id==='glass'&&m.due('spritz',.18,.37))m.brush(0,3810,1.6,.077*water,.041,.32,source,1380);
 m.demoTime=age;
}
