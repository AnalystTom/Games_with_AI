import * as T from 'three';
import {LitSurface} from './pbr.mjs';

// Metres above the river. In boat space the stem points down -Z, starboard is +X.
const WATER = -8.25, TAU = 2 * Math.PI, sides = [-1, 1];
const { sin, cos, min, max, abs, hypot } = Math;
const sat = x => max(0, min(1, x));
function smooth(x) { x = sat(x); return x*x*(3-2*x); }
const V = p => new T.Vector3(...p);
const coal = 0x17212a, black = 0x0c131a, ink = 0x122d49, teal = 0x008ca6;
const chalk = 0xeeeDE4, pearl = 0xd5dedc, rust = 0xa34225, red = 0xe63425;
const orange = 0xff5421, rope = 0xb9ab8d, brass = 0xc39551;
// A paint carries albedo, finish and optional radiance after dusk. Negative
// roughness tags the reflective glass, without needing separate draw calls.
const paint = (colour, roughness, light = 0, power = 1) => [colour, roughness, light, power];
const steel = paint(0xa6b4b9,.25), chrome = paint(0xdbe2dd,.18);
const glass = paint(0x153346,-.17), tint = paint(0x28516a,-.21);
const cabin = paint(0x1c394b,-.2,0xffad56,.86), dim = paint(0x294459,-.22,0xffb873,.32);
const warm = paint(0xfff3d3,.32,0xffcd7c,3.2), white = paint(0xe1eff0,.25,0xe0faff,3.5);
const nav = [paint(0xef392c,.3,0xff1b0b,4), paint(0x28bd91,.3,0x03ff87,3)];

