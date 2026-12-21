// III. The Laurel Temple. The columns have actual concave flutes and entasis;
// the alternating metopes, triglyphs, guttae and rows of pan tiles turn the corners.
const pentelic=mat(K.porcelain,0xeedec2),ivory=mat(K.stone,0xe5d6b9),sunStone=mat(K.porcelain,0xf4e9d6),
      ecru=mat(K.stone,0xc7b99e),ionian=mat(K.lacquer,0x275278),oxblood=mat(K.lacquer,0x9d3b22),
      redClay=mat(K.tile,0xa54c32),ochreTile=mat(K.tile,0xbc5f38),bluePigment=mat(K.solid,0x123955);
function doricShaft(p,h,r,complete=true,broken=false){
 frame(p,0,1,()=>{
  const n=20,d=h*(complete?.844:1),ringN=8;
  // Each channel ends in a separate arris rather than smoothing across it.
  for(let j=0;j<n;j++){
    grid(4,ringN,(u,v)=>{
      let a=(u+j)*TAU/n,t=v*(complete?1:.46),radius=r*(1-.18*t+.051*sin(t*PI))*(1-.055*sin(PI*u));
      const y=d*v+(broken?.117*(.5+cos(a+1.5)*.45+.4*sin(7*a))*v**6:0);
      V(polar(a,radius,y),pentelic,.895+.064*cos(2*PI*u)+.026*sin(5.3*v),u,v);
    });
  }
  if(!complete){
    if(broken)for(let j=0;j<n;j++){
      let edge=a=>polar(a,r*.93,d+.117*(.5+cos(a+1.5)*.45+.4*sin(7*a)));
      tri(edge(j*TAU/n),edge((j+1)*TAU/n),[.013,d+.03,-.021],ivory);
    }
    else post(0,d-.021,0,r*.912,.024,ecru,22);
    return;
  }
  for(let k=1;k<=3;k++)ring([0,d*k/4,0],r*(1-.18*k/4+.021),.0036,shade(ecru,.787),36);
  turned([0,d-.013,0],[[0,.827*r],[.027,.927*r],[.043,.873*r],[.077,.876*r],[.105,.962*r],[.152,1.163*r],[.197,1.273*r],[.221,1.296*r]],ivory,28);
  for(let k=0;k<3;k++)ring([0,d+.042+.018*k,0],r*(.92+.03*k),.009,pentelic,24);
  plinth(0,0,2.443*r,2.443*r,[[d+.19,.056,.008,sunStone],[d+.246,h-d-.236,.027,pentelic]]);
 });
}
function meander(w,h,n,m){
 const a=w/n;
 for(let i=0;i<n;i++){
   const x0=-w*.5+a*i,at=(x,y)=>[x0+x*a,y*h,0];
   let path=[at(0,.06),at(.81,.06),at(.81,.741),at(.413,.741),at(.413,.464),at(.63,.464)];
   let path2=[at(.202,.352),at(.202,.988),at(1.204,.988)];
   for(let ps of [path,path2])for(let j=1;j<ps.length;j++)beam(ps[j-1],ps[j],.009,.012,m);
 }
}
function doricBand(n,pitch){
 const w=(n-1)*pitch+.419;
 plinth(0,0,w,.397,[[0,.204,0,ivory],[.204,.04,.038,pentelic],[.244,.044,.027,oxblood],[.288,.244,0,ecru],[.532,.055,.041,ionian],[.587,.042,.081,pentelic],[.629,.077,.128,sunStone]]);
 for(let j=0;j<=2*(n-1);j++){
   let x=(j+1-n)*pitch*.5;
   box([x,.391,.193],[.146,.257,.041],bluePigment);
   for(let dx of [-.056,0,.056])box([x+dx,.406,.222],[.029,.207,.026],ionian);
   box([x,.191,.212],[.156,.023,.047],ionian);
   for(let k=-2;k<=2;k++)post(x+k*.031,.157,.219,.009,.026,gilded,5,.012);
   if(j<2*(n-1)){
     let pt=[x+.25*pitch,.414,.208];box(pt,[pitch*.5-.154,.219,.022],pentelic);
     rosette(offset(pt,0,0,.017),.076,j%2?9:5,j%2?gold:ivory,honey,0,.74);
   }
 }
 frame([0,.038,.207],0,1,()=>meander(w-.168,.073,n*3,ionian));
}
function crest(p,s){
 frame(p,0,s,()=>{
  box([0,.037,0],[.29,.06,.127],ivory);
  for(let j=-5;j<=5;j++){
    let a=PI/2+.221*j,r=.194+.133*cos(j*.301);
    let q=[cos(a)*r,.066+sin(a)*r,0];
    beam([0,.062,0],q,.024,.024,gold);ell(q,[.019,.024,.021],gilded,5,4);
  }
  for(let s of both)ring([.069*s,.101,0],.069,.017,gilded,15,Z);
  discZ([0,.087,.01],.044,oxblood);
 });
}
function laurel(p,s){
 frame(p,0,[s,1,1],()=>{
   const at=t=>[.153+1.292*t,.069+.187*sin(PI*t*.911),.041];
   const vine=Array.from({length:20},(_,j)=>at(j/19));pipe(vine,[.014,.004],gold,5);
   for(let k=0;k<12;k++)for(let j of both){
     let t=(k+.31)/12,root=at(t),l=lerp(.141,.074,t),tip=offset(root,.097,l*j+.046*cos(t*3.01),.008);
     const mid=mix(root,tip,.5),a=offset(mid,-.029,.013*j),b=offset(mid,.029,-.013*j);
     tri(root,a,tip,gilded);tri(root,b,tip,gold);
   }
 });
}
function pediment(w,height){
 const r=w*.5;
 tri([-r,0,0],[0,height,0],[r,0,0],ionian);
 for(let s of both){
   let a=[s*r,0,.009],b=[0,height,.009];
   quad(a,b,offset(b,0,0,-.27),offset(a,0,0,-.27),redClay);
   beam(a,b,.227,.102,ivory);beam(offset(a,0,.072,.03),offset(b,0,.072,.03),.261,.037,gold);
   beam(offset(a,0,.114,.04),offset(b,0,.114,.04),.264,.058,sunStone);
   beam(offset(a,0,-.055,.01),offset(b,0,-.055,.01),.053,.029,oxblood);
   for(let i=0;i<13;i++){
     let f=(i+.42)/13,q=offset(mix(a,b,f),0,-.104,.047);
     box(q,[.072,.072,.071],pentelic);
   }
   laurel([s*.132,.014,.028],s);crest([s*(r-.094),.155,0],.72);
 }
 const c=[0,.339,.04];
 rosette(c,.339,16,gilded,gold,PI/2,.691);discZ(offset(c,0,0,.036),.19,honey,.022);ring(offset(c,0,0,.069),.166,.018,gilded,25,Z);
 ell(offset(c,0,0,.052),[.152,.151,.043],gilded,20,9);crest([0,height+.078,.009],1.081);
}
function greekRoof(w,d,h){
 const x=w*.5,z=d*.5;
 for(let s of both){
  frame([0,0,s*(z-.026)],s>0?0:PI,1,()=>pediment(w,h));
  const edge=(v,t)=>[s*(x+.04)*t,h*(1.-t)+.085,v*d-z];
  quad(edge(0,0),edge(1,0),edge(1,1),edge(0,1),redClay);
  beam(edge(0,1),edge(1,1),.158,.153,pentelic);
  const n=36;
  for(let i=0;i<n;i++){
    let a=(i+.21)/n,b=(i+1.16)/n,u=shade(ochreTile,R(.857,1.12));
    for(let j=0;j<8;j++){
      let left=j/8,right=(j+1)/8;
      quad(offset(edge(a,left),0,.02),offset(edge(b,left),0,.02),offset(edge(b,right),0,.048),offset(edge(a,right),0,.048),shade(redClay,R(.818,1.136)));
      beam(offset(edge(a,right),0,.037),offset(edge(b,right),0,.037),.027,.023,u);
    }
    cylinder(offset(edge(a,0),0,.044),offset(edge(a,1.009),0,.053),.033,.046,u,7);
    let p=offset(edge(a,1.014),0,.118);
    ell(p,[.052,.081,.051],i%4?pentelic:gilded,7,5);
  }
 }
 cylinder([0,h+.137,-z],[0,h+.137,z],.091,.091,redClay,12);
 for(let i=0;i<=15;i++)ring([0,h+.137,d*(i/15-.5)],.094,.019,ochreTile,13,Z);
}
function temple(p,yaw=0){
 const px=.676,pz=.62,x=2.5*px,z=3*pz,H=1.96;
 reserve(p[0],p[2],2.261,2.374,yaw,true);
 frame(p,yaw,1,()=>{
   courses(0,0,4.379,4.724,-1.244,1.066,5,ecru,.78);
   plinth(0,0,3.921,4.274,[[-.268,.159,.291,ecru],[-.109,.117,.239,ivory],[.008,.106,.115,pentelic],[.114,.113,.079,ivory],[.227,.073,0,pentelic]]);
   frame([0,.3,0],0,1,()=>{
    // Inner room. Bronze double doors recessed behind the outer colonnade.
    plinth(0,-.17,2.196,2.402,[[0,.213,.046,ecru],[.213,1.52,0,pentelic],[1.733,.241,.071,ivory]]);
    box([0,.811,1.059],[.931,1.622,.115],bluePigment);
    for(let s of both){
     box([.509*s,.806,1.068],[.132,1.613,.182],ivory);
     box([.25*s,.819,1.12],[.449,1.588,.071],bronze);
     for(let y of [.297,.772,1.256]){
       box([.247*s,y,1.165],[.387,.442,.054],inkwood);
       box([.247*s,y,1.196],[.344,.4,.037],bronze);
       rosette([.247*s,y,1.221],.124,8,gold,gilded,0,.84);
     }
     ring([.087*s,.784,1.259],.044,.012,gold,12,Z);
    }
    box([0,1.643,1.069],[1.363,.111,.286],gold);
    for(let i=0;i<6;i++)for(let j=0;j<7;j++)if(!i||i===5||!j||j===6){
       doricShaft([-x+px*i,0,-z+pz*j],H,.168);
    }
    for(let j=0;j<4;j++){
       const a=j*halfPI,r=j%2?x:z;
       frame([sin(a)*r,H,cos(a)*r],a,1,()=>doricBand(j%2?7:6,j%2?pz:px));
    }
    box([0,H+.329,0],[3.538,.62,3.806],ecru);
    greekRoofFrame();
    function greekRoofFrame(){frame([0,H+.704,0],0,1,()=>greekRoof(4.204,4.453,.862))}
    for(let s of both)brazier([s*.828,.0,1.501],.779);
   });
 });
}
function amphora(p,s,dir=0){
 frame(p,dir,s,()=>{
   turned(O,[[0,.112],[.043,.124],[.071,.071],[.133,.089],[.303,.197],[.487,.248],[.562,.235],[.613,.19],[.687,.105],[.821,.102],[.826,.147],[.876,.148],[.891,.106],[.708,.095]],redClay,21);
   post(0,.699,0,.097,.012,ebony);ring([0,.859,0],.146,.022,ebony,28);
   for(let [y,r] of [[.137,.092],[.31,.205],[.527,.248],[.606,.207],[.688,.106]])ring([0,y,0],r,.016,ebony,25);
   for(let j=0;j<14;j++)frame(polar(j*TAU/14,.235,.434),halfPI-j*TAU/14,1,()=>rosette(O,.054,5,ebony,gold,0,.81));
   for(let s of both)pipe([[.097*s,.751,0],[.242*s,.769,0],[.303*s,.666,0],[.213*s,.573,0]],.029,inkwood,7,10);
 });
}
function fallenColumn(x,z,scale,turn){
 const root=ground(x,z,.064);reserve(x,z,.722*scale,.335*scale,turn,true);
 frame(root,turn,scale,()=>{
   basis([-.533,.134,0],UP,X,Z,()=>doricShaft(O,1.17,.233,false,true));
   box([.669,.184,.028],[.175,.577,.542],ivory);
   cylinder([.486,.185,.028],[.623,.185,.028],.212,.304,ecru,18);
 });
}
function aegean(){
 const p=[-1.126,1.556,-.736];temple(p,-.096);
 // An irregular foundation, and a long descent past the sea cliffs.
 for(let [x,z,w,h,d] of [[-3.686,-1.651,.973,1.197,.881],[-4.067,-.059,1.073,1.461,1.061],[-3.806,1.227,.96,1.183,.871],[-3.392,1.751,.932,.929,.788],[-2.687,2.007,.938,1.133,.701],[-.038,1.947,.798,.977,.637],[.671,1.448,.746,1.101,.679],[1.46,.68,.793,.944,.781],[1.13,-1.667,.826,1.246,1.199],[-2.304,-2.692,.933,1.034,.681],[-.032,-2.615,1.305,1.174,.738]]){
  boulder([x,.472,z],w,h,d,pick(garden.rocks));
 }
 const route=[[-1.329,1.77,1.415],[-1.428,1.629,1.822],[-1.424,1.174,2.356],[-1.084,.804,2.81],[-.515,.451,3.095],[.316,.228,3.137],[.904,.097,3.231]];
 stairs(route,21,.947);
 // The low landing angles out over the bright water.
 for(let j=0;j<6;j++)tread([1.057+.226*j,.138-.012*j,3.23-.028*j],1.693,.93-j*.052,.262,.318,pick([0xd3bf9a,0xeadfc7,0xc3af84]));
 reserve(1.59,3.13,.863,.487,0,true);
 cypress(-4.079,-1.499,4.526,.478,-.042);cypress(-4.779,-1.162,3.533,.452,-.023);cypress(-4.503,-.329,2.667,.347,.033);
 cypress(1.934,-1.491,3.827,.443,.029);cypress(2.411,-1.92,2.855,.317,.024);
 oldOlive(3.828,-.148,1.041,-.112);
 // Detached votive columns on the small headland, one fractured across a drum.
 for(let [x,z,h,whole] of [[2.011,.364,1.643,false],[2.791,.574,.876,false],[2.512,-.404,2.245,true]]){
   let top=islandHeight(x,z)+.091;reserve(x,z,.355);
   plinth(x,z,.479,.495,[[top-.335,.288,.075,ecru],[top-.047,.089,.026,pentelic]]);
   doricShaft([x,top+.042,z],h,.206,whole,!whole);
 }
 fallenColumn(3.913,1.337,.926,.259);
 for(let a of [[[-2.208,1.863,1.246],.731,.91],[[-2.514,1.859,1.185],.542,.03],[[1.268,.132,3.399],.627,.22],[[1.58,.124,3.22],.453,-.41]])amphora(...a);
 rockery([[-4.777,.322,.883,.725],[-4.278,1.777,.722,.608],[-3.706,2.136,.648,.452],[-2.395,2.661,.708,.411],[-.326,2.024,.487,.368],[.721,2.336,.487,.339],[1.414,1.973,.712,.677],[1.952,1.108,.498,.437],[3.131,1.417,.439,.319],[4.418,1.568,.703,.493],[5.118,.798,.544,.452],[5.097,-1.123,.727,.789],[2.963,-1.976,.585,.522]],
 [[-4.851,-.36,.832,.621,K.needle],[-4.611,1.018,.571,.426],[-3.696,1.56,.567,.394],[-2.458,2.299,.539,.417],[-.193,2.244,.423,.38],[1.423,1.129,.712,.51],[3.446,1.197,.538,.444],[4.789,.537,.936,.648],[4.949,-.73,.733,.558],[3.23,-1.551,.896,.619],[1.457,-1.575,.863,.438]]);
 for(let [x,z,r,h] of [[-3.433,1.783,.739,1.189],[-2.571,2.158,.611,.878],[-4.177,1.308,.651,1.094],[-.338,2.124,.481,.729],[.284,1.778,.732,.971],[2.727,1.094,.458,.868],[4.507,1.35,.569,.516],[4.863,.231,.644,.846],[3.422,-.87,.648,.783]])bouquet(x,z,r,hotFlowers,h);
 for(let j=0;j<9;j++){
   const x=-3.23+j*.162;trail([[x,1.856,1.227],[x+.101,1.573,1.72],[x-.114,1.126,2.365],[x+.144,.43,2.555+R(-.24,.17)]],.146,hotFlowers,.755,.047);
 }
 for(let j=0;j<4;j++)trail([[2.15,.717,1.019],[2.18,1.187,.681],[2.026,1.694,.573],[1.947,2.261,.597]],.103,hotFlowers,.688,.056);
 for(let [x,z] of [[-4.526,1.669],[-1.773,2.685],[.839,2.377],[1.64,1.356],[3.671,1.803],[4.99,1.111]]){
   for(let j=0;j<6;j++)flowerSpray(ground(x+R(-.246,.29),z+R(-.17,.19),.06),pick([0xff4126,0xf83019,0xffb834,0xffe997]));
 }
 eff((dot,t,age,seeds)=>{
   if(age>8.291)return;
   for(let j=0;j<177;j++){
     let [x,y,z,w,a,f]=seeds[j],s=age-f*2.15;
     if(s<0||s>5.86)continue;let u=j+s*1.012,r=.29+s*(.26+.43*f);
     dot(-1.106+r*cos(u),2.429+s*.634+sin(a+s*2.74)*.343,1.35+r*sin(u),.114*w,smooth(0,.27,s)*smooth(5.86,3.773,s),2,j%3?0xffe68f:0xffffff,a+s*2.781);
   }
 });
}
