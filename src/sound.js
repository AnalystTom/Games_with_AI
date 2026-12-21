// A quiet procedural score. Nothing is loaded from the network or played until
// sound is invited. Noise filtered at two scales makes the rush of the lake.
let audio,master,wet,out,muted=true,tuneTimer,nextBird=0;
function connectSound(){
 const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;
 audio=new Audio();master=audio.createGain();master.gain.value=0;out=audio.createDynamicsCompressor();out.threshold.value=-12;
 master.connect(out);out.connect(audio.destination);
 let delay=audio.createDelay(.7),echo=audio.createGain(),tone=audio.createBiquadFilter();tone.frequency.value=2300;
 delay.delayTime.value=.329;echo.gain.value=.248;delay.connect(tone);tone.connect(echo);echo.connect(delay);echo.connect(master);wet=delay;
 const N=audio.sampleRate*7,buffer=audio.createBuffer(2,N,audio.sampleRate);
 for(let ch=0;ch<2;ch++){
  let data=buffer.getChannelData(ch),last=0;
  for(let j=0;j<N;j++){let n=Math.random()*2-1;last=.943*last+.057*n;data[j]=.33*n+1.36*last}
 }
 let src=audio.createBufferSource();src.loop=true;src.buffer=buffer;
 for(let [hz,q,vol] of [[317,.61,.117],[2231,.72,.02]]){
    let filter=audio.createBiquadFilter(),level=audio.createGain(),mod=audio.createOscillator(),amt=audio.createGain();filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
    level.gain.value=vol;mod.frequency.value=hz>500?.161:.079;amt.gain.value=vol*.29;mod.connect(amt);amt.connect(level.gain);mod.start();src.connect(filter);filter.connect(level);level.connect(master);
 }
 src.start();return true;
}
function voice(f,amp,attack,duration,delay=0,to=0){
 if(muted||!audio||audio.state==='closed')return;
 const now=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();
 o.type='sine';o.frequency.setValueAtTime(f,now);
 if(to)o.frequency.exponentialRampToValueAtTime(to,now+duration*.64);
 g.gain.setValueAtTime(.00001,now);g.gain.exponentialRampToValueAtTime(amp,now+attack);g.gain.exponentialRampToValueAtTime(.00001,now+duration);
 o.connect(g);g.connect(master);g.connect(wet);o.start(now);o.stop(now+duration+.05);
}
function pluck(f,volume=1,delay=0){
 for(let [k,a,d] of [[1,.167,3.6],[2.001,.062,2.3],[3.003,.041,1.8],[4.006,.017,.9],[5.03,.006,.7]])voice(f*k,a*volume,.015,d,delay,f*k*.997);
}
// Five short themes, with different envelopes and attacks. The grainy lake
// track stays continuous as the visitor moves from one shore to the next.
const airs=[
  {root:146.832,pitches:[0,3,5,7,10,12,15,17],line:[0,7,12,15,14,12,7,5],step:.267},
  {root:164.814,pitches:[0,2,4,7,9,12,14,16],line:[0,7,12,14,16,19,21,19,16,14,12],step:.166},
  {root:195.998,pitches:[0,2,5,7,9,12,14,17],line:[0,7,12,17,16,12,9,7,12],step:.145},
  {root:164.814,pitches:[0,1,4,5,7,8,11,12],line:[12,16,19,20,19,16,13,12,7,12],step:.18},
  {root:130.813,pitches:[0,2,5,7,10,12,14,17],line:[0,7,10,12,17,14,10,7,12],step:.279}
];
function shoreNote(id,semitones,level,when=0){
 const f=airs[id].root*2**(semitones/12);
 if(id===0){
    for(let j of [1,2,3,4])voice(f*j,.126*level/j**1.37,.021,3.3/j**.71,when);
    voice(f*1.006,.04*level,.041,3.8,when);
 }else if(id===1){
    for(let j of [1,2,3,4.017,5.02])voice(f*j*.986,.126*level/j**.93,.021,3.83/j**.824,when,f*j);
    voice(f/2,.041*level,.23,4.1,when);
 }else if(id===2){
    pluck(f,level,when);voice(f*2.003,.038*level,.003,.549,when);
 }else if(id===3){
   for(let d of [1,1.0032])for(let r of [1,2.003,3.004,4.013])voice(f*r*d,.083*level/r**1.197,.009,4.46/r**.574,when);
 }else{
    voice(f*.993,.136*level,.091,2.29,when,f);voice(f*2,.029*level,.121,1.58,when);voice(f*3,.017*level,.012,.86,when);
 }
}
function sing(id=mode){
 if(muted)return;
 if(PLANS===SHORES){
   const a=airs[id];a.line.forEach((v,i)=>shoreNote(id,v,.74-.021*i,i*a.step+(i>4?.144:0)));
   if(id===0||id===4)voice(.5*a.root,.079,.19,5.26);
   if(id===1)for(let [r,v,d] of [[1,.124,7.8],[1.008,.093,6.29],[2.399,.042,4.93],[3.099,.034,2.81],[4.14,.027,3.1]])voice(329.63*r,v,.012,d);
   if(id===3)for(let j=0;j<12;j++)voice(586+j*83,.017,.008,.337,.036+j*.108,1208+j*104);
   return;
 }
 const root=[146.83,196,164.81,220,130.81][id];
 if(id===0){
   for(let [r,v,d] of [[.5,.104,6],[1,.23,8.8],[1.003,.096,6.4],[2.01,.059,6.2],[2.397,.082,5.4],[2.899,.05,4.5],[3.98,.035,2.6],[5.373,.046,2.1],[6.14,.031,1.39]])voice(root*r,v,.012,d);
 }else{
   const notes=[[1,1.5],[1,1.49,2,.75],[1,.75,1.124,1.5],[1.5,1.689,2,2.255,3],[1,1.5,2,2.524,3,4,4.5,6]][id];
   notes.forEach((q,j)=>pluck(root*q,.6+.09*cos(j),j*(id===4?.133:.243)));
 }
}
function chirp(){
 if(muted||performance.now()<nextBird)return;nextBird=performance.now()+3700;
 voice(1487,.024,.043,.356,0,3083);voice(3187,.019,.026,.292,.17,2471);voice(2275,.023,.031,.221,.43,3512);
}
function music(){
 clearTimeout(tuneTimer);if(muted)return;
 if(!document.hidden&&PLANS===SHORES){
  const a=airs[mode],i=floor(Math.random()*5);
  shoreNote(mode,a.pitches[i],.32);shoreNote(mode,a.pitches[i+2],.263,.466);
  if(Math.random()>.56)shoreNote(mode,a.pitches[i+3],.227,1.07);
  if(Math.random()<.25)chirp();
 }else if(!document.hidden){let f=[146.832,196,164.814,220,130.813][mode]*[1,1.124,1.26,1.5,1.68,2][floor(Math.random()*6)];
  pluck(f,.29);if(Math.random()>.42)pluck(f*1.5,.226,.524);if(Math.random()<.18)chirp();
 }
 tuneTimer=setTimeout(music,3360+Math.random()*5220);
}
function lakeSound(){
 if(!audio||muted)return;
 master.gain.setTargetAtTime(document.hidden?0:.45,audio.currentTime,.227);
}
async function soundToggle(){
 if(!audio&&!connectSound()){notify('Sound is not supported in this browser');return}
 if(muted){try{await audio.resume()}catch{notify('This browser has blocked sound');return}}
 muted=!muted;
 if(muted){master.gain.setTargetAtTime(0,audio.currentTime,.168);clearTimeout(tuneTimer)}else{lakeSound();music()}
 const button=$('sound');button.setAttribute('aria-pressed',String(!muted));button.setAttribute('aria-label',muted?'Turn sound on':'Mute sound');button.querySelector('.tip').textContent=muted?'Sound on':'Mute sound';
}
