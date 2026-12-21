// The different canopies are modelled in silhouette as well as in colour:
// ancient spreading boughs, silver birches, fastigiate cypress and date palms.
const oliveInk=[0x747e46,0x658146,0x73874b,0x60793e,0x95aa69,0x9da973,0xaab073];
const darkLeaves=[0x294933,0x274b35,0x365d3c,0x37603b,0x4f723b];
const hotFlowers=[0xf01e69,0xcc1959,0xff5887,0xe91858,0xff3877];
const goldenReds=[0xf9591d,0xe83619,0xff7923,0xea2214,0xff9733];
const orchid=[0xc7245b,0xff5683,0xfe91a6,0xf84167,0xffcbbe];
function cluster(root,top,r,k,palette,flowers,fill=1,tilt=0){
 const warm=tint(pick(palette),R(.89,1.128)),n=ceil((6.11+r*6.8)*fill);
 const bend=offset(mix(root,top,.53),R(-.083,.083),-.108*r,R(-.073,.073));
 pipe([root,bend,top],[min(.076,r*.105),.016*r],bark,6,5);
 for(let i=0;i<n;i++){
   const a=i*2.4+top[1],f=pow((i+.5)/n,.63)*R(.84,1.12),y=sqrt(max(0,1.-f*f))*.423-f*.218+R(-.248,.19);
   const q=offset(top,r*f*cos(a),r*(y+f*tilt*cos(a)),r*f*sin(a)*.884),w=r*R(.292,.515),join=mix(bend,top,R(.17,1));
   pipe([join,offset(mix(join,q,.64),0,-.139*r),q],[.022*r+.004,.003],twig,4);
   const hue=blend(warm,pick(palette),rand());
   shoot(q,w,w*.87,k,hue,ceil((25+174*w)*fill),.21*y);
   if(flowers&&rand()>.18){
     const p=circle(q,w*.52,a,w*.43);let mat1=mat(K.flower,pick(flowers));
     for(let j=0;j<28;j++){
       const [u,v]=disk(),pt=offset(p,.86*w*u,w*R(-.37,.35),w*v*.82);
       folded(pt,j*2.4,R(.045,.132),R(.019,.048),R(-.19,1.31),j%2?mat1:mat(K.flower,pick(flowers)),R(.64,1.31),.214);
     }
   }
 }
}
function elderOak(x,z,s,yaw=0){
 const o=registerTree(x,z,4.38*s,2.96*s),root=mat(K.bark,0x5a3724);
 frame(o,yaw,s,()=>{
  const tr=[[0,-.32,0],[.034,.36,.07],[-.24,1.11,-.007],[-.191,1.65,-.084],[.21,2.13,.077],[.25,2.91,.002],[-.08,3.44,-.12],[.072,4.25,-.26]];
  gnarl(tr,.493,.071,root);roots(.493);
  const limbs=[
    [tr[2],[-.68,1.58,.2],[-1.35,1.72,.096],[-1.941,1.69,.125],[-2.47,2.09,.096]],
    [tr[3],[-.83,2.17,-.169],[-1.1,2.87,-.37],[-1.66,3.13,-.386]],
    [tr[3],[.28,1.94,.18],[.709,2.27,.32],[1.476,2.46,.34],[1.91,2.86,.172]],
    [tr[4],[-.169,2.52,.474],[-.77,2.76,.77],[-1.14,3.34,1.003]],
    [tr[4],[.62,2.56,-.274],[.94,3.38,-.454],[1.451,3.93,-.698]],
    [tr[3],[-.31,1.96,-.684],[-.51,2.2,-1.24],[-.99,2.78,-1.48]],
    [tr[5],[.49,3.226,.424],[.94,3.348,.628],[1.21,3.69,.804]],
    [tr[5],[-.42,3.12,.112],[-.852,3.66,-.014],[-1.34,3.77,.067]],
    [tr[4],[.48,2.58,-.84],[1.07,2.867,-1.113],[1.58,3.27,-1.58]]
  ];
  const cols=[0x435b26,0x406229,0x6a852f,0x577023,0x788d32,0x98a333];
  for(let [i,path] of limbs.entries()){
    gnarl(path,[.222,.187,.199,.13,.166,.147,.121,.127,.117][i],.036,root);
    const tip=path.at(-1),p=path.at(-2);
    cluster(p,tip,R(.705,.977),K.leaf,cols,null,.957);
    const pt=curve(path,.657),side=offset(pt,R(-.52,.36),R(.38,.89),R(-.69,.676));
    cluster(pt,side,R(.573,.878),K.leaf,cols,null,.89);
  }
  for(let [p,q,r] of [[limbs[0][2],[-1.504,2.11,.794],.669],[limbs[0][3],[-2.46,2.63,-.462],.722],[limbs[1][2],[-1.68,3.37,.551],.93],[tr[6],[-.527,4.09,.379],.913],[tr[6],[.345,4.248,.141],1.013],[tr[6],[-.437,4.18,-.81],.844],[limbs[2][2],[1.179,2.777,1.02],.629]])cluster(p,q,r,K.leaf,cols,null,.98);
  // Split bark at the foot and a hollow dark spot below the fork.
  for(let i=0;i<7;i++){
   let a=i*.897,s=R(.89,1.19);
   gnarl([polar(a,.771*s,-.04),polar(a+.11,.364,.38),offset(tr[2],.241*cos(a),0,.254*sin(a)),offset(tr[3],.139*cos(a),0,.172*sin(a))],.126,.023,shade(root,R(.71,1.147)));
  }
  ell([-.188,1.048,.293],[.093,.207,.031],shadowGap,8,7);
  // Strips of madder cloth tied to one of the low branches.
  for(let j=0;j<9;j++){
   let f=.196+.087*j,p=curve(limbs[0],f),l=R(.29,.69),hue=mat(K.linen,j%3?0xb12c18:0xe6bd93);
   ring(p,.071,.015,hue,11,X);
   grid(1,8,(u,v)=>V(offset(p,.057*(u-.5)+.16*v+.047*sin(v*6+j),-.026-v*l,.084+.034*cos(j+v*8)),hue,1,u,v,j));
  }
 });
}
function birch(x,z,h,lean=.38){
 let o=registerTree(x,z,h,h*.256),silver=mat(K.birch,0xefdcc4);
 frame(o,0,1,()=>{
  let a=R(0,TAU),width=.027*h;
  const at=v=>[lean*max(0,v)**1.365+width*.35*sin(v*7+a),h*v,.126*sin(v*3.75+a)];
  const pts=Array.from({length:12},(_,i)=>at((i-.12)/11));
  pipe(pts,v=>width*(.91-.86*v),silver,9,22,.024);
  for(let j=0;j<21;j++){
    const t=R(.04,.79),r=width*(.91-.86*t),side=R(0,6.283),l=R(.27,1.69),p=at(t);
    const q=(a,y)=>circle(p,r*1.015,side+a,y);
    quad(q(0,0),q(l,.015),q(l,.025),q(l*.38,R(.022,.063)),darkBark);
  }
  const col=[0x62792d,0x97b935,0x89a342,0xaabc55,0x86a744];
  for(let j=0;j<15;j++){
    const t=(j+.5)/15,f=.282+t*.702,p=at(f),a=j*2.39996,r=h*(.31-.243*t)*R(.86,1.017),q=circle(p,r,a,h*R(.04,.162)),mid=circle(p,r*.51,a+.057,.14*h);
    pipe([p,mid,q],[width*.241,.012],shade(silver,.824),5,7);
    cluster(mid,q,.091*h*(1.1-.22*t),K.leaf,col,null,.772);
    for(let j=0;j<4;j++){
      let a1=a+R(-1.7,1.7),l=R(.068,.143)*h;
      const first=circle(q,.052*h,a1,l*.57),end=circle(first,.089*h,a1,-l*1.05);
      pipe([q,first,offset(mix(first,end,.5),.13*cos(a1),.027,.117*sin(a1)),end],[.008,.002],twig,4,7);
      for(let k=0;k<11;k++)folded(mix(first,end,k/11),a1+k*2.65,R(.095,.175),.04,R(-.98,.18),mat(K.leaf,pick(col)));
    }
  }
 });
}
function cypress(x,z,h,r=.407,tilt=.021){
 const o=registerTree(x,z,h,r*1.48),root=mat(K.bark,0x402719);
 frame(o,0,1,()=>{
   cylinder([0,-.137,0],[h*tilt,.96*h,0],.095,.025,root,9);
   const hull=mat(K.evergreen,pick([0x1c4032,0x284535,0x2f5535,0x2c4825,0x315234]));
   const radius=t=>r*pow(sin(PI*pow(t,.74)),.46)*(1.12-.25*t);
   grid(12,21,(u,v)=>{
     let rad=radius(v)*(.756+.148*noise(u*9,v*11));
     V(offset(polar(TAU*u,rad,h*(.086+v*.907)),h*tilt*v),hull,R(.64,1.14),u,v,rand());
   });
   const count=ceil(39+48*h*r);
   for(let j=0;j<count;j++){
      let t=R(.034,.995),a=j*2.399,rr=radius(t),p=offset(polar(a,rr*R(.72,.962),h*(.106+t*.89)),h*tilt*t);
      let col=blend(hull,pick(darkLeaves),R(.2,1));col=mul(col,.849+.248*t);
      let m=mat(K.evergreen,tint(col,R(.73,1.27)));
      for(let b=0;b<13;b++){
        let u=a+R(-1.44,1.44),q=circle(p,rr*R(.01,.36),u,R(-.11,.147));
        folded(q,u,R(.097,.265)*clamp(.36*h,.59,1.04),R(.02,.069),R(.59,1.67),m,R(.68,1.41),.13);
      }
   }
 });
}
function oldOlive(x,z,s=1,yaw=0){
 const o=registerTree(x,z,s*3.54,s*2.111),m=mat(K.bark,0x83633f);
 frame(o,yaw,s,()=>{
  const tr=[[0,-.186,0],[-.227,.38,.013],[-.035,.85,-.064],[.286,1.27,.129],[.113,1.74,.037],[.663,2.26,-.25],[1.079,2.61,-.18]];
  gnarl(tr,.363,.044,m);roots(.356);
  gnarl([tr[0],[.256,.49,.065],[.303,.927,-.042],tr[4]],.246,.064,shade(m,.82));
  gnarl([tr[1],[-.557,.796,.06],[-.58,1.08,.03],[-.29,1.531,.17],tr[4]],.172,.046,m);
  for(let [i,path] of [
   [tr[3],[.84,1.627,.182],[1.43,1.645,.29],[1.812,1.972,.31]],
   [tr[4],[-.38,1.886,.187],[-.72,2.18,.02],[-1.32,2.221,-.246]],
   [tr[4],[-.13,2.21,.436],[.19,2.514,.581],[.21,2.88,.646]],
   [tr[3],[.55,1.79,-.433],[1.12,2.,-.79],[1.72,2.33,-.764]],
   [tr[4],[.01,2.131,-.35],[-.589,2.58,-.683],[-.519,2.891,-.698]],
   [tr[4],[.59,2.18,.09],[.907,2.698,-.06],[1.027,3.08,-.281]],
   [tr[4],[-.48,2.16,.13],[-.983,2.38,.609],[-1.385,2.66,.794]]
  ].entries()){
    gnarl(path,i<3?.139:.096,.032,m);
    cluster(path[2],path[3],R(.618,.842),K.evergreen,oliveInk,null,1.069);
    let t=curve(path,.71);cluster(t,offset(t,R(-.28,.47),R(.163,.581),R(-.461,.387)),R(.46,.67),K.evergreen,oliveInk,null,.91);
  }
  cluster(tr[5],[.07,3.194,-.11],.868,K.evergreen,oliveInk,null,1.024);
  for(let j=0;j<38;j++){
    let a=R(0,TAU),p=polar(a,R(.63,1.45),R(2.24,2.73));
    for(let k=0;k<4;k++)folded(p,k*1.5,.16,.025,.15,mat(K.evergreen,pick(oliveInk)));
    ell(offset(p,0,-.037),[.026,.043,.025],mat(K.flower,pick([0x46362a,0x70813a])),5,4);
  }
 });
}
function floweringTree(x,z,h,flowers=goldenReds,lean=1){
 const o=registerTree(x,z,h,h*.532);
 frame(o,0,[h*.28*lean,h*.28,h*.28],()=>{
  let tr=[[0,-.14,0],[.07,.56,.045],[-.108,1.153,.131],[-.39,1.705,.152],[-.53,2.33,-.084],[-.92,2.698,.027]];
  gnarl(tr,.237,.036);roots(.25);
  for(let i=0;i<15;i++){
    let f=i/14,a=2.399*i,r=R(1.01,1.695)*(1-.7*pow(f,3)),q=offset(polar(a,r,2.33+f*1.049+R(-.21,.24)),-.553),p=curve(tr,.441+.33*f),mid=offset(mix(p,q,.55),.17*cos(a),R(-.3,.074),.163*sin(a));
    gnarl([p,mid,q],R(.071,.115),.017,shade(bark,R(.751,.89)));
    cluster(mid,q,R(.481,.863),K.evergreen,grove,flowers,1.11);
  }
 });
}
function datePalm(x,z,h,spread=1,lean=.08,fan=false){
 const o=registerTree(x,z,h,1.27*spread);
 frame(o,0,1,()=>{
  const wood=mat(K.wood,0x98673a),trunk=mat(K.wood,0x895836),w=.038*h;
  const at=t=>[h*lean*(t*1.641-.641*t*t),h*t,.127*sin(t*4.1)];
  const n=ceil(6*h);
  for(let j=0;j<n;j++){
    let a=at(j/n-.012),b=at((j+1)/n),r=w*(1.03-.245*j/n+.31*exp(-j*.81));
    cylinder(a,b,r*.988,r,shade(trunk,R(.963,1.084)),10,false);
    cylinder(mix(a,b,.843),b,r*1.046,r*1.059,shade(wood,R(.91,1.161)),10,false);
    if(j%2===1)for(let k=0;k<5;k++){
      const angle=k*TAU/5+j*.53;
      tri(circle(a,r,angle),circle(b,r,angle+.659),circle(b,r*1.215,angle,.025),shade(wood,R(.71,1.22)));
    }
  }
  frame(at(1),0,spread,()=>{
    const palms=[0x2d6636,0x467438,0x577732,0x94a033,0x738737,0x5e8735];
    for(let j=0;j<26;j++){
      let a=j*2.39997,frac=(j+.5)/26,b=R(-.1,.117)+lerp(1.452,-.047,frac),l=R(1.33,1.778)*(.75+.259*sin(frac*PI));
      let drop=lerp(.211,1.117,frac)*l;
      const pt=t=>polar(a,t*l*cos(b),l*sin(b)*t+(.932*t-1.322*t*t)*drop);
      pipe([O,pt(.33),pt(.57),pt(.78),pt(1)],[.028,.002],mat(K.reeds,0x8c8b3b),5,9);
      const hue=mat(K.fan,tint(pick(palms),R(.86,1.16)*(1-frac*.25)));
      if(fan){
        for(let q=-9;q<=9;q++){
          let r=q/9,turn=a+r*1.43;
          folded(pt(.51),turn,.823*(1-.16*r*r),.073,b*.82-.16-r*.38,hue,R(.88,1.25),.234);
        }
      }else{
        for(let k=1;k<=25;k++)for(let s of both){
          let t=.176+k*.032,a0=a+s*(1.116-.33*t+R(-.116,.116)),len=l*(.06+.214*sin(pow(t,.844)*PI))*R(.84,1.17),p=pt(t);
          const slope=b*.58-.116-.749*t-.133*frac+R(-.16,.223);
          folded(p,a0,len,.032*R(.81,1.231),slope,hue,R(.85,1.286),R(.091,.281),t);
        }
      }
    }
    for(let j=0;j<5;j++){
      let a=2.4*j,p=polar(a,.294,-.228);pipe([O,p],.021,oak,4);
      for(let k=0;k<26;k++)ell(offset(p,R(-.086,.086),R(-.118,.173),R(-.085,.085)),[.026,.052,.026],mat(K.flower,pick([0xd5711a,0x9f3d12,0xf6a52d])),5,3);
    }
  });
 });
}
function papyrus(x,z,h,r=.3,count=18){
 for(let j=0;j<count;j++){
   const [a,b]=disk(),p=ground(x+r*a,z+r*b,-.11),m=mat(K.reeds,pick([0x819a37,0x587233,0x687b21,0x38622e,0x547723]));
   const v=offset(p,a*.17,h*(1.09-.48*a*a-.135*b*b)*R(.58,1.25),b*.126);
   cylinder(p,v,.017*h,.009*h,m,4,false);
   for(let i=0;i<6;i++)folded(p,2.39*i+j,h*R(.369,.78),.036,R(.663,1.266),m,1,.238);
   for(let i=0;i<25;i++)folded(v,i*2.4,h*R(.07,.209),h*.017,R(-.16,1.29),m,R(.89,1.35),.181);
 }
}
