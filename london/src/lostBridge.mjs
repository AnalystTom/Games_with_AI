import * as T from 'three';
import {PI,choose,shade} from './lostMesh.mjs';
import {arch} from './lostLandmarks.mjs';
import {barrel,patch,lantern} from './lostMarket.mjs';

const stone=0xbba68b,pale=0xd2bd97,oak=0x664328;
import {stations,widths} from './estuary.mjs';
// [west/east, ends of opening, station of landing, landing half-width, reach]
export const gaps=[[-1,-72,-57,-64,0,3.56],[1,-72,-57,-64,0,3.56],
  [-1,-22,-6,-14,3.79,9.822],[1,-10.76,-4,-7,0,3.56],
  [-1,45.61,64,55,3.05,6.261],[1,45.61,64,55,3.561,11.596]];
export const linksAt=[-129,-106.1,-83,-44.2,-26.1,7.237,28.26,75.2,97,131.46];
function foot(f,r,z,w) {
  const chap=z===-14,span=chap?29.34:17.11,centre=chap?6.214:0;
  f.box('stone',0x82715b,centre,-7.972,z,span,2.17,w+1.746);
  f.box('stone',0x93826b,0,-4.966,z,13.992,4.483,w);
  f.box('stone',stone,0,-2.485,z,12.947,.563,w+.473);
  f.box('stone',0xb3a080,0,-1.281,z,12.392,2.338,w-.45);
  for(const k of [-1,1]) {
    // Cutwaters project above the pointed, pile-bound platforms. The old
    // chapel's east apron lies further downstream than the main pier.
    const end=centre+k*span*.5,h=(w+1.746)*.5;
    function point(x,y,side,height,c){f.sub(x,z,PI/4).box('stone',c,0,y,0,side/Math.SQRT2,height,side/Math.SQRT2)}
    point(end,-8.011,2*h,2.21,0x85765f);point(k*6.84,-4.975,w,4.49,0x99896d);
    point(k*6.38,-2.49,w+.522,.551,0xbca886);point(k*6.13,-1.342,w-.381,2.107,stone);
    for(let s of [-1,1]){
     const side=f.sub(end+k*h/2,z+s*h/2,Math.atan2(s,k));
     side.box('wood',0x644a34,0,-7.085,0,1.44*h,.295,.31);
     for(let j=0;j<11;j++)side.box('wood',shade(oak,r(.66,1.2)),h*(j/11-.5)*1.422,-7.913,0,.388,r(1.973,2.747),.383,31);
     for(const y of [-7.22,-7.618,-7.976])side.box('wood',0x3b2b1e,0,y,s*k*.174,1.453*h,.145,.147);
     if(!chap){
       f.brace('wood',0x4a3221,z+s*w*.351,.369,k*6.562,-2.816,k*8.056,-.562,.336);
       f.box('wood',0x62422b,k*7.019,-.47,z+s*w*.351,2.63,.436,.43);
     }
    }
    for(let j=0;j<25;j++)f.box('wood',shade(oak,r(.6,1.12)),centre+(j/24-.5)*span,-7.953,z+k*(w*.5+.91),.411,r(2.08,2.57),.346,31);
    f.box('wood',0x493624,centre,-7.539,z+k*(w*.5+1.08),span,.223,.19);
    f.box('stone',stone,0,-4.428,z+k*w*.5,13.71,.242,.29);
    f.box('wood',oak,k*5.717,-1.417,z,.56,1.596,.647);
  }
}
export function foundations(f,r) {
  for(let j=0;j<stations.length;j++) {
    const z=stations[j],w=widths[j];
    if(j!==0&&j!==20)foot(f,r,z,w);
    f.box('stone',stone,0,-4.615,z,7.232,8.58,w+.012);
    if(j===20)break;
    const len=stations[j+1]-z-(w+widths[j+1])/2,mid=z+w/2+len/2;
    if(j===13) {
      // The old movable span is now fixed; leave a break in the masonry.
      f.box('wood',oak,0,-.371,mid,7.223,.69,len+.3);
      for(let i=-3;i<=3;i++) f.box('wood',0x513721,i*1.039,-.9,mid,.489,.688,len+.41);
      for(const s of [-1,1]) {
        const g=f.sub(3.161*s,mid,PI/2);
        for(const k of [-1,1])g.brace('wood',oak,0,.506,k*len*.52,-4.094,k*len*.106,-.633,.537);
      }
    } else {
      const rise=Math.min(len*(.589+.041*Math.sin(j*7.752)),5.831);
      arch(f.sub(0,mid,PI/2),r,len,7.2,-1.094-rise,rise,-.159,.637,stone,pale,'stone',.34);
    }
  }
  f.box('stone',0x9f8f79,0,-.257,0,7.3,.461,282);
  for(const s of [-1,1]) {
    f.box('stone',pale,3.592*s,-.216,0,.288,.16,283);
    f.box('wood',0x493222,5.871*s,-.618,-49,.407,.533,184.29);
    f.box('wood',0x553622,5.871*s,-.618,102.5,.407,.533,77.06);
  }
}
function rail(f,x,z,len,angle=0) {
  const g=f.sub(x,z,angle),n=Math.max(1,Math.ceil(len/1.721));
  g.box('stone',0xad987b,0,.134,0,len,.269,.303);
  g.box('wood',0x986943,0,.979,0,len+.079,.137,.204);
  g.box('wood',0x61412b,0,.539,0,len,.08,.125);
  for(let j=0;j<=n;j++) {
    const u=len*(j/n-.5);
    g.box('wood',0x684b32,u,.68,0,.154,.913,.157);
    g.box('wood',0x99754e,u,1.143,0,.181,.112,.192);
    if(j<n)for(let k=1;k<=4;k++)g.box('wood',0x684b39,u+k*.2*len/n,.605,0,.07,.741,.085,15);
  }
}
function landings(f,r) {
  for(const [side,lo,hi,z,b,x] of gaps) {
    if(!b) {rail(f,side*x,(lo+hi)/2,hi-lo,PI/2);continue;}
    const d=x-3.56,centre=side*(3.56+d/2);
    rail(f,x*side,z,b*2,PI/2);
    const a=f.sub(centre,z,PI/2);
    for(const k of [-1,1]) {
      const end=k>0?hi:lo;
      rail(f,centre,z+k*b,d);
      rail(f,3.56*side,(end+z+k*b)/2,Math.abs(end-z-k*b),PI/2);
      f.box('wood',oak,centre,-.362,z+2.19*k,d+.552,.43,.387);
      const g=f.sub(0,z+2.186*k);
      g.brace('wood',oak,0,.276,side*5.68,-3.523,side*(x-.129),-.394,.348);
    }
    for(let j=0;j<31;j++) {
      const u=b*2*((j+.5)/31-.5);
      a.box('wood',shade(0x956e4e,r(.83,1.21)),u,-.137,0,b*2/31-.009,.266,d+.197,31);
      for(const k of [-1,1]) a.box('metal',0x47392b,u,.001,k*(d/2-.208),.028,.005,.028,16);
    }
    barrel(a,-b+.72,d/2-.66,1.13);barrel(a,-b+1.29,d/2-.46,.74);
    if(side>0) {
      a.box('wood',0x734934,b-.88,.472,0,.614,.143,d*.655);
      for(const s of [-1,1])a.box('wood',oak,b-.88,.226,s*d*.274,.432,.453,.156);
    }
  }
}
function occlusion(x,z) {
  const a=Math.abs(x),side=Math.sign(x);
  const extent=gaps.some(([s,l,h])=>side===s&&z>l&&z<h)?3.49:2.5;
  let k=Math.max(.15,Math.min(.89,(extent-a)*.41+.123));
  for(const u of linksAt)k*=.59+.41*Math.min(1,Math.abs(z-u)/4.5);
  for(const u of [41.5,115])k*=.38+.62*Math.min(1,Math.max(0,(Math.abs(z-u)-2.46)/4.92));
  return Math.abs(z)>141?.97:k;
}
function paving(f,r) {
  const cuts=[-3.585,-2.59,-2.053,-1.32,-.621,-.125,.125,.621,1.32,2.053,2.59,3.585];
  for(let z=-171;z<171;z+=1.5) {
    const Z=z+1.5;
    if(z>=46.5&&z<52.5)continue;
    for(let i=1;i<cuts.length;i++) {
      const x=cuts[i-1],X=cuts[i],u=x/3.64,U=X/3.64,v=-z/3.64,V=-Z/3.64;
      const c=(i===6?0xbfad96:i%11===2||i===10?0xc9b99d:0xe1cfb1);
      f.q('street',c,[[x,0,Z],[X,0,Z],[X,0,z],[x,0,z]],[u,V,U,V,U,v,u,v],[occlusion(x,Z),occlusion(X,Z),occlusion(X,z),occlusion(x,z)]);
    }
  }
  for(let j=0;j<33;j++)f.box('wood',shade(0x9e7959,r(.69,1.17)),0,-.054,46.5+(j+.5)*6/33,7.241,.111,6/33-.007,31);
  for(const s of [-1,1]) {
    for(let i=0;i<2;i++)f.box('metal',0x574331,s*(1.44+i*1.649),.005,49.5,.086,.014,6.022,31);
    for(const z of [-167,-146,147,166])for(let j=1;j<=3;j++) {
      const a=f.sub(s*(1.26+1.26*j),z);
      a.lathe('wood',oak,0,0,[[.114,0],[.131,.773],[.155,.814],[.112,.888],[.126,.969],[.036,1.057]],8);
      a.lathe('metal',0x443222,0,0,[[.14,.665],[.141,.722]],8,1,false);
    }
  }
  // Rushes, chipped stone and leaves accrue in the gutters, not an even carpet.
  for(let i=0;i<3220;i++) {
    const z=r(-145,145),x=(r()<.5?1:-1)*r(1.229,2.481)*(r()<.17?.23:1),a=r(0,2*PI),l=r(.021,.141),dx=Math.cos(a),dz=Math.sin(a);
    if(i%5!==0) {
      const c=choose(r,[0x896e3f,0x523625,0x9a7c47,0xbca364,0x402b19,0x615335]);
      f.q('lime',c,[[x,.014,z],[x+dx*l,.015,z+dz*l],[x-dz*.019,.021,z+dx*.019]]);
    } else f.box('stone',0x8b7c67,x,.012,z,l*.45,r(.017,.045),l*.743,31);
  }
}
function wheel(work,r,z) {
  const group=new T.Group();group.position.set(-4.3,-5.142,z);work.root.add(group);
  const a=work.frame(0,0,PI/2),n=24,R=3.482;
  for(let i=0;i<n;i++) {
    const p=t=>[R*Math.cos(t*2*PI/n),R*Math.sin(t*2*PI/n)];
    const [x,y]=p(i),[X,Y]=p(i+1);
    for(const s of [-1,1]) {
      if(i%2===0)a.brace('wood',oak,s*.984,.253,0,0,x,y,.198);
      a.brace('wood',0x503824,s*.984,.242,x,y,X,Y,.274);
    }
    a.brace('wood',shade(0x804f2b,r(.68,1.14)),0,2.419,x*.95,y*.95,x*1.096,y*1.096,.108);
  }
  a.box('wood',oak,0,0,0,.563,.565,5.663);
  work.flush('Waterworks',group);return group;
}
export function bridge(work,r) {
  const f=work.frame();foundations(f,r);work.flush('Stonework & starlings');
  paving(f,r);landings(f,r);
  for(const side of [-1,1]) {
    const g=f.sub(side*3.56,48.295,-side*PI/2);
    for(const z of [-1.963,1.963]) {
      g.box('metal',0x614635,z,.817,.003,.058,1.316,.089);
      g.box('metal',0x987845,z,1.306,-.01,.122,.936,.125);
      g.lathe('metal',0xb8964c,z,-.012,[[.087,1.706],[.175,1.848],[.064,1.998],[0,2.09]],8);
    }
  }
  for(const s of [-1,1]) {
    for(const z of [-138,-72.27,-56.872,45.71,63.7]) {
      const g=f.sub(3.24*s,z,-s*PI/2);
      g.box('wood',0x775034,0,1.385,0,.176,2.77,.176);
      g.box('wood',0xb48253,0,2.811,0,.224,.114,.226);
      lantern(g,0,2.246,.081);
    }
  }
  work.flush('The carriageway');
  const wheels=[-134,-120.5].map(z=>wheel(work,r,z));
  return time=>{for(const a of wheels)a.rotation.x=.148*time;};
}
