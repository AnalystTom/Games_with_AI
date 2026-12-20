// The two shores are stage scenery. Their skyline, not a modern street grid,
// is what is legible through the gaps in Bridge Row.
import * as T from 'three';
import {PI,choose,shade,dice} from './lostMesh.mjs';
import {roof,casement} from './lostHouses.mjs';
import {door,lantern,barrel,patch} from './lostMarket.mjs';
const timber=0x543c2a,slate=0x454c50,stone=0xbbb098;
const walls=[0xb79578,0xb9a087,0xd4c7b4,0xc9b894,0xd3b899,0xad8266,0xe9d4af,0x937865,0xe0cea8];
const tiles=[0x764634,0x8c593f,0x785646,0x794f3e,0x655447,0x634533,0x694535,0x545256];
const sailcloth=[0xc3ae86,0x995131,0xd9c79c,0xe6d7b4,0x9f643c];

function quayHouse(g,r,w,d,h,near,street=false) {
  const c=choose(r,walls),t=choose(r,tiles),rise=r(.35,.71)*w;
  const wood=r()<.69,wall=wood?'lime':'brick';
  g.box(wall,c,0,h/2,-d/2,w,h,d,31);
  g.q(wall,c,[[-w/2,h,0],[w/2,h,0],[0,h+rise,0]]);
  g.q(wall,c,[[-w/2,h,-d],[w/2,h,-d],[0,h+rise,-d]]);
  roof(g.sub(0,-d/2),w+.491,d+.62,h-.163,rise+.26,t);
  if(r()<.64) {
    const x=w*r(-.33,.33),z=-d*r(.22,.79),y=h+rise+r(-.9,1.298);
    g.box('brick',0x85583d,x,y-1.926,z,.829,3.852,1.109,31);
    if(near)g.box('brick',0x633d2b,x,y,z,1.048,.281,1.343,31);
  }
  if(!near) {
    for(const y of [.25,.63])g.front('glass',0x9a8b7e,0,h*y,.055,w*.644,h*.163);
    g.front('wood',timber,0,h*.453,.052,w,.18);
    g.front('wood',timber,0,h*.494,.073,.214,h*.926);
    return;
  }
  const floors=Math.max(2,Math.round(h/3.2));
  for(let j=0;j<floors;j++) {
    const b=h*j/floors,Y=b+h*.522/floors;
    if(wood)g.box('wood',timber,0,b+.13,.03,w,.178,.188,29);
    if(street) {
      if(j>0)casement(g,r,0,Y,.103,w*.577,1.5,timber,4,j===1?.422:0,false);
      else {
        door(g.sub(-1.414,.147),1.308,2.682,0x5e492f,true);
        casement(g,r,.967,Y,.127,w*.355,1.522,timber,3,.107);
        if(r()<.51)lantern(g,-.48,2.361,.21);
        if(r()<.45)barrel(g,1.137,.835,.933);
        patch(g,0,.04,w,2.05);
      }
    } else {
      for(const k of [-1,1]) {
        const x=w*.204*k;
        g.front('wood',0x352e2a,x,Y,.064,w*.295,1.583);
        g.front(r()<.21?'lit':'glass',0xb5a792,x,Y,.077,w*.266,1.359);
        g.front('wood',timber,x,Y,.094,.106,1.37);
      }
    }
  }
  g.front('wood',timber,0,h,.119,w,.217);
  g.front('glass',0xb3a296,0,h+.35*rise,.049,w*.218,rise*.383);
  for(const k of [-1,1]) {
    if(wood)g.front('wood',timber,k*(w/2-.174),h/2,.077,.223,h);
    if(street || wood)g.brace('wood',timber,.189,.3,k*(w/2+.163),h-.128,0,h+rise+.062,.162,13);
  }
  if(street) {
    g.box('wood',timber,0,h*.5,.106,.131,h,.165,13);
    for(const k of [-1,1])g.brace('wood',timber,.116,.142,k*(w/2-.18),3.217,k*w*.197,5.113,.14,13);
  }
}
function tower(g,r,h,w,spire=false,church=false) {
  g.box('stone',stone,0,h*.5,0,w,h,w,31);
  for(const y of [h*.74,h-.815,h-.304])g.box('stone',0xcebd9f,0,y,0,w+.347,.259,w+.347,31);
  for(let j=0;j<4;j++) {
    const a=g.sub(0,0,j*PI/2).sub(0,w/2);
    a.box('stone',stone,w*.463,h*.54,0,.824,h*1.081,.836,31);
    a.lathe('roof',slate,w*.463,0,[[.82,h*1.073],[0,h*1.138]],5);
    for(const k of [-1,1]) {
      a.front('wood',0x2e3430,k*.166*w,h*.858,.061,w*.229,h*.139);
      a.front('stone',0xbeb494,k*.166*w,h*.858,.083,.112,h*.14);
    }
    for(let k=0;k<5;k++)a.box('stone',stone,(k-2)*w/5,h+.22,0,w*.117,.622,.43,31);
  }
  if(spire) {
    g.lathe('roof',slate,0,0,[[w*.591,h-.241],[.154,h*1.778]],8);
    g.lathe('metal',0xc7a657,0,0,[[.129,h*1.77],[.334,h*1.794],[0,h*1.878]],6);
  }
  if(!church)return;
  const H=h*.617;
  g.box('stone',stone,0,H*.5,0,w*4.56,H,w*1.157,31);
  roof(g.sub(0,0,PI/2),w*1.249,w*4.637,H,w*.56,slate);
  for(const k of [-1,1]) {
    const a=g.sub(0,k*w*.58,k>0?0:PI);
    for(let j=-5;j<=5;j++) {
      if(Math.abs(j)<2)continue;
      a.front('glass',0x7a8280,j*w*.389,H*.682,.117,w*.241,H*.443);
      a.box('stone',0xc5b393,(j+.441)*w*.389,H*.514,.31,.814,H*1.028,.903,31);
    }
  }
}
function bank(f,r,s) {
  const town=f.sub(0,s*141,s<0?0:PI);
  town.box('stone',0x726558,0,-4.586,-336,1732,9.113,672,31);
  town.box('lime',0x826e55,0,-.139,-336,1732,.181,672,16);
  for(const k of [-1,1]) {
    for(let j=0;j<6;j++)quayHouse(town.sub(k*4.711,-(j+.5)*6.339,-k*PI/2),r,6.339,9.165,r(8.32,13.96),true,true);
    for(let j=0;j<3;j++)quayHouse(town.sub(k*(j*6.713+2.773),-38.8),r,6.709,8.733,r(9,14),true);
    for(let i=0;i<3;i++) {
      const edge=town.sub(k*(35.262+i*49.994),r(1.947,6.317));
      edge.box('stone',0x766b59,0,-5.1,-3.83,49.87,7.956,8.918,31);
      edge.box('wood',timber,0,-2.815,.87,49.96,.397,.412);
      for(let j=0;j<17;j++) edge.box('wood',timber,j*2.969-23.753,-5.053,1.14,.45,r(7.235,9.304),.422,31);
      for(let j=-1;j<=1;j++) {
        const a=edge.sub(j*14.92,r(5.67,11.36));
        a.box('wood',0x745b41,0,-6.428,-6,5.723,.395,13.131,31);
        for(const q of [-1,1])for(const z of [-8,0])a.box('wood',timber,q*2.66,-7.552,z,.454,4.163,.454,31);
        if(i===0&&j===0){
          a.box('wood',timber,0,-2.877,-4,.43,6.93,.48);
          a.brace('wood',timber,-4,.42,-.48,.572,5.372,3.98,.38);
          a.brace('wood',timber,-4,.326,0,-1.97,3.52,2.96,.303);
          a.box('wood',0x48311e,5.111,-.424,-4,.061,8.306,.061,15);
          a.box('wood',0x9c7041,5.111,-4.33,-4,1.222,1.116,1.08);
        }
      }
    }
    // More individual windows along the quay; silhouettes alone on the ridge.
    for(let row=0;row<3;row++) {
      const count=[30,28,27][row];
      let x=16;
      for(let i=0;i<count;i++) {
        const w=r(5.7,10.17),d=r(7.384,13.131),z=-row*16.91-r(-.153,4.341);
        if(i!==4||row>0)quayHouse(town.sub(k*(x+w/2),z),r,w,d,r(5.693,14.838)+row*3.12,row===0 && i<19);
        x+=w-.022;
      }
    }
    for(let j=0;j<36;j++) {
      const g=town.sub(k*(244+j*13.013),-8.61),h=r(7,15),width=r(12.96,15.61),rise=r(3,6);
      const c=choose(r,walls);
      g.box('brick',c,0,h/2,0,width,h,17.23,31);
      roof(g,width+.321,17.56,h,rise,choose(r,tiles));
      g.q('lime',c,[[-width/2,h,8.615],[width/2,h,8.615],[0,h+rise,8.615]]);
      for(const u of [-1,1])for(const y of [.33,.75])g.front('glass',0xa9967d,u*width*.218,h*y,8.64,width*.313,h*.19);
    }
  }
  // Perspective-compressed skyline. St Paul's lost its spire back in 1561.
  if(s<0) {
    tower(town.sub(-326,-238,-.127),r,62,21.6,false,true);
    tower(town.sub(25,-22),r,27,6.085,true,true);
    for(const [x,z,h] of [[-156,-62,34],[-254,-99,27],[-68,-98,24],[110,-54,25],[234,-44,28],[55,-168,38],[387,-32,34],[-473,-108,33]])
      tower(town.sub(x,z),r,h,6.68,r()<.56);
    const keep=town.sub(341,-58);
    keep.box('stone',stone,0,15,0,33,30,30);
    for(const x of [-15,15])for(const z of [-14,14])tower(keep.sub(x,z),r,34,5.381);
  } else {
    tower(town.sub(63,-28,.189),r,37,9.726,false,true);
    tower(town.sub(-145,-59),r,23,7.5,true,true);
    tower(town.sub(228,-85),r,27,6.915,true);
  }
}
function waterman(g,y,c,seated) {
  const u=seated?y:y+.591,coat=0x584035;
  if(!seated)for(const k of [-1,1])g.box('wood',coat,k*.097,y+.35,0,.14,.703,.16,31);
  else for(const k of [-1,1])g.box('wood',coat,k*.1,y+.108,.134,.151,.156,.372,31);
  g.lathe('lime',c,0,0,[[.201,u],[.211,u+.491],[.088,u+.601]],7,.736);
  g.lathe('lime',0xc2b499,0,0,[[.203,u+.521],[.079,u+.611]],7);
  g.lathe('lime',0xb78158,0,0,[[.085,u+.591],[.115,u+.821]],7);
  g.lathe('wood',0x352922,0,0,[[.171,u+.782],[.168,u+.817],[.122,u+.83],[.091,u+.922]],7);
  for(const k of [-1,1])g.sub(k*.192,0,PI/2).brace('lime',c,0,.092,0,u+.473,-.246,u+.201,.103);
}
function boat(g,r,L,sail,large=false) {
  const n=10,b=L*(large?.191:.143),H=L*(large?.133:.098),Y=-8.32;
  const hull=choose(r,[0x704329,0x594331,0x653520,0x403529,0x493525]);
  const keel=i=>L*(i/n-.5),beam=i=>b*Math.pow(Math.sin(PI*i/n),.595),height=i=>Y+H*(.66+.46*(2*i/n-1)**2);
  for(let i=0;i<n;i++) {
    const x=keel(i),X=keel(i+1),u=beam(i),U=beam(i+1),y=height(i),h=height(i+1);
    for(const k of [-1,1]) {
      g.q('wood',hull,[[x,Y,k*u*.54],[X,Y,k*U*.54],[X,h,k*U],[x,y,k*u]]);
      g.q('wood',large?0xb48247:0x90674c,[[x,y-.135,k*u],[X,h-.135,k*U],[X,h+.081,k*U],[x,y+.081,k*u]]);
    }
    g.q('wood',large?0x8e6138:0x443529,[[x,y-.006,-u],[X,h-.006,-U],[X,h-.006,U],[x,y-.006,u]]);
    if(!large && i%2===1)g.box('wood',0x987458,x,y+.022,0,.174,.104,u*1.976,31);
  }
  waterman(g.sub(-.2*L,0,PI/2),large?Y+H*.72+1.52:height(3)+.067,large?0x975933:0x4e5146,!large);
  if(!sail) {
    for(const k of [-1,1]) {
      const a=g.sub(-.155*L,k*b*.183,k*1.16);
      a.brace('wood',0x714835,0,.068,0,height(3)+.357,2.135,Y+.071,.073);
      a.brace('wood',0x997450,0,.133,2.01,Y+.101,2.477,Y-.066,.119);
    }
    if(L>7)waterman(g.sub(.193*L,0,-PI/2),height(7)+.071,0x894837,true);
    return;
  }
  const rise=L*(large?1.14:.936),c=choose(r,sailcloth),red=choose(r,[0x904330,0x765330,0xa55031]);
  const Y0=Y+H*.72;
  if(large) {
    g.box('wood',hull,-L*.227,Y0+.623,0,L*.26,1.61,1.38*b);
    g.box('wood',0x956738,-L*.227,Y0+1.437,0,L*.29,.159,1.48*b);
    for(let j=-2;j<=2;j++) for(const k of [-1,1])g.front('glass',0x74685b,j*.84-L*.227,Y0+.751,k*.694*b,.563,.665);
  }
  for(let j=0;j<(large?2:1);j++) {
    const h=rise*(j?.734:1),x=L*(j?.261:large?-.093:0);
    const a=g.sub(x,0,large?.646:-.216);
    a.lathe('wood',timber,0,0,[[.136,Y0],[.073,Y0+h]],6);
    for(const k of [-1,1]) {
      g.brace('wood',0x2b241b,0,.038,x,Y0+h*.819,k*.443*L,Y0+.31,.041,13);
      g.sub(x,0,k*PI/2).brace('wood',0x45301f,0,.029,0,Y0+h*.697,b*.89,Y0,.033,13);
    }
    a.q('lime',red,[[0,Y0+h-.505,0],[L*.174,Y0+h-.095,.27],[0,Y0+h,.04]]);
    if(large) {
      for(let q=0;q<2;q++) {
        const w=L*(j?.306:.433)*(q?.71:1),y=Y0+h*(q?.576:.204),t=Y0+h*(q?.817:.536);
        a.box('wood',0x62442b,0,t,0,w+.777,.113,.154,31);
        // The leech and foot of each sail are held out at the clews;
        // let the body belly in two directions rather than forming a box.
        const cloth=[];
        for(let i=0;i<=10;i++){
          const f=i/10-.5,full=Math.cos(f*PI),strip=[];
          for(let k=0;k<=4;k++){
            const v=k/4,luff=Math.sin(PI*v);
            strip.push([w*f*(1+.146*v-.057*luff),t+(y-t)*v+w*full*v*v*.084,.154+w*(.063*v+.081*luff+full*(.174*luff+.076*v))]);
          }
          cloth.push(strip);
        }
        for(let i=0;i<10;i++){
          const left=cloth[i],right=cloth[i+1],tint=i%2?.983:.93;
          for(let k=0;k<4;k++)a.q('lime',shade(c,tint*(1-k*.038)),[left[k+1],right[k+1],right[k],left[k]]);
          const edge=left[4],tip=right[4];
          a.q('lime',shade(c,.52),[edge,tip,[tip[0],tip[1]-.055,tip[2]],[edge[0],edge[1]-.055,edge[2]]]);
        }
        for(const s of [-1,1]){
          const ox=s*(w*.5+.37);
          a.brace('wood',0x31251c,.149,.036,ox,t,0,Y0+h-.241,.033,15);
          a.brace('wood',0x433022,.154,.049,ox,t,s*w*.57,y,.036,15);
        }
      }
    } else {
      a.brace('wood',timber,0,.054,-L*.47,Y0+h*.587,L*.226,Y0+h*.874,.083);
      a.q('lime',c,[[-L*.411,Y0+.328,.37],[.105*L,Y0+.381,.136],[.206*L,Y0+h*.851,.065],[-L*.44,Y0+h*.582,.037]],null,[.67,.83,1,1]);
      a.q('lime',shade(c,.82),[[L*.166,Y0+.437,.06],[.459*L,Y0+.422,.09],[.18,Y0+h*.914,.016]]);
    }
  }
}
export function riverside(work,r) {
  const f=work.frame();
  for(const s of [-1,1]) {bank(f,r,s);work.flush(s<0?'Queenhithe & Billingsgate':'Southwark');}
  // Bend the river in the distance. These staggered reaches also give a
  // continuous horizon from the three landings, rather than a cut-off shelf.
  const far=dice(16161);
  for(const k of [-1,1]) {
    const end=f.sub(693*k,0,-k*PI/2);
    for(let i=0;i<5;i++) {
      const a=end.sub((i-2)*128,-56*Math.abs(i-2));
      a.box('stone',0x8d836e,0,-3.33,-186,146,10.45,381,31);
      let at=-72;
      while(at<72){
        const w=far(5.41,10.05);quayHouse(a.sub(at+w/2,far(-2.8,1.7)),far,w,far(7.1,14.6),far(4.9,13.8),false);
        at+=w+far(.09,.95);
      }
      if(i%2===1||k>0&&i===2)tower(a.sub(far(-54,56),-46),far,far(19,27),far(5.2,7),i!==1);
      // Seen between the bridge piers: a broken skyline of spars and rigging.
      if(k>0&&i>0&&i<4)for(let n=0;n<6;n++){
        const berth=a.sub(n*21-55+far(-8,8),far(26,104),far(-.59,.51));
        const h=far(8,20),s=far(6,11),c=choose(far,sailcloth);
        berth.box('wood',0x513e32,0,-7.63,0,s*2,1.96,3.6,31);
        berth.box('wood',timber,0,(h-7)*.5,0,.283,h+7,.274);
        for(const j of [-1,1]){
          berth.brace('wood',timber,.1,.125,0,h-.85,j*s*.88,-6.81,.147);
          berth.box('wood',timber,0,j>0?h*.77:h*.396,0,j>0?s*.87:s*1.51,.22,.29,31);
        }
        if(far()<.49)berth.q('lime',c,[[-s*.717,.38*h,0],[s*.717,.38*h,0],[s*.44,.76*h,0],[-s*.44,.76*h,0]]);
      }
    }
  }
  work.flush('Distant reaches');
  const afloat=new T.Group(),craft=[];work.root.add(afloat);
  const near=(x,z,a,len,sail,large=false)=>{
    const vessel=new T.Group();work.root.add(vessel);
    boat(f.sub(0,0,a),r,len,sail,large);work.flush('Individual mooring',vessel);
    craft.push({vessel,x,z,phase:x*.044+z*.15,heave:large?.034:.076});
  };
  for(const k of [-1,1]) {
    for(const [x,z,a,len,sail] of [[28,-46,.54,8,0],[48,48,-.425,10,1],[39,12,.56,7,0],[94,-74,.34,15,1],[73,-18,.11,12,1],[117,28,-.523,9,1],[38,91,.726,6,0],[169,71,.01,11,1],[74,89,-.318,7,0],[174,-95,.221,12,1],[60,-103,.39,8,0],[22,63,.637,6.2,0]])
      if(k>0&&(x===39||x===48||x===73||x===117)){
        work.flush('Wherries & lighters',afloat);near(x,z,a,len,!!sail);
      }else boat(f.sub(x*k,z*k,a*k),r,len,!!sail);
  }
  work.flush('Wherries & lighters',afloat);near(99,-27,.63,24,true,true);
  for(const [x,z,a,l] of [[157,-62,-.178,21],[196,-20,.215,25],[274,-77,-.19,31],[222,97,-.083,22]])boat(f.sub(x,z,a),r,l,true,true);
  work.flush('Square riggers',afloat);
  return time=>{
    for(const {vessel,x,z,phase:p,heave:a} of craft){
      vessel.position.set(x+.41*Math.sin(.33*time+p),a*Math.sin(1.4*time+p),z+.33*Math.cos(.31*time+p));
      vessel.rotation.set(a*.284*Math.cos(time*1.16+p),.049*Math.sin(.313*time+p),a*.144*Math.sin(1.27*time+p));
    }
    afloat.position.y=.061*Math.sin(time*1.314)+.024*Math.sin(time*2.189);
    afloat.position.x=.267*Math.sin(time*.321);
    afloat.position.z=.158*Math.sin(time*.521);
  };
}
