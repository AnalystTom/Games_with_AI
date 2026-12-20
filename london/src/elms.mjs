// Hyde Park, summer 1851. The high fans, low skirts and exposed root flares
// take their cue from the transept engravings in Berlyn & Fowler (1851).
// Original texture studies: python3 london/tools/elmsArt.py
import * as T from 'three';

const V = T.Vector3, C = T.Color, Y = new V(0, 1, 0), X = new V(1, 0, 0);
const {sin, cos, abs, min, max, PI, floor} = Math, TAU = 2 * PI;
const {clamp, lerp, smoothstep} = T.MathUtils;
const polar = (a, r, h = 0) => new V(cos(a) * r, h, sin(a) * r);
const offset = (p, a, r, h = 0) => polar(a, r, h).add(p);
const between = (a, b, t) => a.clone().lerp(b, t);
const ink = (colour, value = 1) => new C(colour).multiplyScalar(value);
function dice(n) {
  return (a = 0, b = 1) => {
    n ^= n << 13; n ^= n >>> 17; n ^= n << 5;
    return a + (b - a) * ((n >>> 0) / 4294967296);
  };
}

// Each group of plants is one indexed batch. The painter supplies the normals
// (including the bent normal field on the two sides of a translucent spray).
class Patch {
  p = []; n = []; uv = []; c = []; idx = [];
  put(p, n, colour, u = 0, v = 0) {
    const i = this.p.length / 3;
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z);
    this.c.push(colour.r, colour.g, colour.b); this.uv.push(u, v);
    return i;
  }
  quad(a, b, c, d) { this.idx.push(a, b, c, a, c, d); }
  build(root, material, name, cast = true, receive = true) {
    const g = new T.BufferGeometry();
    for (const [key, a] of [['position',this.p],['normal',this.n],['color',this.c],['uv',this.uv]])
      g.setAttribute(key, new T.Float32BufferAttribute(a, key === 'uv' ? 2 : 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    const m = new T.Mesh(g, material);
    m.name = name; m.receiveShadow = receive; m.castShadow = cast;
    root.add(m);
    return m;
  }
}

// Parallel-transport a fluted section along the growth line. Greater relief
// and twist on the lower stem, peat stain and occlusion between buttresses.
function branch(out, path, radii, steps, grain, type = '', colour = 0xffffff) {
  const trunk = type === 'bole', root = type === 'root';
  const scale = clamp(radii[0] * 8, .47, 2.34);
  const repeats = max(1, Math.round((trunk ? 4.72 * radii[4] : 3.5 * radii[0])));
  let axis, run = grain;
  for (let i = 0; i < path.length; ++i) {
    const a = path[max(0, i - 1)], p = path[i], b = path[min(i + 1, path.length - 1)];
    const t = b.clone().sub(a).normalize();
    if (!axis) axis = (abs(t.x) < .82 ? X : Y).clone();
    axis.addScaledVector(t, -axis.dot(t)).normalize();
    const cross = new V().crossVectors(t, axis);
    run += p.distanceTo(a) / scale;
    const r = radii[i], slope = (radii[max(0,i-1)] - radii[min(path.length-1,i+1)]) / max(.01, a.distanceTo(b));
    const flare = trunk ? 1 - smoothstep(p.y, .13, 1.88) : 0;
    const dark = (trunk || root) ? .44 + .71 * smoothstep(p.y, .09, .76) : .88;
    const twist = grain + .16 * sin(run * 3.8) + .03 * sin(run * 10);
    for (let j = 0; j <= steps; ++j) {
      const u = j / steps, th = TAU * u;
      const n = axis.clone().multiplyScalar(cos(th)).addScaledVector(cross, sin(th));
      const rough = steps < 6 ? 0 : .044 + .071 * flare;
      const f = th * 6 + twist, g = th * 3 - twist * 1.6, h = th * 11 - 2 * twist;
      const ribs = cos(f) + .88 * sin(g) + .4 * sin(h);
      const pos = p.clone().addScaledVector(n, r * (1 + ribs * rough));
      if (rough) {
        const d = -6 * sin(f) + 2.64 * cos(g) + 4.4 * cos(h);
        n.addScaledVector(new V().crossVectors(t, n), -rough * d * .62);
      }
      n.addScaledVector(t, slope * .57).normalize();
      const ao = dark * (1 + ribs * rough * 1.6) * (1 - max(0, -n.y) * .36);
      const tint = ink(colour, ao);
      if (trunk || root) tint.r *= .83 + .17 * smoothstep(p.y, .21, 1.35);
      const k = out.put(pos, n, tint, u * repeats + grain + .016 * sin(run * 5.2), run);
      if (i && j) out.quad(k - steps - 2, k - steps - 1, k, k - 1);
    }
  }
}

// Twist the blade of each leafy fan about its stem, then fold its two halves
// back at different angles. Origins are on woody branchlets, not billboards.
function spray(out, p, q, width, roll, tile, tint, folded = true) {
  const d = q.clone().sub(p).normalize();
  const side = new V().crossVectors(d, abs(d.y) > .96 ? X : Y).normalize().applyAxisAngle(d, roll);
  const normal = new V().crossVectors(side, d);
  const steps = folded ? 2 : 1;
  for (let i = 0; i <= steps; ++i) {
    const u = i / steps, du = u - .5;
    for (let j = 0; j < 2; ++j) {
      const bow = (i === 1 && folded ? .14 * j : -.045) + du * (j ? .34 : -.29);
      const vertex = (j ? q : p).clone().addScaledVector(side, du * width).addScaledVector(normal, bow * width);
      if (!j) vertex.addScaledVector(d,-.025*width);
      const n = side.clone().multiplyScalar(du * 1.47).addScaledVector(d, j ? .82 : -.21).addScaledVector(normal, .43);
      n.y += .87; n.normalize();
      const c = tint.clone().multiplyScalar(j ? 1.21 : .65);
      const k = out.put(vertex, n, c, (tile % 3 + u) / 3, (2 - floor(tile / 3) + .001 + .998 * j) / 3);
      if (i && j) out.quad(k - 3, k - 1, k, k - 2);
    }
  }
}

function summer(ctx, breeze) {
  const map = ctx.tex('elmsSprigs'); map.anisotropy = 2;
  const m = new T.MeshLambertMaterial({map, vertexColors:true, side:T.DoubleSide, alphaTest:.355});
  m.customProgramCacheKey = () => 'elms-july';
  m.onBeforeCompile = s => {
    s.uniforms.elmTime = breeze;
    s.vertexShader = `uniform float elmTime;\n` + s.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float leaf=fract(uv.y*3.);
      float gust=(.009+.029*step(62.17,abs(position.z)))*smoothstep(.2,4.,position.y)*leaf;
      float wave=dot(position,vec3(1.18,.83,.95));
      transformed.xz += gust*vec2(sin(wave+elmTime*2.1)+.35*sin(3.4*wave+elmTime*3.6),cos(.56*wave+elmTime*1.8));`);
    // The same sky-facing normals illuminate the underside. Let light scatter
    // through the lamina especially when looking into the sun. Shadowing stays
    // on the renderer's normal directional-light path.
    const light = T.ShaderChunk.lights_lambert_pars_fragment.replace(
      'vec3 irradiance = dotNL * directLight.color;', `
      float through=pow(max(0.,dot(-geometryViewDir,directLight.direction)),5.);
      vec3 irradiance = directLight.color*(vec3(.16+.69*dotNL)+vec3(.71,.57,.19)*through);
    `);
    s.fragmentShader = s.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>', light)
      .replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb*=.94/max(.48,diffuseColor.a);`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        normal*=faceDirection;`)
      .replace('#include <opaque_fragment>', `
        // A little sky transmitted through the outer leaves onto shaded ones.
        outgoingLight+=diffuseColor.rgb*vec3(.163,.116,.15);
        #include <opaque_fragment>`);
  };
  return m;
}

// Trunk profile, gnarled root knees, old pruning wounds and the short sprays
// of epicormic growth that hang below the canopy of an old English elm.
function stock(out, green, base, radius, fork, r, fine, bed) {
  const lean = polar(r(0,TAU), radius * r(.57,1.13)), phase = r(0,TAU);
  const trunk = [], widths = [];
  for (const [y,w] of [[-.07,1.86],[.22,1.76],[.38,1.54],[.63,1.28],[.98,1.11],
    [1.42,1.035],[1.82,.99],[2.16,.99],[2.51,1.04],[2.85,1.07],[3.13,.975],
    [3.61,.86],[4.04,.907],[4.51,.82],[4.97,.77],[5.39,.85],[5.77,.76],
    [6.1,.65],[6.48,.61],[6.83,.49],[7.08,.26],[7.36,.045]]) {
    const point = offset(base, phase, sin(y * 1.99) * radius * .152, y * fork);
    point.addScaledVector(lean, y / 6).add(polar(phase + 1.67, .28 * radius * sin(y * .99)));
    trunk.push(point); widths.push(radius * w);
  }
  branch(out, trunk, widths, fine ? 36 : 13, phase, 'bole');
  for (let j = 0; j < (fine ? 9 : 6); ++j) {
    const az = phase + j * TAU / (fine ? 9 : 6) + r(-.26,.26);
    const size = r(.78,1.27), len = bed ? r(1.29,1.76) : r(1.09,1.57);
    const mound = bed ? .235 : 0;
    const path = [offset(trunk[5], az, radius * .48), offset(base,az-.07,radius*.8,mound+.61*size),
      offset(base,az,radius*1.09,mound+.32*size), offset(base,az+.067,len*.58,mound+.11),
      offset(base,az+.04,len*.72,mound+.064),offset(base,az-.052,len*.88,mound+.032),
      offset(base,az-.13,len,mound-.07)];
    branch(out,path,[.21,.43,.49,.375,.247,.139,.054].map(k=>k*radius*size),fine?9:6,az,'root');
    if (fine && j % 2) {
      branch(out,[path[3], offset(base,az+.22,len*.76,mound+.057),offset(base,az+.35,len*.93,mound-.035)],
        [.117,.084,.012],6,phase+j,'root');
    }
  }
  if (fine) for (let k = 0; k < 6; ++k) {
    const i = 6 + 2 * k, az = phase + 2.37 * k, p = trunk[i], dist = widths[i];
    const b = offset(p,az,dist*.981,.127), len = r(.055,.139);
    const rad = r(.121,.208), tip = offset(b,az,len,.064);
    // Overgrown cut, a rolling callus and a slightly hollow, weathered scar.
    branch(out,[offset(p,az,dist*.42,-.13),b,tip,offset(tip,az,.027,.012)],
      [rad*1.48,rad*1.14,rad*.89,rad*.64],11,az,'',0xe4d2ba);
    const n = polar(az,1,.45).normalize(), side = polar(az+PI/2,1), up = new V().crossVectors(side,n);
    for (const [size,depth,c] of [[.705,.026,0x9b8461],[.54,.029,0xefce9c],[.41,.018,0xb49170],[0,.006,0x534336]]) {
      for (let j=0;j<=11;++j) {
        const t = j*TAU/11;
        const q = tip.clone().addScaledVector(n,depth).addScaledVector(side,cos(t)*size*rad).addScaledVector(up,sin(t)*size*rad);
        const v = out.put(q,n,ink(c),.5+q.x,q.y);
        if (j && size<.7) out.quad(v-13,v-1,v,v-12);
      }
    }
    if (k >= 2 && k !== 4) for (let j = 0; j < k + 3; ++j) {
      const a = az + r(-1.51,1.51);
      spray(green,b,offset(b,a,r(.36,.72),r(-.43,.58)),r(.36,.66),r(-1.4,1.4),j%3,ink(0xc9dca8,.81));
    }
  }
  return trunk;
}

// An individual has three distinct ages of wood. Arching lower arms flatten
// and droop; the upper scaffold opens like a fan, with upright new whips.
// Each tier has [number, height on trunk, horizontal reach, height of elbow].
function specimen(wood, leaf, spec, fine) {
  const {x,z,seed,radius,fork,tiers,top,colour,bed} = spec;
  const r = dice(seed), tw = dice(seed * 137 + 311), base = new V(x,0,z);
  const trunk = stock(wood,leaf,base,radius,fork,r,fine,bed);
  const tilt = r(-.85,.85), twist = r(0,TAU), sway = r(-1.04,1.04);
  const startWood = wood.p.length, startLeaf = leaf.p.length;
  for (let tier = 0; tier < tiers.length; ++tier) {
    const [count, socket, reach, y] = tiers[tier];
    const low = tier === 0, high = tier === 2;
    for (let i = 0; i < count; ++i) {
      const a = twist + tier * 2.36 + TAU * i / count + r(-.32,.32);
      const start = trunk[socket + Math.round(i / count * 3)];
      const height = y + r(-1.12,1.17) + (high ? cos(a*2) * .75 : 0);
      const spread = reach * r(.77,1.09);
      const end = offset(base,a,spread,height);
      end.x += tilt * (high ? 1.4 : .42); end.z += sway * (high ? 1.51 : .62);
      const drift = r(-.99,.99), arc = r(.87,1.37), limb = [start];
      for (const t of [.088,.195,.32,.486,.63,.79,.897]) {
        const pt = between(start,end,t);
        const angle = sin(PI*t);
        const kink = .15*sin(14*t + a) + r(-.067,.067);
        pt.add(polar(a, angle * (high ? -.64 : -.23) + kink, (low ? 1.17 : .64)*arc*angle + r(-.143,.143)));
        pt.add(polar(a+1.57,drift*angle + sin(8*t+a)*.18));
        limb.push(pt);
      }
      limb.push(end);
      const thick = radius * (high ? .405 : low ? .432 : .464) * r(.84,1.19);
      const girths = [1.58,1.21,1.045,.92,.81,.626,.464,.326,.11].map(x=>x*thick);
      if (fine) {
        const curve = new T.CatmullRomCurve3(limb);
        const times = [0,.5,1,1.5,2,3,4,5,6,7,8];
        branch(wood,times.map(t=>curve.getPoint(t/8)),times.map(t=>lerp(girths[floor(t)],girths[Math.ceil(t)],t%1)),9,a);
      } else branch(wood,limb,girths,6,a);
      const light = ink(colour,r(.82,1.15) * (low ? .96 : high ? 1.06 : 1));
      for (let j = fine ? 0 : 1; j < 5; ++j) {
        const from = limb[4+j];
        const dir = a + (j%2 ? -1 : 1) * (i%2 ? 1 : -1) * r(.55,1.63);
        const rise = high ? r(.6,2.24) : low ? r(-.45,1.31) : r(.14,2.01);
        const tip = offset(from,dir,r(1.17,2.18),rise);
        const arm = [from];
        for (const t of [.26,.56,.81]) {
          const side = between(from,tip,t).add(polar(dir+PI/2,tw(-.23,.23),sin(PI*t)*.31+tw(-.15,.13)));
          arm.push(side);
        }
        arm.push(tip);
        const size = thick * (.465 - j*.066);
        branch(wood,arm,[size*1.16,size*.84,size*.67,size*.38,.012],fine ? 4 : 3,dir);
        const tint = light.clone().multiplyScalar(tw(.75,1.19));
        tint.r *= tw(.76,1.13); tint.b *= tw(.79,1.13);
        // Every shoot group has an internal Y, an ascending side and a pendant
        // extremity. Adjacent twigs do not share colour, pitch or species tile.
        for (let k = fine ? 1 : 2; k <= 4; ++k) {
          const origin = arm[k], bearing = dir + (k%2 ? 1 : -1)*tw(.19,1.66);
          const drape = !high && (k === 4 || (low && k === 2));
          const bud = offset(origin,bearing,tw(.48,1.32),drape ? tw(-1.13,-.01) : tw(.18,1.19));
          const mid = offset(between(origin,bud,.5),bearing+1.37,tw(-.173,.173),tw(-.09,.22));
          if (fine && k>1) branch(wood,[origin,mid,bud],[.027,.016,.005],3,bearing);
          const fans = fine ? (k === 4 ? 5 : 4) : 3;
          for (let f = 0; f < fans; ++f) {
            const angle = bearing + (f - 1.5) * tw(.88,1.85);
            const start = !fine || f === 0 || k === 1 ? origin : f === 1 ? mid : bud;
            const el = drape ? tw(-1.39,.33) : high ? tw(-.36,1.47) : tw(-.65,1.49);
            const len = fine ? tw(.67,1.24) * (low ? .83 : high ? 1.23 : 1.04) : tw(1.54,2.49);
            const q = offset(start,angle,cos(el)*len,sin(el)*len);
            const tile = !fine ? 5 : f === 0 ? (low ? 2 : 4) : f === 1 ? 3 : floor(tw(0,6));
            spray(leaf,start,q,len*tw(.84,1.32),tw(-1.68,1.68),tile,tint,fine);
          }
        }
      }
    }
  }
  // Preserve the narrow gallery envelope, walkable headroom, and open roof.
  // Soft shoulders affect entire bent twigs, rather than a flat clipped edge.
  for (const [out, start] of [[wood,startWood],[leaf,startLeaf]]) {
    for (let i = start; i < out.p.length; i += 3) {
      let px = out.p[i], py = out.p[i+1];
      if (bed && abs(px)>8.51) px = Math.sign(px)*(8.51+1.63*Math.tanh((abs(px)-8.51)/1.63));
      if (py > top-1.54) py = top-1.54 + 1.54*Math.tanh((py-top+1.54)/1.54);
      if (py < 4.02 && out === leaf) py = 4.02 - 1.04*Math.tanh((4.02-py)/1.04);
      out.p[i] = px; out.p[i+1] = py;
    }
  }
}

// A caulking shadow that is darkest immediately under a lip, root or foot.
// Vertex intensity drives opacity; no texture or transparent shadow caster.
function shadow(out, p, rx, rz, alpha, rim = .42) {
  const n = rx < .3 ? 8 : 32;
  for (const [scale, a] of [[0,alpha],[rim,alpha*.76],[1,0]]) {
    for (let i=0; i<=n; i++) {
      const t = i/n * TAU;
      const k = out.put(new V(p.x+rx*scale*cos(t),.007,p.z+rz*scale*sin(t)),Y,ink(0xffffff,a));
      if (i && scale === rim) out.idx.push(k-n-2,k,k-1);
      else if (i && scale) out.quad(k-n-2,k-n-1,k,k-1);
    }
  }
}

// A turned rim or hollow collar. Each step specifies the finish of the face
// approaching it. A narrow bead catches reflected sky above the dark panels.
function turning(out, p, section, count) {
  for (let i=1; i<section.length; ++i) {
    const [a,h] = section[i-1], [b,y,c] = section[i];
    for (let j=0; j<=count; ++j) {
      const th = j * TAU/count, n = polar(th,y-h,a-b).normalize();
      const shade = ink(c,.95+.045*cos(th*17.1));
      out.put(offset(p,th,a,h),n,shade);
      const k = out.put(offset(p,th,b,y),n,shade);
      if (j) out.quad(k-3,k-2,k,k-1);
    }
  }
}

// Fleshy leaves with an arched midrib, rolled edge and separate upper and lower tones.
function strap(out, base, a, len, colour) {
  const side = polar(a+PI/2,.099*len);
  for (const t of [0,.38,.73,1]) {
    const q = offset(base,a,t*t*len,.57*len*sin(t*2.7));
    const n = polar(a,.39-t,.77).normalize();
    for (let k=-1;k<=1;++k) {
      const p = q.clone().addScaledVector(side,k*(.005+sin(PI*t)));
      p.y -= abs(k)*.037*len;
      const j = out.put(p,n,ink(colour,(k===0 ? 1.33 : k>0 ? .68 : .91)*(.54+t*.71)));
      if (t && k>=0) out.quad(j-4,j-3,j,j-1);
    }
  }
}

// A zonal pelargonium has a whole umbel of small, cupped five-petalled
// flowers on each scape. Specimens vary from pale shell pink to vermilion.
function umbel(out, p, q, colour, r) {
  branch(out,[p,q],[.008,.005],4,0,'',0x65752e);
  for (let j=0;j<7;++j) {
    const a = j*2.4, len = Math.sqrt(j/6);
    const n = polar(a,len,1.25-len*.69).normalize();
    const centre = offset(q,a,.057*len,.052*(1-len*len));
    const axis = polar(a+PI/2,1), across = new V().crossVectors(n,axis);
    const s = r(.025,.046), tint = ink(colour,r(.92,1.47));
    const core = out.put(centre,n,ink(colour).lerp(ink(0xffdd8f),.33));
    for (let k=0; k<=10; ++k) {
      const angle = a + PI*k/5, size = s*(k%2 ? 1.16 : .76);
      const point = centre.clone().addScaledVector(axis,cos(angle)*size).addScaledVector(across,sin(angle)*size);
      point.addScaledVector(n,s*(k%2 ? .36 : .14));
      const i = out.put(point,n,tint.clone().multiplyScalar(k%2 ? 1.23 : .58));
      if (k) out.idx.push(core,i-1,i);
    }
  }
}

function border(wood, leaf, detail, ao, spec) {
  const {x,z,seed,bed} = spec, p = new V(x,0,z), r = dice(seed+3961);
  shadow(ao,p,2.49,2.49,.57,.827);
  const gold = 0xc88b39, trim = 0xf4c77a, iron = 0x26403f;
  turning(detail,p,[[2.145,.001],[2.155,.042,0x2a2016],[2.14,.068,0x8c6544],
    [2.09,.072,0xd7a269],[2.081,.102,iron],[2.084,.119,gold],[2.072,.125,trim],
    [2.072,.238,iron],[2.099,.252,gold],[2.106,.267,trim],[2.136,.276,0x77472a],
    [2.145,.312,0xa9683a],[2.125,.335,0xdfad76],[2.102,.335,0xd39861],
    [2.095,.333,0x6f4024],[2.083,.336,trim],[1.963,.335,0xc28e5c],
    [1.94,.308,0x83512b],[1.94,.214,0x56321b]],60);
  for (let j=0;j<36;++j) {
    const a = j*TAU/36;
    const mid = offset(p,a,2.096,.184);
    const k = detail.put(mid,polar(a,1),ink(trim));
    for (let i=0;i<=8;++i) {
      const th = PI*i/4;
      const rim = offset(p,a+.049*cos(th),2.074,.184+.045*sin(th));
      const l = detail.put(rim,polar(a,1,.34*sin(th)).normalize(),ink(i%2 ? 0x895c21 : gold));
      if (i) detail.idx.push(k,l,l-1);
    }
  }
  // Soil rises towards the root plate. Shade the edge against the inside
  // of the border and darken gravel beneath the raised root shoulders.
  for (const [radius,h,tone] of [[0,.32,.31],[.76,.301,.53],[1.38,.267,.94],[1.83,.256,.85],[1.95,.246,.27]]) {
    for (let j=0;j<=60;++j) {
      const a = j*TAU/60;
      const q = offset(p,a,radius,h + .014*sin(9*a+radius));
      const k = wood.put(q,Y,ink(0xb69475,tone*r(.54,1.22)),q.x*.81,q.z*.81);
      if (j && radius) wood.quad(k-62,k-61,k,k-1);
    }
  }
  const start = r(0,TAU);
  for (let j=0;j<29;++j) {
    const a = start + TAU*j/29 + r(-.07,.07), fern = sin(a*4+start)>.27;
    const centre = offset(p,a,r(1.32,1.56),.253);
    if (fern) {
      for (let k=0;k<5;++k) {
        const dir = a+k*2.4;
        const end = offset(centre,dir,r(.26,.47),r(.3,.65));
        spray(leaf,centre,end,r(.44,.67),r(-1.27,1.27),6,ink(0xaac47e,r(.71,1.17)));
      }
      for (let k=0;k<6;++k) strap(detail,centre,a+k*2.37,r(.31,.53),k%2 ? 0x7c9b40 : 0x688450);
    } else {
      const size = r(.7,1.11);
      for (let k=0;k<5;++k) {
        const dir = a+k*2.4;
        spray(leaf,centre,offset(centre,dir,.278*size,r(.22,.38)*size),.42*size,r(-1.34,1.34),7,ink(0xd1dfad,r(.64,1.08)));
      }
      const flower = bed[sin(a*3+start)>.31 ? 0 : 1];
      for (let k=0;k<2;++k) {
        const head = offset(centre,a+PI*k+r(-.4,.4),r(.078,.179),r(.345,.558)*size);
        umbel(detail,centre,head,flower,r);
      }
    }
  }
}

// Compacted hoggin in front of the hall, a much-walked central approach
// and two narrower paths that curve out into the park on either side.
function walk(x,z) {
  const d = abs(z)-62.1792;
  const road = abs(x-.74*sin(d*.149)-max(0,d-43)*.23);
  const lane = abs(abs(x+.79*cos(d*.13))-32.6+4.3*sin(d*.091+x*.023));
  const main = road - 8.35 - 11.4*Math.exp(-d*.086) - .52*cos(d*.226);
  const apron = d - 10.35 + .61*sin(x*.18) - .42*cos(x*.27);
  const path = min(main,apron,lane-1.61);
  return min(path, -.04 + apron + main - 2.7, apron + lane - 4.1);
}

function rise(x,z) {
  const d = max(abs(z)-109,abs(x)-296);
  return smoothstep(d,0,97)*(4.1+2.4*sin(.038*x+.019*z)+1.2*cos(.051*z-.041*x));
}

function parkGround(root,ctx,bay) {
  const ground = new Patch();
  const halfZ = bay*8.5, halfX = bay*38.5;
  const xs = [0, ...Array.from({length:22},(_,i)=>i*2+2),52,69,94,129,184,236,halfX,345,459,630,1250];
  const zs = [halfZ,65,69,71,72,73,74,76,78,80,83,86,89,92,95,98,101,104,108,112,120,130,144,157,175,202,255,326,426,680,1250];
  const both = a => [...a.slice(1).reverse().map(v=>-v),...a];
  function strip(ax,az) {
    for (let j=0;j<az.length;++j) for (let i=0;i<ax.length;++i) {
      const x = ax[i], z = az[j], h = rise(x,z);
      // Store distance to the mown verge. Extra tessellation along the
      // edge keeps a broken, feathered shoulder while the plaza stays flat.
      const dist = abs(z)>=halfZ && abs(x)<halfX ? walk(x,z) : 24;
      const k = ground.put(new V(x,h,z),Y,new C(dist,0,0),x,z);
      if (j && i) ground.quad(k-ax.length-1,k-1,k,k-ax.length);
    }
  }
  strip(both(xs),zs);
  strip(both(xs.filter((v,i)=>i%3===0 || v>=halfX)),[1250,440,293,180,141,97,80,73,66,halfZ].map(v=>-v));
  const ends = xs.slice(xs.indexOf(halfX));
  strip(ends,[-halfZ,0,halfZ]); strip(ends.slice().reverse().map(v=>-v),[-halfZ,0,halfZ]);
  const map = ctx.tex('elmsHoggin'); map.colorSpace = T.NoColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping; map.anisotropy = 5;
  const mat = new T.MeshLambertMaterial({map,vertexColors:true});
  mat.customProgramCacheKey = () => 'elms-serpentine';
  mat.onBeforeCompile = s => {
    s.uniforms.elmRain = ctx.u.shower;
    s.fragmentShader = `uniform float elmRain;\n` + s.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 p=vMapUv;
        float grit=texture2D(map,p*.415).r;
        float fine=texture2D(map,p.yx*.884+vec2(.031,.64)).r;
        float flint=texture2D(map,p*.164+vec2(.83,.702)).r-.49;
        float soil=texture2D(map,p*.042).r-.49;
        float bank=texture2D(map,p.yx*.0076).r-.49;
        float worn=texture2D(map,p*vec2(.018,.104)).r-.49;
        float track=abs(abs(p.y-67.68+.67*sin(p.x*.079))-.78);
        float wheel=(1.-smoothstep(.028,.139,track))*clamp(.55+5.*worn+soil*3.,0.,1.);
        float margin=vColor.r+2.36*bank+2.26*soil+1.56*(grit-.5)+.72*(fine-.5)+2.02*flint;
        float grass=smoothstep(-.18,.51,margin);
        float dry=clamp(.23+1.97*bank+1.95*soil+.39*(1.-smoothstep(.18,2.,margin))+1.18*flint,0.,1.);
        vec3 pasture=mix(vec3(.086,.143,.037),vec3(.286,.264,.078),dry);
        vec3 dust=mix(vec3(.301,.174,.095),vec3(.572,.446,.295),clamp(.48+soil*1.45+bank*1.69-.84*wheel,0.,1.));
        float pebble=max(.22,.99+1.43*(grit-.5)+1.06*(fine-.5)+.46*worn+.28*soil+1.08*flint);
        diffuseColor.rgb=mix(dust,pasture,grass)*pebble*(1.-.37*elmRain);
        diffuseColor.rgb*=1.-.34*(1.-smoothstep(0.,.85,abs(abs(p.y)-62.18)));
      `)
      .replace('#include <color_fragment>', '')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=normalize(normal+mat3(viewMatrix)*vec3(grit-.5,0.,fine-.5+flint*.64)*.76);`);
  };
  ground.build(root,mat,'Hyde Park · gravel rides & close-cropped turf',false);
}

