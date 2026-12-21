// Joinery, paper screens, brackets, ridge tiles, finials and hanging lights.
const red=mat(K.lacquer,0x9b3221),verm=mat(K.lacquer,0xbd492e),beamRed=mat(K.lacquer,0x672219),timber=mat(K.wood,0x653521),oak=mat(K.wood,0x925124),inkwood=mat(K.wood,0x3c2821),
 gold=mat(K.brass,0xc6954d),bronze=mat(K.brass,0x85603b),roof=mat(K.tile,0x485058),seal=mat(K.tile,0x242d38),slate=mat(K.tile,0x656e74),celadon=mat(K.lacquer,0x316464),
 screen=mat(K.paper,0xe4b27a),lamp=mat(K.light,0xff993a),scarlet=mat(K.light,0xca311a),whitewall=mat(K.porcelain,0xefe5ce);
function light(p,strength=1,size=1){garden.lights.push([...world(p),strength,size])}
function finial(p,s,m=gold){
 frame(p,0,s,()=>{
   post(0,0,0,.105,.084,bronze,13,.147);post(0,.081,0,.128,.127,m,12,.052);
   ell([0,.222,0],[.098,.116,.098],m,13,8);post(0,.29,0,.064,.159,bronze,11,.001);
 });
}
function lantern(p,s=1,paper=scarlet,lit=true){
 frame(p,0,s,()=>{
   post(0,-.135,0,.009,.146,inkwood,5);post(0,-.167,0,.092,.046,gold,12);
   ell([0,-.32,0],[.137,.189,.137],paper,16,10);
   for(let q=0;q<10;q++){
     let a=TAU*q/10,pts=[];for(let i=0;i<=6;i++){let f=lerp(-1.04,1.04,i/6);pts.push(polar(a,.136*cos(f),-.32+.189*sin(f)))}pipe(pts,.0037,red,3);
   }
   post(0,-.524,0,.073,.062,bronze,10);post(0,-.601,0,.018,.117,gold,6);
   post(0,-.76,0,.041,.19,red,9,.018);
   if(lit)light([0,-.32,0],.66,.78);
 });
}
function bell(p,s=1){
 frame(p,0,s,()=>{
   post(0,-.075,0,.006,.086,bronze,4);post(0,-.128,0,.049,.071,gold,9,.026);
   post(0,-.143,0,.068,.024,bronze,9,.046);ell([0,-.148,0],.019,bronze,6,4);
   post(0,-.222,0,.006,.085,red,3);post(0,-.29,0,.018,.081,verm,5,.011);
 });
}
function baluster(p,h,s,m){
 box(offset(p,0,h*.44),[s,h*.88,s],m);box(offset(p,0,h*.82),[s*1.38,s*.65,s*1.38],shade(m,1.08));
 box(offset(p,0,.03),[s*1.47,.064,s*1.47],shade(m,.86));
 ell(offset(p,0,h*.96),[s*.67,s*.82,s*.67],m,8,6);
}
function rail(a,b,h=.39,m=red,stone=false){
 let l=len(sub(b,a)),n=ceil(l/.18);
 for(let f of [.22,.77])beam(madd(a,UP,h*f),madd(b,UP,h*f),stone?.081:.056,stone?.066:.044,m);
 if(!stone)beam(madd(a,UP,h*.85),madd(b,UP,h*.85),.051,.012,gold);
 for(let i=1;i<n;i++){
  let p=mix(a,b,i/n),s=stone?.057:.028;
  box(madd(p,UP,h*.495),[s,h*.56,s],m);
  if(stone||!(i%2))box(madd(p,UP,h*.536),[s*1.48,h*.098,s*1.48],stone?m:bronze);
 }
}
function balcony(c,r,sides,yaw,h,stone=false,omit=0){
 let pts=polygon(c,r,sides,yaw),m=stone?pale:verm;
 for(let i=0;i<sides;i++){
  let p=pts[i],q=pts[(i+1)%sides];
  baluster(p,h,stone?.109:.063,m);
  if(i!==omit)rail(p,q,h,stone?limestone:red,stone);
 }
}
function lattice(a,b,h,m=beamRed,glass=true){
 const v=sub(b,a),l=len(v),u=unit(v),d=mul(UP,h);
 if(glass)quad(a,b,add(b,d),add(a,d),screen);
 for(let f of [0,.125,.75,.844,1]){
   const s=f===0||f===1?.054:.024;
   beam(madd(a,d,f),madd(b,d,f),.051,s,m);
 }
 const n=ceil(l/.115);
 for(let i=0;i<=n;i++){
   let v=mix(a,b,i/n),s=i%4===0?.038:.018;beam(v,add(v,d),.044,s,m);
   if(i<n&&i%2===0){let x=mix(a,b,(i+.5)/n);beam(madd(x,d,.77),madd(x,d,.97),.054,.012,gold)}
 }
}
function bracket(p,angle,s){
 frame(p,angle,s,()=>{
   box([0,.027,0],[.19,.08,.18],bronze);
   for(let i=0;i<3;i++){
     let y=.071+i*.063;
     box([0,y,.042],[.185+i*.148,.044,.121],i===1?celadon:red);
     box([0,y+.041,.085],[.089,.046,.38+i*.15],beamRed);
     for(let side of [-1,1])box([side*(.091+i*.066),y+.037,.035],[.059,.052,.135],i===2?gold:verm);
   }
 });
}
function stoneLamp(x,z,s=1){
 let o=ground(x,z,-.06);reserve(x,z,.27*s);
 frame(o,0,s,()=>{
   slab(O,.316,6,.136,granite,0,.226);post(0,.137,0,.152,.129,limestone,8,.085);post(0,.26,0,.085,.407,granite,8,.14);
   slab([0,.651,0],.19,6,.093,limestone,0,.31);slab([0,.743,0],.324,6,.071,pale,0,.253);
   post(0,.78,0,.164,.331,lamp,6);light([0,.96,0],.95,1.14);
   for(let a=0;a<6;a++){let q=polar(TAU*a/6,.179,.81);post(...q,.025,.29,granite,5)}
   slab([0,1.083,0],.31,6,.048,limestone,0,.37);slab([0,1.13,0],.397,6,.12,granite,0,.147);slab([0,1.25,0],.15,6,.067,limestone,0,.069);
   ell([0,1.36,0],[.085,.113,.085],pale);post(0,1.446,0,.049,.107,granite,7,.002);
 });
}
// The ridge, barrel tiles, fascia and the underside of an eave all share one
// continuous sweep. Tile ridges fan out from the spire to the upturned corners.
function pagodaRoof(y,r,rise,up,sides,phase,top){
 const corners=polygon(O,r,sides,phase),tMin=top?.013:.39,n=ceil(2*r*sin(PI/sides)/.083);
 for(let i=0;i<sides;i++){
  let a=corners[i],b=corners[(i+1)%sides];
  function surface(u,t,dh=0){
    const p=mul(mix(a,b,u),t),q=abs(2*u-1);
    p[1]=y+rise*pow(max(0,1-t),1.94)+.106*(1-t)+up*pow(q,3.08)*pow(t,2.32)+dh;
    return p;
  }
  grid(n,14,(u,v)=>V(surface(u,lerp(tMin,1,v)),roof,.89+.13*v));
  grid(n,5,(u,v)=>V(surface(u,lerp(tMin,1,v),-.078),beamRed));
  for(let j=0;j<n;j++){
    let u=j/n,v=(j+1)/n;
    quad(surface(u,1),surface(u,1,-.096),surface(v,1,-.096),surface(v,1),seal);
    beam(surface(u,.985,-.082),surface(v,.985,-.082),.044,.022,bronze);
    let ridge=Array.from({length:13},(_,k)=>surface(u,lerp(tMin,1.011,k/12),.008));
    const tile=shade(slate,R(.83,1.05));
    pipe(ridge,f=>.011+.021*f,tile,6);
    let end=surface(u,1.013,.005);cylinder(surface(u,.996,.005),end,.032,.034,seal,8);ell(end,.017,bronze,5,3);
    if(j%2===0){
      let v=(j+.5)/n;
      pipe([surface(v,.53,-.064),surface(v,.77,-.104),surface(v,.998,-.103)],.024,red,5);
    }
  }
  const ridge=Array.from({length:16},(_,k)=>surface(0,lerp(tMin,1.064,k/15),.049));
  for(let j=0;j<3;j++){
   let t=.989+j*.029;ridge[13+j]=surface(0,t,.075+.039*j*j);
  }
  pipe(ridge,t=>.046+.035*sin(PI*t)-.03*pow(t,8),seal,9);
  pipe(ridge.map(p=>offset(p,0,.052)),[.022,.013],slate,6);
  ell(ridge[15],.033,gold,8,5);
  for(let j=0;j<3;j++)ell(surface(0,.75+.073*j,.11),[.046,.069,.051],j===2?bronze:seal,6,5);
  let out=surface(0,.983,-.057);bell(out,r*.59);
  if(!top&&i%2===1)lantern(surface(0,.83,-.123),.55,scarlet,false);
 }
}
function tower(x,z,y,yaw){
 let n=6,phase=PI/2-PI/n,base=[x,y,z];reserve(x,z,1.06);
 frame(base,yaw,.856,()=>{
  slab([0,-.66,0],1.42,n,.58,granite,phase,1.315);
  slab([0,-.083,0],1.322,n,.111,limestone,phase,1.386);slab([0,.026,0],1.405,n,.053,pale,phase);
  balcony([0,.084,0],1.262,n,phase,.393,true,0);
  let floorY=.083;
  for(let level=0;level<3;level++){
   let top=level===2,s=1-level*.131,r=.914*s,h=1.064*s,pts=polygon([0,floorY,0],r,n,phase),inner=polygon([0,floorY,0],r*.694,n,phase);
   if(level){
    slab([0,floorY-.125,0],r*1.34,n,.082,beamRed,phase,r*1.44);slab([0,floorY-.047,0],r*1.436,n,.055,timber,phase);
    balcony([0,floorY,0],r*1.365,n,phase,.326*s,false,-1);
   }
   for(let i=0;i<n;i++){
    let a=pts[i],b=pts[(i+1)%n],t=TAU*i/n+phase;
    post(...a,.103*s,.11*s,granite,9,.087*s);
    post(...offset(a,0,.073),.069*s,h,red,12,.062*s);
    for(let q of [.12,.84,.92])post(...offset(a,0,q*h),.078*s,.035*s,bronze,12);
    bracket(offset(a,0,h-.148*s),PI/2-t,s);
    beam(offset(a,0,h*.847),offset(b,0,h*.847),.121,.088*s,verm);
    beam(offset(a,0,h*.91),offset(b,0,h*.91),.14,.04*s,celadon);
    beam(offset(a,0,h*.943),offset(b,0,h*.943),.14,.018*s,gold);
    for(let f of [.214,.786]){
     beam(offset(f<.5?a:b,0,.611*h),offset(mix(a,b,f),0,.826*h),.061,.041,red);
    }
    let v=inner[i],w=inner[(i+1)%n];
    if(i!==0||level>0){
      lattice(offset(v,0,.173*s),offset(w,0,.173*s),h-.235*s,beamRed);
      beam(offset(v,0,.084*s),offset(w,0,.084*s),.082,.177*s,red);
    }else{
      let mid=offset(mix(v,w,.5),-.076,0,-.165),o=world(offset(mid,0,1.083));
      mobile('bell',()=>{
        const copper=mat(K.brass,0x796044);
        post(0,-.384,0,.021,.39,gold,7);ell([0,-.435,0],[.212,.219,.212],copper,18,12);
        post(0,-.684,0,.241,.251,copper,28,.208);post(0,-.752,0,.283,.084,copper,28,.223);
        for(let [y,r] of [[-.357,.201],[-.433,.217],[-.57,.229],[-.653,.242],[-.741,.284]])ring([0,y,0],r,.009,bronze,24);
        for(let j=0;j<15;j++)ell(polar(j*TAU/15,.221,-.5),.015,gold,5,4);
        ell([0,-.762,0],.043,bronze);
      },o,(obj,dt,t,s)=>{obj.rotation.z=.49*exp(-s*.676)*sin(s*6.45)});
      light(offset(mid,0,.55,.09),.44,.71);
    }
   }
   if(!level){lantern(offset(pts[0],0,.856,.021),.63);lantern(offset(pts[1],0,.856,.021),.63)}
   let outerY=floorY+h+.052*s,rise=top?.986:.934*s;
   pagodaRoof(outerY,1.704*s,rise,.41*s,n,phase,top);
   if(!top)floorY=outerY+.42*s;
   else{
     let q=outerY+rise+.076;
     post(0,q-.073,0,.154,.134,seal,12,.095);
     post(0,q,0,.054,.65,bronze,9,.023);
     for(let j=0;j<5;j++)ell([0,q+.074+j*.079,0],[.141-.014*j,.029,.141-.014*j],gold,14,6);
     finial([0,q+.412,0],.64);
     garden.crown=world([0,q+.694,0]);
   }
  }
 });
}
// A continuous barrel-tiled roof with a pitched central ridge for the houses.
function tiledRoof(width,depth,rise,curl=.26,hip=.16){
 const r=width/2,d=depth/2,cols=ceil(width/.091);
 for(let side of [-1,1]){
  function surface(u,t,dh=0){const q=u*2-1;
    return [r*q*(1-hip*(1-t)),rise*pow(1-t,1.65)+curl*pow(abs(q),5)*(.47+.53*pow(t,2))+.09*(1-t)+dh,d*t*side]}
  grid(cols,12,(u,v)=>V(surface(u,v),roof,.83+.21*v));grid(ceil(cols/2),7,(u,v)=>V(surface(u,v,-.099),inkwood));
  for(let j=0;j<=cols;j++){
    let u=j/cols,f=(j+1)/cols,m=(j===0||j===cols);
    const row=Array.from({length:11},(_,k)=>surface(u,k/10,m?.049:.023));
    pipe(row,m?.071:.032,m?seal:shade(slate,R(.81,1.04)),m?8:6);
    let end=row[10];ell(end,m?.071:.036,seal,7,4);
    if(j===cols)continue;
    quad(surface(u,1),surface(f,1),surface(f,1,-.101),surface(u,1,-.101),seal);
    beam(surface(u,.99,-.095),surface(f,.99,-.095),.057,.017,bronze);
    if(j%2===1)pipe([surface(u,.6,-.119),surface(u,.79,-.134),surface(u,.99,-.125)],.033,timber,5);
  }
  for(let u of [0,1]){
    const at=(u?1:-1)*r;
    grid(5,6,(a,t)=>{
     let p=surface(u,t);V([lerp(at,p[0],a),lerp(.02,p[1],a),p[2]],roof);
    });
    pipe([surface(u,.76,.054),surface(u,.96,.064),offset(surface(u,1),.067*(u?1:-1),.193,side*.069)],[.076,.013],seal,8,9);
  }
 }
 const ridge=Array.from({length:29},(_,i)=>{let t=i/14-1;return [r*(1-hip)*t,rise+.177+curl*.53*pow(abs(t),5),0]});
 pipe(ridge,.089,seal,9);pipe(ridge.map(p=>offset(p,0,.083)),.031,slate,6);
 for(let j of [0,28]){let p=ridge[j],s=j?1:-1;pipe([p,offset(p,s*.14,.038),offset(p,s*.193,.20)],[.105,.023],seal,8,6);ell(offset(p,s*.205,.217),.045,bronze)}
}