function marinePaint(night) {
  const mat = new LitSurface({ vertexColors:true, side:T.DoubleSide });
  mat.onBeforeCompile = shader => {
    shader.uniforms.riverNight = night;
    shader.vertexShader = 'attribute vec4 finish; varying vec4 vFinish;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = finish;');
    shader.fragmentShader = 'uniform float riverNight; varying vec4 vFinish;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        // Screen-door coverage for distant boats, preserving opaque depth and sorting.
        if(opacity < 1. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))) > opacity) discard;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = abs(vFinish.w);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.w > 0. && vFinish.w <= .25 ? .38 : 0.;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vFinish.xyz * riverNight;
        if(vFinish.w < 0.) {
          vec3 ray = reflect(-normalize(vViewPosition), normal);
          float sky = smoothstep(-.16,.28, (vec4(ray,0.) * viewMatrix).y);
          totalEmissiveRadiance += mix(vec3(.008,.017,.025),vec3(.13,.21,.28),sky)
            * (1.-.91*riverNight) * (1.-.56*abs(dot(normal,normalize(vViewPosition))));
        }`);
  };
  return mat;
}

// Build a single indexed mesh per craft. Flat plate normals, smooth pipework;
// separate vertices at panel edges let livery, glass and lamps share the mesh.
class Yard {
  p=[]; n=[]; c=[]; f=[]; idx=[]; paints=new Map();
  vertex(a, n, col) {
    let data=this.paints.get(col);
    if (!data) {
      const [rgb,r,lit,k]=Array.isArray(col) ? col : [col,.61,0,0];
      data=[...new T.Color(rgb).toArray(), ...new T.Color(lit).multiplyScalar(k).toArray(),r];
      this.paints.set(col,data);
    }
    this.p.push(...a); this.n.push(n.x,n.y,n.z);
    this.c.push(data[0],data[1],data[2]); this.f.push(data[3],data[4],data[5],data[6]);
    return this.p.length/3-1;
  }
  panel(col,a,b,c,d) {
    const n=V(b).sub(V(a)).cross(V(c).sub(V(a))).normalize();
    if (!n.lengthSq()) return;
    const i=this.vertex(a,n,col); this.vertex(b,n,col); this.vertex(c,n,col);
    this.idx.push(i,i+1,i+2);
    if (d) { this.vertex(d,n,col); this.idx.push(i,i+2,i+3); }
  }
  // Join successive closed sections, optionally colouring each strake.
  skin(col,rows,cap=true) {
    const m=rows[0].length;
    for (let j=1;j<rows.length;j++) {
      const a=rows[j-1], b=rows[j];
      for(let i=0;i<m;i++) {
        const k=(i+1)%m;
        this.panel(typeof col==='function'?col(i,j):col,a[i],a[k],b[k],b[i]);
      }
    }
    if (cap) for(const r of [rows[0].slice().reverse(),rows[rows.length-1]])
      for(let i=2;i<m;i++) this.panel(typeof col==='function'?col(0,0):col,r[0],r[i-1],r[i]);
  }
  // [station, half-beam, bottom, sheer, half-beam at sheer]
  block(col,stations,x=0) {
    this.skin(col,stations.map(([z,w,y,h,t=w])=>[[x-w,y,z],[x+w,y,z],[x+t,h,z],[x-t,h,z]]));
  }
  box(col,x,y,z,w,h,d) {
    this.block(col,[-1,1].map(s=>[z+s*d/2,w/2,y-h/2,y+h/2]),x);
  }
  beam(col,a,b,w,h=w) {
    const t=V(b).sub(V(a)).normalize(), u=new T.Vector3(0,1,0);
    if(abs(t.y)>.98) u.set(0,0,1);
    const r=u.cross(t).normalize(), up=t.clone().cross(r);
    this.skin(col,[a,b].map(p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
      V(p).addScaledVector(r,i*w/2).addScaledVector(up,j*h/2).toArray())));
  }
  tube(col,r,path,n=6,cap=true) {
    let u, start=this.p.length/3;
    for(let j=0;j<path.length;j++) {
      const p=V(path[j]), t=V(path[min(path.length-1,j+1)]).sub(V(path[max(0,j-1)])).normalize();
      if(!u) u=abs(t.y)>.94 ? new T.Vector3(1,0,0) : new T.Vector3(0,1,0);
      const v=t.clone().cross(u).normalize(); u=v.clone().cross(t);
      for(let i=0;i<n;i++) {
        const a=i*TAU/n, normal=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a));
        this.vertex(p.clone().addScaledVector(normal,Array.isArray(r)?r[j]:r).toArray(),normal,col);
        if(j) {
          const k=start+(j-1)*n, l=k+i, m=k+(i+1)%n;
          this.idx.push(l,m,m+n,l,m+n,l+n);
        }
      }
    }
    if(cap) for(const j of [0,path.length-1]) {
      const k=start+j*n, at=i=>this.p.slice((k+i)*3,(k+i)*3+3);
      for(let i=2;i<n;i++) this.panel(col,at(0),at(j?i-1:i),at(j?i:i-1));
    }
  }
  ring(col,x,y,z,r,d,axis='x',steps=16) {
    const points=[];
    for(let i=0;i<=steps;i++) {
      const a=TAU*i/steps, p=cos(a)*r, q=sin(a)*r;
      points.push(axis==='x'?[x,y+p,z+q]:axis==='y'?[x+p,y,z+q]:[x+p,y+q,z]);
    }
    this.tube(col,d,points,5,false);
  }
  geometry() {
    const g=new T.BufferGeometry();
    for(const [name,values,size] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['finish',this.f,4]])
      g.setAttribute(name,new T.Float32BufferAttribute(values,size));
    g.setIndex(this.idx); g.computeBoundingSphere(); return g;
  }
}

// Compact painted lettering. Outward direction s=0 denotes the transom.
const font={
  A:'083078 1666', B:'080060717304 0474756808', C:'711000086878', D:'08005072865808',
  E:'70000878 0464', F:'080070 0464', G:'7110000868787444', H:'0008 7078 0474', I:'0070 3038 0878',
  L:'000878', M:'0800347078', N:'08007870', O:'100107186877716010', P:'08006071736404',
  R:'08006071736404 3478', S:'70100103146475766808', T:'0070 3038', U:'000718687770',
  V:'003870', W:'0018346870', Y:'003470 3438', '0':'100107186877716010 0761', '1':'213038 1858',
  '2':'0110607173070878', '3':'006071736424 6475776808', '7':'007028', '8':'100107186877716010 0474'
};
function lettering(b,col,s,x,y,z,h,text,slant=0) {
  let offset=-(text.length*1.05-.35)/2;
  for(const ch of text) {
    for(const seq of (font[ch]||'').split(' ')) {
      for(let i=2;i<seq.length;i+=2) {
        const a=+seq[i-2]/10, c=+seq[i-1]/8, u=+seq[i]/10, v=+seq[i+1]/8;
        const k=.075/hypot(a-u,c-v), dx=(c-v)*k, dy=(u-a)*k;
        const p=(l,t)=>{const q=h*(offset+l-t*slant);return [x+(s?0:q),y+h*(.5-t),z-s*q];};
        b.panel(col,p(a+dx-dy,c+dy+dx),p(a-dx-dy,c-dy+dx),p(u-dx+dy,v-dy-dx),p(u+dx+dy,v+dy-dx));
      }
    }
    offset+=1.05;
  }
}
function rails(b,path,height,col=steel,r=.027) {
  for(const p of path) b.tube(col,r,[p,[p[0],p[1]+height,p[2]]],5,false);
  for(const f of [.48,1]) b.tube(col,r*(f===1?1:.7),path.map(([x,y,z])=>[x,y+height*f,z]),6,false);
}
function lifeRing(b,x,y,z,r=.27) {
  b.ring(orange,x,y,z,r,.23*r);
  for(let i=0;i<4;i++) {
    const a=i*TAU/4+.56;
    b.tube(chalk,r*.245,[a,a+.27].map(t=>[x,y+cos(t)*r,z+sin(t)*r]),6,false);
  }
}
function cleat(b,x,y,z) {
  b.box(coal,x,y+.023,z,.11,.046,.25);
  b.box(steel,x,y+.063,z,.064,.075,.11);
  b.tube(chrome,.022,[[x,y+.115,z-.153],[x,y+.09,z],[x,y+.115,z+.153]],6);
}

// RIB 07: deep-V glassfibre hull, fabric collars, two jockey seats, twin outboards.
function rib(b) {
  const rubber=paint(0x273038,.78), trim=paint(0x49535b,.73), gel=paint(0xf24719,.32);
  const silver=paint(0x899aa0,.28), cowl=paint(0x1e2833,.28), vinyl=0x373f46;
  const hull=[[-4.27,.04,1.02,.68],[-3.96,.47,.92,.24],[-3.24,.88,.73,-.19],
    [-2.45,1.04,.57,-.43],[-1.4,1.11,.5,-.54],[1.8,1.11,.5,-.54],[3.29,1.01,.49,-.4]];
  b.skin(i=>[black,gel,chalk,coal,chalk,gel,black][i],hull.map(([z,w,y,k])=>[
    [0,k,z],[.76*w,k+(y-k)*.38,z],[.93*w,k+(y-k)*.56,z],[w,y,z],
    [-w,y,z],[-.93*w,k+(y-k)*.56,z],[-.76*w,k+(y-k)*.38,z]]));
  b.block(0x626464,[[-3.72,.18,.67,.81],[-3,.61,.51,.722],[-2.26,.77,.477,.575],[-1.7,.78,.47,.518],[3.21,.77,.47,.518]]);
  for(let i=-6;i<=6;i++) b.box(0x373e40,.119*i,.521,.742,.009,.005,4.89);
  b.block(pearl,[[-3.88,.26,.74,.97],[-3.08,.65,.65,.86],[-2.4,.75,.52,.75],[-2.24,.71,.51,.71]]);
  b.block(rubber,[[-3.61,.32,.8,.968],[-3.04,.58,.8,.89],[-2.54,.63,.73,.795]]);
  cleat(b,0,1.124,-4.13);
  b.tube(rubber,.316,[[-.52,.84,-3.914],[-.28,.89,-4.04],[0,.91,-4.082],[.28,.89,-4.04],[.52,.84,-3.914]],16);
  b.tube(black,.055,[[-.55,.85,-4.244],[0,.93,-4.399],[.55,.85,-4.244]],8);
  for(const s of sides) {
    const collar=[[.29,.89,-4.04],[.54,.831,-3.9],[.83,.716,-3.53],[1.005,.579,-3.02],
      [1.105,.493,-2.41],[1.148,.434,-1.58],[1.155,.414,1.9],[1.122,.425,3.27],[1.08,.43,3.56],[1.05,.447,3.84]];
    const path=collar.map(([x,y,z])=>[s*x,y,z]);
    b.tube(rubber,[.315,.321,.33,.343,.354,.358,.358,.358,.3,.085],path,18);
    b.tube(black,.093,[[1.05*s,.447,3.8],[1.05*s,.447,3.875]],10);
    // Twin extruded rubbing strips, the top splash of red and taped joints.
    const edge=[[.38,-.22],[.57,-.27],[.8,-.22],[.94,-.137],[.986,-.076],[1,0],[1,0],[1,0]];
    for(const [dy,r,c] of [[-.051,.047,black],[.029,.053,black],[.04,.026,trim]]) {
      b.tube(c,r,path.slice(0,8).map(([x,y,z],i)=>[x+s*edge[i][0]*(.36+(c===trim?.034:0)),y+dy,z+edge[i][1]-.04]),7);
    }
    for(let k=0;k<10;k++) {
      const a=.295+k*.116, d=a+.116, col=k===0?chalk:gel;
      const stripe=(angle,j)=>{const [x,y,z]=path[j];return [x+s*.366*cos(angle),y+.366*sin(angle),z];};
      for(let j=5;j<7;j++) b.panel(col,stripe(a,j),stripe(a,j+1),stripe(d,j+1),stripe(d,j));
    }
    for(const z of [-1.5,.49,1.91,3.15]) {
      const x=(z>2?1.125:1.154)*s, y=z<0?.433:.419;
      b.tube(trim,.363,[[x,y,z-.021],[x,y,z+.021]],18,false);
    }
    for(const z of [-1.07,-.05,1.25,2.63]) {
      const x=s*1.164;
      for(const k of sides) b.box(black,x,.778,z+k*.19,.13,.032,.118);
      b.tube(black,.029,[[x,.78,z-.214],[x,.839,z-.14],[x,.84,z+.14],[x,.78,z+.214]],7);
    }
    b.tube(black,.023,[[s*1.19,.77,-1.47],[s*1.24,.8,-2.16],[s*1.14,.86,-2.95],[s*.89,.989,-3.51],[s*.46,1.146,-3.93]],6);
    for(const [x,y,z] of [[1.19,.78,-1.47],[1.14,.857,-2.95],[.46,1.133,-3.93]]) b.box(black,s*x,y,z,.11,.05,.115);
    b.box(coal,s*1.472,.618,-.692,.08,.191,.484);
    lettering(b,chalk,s,s*1.514,.618,-.682,.126,'07',.19);
    b.tube(chrome,.026,[[s*.69,.61,-2.35],[s*.696,.87,-2.49],[s*.63,1.002,-3.02],[s*.35,1.11,-3.65],[s*.32,.91,-3.73]],7);
  }
  // Centre console and chamfered, swept-back screen.
  b.block(chalk,[[-1.65,.415,.512,1.009,.366],[-1.28,.531,.514,1.224,.493],[-.43,.531,.514,1.224,.493],[-.132,.43,.513,.852,.424]]);
  b.block(coal,[[-1.285,.505,1.18,1.251],[-.422,.505,1.181,1.251],[-.207,.457,.913,1.012]]);
  b.block(gel,[[-1.75,.358,.519,.77,.307],[-1.27,.462,.52,.808,.425]]);
  b.box(vinyl,0,.825,-1.55,.778,.093,.484);
  b.panel(glass,[-.459,1.248,-1.238],[.459,1.248,-1.238],[.397,1.71,-.908],[-.397,1.71,-.908]);
  b.tube(coal,.027,[[-.415,1.717,-.906],[.415,1.717,-.906]],8);
  for(const s of sides) {
    b.panel(tint,[s*.459,1.248,-1.238],[s*.397,1.71,-.908],[s*.434,1.519,-.48],[s*.49,1.24,-.391]);
    b.tube(chrome,.023,[[s*.49,1.239,-1.28],[s*.425,1.745,-.917],[s*.46,1.543,-.455],[s*.503,1.227,-.347]],7);
    b.tube(coal,.022,[[s*.475,1.24,-.342],[s*.538,1.296,-.584],[s*.532,1.279,-1.037],[s*.46,1.19,-1.133]],7);
    b.box(nav[(s+1)/2],s*.531,1.19,-1.091,.058,.065,.118);
    b.box(gel,s*.527,.9,-.868,.033,.079,.797);
    b.box(coal,s*.528,.647,-.732,.033,.189,.445);
    for(let i=0;i<5;i++) b.box(silver,s*.548,.582+i*.033,-.733,.016,.011,.39);
  }
  b.box(black,.223,1.332,-.59,.343,.207,.075);
  b.box(paint(0x1e727b,-.18,0x3be0bb,.7),.223,1.332,-.548,.302,.171,.01);
  for(let i=0;i<3;i++) {
    const x=-.381+.144*i;
    b.tube(chrome,.063,[[x,1.175,-.411],[x,1.175,-.314]],12);
    b.tube(black,.052,[[x,1.175,-.316],[x,1.175,-.308]],12);
    b.beam(orange,[x,1.175,-.303],[x+.02,1.212,-.303],.007);
  }
  b.tube(black,.053,[[-.247,1.014,-.25],[-.247,1.068,-.088]],10);
  b.ring(black,-.247,1.068,-.082,.169,.021,'z',18);
  for(let i=0;i<3;i++) b.beam(steel,[-.247,1.068,-.083],[-.247+.156*sin(i*TAU/3),1.068-.156*cos(i*TAU/3),-.083],.029,.013);
  b.tube(gel,.041,[[-.247,1.068,-.083],[-.247,1.068,-.054]],10);
  for(const x of [.07,.143]) b.tube(black,[.018,.02,.04],[[x,.977,-.22],[x,1.084,-.113],[x,1.146,-.105]],7);
  // Jockey seats. The articulated driver is mounted by the people module.
  for(const z of [.484,1.584]) for(const s of sides) {
    const x=s*.335;
    b.block(coal,[[z-.207,.143,.517,.873,.19],[z+.263,.146,.517,.87,.187]],x);
    b.block(vinyl,[[z-.281,.168,.821,.917],[z-.19,.214,.815,.953],[z+.202,.217,.814,.952]],x);
    b.block(cowl,[[z+.126,.227,.841,1.012],[z+.239,.24,.832,1.383,.203],[z+.334,.189,.961,1.408,.176]],x);
    b.beam(vinyl,[x,1.022,z+.119],[x,1.344,z+.222],.33,.064);
    b.box(gel,x,1.268,z+.337,.352,.046,.018);
    for(const k of sides) b.tube(gel,.014,[[x+k*.199,.94,z-.187],[x+k*.209,.941,z+.146],[x+k*.19,1.361,z+.256]],6);
    b.tube(steel,.018,[[x-.14,1.098,z+.315],[x-.14,1.181,z+.419],[x+.14,1.181,z+.419],[x+.14,1.098,z+.315]],6);
  }
  b.box(pearl,0,.67,2.766,1.535,.324,.677);
  b.box(vinyl,0,.86,2.734,1.531,.098,.609);
  b.box(black,0,.928,2.734,1.01,.049,.489);
  b.box(gel,0,.956,2.733,.104,.01,.488);
  for(const s of sides) {
    cleat(b,s*.657,.91,2.704);
    b.tube(chrome,.036,[[s*.795,.569,2.295],[s*.784,1.133,2.496],[s*.593,1.889,2.86],[s*.346,2.003,2.894],[0,2.003,2.894]],9);
    b.tube(steel,.029,[[s*.798,.61,3.185],[s*.74,1.321,3.055],[s*.593,1.889,2.86]],8);
    b.box(black,s*.484,1.963,2.878,.212,.066,.14);
    b.box(nav[(s+1)/2],s*.484,2.02,2.878,.136,.059,.115);
    // Moulded engine fairings, intakes, tilt bracket and rigging hose.
    const x=s*.404;
    b.box(steel,x,.385,3.384,.41,.517,.364);
    b.tube(cowl,[.094,.133,.197,.222],[[x,-.38,3.878],[x,.02,3.864],[x,.324,3.833],[x,.539,3.791]],10);
    b.tube(black,.182,[[x,.211,3.842],[x,.266,3.842]],10);
    b.block(coal,[[3.589,.12,.116,.149],[3.851,.217,.116,.149],[4.128,.143,.116,.149]],x);
    b.tube(black,.048,[[x+s*.181,.463,3.106],[x+s*.328,.679,3.36],[x+s*.294,.703,3.676],[x,.604,3.801]],8);
    const sections=[[3.443,.175,.4,.987],[3.56,.286,.322,1.154],[3.761,.31,.331,1.229],[4.034,.301,.394,1.224],[4.218,.23,.485,1.116],[4.26,.192,.562,.981]];
    b.skin(i=>i===4?silver:cowl,sections.map(([z,w,l,h])=>[[x-w*.77,l,z],[x+w*.77,l,z],[x+w,l+.174,z],[x+w,h-.143,z],[x+w*.7,h,z],[x-w*.7,h,z],[x-w,h-.143,z],[x-w,l+.174,z]]));
    for(const k of sides) {
      b.panel(gel,[x+k*.311,.701,3.72],[x+k*.305,.761,4.024],[x+k*.305,.83,4.024],[x+k*.311,.739,3.72]);
      for(let i=0;i<4;i++) b.box(black,x+k*.31,.882,3.682+i*.059,.023,.123,.03);
    }
    b.box(black,x,.843,4.258,.363,.21,.017);
    lettering(b,chalk,0,x,.859,4.269,.094,'280',.155);
    b.box(gel,x,.654,4.26,.351,.037,.016);
    b.tube(steel,.021,[[x-.227,.47,3.294],[x-.177,.588,3.396],[x+.18,.588,3.396],[x+.211,.47,3.294]],6);
  }
  b.tube(chrome,.022,[[0,2,2.894],[0,2.222,2.921]],7);
  b.tube(white,.053,[[0,2.206,2.921],[0,2.292,2.931]],9);
}

function visitor(b,x,y,z,i,scale=1) {
  const jacket=[0xad4130,0x234556,0x987760,0x2d3134,0xbb8d3d,0x444953,0xbeb3a1][i%7];
  const skin=[0x975c42,0xce9272,0x784a34,0xd8aa8a][i%4], hair=[0x332119,0x201e20,0x946141][i%3];
  const p=h=>[x,y+h*scale,z];
  b.tube(jacket,[.158,.204,.139],[p(.02),p(.423),p(.507)],6);
  for(const s of sides) {
    const lean=.036*sin(i*4+s);
    b.tube(jacket,[.079,.065,.051],[[x+s*.137,y+.417*scale,z],[x+s*.204,y+.194*scale,z-.037],
      [x+s*.126,y+.164*scale+lean,z-.256]],5,false);
  }
  b.tube(skin,[.082,.119,.097],[p(.49),p(.604),p(.704)],7);
  b.tube(hair,[.123,.091,.051],[p(.639),p(.735),p(.758)],7);
}
function ensign(b,x,y,z,height) {
  b.tube(steel,.023,[[x,y,z],[x,y+height,z+.17]],6);
  const p=(u,v)=>[x+.13*sin(u*6),y+height-.05-v*.52-.09*u,z+.16+u*.94];
  for(let i=0;i<4;i++) b.panel(0xc2322c,p(i/4,0),p((i+1)/4,0),p((i+1)/4,1),p(i/4,1));
  for(const c of [-.007,.007]) {
    const q=(u,v)=>{const a=p(u,v); a[0]+=c;return a;};
    for(let i=0;i<2;i++) b.panel(ink,q(i/4,0),q((i+1)/4,0),q((i+1)/4,.5),q(i/4,.5));
  }
  b.beam(chalk,p(.25,0),p(.25,.5),.037); b.tube(chalk,.024,[p(0,.25),p(.25,.25),p(.5,.25)],4);
}
function clipper(b) {
  // Two wave-piercing hulls; an open tunnel beneath the passenger deck.
  const waterline=0x164066, fascia=0x102738, ice=0xcee6e9, blue=0x116799;
  const chine=[[-16.6,.047,1.68],[-15.3,.49,1.57],[-12,.886,1.39],[-8,1.079,1.34],
    [9,1.079,1.34],[14.7,.955,1.27],[15.72,.86,1.19]];
  for(const s of sides) {
    const cx=s*3.21;
    b.skin(i=>i===2||i===7?teal:i===3||i===5?chalk:waterline,chine.map(([z,w,h])=>[
      [cx-w*.75,-.61,z],[cx+w*.75,-.61,z],[cx+w*.96,.359,z],[cx+w,.475,z],[cx+w,h,z],
      [cx-w,h,z],[cx-w,.475,z],[cx-w*.96,.359,z]]));
    for(const k of sides) {
      b.tube(black,.077,chine.map(([z,w,h])=>[cx+w*k,h-.155,z]),6);
      b.tube(chalk,.042,chine.map(([z,w,h])=>[cx+w*k,h-.36,z]),5);
    }
    b.tube(black,.088,[[cx,.015,-16.61],[cx,1.71,-16.61]],6);
    rails(b,[[s*3.23,1.66,-16.48],[s*3.64,1.57,-15.23],[s*3.927,1.42,-13.52],[s*4.12,1.41,-11.9],[s*4.19,1.41,-10.44]],.772);
    rails(b,[[s*3.19,1.67,-16.45],[s*2.74,1.56,-15.16],[s*2.5,1.406,-13.12],[s*.87,1.4,-13.12],[0,1.4,-13.12]],.773);
    cleat(b,s*3.29,1.59,-15.34);
    b.box(black,s*3.31,.697,15.761,1.37,.945,.132);
    b.box(steel,s*3.31,.817,15.841,1.139,.238,.065);
  }
  b.block(pearl,[[-13.19,2.89,1.06,1.421,3.1],[-11.22,4.06,.852,1.412,4.11],[-7,4.266,.818,1.405,4.28],[12.922,4.266,.83,1.405,4.28],[15.544,4.11,.903,1.37,4.112]]);
  b.block(0x607681,[[9.68,4.2,1.401,1.422],[15.47,4.01,1.354,1.402]]);
  // Saloon and raised bridge, framed by an overhanging silver visor.
  b.block(chalk,[[-12.145,2.23,1.396,1.893,2.12],[-10.8,3.645,1.399,1.943],[-8.25,4.059,1.4,1.99],[10.49,4.059,1.399,1.99],[11.89,3.72,1.39,1.99]]);
  b.block(fascia,[[-10.365,3.147,1.948,3.298,2.92],[-8.21,4.01,1.945,3.298,3.83],[10.46,4.01,1.947,3.298,3.83],[11.61,3.52,1.945,3.298,3.29]]);
  b.block(chalk,[[-10.69,2.84,3.212,3.381],[-8.34,3.98,3.212,3.472],[10.331,3.98,3.212,3.472],[12.24,3.66,3.192,3.356]]);
  b.block(ice,[[-8.33,3.81,3.47,3.54,3.66],[9.88,3.81,3.47,3.54,3.66],[11.917,3.2,3.318,3.387,3.13]]);
  // Individually glazed swept panes over the forward crossbeam.
  for(let i=-3;i<3;i++) {
    const a=i/3,d=(i+1)/3;
    const pt=(t,h)=>[t*(h?2.803:2.172),h?3.236:1.889,h?-10.652:-12.131];
    b.panel(i%2?glass:tint,pt(a,0),pt(d,0),pt(d,1),pt(a,1));
    b.beam(fascia,pt(a,0),pt(a,1),.064);
  }
  b.block(chalk,[[-8.976,1.925,3.38,3.6],[-8.57,2.099,3.36,3.656],[-5.464,2.099,3.378,3.656],[-4.574,1.66,3.398,3.527]]);
  b.block(glass,[[-8.867,1.864,3.588,4.096,1.97],[-5.609,1.93,3.58,4.096,1.97]]);
  b.block(chalk,[[-9.056,2.076,4.066,4.176],[-5.29,2.074,4.066,4.19]]);
  for(let i=-2;i<=2;i++) b.box(chalk,.925*i,3.818,-8.88,.051,.498,.062);
  for(const s of sides) {
    const pt=(x,y,z)=>[s*x,y,z];
    b.panel(glass,pt(2.151,1.889,-12.128),pt(3.66,1.931,-10.79),pt(3.017,3.242,-10.42),pt(2.805,3.236,-10.65));
    b.panel(tint,pt(3.656,1.931,-10.79),pt(4.013,1.955,-8.19),pt(3.846,3.243,-8.197),pt(3.015,3.24,-10.42));
    b.beam(chalk,pt(3.608,1.904,-10.83),pt(3.013,3.244,-10.44),.111);
    b.beam(fascia,pt(2.145,1.87,-12.13),pt(2.809,3.244,-10.644),.09);
    b.beam(chalk,pt(4.022,1.882,-8.206),pt(3.844,3.263,-8.206),.122);
    b.box(chalk,s*1.96,3.834,-7.234,.062,.53,.084);
    b.box(nav[(s+1)/2],s*2.093,4.107,-8.482,.106,.129,.327);
    // Separate mullions, door openings and the broad white name band.
    for(let i=0;i<16;i++) {
      const z=-8.107+i*1.153, door=i===1||i===14;
      if(door) {
        b.box(pearl,s*4.076,2.307,z+.538,.067,1.798,1.14);
        for(const k of sides) b.box(cabin,s*4.116,2.541,z+.54+k*.245,.031,1.021,.408);
        b.box(warm,s*4.125,3.13,z+.54,.037,.055,.68);
      } else {
        const point=(q,h)=>pt(h?3.869:4.015,h?3.139:2.046,z+q+(h?.107:0));
        b.panel(i%5===0?glass:i%2?cabin:dim,point(.02,0),point(1.112,0),point(1.112,1),point(.02,1));
        b.beam(0x405767,point(.012,0),point(.012,1),.04);
      }
    }
    b.box(ink,s*4.065,1.957,1.18,.04,.078,18.59);
    b.box(blue,s*4.075,1.416,.6,.04,.068,17.23);
    lettering(b,ink,s,s*4.083,1.69,.137,.307,'THAMES CLIPPERS',.115);
    for(const [k,col] of [[0,ink],[.519,teal],[1.036,red]]) {
      b.panel(col,pt(4.091,1.466,3.374+k),pt(4.091,1.466,3.808+k),pt(4.091,1.911,4.165+k),pt(4.091,1.911,3.727+k));
    }
    b.panel(blue,pt(4.074,1.41,9.48),pt(4.078,1.41,10.46),pt(3.981,3.329,10.263),pt(3.981,3.329,8.795));
    b.panel(teal,pt(4.096,1.41,10.12),pt(4.096,1.41,10.483),pt(4.014,3.29,9.735),pt(4.014,3.29,9.409));
    for(const z of [-6.4,8.59,12.377,14.566]) b.box(black,s*4.278,.97,z,.191,.839,.314);
    rails(b,[[s*4.165,1.405,11.254],[s*4.08,1.405,13.317],[s*3.964,1.405,15.303],[s*1.965,1.405,15.343],[0,1.405,15.343]],.916);
    lifeRing(b,s*4.106,1.935,13.913);
    b.box(ink,s*3.393,1.742,13.347,.647,.534,2.394);
    b.box(pearl,s*3.656,2.081,13.347,.153,.602,2.394);
    for(let i=0;i<2;i++) visitor(b,s*3.243,2.004,12.703+i*.955,i+(s+1)*2);
    for(let i=0;i<6;i++) {
      const z=-4.19+i*2.34;
      b.box(0x9baeb5,s*1.66,3.55,z,2.54,.037,2.203);
      b.box(0x627984,s*1.66,3.579,z,2.357,.026,2.047);
      for(let k=1;k<=3;k++) b.box(0x96a8a9,s*1.66,3.596,z+(k-2)*.514,2.36,.014,.024);
    }
    for(const z of [-2.908,2.85,7.31]) {
      b.tube(chalk,.217,[[s*3.398,3.721,z-.763],[s*3.398,3.721,z+.763]],9);
      for(const k of sides) b.tube(steel,.224,[[s*3.398,3.721,z+k*.437],[s*3.398,3.721,z+k*.437+.067]],9,false);
    }
    b.panel(cabin,pt(.03,1.986,11.626),pt(3.4,1.986,11.626),pt(3.197,3.123,11.626),pt(.03,3.123,11.626));
    b.box(warm,s*2.863,3.172,11.733,.845,.044,.059);
    b.box(red,s*.492,1.179,15.564,.285,.147,.073);
  }
  for(const z of [-2.426,1.381,5.188]) {
    b.box(pearl,0,3.683,z,.765,.307,2.068);
    for(let k=-3;k<=3;k++) b.box(0x687983,0,3.841,z+k*.254,.676,.018,.091);
  }
  b.box(steel,0,4.236,-6.877,.366,.13,.462);
  b.box(white,0,4.347,-6.877,.781,.112,.181);
  ensign(b,0,1.407,15.36,1.824);
}

const cream=0xf5e6c9, timber=0x975436, oak=0x67341f, green=0x204843;
function heritage(b) {
  // A low open promenade above a varnished river saloon.
  const navy=0x132531, deck=0x987656, burgundy=0x842c29;
  const shape=[[-13.94,.072,1.673],[-13.349,.788,1.496],[-12.35,1.573,1.276],[-10.88,2.382,1.13],
    [-8.49,2.961,1.075],[-6.4,3.145,1.051],[8.834,3.145,1.051],[11.605,2.966,1.117],[12.701,2.522,1.142],[13.24,1.57,1.155],[13.37,.479,1.155]];
  b.skin(i=>i===4?deck:i===0||i===1||i===7?burgundy:i===3||i===5?cream:navy,
    shape.map(([z,w,h])=>[[-w*.71,-.61,z],[w*.71,-.61,z],[w*.944,.147,z],[w,h-.058,z],
      [w,h,z],[-w,h,z],[-w,h-.058,z],[-w*.944,.147,z]]));
  b.block(cream,[[-9.685,1.855,.961,2.911],[-8.455,2.713,.997,2.911],[-6.341,2.847,1.036,2.911],[8.897,2.847,1.036,2.911],[10.127,2.486,.987,2.911]]);
  b.block(oak,[[-9.864,1.923,2.859,3.014],[-8.529,2.87,2.859,3.014],[-6.17,3.079,2.859,3.014],[8.82,3.079,2.859,3.014],[10.57,2.63,2.859,3.014]]);
  b.block(0x597567,[[-9.798,1.918,3.011,3.077],[-8.459,2.825,3.011,3.077],[-6.268,3.043,3.011,3.077],[8.841,3.043,3.011,3.077],[10.434,2.568,3.011,3.077]]);
  for(const z of [-9.72,10.145]) for(let i=-2;i<=2;i++) {
    b.box(timber,i*.712,2.159,z,.693,1.182,.085);
    b.box(i%2?dim:cabin,i*.712,2.164,z+Math.sign(z)*.051,.603,1.032,.024);
  }
  for(const s of sides) {
    b.tube(black,.062,shape.map(([z,w,h])=>[s*w,h-.174,z]),6);
    b.tube(brass,.023,shape.map(([z,w,h])=>[s*(w+.006),h-.296,z]),5);
    rails(b,shape.slice(0,6).map(([z,w,h])=>[s*w*.961,h,z]),.737,cream);
    rails(b,shape.slice(6).map(([z,w,h])=>[s*w*.976,h,z]),.79,cream);
    b.tube(coal,.167,[[s*2.38,1.126,-10.352],[s*2.38,1.459,-10.352]],9);
    b.box(timber,s*2.85,2.174,1.271,.064,1.218,15.216);
    b.box(green,s*2.863,1.276,1.271,.061,.236,15.232);
    b.box(oak,s*2.89,1.538,1.271,.097,.093,15.23);
    b.box(oak,s*2.889,2.793,1.27,.122,.1,15.239);
    for(let i=0;i<14;i++) {
      const z=-5.793+i*1.081;
      if(i===2||i===12) {
        b.box(cream,s*2.91,1.902,z,.104,1.815,1.06);
        b.box(0x603722,s*2.972,1.914,z,.043,1.752,.898);
        b.box(dim,s*3.002,2.228,z,.02,.997,.731);
        b.box(brass,s*3.031,1.675,z+.297,.078,.06,.098);
      } else {
        const x=s*2.894, col=i%5===3?glass:i%3===2?dim:cabin;
        b.panel(col,[x,1.633,z-.479],[x,1.633,z+.479],[x,2.568,z+.479],[x,2.568,z-.479]);
        b.panel(col,[x,2.568,z-.479],[x,2.568,z+.479],[x,2.705,z+.343],[x,2.705,z-.343]);
        b.box(cream,s*2.902,2.463,z,.032,.034,.966);
      }
      b.tube(brass,.115,[[s*3.078,.532,z],[s*3.13,.532,z]],9);
      b.tube(black,.087,[[s*3.129,.532,z],[s*3.142,.532,z]],9);
    }
    b.panel(glass,[s*2.708,1.649,-8.526],[s*2.841,1.649,-6.482],[s*2.841,2.684,-6.482],[s*2.708,2.684,-8.526]);
    b.panel(tint,[s*1.92,1.619,-9.61],[s*2.669,1.619,-8.575],[s*2.669,2.681,-8.575],[s*1.92,2.681,-9.61]);
    b.box(coal,s*2.918,1.846,1.323,.092,.478,4.237);
    lettering(b,cream,s,s*2.97,1.855,1.323,.23,'RIVER STAR');
    const top=[[0,3.07,-9.582],[s*1.853,3.07,-9.582],[s*2.72,3.07,-8.346],
      ...Array.from({length:11},(_,i)=>[2.912*s,3.07,-6.312+i*1.49]),[s*2.41,3.07,10.289],[s*1.21,3.07,10.289],[0,3.07,10.289]];
    rails(b,top,.854,cream,.036);
    b.tube(timber,.049,top.map(([x,y,z])=>[x,y+.878,z]),6);
    for(const z of [-5.389,6.484]) lifeRing(b,s*2.998,3.527,z,.301);
    for(const z of [-4.683,7.184]) b.box(warm,s*2.985,2.878,z,.142,.076,.314);
    for(let i=0;i<10;i++) {
      const z=-3.917+1.417*i;
      b.box(oak,s*1.611,3.29,z,1.556,.406,.368);
      b.box(timber,s*1.611,3.496,z,1.817,.082,.487);
      b.box(timber,s*1.611,3.668,z+.214,1.817,.354,.078);
      b.box(oak,s*1.611,3.798,z+.257,1.817,.051,.029);
      if((i*3+s+2)%5<3) visitor(b,s*(i%2?1.218:2.03),3.537,z-.03,i+3*s+4,.96);
      if((i+s)%4===2) visitor(b,s*1.648,3.535,z-.056,i+8);
    }
    b.box(nav[(s+1)/2],s*1.589,4.055,-7.546,.187,.156,.335);
    b.tube(brass,.099,[[s*1.731,1.411,-12.075],[s*1.731,1.643,-12.075]],7);
  }
  b.box(timber,0,3.356,-6.869,3.081,.578,2.51);
  b.box(glass,0,3.908,-6.869,3.072,.539,2.464);
  b.box(cream,0,4.222,-6.869,3.323,.145,2.678);
  for(let i=-2;i<=2;i++) b.box(cream,i*.768,3.917,-8.112,.066,.604,.091);
  b.box(white,0,4.239,-8.238,.305,.089,.054);
  b.box(black,0,1.579,-12,.438,.557,.521);
  b.tube(steel,.136,[[-.413,1.836,-12],[.413,1.836,-12]],8);
  ensign(b,0,1.135,13.227,2.853);
}

function barge(b) {
  const yellow=0xe1a435, iron=0x39424a, oxide=0x863b2c;
  const shape=[[-15.76,2.55,.781],[-15.116,3.297,.187],[-13.346,3.662,-.39],[12.91,3.662,-.39],[14.644,3.235,.051],[15.098,2.761,.413]];
  b.skin(i=>i===2?iron:oxide,shape.map(([z,w,h])=>[[-w*.969,h,z],[w*.969,h,z],[w,1.148,z],[-w,1.148,z]]));
  b.box(black,0,1.14,-2.661,6.03,.04,19.968);
  for(const s of sides) {
    b.tube(black,.124,shape.map(([z,w])=>[s*w,.934,z]),6);
    b.box(rust,s*2.906,1.533,-2.636,.152,.791,19.91);
    b.box(iron,s*2.911,1.959,-2.64,.262,.103,20.054);
    for(let i=0;i<16;i++) b.box(oxide,s*3.027,1.562,-12.423+i*1.299,.124,.814,.073);
    for(const z of [-12.377,-6.967,1.741,7.893,12.183]) {
      b.ring(black,s*3.768,.718,z,.407,.125,'x',12);
      b.tube(rope,.043,[[s*3.856,1.019,z],[s*3.612,1.256,z],[s*3.169,1.242,z]],5);
    }
    for(const z of [-14,8.44,12.733]) {
      b.box(0x11171b,s*2.893,1.22,z,.704,.147,.42);
      for(const k of sides) b.tube(coal,.137,[[s*2.893+k*.193,1.246,z],[s*2.893+k*.193,1.571,z]],7);
    }
    b.box(oxide,0,1.535,-2.64+s*9.946,5.847,.873,.176);
    for(const z of [8.426,11.69]) lifeRing(b,s*2.364,1.988,z);
    rails(b,[[s*3.386,1.15,7.515],[s*3.386,1.15,10.339],[s*3.292,1.15,12.987],[s*2.614,1.15,14.748],[0,1.15,14.748]],.84,yellow);
    b.box(nav[(s+1)/2],s*1.776,3.991,9.212,.117,.131,.302);
    b.box(black,s*2.314,1.956,10.014,.084,.671,1.403);
    for(let i=0;i<5;i++) b.box(steel,s*2.368,1.731+i*.11,10.014,.026,.026,1.272);
  }
  // Low battered steel hatch covers; alternating ribs and tied-down tarpaulin.
  for(let i=0;i<9;i++) {
    const z=-11.435+i*2.189;
    b.skin(i%3?0x677471:0x566964,[-1,1].map(k=>[[-2.836,1.834,z+k*1.085],[2.836,1.834,z+k*1.085],[2.836,1.903,z+k*1.085],[0,2.365,z+k*1.085],[-2.836,1.903,z+k*1.085]]));
    b.tube(i%2?rope:iron,.064,[[-2.953,1.928,z],[0,2.404,z],[2.953,1.928,z]],5);
  }
  b.box(yellow,0,1.828,10.268,4.641,1.36,4.986);
  b.box(cream,0,2.562,10.268,4.879,.126,5.168);
  b.box(yellow,0,2.84,10.554,3.165,.484,3.307);
  b.box(glass,0,3.492,10.554,3.143,.891,3.294);
  for(const s of sides) {
    for(let i=-2;i<=2;i++) b.box(cream,i*.776,3.483,10.554+s*1.65,.089,.957,.106);
    for(let i=-1;i<=1;i++) b.box(cream,s*1.574,3.483,10.554+i*1.169,.087,.919,.081);
  }
  b.box(yellow,0,3.988,10.554,3.496,.134,3.679);
  b.box(white,0,4.145,10.554,.288,.183,.293);
  b.tube(black,.229,[[1.703,1.213,13.484],[1.703,3.455,13.484],[1.703,3.65,13.732]],8);
  b.tube(yellow,.239,[[1.703,2.675,13.484],[1.703,2.988,13.484]],8);
  for(let i=0;i<3;i++) b.ring(rope,-1,1.183+i*.057,-14.16,.613-i*.08,.05,'y',12);
}

function narrowboat(b,colour,trim) {
  b.block(black,[[-8.42,.14,-.2,.863,.23],[-7.97,.677,-.37,.783,.811],[-6.83,1.045,-.55,.713,1.165],
    [6.73,1.045,-.55,.713,1.165],[7.83,.899,-.36,.72,.96],[8.21,.497,-.326,.731,.54]]);
  b.box(colour,0,1.433,-.289,2.023,1.493,12.496);
  b.box(trim,0,2.179,-.288,2.138,.095,12.631);
  b.box(cream,0,2.246,-.286,2.008,.057,12.563);
  for(const s of sides) {
    b.box(trim,s*1.02,.886,-.292,.035,.059,12.468);
    b.box(trim,s*1.02,2.011,-.292,.035,.044,12.468);
    b.box(0x5e2b23,s*1.02,1.461,4.348,.04,.873,2.52);
    lettering(b,cream,s,s*1.048,1.461,4.348,.22,'WILLOW');
    for(let i=0;i<6;i++) {
      const z=-5.777+i*1.448;
      b.box(cream,s*1.021,1.512,z,.045,.738,.996);
      b.box(i%2?dim:cabin,s*1.056,1.519,z,.029,.647,.883);
      b.box(brass,s*1.073,1.688,z,.028,.034,.9);
    }
    for(const z of [-6.33,.3,5.794]) {
      b.tube(rope,.021,[[s*1.023,.953,z],[s*1.203,.693,z],[s*1.236,.521,z]],5);
      b.tube(coal,.118,[[s*1.236,.213,z],[s*1.236,.536,z]],7);
    }
    b.box(oak,0,1.406,-.289+s*6.258,1.035,1.412,.071);
    b.box(dim,0,1.729,-.289+s*6.303,.849,.59,.031);
    cleat(b,0,.761,s*7.714);
    // Short lines to white-capped mooring piles.
    b.tube(rope,.027,[[0,.865,s*7.714],[.48,.672,s*8.453],[1.08,.951,s*9.12]],5);
    b.tube(coal,.156,[[1.08,-.411,s*9.12],[1.08,1.34,s*9.12]],8);
    b.tube(chalk,.161,[[1.08,1.31,s*9.12],[1.08,1.543,s*9.12]],8);
  }
  b.tube(black,.115,[[.57,2.22,4.508],[.57,3.264,4.508]],9);
  b.tube(brass,.122,[[.57,3.101,4.508],[.57,3.181,4.508]],9);
  b.tube(chrome,.044,[[0,.697,7.927],[0,1.475,7.927],[0,1.534,6.886]],7);
  b.ring(rope,-.377,2.318,-2.586,.46,.056,'y');
  for(const z of [-4.837,0,3.848]) b.tube(brass,[.149,.213,.103],[[0,2.272,z],[0,2.388,z],[0,2.445,z]],8);
}

function tender(b) {
  const shape=[[-2.742,.05,.829],[-2.414,.556,.728],[-1.77,.918,.63],[-.69,1.112,.55],[1.685,.987,.53],[2.164,.86,.534]];
  b.skin(i=>i===2?0x806857:ink,shape.map(([z,w,h])=>[[-.69*w,-.412,z],[.69*w,-.412,z],[w,h,z],[-w,h,z]]));
  for(const s of sides) {
    b.tube(cream,.053,shape.map(([z,w,h])=>[w*s,h,z]),7);
    b.tube(black,.029,shape.map(([z,w,h])=>[w*s,h-.093,z]),6);
    b.tube(rope,.025,[[-.759,.547,s*1.854],[-1.216,.602,s*2.313],[-1.616,.844,s*2.872]],5);
    for(const z of [-1.334,.223,1.636]) b.tube(chalk,.108,[[s*1.052,.257,z],[s*1.052,.618,z]],6);
  }
  b.block(0x817d64,[[-2.22,.384,.666,.71],[-1.321,.906,.55,1.103,.699],[.78,.924,.528,.83,.752],[1.76,.831,.524,.584]]);
  for(const z of [-.52,.61]) b.tube(rope,.022,[[-1.118,.482,z],[-.77,1.039,z],[.77,1.039,z],[1.118,.482,z]],5);
  b.box(coal,0,.336,2.35,.44,.991,.417);
  b.box(0x455969,0,.82,2.334,.572,.303,.58);
  b.box(red,0,.754,2.637,.518,.046,.032);
}

// Origin: (285, WATER, 60). Landing deck +.72, bank apron from x=312..316.
function landing(b) {
  const blue=0x204361, yellow=0xe5b741, plate=0x718087;
  b.box(0x222f39,3,.052,0,5.936,.931,20.85);
  b.box(blue,3,.553,0,6,.194,21);
  b.box(0x413e38,3,.635,0,5.936,.086,20.918);
  const planks=[0x978270,0x968577,0x877967,0x9a8977,0x928170];
  for(let i=0;i<107;i++) b.box(planks[i%5],3,.694,(i-53)*.195,5.847,.052,.187);
  for(const s of sides) {
    const x=3+s*2.968;
    b.box(yellow,x,.711,0,.073,.033,20.987);
    b.box(black,x,.447,0,.149,.111,21.009);
    for(let i=-4;i<=4;i++) {
      const z=i*2.372;
      b.box(black,x+s*.049,.317,z,.132,.62,.216);
      b.box(steel,x,.598,z,.088,.086,.242);
      b.box(warm,x-s*.271,.725,z,.105,.016,.214);
    }
    for(const z of [-7.082,-4.822,4.822,7.072]) cleat(b,x-s*.225,.73,z);
    for(const k of sides) {
      const z=k*9.708, px=3+s*2.356;
      b.tube(black,.29,[[px,-.733,z],[px,3.467,z]],12);
      b.tube(blue,.324,[[px,.722,z],[px,1.273,z]],12);
      b.tube(pearl,[.302,.302,.08],[[px,3.074,z],[px,3.464,z],[px,3.713,z]],12);
      for(const h of [1.31,2.795]) b.tube(yellow,.302,[[px,h,z],[px,h+.13,z]],12);
      b.tube(warm,.085,[[px,3.699,z],[px,3.843,z]],9);
    }
    rails(b,[[.411,.723,s*10.273],[2.015,.723,s*10.273],[3.879,.723,s*10.273],[5.58,.723,s*10.273]],1.047,steel);
    rails(b,[[5.772,.723,s*9.45],[5.772,.723,s*8.2],[5.772,.723,s*6.458],[5.772,.723,s*4.67],[5.772,.723,s*3.267],[5.772,.723,s*1.419]],1.047,steel);
    lifeRing(b,5.63,1.285,s*4.451,.326);
    b.box(blue,5.61,1.169,s*2.368,.377,.912,.526);
    b.box(pearl,5.61,1.647,s*2.368,.408,.067,.569);
    b.box(warm,5.405,1.537,s*2.368,.05,.094,.32);
    for(const z of [3.641,9.36]) cleat(b,5.79,.724,z);
  }
  for(let i=0;i<3;i++) b.ring(rope,1.48,.765+i*.063,-7.26,.451-i*.079,.043,'y',14);
  for(const z of [-6.71,6.71]) {
    b.box(blue,3.575,1.814,z,.112,2.251,.115);
    b.box(blue,3.575,2.643,z,.131,.68,2.752);
    b.box(pearl,3.575,2.295,z,.131,.054,2.746);
    for(const s of sides) lettering(b,paint(chalk,.4,0xffecc8,.79),s,3.575+s*.072,2.64,z,.218,'PIER 07');
    b.box(warm,3.575,3.017,z,.186,.064,2.894);
  }
  // Gangway: individual anti-slip strips, side trusses, continuous handrails.
  const ramp=(u,h,z)=>[5.79+21.21*u,.72+7.53*u+h,z];
  b.beam(plate,ramp(0,-.107,0),ramp(1,-.107,0),2.768,.196);
  b.box(plate,29,8.153,0,4.092,.193,2.77);
  for(let i=0;i<74;i++) b.box(0x48545c,5.79+21.21*(i+.5)/74,.727+7.53*(i+.5)/74,0,.043,.022,2.62);
  for(const s of sides) {
    const z=s*1.337;
    b.beam(blue,ramp(0,-.123,z),ramp(1,-.123,z),.148,.429);
    for(const h of [.655,1.119]) {
      b.tube(h>1?chrome:steel,.043,[ramp(0,h,z),ramp(1,h,z),[30.99,8.25+h,z]],7);
    }
    for(let i=0;i<=16;i++) {
      const u=i/16;
      b.beam(steel,ramp(u,0,z),ramp(u,1.131,z),.073);
      if(i<16) b.beam(pearl,ramp(u,i%2+.028,z),ramp(u+1/16,1.028-i%2,z),.056);
      if(i%4===0) b.box(warm,...ramp(u,.185,z-s*.053),.138,.077,.06);
    }
    for(const x of [29,30.95]) b.box(steel,x,8.787,z,.078,1.13,.077);
    b.box(blue,30.742,9.429,s*1.54,.171,2.358,.17);
    b.box(warm,30.742,10.702,s*1.54,.226,.336,.214);
    b.box(blue,30.742,10.904,s*1.54,.244,.078,.241);
  }
}

// A tile of band-limited noise, sampled twice at different scales and speeds.
// Keep the foam in linear colour; the stock Basic shader still does fog, tone
// mapping and output conversion, and works with logarithmic depth buffers.
function chopMap() {
  const n=128, samples=new Float32Array(n*n), pixels=new Uint8Array(n*n);
  let seed=8942;
  for(let i=0;i<samples.length;i++) {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0; samples[i]=seed/4294967296;
  }
  const at=(x,y)=>samples[(y&127)*n+(x&127)];
  function noise(x,y,period) {
    const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),d=smooth(y-j);
    const u=(i+1)%period,v=(j+1)%period;
    return (1-d)*((1-a)*at(i,j)+a*at(u,j))+d*((1-a)*at(i,v)+a*at(u,v));
  }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const v=.36*noise(x/8,y/8,16)+.29*noise(x/4,y/4,32)+.21*noise(x/2,y/2,64)+.14*at(x,y);
    pixels[y*n+x]=255*sat(.5+1.67*(v-.5));
  }
  const tex=new T.DataTexture(pixels,n,n,T.RedFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.generateMipmaps=true;
  tex.magFilter=T.LinearFilter; tex.minFilter=T.LinearMipMapLinearFilter; tex.needsUpdate=true;
  return tex;
}
function foamMaterial(uniforms) {
  const mat=new T.MeshBasicMaterial({ transparent:true, depthWrite:false, side:T.DoubleSide });
  mat.forceSinglePass=true;
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,uniforms);
    const shared='varying vec2 riverUV, fleck; varying vec3 foam; uniform float riverTime;\n';
    shader.vertexShader = shared+'attribute vec3 wash;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        foam=wash;
        float vert=mod(float(gl_VertexID),3.);
        fleck=wash.z<.5?vec2(0.):(vert<.5?vec2(-1.,-.67):vert<1.5?vec2(1.,-.67):vec2(0.,1.334));
        riverUV=(modelMatrix * vec4(position,1.)).xz;
        float phase=riverUV.x*2.14+riverUV.y*1.63;
        transformed.y += .005*sin(phase+riverTime*3.31)+.004*cos(phase*2.13-riverTime*4.17);`);
    shader.fragmentShader = shared+'uniform sampler2D chop; uniform float riverNight; uniform vec3 riverSky,riverSun;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        // The wake moves over the noise field, not vice versa. This keeps
        // the froth streaming aft even from a locked chase camera.
        vec2 uv = riverUV * .137;
        vec2 d = vec2(.039,-.047) * riverTime;
        float a = texture2D(chop,uv+d).r;
        float b = texture2D(chop,vec2(uv.y,-uv.x)*3.82-d+a*.039).r;
        // Break the surface into aerated patches between windows of real
        // reflected water. Never sample the active river mirror in this pass.
        float grit = texture2D(chop,uv*11.73 + .4*vec2(b,a) - 1.8*d).r;
        float cell = .37*a+.4*b+.23*grit;
        float edge = abs(foam.x+(a-.5)*.72+(b-.5)*.36);
        float density = (1.-smoothstep(.29,1.,edge))*(1.-smoothstep(.72,1.,abs(foam.x)));
        float lace = 1.-smoothstep(.012,.106,abs(grit*.72+b*.28-.492));
        float froth = smoothstep(.445,.665,cell+.09*density);
        float spray = foam.z;
        float alpha = mix(density*(.053+.73*froth+.16*lace)*(.34+.88*grit),(.77+.51*b)*(1.-smoothstep(.08,.748,length(fleck))),spray);
        diffuseColor.a *= min(1.,foam.y*alpha);
        float shade = .48+.52*smoothstep(5.,24.,abs(riverUV.y));
        vec3 lighting = riverSky*vec3(.95,.86,.74)*.83+riverSun*shade*(.092+.152*grit);
        vec3 body = mix(vec3(.32,.56,.54),vec3(1.02,1.08,1.11),max(spray,froth));
        diffuseColor.rgb=lighting*body*mix(.58+.51*grit,1.44,spray)*(.54+.46*shade);`);
  };
  return mat;
}

// Hull entries, paired divergent crests and two propeller streams in one draw.
// Traffic has a straight, immutable trail. The RIB samples a time history of
// its actual stern so that the wake stays in the river through a turn or stop.
function makeWash(root, uniforms, spec, player=false) {
  const {stern,bow,beam,props,run,force}=spec;
  const steps=player?64:32, stride=player?5:3, tracks=6;
  const trackSize=(steps+1)*stride, sprayCount=player?846:0;
  // Independent dimensions for droplets; a single phase ramp produces a
  // dotted lattice in a still and conspicuous parallel lanes in motion.
  let noiseSeed=218133;
  const drops=Float32Array.from({length:sprayCount*6},()=>{
    noiseSeed=(Math.imul(noiseSeed,1664525)+1013904223)>>>0;return noiseSeed/4294967296;
  });
  const startSpray=trackSize*tracks, count=startSpray+sprayCount*3;
  const pos=new T.BufferAttribute(new Float32Array(count*3),3);
  const wash=new T.BufferAttribute(new Float32Array(count*3),3);
  const indices=[];
  for(let k=0;k<tracks;k++) for(let i=0;i<steps;i++) for(let j=0;j<stride-1;j++) {
    const v=k*trackSize+i*stride+j;
    indices.push(v,v+stride,v+1,v+1,v+stride,v+stride+1);
  }
  for(let i=startSpray;i<count;i++) indices.push(i);
  const g=new T.BufferGeometry();
  if(player) {pos.setUsage(T.DynamicDrawUsage); wash.setUsage(T.DynamicDrawUsage);}
  g.setAttribute('position',pos); g.setAttribute('wash',wash); g.setIndex(indices);
  const mesh=new T.Mesh(g,foamMaterial(uniforms));
  mesh.name=player?'Launch • wake & spray':'Traffic • wake'; mesh.renderOrder=4; mesh.visible=false;
  mesh.position.y=WATER;
  root.add(mesh);
  const spread=beam*.19+.15;
  function row(track,i,x,z,rx,rz,offset,width,height,level) {
    let idx=track*trackSize+i*stride;
    for(let k=0;k<stride;k++,idx++) {
      const across=2*k/(stride-1)-1, dist=offset+width*across;
      pos.setXYZ(idx,x+dist*rx,.018+min(.022,height)*(1-across*across),z+dist*rz);
      wash.setXYZ(idx,across,level,0);
    }
  }
  // The first few rows hug the moving bow; the free trail begins aft.
  const lead=player?9:8;
  function entry(x,z,rx,rz,level) {
    for(let i=0;i<lead;i++) {
      const u=i/lead,t=bow+(stern-bow)*u;
      const off=beam*(.39+.64*smooth(u*3.1)) + spread*u;
      for(let k=0;k<2;k++) row(k,i,x-rz*t,z+rx*t,rx,rz,sides[k]*off,
        spread*(.44+.87*u),level*(.17+.09*sin(u*5.2)),level*smooth(u*4)*(.91-.21*u));
    }
  }
  function trail(i,x,z,rx,rz,length,level) {
    const u=i/steps, fade=1-smooth((u-.075)/.925),width=spread+.039*length;
    for(let k=0;k<2;k++) {
      const s=sides[k];
      if(i<=steps-lead) {
        const v=i/(steps-lead);
        row(k,i+lead,x,z,rx,rz,s*(beam*1.03+spread+length*.301),1.31*width,
          level*(player?.218:.153)*(1-v),level*(.72+.13*sin(length*1.33))*(1-smooth(v)));
      }
      row(k+2,i,x,z,rx,rz,s*(beam*.79+length*.202),width*1.22,
        level*.084*fade,level*.47*fade*smooth(u*10));
      const centre=player?props*(1-smooth(length/8.9)):props+.033*length;
      row(k+4,i,x,z,rx,rz,s*centre,spread*1.69+length*(player?.132:.084),
        level*.032*fade,level*fade*(player?.82-.46*u:1-.58*u));
    }
  }
  if(!player) {
    entry(0,0,1,0,force);
    for(let i=0;i<=steps;i++) trail(i,0,stern+run*i/steps,1,0,run*i/steps,force);
    g.computeBoundingSphere();
    return { mesh };
  }
  // A fixed-rate delay line, independent of frame rate. World-space samples
  // are reset on teleports, backwards time, hiding or a long frame interruption.
  g.boundingSphere=new T.Sphere(new T.Vector3(),1);
  const period=.048, size=steps+2;
  const history=Array.from({length:size},()=>new Float64Array(6));
  const prev=new Float64Array(6),current=new Float64Array(6),sample=new Float64Array(6);
  let head=0,residual=0,started=false,lastTime=0,odometer=0,inactive=0;
  function mix(out,a,b,t) { for(let k=0;k<6;k++) out[k]=a[k]+(b[k]-a[k])*t; }
  function update(time,dt,launch) {
    if(!launch || launch.visible===false) {started=mesh.visible=false;return;}
    const {x,z,yaw=0,speed=0}=launch,rx=cos(yaw),rz=sin(yaw);
    const sx=x-rz*stern,sz=z+rx*stern, jump=hypot(sx-prev[0],sz-prev[1]);
    const drive=smooth((abs(speed)-.18)/5),level=drive*(.61+.49*sat(abs(speed)/17));
    const reset=!started||time<lastTime||time-lastTime>.38||dt>.38||jump>max(4,abs(speed)*dt*2.6+1);
    lastTime=time; odometer=reset?0:odometer+jump;
    current[0]=sx; current[1]=sz; current[2]=rx; current[3]=rz; current[4]=odometer; current[5]=level;
    if(reset) {
      residual=0; inactive=0; started=true;
      for(const h of history) { h.set(current); h[5]=0; }
    } else {
      residual+=dt;
      while(residual>=period) {
        residual-=period; head=(head+1)%size;
        mix(history[head],prev,current,1-residual/dt);
      }
    }
    prev.set(current);
    inactive=level>0?0:inactive+dt;
    mesh.visible=inactive<period*steps && (level>0||odometer>.02);
    if(!mesh.visible) return;
    entry(x,z,rx,rz,level);
    // Conservatively bound each entire ribbon cross-section while sampling
    // its spine. Avoid two more full vertex walks in computeBoundingSphere.
    let radius=11.6; // also contains the spray envelope
    for(let i=0;i<=steps;i++) {
      if(!i) sample.set(current);
      else mix(sample,history[(head+size-i)%size],history[(head+size-i+1)%size],residual/period);
      const length=min(94,odometer-sample[4]);
      radius=max(radius,hypot(sample[0]-x,sample[1]-z)+3+.36*length);
      trail(i,sample[0],sample[1],sample[2],sample[3],length,sample[5]);
    }
    g.boundingSphere.center.set(x,0,z); g.boundingSphere.radius=radius;
    // Short ballistic flecks thrown from the chines and engine legs.
    const fast=sat(abs(speed)/18);
    for(let j=0;j<sprayCount;j++) {
      const s=j%2?1:-1, n=j*6,seed=drops[n],age=(time*(1.62+drops[n+1]*1.74)+drops[n+2])%1;
      const jet=j%5<2, u=age*(1-age), size=.006+.036*drops[n+3]**2;
      const load=sat(s*(launch.roll||0)*6);
      const off=s*((jet?props:beam*.815)+age*(.23+seed*(jet?.78:2.35)+load*1.51)*fast);
      const d=(jet?stern:-2.73+drops[n+4]*2.71)+age*(1.14+fast*(2.7+seed*2.81));
      const px=x+rx*off-rz*d, pz=z+rz*off+rx*d, py=.049+u*(.452+drops[n+5]**1.66*(jet?3.55:2.97+load*3.47))*fast;
      const i=startSpray+j*3;
      pos.setXYZ(i,px-rx*size,py,pz-rz*size);pos.setXYZ(i+1,px+rx*size,py,pz+rz*size);
      const streak=1.25+3.19*fast*seed;
      pos.setXYZ(i+2,px+size*(s*rx*1.51-rz*streak),py+size*(3.3-4.43*age),pz+size*(s*rz*1.51+rx*streak));
      for(let k=0;k<3;k++) wash.setXYZ(i+k,0,level*fast*u*4.93,1);
    }
    pos.needsUpdate=wash.needsUpdate=true;
  }
  return {mesh,update};
}

// Shallow contact under the waterline, with broken saloon-light glints. Small
// transparent patches only: no dependence on, or modifications to, river shading.
function waterline(root,uniforms,hull,kind) {
  // Each station: local Z, waterline half breadth, fraction of lit frontage.
  const profile=kind===rib ? [[-3.72,.11,0],[-2.55,.88,0],[-1.17,1.32,0],[3.26,1.27,0],[4.36,.52,0]]
    : kind===clipper ? [[-16.64,3.21,0],[-13.12,4,0],[-8.2,4.23,.86],[9.9,4.23,.86],[12,4,.25],[15.85,3.86,0]]
    : kind===heritage ? [[-13.61,.09,0],[-11.9,1.68,0],[-8.27,2.77,.47],[-6,3,.94],[9,3,.94],[11,2.84,.28],[13.4,1,0]]
    : kind===barge ? [[-15.49,2.53,0],[-12.86,3.56,0],[12.78,3.56,0],[15.04,2.83,0]]
    : kind===landing ? [[-10.48,2.98,.23],[10.48,2.98,.23]]
    : kind===tender ? [[-2.64,.13,0],[-1.28,.95,0],[2.22,.78,0]]
    : [[-8.24,.26,0],[-6.66,1.05,.47],[5.77,1.05,.47],[8.24,.48,0]];
  const positions=[], uv=[], indices=[];
  const stations=[[profile[0][0]-.79,profile[0][1],0],...profile,[profile.at(-1)[0]+.79,profile.at(-1)[1],0]];
  const wing=kind===clipper||kind===heritage?3.85:1.44;
  for(let i=0;i<stations.length;i++) {
    const [z,w,power]=stations[i],fade=i===0||i===stations.length-1?0:1;
    for(const side of sides) {
      const j=positions.length/3;
      for(const d of [-.55,wing]) {
        positions.push((kind===landing?3:0)+side*(w+d),.042,z);
        uv.push(d,z,power,fade);
      }
      if(i) indices.push(j-4,j-3,j,j,j-3,j+1);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('ripple',new T.Float32BufferAttribute(uv,4)); geometry.setIndex(indices);
  const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide});
  mat.forceSinglePass=true;
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    const common='varying vec4 vRipple; varying vec2 vRiver;\n';
    shader.vertexShader=common+'attribute vec4 ripple;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vRipple=ripple; vRiver=(modelMatrix*vec4(position,1.)).xz;`);
    shader.fragmentShader=common+'uniform float riverNight,riverTime; uniform sampler2D chop;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 p=vRiver*vec2(.58,.158);
        float eddy=texture2D(chop,p+vec2(-.11,.07)*riverTime).r;
        float dist=vRipple.x+.52*(eddy-.5);
        float shade=.43*(1.-smoothstep(-.28,1.15,dist));
        float gap=fract((vRipple.y+eddy*.62)*.87);
        float light=riverNight*vRipple.z*smoothstep(.33,.77,eddy)
                    *smoothstep(.08,.24,gap)*(1.-smoothstep(.78,.96,gap));
        light*=1.-smoothstep(.04,3.68,dist);
        diffuseColor.rgb=mix(vec3(.006,.018,.021),vec3(1.,.47,.126),min(light*2.,1.));
        diffuseColor.a*=vRipple.w*max(shade,light*.77);`);
  };
  const patch=new T.Mesh(geometry,mat);
  patch.name=hull.name+' • waterline'; patch.renderOrder=3; root.add(patch);
  return function sync(distance) {
    const alpha=hull.material.opacity*smooth((336-distance)/117);
    patch.visible=hull.visible && alpha>.008;
    if(!patch.visible) return;
    patch.position.set(hull.position.x,WATER,hull.position.z);
    patch.rotation.y=hull.rotation.y; mat.opacity=alpha;
  };
}

// Public entry point. No loaders, scene-wide light changes, collision meshes or
// movement callbacks. The caller owns launch state, time and the water plane.
export function buildBoats(scene,ctx) {
  const root=new T.Group(); root.name='Thames • vessels and landing';
  const uniforms={riverNight:{value:0},riverTime:{value:0},chop:{value:chopMap()},riverSky:ctx.u.skyLight,riverSun:ctx.u.sunLight};
  const library=new Map(), surfaces=[];
  function vessel(name,build) {
    if(!library.has(build)) {
      const yard=new Yard(); build(yard); library.set(build,yard.geometry());
    }
    const mesh=new T.Mesh(library.get(build),marinePaint(uniforms.riverNight));
    mesh.name=name; mesh.castShadow=mesh.receiveShadow=true;
    surfaces.push({mesh,build});
    root.add(mesh); return mesh;
  }
  const hero=vessel('07 • racing RIB',rib);
  ctx.launchMesh=hero;
  const rooster=makeWash(root,uniforms,{bow:-3.79,stern:3.984,beam:1.526,props:.405},true);
  const cat={bow:-16.31,stern:15.47,beam:4.248,props:3.187,run:58,force:.87};
  const star={bow:-13.21,stern:13.05,beam:3.114,props:.682,run:33,force:.61};
  const lighter={bow:-14.74,stern:14.49,beam:3.59,props:.767,run:26,force:.52};
  function route(name,model,spec,x,z,speed) {
    const hull=vessel(name,model),foam=makeWash(root,uniforms,spec).mesh;
    foam.name=name+' • wash';
    return {hull,foam,x,z,speed,spec};
  }
  // Matched speeds within each lane keep spacing constant. These offsets
  // cross Westminster Bridge in separate arches, well clear of the piles.
  const traffic=[
    route('Clipper • north 1',clipper,cat,224,128,-8.45),
    route('Clipper • north 2',clipper,cat,224,-345,-8.45),
    route('River Star • south 1',heritage,star,137,-82,4.17),
    route('River Star • south 2',heritage,star,137,389,4.17),
    route('Aggregate carrier',barge,lighter,181,-267,2.91)
  ];
  const pier=vessel('Pier 07 • South Bank',landing);
  pier.position.set(285,WATER,60);
  function berth(name,model,x,z,yaw,amplitude) {
    return {hull:vessel(name,model),x,z,yaw,amplitude};
  }
  const willow=b=>narrowboat(b,green,brass);
  const moored=[
    berth('Berth • tender',tender,292.416,66.5,0,.028),
    berth('Berth • Willow',willow,85,-192,Math.PI+.064,.032),
    berth('Berth • cabin boat',b=>narrowboat(b,0x21466a,0xc08141),283,214,.067,.028),
    berth('Berth • green narrowboat',willow,74,139,Math.PI+.066,.031),
    berth('Berth • lighter',barge,64,323,Math.PI+.078,.018)
  ];
  for(const v of surfaces) v.sync=waterline(root,uniforms,v.mesh,v.build);
  function show(hull,opacity,distance) {
    hull.visible=opacity>.005;
    hull.material.opacity=opacity;
    hull.castShadow=opacity>.87 && distance<245;
  }
  function update({time=0,dt=1/60,camera,night=0,launch}={}) {
    uniforms.riverNight.value=sat(night); uniforms.riverTime.value=time;
    const cam=camera?.position, playing=launch && launch.visible!==false;
    const distance=(x,z)=>cam?hypot(cam.x-x,cam.z-z,cam.y-WATER):0;
    hero.visible=!!playing;
    if(playing) {
      const {x,z,yaw=0,speed=0,roll=0}=launch, fast=sat(abs(speed)/18);
      hero.position.set(x,WATER+.03*sin(time*2.32)+fast*(.076+.028*sin(time*6.92)),z);
      hero.rotation.set(.008*sin(time*1.93)+fast*(.052+.009*sin(time*5.63))+(launch.lift||0),
        -yaw,roll+.009*sin(time*2.451),'YXZ');
    }
    rooster.update(time,max(0,dt),launch);
    const dp=distance(288,60);
    show(pier,smooth((610-dp)/145),dp);
    for(let i=0;i<moored.length;i++) {
      const {hull,x,z,yaw,amplitude}=moored[i], d=distance(x,z), a=time*1.537+i*2.673;
      show(hull,smooth((517-d)/140),d);
      hull.position.set(x,WATER+amplitude*sin(a),z);
      hull.rotation.set(.003*sin(a*.875),-yaw+.003*cos(a*.5),.009*cos(a*1.077),'YXZ');
    }
    for(let i=0;i<traffic.length;i++) {
      const {hull,foam,x,z:z0,speed,spec}=traffic[i];
      const z=T.MathUtils.euclideanModulo(z0+445+speed*time,970)-445;
      const d=distance(x,z), heading=speed>0?Math.PI:0, a=time*1.413+i*3.396;
      let opacity=smooth(min(z+445,525-z)/66)*smooth((603-d)/160);
      if(playing) {
        // A close pass is fine. Only yield visually on a direct overlap with
        // the player's path; traffic never changes launch physics or controls.
        const dx=max(0,abs(x-launch.x)-spec.beam), dz=max(0,abs(z-launch.z)-spec.stern);
        opacity*=smooth((hypot(dx,dz)-1.45)/4.4);
      }
      show(hull,opacity,d);
      hull.position.set(x,WATER+.037*sin(a),z);
      hull.rotation.set(.0038*cos(a*1.17),heading,.008*sin(a*.71),'YXZ');
      foam.position.set(x,WATER,z); foam.rotation.y=heading;
      foam.material.opacity=opacity*smooth((489-d)/138);
      foam.visible=foam.material.opacity>.006;
    }
    for(const v of surfaces) v.sync(distance(v.mesh.position.x,v.mesh.position.z));
  }
  update(); scene.add(root);
  return update;
}
