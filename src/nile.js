// V. The Sun Barque. A Nile landing and its moving square-rigged river boat.
const nilotic=mat(K.stone,0xe4b375),silt=mat(K.stone,0xbc844c),nileSand=mat(K.stone,0xf0c78c),
      ochre=mat(K.stone,0x9d5f34),orpiment=mat(K.lacquer,0xf9bd36),carnelian=mat(K.lacquer,0xba361d),
      blueFrit=mat(K.lacquer,0x165284),greenFrit=mat(K.lacquer,0x198888),kohl=mat(K.solid,0x322826),blueNight=mat(K.wood,0x152e44);
function taper(w,d,h,r,m){
 const pts=(x,z,y)=>[[-x,y,-z],[x,y,-z],[x,y,z],[-x,y,z]];
 let a=pts(w*.5,d*.5,0),b=pts(w*.5-r,d*.5-r,h);
 for(let j=0;j<4;j++){let k=(j+1)%4;quad(a[j],a[k],b[k],b[j],m)}
 quad(...b,m);quad(...a,m);
}
function egyptianCornice(p,w,d,s=1){
 frame(p,0,1,()=>{
   plinth(0,0,w,d,[[0,.057*s,.017,silt],[.057*s,.052*s,.051,blueFrit],[.109*s,.029*s,.038,orpiment]]);
   const w0=w/2,d0=d/2;
   for(let k=0;k<4;k++){
    let a=k*halfPI,r=k%2?d0:w0,z=k%2?w0:d0;
    frame(O,a,1,()=>{
     let n=ceil(2*r/(.086*s));
     const point=(u,t)=>[(r+.116*s*t*t)*(u*2-1),s*(.136+t*.207),z+s*(.034+.091*t*t)];
     for(let j=0;j<n;j++){
       const m=[blueFrit,nilotic,carnelian,nilotic,greenFrit,nilotic][j%6];
       grid(1,5,(u,t)=>V(point((j+u)/n,t),m,1-.17*t,u,t));
     }
     beam(point(0,0),point(1,0),.058,.043,gold);
    });
   }
   plinth(0,0,w,d,[[.34*s,.036*s,.145*s,blueNight],[.376*s,.089*s,.158*s,nileSand]]);
 });
}
function sunWings(p,r,disc=true){
 frame(p,0,r,()=>{
  for(let s of both)frame(O,0,[s,1,1],()=>{
   const wing=(t,h)=>[.164+1.021*t,.022+.174*sin(.658*PI*t)+.046*t-h*(.226-.155*t*t),.019*h];
   for(let j=0;j<14;j++){
     const t=j/14,u=(j+1)/14;
     quad(wing(t,0),wing(u,0),wing(u,.446),wing(t,.446),j%3?greenFrit:orpiment);
     let a=wing(t,.445),b=wing(u,.445),q=offset(wing(u,1.),.121*t,-.033),e=offset(wing(t,1.),.121*t,-.037);
     quad(a,b,q,e,j%3===0?carnelian:blueFrit);
     beam(a,e,.014,.014,gilded);beam(e,q,.012,.022,gold);
     beam(wing(t,0),wing(u,0),.024,.031,gold);
   }
  });
  if(disc){discZ([0,0,.034],.252,carnelian,.082,28);ring([0,0,.068],.241,.031,gilded,29,Z);ell([0,.003,.078],[.169,.173,.019],gilded,18,8)}
 });
}
function lifeKnot(p,r,m){
 frame(p,0,r,()=>{
    let pts=Array.from({length:23},(_,i)=>{let a=TAU*i/22;return [.17*sin(a)*(1+.35*cos(a)),.239+.247*cos(a),0]});
    pipe(pts,.038,m,5);box([0,-.057,0],[.567,.076,.044],m);box([0,-.28,0],[.083,.451,.05],m);
 });
}
function papyrusRelief(p,h,m){
 frame(p,0,h,()=>{
    box([0,.171,0],[.042,.374,.025],m);
    for(let j=-2;j<=2;j++){
      let t=j*.411,p=[.266*sin(t),.527+.097*cos(3.37*t),.004];
      tri([.026,.34,0],p,[-.026,.34,0],m);beam([0,.341,.002],p,.024,.039,m);
    }
    box([0,.324,.002],[.159,.046,.044],m);
 });
}
function carvedBand(h,w,p){
 frame(p,0,1,()=>{
   const hue=shade(ochre,.626);
   for(let j=0;j<2;j++)box([(j-.5)*w,h/2,0],[.012,h,.015],hue);
   const n=round(h/(w*1.136));
   for(let i=0;i<n;i++){
     let y=h*(i+.483)/n;
     if(i%4===0)lifeKnot([0,y,.018],w*.863,hue);
     else if(i%4===1){
        discZ([0,y+.217*w,.009],.167*w,hue,.019,9);
        for(let j=0;j<3;j++){
         let last;for(let k=0;k<=4;k++){
           let p=[w*(k/5-.4),y+w*(-.078-j*.135+.068*(k%2)),.012];
           if(last)beam(last,p,.015,.018,hue);last=p;
         }
        }
     }else if(i%4===2)papyrusRelief([0,y-.411*w,.005],w*1.427,hue);
     else{ring([0,y+.11*w,.004],w*.309,.012,hue,13,Z);discZ([0,y+.11*w,.007],w*.098,hue,.012,8);box([0,y-.296*w,.004],[w*.682,.014,.014],hue)}
   }
 });
}
function obelisk(x,z,y,h){
 const w=.134*h,top=w*.64,r=(w-top)*.5;
 frame([x,y,z],0,1,()=>{
   plinth(0,0,w,w,[[-.587,.407,w*.414,ochre],[-.18,.113,w*.32,nilotic],[-.067,.067,w*.234,gold]]);
   taper(w,w,h,r,shade(silt,1.097));
   for(let j=0;j<4;j++){
     const a=j*halfPI;
     frame(O,a,1,()=>{
       let axis=unit([0,h,-r]);
       basis([0,0,w*.5+.012],X,axis,cross(X,axis),()=>{
         for(let s of both)beam([s*.421*w,.143,0],[s*.417*top,h-.074,0],.013,.013,ochre);
         carvedBand(h*.69,.324*w,[0,.204,.011]);
         lifeKnot([0,h*.806,.019],.371*w,gold);
         sunWings([0,h*.914,.019],top*.322);
         discZ([0,h*.959,0],w*.114,orpiment,.013,16);
       });
     });
   }
   for(let i=0;i<4;i++)box([0,.046+i*.054,0],[w+.016,.044,w+.016],i%2?blueFrit:gilded);
   box([0,h-.016,0],[top+.032,.053,top+.032],gilded);
   frame([0,h,0],0,1,()=>taper(top+.016,top+.016,.736*w,(top+.016)*.5,gilded));
   garden.spire=world([0,h+.716*w,0]);
 });
}
function lotusColumn(p,h,s=1){
 frame(p,0,[s,h/2.41,s],()=>{
   turned(O,[[0,.43],[.128,.422],[.173,.336],[.207,.296],[.317,.273],[1.67,.227],[1.718,.231],[1.8,.211],[1.966,.227],[2.084,.275],[2.207,.413],[2.277,.457],[2.288,0]],nilotic,39,13,.055);
   for(let [y,r,m] of [[.217,.302,blueFrit],[.261,.29,orpiment],[.343,.283,greenFrit],[1.68,.26,carnelian],[1.731,.262,blueFrit],[1.79,.26,greenFrit],[1.846,.25,orpiment],[2.244,.454,carnelian]])post(0,y,0,r,.041,m,23);
   for(let j=0;j<16;j++){
     let a=j*TAU/16;
     frame(O,halfPI-a,1,()=>{
       const paint=[blueFrit,orpiment,greenFrit,carnelian][j%4];
       tri([-.061,.364,.278],[.061,.364,.278],[0,.777,.267],paint);
       quad([-.046,1.886,.229],[.046,1.886,.229],[.076,2.096,.287],[-.076,2.096,.287],paint);
       quad([-.072,2.099,.287],[.072,2.099,.287],[.099,2.224,.426],[-.099,2.224,.426],paint);
       if(j%4===1)carvedBand(.756,.221,[0,.847,.263]);
     });
   }
   ring([0,2.288,0],.461,.024,gilded,31);
   box([0,2.351,0],[.671,.131,.671],silt);
 });
}
function pylon(w,d,h,dir){
 const r=.201;
 taper(w,d,h,r,nilotic);
 for(let j=0;j<4;j++)frame(O,j*halfPI,1,()=>{
   const w0=j%2?d:w,D=j%2?w:d,yaxis=unit([0,h,-r]);
   basis([0,0,D*.5+.002],X,yaxis,cross(X,yaxis),()=>{
     // Fine ashlar joints and painted courses wrap the battered sides.
     for(let v=0;v<11;v++){
       let y=h*(v+.5)/11,width=w0-r*2*(v+.5)/11;
       box([0,y,0],[width-.045,.009,.008],shade(silt,.914));
       for(let i=-1;i<=1;i++){
         let x=(i+(v%2)*.5)*.523;
         if(abs(x)<width*.5-.099)box([x,y-h/22,.001],[.009,h/11,.008],silt);
       }
     }
     for(let s of both)pipe([[.5*s*(w0-.041),.033,.006],[s*((w0-.041)*.5-r),h+.023,.006]],.042,shade(nileSand,.906),8);
     for(let t of [.095,.203,.271,h-.129])box([0,t,.012],[w0-2*r*t/h-.05,.036,.021],t===.203?carnelian:blueFrit);
     if(j%2===0){
       for(let d of both)carvedBand(h-1.147,.149,[d*.495,.603,.016]);
       frame([0,1.459,.024],0,[dir,1,1],()=>{
         // Relief of a falcon, in the same pigment as the wall, with an inlaid sun.
         const inc=mat(K.stone,0xa96a32),lit=mat(K.stone,0xe8b476);
         discZ([.093,.492,.026],.163,carnelian,.023);ring([.093,.492,.041],.165,.017,paleGold,24,Z);
         const path=[[-.412,-.53],[-.303,-.223],[-.267,.069],[-.16,.207],[-.074,.363],[.167,.386],[.311,.287],[.393,.24],[.326,.159],[.205,.166],[.196,.008],[.151,-.186],[.038,-.355],[-.138,-.362],[-.289,-.529]];
         for(let i=0;i<path.length;i++){
          const a=[...path[i],.025],b=[...path[(i+1)%path.length],.025];
          tri(a,b,[-.117,-.113,.031],lit);beam(a,b,.024,.018,inc);
         }
         for(let j=0;j<6;j++){
           let x=-.249+j*.046;
           beam([x,.027,.046],[x-.112,-.357+.028*j,.046],.016,.019,j%2?inc:gold);
         }
         discZ([.166,.301,.057],.033,kohl,.017,8);box([-.057,-.549,.036],[.676,.043,.021],inc);
         for(let s of both)beam([-.021+s*.097,-.337,.044],[.043+s*.077,-.527,.044],.019,.034,inc);
       });
       sunWings([0,h-.496,.029],.484);
       for(let i=-3;i<=3;i++)papyrusRelief([i*.197,.288,.026],.396,i%2?greenFrit:blueFrit);
     }else if(w0>.67)carvedBand(h-1,.261,[0,.54,.013]);
   });
 });
 egyptianCornice([0,h,0],w-.288,d-.287,.866);
}
function sphinx(p,s){
 frame(p,0,s,()=>{
   plinth(0,0,.798,1.616,[[0,.109,.073,silt],[.108,.088,.017,nileSand],[.196,.069,.052,ochre],[.264,.045,.061,paleGold]]);
   const rock=mat(K.stone,0xca9354),shadeSand=mat(K.stone,0x96603b);
   ell([0,.526,-.192],[.34,.237,.628],rock,16,9);
   for(let d of both){
     ell([.231*d,.496,-.479],[.176,.211,.305],rock,11,8);
     ell([.241*d,.569,.186],[.143,.244,.221],rock,11,8);
     ell([.237*d,.407,.477],[.129,.117,.352],rock,11,7);
     for(let i=-1;i<=1;i++)ell([.233*d+.069*i,.392,.786],[.054,.071,.091],rock,6,4);
   }
   ell([0,.761,.201],[.283,.38,.247],rock,13,10);
   ell([0,1.081,.213],[.281,.319,.239],blueNight,16,11);
   for(let s of both){
     const at=(u,v)=>[s*(.132+u*(.171+.063*sin(PI*v))),.661+.613*v,.456-.127*u-.086*sin(v*PI)];
     for(let i=0;i<14;i++)quad(at(0,i/14),at(1,i/14),at(1,(i+1)/14),at(0,(i+1)/14),i%2?blueFrit:gold);
     tri(at(1,1),at(0,1),[0,1.382,.215],gold);
     tri(at(1,1),at(1,0),[s*.239,.943,.097],blueNight);
   }
   ell([0,1.067,.373],[.193,.253,.179],nilotic,16,11);
   for(let d of both){
     ell([.075*d,1.092,.539],[.044,.012,.009],shadeSand,8,4);
     pipe([[.019*d,1.127,.537],[.075*d,1.142,.531],[.15*d,1.116,.473]],.008,shadeSand,4,7);
   }
   ell([0,1.036,.545],[.029,.061,.027],rock,8,6);
   ell([0,.972,.539],[.052,.013,.013],shadeSand,9,5);post(0,.714,.498,.049,.204,gold,7,.037);
   for(let j=0;j<4;j++)ring([0,.742+.052*j,.498],.048,.005,bronze,8);
   ring([0,1.26,.249],.242,.032,gilded,19);ell([0,1.293,.494],[.041,.08,.031],gilded,8,6);
 });
}
function riverGate(){
 plinth(0,-.633,5.755,3.019,[[-.76,.528,.041,silt],[-.234,.136,.129,nilotic],[-.098,.099,.191,nileSand]]);
 // Colonnaded sanctuary seen through the doorway and around the outer pylons.
 plinth(0,-1.646,3.804,1.405,[[0,2.241,0,silt],[2.241,.193,.088,nilotic]]);
 egyptianCornice([0,2.407,-1.646],3.8,1.408,.691);
 box([0,1.081,-.922],[1.384,2.203,.162],blueNight);
 for(let s of both){
   for(let j=0;j<3;j++)lotusColumn([s*2.619,.018,-1.858+j*.972],2.393,.823);
   plinth(s*2.611,-.845,.661,2.782,[[2.415,.213,0,nilotic],[2.626,.046,.014,blueFrit],[2.672,.115,.065,silt]]);
   box([s*.266,.834,-.807],[.532,1.583,.105],oak);
   for(let j=0;j<5;j++)box([s*.266,.098+j*.372,-.731],[.511,.048,.058],gold);
   lifeKnot([s*.272,1.066,-.704],.48,gilded);
   frame([1.416*s,0,-.238],0,1,()=>pylon(1.877,1.174,2.69,s));
   const X=s*2.083;
   for(let y of [.201,1.728,2.492])box([X,y,.338-y*.061],[.161,.119,.476],bronze);
   post(X,.077,.573,.048,3.911,oak,9,.027);
   for(let h of [.17,1.802,2.376,3.77])post(X,h,.573,.057,.074,gold,8);
   finial([X,3.977,.573],.48,gilded);
   pennant([X,3.887,.594],.532,1.234,-1,mat(K.linen,s>0?0xa92217:0xd84c20),-.458,mat(K.linen,0xffcb5c));
 }
 // Door jambs, the winged disc lintel and its flared cavetto.
 for(let s of both){
   box([s*.546,.963,.027],[.253,1.926,.774],nileSand);
   carvedBand(1.524,.142,[s*.539,.169,.421]);
   for(let h of [.139,1.701])box([s*.546,h,.417],[.243,.057,.043],blueFrit);
 }
 box([0,1.932,-.014],[1.487,.337,.846],nilotic);sunWings([0,1.949,.463],.511);
 egyptianCornice([0,2.103,.036],1.511,.773,.769);
 for(let s of both){
   brazier([s*.406,.017,.606],.691);
   sphinx([s*1.317,0,1.295],.937);
   plinth(s*1.313,1.328,.919,1.739,[[-1.08,1.081,0,silt],[-.274,.237,.071,nilotic],[-.037,.071,.12,nileSand]]);
 }
 stoneRun([0,.021,.751],1.301,.968,2.706,14,nilotic,silt);
}
function nileVessel(){
 // Transverse yard, rope stays and a broad, wind-filled linen sail. Each strip
 // shares its curved surface with the woven coloured borders.
 const keel=mat(K.wood,0x663219),wood=mat(K.wood,0x9f5526),railM=mat(K.wood,0xc9833b);
 const hull=(u,h,s)=>[u*(1.202+h*.212),-.053+h*.289+.366*u**4,s*(.124+.191*h)*pow(max(0,1-u*u),.611)];
 for(let s of both){
   for(let i=0;i<4;i++){
     grid(26,1,(u,v)=>V(hull(u*2-1,(i+v)*.25,s),[keel,wood,blueFrit,gold][i]));
     pipe(Array.from({length:29},(_,j)=>hull(j/14-1,i*.25,s)),.009,keel,4);
   }
   pipe(Array.from({length:33},(_,j)=>hull(j/16-1,1,s)),.027,gilded,7);
   const p=hull(s,1,s);
   pipe([hull(s*.843,.951,s),p,offset(p,s*.061,.173),offset(p,-s*.021,.231)],[.081,.041],gold,7,8);
   ell(offset(p,-s*.018,.241),[.092,.059,.066],blueFrit,9,5);
   for(let k=0;k<4;k++){
    let x=-.815+k*.486;
    beam([x,.296,s*.196],[x-.393,.025,s*.564],.026,.023,keel);
    beam([x-.341,.064,s*.51],[x-.525,-.018,s*.623],.103,.025,wood);
   }
 }
 for(let i=0;i<25;i++){
    let a=(i+.02)/25,b=(i+.982)/25;
    quad(hull(a*2-1,.933,-1),hull(a*2-1,.933,1),hull(b*2-1,.933,1),hull(b*2-1,.933,-1),shade(railM,R(.84,1.202)));
 }
 post(-.066,.152,0,.042,1.911,wood,10,.023);post(-.066,2.031,0,.047,.094,gilded,8,.006);
 const sailPoint=(u,v)=>{
   const f=u*2-1,r=.65+.183*v;
   return [-.066+r*f+.067*sin(PI*v),.697+1.218*v-.142*(1.-f*f)*(1.-v)+f*.048,.053+.279*sin(v*PI)*(.89-.39*f*f)+f*.154];
 };
 for(let k of [0,1]){
   let a=sailPoint(-.063,k),b=sailPoint(1.063,k);cylinder(a,b,.024,.031,keel,6);
   for(let [p,dir] of [[a,-1],[b,1]]){
     pipe([p,[1.152*dir,.427,.032]],.009,shade(railM,1.268),4);
     pipe([p,[-.066,2.044,0]],.008,keel,4);
   }
 }
 for(let j=0;j<14;j++){
   const hue=mat(K.linen,j===0||j===13?0x99351d:tint(j%2?0xdbc796:0xcfb995,R(.942,1.079)));
   grid(2,13,(u,v)=>V(sailPoint((u+j)/14,v),hue,1,u,sin(v*PI)*.41,1.427));
 }
 for(let h of [.048,.097,.86,.916])grid(17,1,(u,v)=>{
    const t=h+.022*v;V(offset(sailPoint(u,t),0,0,.009),mat(K.linen,h===.048||h===.916?0xd73417:0x1d5067),1,u,sin(t*PI)*.41,1.427);
 });
 for(let j=0;j<2;j++){
    const path=Array.from({length:12},(_,i)=>sailPoint(j,i/11));pipe(path,.012,railM,4);
 }
 // A sun woven into the bellying cloth, using the same wind weights as the sail.
 const solar=(a,r,m)=>{
   const v=.506+.16*r*sin(a),u=.498+.143*r*cos(a);
   return V(offset(sailPoint(u,v),0,0,.018),m,1,u,sin(v*PI)*.41,1.427);
 };
 for(let j=0;j<24;j++){
   const a=j*TAU/24,b=(j+1)*TAU/24,m=mat(K.linen,0xb44017),m2=mat(K.linen,0xac6b21);
   batch.tri(solar(a,.632,m),solar(b,.632,m),solar(0,0,m));
   batch.tri(solar(a,.701,m2),solar(b,.701,m2),solar((a+b)*.5,j%2?.94:1.157,m2));
 }
 for(let i=0;i<4;i++)box([-.672,.31+i*.028,0],[.228,.033,.352],i%2?keel:railM);
 ell([-.679,.449,0],[.119,.113,.119],lamp,10,6);
}
function sunBarque(){
 const base=[.724,.957,-.497];
 reserve(.777,-1.118,3.182,1.667,0,true);reserve(.726,1.352,1.977,.997,0,true);reserve(.611,2.621,.885,1.131,0,true);
 frame(base,-.041,1,riverGate);
 obelisk(-2.537,.291,.961,4.218);reserve(-2.537,.291,.568,.541,0,true);
 datePalm(-3.905,-.994,3.293,1.141,-.172);datePalm(-4.607,.103,2.163,.814,-.212);
 datePalm(3.958,-.802,3.988,1.078,.188);datePalm(4.379,.229,2.366,.874,.191);
 datePalm(-3.401,-1.582,2.752,.839,.064,true);
 rockery([[-4.854,.481,.641,.449],[-3.89,1.089,.731,.436],[-2.66,1.064,.632,.388],[-1.82,1.364,.497,.284],[2.764,1.261,.511,.283],[3.714,1.855,.661,.407],[4.414,1.258,.716,.512],[5.049,.737,.533,.51],[-4.038,-2.015,.713,.485]],
 [[-4.577,.632,.627,.471,K.needle],[-3.875,.66,.704,.612],[-3.189,-.39,.729,.47],[-3.166,-1.372,1.057,.617],[3.588,.827,.742,.667],[4.334,.814,.617,.578],[4.774,-.877,.861,.682,K.needle]]);
 for(let [x,z,h,r,n] of [[-4.76,1.193,1.148,.493,22],[-3.714,1.261,.767,.451,19],[-2.961,1.272,.863,.427,15],[-1.722,1.54,.913,.381,17],[-.596,1.691,.724,.271,9],[2.416,1.591,.574,.291,12],[3.141,1.693,.95,.419,16],[4.154,1.623,1.032,.54,22],[4.871,.776,1.464,.527,17],[4.913,-.658,.736,.418,18],[-5.082,-.535,1.15,.44,18]])papyrus(x,z,h,r,n);
 for(let j=0;j<12;j++){
   let x=2.799+R(.05,1.957),z=R(1.12,1.973);fern(ground(x,z),R(.276,.62),true);
 }
 garden.crossing=0;garden.sailing=0;
 const boat=mobile('barque',nileVessel,[-4.014,.018,2.914],(m,dt,t,since)=>{
   const a=garden.sailing?1:-1;garden.crossing=clamp(garden.crossing+a*dt/7.76);
   const u=ease(garden.crossing),x=lerp(-4.389,4.626,u),z=3.056+1.037*sin(u*PI);
   m.position.set(x+.089*cos(t*.69),.021+.022*sin(1.731*t),z+.081*cos(.91*t));
   m.rotation.set(.038*sin(1.22*t),-.35*cos(PI*u)+.056*cos(.42*t),.028*sin(1.751*t));
   if(t>(garden.wash||0)){
      let active=u>.001&&u<.999;
      ripple(x-(active?1.023*a:.816),z-.056,.39+(active?.18:0));
      if(active)ripple(x-.375*a,z+.347,.324,.051);garden.wash=t+(active?.249:1.216);
   }
 });
 eff((dot,t,age,seeds)=>{
   const p=boat.position,k=sin(PI*garden.crossing),d=garden.sailing?1:-1;
   if(k>0)for(let j=0;j<132;j++){
     let [x,y,z,w,a,f]=seeds[j],q=(t*1.491+a)%1,drift=.106+.573*q;
     dot(p.x+d*(1.092-2.79*q),.051+abs(x)*.013*(1-q),p.z+(j%2?1:-1)*(.233+drift*f),w*.049,k*(1-q)*.748,6,[1.509,1.39,1.07]);
   }
   let c=garden.spire;
   const f=.42+.39*cos(1.078*t);dot(c[0],c[1],c[2],.72+f*.37,f+.28,5,[1.81,1.27,.453]);
   if(age<7.74){
     for(let i=0;i<148;i++){
       const [x,y,z,w,a,f]=seeds[i+166];let h=(age-.99*f)/6.63;
       if(h<0||h>1)continue;
       let q=a+5*h,r=h*(1.396+f*2.33);
       dot(c[0]+r*sin(q),c[1]+h*.842+sin(3*q)*.24-r*.39,c[2]+r*cos(q),.114*w,sin(h*PI)*.851,5,[1.654,1.122,.37]);
     }
   }
 });
}