// High summer at the edge of the mown lawns: flowering grasses, clover and
// the occasional curled, windfallen leaf. Keep the open approach unobstructed.
function verges(grass, detail) {
  const r = dice(427916);
  for (let i=0;i<1490;++i) {
    const x = r(7.8,51)*(i%2 ? -1 : 1), z = r(71.7,110), d = walk(x,z);
    if (d<-.38 || (d>1.8 && r()<.36)) continue;
    const p = new V(x,0,z), s = r(.051,.163), a = r(0,TAU);
    for (let j=0;j<2;++j) {
      const q = offset(p,a+1.44*j,r(.012,.074),s*r(.7,1.11));
      spray(grass,p,q,s*r(1.16,1.86),r(-.41,.41),8,ink(0xffebaa,r(.74,1.17)),false);
    }
    if (i%5===0) for (let j=0; j<4; ++j) {
      const q = offset(p,a+j*1.72,r(.046,.189),r(.035,.114)), c = ink(0xfff3c0,r(.71,1.21));
      const k = detail.put(offset(q,a,.013),Y,c);
      detail.put(offset(q,a+2.1,.013,.011),Y,c); detail.put(offset(q,a+4.2,.013),Y,c);
      detail.idx.push(k,k+1,k+2);
    }
  }
  for (let i=0;i<451;++i) {
    const x = (i%2 ? 1 : -1)*r(7.5,44), z = r(63.81,102.74), d = walk(x,z);
    if (d > .9) continue;
    const p = new V(x,.004,z), a = r(0,TAU), size = r(.025,.071);
    const c = ink(i%4 === 0 ? 0x798140 : 0x9f672e,r(.57,1.33));
    const k = detail.put(offset(p,a,-size),Y,c);
    detail.put(offset(p,a+1.57,size*.54,.009),Y,c);
    detail.put(offset(p,a,size,.012),Y,ink(0xcc9645));
    detail.put(offset(p,a-1.57,size*.47),Y,c);
    detail.quad(k,k+1,k+2,k+3);
  }
}

