import * as T from 'three';
import {LitSurface} from './pbr.mjs';

// Westminster Bridge, Thomas Page / Charles Barry, 1862. Dimensions in the
// game's flat deck frame, not the slightly oblique OSM carriageway. Relief and
// enamel are original artwork; see tools/bridge_art.py for sources & atlas UVs.
const {PI, sin, cos, sqrt, hypot, min, max} = Math;
// Match the six boat exclusion zones in sim.mjs, not OSM's shifted alignment.
// The terminal lamp plinths are inset so their caps stay on the bridge.
const TAU = 2*PI, sides = [-1,1];
const supports = [34,75,116,157,198,239,280,322];
const lampX = [35.4,...supports.slice(1,-1),320.6];
const railZ = 13.214, lampZ = 13.02, roadY = -.14;
const mint = 0x85ac94, green = 0x638d77, leaf = 0x547d68, edge = 0xa6c5a6;
const shade = 0x36584f, deep = 0x233e38, black = 0x1d2625, gold = 0xe5aa45, gilt = 0xffdf85;
const white = 0xffffff, stone = 0xcfc2b3;
const area = (u0,v0,u1,v1) => [[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
const tile = (x,y,w,h,sz=2048) => area((x+2)/sz,1-(y+h-2)/1024,(x+w-2)/sz,1-(y+2)/1024);
const stamp = (x,y,w,h) => tile(x,y,w,h,1024);
const pane = tile(1728,0,320,448), fluting = tile(1024,448,256,576);
const colours = new Map();
function colour(c) {
  if (!colours.has(c)) colours.set(c,new T.Color(c));
  return colours.get(c);
}

// Indexed flat facets. A batch has exactly one material and one draw group,
// including the decorated posts, ribs and the thousands of kerb bevels.
class Batch {
  constructor() { this.p=[]; this.uv=[]; this.rgb=[]; this.idx=[]; }
  quad(a,b,c,d,col,uv,ao) {
    const base=this.p.length/3;
    if (!uv) {
      const length=(p,q)=>hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
      const u=a[0]*.23+a[2]*.141,v=a[1]*.5+a[2]*.29;
      uv=area(u,v,u+length(a,b)*.25,v+length(a,d)*.5);
    }
    const rgb=colour(col);
    for (const [i,v] of [a,b,c,d].entries()) {
      this.p.push(...v); this.uv.push(...uv[i]);
      const l=ao ? ao[i] : 1;
      this.rgb.push(l*rgb.r,l*rgb.g,l*rgb.b);
    }
    this.idx.push(base,base+1,base+2,base,base+2,base+3);
  }
  // u is across the road, v follows the travel direction.
  ground(x0,x1,z0,z1,y,c=white,uv,ao) {
    this.quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],c,uv,ao);
  }
  wall(x0,x1,y0,y1,z,c=white,uv,ao) {
    this.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],c,uv,ao);
  }
  block(x,y,z,w,h,d,c,ends=true) {
    const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2;
    this.ground(a,b,l,r,y+h,c); this.ground(b,a,l,r,y,c);
    this.wall(a,b,y,y+h,r,c); this.wall(b,a,y,y+h,l,c);
    if (ends) for (const i of [a,b]) this.quad([i,y,l],[i,y,r],[i,y+h,r],[i,y+h,l],c);
  }
  // Cross-section in (outward offset, height, finish[, ambient]).
  run(x0,x1,z,s,section) {
    for (let i=1; i<section.length; ++i) {
      const [p,h,c,l=1]=section[i-1], [q,k,,m=1]=section[i];
      this.quad([x0,h,z+s*p],[x1,h,z+s*p],[x1,k,z+s*q],[x0,k,z+s*q],c,undefined,[l,l,m,m]);
    }
  }
  turn(x,z,n,profile,rotate=PI/n) {
    // y,r,finish[,atlas region,ambient]. Include a flat ledge by repeating y.
    for (let j=0;j<n;j++) {
      const a=rotate+TAU*j/n,b=a+TAU/n;
      const pt=(theta,y,r)=>[x+r*cos(theta),y,z+r*sin(theta)];
      for (let i=1;i<profile.length;i++) {
        const [y,r,c,uv,l=1]=profile[i-1], [k,t,,,m=1]=profile[i];
        this.quad(pt(a,y,r),pt(b,y,r),pt(b,k,t),pt(a,k,t),c,uv,[l,l,m,m]);
      }
    }
  }
  // Swept flat moulding in the plane of the bridge elevation.
  band(path,z,w,c,depth=0) {
    let prev;
    for (let i=0;i<path.length;i++) {
      const a=path[max(i-1,0)],b=path[min(i+1,path.length-1)],p=path[i];
      const dx=b[0]-a[0],dy=b[1]-a[1],r=w/(2*hypot(dx,dy));
      const pair=sides.map(s=>[p[0]-s*dy*r,p[1]+s*dx*r,z]);
      if(prev) {
        this.quad(prev[0],pair[0],pair[1],prev[1],c);
        if(depth) for(const j of [0,1]) {
          const [x,y]=prev[j],[u,v]=pair[j];
          this.quad(prev[j],pair[j],[u,v,z-depth],[x,y,z-depth],c,undefined,[1,1,.48,.48]);
        }
      }
      prev=pair;
    }
  }
  geometry() {
    const g=new T.BufferGeometry();
    for(const [k,a,size] of [['position',this.p,3],['uv',this.uv,2],['color',this.rgb,3]])
      g.setAttribute(k,new T.Float32BufferAttribute(a,size));
    g.setIndex(this.idx); g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }
}
const curve=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const arc=(x,y,r,a=0,b=TAU,n=20)=>curve(n,t=>[x+r*cos(a+(b-a)*t),y+r*sin(a+(b-a)*t)]);

