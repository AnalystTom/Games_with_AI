import {choose,shade,PI} from './lostMesh.mjs';
import {signUV} from './lostSigns.mjs';

const black=0x211a14,iron=0x332e29,oak=0x735037,brass=0xc39854;
const linen=[0x923f30,0x2e5560,0xb17d34,0x6b783f,0xe2cca2,0x794138,0x644259,0x436453];
const pots=[0x526244,0x9d4c2b,0xc79162,0xa67441,0x3a564d,0xb49664,0x715132];
const FB=61;
export function patch(f,x,z,w,d,c=0x0e0905,id='shade',y=.016) {
  f.q(id,c,[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]]);
}
export function barrel(f,x,z,s=1,y=0,open=false) {
  const c=0x9a6943;
  if(y===0)patch(f,x,z,1.32*s,1.18*s);
  f.lathe('wood',c,x,z,[[.265*s,y],[.327*s,y+.46*s],[.26*s,y+.89*s]],11,1,false);
  f.lathe('wood',open?black:0x795236,x,z,[[.23*s,y+.85*s],[.26*s,y+.885*s]],11);
  for(const h of [.06,.29,.65,.83]) {
    const radius=(.34-Math.abs(h-.46)*.134)*s;
    f.lathe('metal',iron,x,z,[[radius,y+h*s],[radius,y+(h+.044)*s]],11,1,false);
  }
  for(let i=0;i<11;i++) {
    const a=i*PI*2/11,b=(i+.09)*PI*2/11;
    const p=(a,d,h)=>[x+s*Math.sin(a)*d,y+s*h,z+s*Math.cos(a)*d];
    f.q('wood',0x583720,[p(a,.266,0),p(b,.266,0),p(b,.329,.46),p(a,.329,.46)]);
    f.q('wood',0x543724,[p(a,.329,.46),p(b,.329,.46),p(b,.262,.89),p(a,.262,.89)]);
  }
}
function pitcher(f,r,x,y,z,s,small=false) {
  const c=choose(r,pots),k=r(.7,1.22)*s;
  const profile=small?[[.087*s,y],[.108*s,y+.187*k],[.056*s,y+.26*k],[.056*s,y+.315*k]]:
    [[.08*s,y],[.15*s,y+.14*k],[.148*s,y+.226*k],[.071*s,y+.3*k],[.073*s,y+.365*k],[.087*s,y+.38*k]];
  f.lathe('metal',c,x,z,profile,small?6:8);
  if(!small){
    const g=f.sub(x,z,r(-.4,.4));
    g.brace('metal',c,0,.036*s,.07*s,y+.33*k,.222*s,y+.285*k,.033*s);
    g.brace('metal',c,0,.036*s,.222*s,y+.285*k,.136*s,y+.145*k,.033*s);
    f.lathe('wood',black,x,z,[[.057*s,y+.379*k],[.057*s,y+.381*k]],8);
  }
}
function basket(f,r,x,y,z,s) {
  const c=0xb28854,apple=choose(r,[0xaf4b27,0x859044,0xd8a339,0x836238]);
  f.lathe('wood',c,x,z,[[.18*s,y],[.25*s,y+.197*s]],9);
  for(const h of [.061,.158,.19])f.lathe('wood',0x875830,x,z,[[s*(.192+.32*h),y+s*h],[s*(.195+.32*h),y+s*(h+.018)]],9,1,false);
  for(let i=0;i<13;i++) {
    const a=i*2.4,dist=Math.sqrt(i)*.051*s,base=y+s*(.21+r(.01,.043))-dist*.21;
    f.lathe('lime',shade(apple,r(.78,1.4)),x+dist*Math.sin(a),z+dist*Math.cos(a),[[0,base-s*.06],[.061*s,base],[.036*s,base+s*.05]],5);
  }
}
function cloth(f,r,x,y,z,s) {
  const n=Math.floor(r(2,5));
  for(let i=0;i<n;i++) {
    const g=f.sub(x+r(-.03,.03),z,r(-.08,.08)),col=choose(r,linen);
    g.box(i%2?'silk':'lime',col,0,y+(.057+i*.104)*s,0,.54*s,.104*s,.39*s,31);
    g.front('lime',0xcfac62,-.15*s,y+(.062+i*.104)*s,.198*s,.029*s,.093*s);
  }
}
function device(f,r,x,h,i) {
  // A double-sided board beneath a wrought-iron scroll and a pair of links.
  const g=f.sub(x,0,PI/2),c=0xaa7432,wide=r(.78,1.05),high=wide*r(.98,1.15),mid=1.16;
  const t=Math.max(h+.11,high+2.55);
  g.box('metal',iron,-.87,t,0,1.76,.05,.057);
  g.brace('metal',iron,0,.038,-.11,t-.39,-.81,t,.045);
  g.box('metal',iron,-.15,t-.18,0,.058,.54,.092);
  g.disc('metal',brass,-1.76,t,.02,.061,9);
  for(let n=0;n<9;n++) {
    const p=k=>[-.75-.038*k+(.19-k*.011)*Math.cos(k*.61+1.59),t-.19+(.19-k*.011)*Math.sin(k*.61+1.59)];
    g.brace('metal',iron,0,.022,...p(n),...p(n+1),.024);
  }
  const y=t-.27-high/2;
  for(const dx of [-.31,.31])g.box('metal',iron,-mid+dx*wide,t-.14,0,.028,.33,.032);
  g.box('wood',0x55311b,-mid,y,0,wide+.06,high+.06,.082);
  for(const s of [-1,1]) {
    const a=g.sub(-mid,0,s>0?0:PI);
    a.front('paint',0xffffff,0,y,.043,wide,high,signUV(i));
    for(const k of [-1,1])a.box('wood',c,k*(wide*.5+.009),y,.044,.019,high+.04,.025,13);
  }
  if(i%3!==0){
    for(const k of [-1,1])g.brace('wood',c,0,.05,-mid+.46*wide*k,y-.5*high-.04,-mid,y-.5*high-.135,.045);
    g.lathe('metal',brass,-mid,0,[[.008,y-.5*high-.24],[.058,y-.5*high-.16],[.04,y-.5*high-.095]],6);
  }
}
export function lantern(f,x,y,z) {
  f.lamp(x,y,z+.42);
  const a=f.sub(x,z,PI/2);
  a.box('metal',iron,-.21,y+.4,0,.52,.035,.046);
  a.brace('metal',iron,0,.04,-.02,y+.1,-.32,y+.4,.04);
  a.box('metal',iron,-.42,y+.32,0,.022,.19,.022);
  a.lathe('metal',iron,-.42,0,[[.18,y+.14],[.045,y+.277]],6);
  a.lathe('metal',iron,-.42,0,[[.077,y-.22],[.16,y-.16],[.16,y-.14]],6);
  a.lathe('wick',0xf7cc72,-.42,0,[[.126,y-.14],[.147,y+.145]],6);
  for(let j=0;j<6;j++) a.box('metal',black,-.42+.139*Math.sin(j*PI/3),y,.139*Math.cos(j*PI/3),.019,.3,.019,15);
  f.front('glow',0xff9035,x,y,z+.6,1.73,1.73);
  a.front('glow',0xff9b37,-.42,y,.16,1.54,1.54);a.front('glow',0xff9b37,-.42,y,-.16,1.54,1.54);
  patch(f,x,z+.61,3.3,3.9,0xff8d35,'glow',.029);
}
function awning(f,r,w,h) {
  const color=choose(r,[0x995341,0x985a32,0x465e55,0x71723c,0x3a5a6a]);
  const n=2*Math.floor(w/.48)+1,step=w/n,d=r(.89,1.235),lip=h-r(.37,.64);
  for(let i=0;i<n;i++) {
    const l=-w/2+i*step,t=l+step,dy=.065+Math.sin(i*43)*.026,c=i%2?0xe9cf9b:color;
    f.q('lime',c,[[l,lip,d],[t,lip,d],[t,h,.1],[l,h,.1]],null,[.89,.91,.61,.64]);
    f.q('lime',c,[[l,lip-.1,d],[t,lip-.1,d],[t,lip,d],[l,lip,d]]);
    f.q('lime',c,[[l,lip-.1,d],[(l+t)/2,lip-.1-dy,d+.013],[t,lip-.1,d]]);
  }
  f.box('wood',oak,0,lip-.035,d-.056,w+.14,.06,.063);
  for(const k of [-1,1])f.sub(k*.48*w,0,PI/2).brace('wood',oak,0,.05,-.02,h-.8,-d,lip-.055,.05);
}
export function door(f,w,H,c,arch=false) {
  const h=Math.min(H-.2,2.17);
  f.front('wood',black,0,H/2,-.054,w+.035,H);
  for(let j=0;j<6;j++) f.box('wood',shade(c,.9+.16*Math.sin(233*j)),w*((j+.5)/6-.5),h*.5,-.018,w/6-.009,h-.037,.045,13);
  for(const s of [-1,1]) {
    f.box('wood',0x543b2b,s*w/2,h/2,.016,.135,h+.059,.19,FB);
    f.box('metal',iron,-w*.221,h*.5+s*.64,.021,w*.44,.063,.032,FB);
    f.disc('metal',iron,-w*.02,h*.5+s*.64,.039,.071,6);
  }
  f.disc('metal',brass,.23*w,1.03,.022,.066,10);f.box('metal',black,.226*w,1.02,.063,.044,.102,.074);
  f.box('wood',oak,0,h,.056,w+.13,.131,.21,FB);
  if(arch) for(const s of [-1,1])f.brace('wood',oak,.072,.154,s*(.5*w-.05),h-.34,s*.1,h,.102,FB);
  if(H>h+.15) f.front('glass',0xe0ccb9,0,(h+H)/2,-.01,w-.075,H-h-.1);
  f.box('stone',0x8f8475,0,.044,.105,w+.25,.085,.39,31);
}
export function shop(f,r,w,H,i,sign,lit) {
  const s=r()<.5?1:-1,dw=r(.94,1.14),doorX=s*(w/2-dw*.5-.19),sw=w-dw-.59;
  const x=-s*(dw+.16)*.5,stall=f.sub(x,0),colour=choose(r,[0x485947,0x995135,0x735438,0x454b45,0x63332b,0x2e5058]);
  const head=H-.34,sill=r(.79,.95),closed=r()<.17,awningHere=!closed&&r()<.36;
  f.front('wood',black,0,H*.49,-1.41,w,H*1.01);
  for(const k of [-1,1]) {
    f.box('wood',0x483426,k*(w*.5-.084),H*.5,0,.17,H,.25,FB);
    stall.box('wood',oak,k*(sw*.5+.048),head*.5,-.574,.15,head,1.39,31);
    stall.box('wood',colour,k*(sw*.5+.043),head*.5,.116,.151,head,.15,FB);
    stall.box('wood',0x996b44,k*(sw*.5+.043),sill+.07,.128,.196,.086,.188,FB);
    stall.box('stone',0x737063,k*(sw*.5+.043),.137,.116,.22,.27,.231,31);
    stall.brace('wood',oak,.07,.13,k*(sw*.5-.04),head-.32,k*(sw*.5-.4),head,.097);
  }
  door(f.sub(doorX,0),dw,head,colour,i%3!==1);
  f.box('wood',0x4e3423,0,(H+head)/2,-.035,w,H-head+.01,.34);
  f.box('wood',0x916c43,0,head,.131,w+.036,.077,.187,FB);
  stall.box('wood',0x49352b,0,sill*.5,-.058,sw,sill,.24,31);
  const n=Math.max(4,Math.ceil(sw/.36));
  for(let j=0;j<n;j++)stall.box('wood',shade(colour,.84+.12*Math.sin(j)),sw*((j+.5)/n-.5),sill*.5,.07,sw/n-.012,sill-.08,.049,13);
  stall.box('wood',oak,0,.135,.092,sw,.113,.066,FB);
  stall.box('wood',0x9b764f,0,sill,.044,sw+.19,.087,closed?.39:.96,31);
  if(closed) {
    stall.front(i%2?'glass':'lit',0xbca58d,0,(sill+head)/2,-.071,sw,head-sill);
    for(let j=1;j<5;j++)stall.box('wood',oak,sw*(j/5-.5),(sill+head)/2,.004,.065,head-sill,.13,FB);
    stall.box('wood',oak,0,head-.41,.029,sw,.095,.131,FB);
  } else {
    const type=i%4;
    if(i===1 || i===6 || i===13)stall.keeper(-sw*.159,-.465);
    // A shallow room behind the counter, with a return shelf and its own stock.
    const inside=stall.sub(0,-1.07,0,.56);
    inside.front('wood',0x3b2921,0,head/2,-.23,sw,head);
    for(let j=0;j<2;j++) {
      const y=sill+.27+j*.62;
      inside.box('wood',0x93613b,0,y,0,sw,.073,.41,49);
      for(let k=0;k<5;k++) {
        const u=sw*((k+.5)/5-.5);
        if(type===1 || type===3)inside.box('lime',choose(r,linen),u,y+.194,0,sw*.182,r(.19,.39),.34,29);
        else if(k!==2||j===1)pitcher(inside,r,u,y+.037,0,r(.64,1.2),true);
      }
    }
    if(i%3===0)inside.front('lit',0xffc486,0,sill+.51,.037,.33,.42);
    const count=Math.max(3,Math.floor(sw/.59));
    for(let k=0;k<count;k++) {
      const u=sw*((k+.5)/count-.5);
      if(type===1 || type===3)cloth(stall,r,u,sill+.05,.25,r(.73,1.07));
      else if(k===1 || (type===2&&k===2))basket(stall,r,u,sill+.048,.218,r(.91,1.18));
      else pitcher(stall,r,u,sill+.046,r(.14,.3),r(.75,1.32));
    }
    if(type===1 || type===3) {
      // A bolt of figured cloth spills over the shutter. Hems catch the light.
      const u=r(-sw*.2,sw*.2),W=r(.45,.85),b=r(.18,.46),c=choose(r,linen);
      for(let j=0;j<7;j++) {
        const l=u+W*(j/7-.5),t=l+W/7,z=.552+(j%2)*.038,Z=.552+((j+1)%2)*.038;
        stall.q('silk',c,[[l,b,z],[t,b,Z],[t,sill+.046,.532],[l,sill+.046,.532]],[j/7,0,(j+1)/7,0,(j+1)/7,1,j/7,1]);
        stall.q('lime',0xe5ba67,[[l,b+.024,z+.006],[t,b+.024,Z+.006],[t,b+.049,Z+.006],[l,b+.049,z+.006]]);
      }
    }
    for(const k of [-1,1]) stall.sub(k*(sw*.5-.22),0,PI/2).brace('wood',oak,0,.073,-.06,.29,-.45,sill-.06,.085);
    if(awningHere) awning(stall,r,sw+.1,head+.12);
    else if(r()<.66) {
      stall.box('wood',oak,0,head-.155,.39,sw+.07,.049,.054);
      for(const k of [-1,1])stall.box('wood',oak,sw*.48*k,head-.155,.217,.058,.058,.4);
      for(let j=0;j<3;j++) {
        const u=sw*(.27-j*.27),t=head-.151,b=t-r(.39,.76);
        if(type%2) {
          stall.front('silk',choose(r,linen),u,(t+b)/2,.437,.3,t-b);
          stall.front('lime',0xd7b980,u,b+.043,.44,.302,.028);
        } else {
          stall.lathe('wood',0xba9559,u,.41,[[.012,b+.065],[.012,t]],4,1,false);
          for(let k=-1;k<2;k++)stall.lathe('lime',choose(r,[0x8a8035,0x637039,0xaa652b]),u+.069*k,.4,[[.055,b+r(-.07,.07)],[.077,b+.097],[.011,b+.24]],5);
        }
      }
    }
  }
  if(sign)device(f,r,doorX,Math.max(3.27,H-.018),i);
  if(lit)lantern(f,-s*(w*.5-.21),2.23,.11);
  if(r()<.39)barrel(f,-s*(w*.5-.41),.43,r(.72,1.05),0,i%2===0);
  else if(r()<.29){const u=-s*(w*.5-.47);basket(f,r,u,0,.45,1.43);patch(f,u,.45,1.11,.96);}
  patch(stall,0,.21,sw*1.41,1.58);
}
