// London planes. Original procedural artwork; regenerate the three WebPs with
// python3 london/tools/trees_art.py. Distances below are metres on a 12 m tree.
import * as T from 'three';

const V = T.Vector3, up = new V(0, 1, 0);
const tau = 2 * Math.PI;
const clamp = T.MathUtils.clamp;
const at = (a, b, t) => a.clone().lerp(b, t);
const polar = (a, r, y) => new V(Math.cos(a) * r, y, Math.sin(a) * r);
function rng(seed) {
  let n = seed | 0;
  return (lo = 0, hi = 1) => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), n | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return lo + (hi - lo) * ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Separate indexed buffers for the woody skeleton and the live shoots. All
// individuals in a batch share topology, NOT a camera-facing billboard.
function buffer() {
  const pos = [], normal = [], uv = [], color = [], index = [];
  return {
    vertex(p, n, u, v, r, g, b) {
      pos.push(p.x, p.y, p.z); normal.push(n.x, n.y, n.z);
      uv.push(u, v); color.push(r, g, b);
      return pos.length / 3 - 1;
    },
    quad(a, b, c, d) { index.push(a, b, c, c, d, a); },
    finish() {
      const g = new T.BufferGeometry();
      for (const [name, array] of Object.entries({position: pos, normal, uv, color}))
        g.setAttribute(name, new T.Float32BufferAttribute(array, name === 'uv' ? 2 : 3));
      g.setIndex(index);
      return g;
    },
  };
}

// Parallel transport keeps the bark grain running along crooked scaffold limbs.
// The longitudinal ridges get much stronger as they roll out into the buttresses.
function timber(out, points, radii, sides, phase, bole = false) {
  let axis, arc = phase;
  const wrap = Math.max(1, Math.round(radii[0] * (bole ? 2 : 3.2)));
  const scale = bole ? 3.24 : clamp(radii[0] * 13, .94, 3.4);
  for (let i = 0; i < points.length; i++) {
    const p = points[i], radius = radii[i];
    if (i) arc += p.distanceTo(points[i - 1]) / scale;
    const t = points[Math.min(points.length - 1, i + 1)].clone()
      .sub(points[Math.max(i - 1, 0)]).normalize();
    if (!axis) axis = Math.abs(t.x) > .86 ? new V(0, 0, 1) : new V(1, 0, 0);
    axis.addScaledVector(t, -axis.dot(t)).normalize();
    const binormal = new V().crossVectors(t, axis);
    const foot = bole ? clamp(1 - p.y / 1.22, 0, 1) : 0;
    const damp = clamp(1 - p.y / .76, 0, 1);
    for (let j = 0; j <= sides; j++) {
      const a = j * tau / sides, f = a + .22 * Math.sin(1.65 * p.y + phase);
      const flute = Math.cos(f * 5 + phase) * .53 + Math.cos(3 * a - arc) * .58 + .25 * Math.sin(8 * a + arc);
      const r = radius * (1 + flute * (.087 + .23 * foot));
      const dir = axis.clone().multiplyScalar(Math.cos(a)).addScaledVector(binormal, Math.sin(a));
      const pt = p.clone().addScaledVector(dir, r);
      const n = dir.clone().addScaledVector(t, foot * .35)
        .addScaledVector(binormal, .105 * Math.sin(f * 5 + phase)).normalize();
      // Damp base, creased bark, some sky occlusion inside the crown.
      let shade = (.66 + .095 * flute) * (1 - .74 * damp) * (1 - .25 * Math.max(0, -n.y));
      if (!bole) shade *= .84 + .14 * clamp(Math.hypot(p.x, p.z) / 3, 0, 1);
      const k = out.vertex(pt, n, phase + wrap * j / sides + .028 * Math.sin(arc * 5), arc,
        shade * (1 - .18 * damp), shade, shade * (1 - .14 * damp));
      if (i && j) out.quad(k - sides - 2, k - sides - 1, k, k - 1);
    }
  }
}