// Varnished deal rails on iron scroll castings. Aligned parallel to the
// principal walks, with splayed feet and recessed cross-stretchers.
function bench(detail,ao,hall,x,z) {
  const sign = Math.sign(x), p = new V(x,0,z), iron = 0x304e47;
  hall.box(x,z,.94,2.74); shadow(ao,p,.73,1.89,.34,.61);
  const point = (u,h,v) => new V(x+sign*u,h,z+v);
  const slat = (u,h,len,depth,angle,colour) => {
    const a = new V(sign*cos(angle),sin(angle),0), b = new V(-sign*sin(angle),cos(angle),0);
    const points = [];
    for (const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])
      points.push(point(u,h,0).addScaledVector(a,i*len*.5).addScaledVector(b,j*depth*.5));
    const ns = [b.clone().negate(),a,b,a.clone().negate()];
    for (let i=0;i<4;++i) {
      for (const j of [i,(i+1)%4]) for (const d of [-1.34,1.34]) {
        const q = points[j].clone(); q.z+=d;
        detail.put(q,ns[i],ink(colour,i===0 ? .64 : 1),d,(j===i ? .011 : len)+h);
      }
      const k = detail.p.length/3-1;
      if (sign>0) detail.quad(k-3,k-1,k,k-2);
      else detail.quad(k-3,k-2,k,k-1);
    }
    for (const d of [-1.34,1.34]) {
      const n = new V(0,0,Math.sign(d));
      for (const t of points) { const q = t.clone(); q.z+=d; detail.put(q,n,ink(colour,.66)); }
      const k = detail.p.length/3-1;
      if (sign*d>0) detail.quad(k-3,k-2,k-1,k);
      else detail.quad(k,k-1,k-2,k-3);
      // Domed, blackened screw heads at each casting, with a worn brass crown.
      const centre = point(u,h,Math.sign(d)*1.032).addScaledVector(b,depth*.51);
      const cap = detail.put(centre.clone().addScaledVector(b,.006),b,ink(0xd9b875));
      for (let j=0;j<=7;++j) {
        const th = j*TAU/7, q = centre.clone().addScaledVector(a,.012*cos(th));
        q.z += -sign*.012*sin(th);
        const i = detail.put(q,b,ink(0x372a20));
        if (j) detail.idx.push(cap,i-1,i);
      }
    }
  };
  for (let j=0;j<5;++j) slat(-.278+j*.107,.462-j*.004,.097,.041,-.039,j%2?0xb7733b:0xb37a44);
  for (let j=0;j<3;++j) slat(.223+j*.039,.615+j*.139,.119,.044,1.296,j%2?0xb77839:0xc08b50);
  for (const v of [-1.032,1.032]) {
    const rail = (path,r=.032) => branch(detail,path.map(([u,h])=>point(u,h,v)),path.map(()=>r),6,0,'',iron);
    rail([[-.356,.018],[-.225,.29],[-.139,.402],[.201,.4],[.35,.018]]);
    rail([[-.324,.42],[.206,.399],[.241,.528],[.37,.949]]);
    rail([[-.297,.421],[-.306,.562],[-.259,.638],[-.162,.663],[.28,.663]],.024);
    rail([[.16,.413],[.04,.554],[-.078,.567],[-.129,.536],[-.133,.493],[-.079,.472]],.016);
    for (const u of [-.356,.35]) {
      const foot = point(u,0,v);
      turning(detail,foot,[[.077,0],[.07,.025,iron],[.029,.053,iron]],8);
      shadow(ao,foot,.12,.125,.47);
    }
  }
  branch(detail,[point(-.068,.376,-1.066),point(-.068,.376,1.066)],[.032,.032],6,0,'',iron);
}

