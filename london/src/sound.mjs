// Westminster, at ear level. All clocks except the final mute fade are audio or
// simulation clocks. No samples, worklets, global listener or scene mutations.
const {PI, sin, cos, exp, abs, hypot, min, max} = Math;
import {underCover,signal,streetScore,concert} from './score.mjs';
import {inCar} from './wireless.mjs';
const turn = 2 * PI, rate = 24000;
const unit = x => min(1, max(0, x));
const smooth = x => { x = unit(x); return x*x*(3-2*x); };
const stepIndex = phase => Math.floor((phase + PI/2)/turn);
function random(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}
function mono(c, seconds, fill) {
  const b = c.createBuffer(1, Math.round(seconds * rate), rate);
  fill(b.getChannelData(0));
  return b;
}

// A single casting, transposed like a family of bells: hum, split prime,
// minor tierce, quint, nominal and much shorter-lived modes at the lip.
// Damped second-order recurrences keep this off the real-time audio thread.
function casting(c) {
  return mono(c, 3.9, a => {
    for (const [multiple, strength, decay] of [
      [.497,.38,.94], [1,.81,.71], [1.004,.27,.82], [1.191,.39,.52],
      [1.505,.19,.4], [2.007,.5,.31], [2.019,.16,.24], [2.69,.21,.175],
      [3.025,.17,.124], [4.155,.13,.09], [5.46,.1,.052], [6.85,.084,.038]
    ]) {
      const w = turn * 329.63 * multiple / rate, r = exp(-1/(rate*decay));
      const k = 2*r*cos(w), d = r*r;
      let y = strength*sin(w)*r, last = 0;
      for (let i=1; i<a.length; i++) {
        a[i] += y;
        const next = k*y-d*last;
        last = y; y = next;
      }
    }
    for (let i=0; i<a.length; i++) a[i] *= .42 * min(1, i/135, (a.length-i)/1800);
  });
}

// Uneven combustion pulses, not a held oscillator. The firing order, load
// jitter and breath between cylinders survive changes in playback rate.
function motor(c, rand) {
  return mono(c, 2.7, a => {
    let phase = 1, step, power, stroke = 0;
    for (let i=0; i<a.length; i++) {
      if (phase >= 1) {
        phase -= 1;
        step = (44 + 5*rand() + 1.4*sin(stroke*.21))/rate;
        power = (.74 + .38*rand()) * (++stroke%3 ? .82 : 1.15);
      }
      a[i] = min(1, i/120, (a.length-i)/120) * power * exp(-4.2*phase) *
        (.7*sin(turn*phase*1.45) + .31*sin(turn*phase*3.34) + .83*(rand()-.5));
      phase += step;
    }
  });
}

function gain(c, level) {
  const g = c.createGain(); g.gain.value = level; return g;
}
function filter(c, type, hz, q) {
  const b = c.createBiquadFilter();
  b.type = type; b.frequency.value = hz; b.Q.value = q;
  return b;
}
function panTo(c, pan, destination) {
  const p = c.createStereoPanner(); p.pan.value = pan; p.connect(destination); return p;
}
function ease(param, value, now, tau) {
  param.setTargetAtTime(value, now, tau);
}

// Short stereo return shared by everything: hard early bounces from opposite
// walls, then a darker, decorrelated tail. No feedback or per-emitter HRTF.
function reflections(c, input, out, rand) {
  const sr = c.sampleRate, ir = c.createBuffer(2, Math.ceil(sr*.72), sr);
  for (let ch=0; ch<2; ch++) {
    const data = ir.getChannelData(ch);
    for (let i=Math.floor(sr*.035); i<data.length; i++) {
      data[i] = (rand()-.5) * .012 * Math.sqrt(48000/sr) * exp(-10*i/sr);
    }
    for (const [ms, level] of [[23,.36],[49,-.24],[83,.18],[119,.1]]) {
      data[Math.floor((ms + ch*7 + rand()*5)*sr/1000)] += level;
    }
  }
  const send = gain(c, .13), room = c.createConvolver();
  send.channelCount = 1; send.channelCountMode = 'explicit';
  room.normalize = false; room.buffer = ir;
  input.connect(send).connect(filter(c,'lowpass',3100,-3)).connect(room).connect(out);
  return send.gain;
}