// Four botanical atlas regions, with petioles at bottom centre. Fold shoots
// through their midrib, and light each with a field of normals interpolated
// across the growing tip, not the flat normal of the alpha-cut surface.
function shoot(out, origin, tip, w, twist, tile, tint, fold) {
  const d = tip.clone().sub(origin).normalize();
  const across = new V().crossVectors(d, Math.abs(d.y) < .96 ? up : new V(1, 0, 0))
    .normalize().applyAxisAngle(d, twist);
  const bend = new V().crossVectors(across, d);
  const centre = at(origin, tip, .38);
  const exterior = centre.clone().sub(new V(0, 6.5, 0)).normalize();
  const segments = fold ? 2 : 1;
  for (let j = 0; j <= segments; j++) {
    const u = j / segments;
    for (let v = 0; v < 2; v++) {
      const side = u - .5;
      const p = (v ? tip : origin).clone().addScaledVector(across, w * side * (v ? .93 : 1));
      // A twist from stem to tip breaks up straight edge-on silhouettes. Draw
      // the same boundary vertices in both LODs so the outer sprays stay put.
      p.addScaledVector(bend, w * side * (v ? .41 : -.31));
      if (u === .5) p.addScaledVector(bend, w * (v ? .19 : .025));
      const n = p.clone().sub(centre).normalize().addScaledVector(exterior, .93);
      n.y += .48; n.normalize();
      const sky = clamp((p.y - 4.3) * .108 + Math.hypot(p.x, p.z) * .16, 0, 1);
      const ao = (.42 + .67 * sky) * (v ? 1.11 : .63);
      const k = out.vertex(p, n, ((tile % 2) + u) * .5, (1 - (tile >> 1) + v) * .5,
        tint.x * ao, tint.y * ao, tint.z * ao);
      if (j && v) out.quad(k - 3, k - 1, k, k - 2);
    }
  }
}