// Contact gradients stay put even when the game's dynamic shadow frustum moves.
// Black, vertex opacity stored in colour.r and promoted to alpha at upload.
function contact(batch,x0,x1,z0,z1,y,from,to) {
  batch.ground(x0,x1,z0,z1,y,white,undefined,[from,to,to,from]);
}
function foot(batch,x,y,z,rx,rz,opacity) {
  for (let i=0;i<8;i++) {
    const at=(j,k)=>[x+rx*cos(j*PI/4)*k,y,z+rz*sin(j*PI/4)*k];
    batch.quad(at(i,.19),at(i+1,.19),at(i+1,1),at(i,1),white,undefined,[opacity,opacity,0,0]);
  }
}

function carriageway({road,paving,kerb,paint,lines,cycle,cast,metal,ao}) {
  road.ground(34,322,-6.4,6.4,roadY);
  const whiteLine=0xe6e3d5, stripe=(a,b,z,w,c=whiteLine)=>lines.ground(a,b,z-w/2,z+w/2,-.137,c);
  for(let i=0;i<32;i++) {
    const x=34+9*i;
    stripe(x+1.5,x+7.5,0,.135);
    // Retroreflective road studs in the breaks, with a pair of glass inserts.
    metal.block(x+.64,-.14,0,.117,.016,.103,0x777877);
    for(const s of sides) lines.wall(x+.59,x+.69,-.136,-.125,.053*s,0xe4dcb6);
    lines.ground(x+.60,x+.68,-.026,.026,-.122,0xfaf1da);
  }
  for(const s of sides) {
    const f=-s;
    paving.ground(34,322,min(8.86*s,13.4*s),max(8.86*s,13.4*s),0);
    cycle.ground(34,322,s*6.4,s*8.86,roadY,white,[[0,1],[0,0],[30,0],[30,1]]);
    // Four running lanes, with a bus lane on each outer approach to the east bank.
    for(let x=34;x<178;x+=9) stripe(x+2,x+5,3.2*s,.107);
    stripe(178,322,3.2*s,.22);
    for(const x of [196,248,300]) {
      const centre=x+f*2;
      paint.ground(centre-f*2.35,centre+f*2.35,4.8*s-f*.94,4.8*s+f*.94,-.136,white,stamp(394,4,476,738));
    }
    for(let i=0;i<9;i++) {
      const x=50+i*32,z=7.79*s;
      paint.ground(x-f*1.01,x+f*1.01,z-f*.54,z+f*.54,-.136,white,stamp(1,1,382,766));
      paint.ground(x+f*2.15,x+f*4.04,z-f*.32,z+f*.32,-.136,white,stamp(857,1,166,745));
    }
    for(const dz of [6.12,6.278]) stripe(34,322,dz*s,.092,0xaf4746);
    // Granite arrises. The very top is a thin flush lip over the paving shader.
    for(let i=0;i<240;i++) {
      const a=34+i*1.2,b=a+1.2;
      const grey=[0xafa99f,0xc2bcb0,0xb4aea0,0xb8b5af,0xbdb9b1][(i*7+Math.floor(i/13))%5];
      kerb.run(a,b-.009,s*8.86,s,[[0,-.14,grey,.41],[0,-.026,grey,1],[.027,.002,grey],[.261,.002]]);
      kerb.wall(b-.01,b,-.14,-.001,s*8.86,0x5d5853);
      kerb.ground(b-.01,b,s*8.86,s*9.12,.002,0x76726e);
    }
    contact(ao,34,322,8.86*s,8.41*s,-.135,.57,0);
    contact(ao,34,322,8.86*s,8.75*s,-.135,.51,0);
    contact(ao,34,322,9.126*s,9.29*s,.003,.25,0);
    contact(ao,34,322,13.15*s,12.37*s,.003,.56,0);
    contact(ao,34,322,13.15*s,12.91*s,.004,.72,0);
    for(let x=40;x<321;x+=12) {
      paint.ground(x-.204,x+.204,s*8.43,s*8.838,-.133,white,stamp(0,784,256,240));
      foot(ao,x,-.134,s*8.62,.55,.22,.45);
    }
    // Ribbed, pyramidal black posts between cycles and traffic, not in the footway.
    for(let i=0;i<4;i++) {
      const start=36+i*72,end=start+68;
      const section=[[-.233,-.14,0xa59f93,.48],[-.233,-.05,0xcac7bf],[-.203,-.021,0xbeb7a9],[.203,-.021,0xccc7bd],[.233,-.054,0x938e85],[.233,-.14]];
      kerb.run(start,end,s*6.64,s,section);
      for(const x of [start,end]) kerb.quad([x,-.14,s*6.41],[x,-.14,s*6.87],[x,-.022,s*6.85],[x,-.022,s*6.43],0xaaa699);
      for(const k of sides) contact(ao,start,end,s*(6.64+k*.235),s*(6.64+k*.48),-.135,.4,0);
      for(let j=0;j<=34;j++) {
        const x=start+.32+j*(67.36/34),z=s*6.64;
        cast.turn(x,z,4,[[-.021,.148,white,tile(1280,448,256,576),.52],[.887,.148]]);
        metal.turn(x,z,4,[[.884,.15,0x292e2c],[.905,.15,0x535658],[.984,.003]]);
        if(j===0||j===34) {
          metal.block(x,.621,z,.223,.19,.223,0xe9a838);
          metal.block(x,.61,z,.224,.024,.224,0xe7e5ce);
        }
        foot(ao,x,-.019,z,.45,.23,.73);
        kerb.ground(x-.65,x-.635,z-.204,z+.204,-.019,0x625f59);
      }
    }
  }
  // One continuous slab on each bank face, with a hairline filled expansion
  // joint and a granite edge at the exact 14 cm step.
  for(const x of [34,322]) for(const s of sides) {
    kerb.quad([x,-.25,s*8.86],[x,-.25,s*13.4],[x,0,s*13.4],[x,0,s*8.86],0x969186);
    kerb.quad([x,-.25,0],[x,-.25,s*8.86],[x,roadY,s*8.86],[x,roadY,0],0x555556);
  }
  for(const x of supports.slice(1,-1)) {
    for (const s of sides) {
      for(let i=0;i<10;i++) paint.ground(x-.179,x+.179,(9.14+.355*i)*s,(9.494+.355*i)*s,.005,0xd9d6d2,stamp(256,784,256,240));
      lines.ground(x-.009,x+.009,6.88*s,8.85*s,-.137,0x383737);
    }
    for(const dx of [-.04,.04]) stripe(x+dx-.012,x+dx+.012,0,12.78,0x353534);
  }
  for(const x of lampX) for(const s of sides) {
    contact(ao,x-1.02,x+1.02,12.714*s,12.34*s,.006,.68,0);
    contact(ao,x-1.02,x+1.02,12.714*s,12.574*s,.006,.7,0);
    for(const k of sides)foot(ao,x+.975*k,.006,12.826*s,.414,.448,.62);
    foot(ao,x,1.228,lampZ*s,.605,.306,.8);
  }
}