class Mix {
  constructor(c, world) {
    this.c = c; this.world = world;
    this.rand = random(0x1859);
    const material = random(0x1630);
    this.noise = mono(c, 5.7, a => {
      for (let i=0; i<a.length; i++) a[i] = 2*material()-1;
    });
    this.bronze = casting(c);
    this.engine = motor(c, material);
    this.master = gain(c, 0);
    this.field = gain(c, 1);
    this.bed = gain(c, 1); this.bed.connect(this.field);
    const floor = filter(c,'highpass',36,-3), safety = c.createWaveShaper();
    // Unity small-signal slope, bounded even if every cue lands together.
    safety.curve = Float32Array.from({length:2049}, (_,i) => .77*Math.tanh((i/1024-1)/.77));
    this.field.connect(floor).connect(safety).connect(this.master).connect(c.destination);
    this.room = reflections(c, this.field, floor, material);
    this.tower = filter(c,'lowpass',3000,-3);
    this.distance = gain(c, .87);
    this.bearing = panTo(c, 0, this.field);
    this.tower.connect(this.distance).connect(this.bearing);
    this.layers = new Map(); this.shots = new Map(); this.lastAction = new Map();
    this.cars = [null,null]; this.bike = null;
    const {time,step,lost} = world.trip;
    this.next = {gull:time+8+this.rand()*6, lap:time+1.7, wood:time+2.3, toll:time+45};
    this.lastUpdate = -1; this.paused = false;
    this.step = stepIndex(step); this.era = world.trip.area||lost;
    this.lastTime = time;
  }