// Each LOD is derived from the SAME skeleton. Random streams for the shape,
// foliage and surface details are independent so pruning cannot move a fork.
function specimen(seed, level) {
  const wood = buffer(), leaves = buffer();
  const r = rng(seed), detail = rng(seed + 11), leaf = rng(seed + 19);
  const close = level === 0, far = level === 2;
  const trunk = [], girth = r(.285, .354), fork = r(2.58, 3.18);
  const lean = polar(r(0, tau), r(.13, .34), 0);
  const kink = polar(r(0, tau), r(.08, .18), 0);
  for (const t of [-.04, .028, .104, .24, .48, .74, .92, 1, 1.08, 1.125]) {
    const p = new V(0, fork * t, 0).addScaledVector(lean, t).addScaledVector(kink, Math.sin(5.2 * t));
    trunk.push(p);
  }
  const girths = [1.77, 1.55, 1.24, 1.09, 1, .98, 1.09, 1.15, .8, .15].map(f => f * girth);
  const ids = close ? [0,1,2,3,4,5,6,7,8,9] : far ? [0,4,7,9] : [0,2,4,6,7,9];
  timber(wood, ids.map(i => trunk[i]), ids.map(i => girths[i]), [22, 9, 5][level], r(0, tau), true);
  if (close) for (let i = 0; i < 7; i++) {
    const a = i * tau / 7 + detail(-.29, .29), len = detail(.66, 1.01);
    timber(wood, [trunk[3].clone().add(polar(a, .14, -.1)), polar(a, girth, .13),
      polar(a + .09, len * .59, .044), polar(a - .061, len, -.037)],
      [.142, .139, .074, .009], 6, a);
  }

  const n = 7 + seed % 2;
  const start = r(0, tau);
  for (let i = 0; i < n; i++) {
    const a = start + i * 2.4 + r(-.21, .21);
    const high = i >= 5;
    const spread = high ? r(.74, 2.3) : r(2.89, 3.97);
    const h = high ? r(8.49, 9.31) : r(5.78, 7.49);
    const deflect = r(-.59, .59), radius = girth * r(.41, .63);
    const p = trunk[i === 0 ? 5 : i < 4 ? 6 : 7], leader = [p];
    const end = polar(a, spread, h).add(lean);
    const bend = Math.sin(a*11.7);
    for (const t of [.105, .24, .41, .61, .79]) {
      const q = at(p, end, t);
      q.add(polar(a + Math.PI * .5, Math.sin(t * 4) * deflect + r(-.11,.11), r(-.07,.07)));
      // Quick collar, lifting elbow, then a change of direction at the first fork.
      q.add(polar(a, (high ? .16 : .48) * Math.sin(t * Math.PI) + bend * .22 * Math.sin(t * tau),
        (high ? .06 : .28) * Math.sin(t * tau) + .10 * Math.sin(t*13+a)));
      leader.push(q);
    }
    leader.push(end);
    const cut = far ? [0, 4] : close ? [0,1,2,3,4,5,6] : [0,2,3,5,6];
    const points = cut.map(j => leader[j]);
    const radii = cut.map(j => [1.34,1.08,.92,.82,.6,.37,.105][j] * radius);
    const grain = r(0, tau);
    if (close) {
      // Interpolate the exposed elbow. Fine growth inside the crown can be
      // angular, but a bevelled bend is important on the lower silhouette.
      const spline = new T.CatmullRomCurve3(points);
      const ts = [0,.5,1,1.5,2,2.5,3,4,5,6];
      timber(wood, ts.map(t => spline.getPoint(t/6)), ts.map(t => (radii[Math.floor(t)]+radii[Math.ceil(t)])*.5), 8, grain);
    } else timber(wood, points, radii, far ? 3 : 5, grain);
    // Old cutback scars and shortened spurs below the green crown.
    if (close) {
      const angle = a + detail(-1.2, 1.2), base = leader[2];
      const knuckle = base.clone().add(polar(angle, radius * 1.56, detail(.06,.29)));
      timber(wood, [base, knuckle, knuckle.clone().add(polar(angle,.022,.026))],
        [radius * .84, radius * .61, .002], 8, angle);
    }
    for (let j = 0; j < 4; j++) {
      const side = (j % 2 ? 1 : -1) * (i % 2 ? -1 : 1);
      const az = a + side * r(.46, 1.57), from = leader[j + 3];
      const rise = j === 0 && !high ? r(.08, 1.14) : high ? r(.42, 1.31) : r(.79, 2.02);
      const reach = high ? r(1.1, 2.0) : r(.73, 1.58);
      const target = from.clone().add(polar(az, reach, rise));
      const elbow = at(from, target, .39).add(polar(az + 1.48, r(-.25, .25), r(-.29, .17)));
      const joint = at(elbow, target, .48).add(polar(az, r(-.21, .19), r(-.22, .12)));
      const rad = radius * (.48 - j * .074);
      if (!far) timber(wood, close ? [from, elbow, joint, target] : [from, elbow, target],
        close ? [rad, rad * .78, rad * .52, .01] : [rad, rad * .64, .011], close ? 6 : 3, az);
      // Distinct terminal fans give a layered, broken edge, with downward
      // shoots on the skirts, and vertical regrowth on the top scaffolds.
      const shade = leaf(.85, 1.22);
      const colour = new V(shade * leaf(.83, 1.23), shade, shade * leaf(.77, 1.11));
      if (far) {
        // A nested pair of leafy fans at each fork, never a flat whole-tree sprite.
        // The second growth plane is pitched into the crown for high views.
        const centre = at(from, target, .64);
        const reach = j === 0 && !high ? 1.45 : 1.85;
        for (let k = 0; k < 2; k++) {
          const along = polar(az + k*1.7, k ? 1.39 : .57, k ? .83 : reach);
          const root = centre.clone().addScaledVector(along, -.72);
          const tip = centre.clone().addScaledVector(along, 1.36);
          shoot(leaves, root, tip, k ? 3.79 : 4.1, k ? 1.05 : .3 * Math.cos(az), 3, colour, false);
        }
        continue;
      }
      for (let k = 0; k < 3; k++) {
        const b = [elbow, joint, target][k], dir = az + k * 2.15 + leaf(-.6, .6);
        const low = j === 0 && !high && k < 2;
        const bud = b.clone().add(polar(dir, leaf(.43, .94), low ? leaf(-.37,.31) : leaf(.17,.73)));
        const mid = at(b, bud, .56).add(polar(dir + 1.4, leaf(-.17,.17), leaf(-.16,.18)));
        if (close && k !== 0) timber(wood, [b, mid, bud], [.031, .021, .004], 3, dir);
        for (let m = 0; m < 3; m++) {
          const bearing = dir + (m - 1) * leaf(1.12, 1.89);
          const origin = m === 1 && k > 0 ? mid : b;
          const pitch = low ? leaf(-.71,.69) : m === 0 ? leaf(.71,1.48) : leaf(-.45, .97);
          const len = leaf(1.28, 1.97);
          const tip = origin.clone().add(polar(bearing, Math.cos(pitch) * len, Math.sin(pitch) * len));
          if (tip.y > 11.95) tip.y = 11.95 + (tip.y - 11.95) * .22;
          if (tip.y < 3.06) tip.y = 3.06;
          const w = len * leaf(.90, 1.25);
          const tile = m === 1 ? (leaf() < .48 ? 0 : 1) : (k === 0 && m === 0 ? 3 : k === 2 && m === 2 ? 1 : 2);
          shoot(leaves, origin, tip, w, leaf(-1.66,1.66), tile, colour, close);
        }
      }
    }
  }
  return [wood.finish(), leaves.finish()];
}