// Deep trefoil returns only in the camera's neighbourhood. The two face plates
// have the same analytical cut as this casting and remain at every distance.
function revealGeometry() {
  // The narrow reveal throats get a rounded, light-catching rim on both faces.
  const b=new Batch(), extent=5*PI/6-Math.acos(.209*sqrt(3)/(.192*2));
  for (let j=0;j<3;j++) {
    const t=PI/2+j*TAU/3;
    const ring=curve(14,u=>{
      const a=t+(2*u-1)*extent;
      return [.209*cos(t)+.192*cos(a),.209*sin(t)+.192*sin(a),.66-.29*sin(a)];
    });
    for (let i=1;i<ring.length;i++) {
      const [x,y,l]=ring[i-1], [u,v,m]=ring[i];
      b.quad([x,y,-.069],[u,v,-.069],[u,v,.069],[x,y,.069],mint,undefined,[l,m,m,l]);
      for(const s of sides) {
        const a=[x,y,s*.069],p=[u,v,s*.069];
        b.quad(a,p,[u*1.015,v*1.015,s*.075],[x*1.015,y*1.015,s*.075],mint,undefined,[l,m,1.1,1.1]);
      }
    }
  }
  // Just one copy of the small interstitial piercing per repeat.
  const path=[[.478,.267],[.442,.398],[.558,.398],[.522,.267],[.478,.267]];
  const point=(u,z)=>[u[0],u[1],z];
  for(let i=1;i<path.length;i++) {
    b.quad(point(path[i-1],-.074),point(path[i],-.074),point(path[i],.074),point(path[i-1],.074),leaf);
  }
  return b.geometry();
}
function parapet({foil,metal,cast,paint},openings) {
  for(const s of sides) for(let bay=1;bay<lampX.length;bay++) {
    const x0=lampX[bay-1]+.96,x1=lampX[bay]-.96,z=s*railZ;
    // The handrail is rolled over the wide, sloping fascia. Recesses hold
    // their dark bands under flat overcast lighting as well as in direct sun.
    metal.run(x0,x1,z,s,[[-.15,0,shade,.31],[-.15,.072,green,.65],[-.137,.09,edge],[-.127,.104,shade],[-.115,.116,green,.61],[-.115,.172,mint],[-.08,.207,leaf,.7],[.08,.207,green],[.128,.148,mint],[.128,.032,green],[.18,-.05]]);
    metal.run(x0,x1,z,s,[[-.081,.777,shade,.57],[-.103,.822,mint,.79],[-.136,.84,leaf,.4],[-.136,.866,edge],[-.11,.88,green],[-.095,1.018,leaf,.78],[-.14,1.035,shade,.47],[-.152,1.065,green],[-.15,1.122,mint],[-.132,1.153,mint],[-.104,1.169,edge],[-.058,1.176,mint],[.063,1.176,mint],[.119,1.162,green],[.143,1.133,green],[.149,1.067,leaf],[.13,1.03,shade],[.098,1.018,green],[.129,.874,leaf],[.135,.84,green],[.08,.777,shade],[-.081,.777]]);
    const mid=.461,low=mid-.41*.62,high=mid+.51*.62;
    const count=Math.round((x1-x0)/5.1),w=(x1-x0)/count;
    for(let k=0;k<count;k++) {
      const a=x0+k*w,b=a+w, joint=k===count-1 ? 0 : .415;
      const n=Math.round((w-joint)/.631),pitch=(w-joint)/n;
      for (const f of sides) {
        foil.wall(a,b-joint,low,high,z+f*.074,white,area(0,0,n,1),[.88,.88,.74,.74]);
        if(joint) cast.wall(b-joint,b,low,high,z+f*.092,white,tile(1536,448,512,576),[.69,.69,.81,.81]);
      }
      if(joint) {
        for(const x of [b-joint,b]) metal.block(x,.2,z,.024,.596,.202,leaf);
        metal.block(b,.869,z,.017,.165,.216,shade);
      }
      for(let j=0;j<n;j++) openings.push([a+(j+.5)*pitch,mid,z,pitch]);
    }
    const m=Math.round((x1-x0)/2.55);
    for(let i=0;i<m;i++) {
      const a=x0+i*(x1-x0)/m,b=x0+(i+1)*(x1-x0)/m;
      paint.wall(a,b,-.332,-.12,13.328*s,white,stamp(512,784,512,224));
    }
  }
}