// The distant park also has completely individual crowns. A reduced scaffold
// with staggered, overlapping sprays in depth, never an audience-facing tree.
function copse(wood,leaf,x,z,h,r,near) {
  const base = new V(x,rise(x,z),z), a = r(0,TAU), w = h*r(.19,.382);
  const bend = offset(base,a,w*.074,h*.231), peak = offset(base,a,w*.279,h*.69);
  const socket = between(bend,peak,.53).add(polar(a+1.58,w*.09));
  const trunk = [base,bend,socket,peak], girth = h*r(.015,.028);
  branch(wood,trunk,[girth*1.38,girth,girth*.7,.028],near?6:4,a);
  const tint = ink([0xc6d488,0xa8bc8f,0x96ae64,0xb9c55c,0x839a73][floor(r(0,5))],r(.71,1.12));
  const n = near ? 11 : 7;
  for (let i=0;i<n;++i) {
    const t = i/n, az = a+2.4*i+r(-.35,.35), start = trunk[t<.4?1:t<.76?2:3];
    const point = offset(base,az,w*r(.49,.88)*(1-.71*t*t),h*(.41+.438*t+r(-.072,.069)));
    const q = offset(between(start,point,.49),az+.94,w*.16,h*.036);
    if (near) branch(wood,[start,q,point],[girth*.62,girth*.36,.018],4,az);
    else branch(wood,[start,point],[girth*.53,.021],3,az);
    const c = tint.clone().multiplyScalar((.62+.62*t)*r(.78,1.22));
    for (let j=0;j<(near?6:4);++j) {
      const bearing = az+j*1.516+r(-.49,.49);
      const angle = j===0 ? r(-1.2,-.37) : r(.17,1.53);
      const length = (near ? r(.17,.332) : r(.26,.438))*h;
      const delta = polar(bearing,cos(angle)*length,sin(angle)*length);
      const origin = point.clone().addScaledVector(delta,-.43);
      const tip = point.clone().addScaledVector(delta,.79);
      spray(leaf,origin,tip,length*r(1.08,1.49),r(-1.53,1.53),5,c,near);
    }
  }
}