// Very low-poly proxy for the half-resolution planar reflection buffers.
// Reflections are already blurred by the wet ground and by the wave normals.
// Their cameras sit below the ground so include foliage facing down as well.
function reflectedPlane() {
  const wood = buffer(), leaves = buffer();
  const fork = new V(.13, 2.8, 0);
  timber(wood, [new V(0, -.12, 0), fork], [.415, .31], 5, 1, true);
  for (let j = 0; j < 5; j++) {
    const a = 2.4 * j;
    const tip = polar(a, 2.5, 5.83 + Math.sin(a));
    timber(wood, [fork, tip], [.18, .081], 3, a);
    const tint = new V(1.09, 1.21, 1.12);
    shoot(leaves, polar(a, 2.08, 3.58), polar(a, 2.46, 10.4 + Math.sin(a)), 6.12, a, 3, tint, false);
    shoot(leaves, polar(a, -.83, 6.2), polar(a, 5.61, 6.67), 5.82, 0, 3, tint, false);
  }
  shoot(leaves, fork, new V(.38,12.6,.33), 7.31, .83, 3, new V(1,1,1), false);
  return [wood.finish(), leaves.finish()];
}

function foliage(map, uniforms) {
  const land = new T.MeshLambertMaterial({map, side:T.DoubleSide, vertexColors:true, alphaTest:.39});
  const depth = new T.MeshDepthMaterial({map, side:T.DoubleSide, depthPacking:T.RGBADepthPacking, alphaTest:.39});
  function wind(shader) {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = 'uniform float treeTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 wPos = (instanceMatrix * vec4(position,1.)).xyz;
      float gust = sin(treeTime*1.25 + wPos.x*.55 + wPos.z*.32);
      float rustle = sin(treeTime*2.7 + dot(wPos, vec3(1.8,2.3,.95)));
      vec2 breeze = vec2(.037,.019) * gust + vec2(.013,-.008) * rustle;
      float tip = 1.0 - abs(uv.x * 4.0 - 2.0 * floor(uv.x * 2.0) - 1.0);
      transformed.xz += breeze * (.15 + .3*tip + position.y*.081);
      transformed.y += rustle*.012;
    `);
  }
  depth.onBeforeCompile = wind;
  land.onBeforeCompile = shader => {
    wind(shader);
    // Wrapped diffuse and forward transmission use the renderer's incident
    // light *after* shadow filtering. No additive glow in shadow or at night.
    const lambert = T.ShaderChunk.lights_lambert_pars_fragment.replace(
      'vec3 irradiance = dotNL * directLight.color;', `
        float through = pow(saturate(-dot(directLight.direction,geometryViewDir)), 4.0);
        float daySun = saturate(dot(mat3(viewMatrix)*treeSun,directLight.direction)) * (1.-treeNight);
        vec3 irradiance = directLight.color * ((.19 + .81*dotNL) +
          vec3(1.22,1.01,.57) * daySun * (.12 + 1.32*through));`);
    shader.fragmentShader = 'uniform float treeNight; uniform vec3 treeSun;\n' + shader.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>', lambert)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        normal *= faceDirection;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb /= max(diffuseColor.a,.48);`);
  };
  return {land, depth};
}