  changeEra(trip) {
    const zone=trip.area||trip.lost;
    if (this.era===zone) return;
    this.era = zone;
    this.next.song=trip.time+.39;this.next.wheels=trip.time+.91;this.next.station=trip.time+1.72;
    // Fade the previous century before starting the new chapter cue. This
    // also cancels any as-yet unstruck quarter bells on the audio timeline.
    const t = this.c.currentTime;
    for (const [s,g] of this.shots) {
      if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t);
      else g.cancelScheduledValues(t);
      ease(g,0,t,.009); s.stop(t+.06);
    }
    this.shots.clear(); this.cars.fill(null); this.bike = null;
    this.next.toll = trip.time+35+this.rand()*26;
    this.next.wood = trip.time+1.5;
  }

  mute(immediate) {
    const t = this.c.currentTime, end = t + (immediate ? 0 : .045);
    if (immediate) this.master.gain.setValueAtTime(0,t);
    else ease(this.master.gain,0,t,.006);
    for (const s of this.shots.keys()) s.stop(end);
    this.shots.clear();
    for (const v of this.layers.values()) v.src.stop(end);
    this.layers.clear(); this.lastAction.clear(); this.cars.fill(null); this.bike = null;
    this.step = this.prevSpeed = undefined; this.lastUpdate = -1;
  }

  // Only materialise audible bands. Unused ones coast down, then retire.
  layer(key, hz, q, level, pan, tau=.18, speed=1, engine=false) {
    const {c, layers} = this, t = this.now;
    let v = layers.get(key);
    if (level < .0001) return;
    if (!v) {
      const src = c.createBufferSource(), amp = gain(c,0);
      src.buffer = engine ? this.engine : this.noise; src.loop = true;
      const drift = engine ? 1 : .92+.16*this.rand();
      src.playbackRate.value = speed*drift;
      const band = filter(c,engine?'lowpass':'bandpass',hz,q), side = panTo(c,pan,this.bed);
      src.connect(band).connect(amp).connect(side);
      src.start(t, this.rand()*src.buffer.duration);
      layers.set(key, v = {src,amp,band,side,drift,pan,hz,speed});
    }
    v.seen = t; v.fading = false;
    ease(v.amp.gain,level,t,tau);
    if (abs(v.pan-pan)>.003) ease(v.side.pan,v.pan=pan,t,.055);
    if (abs(v.hz-hz)>1) ease(v.band.frequency,v.hz=hz,t,.095);
    if (abs(v.speed-speed)>.001) {
      v.speed = speed; ease(v.src.playbackRate,speed*v.drift,t,.09);
    }
  }

  // A sustained pitch changes continuously with the emitter, rather than
  // restarting a note at each frame. Uses the same fade/mute path as beds.
  tone(key, hz, level, pan, tau=.035) {
    if(level<.0001)return;
    const {c,layers}=this,t=this.now;
    let v=layers.get(key);
    if(!v){
      const src=c.createOscillator(),amp=gain(c,0),side=panTo(c,pan,this.bed);
      src.frequency.value=hz;src.connect(amp).connect(side);src.start(t);
      v={src,amp,side};layers.set(key,v);
    }
    v.seen=t;v.fading=false;
    ease(v.amp.gain,level,t,tau);ease(v.src.frequency,hz,t,tau*.73);ease(v.side.pan,pan,t,.065);
  }

  // One envelope per transient, including the delayed notes of a phrase.
  strike(source, output, at, level, rise, length, offset=0) {
    if (this.shots.size >= 56) return;
    const env = gain(this.c,0), g = env.gain;
    g.setValueAtTime(0,at);
    g.linearRampToValueAtTime(level,at+rise);
    g.exponentialRampToValueAtTime(max(.000001,level*.003),at+length);
    source.connect(env).connect(output);
    this.shots.set(source,g);
    source.onended = () => this.shots.delete(source);
    if (source.buffer) source.start(at,offset); else source.start(at);
    source.stop(at+length+.008);
  }
  brush(delay, hz, q, level, rise, length, pan, endHz=hz) {
    const t = this.c.currentTime+delay, s = this.c.createBufferSource();
    s.buffer = this.noise; s.loop = true;
    const b = filter(this.c,'bandpass',hz,q);
    b.frequency.setValueAtTime(hz,t); b.frequency.exponentialRampToValueAtTime(endHz,t+length);
    b.connect(panTo(this.c,pan,this.field));
    this.strike(s,b,t,level,rise,length,this.rand()*this.noise.duration);
  }
  note(delay, hz, level, length, pan=0, endHz=hz, rise=.005) {
    const t = this.c.currentTime+delay, s = this.c.createOscillator();
    s.frequency.setValueAtTime(hz,t); s.frequency.exponentialRampToValueAtTime(endHz,t+length);
    this.strike(s,panTo(this.c,pan,this.field),t,level,rise,length);
  }
  azimuth(dx,dz) {
    return .91*(dx*this.rx+dz*this.rz)/max(2,hypot(dx,dz));
  }
  locate() {
    const {camera,trip} = this.world, {x,z} = camera.position;
    // Three's camera right vector is column zero, not the avatar heading.
    const m = camera.matrixWorld?.elements;
    this.rx = m ? m[0] : cos(trip.yaw || 0);
    this.rz = m ? m[2] : sin(trip.yaw || 0);
    const dx = -x, dz = (trip.lost ? -186 : 26)-z;
    const dist = hypot(dx,dz,55), t = this.c.currentTime;
    ease(this.bearing.pan,this.azimuth(dx,dz),t,.065);
    ease(this.tower.frequency,1000+3600/(1+dist/175),t,.16);
    ease(this.distance.gain,.38+.76/(1+dist/225),t,.21);
  }
  bell(delay, hz, strength) {
    if (this.shots.size>=56) return;
    const {c} = this, s = c.createBufferSource(), t = c.currentTime+delay;
    s.buffer = this.bronze; s.playbackRate.value = hz/329.63;
    const amp = gain(c,strength);
    s.connect(amp).connect(this.tower);
    this.shots.set(s,amp.gain); s.onended = () => this.shots.delete(s);
    s.start(t);
  }

  action(name) {
    const t = this.c.currentTime, trip = this.world.trip;
    this.changeEra(trip);
    const wait = name==='start' ? 7 : name==='bell' ? 2.8 : .13;
    if (t-(this.lastAction.get(name) ?? -100)<wait) return;
    this.lastAction.set(name,t);
    if(signal(this,name,trip))return;
    switch (name) {
      case 'ringing': {
        // A double mechanical trill bouncing off the empty shop fronts.
        const p=this.azimuth(-23-trip.who.x,-342-trip.who.z);
        for(const at of [0,.56])for(let i=0;i<8;i++){
          const f=i%2?1052:879,d=at+i*.043;
          this.note(d,f,.016,.12,p);this.note(d,f*2.37,.006,.091,p);
        }
        break;
      }
      case 'handset': {
        this.brush(0,461,1.2,.23,.001,.088,.08,256);
        this.note(.046,438,.023,.224);this.note(.049,351,.023,.235);
        this.note(.4,948,.021,.134);break;
      }
      case 'start': {
        this.locate();
        // Make space for the opening quarter rather than raising its level.
        ease(this.bed.gain,.72,t,.09); ease(this.bed.gain,1,t+3.17,.63);
        if (trip.city&&trip.weather===4) this.bell(.08,196,.094);
        else if (trip.lost) this.bell(.2,222,.126);
        else if (trip.area) this.note(.07,493.88,.026,.39);
        else [415.3,369.99,329.63,246.94].forEach((hz,i) => this.bell(.16+i*.88,hz,.165));
        this.next.toll = trip.time+57+this.rand()*38;
        break;
      }
      case 'bell':
        this.locate(); this.bell(.04,trip.lost ? 222 : 164.81,.214);
        this.next.toll = trip.time+61+this.rand()*42; break;
      case 'shutter':
        for (const d of [0,.072]) {
          this.brush(d,1850,1.1,.29,.002,.058,-.1,740);
          this.note(d+.009,456,.04,.061,.08,168);
        }
        this.brush(.095,3300,.8,.058,.025,.137,.12); break;
      case 'board':
        this.brush(0,134,.8,.68,.026,.42,-.18,71);
        this.brush(.09,712,.76,.21,.12,.76,.51,1640); break;
      case 'deck':
        this.brush(0,155,1.2,.48,.004,.193,-.24,66);this.note(.014,97,.073,.194,-.21,41);
        this.brush(.06,1515,.94,.22,.045,.52,.27,454);break;
      case 'arc':
        this.brush(0,1186,.8,.124,.177,.478,-.43,611);this.brush(.246,316,.81,.15,.08,.313,.39,770);break;
      case 'catch':
        this.brush(0,203,1.4,.64,.003,.13,.36,91);this.note(.012,798,.039,.18,.27,698);
        this.note(.021,1711,.014,.16,.41,1604);this.brush(.051,1407,1.2,.161,.003,.17,.29,795);break;
      case 'bus': case 'stepOff':
        this.brush(.018,2800,.75,.114,.05,.58,-.56,690);
        this.brush(.23,203,1.4,.4,.01,.18,-.41);
        if (name==='bus') this.note(.14,695,.026,.33,.34,689);
        break;
      case 'chapter':
        this.brush(0,310,.74,.17,.143,.79,.13,1180);
        this.note(.12,trip.lost?247:330,.024,.75,-.16); break;
      case 'parcel':
        for(const [i,f] of [659.25,830.61,987.77].entries())this.note(i*.074,f,.034,.41,-.06);
        this.brush(.038,1661,1.62,.087,.018,.16,.32,3210);break;
      case 'gate': {
        const f = [493.88,554.37,659.25,739.99][((trip.take?.leg||trip.gate||1)-1)%4];
        this.note(0,f,.052,.42); this.note(.029,f*2.006,.018,.23,.17);
        break;
      }
      case 'finish':
        [329.63,415.3,493.88,659.25].forEach((f,i) => {
          this.note(.13+i*.144,f,.049,1.37,i*.12-.2);
          this.note(.13+i*.144,2.01*f,.012,.43,.21-i*.13);
        }); break;
      case 'miss':
        this.note(0,311.13,.043,.58,.1,307);
        this.note(.215,246.94,.037,1.12,-.08,232); break;
    }
  }

  foot(trip, wet) {
    // The camera rides sin(step). One contact per trough, not per half-cycle.
    const n = stepIndex(trip.step), v = trip.who.speed;
    if (this.step !== undefined && n>this.step && v>.23 && !trip.who.jump?.air && !trip.riding && !trip.boating && !trip.driving && !trip.photo) {
      const rand = this.rand, side = (n%2 ? .17 : -.17), run = unit((v-2)/3.8);
      const weight = (.81+.29*rand()+.32*run)*(.55+.45*unit(v/1.6));
      const boards=trip.area==='crystal'&&trip.who.z<62;
      const heel = (boards?232:trip.lost ? 176 : 119) + 31*rand();
      if(boards){this.note(.016,343,.019*weight,.146,side,277);this.brush(.028,436,4,.107*weight,.004,.11,side,173)}
      this.brush(0,heel,1.05,.47*weight,.006,.157,side,86);
      this.note(0,heel,.027*weight,.085,side,58);
      this.brush(.043-run*.015,764+rand()*470,1.12,.165*weight,.011,.142,side,437);
      this.brush(.082,621,.63,.049*weight,.057,.227,-side,1506); // coat
      if (wet>.21) {
        this.brush(.012,2240+rand()*700,.84,.105*weight*wet,.013,.177,side,4600);
        if (rand()<wet*.57) this.brush(.07,4250,2,.073*wet,.003,.077,side,2120);
      } else this.brush(.014,3300,1.4,.042*weight,.006,.071,side);
    }
    this.step = n;
  }

  traffic(trip, wet, city, dt) {
    const {x,z} = this.world.camera.position;
    let first, second, cycle;
    // Keep only two foreground tyre tracks and one freewheel. Favour cars
    // already voiced so crossing lanes don't continually exchange channels.
    for (const v of this.world.traffic?.vehicles || []) {
      if (v.visible===false || trip.riding && v===trip.bus) continue;
      const dx = v.x-x, dz = v.z-z, d2 = dx*dx+dz*dz;
      if (!(d2<54*54)) continue;
      const bus = v.type==='bus', d = Math.sqrt(d2);
      const score = d*(bus?.73:1)*(this.cars.some(p=>p?.v===v)?.83:1);
      const item = {v,d,score,pan:this.azimuth(dx,dz),bus};
      if (/cycl|bike|bici/i.test(v.type)) {
        if (!cycle || d<cycle.d) cycle = item;
      } else if (!first || score<first.score) { second = first; first = item; }
      else if (!second || score<second.score) second = item;
    }
    if (first && (first.v===this.cars[1]?.v || (second && second.v===this.cars[0]?.v))) {
      [first,second] = [second,first];
    }
    for (let i=0; i<2; i++) {
      const was = this.cars[i], voice = this.cars[i] = i ? second : first;
      if (!voice) continue;
      const {d,pan,v,bus} = voice;
      const speed = unit(abs(v.speed || 0)/10.5);
      const near = 1/(1+(d/(bus?11:7.7))**2);
      const close = (was?.v===v) ? max(-1,min(1,(was.d-d)/(dt*16))) : 0;
      const doppler = 1+.061*close;
      const force = city*near*(.12+.88*speed);
      this.layer('tyre'+i,(590+near*870+wet*840+close*140)*doppler,.74,
        force*(.105+.061*wet),pan,.084,doppler);
      this.layer('road'+i,(bus?88:157)*doppler+speed*31,.94,
        force*(bus ? .43 : .29),pan,.115,doppler);
      if (bus && near>.17) {
        this.layer('diesel'+i,361,-3,.108*force,pan,.12,doppler*(.71+.53*speed),true);
      }
    }
    if (cycle && cycle.d<14) {
      const {v,d,pan} = cycle, amp = city/(1+(d/5)**2);
      this.layer('spokes',3120,1.63,.062*amp,pan,.06);
      if (d<8 && v!==this.bike && trip.time>(this.next.bike || 0)) {
        this.bike = v; this.next.bike = trip.time+3;
        for (let j=0; j<7; j++) this.brush(j*.031,2300+this.rand()*900,2,.07*amp,.001,.024,pan);
        if (this.rand()<.45) {
          this.note(.03,1715,.024*city,.5,pan); this.note(.112,2296,.013*city,.39,pan);
        }
      }
    } else this.bike = null;
  }

  ride(trip, dt) {
    const boat = trip.boating, v = boat ? trip.launch.speed : trip.who.speed;
    const delta = this.prevSpeed===undefined ? 0 : v-this.prevSpeed;
    this.prevSpeed = v;
    const speed = unit(abs(v)/(boat?21.5:13));
    // Invert Trip.boat's speed integration: propeller torque comes up before
    // the hull planes, and comes off while the wake is still at full volume.
    const load = boat ? unit(abs(delta/dt+.434*(v-delta))/10.413) : .38;
    const rev = (boat ? .78+1.72*speed+.51*load : .7+.5*speed)
      * (1+.009*sin(trip.time*5.31)+.013*sin(trip.time*1.82));
    this.layer('motor',boat?510+load*920:377,-3,boat ? .132+.112*load : .109,-.08,.094,rev,true);
    this.layer('drive',109+speed*83,.89,.14+.15*speed,.12,.14,rev);
    if (boat) {
      const lean = max(-1,min(1,(trip.launch.roll || 0)*6));
      this.layer('spray',960+speed*1340,.74,speed*(.09+.017*sin(trip.time*4)),lean*.78,.12);
      if (abs(delta)>3.5 && delta*v>0) {
        this.brush(0,103,.77,.71,.013,.51,0);
        this.brush(.05,530,.8,.27,.08,.74,lean*.65,2210);
      }
    } else {
      this.layer('cabin',435,.78,.104*speed,.42);
      if (speed>.2 && this.due('seam',1.6,3.7)) {
        for (const t of [0,.31]) this.brush(t,111,.9,.29*speed,.01,.213,-.4,73);
      }
    }
  }

  due(key,low,high) {
    const t = this.world.trip.time;
    if (t<(this.next[key] ?? 0)) return false;
    this.next[key] = t+low+(high-low)*this.rand();
    return true;
  }
  gull(level) {
    const pan = this.rand()*1.56-.78, hz = 720+this.rand()*173;
    for (let i=0; i<2; i++) {
      const t = this.c.currentTime+i*.44, s = this.c.createOscillator();
      const f = hz*(1-i*.16);
      s.frequency.setValueAtTime(.76*f,t);
      for (const [d,k] of [[.063,1.32],[.11,1.2],[.154,1.24],[.24,1.04],[.39,.73]]) {
        s.frequency.exponentialRampToValueAtTime(f*k,t+d);
      }
      this.strike(s,panTo(this.c,pan*(1-i*.28),this.field),t,level*(i?.008:.015),.081,.48);
    }
    this.brush(.04,hz*1.27,4.7,.08*level,.08,.36,pan,hz*.8);
  }
  market(t) {
    this.layer('arcade',365+76*sin(.63*t),1.45,.082,-.53);
    this.layer('stalls',882+160*sin(.92*t),1.94,.046,.52);
    if (this.due('hawker',2.2,5.2)) {
      // A pitched, breathy call through two moving vowel resonances. Short
      // enough to suggest a passing conversation, never intelligible words.
      const pan = this.rand()*1.6-.8, f = 119+this.rand()*82;
      for (const d of [0,.19+.08*this.rand()]) {
        const at = this.c.currentTime+d, s = this.c.createOscillator();
        s.type = 'sawtooth';
        s.frequency.setValueAtTime(f,at);
        s.frequency.exponentialRampToValueAtTime(f*(d ? .94 : 1.17),at+.092);
        s.frequency.exponentialRampToValueAtTime(f*.81,at+.314);
        const mouth = gain(this.c,1), out = panTo(this.c,pan,this.field);
        for (const hz of [d ? 483 : 690, d ? 1178 : 1594]) {
          const b = filter(this.c,'bandpass',hz,4.6);
          b.frequency.setValueAtTime(hz,at);
          b.frequency.exponentialRampToValueAtTime(hz*.72,at+.3);
          mouth.connect(b).connect(out);
        }
        this.strike(s,mouth,at,.054,.065,.394);
        this.brush(d,1570,4,.073,.041,.24,pan,844);
      }
    }
    if (this.due('wood',3,8)) {
      const p = this.rand()*1.46-.73;
      for (const d of [0,.126,.42,.59]) {
        this.brush(d,328+this.rand()*160,2,.21,.004,.135,p,186);
        this.note(d,207+49*this.rand(),.014,.09,p,155);
      }
    }
  }

  arcade(x,z,t,level){
    const p=this.azimuth(-33-x,-361-z);
    this.layer('shutters',231+Math.sin(t*.71)*9,3.2,.044*level,p,.44);
    if(this.due('videoLibrary',5.22,6.74)){
      // A slow, original four-chord figure leaking through a shutter. No
      // audio samples; a detuned fourth harmonic lends a little tape drift.
      const c=this.chord=(this.chord??-1)+1;
      const chord=[[0,7,10,14],[5,12,15,19],[2,9,14,17],[-3,4,9,14]][c%4];
      for(const [j,n] of chord.entries()){
        const f=146.832*2**(n/12),at=[0,.28,.82,1.69][j];
        this.note(at,f,.017*level,4.61,p,f*.998,.53);
        this.note(at+.08,4.01*f,.0042*level,2.35,-p,f*3.985,.27);
      }
    }
    const glow=1/(1+.094*((x+12)**2+(z+344)**2));
    if(glow>.035&&this.due('brazier',.19,1.1)){
      const pan=this.azimuth(-12-x,-344-z);
      this.brush(.01,1870,2.4,.13*glow,.002,.062,pan,544);
      this.brush(.078,2891,2,.067*glow,.008,.217,pan,1211);
    }
  }
  neighbourhood(key,t,x,z,shower){
    if(key==='hill'){
      // Open air: the traffic is distant, with a gust in the tree crowns and
      // a short exchange between two songbirds on opposite sides of the walk.
      const canopy=.043+.028*sin(.37*t+sin(.71*t));
      this.layer('leaves',2670+510*sin(t*.59),.58,canopy,-.67,.49);
      this.layer('grass',988+188*sin(t*.36),.76,canopy*1.3,.53,.48);
      if(shower<.32&&this.due('wren',4.4,10.3)){
        const p=this.azimuth(-33-x,-31-z);
        for(const [i,f] of [2680,2312,3018,2666,2252].entries()){
          this.note(.116*i,f,.0088,.109,p,f*(i%2?.82:1.19),.017);
          if(i<3)this.note(1.11+.122*i,f*.76,.005,.093,-p*.9,f*.89,.02);
        }
      }
      return;
    }
    const yuletide=key==='oxford',station=key==='kings';
    const bustle=yuletide?1.33:station?1:.62;
    for(const s of [-1,1]){
      const ebb=.72+.27*sin(.76*t+s*1.36+sin(t*.373));
      this.layer('voices'+s,464+102*ebb,1.24,bustle*(.091+.043*ebb),.68*s,.17);
      this.layer('sibilance'+s,1172+267*sin(1.4*t+s),1.86,bustle*ebb*.049,.53*s,.13);
    }
    if(this.due('nearby',.54/bustle,1.95/bustle)){
      const s=this.rand()*1.82-.91,base=246+this.rand()*214;
      for(let i=0;i<3;i++)this.brush(i*.16,base*(1+i*.192),2.7,.087,.025,.19,s,base*(i===1?1.42:.93));
    }
    if(yuletide){
      // An original glockenspiel figure from a passing shop doorway. Let the
      // high partials decay faster than the body of the note.
      if(this.due('song',7.5,12.6)){
        const p=this.azimuth(-32-x,2-z),gain=.014+.016/(1+Math.abs(x+32)/21);
        const melody=this.rand()<.5?[7,11,14,16,11,9,7]:[0,4,7,9,4,2,0];
        for(const [i,n] of melody.entries()){
          const hz=523.25*2**(n/12),delay=[0,.217,.442,.879,1.32,1.55,1.99][i];
          this.note(delay,hz,gain,.92,p);this.note(delay,hz*2.768,.23*gain,.205,p);
          this.note(delay+.014,hz*.5,.45*gain,1.14,p);
          if(i%2===0)this.brush(delay,7110,.98,.038,.005,.092,p,9600);
        }
      }
    }else if(station){
      const p=this.azimuth(-27-x,-52-z);
      if(this.due('station',12,24)){
        for(const [i,f] of [622.25,466.16,698.46].entries()){
          this.note(.28*i,f,.029,1.14,p);this.note(.28*i+.02,f*1.998,.005,.64,p);
        }
        this.brush(1.49,431,2.44,.084,.47,1.08,p,883);
      }
      if(this.due('wheels',5.2,11.9)){
        this.brush(.01,465,1.1,.124,.27,2.88,p,1395);
        this.brush(.56,2550,15,.087,.51,1.93,p,1090);
        this.brush(2.19,2095,1.32,.066,.076,.83,p,1300);
      }
    }else if(this.due('crossing',7,13)){
      const p=this.azimuth(19-x,-32-z);
      for(let i=0;i<7;i++)this.note(i*.153,1052,.0074,.074,p,1054);
    }
  }

  tick(dt) {
    const {trip,selection,camera} = this.world, t = trip.time;
    const now = this.now = this.c.currentTime, paused = !(dt>0);
    if (this.paused!==paused || this.lastUpdate<0) {
      this.paused = paused; ease(this.field.gain,paused?.16:1,now,.17);
    }
    if (paused) return;
    this.changeEra(trip);
    const indoor=underCover(trip),palace=trip.area==='crystal';
    this.foot(trip,selection.wet*(1-indoor));
    if (now-this.lastUpdate < .048) return;
    const elapsed = this.lastUpdate<0 ? .05 : max(.01,now-this.lastUpdate);
    this.lastUpdate = now;
    const {x,z} = camera.position, {wet,shower,night,day} = selection;
    const {boating,riding,lost} = trip;
    this.locate();
    const river = trip.area ? 0 : boating ? 1 : lost ? .88 : smooth((x+46)/99)*smooth((406-x)/103);
    const arch = boating ? smooth((25-abs(trip.launch.z))/14) : 0;
    const open = (riding?.33:1)*(1-arch*.64)*(1-indoor*.84);
    const gust = (.5+.5*sin(.61*t+1.8*sin(.17*t)))**2;
    const swell = .5+.5*sin(1.414*t+sin(.61*t)+.74*sin(.39*t));
    ease(this.room,.13+.76*arch+(lost?.26:0)+(riding?.09:0)+indoor*(palace?.534:.145),now,.12);
    this.layer('air',179+132*gust,.73,open*(.058+gust*.071+shower*.069),.51*sin(.35*t),.35);
    this.layer('breath',714+210*gust,.82,open*gust*(.025+.038*shower),-.55,.25);
    if(palace)concert(this,trip,x,z,indoor);
    else if (!lost) {
      const precinct=trip.city&&!trip.driving?Math.min(1,Math.max(0,1.83-Math.hypot((x+17.5)/24,(z+349)/28))):0;
      if(precinct>0&&trip.city.phase==='idle')this.arcade(x,z,t,precinct);
      const city = (1-.42*night)*(trip.area==='hill'?.28:boating?.25:riding?.39:1)*(1-.87*indoor)*(1-.75*precinct);
      if(trip.area==='old'||trip.city)streetScore(this,trip,indoor);else this.inShop=false;
      if(trip.area&&indoor<.47)this.neighbourhood(trip.area,t,x,z,shower);
      this.layer('london',97+15*sin(.27*t),.87,city*(.155+.035*sin(.46*t)),.07,.39);
      this.traffic(trip,wet,city,elapsed);
    } else this.market(t);
    if(trip.motor?.active)inCar(this,trip,wet);
    else this.previousGear=undefined;
    if (riding || boating) this.ride(trip,max(.01,t-this.lastTime));
    else this.prevSpeed = undefined;
    // Turn towards the embankment and the foreground wash follows. On the
    // old bridge it squeezes through the gaps between stalls on both sides.
    const bank = lost ? .27*cos(z*.26)*this.rx : boating ? 0 : .52*this.azimuth(174-x,-.1*z);
    const surge=trip.passage?.rapid||0;
    const tide = river*(riding ? .23 : 1)*(lost ? 1.22+.25*cos(.43*z)+surge*1.39 : 1);
    if(trip.passage){
      this.layer('racingwater',392+124*surge,.82,.16+surge*.44,.11*sin(t*2.1),.24);
      this.layer('starlings',84,.91,.16+surge*.34,-.39*sin(t),.31);
      // A wooden knock and the two blade entries belong to the actual stroke,
      // not a timer. In the arch the sculls are folded and this pair goes quiet.
      const wet=trip.passage.stroke>.38;
      if(wet&&!this.dipping){
        this.note(.013,126+7*sin(t),.034,.25,this.rz*.34,83);
        for(const side of [-1,1]){
          const p=this.rz*side*.71,delay=side<0?.019:.053;
          this.brush(delay,574+118*side,1.14,.131,.063,.49,p,1622);
          this.brush(delay+.63,1610,.97,.063,.046,.44,p,630);
        }
      }
      this.dipping=wet;
    }else this.dipping=false;
    this.layer('tide',lost?116:228,.77,tide*(.086+.076*swell),bank-.37,.29);
    this.layer('foam',563+297*swell,.91,tide*(.036+.04*(1-swell)),bank+.47,.19);
    if (tide>.2 && this.due('lap',1.5,4.3)) {
      const pan = bank+this.rand()-.5;
      this.brush(0,452,.94,.126*tide,.16,.83,pan,1170);
      this.brush(.21,1666,1.3,.054*tide,.1,.55,pan,760);
    }
    if (river>.25 && !riding && this.due('gull',16,36)) {
      if (t>6 && this.rand()>.62*night+.28*shower) this.gull(river*(.78+.22*day));
    }
    const rain = shower*(.22+.78*open);
    this.layer('rainL',2570,.69,.048*rain,-.78,.29);
    this.layer('rainR',3760,.74,.04*rain,.79,.32);
    if (rain>.14 && this.due('drops',.19,.51)) {
      this.brush(0,1900+this.rand()*2940,2.1,rain*(.052+.057*this.rand()),.002,.073,this.rand()*1.84-.92,1240);
    }
    // Studio's lightning doublet peaks at .9 and 1.1 on this same clock;
    // wait for propagation and never replay skipped flashes on tab return.
    const phase = (t+12.97)%16.3;
    if (shower>.45 && phase>=2.47 && phase<2.47+min(.32,t-this.lastTime)) {
      const p = .72*sin(.16*t);
      this.brush(0,131,.83,.54,.046,1.22,p,55);
      this.brush(.18,82,.79,.72,.33,3.83,-p*.63,52);
      this.brush(.94,155,1,.28,.23,2.13,p,69);
    }
    this.lastTime = t;
    if (!trip.area&&this.due('toll',61,103)) this.bell(.04,lost?222:164.81,.109);
    for (const [key,v] of this.layers) {
      if (v.seen===now) continue;
      if (!v.fading) { ease(v.amp.gain,0,now,.066); v.fading = true; }
      if (now-v.seen>.6) { v.src.stop(); this.layers.delete(key); }
    }
  }
}