const specimens = [
  // Centre, girth, stem scale, crown height and three independently shaped storeys.
  {x:3.3,z:28,radius:.555,fork:1.04,top:22.7,seed:51681,colour:0xcada89,
    tiers:[[4,9,4.47,6.67],[5,13,4.85,12.3],[5,16,3.93,18.62]],bed:[0xffe0b9,0xdf2e1b]},
  {x:-3.45,z:44,radius:.604,fork:.943,top:21.06,seed:982542,colour:0xd5d990,
    tiers:[[5,9,4.22,6.4],[4,12,3.87,11.07],[5,16,3.61,17.48]],bed:[0xfdddc9,0xeb3430]},
  {x:-2.9,z:-24,radius:.496,fork:1.09,top:23.52,seed:31023,colour:0xc8d47f,
    tiers:[[3,10,3.5,7.78],[5,13,5.34,13.51],[5,16,4.05,19.97]],bed:[0xf9c487,0xffecd9]},
  {x:3.4,z:-40,radius:.512,fork:.879,top:19.84,seed:612452,colour:0xb5cf84,
    tiers:[[4,9,4.75,6.51],[4,12,4.15,10.2],[4,16,3.12,16.48]],bed:[0xb5112e,0xe76b58]},
];

export function elms(root,ctx,hall) {
  const breeze = {value:0}, foliage = summer(ctx,breeze), bark = ctx.tex('elmsRind');
  bark.wrapS = bark.wrapT = T.RepeatWrapping;
  const rind = new T.MeshLambertMaterial({map:bark,bumpMap:bark,bumpScale:.024,vertexColors:true});
  const painted = new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x252019,shininess:19});
  const seat = painted.clone();
  seat.defines = {USE_UV:''};
  seat.customProgramCacheKey = () => 'elms-deal';
  seat.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float ring=sin(vUv.y*366.+1.49*sin(5.9*vUv.x+vUv.y*42.)+.46*cos(13.*vUv.x));
      float grain=.071*ring+.053*cos(2.73*vUv.x+vUv.y*973.+ring);
      diffuseColor.rgb*=1.+grain*step(.29,vUv.y)*(1.-smoothstep(.003,.023,fwidth(vUv.y)));`);
  };
  const shade = new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,
    polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide,forceSinglePass:true});
  shade.onBeforeCompile = s => {
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor=vec4(.044,.025,.009,vColor.r);');
  };
  const ao = new Patch(), park = new T.Group(), close = new T.Group();
  park.name = 'South lawns'; close.name = 'South walk'; root.add(park); park.add(close);
  for (const spec of specimens) {
    const wood = new Patch(), leaf = new Patch(), detail = new Patch();
    hall.circle(spec.x,spec.z,2.16);
    specimen(wood,leaf,spec,true);
    border(wood,leaf,detail,ao,spec);
    wood.build(root,rind,'Ulmus · burrs & ribs'); leaf.build(root,foliage,'Ulmus · canopy');
    detail.build(root,painted,'Fern & pelargonium bed');
  }
  parkGround(root,ctx,hall.bay);
  const detail = new Patch(), grass = new Patch();
  verges(grass,detail);
  for (const [x,z] of [[-13.38,78.5],[13.76,79.9],[14.12,96.2],[-12.69,95.43]]) bench(detail,ao,hall,x,z);
  detail.build(close,seat,'Park seats & leaf fall'); grass.build(close,foliage,'Summer pasture',false);
  const r = dice(6704);
  for (const [x,z,h] of [[-18.6,85.22,18.3],[20.9,83.7,21.85],[-39.4,77.84,17.2],
    [-23.2,99.39,15.24],[26.41,98.27,18.4],[38.5,90.3,15.45]]) {
    const wood = new Patch(), leaf = new Patch(), radius = h*r(.022,.029);
    const spec = {x,z,seed:floor(r(10,100000)),radius,fork:h*.045,top:h,colour:r()<.5?0xbacb8a:0xd0cf84,
      tiers:[[4,8,h*.303,h*.33],[4,11,h*.263,h*.563],[4,15,h*.17,h*.842]]};
    hall.circle(x,z,1.42);
    specimen(wood,leaf,spec,false); shadow(ao,new V(x,0,z),2.11,2.04,.56,.36);
    wood.build(park,rind,'Mature park trees'); leaf.build(park,foliage,'Over the ride');
  }
  ao.build(root,shade,'Contact beneath borders, roots & feet',false,false);
  for (const s of [-1,1]) {
    const wood = new Patch(), leaf = new Patch();
    const near = (x,z) => copse(wood,leaf,x,z,r(12,23),r,true);
    if (s>0) {
      for (const [x,z] of [[-51,79],[-58,96],[49,82],[61,95],[53,111],[36,119],[-34,117],[-14,126],[12,116]]) near(x,z);
    } else {
      for (const [x,z] of [[-58,-85],[-34,-88],[-14,-77],[12,-82],[26,-90],[53,-79]]) near(x,z);
    }
    wood.build(s>0?park:root,rind,'Beyond the lawns'); leaf.build(s>0?park:root,foliage,'Outer trees');
    // Split the distant belt into sectors: cull whole stands behind the eye.
    const sectors = Array.from({length:3},()=>[new Patch(),new Patch()]);
    const distant = (x,z,h) => copse(...sectors[x < -92 ? 0 : x > 92 ? 2 : 1],x,z,h,r,false);
    for (let x=-267; x<267; x+=r(9,18)) {
      const z = s*r(83,124);
      if (abs(x)>57) distant(x,z,r(12,25));
    }
    for (let x=-148; x<148; x+=r(7,13)) {
      distant(x,s*r(135,176),r(14,27));
      if (r()<.54) distant(x+r(-5,9),s*r(160,193),r(7,17));
    }
    for (let z=-85;z<90;z+=r(10,19)) distant(s*r(304,338),z,r(15,25));
    for (const [b,l] of sectors) {
      b.build(root,rind,'Hyde Park · far timber',false,false);
      l.build(root,foliage,'Hyde Park · far woods',false,false);
    }
  }
  return {update(state) {
    breeze.value = state.reduced ? 0 : state.time;
    const p = state.camera.position;
    park.visible = p.z > -35;
    close.visible = p.z > 29;
  }};
}