// Real elliptical arch soffits, transverse battens and longitudinal ribs. The
// spandrels are open to the dark barrel rather than painted on a solid extrusion.
function spans({metal,cast,ribs,kerb}) {
  // Keep the structural deck *below* the road, including at grazing angles.
  ribs.block(178,-.68,0,288,.454,26.36,0x4a524a);
  for (const s of sides) {
    kerb.wall(34,322,-.178,-.002,8.86*s,0x8b847b);
    metal.run(34,322,0,s,[[13.39,0,green],[13.39,-.072,mint],[13.36,-.108,shade],[13.31,-.133,deep],[13.31,-.325,green],[13.357,-.33,mint],[13.357,-.372,leaf],[13.302,-.416,mint],[13.30,-.675,green],[13.268,-.718,leaf],[13.24,-.743,shade],[13.18,-.753,green],[13.18,-.8,deep],[13.10,-.804,shade],[13.10,-.678]]);
  }
  for (let bay=1;bay<supports.length;bay++) {
    const left=supports[bay-1],right=supports[bay],h=(right-left)/2-1.06,centre=(left+right)/2;
    const spring=-6.13,rise=4.47;
    const arch=curve(40,u=>[centre-h*cos(u*PI),spring+rise*sin(u*PI)]);
    for (let j=1;j<arch.length;j++) {
      const [x,y]=arch[j-1],[u,v]=arch[j];
      const panel=(a,b,c,d,k)=>ribs.quad([x,y+c,a],[x,y+c,b],[u,v+d,b],[u,v+d,a],k);
      panel(-13.125,13.125,.20,.20,0x273330);
      // Regular coffers. The lip shades the side faces in the barrel.
      if(j>2 && j<39) {
        const x1=x+(u-x)*.12, y1=y+(v-y)*.12;
        ribs.quad([x,y+.087,-13],[x,y+.087,13],[x1,y1+.087,13],[x1,y1+.087,-13],0x686f60);
        ribs.quad([x,y+.087,-13],[x,y+.087,13],[x,y+.2,13],[x,y+.2,-13],0x404539);
      }
      for(let k=-5;k<=5;k++) {
        const z=k*2.32;
        panel(z-.074,z+.074,0,0,0x787a68);
        for (const s of sides) ribs.quad([x,y,z+s*.072],[u,v,z+s*.072],[u,v+.2,z+s*.072],[x,y+.2,z+s*.072],0x434e47);
      }
    }
    for(const s of sides) {
      const shell=[[0,13.063,deep],[.025,13.158,green],[.072,13.209,mint],[.099,13.222,leaf],[.151,13.184,shade],[.184,13.169,mint],[.218,13.218,edge],[.734,13.218,mint],[.777,13.255,green],[.805,13.24,shade],[.837,13.165,mint],[.892,13.147,leaf],[.90,13.02]];
      for(let i=1;i<arch.length;i++) {
        const [x,y]=arch[i-1],[u,v]=arch[i];
        for (let k=1;k<shell.length;k++) {
          const [a,z,c]=shell[k-1],[b,w]=shell[k];
          metal.quad([x,y+a,s*z],[u,v+a,s*z],[u,v+b,s*w],[x,y+b,s*w],c);
        }
        const recess=min(i,41-i)<12;
        if(!recess) metal.quad([x,y+.89,s*13.09],[u,v+.89,s*13.09],[u,-.676,s*13.09],[x,-.676,s*13.09],mint);
      }
      for(const f of sides) {
        const x0=centre+f*h;
        const z=s*13.144;
        metal.wall(x0+.06*f,x0-.32*f,spring,-.7,z,mint);
        metal.block(x0-.27*f,spring,s*13.193,.115,5.39,.13,mint);
        // Diminishing quatrefoils. Add a bevelled web between each ring
        // and the quatrefoil opening, tapering into the horizontal cornice.
        let offset=.307;
        for (let number=0;number<4;number++) {
          let radius=1;
          for(let k=0;k<8;k++) {
            const t=1-(offset+1.21*radius)/h;
            radius=max(.13,(-.878-spring-.91-rise*sqrt(max(0,1-t*t)))*.5);
          }
          const x=x0-f*(offset+radius),y=-.83-radius;
          const n=number<2 ? 32 : 24;
          metal.band(arc(x,y,radius,0,TAU,n),z+s*.046,.106,mint);
          const web=curve(n,t=>{
            const k=t*TAU,r=radius*(.68+.16*cos(4*k));
            const at=(r,d)=>[x+r*cos(k),y+r*sin(k),z+s*d];
            return [at(radius,.043),at(r+.034,.002),at(r,.039),at(r,-.12)];
          });
          for(let i=1;i<web.length;i++) {
            const a=web[i-1],b=web[i];
            metal.quad(a[0],b[0],b[1],a[1],mint,undefined,[1,1,.45,.45]);
            metal.quad(a[1],b[1],b[2],a[2],edge);
            metal.quad(a[2],b[2],b[3],a[3],green,undefined,[.74,.74,.25,.25]);
          }
          if(number===0) {
            const half=radius*.56;
            cast.wall(x-half*s,x+half*s,y-half*1.28,y+half*1.28,13.306*s,white,tile(f===s ? 1024 : 1376,0,352,448));
          }
          offset+=2*radius-.032;
        }
        const tail=x0-f*offset;
        const tip=centre+f*h*cos(PI*11/40);
        if((tail-tip)*f>0) {
          const y=x=>spring+rise*sqrt(1-((x-centre)/h)**2)+.873;
          metal.quad([tail,y(tail),z],[tip,y(tip),z],[tip,-.728,z],[tail,-.728,z],mint);
        }
      }
    }
  }
}