// Small footprint at the bole plus diffuse skylight occlusion under the crown.
function contact() {
  const size = 128, rgba = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = x - size * .5, dy = y - size * .5, a = Math.atan2(dy, dx);
    const r = Math.hypot(dx, dy) * .063 * (1 + .06 * Math.cos(5*a) + .047 * Math.sin(8*a));
    const alpha = .67 * Math.exp(-4*r*r) + .29 * Math.exp(-.92*r*r) + .14 * Math.exp(-.21*r*r);
    rgba.set([255,255,255,Math.min(255, alpha * 255)], 4*(y*size + x));
  }
  const map = new T.DataTexture(rgba, size, size);
  map.magFilter = T.LinearFilter; map.minFilter = T.LinearMipMapLinearFilter;
  map.generateMipmaps = true; map.needsUpdate = true;
  return new T.MeshBasicMaterial({map, color:0x120e0b, transparent:true, depthWrite:false,
    polygonOffset:true, polygonOffsetUnits:-2, polygonOffsetFactor:-1});
}

export function buildTrees(scene, ctx, trees) {
  if (!trees?.length) return;
  const trunk = ctx.tex('treesPlane'), normal = ctx.tex('treesRind'), foliageMap = ctx.tex('treesSprays');
  for (const t of [trunk, normal]) {
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true;
  }
  normal.colorSpace = T.NoColorSpace;
  foliageMap.anisotropy = 2;
  const bark = new T.MeshStandardMaterial({map:trunk, normalMap:normal, normalScale:new T.Vector2(.87,.87),
    roughness:.92, vertexColors:true});
  const uniforms = {treeTime:{value:0}, treeNight:{value:0}, treeSun:{value:new V(0,1,0)}};
  const {land, depth} = foliage(foliageMap, uniforms);
  const group = new T.Group(); group.name = 'London • Platanus × hispanica'; scene.add(group);
  const batches = [];
  function batch(name, geometry, material, castShadow) {
    const m = new T.InstancedMesh(geometry, material, trees.length);
    m.name = name; m.castShadow = castShadow; m.receiveShadow = true;
    m.frustumCulled = false; m.count = 0; m.visible = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(m); batches.push(m); return m;
  }
  const tiers = [0, 1, 2].map(level => [53, 118, 223].map((seed, type) => {
    const [w, f] = specimen(seed, level);
    const wood = batch(`Plane wood ${type}:${level}`, w, bark, level === 1);
    const crown = batch(`Plane leaf ${type}:${level}`, f, land, level === 1);
    crown.customDepthMaterial = depth;
    // All casters use the intermediate mesh. Its scaffold, twig origins and
    // spray boundaries match the hero mesh. The appended hero matrices are
    // visible ONLY in the depth pass, saving six draws and ~22k triangles.
    if (level === 1) for (const m of [wood, crown]) {
      m.onBeforeShadow = () => { m.count = m.userData.shadowCount; };
      m.onAfterShadow = () => { m.count = m.userData.colourCount; };
    }
    return {wood, crown};
  }));
  const ao = batch('Plane roots', new T.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), contact(), false);
  ao.position.y = .023; // City lawns are 19 mm above the paving.
  const mirror = ctx.u?.mirror;
  let mirrorWood, mirrorLeaf;
  if (mirror) {
    const [mw, mf] = reflectedPlane();
    mirrorWood = batch('Plane wood reflection', mw, bark, false);
    mirrorLeaf = batch('Plane leaf reflection', mf, land, false);
    // r169 skips zero-count instanced draws. Filter just our own colour
    // submissions; never suppress the shadow map generated on the first pass.
    for (const m of batches) {
      const reflectOnly = m === mirrorWood || m === mirrorLeaf;
      let count = 0;
      m.onBeforeRender = () => {
        count = m.count;
        if (!!mirror.value !== reflectOnly) m.count = 0;
      };
      m.onAfterRender = () => { m.count = count; };
    }
  }
  const items = trees.map(([x, z, h, seed, base = 0], i) => {
    const r = rng(seed ?? i), s = h / 12, variant = Math.floor(r(0, 3));
    const model = new T.Matrix4().makeRotationY(r(0,tau))
      .scale(new V(s*r(.86,1.1), s, s*r(.85,1.14))).setPosition(x,base,z);
    const shade = r(.8,1.14), tint = new T.Color(shade*r(.83,1.23), shade, shade*r(.76,1.16));
    const center = new V(x, base+.51*h, z);
    return {model, tint, variant, h, center, bounds:new T.Sphere(center, h*.75), rank:0, level:-1};
  });
  const frustum = new T.Frustum(), vp = new T.Matrix4(), eye = new V();
  const previous = new T.Matrix4(), near = [], far = [];
  function add(m, tree, tint) {
    m.setMatrixAt(m.count, tree.model);
    if (tint) m.setColorAt(m.count, tint);
    m.count++;
  }
  function submit(t, level) {
    const {wood, crown} = tiers[level][t.variant];
    add(wood, t); add(crown, t, t.tint);
    if (level < 2 || t.rank < 72) add(ao, t);
    if (mirror && t.rank < 230) { add(mirrorWood, t); add(mirrorLeaf, t, t.tint); }
    t.level = level;
  }
  const order = (a, b) => a.priority - b.priority;
  return function update({time = 0, night = 0, camera, sun}) {
    if (!camera) return;
    camera.updateWorldMatrix(true, false);
    uniforms.treeTime.value = time; uniforms.treeNight.value = night;
    if (sun) uniforms.treeSun.value.copy(sun);
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (vp.equals(previous)) return; // stationary shot: just animate the wind/light
    previous.copy(vp);
    eye.setFromMatrixPosition(camera.matrixWorld);
    frustum.setFromProjectionMatrix(vp);
    near.length = far.length = 0;
    for (const t of items) {
      const d2 = t.center.distanceToSquared(eye);
      if (d2 > 740*740) continue;
      const seen = frustum.intersectsSphere(t.bounds);
      // Retain off-screen shadow casters, but reserve the expensive bark for
      // things the camera can actually see. Hysteresis on distance AND rank.
      if (!seen && d2 > 28*28) continue;
      t.rank = Math.sqrt(d2) * 12 / t.h;
      t.priority = t.rank * (t.level === 0 ? .88 : t.level === 1 ? .96 : 1) + (seen ? 0 : 22);
      if (t.rank < (t.level === 1 ? 110 : 99)) near.push(t);
      else far.push(t);
    }
    near.sort(order);
    for (const m of batches) m.count = 0;
    for (let i = 0; i < near.length; i++) {
      const t = near[i];
      submit(t, i < 6 && t.priority < 28 ? 0 : i < 29 ? 1 : 2);
    }
    for (const t of far) submit(t, 2);
    for (const {wood, crown} of tiers[1]) {
      wood.userData.colourCount = wood.count;
      crown.userData.colourCount = crown.count;
    }
    for (const t of near) if (t.level === 0) {
      const {wood, crown} = tiers[1][t.variant];
      add(wood, t); add(crown, t, t.tint);
    }
    for (const m of batches) {
      m.visible = m.count > 0;
      if (!m.visible) continue;
      for (const attr of [m.instanceMatrix, m.instanceColor]) if (attr) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, m.count * attr.itemSize);
        attr.needsUpdate = true;
      }
      if (m.castShadow) {
        m.userData.shadowCount = m.count;
        m.count = m.userData.colourCount;
      }
    }
  };
}