// A separate OfflineAudioContext prints the game's synth to the build diary.
// Its clock never depends on the time the GPU took to render each frame.
export async function mixPrint(frames,fps){
  if(!frames.length)throw Error('No flight recorded');
  const rate=48000,n=frames.length,total=Math.round(rate*n/fps);
  const audio=new OfflineAudioContext(2,total,rate),world={},agents=new Map();
  const use=f=>{
    const vehicles=f.vehicles.map(v=>{
      if(!agents.has(v.id))agents.set(v.id,{});return Object.assign(agents.get(v.id),v);
    });
    Object.assign(world,{camera:f.camera,selection:f.selection,trip:{...f.trip,bus:agents.get(f.trip.busID)},traffic:{vehicles}});
  };
  use(frames[0]);const mix=new Mix(audio,world);
  mix.master.gain.setValueAtTime(.91,0);mix.master.gain.setValueAtTime(.91,Math.max(.002,n/fps-1.21));mix.master.gain.linearRampToValueAtTime(0,n/fps-.003);
  const play=f=>{for(const name of f.cues||[])mix.action(name);mix.tick(1/fps)};
  play(frames[0]);
  const stops=Array.from({length:n-1},(_,i)=>audio.suspend((i+1)/fps));
  const rendering=audio.startRendering();
  for(let i=1;i<n;i++){
    await stops[i-1];const f=frames[i];use(f);play(f);await audio.resume();
  }
  const buffer=await rendering,l=buffer.getChannelData(0),r=buffer.getChannelData(1),pcm=new Int16Array(total*2);let peak=0,sum=0;
  for(let i=0;i<total;i++){
    peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));sum+=l[i]*l[i]+r[i]*r[i];
    pcm[i*2]=Math.round(32767*l[i]);pcm[i*2+1]=Math.round(32767*r[i]);
  }
  if(!(peak>.002&&peak<1))throw Error('Bad audio track: '+peak);
  const b=new Uint8Array(pcm.buffer);let binary='';for(let i=0;i<b.length;i+=16384)binary+=String.fromCharCode(...b.subarray(i,i+16384));
  return {rate,peak,rms:Math.sqrt(sum/(total*2)),pcm:btoa(binary)};
}