function piers({metal,cast,kerb}) {
  for(let k=0;k<supports.length;k++) {
    const x=supports[k], lx=lampX[k],end=k===0||k===7;
    // Cutwaters: a chamfered plan, broad battered bases and tidal staining.
    const vertex=(dx,z)=>[min(322,max(34,x+dx)),z];
    const outline=(r,d)=>[[r,d-1.17],[r*.49,d],[-r*.49,d],[-r,d-1.17],[-r,-d+1.17],[-r*.49,-d],[r*.49,-d],[r,-d+1.17]].map(([a,b])=>vertex(a,b));
    const layers=[[-10.7,2.88,13.4,.46],[-8.39,2.69,13.4,.45],[-8.08,2.48,13.34,.6],[-6.17,2.11,13.25,.91],[-5.677,1.42,13.03,.76]];
    for(let i=1;i<layers.length;i++) {
      const [y,w,d,l]=layers[i-1],[h,v,t,m]=layers[i];
      const a=outline(w,d),b=outline(v,t);
      for(let j=0;j<8;j++) {
        const p=(j+1)%8, n=j===3||j===7 ? 6 : 1;
        const at=(path,f,yy)=>[path[j][0]+(path[p][0]-path[j][0])*f,yy,path[j][1]+(path[p][1]-path[j][1])*f];
        const vv=y=>max(.004,.55*(y+9.45)/3.773);
        for(let k=0;k<n;k++) cast.quad(at(a,k/n,y),at(a,(k+1)/n,y),at(b,(k+1)/n,h),at(b,k/n,h),white,area(.003,vv(y),.495,vv(h)),[l,l,m,m]);
      }
    }
    kerb.block(end?lx:x,-5.78,0,end?2.78:2.21,5.1,25.24,0x827e70);
    for(const s of sides) {
      const z=s*12.657;
      const profile=[[-5.84,.75,0xbba990],[-5.54,.707,white],[-4.7,.685,0xab9884],[-4.62,.753,white],[-4.485,.75,0xd0c5b9],[-4.36,.664,0xae9987],[-4.272,.681,white],[-.52,.681,0x938777],[-.472,.75,white],[-.403,.752,0x918374],[-.326,.785,white],[-.203,.785,white],[-.052,.71,white],[-.018,.707]];
      // An octagonal Portland-stone pilaster at the head of the pier.
      for(let i=0;i<8;i++) {
        const p=(a,y,r)=>[lx+1.62*r*cos(a),y,z+r*sin(a)];
        const a=(i+.5)*PI/4,b=a+PI/4;
        for(let j=1;j<profile.length;j++) {
          const [y,r,c]=profile[j-1],[h,t]=profile[j];
          cast.quad(p(a,y,r),p(b,y,r),p(b,h,t),p(a,h,t),c,area(.1,.311,.318,.549),[.73,.73,.89,.89]);
        }
      }
      // The granite lamp plinth has a recessed, weathered bronze tablet.
      const front=12.716;
      kerb.block(lx,-.036,s*13.055,1.956,1.115,.65,stone);
      kerb.block(lx,1.075,s*13.035,2.02,.101,.702,0xd8cec1);
      kerb.run(lx-1.01,lx+1.01,s*13.035,s,[[-.351,1.176,stone],[-.319,1.227,0xddd2c0],[.319,1.227,stone],[.351,1.176]]);
      // Broad river-facing string course and chamfered end caps.
      kerb.run(lx-1.016,lx+1.016,s*13.035,s,[[.352,-.284,0x968976],[.364,-.192,0xcbb8a1],[.362,-.13,0x92846f],[.328,-.076,0xd2c0a8],[.34,.068,0xbbae97],[.361,.103,stone],[.36,.151,0x9f927d],[.337,.177]]);
      for(const f of sides) {
        const xp=lx+1.01*f;
        kerb.quad([xp,1.176,s*12.684],[xp,1.176,s*13.386],[xp,1.227,s*13.354],[xp,1.227,s*12.716],stone);
        kerb.block(lx+.889*f,0,s*front,.184,1.09,.076,0xb4aea2);
        kerb.block(lx+.889*f,.735,s*front,.186,.012,.078,0x685d53);
      }
      kerb.block(lx,.811,s*front,1.611,.263,.076,stone);
      metal.block(lx,.034,s*(front-.004),1.62,.783,.056,black);
      cast.wall(lx+.781*s,lx-.781*s,.067,.778,s*(front-.034),white,tile(0,0,1024,448),[.66,.66,.86,.86]);
    }
  }
}

