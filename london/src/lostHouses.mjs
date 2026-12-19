import {PI,choose,shade} from './lostMesh.mjs';
import {shop} from './lostMarket.mjs';
import {riverSide,garden} from './lostDetails.mjs';

const plasters=[0xebd8b1,0xeee4cf,0xd7b78d,0xe8dbbf,0xd1b083,0xc79872,0xd0c5ac,0xb7b398,0xbfa688,0xdec17e,0xe2d2bf];
const oaks=[0x664330,0x54382b,0x634936,0x45332d,0x3d342d,0x77543d];
const clay=[0x985c42,0x84503a,0x804434,0x715345,0x664d41,0x6d4533,0x675244,0x595653];
const oak=0x67412c, ash=0x3a3029, FB=61;

export function casement(f,r,x,y,z,w,h,trim,n=3,projection=0,detail=true) {
  // Backing, reveals, continuous projecting hood and weathered sill.
  const out=z+projection, c=shade(trim,1.35), rail=h*.212;
  if(projection>.04) {
    f.box('wood',trim,x,y,z+projection/2,w+.17,h+.16,projection,60);
    for(const k of [-1,1])f.sub(x+k*(w*.5+.082),z+projection*.5,k*PI/2).front('glass',0xcdbab2,0,y,.008,projection*.85,h*.89);
    f.q('roof',0x685445,[[x-w*.5-.16,y+h*.5+.14,out+.145],[x+w*.5+.16,y+h*.5+.14,out+.145],[x+w*.5-.04,y+h*.5+.34,z],[x-w*.5+.04,y+h*.5+.34,z]]);
  }
  f.front('wood',ash,x,y,out+.017,w+.192,h+.17);
  const pane=r()<.29?'lit':'glass';
  f.front(pane,choose(r,[0xc4b7a9,0xa59d94,0xeadebf,0xb4b8b2,0xccbbb1]),x,y,out+.029,w,h,null,[.66,.76,1,.89]);
  for(const k of [-1,1]) {
    f.box('wood',c,x,y+k*(h*.5+.04),out+.085,w+.267,.102,.2,FB);
    f.box('wood',trim,x+k*(w+.065)*.5,y,out+.061,.089,h+.12,.105,13);
  }
  for(let j=1;j<n;j++) f.box('wood',c,x+w*(j/n-.5),y,out+.071,j%2?.058:.086,h,.08,13);
  if(detail) {
    f.box('wood',c,x,y+rail,out+.075,w+.086,.066,.108,FB);
    f.front('wood',0xb79066,x,y-h*.5+.013,out+.111,w,.024);
    if(r()<.22){
      const a=f.sub(x-w*.5,out+.089,-.78),b=w/n;
      a.front('glass',0x9dadaf,b*.5,y+(rail-h*.5)/2,0,b,h*.5+rail);
      for(const k of [0,b])a.box('wood',trim,k,y+(rail-h*.5)/2,0,.043,h*.5+rail,.055,15);
      for(const k of [-h*.5,rail])a.box('wood',trim,b*.5,y+k,0,b,.043,.055);
    }
  }
}
function panels(f,r,w,b,h,trim,mode,detail) {
  const t=b+h,side=w*.5-.128;
  for(const k of [-1,1]) {
    f.box('wood',trim,k*side,b+h*.5,.056,.165,h,.16,13);
    if(mode%3!==1)f.brace('wood',trim,.057,.13,k*side,mode%2?b+.97:t-.1,k*(side-.79),mode%2?b+.06:t-.9,.112,45);
    if(detail && mode%3===0)f.brace('wood',trim,.062,.12,k*side,t-.86,k*(side-.74),t-.11,.096,45);
  }
  f.box('wood',trim,0,t-.07,.062,w,.167,.163,FB);
  if(detail) {
    f.box('wood',shade(trim,1.45),0,b+.235,.091,w+.029,.068,.161,FB);
    const N=Math.max(4,2*Math.round(w*.72));
    for(let j=1;j<N;j++)f.box('wood',trim,(j/N-.5)*(w-.22),b+h*.5,.028,.09,h,.102,13);
    f.box('wood',trim,0,b+.81,.052,w,.117,.139,13|16|32);
  } else f.box('wood',trim,0,b+h*.5,.03,.122,h,.131,13);
}
function gable(f,r,w,base,pitch,wall,trim,rich,material='lime') {
  f.q(material,wall,[[-w*.5,base,0],[w*.5,base,0],[0,base+pitch,0]],[0,0,w/3,0,w/6,pitch/3]);
  f.box('wood',trim,0,base+.09,.07,w,.155,.17,FB);
  f.box('wood',trim,0,base+pitch*.47,.043,.13,pitch*.91,.132,13);
  for(const k of [-1,1]) {
    f.brace('wood',trim,.157,.339,k*(w*.5+.14),base-.12,0,base+pitch+.03,.163,FB);
    if(rich) {
      f.brace('wood',shade(trim,1.57),.331,.044,k*(w*.5+.16),base-.12,0,base+pitch+.06,.058,45);
      f.brace('wood',trim,.059,.116,k*w*.337,base+.16,0,base+pitch*.66,.109,45);
      f.box('wood',trim,k*w*.168,base+pitch*.314,.062,.105,pitch*.63,.11,13);
    }
  }
  if(rich && r()<.54)f.lathe('wood',trim,0,.228,[[.103,base+pitch-.04],[.075,base+pitch+.26],[.114,base+pitch+.35],[0,base+pitch+.53]],6);
  if(pitch>1.89)casement(f,r,0,base+pitch*.31,.14,w*.237,pitch*.341,trim,2,0,false);
}
export function roof(f,w,d,base,rise,c) {
  for(const k of [-1,1]) {
    const a=k*w/2;
    f.q('roof',c,[[a,base,k*d*.5],[a,base,-k*d*.5],[0,base+rise,-k*d*.5],[0,base+rise,k*d*.5]]);
  }
  f.box('roof',shade(c,1.24),0,base+rise,0,.173,.147,d+.12,31);
}
function chimney(f,r,y,n) {
  const c=choose(r,[0x996048,0xa87a57,0x745243,0x96634a]);
  f.box('brick',c,0,y-1.59,0,n*.41+.13,3.24,.59,31);
  f.box('brick',c,0,y,0,n*.41+.23,.148,.72,31);
  for(let i=0;i<n;i++) {
    const g=f.sub((i-(n-1)/2)*.417,0,PI*.25),h=.77+.19*(i%2);
    g.box('brick',c,0,y+h*.5,0,.312,h,.312,15);
    g.box('brick',shade(c,.8),0,y+h,0,.383,.166,.383,31);
    g.box('wood',0x312820,0,y+h+.088,0,.217,.015,.217,16);
  }
}
function boards(f,w,d) {
  f.box('wood',0x412c21,0,-.177,-d*.5,w,.36,d);
  for(const k of [-1,1]) {
    const g=f.sub(k*w*.41,0,PI/2);
    g.box('wood',oak,d*.46,-.389,0,d+.35,.362,.356);
    // Tie each jetty to longitudinal bearers, not diagonals ending in mid-air.
    g.brace('wood',oak,0,.314,1.084,-1.467,d-.16,-.54,.259);
    g.brace('wood',0x422e22,0,.192,d*.29,-.53,d*.52,-1.007,.178);
  }
  f.box('wood',oak,0,-.61,-d+.19,w,.336,.3);
  f.box('wood',0x563720,0,-1.4,-1.128,w+.033,.384,.363);
  f.box('wood',0x67442b,0,-1.059,-d*.52,w+.04,.286,.331);
}
function house(f,r,w,d,H,floors,idx,sign,bright,openLeft,openRight) {
  const wall=shade(choose(r,plasters),.789+.104*Math.sin(idx+3*d)),trim=choose(r,oaks),h=r(2.53,3.102),offset=r(.245,.465),step=r(.128,.315);
  const backOverhang=.203+.143*Math.sin(d*4),backStep=.133+.535*(1+Math.sin(d*23.517))*.5;
  const peak=H+h*floors,pitch=w*r(.51,.751),mode=Math.floor(r(0,6));
  const brick=r()<.119,material=brick?'brick':'lime',base=brick?0xb47656:wall;
  boards(f,w,d);
  shop(f.sub(0,0,0,.78),r,w,H,idx,sign,bright);
  f.box('wood',ash,0,H-.11,-d/2,w,.22,d);
  const back=f.sub(0,-d,PI);
  back.box(material,base,0,H*.5,-(d-1.37)*.5,w,H,d-1.37,13);
  panels(back,r,w,0,H,trim,mode,false);
  casement(back,r,0,H*.54,.14,w*.45,1.48,trim,3,r()<.4?.39:0,false);
  for(let j=0;j<floors;j++) {
    const projection=offset+step*j,tail=backOverhang+backStep*j,b=H+h*j;
    const k=f.sub(0,projection,0,j?.966:.91),rear=back.sub(0,tail);
    const tint=shade(base,r(.94,1.08));
    k.box(material,tint,0,b+h*.5,-(d+projection+tail)*.5,w,h,d+projection+tail,47);
    for(const [a,rich] of [[k,true],[rear,false]]) {
      panels(a,r,w,b,h,trim,mode+j,rich);
      a.box('wood',trim,0,b+.017,.028,w+.045,.24,.228,FB);
      let bay=j===0&&r()<.45?.37:r()<.17?.23:0;
      if(!rich&&Math.sin(d*31+idx)>.355)bay=.48+.13*j;
      if((j+mode)%3===1 && w>4.25) {
        for(const s of [-1,1])casement(a,r,s*w*.212,b+h*.544,.148,w*.321,h*.465,trim,2,bay,rich);
      } else casement(a,r,0,b+h*.535,.145,w*r(.499,.67),h*r(.457,.521),trim,rich?4:3,bay,rich);
      if(!rich){
        for(let side of [-1,1]){
          const x=side*w*.319;
          a.box('wood',trim,x,b-.16,-backStep*.5,.184,.26,backStep+.43,FB);
          if(backStep>.367)a.sub(x,0,PI/2).brace('wood',trim,0,.159,backStep+.076,b-.77,-.033,b-.152,.133);
        }
        continue;
      }
      if(j===0 && (idx===1||idx===7||idx===9||idx===12))garden(a.sub(0,bay),0,b+.691,w*.53,Math.floor(514*w));
      for(let u=-2;u<=2;u++) {
        const x=u*(w-.36)*.234;
        a.box('wood',trim,x,b-.148,-.163,.125,.213,.69,FB);
        if(j===0||u%2===0)a.sub(x,0,PI/2).brace('wood',trim,0,.132,.437,b-.556,-.028,b-.111,.14);
      }
    }
  }
  riverSide(back,w,H,h,trim,mode,idx);
  const topOffset=offset+step*(floors-1),tail=backOverhang+backStep*(floors-1);
  const top=f.sub(0,topOffset),rev=back.sub(0,tail);
  gable(top,r,w,peak,pitch,base,trim,true,material);
  gable(rev,r,w,peak,pitch,base,trim,false,material);
  roof(f.sub(0,(-d+topOffset-tail)*.5),w+.397,d+topOffset+tail+.68,peak-.16,pitch+.29,choose(r,clay));
  if(r()<.86)chimney(f.sub(w*r(.155,.3)*(mode%2?1:-1),-d*r(.24,.79)),r,peak+pitch+r(-.28,1.23),r()<.61?2:1);
  for(const s of [-1,1]) {
    const end=s>0?openRight:openLeft;
    const side=f.sub(s*w/2,-d/2,s*PI/2);
    side.box('wood',trim,0,H*.5,.003,d,H,.024,1);
    if(!end)continue;
    side.front(material,base,0,H*.5,.023,d,H);
    for(let j=0;j<=floors;j++) {
      const b=j?H+(j-1)*h:0,Ht=j?h:H,g=side.sub(0,.036);
      g.box('wood',trim,0,b+.098,.036,d+.38,.193,.177,FB);
      for(let i=-2;i<=2;i++) g.box('wood',trim,d*.237*i,b+Ht/2,.047,.161,Ht,.166,13);
      for(const k of [-1,1]) {
        g.brace('wood',trim,.05,.12,k*d*.235,b+.3,k*d*.436,b+Ht-.21,.138);
        casement(g,r,k*d*.236,b+Ht*.543,.15,d*.297,Ht*.479,trim,3,j===1?.24:0,j<2);
      }
    }
    side.box('wood',trim,0,peak,.053,d+1,.197,.237,FB);
  }
}
function crossing(f,r,w,z,b,h) {
  // Joined tenements over the carriageway. Model the timbers underneath too:
  // from the street the soffits are often more visible than the windows.
  const g=f.sub(0,z),trim=choose(r,oaks),c=choose(r,plasters),D=3.28;
  g.box('lime',c,0,b+h*.5,0,6.2,h,D);
  g.box('wood',ash,0,b-.074,0,w,.156,D);
  for(let i=-3;i<=3;i++)g.box('wood',oak,0,b-.17,i*.52,w+.24,.179,.153);
  for(const s of [-1,1]) {
    const end=g.sub(0,s*D/2,s>0?0:PI);
    end.box('wood',trim,0,b+.091,.08,w,.249,.25,FB);
    for(const k of [-1,1]) {
      end.brace('wood',trim,.023,.2,k*(w*.5-.23),b-.66,k*(w*.5-1.09),b-.03,.165);
      end.brace('wood',trim,.083,.136,k*1.94,b+.34,k*.98,b+h-.13,.164);
      end.box('wood',trim,k*1.47,b+h*.5,.081,.14,h,.167,13);
    }
    casement(end,r,0,b+h*.53,.187,2.39,h*.505,trim,4,.18);
    end.box('wood',trim,0,b+h-.038,.06,w,.14,.188,FB);
  }
  roof(g.sub(0,0,PI/2),D+.55,5.64,b+h,1.63,choose(r,clay));
}
export function row(f,r,side,lo,hi,count,first,hero=false) {
  const cuts=[lo];
  for(let j=1;j<count;j++)cuts.push(lo+j*(hi-lo)/count+r(-.39,.39));
  cuts.push(hi);
  for(let j=0;j<count;j++) {
    const z=(cuts[j]+cuts[j+1])/2,w=cuts[j+1]-cuts[j],x=r(2.51,2.757);
    const i=(first+j*5)%14,h=hero&&j===0?3.5:r(3.18,3.71);
    const depth=r(5.17,7.36),sign=j===0||j===count-1||r()<.61;
    house(f.sub(x*side,z,-side*PI/2),r,w-.012,depth,h,r()<.41?3:2,i,sign,(j+first)%3===0,
      side>0?j===0:j===count-1,side>0?j===count-1:j===0);
  }
}
export function links(f,r,positions) {
  for(const z of positions)crossing(f,r,5.32,z,r(4.24,5.42),r(2.76,3.16));
}