export class Soundscape {
  #world; #mix; #on = false; #live = false; #generation = 0;
  #visibility = () => { this.#sync(); };
  constructor(world) { this.#world = world; }

  async enable(on) {
    if (!this.#world) return false;
    if (on && !this.#mix) {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Context) return false;
      let c;
      try {
        c = new Context();
        this.#mix = new Mix(c,this.#world);
        globalThis.document?.addEventListener('visibilitychange',this.#visibility);
      } catch {
        if (c) c.close().catch(()=>{});
        return false;
      }
    }
    this.#on = !!on;
    return this.#sync();
  }
  async #sync() {
    const mix = this.#mix;
    if (!mix) return false;
    const {c} = mix, hidden = !!globalThis.document?.hidden;
    const id = ++this.#generation;
    this.#live = this.#on && !hidden;
    try {
      if (this.#live) {
        // Request resume synchronously in the tap, before any await. Cues can
        // already be queued by action('start') in the same event handler.
        const resume = c.resume();
        ease(mix.master.gain,.82,c.currentTime,.035);
        await resume;
      } else {
        mix.mute(hidden);
        if (!hidden && c.state==='running') await new Promise(resolve=>setTimeout(resolve,55));
        if (id===this.#generation) await c.suspend();
      }
    } catch {
      if (id===this.#generation) this.#live = false;
      return false;
    }
    return this.#live;
  }
  tick(dt) { if (this.#live) this.#mix.tick(dt); }
  action(name) { if (this.#live) this.#mix.action(name); }
  dispose() {
    ++this.#generation;
    this.#live = this.#on = false;
    globalThis.document?.removeEventListener('visibilitychange',this.#visibility);
    if (this.#mix) {
      this.#mix.mute(true);
      this.#mix.c.close().catch(()=>{});
    }
    this.#mix = this.#world = null;
  }
}