// One standard in local space. Sixteen instances share all the geometry. Extra
// relief, including pierced gold cusps, only comes on within a few lamp bays.
const lights=[[-.848,3.997],[0,4.754],[.848,3.997]];
function lampModel() {
  const iron=new Batch(), glass=new Batch(), trim=new Batch(), carved=new Batch(), fine=new Batch();
  const brass=(x,y,z,r,h,n=6)=>trim.turn(x,z,n,[[y,r,gold],[y+h,r,gilt],[y+h,.001]]);
  function fleuron(x,y,z,r) {
    trim.turn(x,z,6,[[y,r*.55,gold],[y+.05,r,gilt],[y+.085,r*.49,gold],[y+.136,.001]]);
    fine.block(x,y+.044,z,r*3.4,.026,r*.71,gilt);
  }
  // Four smaller turrets grow out of the clustered foot of the shaft.
  iron.turn(0,0,8,[[1.22,.307,shade],[1.403,.3,green],[1.429,.285,edge],[1.498,.222,leaf],[1.611,.224,green],[1.659,.173,shade],[1.707,.151,leaf],[1.731,.114]]);
  for (const [x,z] of [[-.211,0],[.211,0],[0,-.207],[0,.207]]) {
    iron.turn(x,z,6,[[1.22,.111,leaf],[1.404,.111,green],[1.445,.09,mint],[1.5,.09,shade],[1.618,.084,green],[1.671,.101,leaf],[1.698,.072,mint],[2.145,.072,shade],[2.173,.104,green],[2.223,.104,green],[2.314,.017]]);
    brass(x,2.211,z,.105,.022);
    fleuron(x,2.284,z,.024);
  }
  carved.turn(0,0,8,[[1.628,.124,white,fluting],[2.292,.104,white,fluting],[3.026,.106]]);
  iron.turn(0,0,8,[[2.966,.113,leaf],[2.986,.124,mint],[3.019,.113,shade],[3.102,.147,leaf],[3.124,.2,shade],[3.155,.208,edge],[3.173,.235,mint],[3.219,.232,leaf],[3.236,.179]]);
  brass(0,3.224,0,.2,.042,10);
  // Cast darts along the capital. Their small scalloped silhouette catches
  // light from the side lamps on both the street and river elevations.
  for(let k=0;k<18;k++) {
    const t=TAU*k/18;
    const petal=(dt,r,y)=>[r*cos(t+dt),y,r*sin(t+dt)];
    trim.quad(petal(-.139,.196,3.255),petal(-.09,.2,3.303),petal(0,.203,3.329),petal(.139,.196,3.255),gilt);
    trim.quad(petal(-.139,.196,3.255),petal(0,.203,3.329),petal(.09,.2,3.303),petal(.139,.196,3.255),gold);
  }
  for(const s of sides) {
    fine.band([[-.106,1.45],[0,1.637],[.106,1.45]],s*.296,.028,mint);
    fine.band([[-.127,1.45],[.127,1.45]],s*.296,.025,mint);
    fine.band(arc(0,1.53,.033,0,TAU,10),s*.296,.015,edge);
    // Mirror the short cusped struts connecting the finials to the shaft.
    for(const f of sides) {
      const rib=curve(6,t=>[f*(.082+.128*t),1.955+.11*sqrt(1-(1-t)**2)]);
      fine.band(rib,s*.035,.024,leaf);
    }
  }
  // Concave arms and their moulded edges. Use a genuine closed section so the
  // ornament still reads when looking along the railing, almost edge-on.
  for (const side of sides) for(const sign of sides) {
    const arm=curve(12,t=>[side*(.021+.821*(1-cos(t*PI/2))),3.998+sign*.754*(1-sin(t*PI/2))]);
    iron.band(arm,.049,.083,leaf,.098);
    iron.band(arm,-.049,.083,green);
    for(const j of sides) fine.band(arm,.057*j,.031,mint);
    if(sign<0) for(let j=0;j<10;j++) {
      const theta=(j+.5)*PI/20;
      const a=.843-.729*cos(theta),y=3.247+.672*sin(theta);
      const cusp=curve(6,t=>{
        const u=.056*cos(PI*t),v=.054*sin(PI*t);
        return [side*(a+u*sin(theta)-v*cos(theta)),y+u*cos(theta)+v*sin(theta)];
      });
      trim.band(cusp,.014,.023,gold,.028);
      const [x0,y0]=cusp[0];
      fine.band([[x0,y0],[x0+.046*side*cos(theta),y0-.046*sin(theta)]],.019,.031,gilt);
    }
  }
  // The intertwined royal cipher is suspended inside a gilded quatrefoil.
  const cy=3.975;
  trim.band(arc(0,cy,.322,0,TAU,32),.026,.033,gold,.052);
  trim.band(arc(0,cy,.322,0,TAU,32),-.027,.031,gilt);
  for(let j=0;j<4;j++) {
    const a=j*PI/2;
    trim.band(arc(.162*cos(a),cy+.162*sin(a),.142,a-1.69,a+1.69,10),0,.02,gilt);
  }
  for(const s of sides) {
    trim.band([[-.129,cy+.13*s],[0,cy-.131*s],[.129,cy+.13*s]],s*.01,.024,gold,.018*s);
    fine.band([[-.14,cy+.132*s],[.14,cy+.132*s]],s*.015,.018,gilt);
  }
  for (const [x,y] of lights) {
    // Lower cup, wrought-iron spider and eight tapered etched-glass panes.
    iron.turn(x,0,8,[[y-.093,.029,leaf],[y-.052,.105,shade],[y-.012,.132,mint],[y+.028,.122,leaf],[y+.049,.078,black],[y+.084,.067]]);
    if(x) brass(x,y-.116,0,.038,.053);
    const a=y+.212,b=y+.825;
    iron.turn(x,0,8,[[a-.018,.225,black],[a+.012,.225,black],[a+.014,.003]]);
    glass.turn(x,0,8,[[a,.213,white,pane,.61],[b,.268,white,pane,.98]]);
    for(let i=0;i<8;i++) {
      const theta=PI/8+i*PI/4,dx=cos(theta),dz=sin(theta);
      const p=(h,r,t)=>[x+r*dx+t*dz,h,r*dz-t*dx];
      const bar=(y0,r0,y1,r1,w)=>{
        iron.quad(p(y0,r0,-w),p(y0,r0,w),p(y1,r1,w),p(y1,r1,-w),black);
        iron.quad(p(y0,r0-w,0),p(y0,r0+w,0),p(y1,r1+w,0),p(y1,r1-w,0),black);
      };
      bar(y+.048,.052,y+.165,.118,.011);bar(y+.165,.118,a,.212,.011);
      bar(a,.218,b,.273,.011);
      fine.quad(p(b+.035,.269,-.007),p(b+.035,.269,.007),p(b+.179,.119,.007),p(b+.179,.119,-.007),0x171a1a);
      fine.block(x+.225*dx,a-.031,.225*dz,.021,.048,.021,black);
    }
    iron.turn(x,0,8,[[b-.024,.265,black],[b,.295,0x212421],[b+.044,.295,black],[b+.079,.268,0x454948],[b+.124,.229,0x535650],[b+.213,.079,0x343833],[b+.25,.059,black],[b+.25,.01]]);
    brass(x,b+.042,0,.294,.024,8);
    brass(x,b+.235,0,.065,.024,8);
    fleuron(x,b+.252,0,.041);
    // Gilt cresting at the eaves.
    for(let i=0;i<24;i++) {
      const t=TAU*i/24,r=.267;
      const p=(a,h)=>[x+r*cos(a),b+h,r*sin(a)];
      fine.quad(p(t-.115,.056),p(t,.1),p(t+.115,.056),p(t,.038),i%2 ? gold : gilt);
    }
  }
  return {iron,glass,trim,carved,fine};
}

