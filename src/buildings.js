// II. A moon bridge assembled from separate voussoirs and stepped coping.
function bridge(){
 const radius=1.58,outer=radius+.287,d=.492;
 const deck=x=>.794+1.348*pow(cos(PI*.5*clamp(abs(x)/3.29)),2);
 const underside=x=>.016+sqrt(max(0,radius*radius-x*x));
 const shadeStone=mat(K.stone,0x958f82);
 grid(80,1,(u,t)=>{let a=u*PI;V([radius*cos(a),.016+radius*sin(a),d*(2*t-1)],shadeStone)});
 for(let side of [-1,1]){
   let m=d*side;
   for(let j=0;j<72;j++){
     let a=lerp(-3.36,3.36,j/72),b=a+6.72/72;
     const low=t=>abs(t)<radius?underside(t):-.31;
     quad([a,low(a),m],[a,deck(a)-.051,m],[b,deck(b)-.051,m],[b,low(b),m],granite);
   }
   for(let j=0;j<29;j++){
     let a=j*PI/29+.003,b=(j+1)*PI/29-.003;
     let m1=shade(limestone,R(.89,1.11)),r2=j===14?outer+.081:outer;
     const p=(r,t,dep)=>[r*cos(t),.02+r*sin(t),side*(d+dep)];
     let v=p(radius,a,.046),w=p(radius,b,.046),y=p(r2,b,.046),z=p(r2,a,.046);
     quad(v,w,y,z,m1);quad(v,w,p(radius,b,-.057),p(radius,a,-.057),m1);
     quad(y,z,p(r2,a,-.005),p(r2,b,-.005),m1);quad(w,y,p(r2,b,0),p(radius,b,0),m1);
     beam(p(outer+.025,a,.039),p(outer+.025,b,.039),.038,.046,pale);
   }
   for(let side2 of [-1,1]){
     let x=side2*radius;box([x+side2*.152,-.108,m],[.294,.323,.139],limestone);
     for(let i=0;i<6;i++){
       let y=i*.177+.061,x0=sqrt(max(0,(outer+.023)**2-y*y));
       for(let j=0;j<5;j++){
         let u=x0+.043+j*.37,v=min(u+.356,3.24);
         if(v>3.23||deck(v)<y+.17)continue;
         box([side2*(u+v)*.5,y+.067,m],[v-u,.158,.036],shade(limestone,R(.72,.95)));
       }
     }
   }
   for(let j=0;j<18;j++){
     let x=6.48*(j/18-.5),u=x+.36;
     let a=[x,deck(x)+.028,side*.505],b=[u,deck(u)+.028,side*.505];
     beam(madd(a,UP,-.112),madd(b,UP,-.112),.139,.067,limestone);
     beam(madd(a,UP,-.041),madd(b,UP,-.041),.153,.057,pale);
     const high=j===0||j===18||j===9;
     if(high||j%2===1)baluster(a,high?.742:.583,high?.144:.114,limestone);
     if(j===17)baluster(b,.742,.144,limestone);
     rail(a,b,.569,pale,true);
     let c=mix(a,b,.5);beam(madd(c,UP,.361),madd(c,UP,.451),.093,.064,pale);
     if(j===9){box(offset(a,0,.701),[.133,.066,.134],bronze);ell(offset(a,0,.809),.095,gold,10,7)}
   }
 }
 for(let i=0;i<34;i++){
   let x=6.78*(i/34-.5)+.099;
   box([x,deck(x)-.093,0],[.199,.187,1.008],shade(limestone,R(.94,1.07)));
 }
 for(let side of [-1,1]){
  box([side*2.159,.211,0],[1.146,.789,.975],granite);
  for(let z of [-.49,.49]){
   post(side*2.49,.007,z,.175,deck(2.491)-.076,limestone,8,.149);
   post(side*2.49,.006,z,.26,.146,granite,8,.196);
  }
 }
}
function skiff(){
 // The canopy is split bamboo, with stiles, ribs and a warm fishing light.
 let hull=mat(K.wood,0x593321),rim=mat(K.wood,0xbd8848);
 for(let dir of [-1,1]){
   const edge=(t,f)=>[dir*(.116+.198*f)*pow(max(0,1-t*t),.57),-.066+f*.236+.181*t**4,t*1.131];
   for(let j=0;j<4;j++){
     grid(29,1,(u,v)=>V(edge(u*2-1,(j+v)/4),shade(hull,.723+j*.126)));
     pipe(Array.from({length:25},(_,i)=>edge(i/12-1,j/4)),.008,inkwood,4);
   }
   pipe(Array.from({length:27},(_,i)=>edge(i/13-1,1)),.023,rim,7);
 }
 for(let i=0;i<24;i++){
   let t=(i-11.5)/12,w=.519*pow(max(0,1-t*t),.51);
   box([0,.112+.17*t**4,t*1.09],[w,.04,.092],shade(oak,R(.75,1.11)));
 }
 for(let i=0;i<22;i++){
   let a=i/22*PI,b=(i+1)/22*PI;
   const p=(a,z)=>[cos(a)*.298,.304+.39*sin(a),z];
   quad(p(a,-.56),p(b,-.56),p(b,.25),p(a,.25),mat(K.wood,tint(0xc3995e,R(.83,1.15))));
   for(let z of [-.547,-.28,-.015,.248])beam(p(a,z),p(b,z),.029,.021,inkwood);
 }
 for(let s of [-1,1]){
  box([.287*s,.241,-.156],[.03,.136,.819],timber);
  for(let z of [-.55,.239])post(.282*s,.13,z,.023,.27,inkwood,6);
  beam([s*.188,.2,-.795],[s*.562,.003,-1.517],.032,.032,oak);
  beam([s*.519,.029,-1.424],[s*.682,-.035,-1.695],.104,.031,inkwood);
 }
 post(0,.144,.712,.018,.586,timber,7);beam([0,.686,.671],[0,.686,1.06],.031,.029,timber);lantern([0,.686,.978],.46,lamp,false);
}
function jadeBelt(){
 bridge();reserve(0,0,3.48,.76,0,true);
 garden.boat=mobile('boat',skiff,[0,0,1.89],(mesh,dt,t,since)=>{
    const forward=garden.sailing===1;
    garden.crossing=clamp(garden.crossing+dt*(forward?1:-1)/6.39);
    const dist=lerp(2.104,-2.54,ease(garden.crossing));
    mesh.position.set(.14+.36*sin(.63*dist)+.089*sin(t*.42),.012+.016*sin(t*1.52),dist+.083*sin(.63*t));
    mesh.rotation.set(.018*cos(t*1.68),.436*sin(.77*dist+.37)+.043*cos(t*.72),.037*sin(t*1.12));
    if((since<7||t%3.4<.011)&&t>(garden.boatWake||0)){ripple(mesh.position.x,mesh.position.z*.98+(forward?.86:-.86),.42);garden.boatWake=t+.34}
 });garden.sailing=0;garden.crossing=0;
 for(let a of [[-3.15,1.43,.45,.32],[-4.88,1.42,.598,.46],[-4.02,2.18,.54,.287],[-5.16,-1.26,.536,.511],[-2.82,-1.38,.731,.484],[2.47,1.06,.53,.41],[3.61,1.915,.768,.32],[4.84,1.23,.739,.642],[4.74,-1.28,.686,.504],[3.14,-1.577,.62,.41]])stoneGroup(...a);
 stoneLamp(-3.47,.836,.695);stoneLamp(3.33,.838,.71);
 willow(-3.891,-.533,1.167,.11,1);
 scholar(4.717,-.086,.68,-.286);
 plum(3.539,-.648,.85,-.038,1,K.leaf);
 for(let a of [[-4.87,.35,.68,.54],[-4.6,1.16,.61,.51],[-3.67,-1.23,.92,.56],[-2.97,-1.06,.5,.42],[3.05,-1.13,.817,.61],[2.85,1.12,.57,.42],[3.985,1.201,.57,.49],[4.594,.615,.68,.52],[4.321,-1.45,.933,.68],[5.33,-.56,.54,.58]])bush(...a);
}
// III. Stilted Jiangnan tea house. The near wheel receives water from a flume.
function millWheel(){
 const spoke=mat(K.wood,0x9e6331),wet=mat(K.wood,0x44281c),n=24;
 for(let z of [-.211,.211]){
   for(let i=0;i<n;i++){
    const p=(j,r,d=0)=>[r*cos(j*TAU/n),r*sin(j*TAU/n),z+d];
    for(let r of [.82,1.015]){
      beam(p(i,r),p(i+1,r),.082,.07,r>.9?inkwood:oak);
      cylinder(p(i,r,-.053),p(i,r,.057),.027,.028,bronze,6);
    }
    if(i%2===0){
      beam(p(i,.113),p(i,1.066),.078,.084,spoke);
      for(let v of [-1,1])beam(p(i,.41),p(i+v,.824),.042,.038,timber);
    }
   }
 }
 for(let j=0;j<n;j++){
   const t=TAU*j/n,dir=[cos(t),sin(t),0],v=cross(dir,Z);
   let a=mul(dir,1.01);
   basis(a,dir,v,Z,()=>{box(O,[.302,.039,.481],shade(oak,R(.68,.98)));box([.099,0,0],[.042,.052,.496],wet)});
 }
 for(let s of [-1,1]){
   cylinder([0,0,.16*s],[0,0,.264*s],.226,.205,wet,16);
   cylinder([0,0,.262*s],[0,0,.316*s],.194,.184,bronze,16);
 }
 cylinder([0,0,-.95],[0,0,.42],.113,.114,inkwood,18);
 cylinder([0,0,.401],[0,0,.469],.122,.119,bronze,13);
}
function houseBody(w,d,h,upper=false){
 const half=w/2,bays=upper?3:4,front=d*.5;
 box([0,h*.5,0],[w-.17,h-.073,d-.12],whitewall);
 for(let side of [-1,1]){
   let z=front*side;
   for(let i=0;i<=bays;i++){
    let x=lerp(-half,half,i/bays);
    box([x,h*.5,z],[.12,h,.141],timber);
    if(i!==bays){
      let nx=x+w/bays,door=!upper&&i===2;
      lattice([x+.042,door?.09:.271,z],[nx-.042,door?.09:.271,z],h-(door?.173:.398),timber);
      if(!upper)bracket([x,h-.074,z],side<0?PI:0,.738);
    }
   }
   for(let y of [.07,.245,h-.043])box([0,y,z],[w+.14,.058,.186],timber);
   for(let t of [-1,1]){
    let x=t*half;
    box([x,h*.51,0],[.081,h*.946,d-.06],whitewall);
    for(let y of [.116,h-.09])box([x,y,0],[.147,.141,d],timber);
    lattice([x+.059*t,.37,-.39],[x+.059*t,.37,.39],h-.596,timber);
   }
 }
}
function teaMill(){
 let base=[-.816,.838,-.282],pos=[2.212,1.092,1.304];
 reserve(-.695,-.24,2.23,1.54,0,true);reserve(2.194,1.492,1.25,.68,0,true);
 frame(base,.02,1,()=>{
   box([0,-.297,0],[4.126,.552,2.58],granite);
   for(let j=0;j<22;j++)box([0,-.048,lerp(-1.25,1.25,j/21)],[4.516,.104,.117],shade(oak,R(.78,1.056)));
   houseBody(3.824,1.68,1.34);
   for(let x of [-2.031,-1.045,0,1.054,2.031]){
     post(x,.004,1.177,.064,1.399,timber,10);bracket([x,1.18,1.177],0,.68);
     if(x!==0)lantern([x+.082,1.198,1.23],.708,scarlet);
   }
   for(let j of [-2,-1,1])rail([j*1.023,0,1.238],[(j+1)*1.023,0,1.238],.456,timber);
   frame([0,1.392,0],0,1,()=>tiledRoof(5.156,3.11,1.058,.322,.095));
   frame([-.577,2.089,-.121],0,1,()=>{
    box([0,.044,0],[2.808,.147,1.96],timber);houseBody(2.506,1.566,1.152,true);
    for(let j=0;j<3;j++)rail([-1.246+.834*j,.111,.894],[-.412+.834*j,.111,.894],.32,red);
    frame([0,1.217,0],0,1,()=>tiledRoof(3.581,2.332,.922,.286,.081));
   });
 });
 for(let i=0;i<9;i++){
    let z=1.017+i*.227;
    box([-.262,.757-.066*i,z],[1.121,.091,.224],shade(oak,R(.82,1.22)));
    for(let s of [-1,1])if(i%2===0){let x=-.264+s*.537;post(x,-.136,z,.062,1.029-.064*i,timber);post(x,.862-.064*i,z,.065,.042,bronze)}
 }
 reserve(-.26,2.121,.62,1.34,0,true);
 frame([2.4,1.082,-.43],0,1,()=>{
   box([0,-.335,0],[2.015,.89,1.479],granite);
   houseBody(2.106,1.344,1.089);frame([0,1.143,0],0,1,()=>tiledRoof(2.88,2.136,.734,.227,.062));
 });
 for(let x of [1.32,3.112]){
   beam([x,.047,1.237],[2.223,1.111,1.245],.166,.155,timber);
   box([x,.13,1.247],[.26,.391,.28],granite);
 }
 for(let z of [.938,1.571]){
   box([3.526,1.906,z],[1.802,.152,.089],timber);
   box([4.18,1.307,z],[.105,1.31,.118],timber);
 }
 box([3.538,1.81,1.259],[1.796,.064,.614],oak);
 for(let j=0;j<11;j++){
   let z=1.052+.041*j;
   grid(2,15,(u,t)=>V([2.764-.208*t+.025*cos(5*t+j),1.926-1.81*t*t,z+.05*u],mat(K.waterfall,0xb7dfec),1,j*.14+u*.14,t));
 }
 garden.wheel=mobile('wheel',millWheel,pos,(o,dt,t,s)=>{
   o.rotation.z-=dt*(.231+1.42*exp(-s*.5));
   if(t>(garden.wash||0)){ripple(2.47,1.611,.45);garden.wash=t+.723}
 });
 for(let a of [[-4.39,.14,.76,.86],[-4.032,1.995,.583,.424],[-2.73,1.793,.512,.431],[.801,1.59,.49,.38],[3.658,.619,.74,.58],[4.62,1.43,.538,.44],[4.66,-.88,.716,.65],[-2.93,-1.83,.762,.647]])stoneGroup(...a);
 stoneLamp(-2.343,1.469,.581);stoneLamp(4.292,1.117,.629);
 plum(-3.662,-.513,1.063,-.612,1,K.leaf);
 pine(3.519,-1.096,.904,.075,-1,K.needle);
 for(let a of [[-4.436,.83,1.03,.661],[-3.262,1.153,.829,.685],[-4.86,-1.29,1.13,.74],[-2.682,-1.93,1.07,.767],[-1.688,1.252,.416,.429],[.792,1.294,.688,.482],[4.852,.784,.758,.61],[4.279,-.233,.781,.615],[2.928,-1.891,.737,.612]])bush(...a);
}
// IV. Round opening of a walled scholar's garden. Plaster spandrels are
// tessellated from the circular reveal out to the curved cap, not a decal.
function gateWall(){
 const radius=1.115,y0=1.182;
 function ringPoint(a,r,z){return [r*cos(a),y0+r*sin(a),z]}
 const H=x=>2.085+.745*exp(-x*x*.617)+.252*pow(abs(x)/3.68,6);
 const Z=x=>-.262*pow(abs(x)/3.62,2)+.19*sin(1.6*x);
 let n=108;
 for(let i=0;i<n;i++){
   let a=TAU*i/n,b=TAU*(i+1)/n;
   for(let side of [-1,1]){
     let d=side*.138;
     const outer=t=>{let q=ringPoint(t,1,d),x=q[0],y=q[1]-y0,l=min(1.416/max(.00001,abs(x)),(y>0?1.188:1.41)/max(.00001,abs(y)));return [x*l,y0+y*l,d]};
     quad(ringPoint(a,radius,d),ringPoint(b,radius,d),outer(b),outer(a),whitewall);
     for(let [r,w,z,hue] of [[radius,.043,.201,seal],[radius+.043,.151,.178,i%3?slate:roof],[radius+.181,.044,.192,seal],[radius+.226,.024,.167,slate]]){
       const m=shade(hue,R(.926,1.074)),z1=z*side;
       quad(ringPoint(a,r,z1),ringPoint(b,r,z1),ringPoint(b,r+w,z1),ringPoint(a,r+w,z1),m);
       quad(ringPoint(a,r+w,d),ringPoint(a,r+w,z1),ringPoint(b,r+w,z1),ringPoint(b,r+w,d),seal);
     }
   }
   quad(ringPoint(a,radius,-.201),ringPoint(a,radius,.201),ringPoint(b,radius,.201),ringPoint(b,radius,-.201),seal);
 }
 const zAt=x=>Z(x)*smooth(1.4,2.5,abs(x));
 for(let i=0;i<76;i++){
   let x=lerp(-3.68,3.68,i/76),u=x+7.36/76;
   const f=(x,s)=>[x,H(x),zAt(x)+s*.138];
   for(let side of [-1,1]){
    let a=f(x,side),b=f(u,side);
    const low=x=>abs(x)<1.416?2.362:-.31;
    if(abs((x+u)*.5)>1.40){quad(a,b,[u,-.38,b[2]],[x,-.38,a[2]],whitewall);beam([x,.177,a[2]],[u,.177,b[2]],.072,.242,granite)}
    else{quad(a,b,[u,2.365,b[2]],[x,2.365,a[2]],whitewall)}
    beam(a,b,.094,.092,seal);beam(offset(a,0,-.109),offset(b,0,-.109),.065,.027,slate);
    const p=(x,v)=>[x,H(x)+.217*(1-v),zAt(x)+side*(.012+v*.331)];
    quad(p(x,0),p(u,0),p(u,1),p(x,1),roof);
    cylinder(p(x,0),p(x,1),.034,.044,slate,7);ell(p(x,1),.046,seal,6,5);
   }
   beam([x,H(x)+.239,zAt(x)],[u,H(u)+.239,zAt(u)],.138,.117,seal);
 }
 for(let s of [-1,1]){
   let x=s*3.68,z=zAt(x);
   box([x,1.001,z],[.154,2.54,.336],whitewall);
   box([s*1.434,1.133,.008],[.146,2.572,.317],whitewall);
   for(let face of [-1,1]){
     let cx=s*2.496,cz=zAt(cx)+face*.228;
     frame([cx,1.181,cz],.26*s,1,()=>{
       const pts=Array.from({length:8},(_,j)=>[.463*cos((j+.5)*PI/4),.463*sin((j+.5)*PI/4),0]);
       for(let j=0;j<8;j++){
         let p=pts[j],q=pts[(j+1)%8];tri(O,p,q,inkwood);beam(p,q,.088,.068,seal);
         beam(offset(mul(p,.821),0,0,.042),offset(mul(q,.821),0,0,.042),.028,.022,timber);
         for(let f of [.37,.69]){
          beam(offset(mul(p,f),0,0,.047),offset(mul(q,f),0,0,.047),.016,.027,bronze);
          beam(offset(mul(p,f),0,0,.047),offset(mul(p,f*.52),0,0,.047),.016,.022,timber);
         }
         beam(offset(mul(q,.821),0,0,.044),offset(mul(q,.69),0,0,.044),.027,.022,bronze);
       }
     });
   }
   beam([s*1.434,2.169,.081],[s*1.434,2.169,.571],.064,.062,timber);
   lantern([s*1.434,2.142,.539],1.054);
   pipe([[x-s*.25,H(x)+.136,z],[x,H(x)+.24,z],[x+s*.147,H(x)+.457,z]],[.078,.017],seal,8,6);
 }
}
function moonGate(){
 reserve(0,0,3.83,.422,0,true);frame([0,.691,0],0,1,gateWall);
 stairs([[0,.793,-1.122],[0,.822,.172],[.137,.638,1.01],[.094,.176,1.928]],10,1.104);
 for(let j=0;j<6;j++){
   let x=.121-.49*sin(j*.98),z=2.12+.358*j;
   tread([x,R(.064,.122),z],R(-.28,.28),R(.42,.785),.26,.262,tint(0xb4ac97,R(.85,1.044)),.049);
 }
 for(let a of [[-3.746,.76,.682,.534],[-2.386,1.725,.52,.279],[-1.22,1.173,.498,.304],[1.42,.872,.554,.397],[2.524,1.819,.652,.357],[3.652,1.777,.554,.507],[4.651,.665,.553,.553],[2.727,-1.662,.6,.608],[-3.511,-1.244,.594,.421]])stoneGroup(...a);
 scholar(3.817,.546,1.282,-.28);scholar(2.843,.681,.641,.29);
 stoneLamp(-1.44,1.322,.626);stoneLamp(1.837,1.146,.531);stoneLamp(.27,-1.942,.657);
 plum(-2.08,-.583,1.316,.221,-1);
 bamboo(2.26,-1.18,3.66,16);bamboo(-3.44,-1.07,2.31,6);
 for(let a of [[-4.122,.023,1.408,.923],[-3.336,.927,1.114,.697],[-2.608,.741,.803,.566],[-1.874,1.037,.486,.439],[-.956,-1.732,.849,.625],[1.422,-1.753,1.007,.786],[1.294,1.426,.549,.413],[2.122,1.226,.728,.587],[3.077,1.152,.715,.577],[4.381,-.538,1.199,.824]])bush(...a);
}
// V. A bronze armillary made of three genuinely independent, graduated rings.
function graduated(r,m,beads=false){
 const w=.084*r;
 grid(144,1,(t,y)=>V(polar(TAU*t,r,(y-.5)*w),m));
 for(let y of [-.5,.5])ring([0,y*w,0],r,.018,gold,112);
 for(let j=0;j<96;j++){
    const t=j*PI/48;
    cylinder(polar(t,r+.004,-w*.27),polar(t,r+.004,(j%4?.05:.36)*w),j%4?.005:.009,.005,gold,4,false);
    if(beads&&!(j%12))ell(polar(t,r+.025),j%24?.043:.071,lamp,9,6);
 }
}
function starTerrace(){
 const base=[-.838,1.991,-.462],at=offset(base,0,2.044);reserve(base[0],base[2],1.953);
 frame(base,0,1,()=>{
   const yaw=PI/2-PI/10;
   slab([0,-.781,0],2.01,10,.604,granite,yaw,1.938);slab([0,-.178,0],1.914,10,.191,limestone,yaw,2.031);
   slab([0,.013,0],2.055,10,.091,pale,yaw);slab([0,.104,0],1.735,10,.043,seal,yaw);
   for(let r of [.5,.836,1.312,1.594])ring([0,.149,0],r,.014,bronze,76);
   for(let i=0;i<24;i++){
     let a=TAU*i/24;
     beam(polar(a,i%3?1.42:1.249,.16),polar(a,1.604,.16),.021,.017,gold);
   }
   balcony([0,.107,0],1.911,10,yaw,.46,true,0);
   for(let s of [-1,1]){
     for(let b of [-1,1]){
      let x=s*.917,z=b*.653;
      post(x,.153,z,.226,.186,bronze,9,.13);post(x,.334,z,.134,1.591,bronze,12,.08);
      for(let y of [.44,1.457,1.824])post(x,y,z,.132,.064,gold);
      let a=[x,.351,z];
      pipe([a,[x*1.32,.579,z*1.32],[x*1.01,1.236,z*1.01],[x*1.235,1.706,z*1.27]],[.065,.03],gold,8,16);
      finial([x,1.801,z],.639);light([x,1.813,z],.344,.52);
     }
   }
   post(0,.154,0,.43,.115,bronze,16,.324);post(0,.25,0,.273,.216,gold,16,.154);
   post(0,.464,0,.105,.311,bronze,14,.065);ring([0,2.044,0],1.337,.067,bronze,96,Z);
   ring([0,2.044,0],1.417,.018,gold,96,Z);
   for(let i=0;i<36;i++){
    let t=TAU*i/36;ell([1.418*sin(t),2.044+1.418*cos(t),0],i%3?.022:.047,i%3?gold:lamp,8,5);
   }
   post(0,.736,0,.041,2.667,bronze);finial([0,3.377,0],.81);
   for(let i=0;i<3;i++)ell([0,2.044+i*.403,0],i===0?.291:.068,lamp,22,14);
   ring([0,2.044,0],.48,.017,bronze,64,Z);
   light([0,2.044,.021],2.338,2.615);garden.crown=world([0,3.62,0]);
 });
 for(let j=0;j<3;j++){
   let angle=j*1.782,V=[1.451,1.167,.903][j];
   mobile('orbits',()=>graduated(V,j===1?gold:bronze,true),at,(mesh,dt,t,since)=>{
     angle+=dt*(.116+j*.079)*(1+exp(-since*.49)*18.09);
     mesh.rotation.set([.109,.692,1.351][j]+sin(angle)*.247,angle,j*.746+.211*sin(angle*.83),'YXZ');
   });
 }
 stairs([[-.817,2.092,1.123],[-.614,1.602,1.763],[.075,.921,2.132],[.682,.446,2.365],[.965,.128,2.713]],16,.869);
 for(let a of [[-2.092,.838,.61,.821],[-1.831,1.852,.588,.487],[-3.276,.339,.731,.625],[-3.941,1.05,.617,.746],[-3.387,-1.497,.506,.436],[.176,1.095,.691,.478],[1.791,1.386,.734,.684],[2.456,.76,.652,.444],[3.095,-1.788,.626,.686],[4.14,.963,.82,.643],[3.517,1.412,.638,.353]])stoneGroup(...a);
 scholar(-3.682,-.322,1.23,.45);
 pine(2.31,-.69,1.043,.205,-1,K.needle);
 stoneLamp(2.453,1.273,.887);stoneLamp(-2.714,1.238,.782);
 for(let a of [[-3.572,.666,.86,.73],[-4.282,-.421,1.06,.633],[-2.486,1.406,.67,.62],[1.423,.748,1.024,.752],[2.263,1.161,.722,.577],[3.482,.523,1.126,.742],[4.463,.067,.722,.631],[1.801,-1.762,1.119,.833]])bush(...a);
}
