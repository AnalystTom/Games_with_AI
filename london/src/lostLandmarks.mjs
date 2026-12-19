import {PI,shade} from './lostMesh.mjs';
import {casement,roof} from './lostHouses.mjs';
import {door,barrel,lantern,patch} from './lostMarket.mjs';
import {signUV} from './lostSigns.mjs';

const ashlar=0xc2ad8f,pale=0xe5d0a9,dark=0x5b4a3b,lead=0x465659,gilt=0xd5a452;
const FB=61;
// Faceted half-ellipse, with separate arch stones and a continuous intrados.
// A whole opening, not a dark half-circle painted over an unbroken wall.
export function arch(f,r,w,d,spring,rise,top,t,wall,ring,m='stone',point=.05) {
  const pointed=point>.3,n=pointed?22:19;
  function pt(j,outer=0) {
    const a=PI*j/n,c=Math.cos(a);
    if(pointed){
      const hw=w*.5+outer,H=rise+outer,offset=(H*H-hw*hw)/(2*hw);
      const angle=Math.min(j,n-j)*2/n*Math.atan2(H,offset),radius=hw+offset;
      return [Math.sign(c)*(Math.cos(angle)*radius-offset),spring+radius*Math.sin(angle)];
    }
    return [(w/2+outer)*c,spring+(rise+outer)*(1-point*Math.abs(c))*Math.sin(a)];
  }
  for(let j=0;j<n;j++) {
    const [x,y]=pt(j),[X,Y]=pt(j+1),keystone=Math.abs(j+.5-n*.5)<.75;
    const key=keystone?1.192:1;
    const [u,v]=pt(j,t*key),[U,V]=pt(j+1,t*key);
    const s=d*.5+.01,uv=[x/4,y/3,X/4,Y/3,X/4,top/3,x/4,top/3];
    for(const k of [-1,1]) {
      f.q(m,wall,[[x,y,k*s],[X,Y,k*s],[X,top,k*s],[x,top,k*s]],uv);
      const z=k*(s+(keystone?.115:.065)),c=shade(ring,r(.81,1.11));
      f.q(m,c,[[x,y,z],[X,Y,z],[U,V,z],[u,v,z]]);
      f.q(m,shade(c,.64),[[U,V,z],[u,v,z],[u,v,k*s],[U,V,k*s]]);
      f.q(m,dark,[[X,Y,z],[X*.985+x*.015,Y*.985+y*.015,z],[U*.985+u*.015,V*.985+v*.015,z],[U,V,z]]);
    }
    f.q(m,shade(wall,.59),[[x,y,-s-.07],[X,Y,-s-.07],[X,Y,s+.07],[x,y,s+.07]]);
  }
}
function lancet(f,x,b,w,h,glass='glass',simple=false) {
  const g=f.sub(x,.031),head=b+h-w*.692,k=w*.5;
  const uv=(x,y)=>[x/1.16,(y-b)/1.55],t=Math.min(.146,w*.088);
  g.front(glass,0x8ea1a1,0,(head+b)/2,.01,w,head-b);
  g.box('stone',ashlar,0,b,.079,w+4*t,t*1.54,.193,FB);
  for(const s of [-1,1]) {
    g.box('stone',pale,s*(k+t*.44),(head+b)/2,.078,t,head-b,.173,FB);
    let x0=k*s,y0=head;
    for(let j=1;j<=5;j++) {
      const a=j/5,X=s*k*(1-a*a),Y=head+w*.692*(a*1.29-.29*a*a);
      g.q(glass,0x8ea1a1,[[0,head,.01],[x0,y0,.01],[X,Y,.01]],[...uv(0,head),...uv(x0,y0),...uv(X,Y)]);
      g.brace('stone',pale,.098,.173,x0,y0,X,Y,t,45);
      x0=X;y0=Y;
    }
  }
  if(simple)return;
  g.box('stone',ashlar,0,(head+b)*.5,.092,t*.83,head-b+.09,.136,13);
  g.box('stone',ashlar,0,b+(head-b)*.6,.085,w,t*.56,.126,FB);
  for(const s of [-1,1]) {
    g.brace('stone',ashlar,.084,.122,0,head,s*k*.45,head+.31*w,t*.64,45);
    g.brace('stone',ashlar,.084,.118,s*k,head,s*k*.45,head+.31*w,t*.64,45);
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2,X=Math.cos(a)*.112*w,Y=head+w*(.377+.112*Math.sin(a));
    g.disc('stone',pale,X,Y,.115,.123*w,9);g.disc('glass',0x899094,X,Y,.12,.082*w,9);
  }
}
function buttress(f,x,top,low=0) {
  f.box('stone',ashlar,x,(low+top)/2,.142,.394,top-low,.512,FB);
  f.box('stone',ashlar,x,low+(top-low)*.214,.313,.502,(top-low)*.428,.41,FB);
  for(const h of [low+.23,low+.407*(top-low),low+.71*(top-low),top-.22]) {
    const w=h>low+.43*(top-low)?.545:.653;
    f.box('stone',pale,x,h,.28,w,.208,w+.047,FB);
    f.box('stone',ashlar,x,h+.159,.261,w*.84,.162,w*.91,FB);
  }
  f.lathe('stone',pale,x,.241,[[.27,top],[.18,top+.43],[.24,top+.492],[.137,top+.559],[0,top+1.147]],6);
}
export function chapel(f) {
  const g=f.sub(2.84,-14,-PI/2),w=6.48,D=15.64,top=10.36;
  // West front. Doorways survive, but the former sanctuary is in secular use.
  g.box('stone',ashlar,0,top/2,-D/2,w,top,D,29);
  g.box('stone',0x988874,0,-4.243,-D/2,w,8.48,D,13);
  for(const y of [-.45,2.894,9.809,10.187])g.box('stone',pale,0,y,-D/2,w+.31,.219,D+.3,31);
  g.q('stone',ashlar,[[-w*.5,top,0],[w*.5,top,0],[0,11.67,0]]);
  for(const s of [-1,1]) {
    g.brace('stone',pale,.025,.419,s*(w*.5+.115),top,0,11.74,.203);
    for(const x of [1.295,3.083])buttress(g,s*x,x<2?11.53:10.85);
    const a=g.sub(s*2.157,.046);
    lancet(a,0,.072,1.109,2.754,'wood',true);
    door(a.sub(0,.127),1.02,2.124,0x684735,true);
  }
  lancet(g,0,3.395,2.027,5.332,'lit');
  g.box('wood',0x584334,0,1.616,.118,1.754,1.46,.115);
  g.front('paint',0xe5cead,0,1.608,.185,1.332,1.331,signUV(9));
  lantern(g,1.263,2.379,.595);barrel(g,-.45,.51,.85);barrel(g,.14,.47,.69);
  roof(g.sub(0,-D/2),w+.151,D+.243,top,1.326,lead);
  for(const s of [-1,1]) {
    const a=g.sub(s*w/2,-D/2,s*PI/2);
    for(let j=0;j<4;j++) {
      const x=D*((j+.5)/4-.5);
      lancet(a,x,2.487,2.173,6.501);lancet(a,x,-5.738,.952,3.373,'glass',true);
      if(j<3)buttress(a,x+D/8,top+.163,-7.72);
    }
  }
  // Three-sided east end and its much deeper chapel pier.
  const back=g.sub(0,-D,PI),bevel=1.91,fill=w-2*bevel;
  back.box('stone',ashlar,0,1.162,bevel/2,fill,18.374,bevel,49);
  for(const s of [-1,1]) {
    const a=back.sub(s*(w/2-bevel/2),bevel/2,s*PI/4);
    a.front('stone',ashlar,0,1.167,0,bevel*Math.SQRT2+.041,18.39);
    lancet(a,0,2.34,1.842,6.6);lancet(a,0,-5.91,1.021,3.95,'glass',true);
    buttress(back,s*(w*.48),top+.242,-7.56);
    buttress(back.sub(0,bevel),s*fill/2,top+.14,-7.56);
    back.q('roof',lead,[[s*w/2,top,0],[s*fill/2,top,bevel],[0,top+1.32,0]]);
  }
  back.q('roof',lead,[[-fill/2,top,bevel],[fill/2,top,bevel],[0,top+1.32,0]]);
  const apse=back.sub(0,bevel);
  lancet(apse,0,2.34,1.837,6.6);lancet(apse,0,-6.78,1.186,3.21,'wood',true);
  apse.box('wood',dark,0,-6.89,.537,2.862,.23,1.161);
}
function cupola(f,h,radius) {
  const p=[[.99,0],[1.045,.18],[.81,.298],[.911,.661],[.829,1.002],[.604,1.377],[.161,1.838],[.054,2.061]];
  f.lathe('roof',lead,0,0,p.map(([r,y])=>[r*radius,h+y*radius]),12);
  for(let j=0;j<8;j++) {
    const g=f.sub(0,0,j*PI/4);
    for(const [i,k] of [[2,4],[4,5],[5,6]])g.brace('metal',0x9b9877,0,.044,p[i][0]*radius,h+p[i][1]*radius,p[k][0]*radius,h+p[k][1]*radius,.045,13);
  }
  const y=h+2.1*radius;
  f.lathe('metal',gilt,0,0,[[.041,y-.21],[.155,y],[.052,y+.148],[.025,y+.693]],8);
  f.q('metal',gilt,[[0,y+.443,0],[.52,y+.494,.02],[.32,y+.593,.02],[0,y+.671,0]]);
}
// Nonsuch: transomed galleries around the former drawbridge site. Intended
// first reveal at the south edge of the open draw, not from above.
export function nonsuch(f,r) {
  const g=f.sub(0,41.5),gap=4.4,W=16.6,D=8.22,h=13.418,y0=5.462,col=0x9d653c;
  for(const k of [-1,1]) {
    g.box('wood',0x5f3824,k*(gap+W)/4,h/2,0,(W-gap)/2,h,D);
    g.box('wood',dark,k*5.37,-.26,0,6.234,.51,D+.382);
    g.box('wood',0x8a6140,k*(gap*.5+.118),1.633,0,.249,3.297,D+.219);
    const alley=g.sub(k*gap/2,0,-k*PI/2);
    for(let i=-2;i<=2;i++){
      alley.box('wood',col,i*1.94,1.66,.032,.186,3.27,.206,FB);
      if(i<2){
        alley.front('wood',0x8e5934,i*1.94+.965,1.136,.028,1.654,1.834);
        alley.front('silk',0x836044,i*1.94+.965,1.149,.044,1.286,1.475);
      }
    }
    lantern(alley,1.04*k,2.634,.147);
    g.box('wood',col,k*2.197,3.11,0,.416,.241,D+.5);
  }
  arch(g,r,gap,D,3.137,1.93,y0,.318,col,0xe7bd71,'wood',.19);
  g.box('wood',0x815035,0,(y0+h)/2,0,gap+.012,h-y0,D);
  const shell=0x814625,trim=0xd5a75b;
  for(const s of [-1,1]) {
    const face=g.sub(0,s*D/2,s>0?0:PI);
    for(const y of [.279,2.767,5.495,8.082,10.669,13.287]) {
      const length=y<5?3.861:12.41;
      for(const t of y<5?[-1,1]:[0]) {
        const x=t*4.26;
        face.box('wood',col,x,y,.156,length,.29,.329,FB);
        face.box('wood',trim,x,y+.107,.287,length+.131,.067,.146,FB);
      }
    }
    for(let j=-1;j<=1;j++)for(let level=0;level<5;level++) {
      if(level<2&&!j)continue;
      const x=j*4.19,Y=.34+2.592*level;
      const a=face.sub(x,.155);
      if(level===4 && s===1 && j) {
        a.front('paint',0xffedc7,0,Y+1.118,.035,2.189,2.192,signUV(14));
        for(const t of [-1,1])a.box('wood',trim,t*1.25,Y+1.178,.087,.134,2.293,.211,FB);
      } else {
        const projecting=level===2&&j===0;
        casement(a,r,0,Y+1.283,0,3.26,1.604,0xbb8e55,6,projecting?.447:.038);
        for(let i=-2;i<=2;i++)a.front('silk',trim,i*.649,Y+.192,.052,.59,.291);
      }
      for(const t of [-1,1]) {
        const u=t*1.94;
        a.box('wood',shell,u,Y+1.077,.088,.252,2.565,.188,FB);
        a.box('wood',trim,u,Y+1.109,.206,.108,2.074,.128,FB);
        for(const y of [.11,2.22])a.box('wood',trim,u,Y+y,.176,.314,.172,.309,FB);
      }
    }
    for(const t of [-1,1]) {
      face.box('wood',trim,t*2.21,1.638,.117,.203,2.934,.263,FB);
      face.box('wood',col,t*2.213,.225,.152,.342,.497,.391,FB);
      face.front('silk',trim,t*1.666,4.883,.151,.494,.704);
    }
    face.box('wood',trim,0,h+.094,.044,12.883,.262,.421,FB);
    for(let i=-13;i<=13;i++)face.box('wood',col,i*.417,h+.32,.03,.32,.36,.19);
    face.front('paint',0xf3d393,0,h+.273,.292,1.389,1.46,signUV(15));
    for(const k of [-1,1]) {
      const tower=g.sub(k*(W*.5-1.175),s*(D*.5-1.016));
      tower.box('wood',shell,0,7.253,0,2.361,14.54,2.385);
      for(const a of [tower.sub(0,s*1.193,s>0?0:PI),tower.sub(k*1.181,0,k*PI/2)]) {
        for(let i=0;i<5;i++) {
          const y=1.442+i*2.588;
          casement(a,r,0,y,.084,1.47,1.376,0xc59350,3,0,false);
          a.front('silk',trim,0,y+.963,.029,1.683,.345);
          a.box('wood',trim,0,y-1.186,.097,2.594,.143,.228,FB);
        }
        for(const t of [-1,1])a.box('wood',trim,t*1.027,7.27,.106,.147,14.52,.179,FB);
        a.front('silk',trim,0,13.68,.037,1.827,1.251);
      }
      tower.box('wood',trim,0,14.523,0,2.74,.284,2.731);
      cupola(tower,14.686,1.444);
    }
    const flank=g.sub(s*W/2,0,s*PI/2);
    for(let i=0;i<5;i++)casement(flank,r,0,1.456+2.591*i,.072,3.08,1.798,trim,4,.253);
    for(let i=0;i<4;i++)flank.box('wood',col,0,13.49+i*.462,0,4.855-i*.956,.53,.435);
  }
  roof(g.sub(0,0,PI/2),6.189,16.47,h-.44,1.86,lead);
}
export function gate(f,r) {
  const g=f.sub(0,115),w=12.783,gap=3.984,d=7.758,h=12.847;
  for(const k of [-1,1]) {
    g.box('stone',ashlar,k*(w+gap)/4,h/2,0,(w-gap)/2,h,d);
    const a=g.sub(k*gap/2,0,-k*PI/2);
    a.box('stone',pale,0,3.44,.032,d,.327,.37,FB);
    for(const u of [-1,1]) {
      a.box('stone',0x998975,u*3.43,1.74,.087,.431,3.512,.433,FB);
      lantern(a,u*2.36,2.64,.198);
    }
  }
  arch(g,r,gap,d,3.51,2.361,6.543,.468,ashlar,pale,'stone',.15);
  g.box('stone',ashlar,0,(6.54+h)/2,0,gap+.018,h-6.54,d);
  for(const s of [-1,1]) {
    const end=g.sub(0,d*.5*s,s>0?0:PI);
    for(const y of [6.597,11.433,12.674])end.box('stone',pale,0,y,.137,w+.173,.258,.456,FB);
    for(let j=-6;j<=6;j++) {
      end.box('stone',ashlar,j*.931,11.956,.355,.251,.873,.336,FB);
      if(j%2===0)end.box('stone',ashlar,j*.931,h+.365,0,1.026,.742,.691);
    }
    for(const u of [-1,1]) {
      const x=5.467*u;
      end.box('stone',pale,u*2.19,1.75,.147,.452,3.541,.461,FB);
      end.box('stone',ashlar,u*2.19,.29,.146,.682,.579,.66,FB);
      end.box('stone',pale,u*2.19,3.421,.148,.645,.364,.601,FB);
      const tower=g.sub(x,s*3.042);
      tower.lathe('stone',ashlar,0,0,[[1.353,-.17],[1.337,1.331],[1.135,1.664],[1.135,13.537],[1.386,13.946],[1.386,14.44]],8,1,true,PI/8);
      for(const y of [3.81,7.29,11.426,14.277])tower.lathe('stone',pale,0,0,[[1.316,y-.109],[1.336,y+.099]],8,1,false,PI/8);
      for(let j=0;j<4;j++)tower.sub(0,0,j*PI/2).box('stone',ashlar,0,14.734,1.052,.826,.606,.509);
      lancet(end,u*2.794,7.462,1.568,3.277);
    }
    end.box('stone',0xc19963,0,8.958,.128,2.115,2.877,.257);
    end.front('paint',0xf0d9b6,0,9.023,.263,1.883,2.461,signUV(15));
  }
  for(const s of [-1,1]) {
    const a=g.sub(s*w/2,0,s*PI/2);
    lancet(a,0,6.05,1.763,3.742);
    for(const j of [-1,1])a.box('stone',ashlar,j*1.115,h+.365,0,1.113,.742,.681);
  }
  patch(g,0,0,6.64,12.91);
}