// Same silhouette and the same continuously emissive panes as the hero light.
// Beyond 59 m the elaborate shaft, tracery and cornices reduce to one mesh.
function distantLamp() {
  const b=new Batch();
  b.turn(0,0,6,[[1.22,.326,leaf],[1.67,.296,green],[1.69,.122,mint],[3.085,.111,leaf],[3.181,.234,mint],[3.227,.217,gold],[3.274,.134]]);
  for(const s of sides) {
    b.turn(.21*s,0,4,[[1.62,.091,green],[2.18,.095,gold],[2.36,.008]]);
    for(const f of sides) {
      b.band(curve(6,t=>[s*(.021+.821*(1-cos(t*PI/2))),3.998+f*.754*(1-sin(t*PI/2))]),.04,.095,green,.08);
    }
  }
  b.band(arc(0,3.975,.332,0,TAU,16),0,.056,gilt);
  for(const [x,y] of lights) {
    b.turn(x,0,6,[[y-.065,.073,leaf],[y,.139,black],[y+.195,.101,black],[y+.224,.23]]);
    b.turn(x,0,8,[[y+.79,.256,black],[y+.83,.299,gold],[y+.872,.293,0x333d3a],[y+1.06,.059,gold],[y+1.201,.009]]);
    for(let i=0;i<8;i++) {
      const t=i*PI/4+PI/8;
      const at=(r,h,dt)=>[x+r*cos(t+dt),y+h,r*sin(t+dt)];
      b.quad(at(.216,.21,-.059),at(.216,.21,.059),at(.27,.815,.059),at(.27,.815,-.059),black);
    }
  }
  return b;
}

function glowMap() {
  const n=128,data=new Uint8Array(4*n*n);
  for(let i=0;i<n*n;i++) {
    const u=(i%n+.5)/n-.5,v=(Math.floor(i/n)+.5)/n-.5;
    const d=hypot(u,v)*2;
    const a=Math.max(0,1-d)**2*(.48+.52*Math.exp(-d*d*28));
    data.set([255,255,255,Math.round(a*255)],i*4);
  }
  const tex=new T.DataTexture(data,n,n);
  tex.magFilter=T.LinearFilter; tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
}

