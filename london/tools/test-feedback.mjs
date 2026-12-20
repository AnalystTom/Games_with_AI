// Run with FILE=... to probe an export. Use the live Web Audio graph and the
// real UI. The analyser tees off the final gain: no microphone or audio file.
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const chrome=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']});
try {
 const p=await chrome.newPage({viewport:{width:1060,height:700},reducedMotion:'no-preference'}),issues=[];
 p.on('pageerror',e=>issues.push(e.message));
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,270))});
 p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
 await p.addInitScript(()=>{
  const stats=window.outputTest={nodes:0,cues:[],pulses:[],taps:[],reads:0};
  Object.defineProperty(navigator,'vibrate',{configurable:true,value:n=>{stats.pulses.push(n);return true}});
  const connect=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;
  OscillatorNode.prototype.start=function(...args){stats.nodes++;return start.apply(this,args)};
  AudioNode.prototype.connect=function(dest,...rest){
   const result=connect.call(this,dest,...rest);
   if(dest===this.context.destination&&this.context instanceof AudioContext){
    const tap=this.context.createAnalyser();tap.fftSize=4096;
    connect.call(this,tap);stats.taps.push(tap);
   }
   return result;
  };
 });
 await p.goto(pathToFileURL(resolve(process.env.FILE||'london/work/live.html')).href);
 await p.waitForFunction(()=>window.ready,null,{timeout:70000});
 assert.equal(await p.evaluate(()=>outputTest.taps.length),0);
 await p.evaluate(()=>{const t=GTS.trip,fire=t.onAction;t.onAction=id=>{outputTest.cues.push(id);fire(id)}});
 const press=k=>p.keyboard.press(k),audio=state=>p.waitForFunction(s=>outputTest.taps[0]?.context.state===s,state,{timeout:12000});
 async function listen(scene,ms){
  const sample=await p.evaluate(async ms=>{
   const test=window.outputTest,tap=test.taps[0],c=tap.context,b=new Float32Array(tap.fftSize),start=c.currentTime;
   let n=0,peak=0,sum=0;
   while(c.currentTime<start+ms/1000&&n<120){
    await new Promise(r=>setTimeout(r,33));tap.getFloatTimeDomainData(b);
    for(const v of b){peak=Math.max(peak,Math.abs(v));sum+=v*v}
    n++;
   }
   return {n,seconds:+(c.currentTime-start).toFixed(3),peak:+peak.toFixed(4),rms:+Math.sqrt(sum/(n*b.length)).toFixed(5),osc:test.nodes,taps:test.taps.length,rate:c.sampleRate};
  },ms);
  console.log(scene,sample);assert.equal(sample.taps,1);assert(sample.peak<1&&sample.rms>.0001&&sample.seconds>=ms/1000-.001);
  return sample;
 }
 await p.click('#squareBtn');await audio('running');await listen('Jubilee Square',560);
 await p.waitForFunction(()=>outputTest.cues.includes('ringing'));
 await p.evaluate(()=>{GTS.trip.place({x:-22.6,z:-340.37,yaw:0,pitch:0})});await press('e');await listen('Handset',520);
 assert(await p.evaluate(()=>outputTest.cues.includes('handset')));
 await p.click('#menuBtn');await p.click('#homeBtn');await p.click('#heistBtn');await audio('running');await listen('Street',350);
 await press('Space');await p.waitForFunction(()=>outputTest.cues.includes('touchdown'));await listen('Landing',330);
 assert(await p.evaluate(()=>outputTest.pulses.length>0));
 await press('n');await audio('suspended');await press('n');await audio('running');
 await p.keyboard.down('Shift');await p.keyboard.down('w');await p.waitForFunction(()=>GTS.trip.who.z< -329);await p.keyboard.up('w');await p.keyboard.up('Shift');
 await press('g');await listen('Arcade draw',420);await press('Enter');await listen('Starburst',380);
 assert(await p.evaluate(()=>outputTest.cues.includes('unfold')&&outputTest.cues.includes('comet')&&GTS.trip.city.phase==='idle'));
 await press('e');await listen('Drawer and alarm',650);await p.waitForFunction(()=>GTS.trip.city.stores[0].stage==='ready');
 assert(await p.evaluate(()=>outputTest.cues.includes('alarm')&&outputTest.cues.includes('drawer')&&GTS.trip.city.alarm));
 await p.keyboard.down('e');await listen('Cash bundles',860);await p.waitForFunction(()=>outputTest.cues.includes('snatch'));await p.keyboard.up('e');
 assert.equal(await p.evaluate(()=>outputTest.cues.filter(s=>s==='bundle').length),4);await listen('Sirens',425);
 await p.evaluate(()=>{GTS.world.reduced=true;outputTest.pulses.length=0;outputTest.cues.length=0});
 await press('Space');await p.waitForFunction(()=>outputTest.cues.includes('touchdown'));
 assert.deepEqual(await p.evaluate(()=>[outputTest.pulses,GTS.trip.motion.trauma,!!GTS.trip.motion.flash]),[[],0,false]);
 await p.evaluate(()=>{GTS.world.reduced=false});await p.waitForFunction(()=>outputTest.cues.includes('arrest'),null,{timeout:19000});
 await listen('Arrest',415);assert(await p.evaluate(()=>GTS.trip.city.phase==='busted'&&!GTS.trip.city.alarm));
 await press('r');await press('n');await audio('suspended');await press('n');await audio('running');await p.click('#menuBtn');await p.click('[data-mode="crystal"]');
 const start=await listen('Great Exhibition',540);
 await p.click('#mapBtn');await p.click('[data-jump="6"]');await p.locator('#interact').waitFor({state:'visible'});await press('e');
 await p.waitForFunction(()=>GTS.trip.demo?.id==='clock'&&GTS.trip.time-GTS.trip.demo.start>.38);
 const bells=await listen('Clock',1800);assert(bells.osc>start.osc+4);
 await p.click('#menuBtn');await p.click('[data-mode="pier"]');await listen('Thames',680);
 await press('n');await audio('suspended');assert.deepEqual(issues,[]);
 console.log('Real-time mix/mute/resume, Jubilee phone, till, bag, alarm and reduced feedback passed. Vibration tested as API calls only.');
}finally{await chrome.close()}