export function buildBridge(scene,ctx) {
  const group = new T.Group(); group.name='Westminster Bridge'; scene.add(group);
  const tex = name => {
    const map=ctx.tex(name);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.anisotropy=max(map.anisotropy||1,8); map.needsUpdate=true;
    return map;
  };
  const patina=tex('bridgePatina'), enamel=tex('bridgeCast'), paintMap=tex('bridgePaint');
  function surface(map,roughness,metalness=0,extra={}) {
    return new LitSurface({map,vertexColors:true,roughness,metalness,side:T.DoubleSide,...extra});
  }
  const material={
    road:ctx.road, paving:ctx.paving,
    metal:surface(patina,.44,.17),kerb:surface(patina,.9),ribs:surface(patina,.75,.14),
    cast:surface(enamel,.61,.12,{alphaTest:.42}),
    foil:surface(tex('bridgeFoil'),.44,.14,{alphaTest:.47}),
    paint:surface(paintMap,.71,0,{alphaTest:.43,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),
    cycle:surface(tex('bridgeCycle'),.85),
    lines:surface(patina,.78,0,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),
    ao:new T.MeshBasicMaterial({color:0x141311,vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3,forceSinglePass:true}),
    glass:surface(enamel,.22,.15,{emissive:0xffac54,emissiveMap:enamel,emissiveIntensity:.025}),
    gold:surface(null,.28,.47,{emissive:0xc8812b,emissiveIntensity:.083}),
  };
  // Let the blue aggregate pick up the same rain and reflected sky as the
  // neighbouring tarmac, without modifying either host material. The planar
  // sampler is optional; never sample the reflection while rendering into it.
  const wetness={value:0};
  const mirror=ctx.u?.roadMirror && ctx.u?.roadVP && ctx.u?.mirror;
  material.cycle.customProgramCacheKey=()=>mirror?'bridge-rain-mirror':'bridge-rain';
  material.cycle.onBeforeCompile=shader=>{
    shader.uniforms.bridgeWet=wetness;
    if (mirror) Object.assign(shader.uniforms,{
      bridgeVP:ctx.u.roadVP, bridgeMirror:ctx.u.roadMirror, bridgePass:ctx.u.mirror,
    });
    shader.vertexShader='varying vec3 laneP;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      laneP=position;`);
    shader.fragmentShader=`varying vec3 laneP; uniform float bridgeWet;
      ${mirror?'uniform mat4 bridgeVP; uniform sampler2D bridgeMirror; uniform float bridgePass;':''}
      `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 uv=laneP.xz;
        vec3 wear=texture2D(map,uv*.056+vec2(.26,.58)).rgb;
        vec3 marks=texture2D(map,uv*.191+vec2(.35,.18)).rgb;
        float damp=bridgeWet*(.28+.72*smoothstep(.103,.213,wear.g*.67+marks.g*.33));
        diffuseColor.rgb*=(.91+.49*marks.g)*(1.-.36*damp);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(.81,.104,damp);`)
      .replace('#include <opaque_fragment>',`${mirror?`if(bridgePass<.5){
          vec4 proj=bridgeVP*vec4(laneP,1.);
          vec2 warp=vec2(wear.g-.154,marks.g-.154)*.06;
          vec2 at=clamp(proj.xy/proj.w*.5+.5+warp,.002,.998);
          float facing=max(0.,dot(normal,normalize(vViewPosition)));
          vec3 sky=textureLod(bridgeMirror,at,roughnessFactor*roughnessFactor*6.6+.6).rgb;
          outgoingLight=mix(outgoingLight,sky,(.054+.55*pow(1.-facing,4.))*damp);
        }`:''}
        #include <opaque_fragment>`);
  };
  // The lamp is brightest at the mantle. Thin darker borders keep all eight
  // panes distinct when the windows bloom, even on the far standards.
  material.glass.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec2 local=(vMapUv-vec2(.921875,.78125))*vec2(6.4,2.29);
      float core=smoothstep(-.46,.004,local.y)*(1.-smoothstep(.09,.49,local.y));
      float rim=1.-smoothstep(.33,.51,abs(local.x));
      totalEmissiveRadiance*=vec3(1.18,.86,.67)*(.26+.89*core)*(.42+.58*rim);`);
  };
  const batches=Object.fromEntries(['road','paving','metal','kerb','ribs','cast','foil','paint','cycle','lines','ao'].map(key=>[key,new Batch()]));
  const openings=[];
  carriageway(batches); parapet(batches,openings); spans(batches); piers(batches);
  function place(mesh,label,cast=true,receive=true) {
    mesh.name='Westminster · '+label;mesh.castShadow=cast;mesh.receiveShadow=receive;group.add(mesh);return mesh;
  }
  for (const [key,b] of Object.entries(batches)) {
    const g=b.geometry();
    if(key==='ao') {
      const colour=g.attributes.color,rgba=[];
      for(let i=0;i<colour.count;i++) rgba.push(1,1,1,colour.getX(i));
      g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
    }
    const solid=!['paint','lines','ao'].includes(key);
    place(new T.Mesh(g,material[key]),key,solid,key!=='ao');
  }
  const matrix=new T.Matrix4(),posts=lampX.flatMap(x=>sides.map(s=>[x,s*lampZ]));
  const parts=lampModel(), map={iron:material.metal,glass:material.glass,trim:material.gold,carved:material.cast,fine:material.metal};
  const near=[];
  for(const [name,b] of Object.entries(parts)) {
    const obj=place(new T.InstancedMesh(b.geometry(),map[name],posts.length),'lanterns / '+name,name!=='fine');
    if(name==='glass') {
      posts.forEach(([x,z],i)=>obj.setMatrixAt(i,matrix.makeTranslation(x,0,z)));
      obj.instanceMatrix.needsUpdate=true;
    } else near.push(obj);
  }
  const distant=place(new T.InstancedMesh(distantLamp().geometry(),material.metal,posts.length),'distant standards');
  posts.forEach(([x,z],i)=>distant.setMatrixAt(i,matrix.makeTranslation(x,0,z)));
  // Fixed instance pools. Only rewrite the transforms when the viewpoint
  // has moved, not when the camera turns, time advances or weather changes.
  const returns=place(new T.InstancedMesh(revealGeometry(),material.metal,144),'trefoil reveals',false);
  const lod=[returns,...near,distant];
  for (const obj of lod) {
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
    obj.frustumCulled=false;
    obj.visible=obj===distant;
  }
  const centres=posts.flatMap(([x,z])=>lights.map(([dx,y])=>new T.Vector3(x+dx,y+.54,z)));
  const radial=glowMap();
  const additive=colour=>new T.MeshBasicMaterial({map:radial,color:colour,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false});
  const halo=place(new T.InstancedMesh(new T.PlaneGeometry(1,1),additive(0xffb051),centres.length),'gas halos',false,false);
  halo.frustumCulled=false;halo.renderOrder=3;halo.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const spill=new Batch();
  for(const [x,z] of posts) {
    const s=Math.sign(z);
    const a=max(34,x-4.3),b=min(322,x+4.3);
    const z0=min(s*8.88,s*13.17),z1=max(s*8.88,s*13.17);
    spill.ground(a,b,z0,z1,.012,white,area(.5+(z0-z)/8.6,.5+(a-x)/8.6,.5+(z1-z)/8.6,.5+(b-x)/8.6));
  }
  const pool=place(new T.Mesh(spill.geometry(),additive(0xffaa4a)),'lamp spill',false,false);
  pool.material.side=T.DoubleSide;pool.material.forceSinglePass=true;
  const cameraPos=new T.Vector3(), direction=new T.Vector3(),base=new T.Vector3();
  const last=new T.Vector3(Infinity,Infinity,Infinity);
  function update({night=0,camera,wet=0}={}) {
    const value=night*night*(3-2*night);
    wetness.value=wet;
    material.metal.roughness=.44-.185*wet;
    material.foil.roughness=.46-.18*wet;
    material.lines.roughness=.78-.51*wet;
    material.kerb.roughness=.9-.56*wet;
    material.paint.roughness=.71-.38*wet;
    material.glass.emissiveIntensity=.034+value*6.6;
    material.gold.emissiveIntensity=.071+.16*value;
    halo.visible=pool.visible=value>.008;
    halo.material.opacity=.43*value;pool.material.opacity=.131*value;
    if(!camera)return;
    camera.getWorldPosition(cameraPos);
    if(last.distanceToSquared(cameraPos)>.42) {
      last.copy(cameraPos);
      for(const obj of lod) obj.count=0;
      for(const [x,y,z,w] of openings) {
        if ((x-last.x)**2+(z-last.z)**2+(y-last.y)**2<24**2 && returns.count<returns.instanceMatrix.count) {
          matrix.makeScale(w,.62,1).setPosition(x,y,z);
          returns.setMatrixAt(returns.count++,matrix);
        }
      }
      for(const [x,z] of posts) {
        matrix.makeTranslation(x,0,z);
        if ((x-last.x)**2+(z-last.z)**2+(4-last.y)**2<59**2) {
          for(const obj of near) obj.setMatrixAt(obj.count++,matrix);
        } else distant.setMatrixAt(distant.count++,matrix);
      }
      for(const obj of lod) {obj.visible=obj.count>0;obj.instanceMatrix.needsUpdate=true;}
    }
    if(halo.visible) {
      for(let i=0;i<centres.length;i++) {
        const p=centres[i],distance=cameraPos.distanceTo(p);
        direction.subVectors(cameraPos,p).normalize();
        base.copy(p).addScaledVector(direction,.327);
        const scale=min(3.6,2.13+.015*distance);
        matrix.extractRotation(camera.matrixWorld).scale(direction.setScalar(scale)).setPosition(base);
        halo.setMatrixAt(i,matrix);
      }
      halo.instanceMatrix.needsUpdate=true;
    }
  }
  update();
  return update;
}
