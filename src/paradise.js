// IV. Four Rivers. An axial garden of roses and cypress, built around a pool.
// Mosaics wrap the arch soffits and dome. No lettering or texture maps.
const turquoise=mat(K.tile,0x19bcbb),cobalt=mat(K.tile,0x15489c),lapis=mat(K.tile,0x10255a),
      azure=mat(K.glaze,0x10afbb),marine=mat(K.glaze,0x1268ac),turquoiseStone=mat(K.stone,0x438e99),
      clayWall=mat(K.stone,0xb17a4d),faience=mat(K.porcelain,0xe3dec0),paleGold=mat(K.brass,0xe8ab53),
      starGlass=mat(K.light,0xffb34d),poolBlue=mat(K.tile,0x238da2),glint=mat(K.light,0x4fb9dd);
function tilePanel(p,w,h,n,m=azure){
 const r=n*h/w;
 grid(1,1,(u,t)=>V(offset(p,(u-.5)*w,(t-.5)*h),m,1,u*n,t*r));
}
function ogive(t){
 const x=-cos(PI*t),c=.693;
 return [x,sqrt(max(0,1.-((abs(x)+c)/(1+c))**2))/sqrt(1-(c/(1+c))**2)];
}
function bandArch(w,h,run,d,m,trim,columns=15){
 // The facing stones and the intrados have different tile units.
 const at=(u,t,z)=>{let [x,y]=ogive(u);return [x*(w+t*run),y*(h+t*run),z]};
 grid(64,1,(u,t)=>V(at(u,t,.018),m,1,u*columns,t));
 if(d>0)grid(64,1,(u,t)=>V(at(u,0,.019-t*d),trim,1,u*(columns+4),t*4));
 for(let k of [0,1])pipe(Array.from({length:65},(_,j)=>at(j/64,k,.033)),k?.018:.023,paleGold,5);
}
function starLattice(p,w,h,rows){
 // Interlaced octagons on a warm pane of glass.
 frame(p,0,1,()=>{
   box([0,0,-.035],[w,h,.034],starGlass);
   let step=w/rows,H=floor(h/step),dy=h/H;
   for(let j=0;j<H;j++)for(let i=0;i<rows;i++){
     let x=w*((i+.5)/rows-.5),y=h*((j+.5)/H-.5);
     const point=k=>[x+.49*step*cos((k+.5)*PI/4),y+.49*dy*sin((k+.5)*PI/4),0];
     for(let l=0;l<8;l++)beam(point(l),point(l+1),.026,.017,inkwood);
     if((i+j)%2===0)rosette([x,y,.012],.339*step,8,bronze,paleGold,.013,.917);
   }
   for(let s of both){box([s*w*.5,0,.012],[.052,h+.064,.076],timber);box([0,s*h*.5,.012],[w+.054,.054,.069],bronze)}
 });
}
function hangingStar(p,s=1,addGlow=false){
 frame(p,0,s,()=>{
   post(0,.385,0,.015,.499,bronze,5);post(0,.452,0,.044,.136,gold,8,.012);
   layers(O,[[-.185,.038,.178,gilded,.166],[-.011,.183,.044,bronze],[.033,.162,.279,starGlass,.167],[.312,.189,.041,gilded],[.353,.177,.125,bronze,.038]],8,PI/8);
   for(let j=0;j<8;j++){
     let a=(j+.5)*PI/4;
     cylinder(polar(a,.171,.029),polar(a,.171,.333),.013,.012,bronze,5);
     let x=polar(a,.188,.133);beam(polar(a-.781,.177,.018),x,.01,.018,gold);beam(polar(a-.785,.168,.324),x,.016,.02,gold);
   }
   ell([0,-.211,0],[.041,.073,.041],honey,7,5);
   if(addGlow)light([0,.154,0],.729*s,1.016*s);
 });
}
function gemCupola(y){
 const path=[[1.226,0,0],[1.282,.096,0],[1.421,.397,0],[1.455,.709,0],[1.378,1.041,0],[1.224,1.343,0],[.967,1.627,0],[.663,1.848,0],[.322,2.056,0],[.105,2.234,0],[.053,2.291,0]];
 const point=(a,t,off=0)=>{let [r,h]=curve(path,t);return polar(a,r+off,h+y)};
 // The dome is ornamented in gores: azure stars on a ground of deep blue,
 // with double-interlaced bands of gold following the changing curvature.
 grid(128,44,(u,v)=>V(point(u*TAU,v),azure,.92+.122*sin(PI*v),u*32,v*10));
 for(let j=0;j<16;j++){
   const angle=j*TAU/16;
   for(let s of both){
     const loc=t=>point(angle+s*.192*pow(sin(PI*t),.613),.107+.693*t,.021);
     pipe(Array.from({length:23},(_,i)=>loc(i/22)),.014,gilded,5);
     pipe(Array.from({length:23},(_,i)=>point(angle+s*.144*pow(sin(PI*i/22),.658),.147+.576*i/22,.031)),.021,cobalt,5);
   }
   frame(point(angle,.454,.025),halfPI-angle,1,()=>{
     discZ(O,.123,lapis,.023,12);rosette([0,0,.022],.14,8,faience,gilded,0,.768);
   });
   for(let i=0;i<5;i++)ell(point(angle,.147+i*.05,.034),.031,i%2?faience:paleGold,5,3);
 }
 // A folded crown where the tessellated gores meet the finial.
 for(let j=0;j<32;j++){
   const a=j*TAU/32,d=PI/32;
   grid(2,7,(u,t)=>V(point(a+d*(2*u-1)*(1-t),1-t*(.18+.035*(j%2)),.037),j%2?gilded:gold,.88+.164*u,u,t));
 }
 turned([0,y+2.196,0],[[0,.145],[.063,.147],[.116,.07],[.218,.036],[.366,.022],[.575,.014],[.672,.0]],paleGold,16);
 for(let h of [.246,.376,.492])ell([0,y+2.196+h,0],.123-.162*h,gilded,13,8);
 ell([0,y+2.788,0],.034,starGlass,8,6);
}
function archScreen(w,h,spring,m){
 const base=mat(K.light,0xfeb153);
 starLattice([0,spring*.5,0],w*1.906,spring,5);
 for(let j=0;j<28;j++){
   let a=j/28,b=(j+1)/28;
   const q=t=>{let [x,y]=ogive(t);return [w*x,spring+y*h,-.018]};
   tri([0,spring,0],q(a),q(b),base);
   beam([0,spring,.019],q(a),.021,.023,m);
 }
 frame([0,spring,.019],0,1,()=>bandArch(w,h,.081,0,cobalt,lapis));
 discZ([0,spring,.047],w*.447,lapis);rosette([0,spring,.077],w*.433,12,gilded,starGlass,0,.862);
 for(let s of both)box([s*(w+.044),spring*.5,.036],[.086,spring,.091],cobalt);
}
function iwan(){
 const spring=1.523,r=1.104,h=1.392;
 // Deep recess faced in tile, with a smaller perforated window at the back.
 box([0,1.696,-1.205],[3.241,3.406,1.209],lapis);
 tilePanel([0,1.576,-.591],2.293,3.073,8,marine);
 frame([0,.216,-.477],0,1,()=>archScreen(.71,.754,1.194,bronze));
 for(let s of both){
   box([s*1.401,1.617,-.333],[.579,3.233,.709],lapis);
   frame([s*1.098,.748,-.306],-s*halfPI,1,()=>tilePanel(O,.642,1.571,3,azure));
 }
 fillArch(r,h,spring,3.292,.006,.63,lapis,.01,lapis,ogive);
 frame([0,spring,.036],0,1,()=>{
   bandArch(r,h,.084,.631,faience,marine,18);
   bandArch(r+.086,h+.085,.216,0,azure,lapis,21);
   bandArch(r+.311,h+.301,.036,0,faience,lapis,27);
   for(let j=0;j<38;j++){
     let [x,y]=ogive((j+.5)/38);let px=x*(r-.041),py=y*(h-.019);
     let start=[px,py,-.423],end=offset(start,-.062*x,-.116,.038);
     cylinder(start,end,.104,.021,j%2?turquoise:paleGold,5);
   }
 });
 for(let s of both){
   for(let [d,w,m] of [[.034,.066,faience],[.187,.213,azure],[.313,.039,faience],[.412,.122,marine],[.519,.059,turquoise]]){
     const height=d>.35?3.243:spring;
     tilePanel([s*(r+d),height*.5,.064],w,height,1,m);
     box([s*(r+d+.5*w),height*.5,.069],[.02,height,.028],gold);
   }
   for(let j=0;j<5;j++){
     let y=2.519+.124*j,x=s*(1.089-.137*j);
     rosette([x,y,.054],.094,8,j%2?turquoise:gilded,faience,PI*.125,.84);
   }
   muzzle([s*1.197,3.032,.081],.207,.207,marine,8,true);
   // Slender attached columns, stopping at the spring line.
   let x=1.072*s;
   post(x,0,.104,.126,.239,gold,9,.102);
   turned([x,.211,.105],[[0,.119],[.062,.089],[.114,.077],[1.203,.077],[1.244,.101],[1.283,.083],[1.359,.139]],turquoise,16,8,.12,1.3);
   for(let y of [.189,.254,1.441,1.522])ring([x,y,.102],.112,.022,gilded,15);
   hangingStar([s*.889,1.181,.014],.641,true);
 }
 plinth(0,-.323,3.292,.73,[[3.254,.055,.044,paleGold],[3.309,.199,.023,cobalt],[3.508,.081,.073,turquoise],[3.588,.033,.102,lapis],[3.621,.024,-.015,paleGold]]);
 tilePanel([0,3.399,.084],3.373,.185,17,azure);
 for(let i=-9;i<=9;i++){
  const x=i*.174;rosette([x,3.416,.093],.064,6,faience,honey,0,.856);
 }
 for(let s of both){
   let x=s*1.623;
   post(x,0,.075,.064,3.673,turquoise,12);post(x,3.619,.075,.104,.099,gold,9,.052);finial([x,3.697,.075],.601,gold);
 }
 hangingStar([0,2.011,-.019],1.126,true);
 // Blue and honey-coloured ceramics continue around the corners to the rear.
 for(let s of both)frame([s*1.64,0,-1.184],s*halfPI,1,()=>{
   box([0,1.691,0],[1.486,3.281,.084],clayWall);
   tilePanel([0,2.348,.049],1.49,1.967,7,marine);
   frame([0,1.449,.092],0,1,()=>archScreen(.416,.523,1.068,timber));
 });
 frame([0,0,-1.844],PI,1,()=>{
   tilePanel([0,1.661,0],3.29,3.32,11,marine);
   for(let x of [-.906,0,.906])frame([x,.449,.024],0,1,()=>archScreen(.349,.613,1.433,timber));
   box([0,3.337,0],[3.332,.074,.134],paleGold);
 });
}
function gardenWing(s){
 frame([s*2.401,1.156,-1.418],0,1,()=>{
   courses(0,0,1.638,1.327,0,1.596,9,clayWall,.327);
   for(let k=0;k<4;k++)frame([k%2?.824*sin(k*halfPI):0,0,k%2?0:.693*cos(k*halfPI)],k*halfPI,1,()=>{
     const w=k%2?.622:.817;
     tilePanel([0,.742,.009],w*2,1.494,6,marine);
     for(let i of both)frame([i*w*.477,.102,.056],0,1,()=>{
       archScreen(w*.334,.426,.751,timber);
     });
     box([0,1.478,.025],[2*w,.037,.129],paleGold);
   });
   plinth(0,0,1.761,1.566,[[1.501,.073,.047,lapis],[1.574,.064,.071,turquoise],[1.638,.036,.096,paleGold]]);
   for(let j=0;j<8;j++){
     let x=(j-3.5)*.216;box([x,1.736,.738],[.162,.138,.082],cobalt);
     ell([x,1.807,.733],[.083,.077,.051],azure,6,3);
   }
   for(let z of [-.687,.687])finial([s*.788,1.681,z],.621);
 });
}
function poolJet(x,z,r,rise,base,central=false){
 let count=central?8:5;
 // An articulated family of parabolic water streams. The glassy cores scale
 // with the same envelope as the free droplets that travel along them.
 const at=(j,f)=>[r*f*cos(j*TAU/count),4*f*(1-f),r*f*sin(j*TAU/count)];
 mobile('fountain',()=>{
   for(let j=0;j<count;j++){
     let pts=Array.from({length:25},(_,i)=>at(j,i/24));
     pipe(pts,t=>(.011+.004*cos(16*t))*(1.-.51*t),glint,4);
   }
   cylinder([0,0,0],[0,1.22,0],.032,.018,glint,7);
 },[x,base,z],(m,dt,t,age)=>{m.scale.y=height(t,age)});
 function height(t,age){
   const time=age-.379*abs(x),active=smooth(0,1.191,time)*smooth(9.437,6.29,time);
   return rise*(.224+.045*sin(t*2.17+x)+active*(.91+.19*sin(3.181*time+x)));
 }
 eff((dot,t,age,seeds)=>{
   const y=height(t,age);
   for(let i=0;i<(central?327:144);i++){
     let [dx,h,dz,w,j,f]=seeds[i+87],time=(j+t*(.793+.277*f))%1;
     const a=i%count,p=at(a,time),spray=(.021+time*.030)*f;
     const qx=x+p[0]+dx*spray*.21,qy=base+y*p[1]+spray*h*.41,qz=z+p[2]+dz*spray*.23;
     dot(qx,qy,qz,w*.039,.522+.17*sin(j+8.17*t),6,i%3?[1.29,1.48,1.67]:[.49,1.11,1.36]);
     if(i%7===0)dot(qx,qy,qz,.158*w,.491,5,moonlit);
     if(i<75){
       let span=.019+time*.183;
       dot(x+dx*span*.106,base+1.269*y*(1.-time*time)+.039*h,z+dz*span*.106,.047*w,.867,6,moonlit);
     }
   }
   dot(x,base+.132,z,1.276*r,.559,1,[.33,1.53,1.57]);
 });
}
function poolDrop(x,z,h,w,depth){
 for(let s of both)box([x+s*(w*.5+.056),h*.5,z],[.091,h+.127,.197],lapis);
 for(let i=0;i<11;i++){
   grid(1,13,(u,v)=>{
    const dx=(i+u)/11-.5;
    const p=[x+dx*w*(1+.137*v),h-h*v*v,z+depth*(.903*v+.097*v*v)+.025*sin(i*2.66+v*3.721)];
    V(p,mat(K.waterfall,0x9ae7fc),1,(i+u)/11,v);
   });
 }
 eff((dot,t,age,seeds)=>{
   for(let i=0;i<117;i++){
     let [a,b,c,d,j,f]=seeds[i+192],v=(t*(1.567+f)+j)%1;
     dot(x+a*.056*w,.057+v*(1-v)*.674,z+depth+c*v*.049,.042*d,(1.-v)*.773,6,moonlit);
   }
   if(t>(garden.splashed||.52)){ripple(x,z+depth+.12,.533);garden.splashed=t+.86}
 });
}
function roseBeds(){
 // Four planted quadrants, separated by axial rills with a tiled octagon.
 plinth(0,1.34,6.789,2.428,[[-.187,1.092,0,turquoiseStone],[.905,.059,.017,lapis],[.962,.124,.061,faience]]);
 for(let s of both)for(let dir of both){
   let x=s*2.139,z=1.341+dir*.612;
   plinth(x,z,2.188,.772,[[1.061,.132,.011,turquoiseStone],[1.191,.058,.049,faience],[1.245,.026,-.044,mat(K.turf,0x2e5735)]]);
   for(let j=0;j<16;j++){
     let u=x+R(-.945,.96),v=z+R(-.251,.233),w=R(.126,.331),p=[u,1.267+R(.037,.134),v];
     shoot(p,w,.162,K.evergreen,pick(darkLeaves),70,.087);
     sprayBloom(offset(p,0,.126),j%4===0?[0xffe2bb,0xffffee]:orchid,21,w*.659,R(.061,.107));
   }
 }
 for(let j of [0,1])frame([0,1.094,1.34],j*halfPI,1,()=>{
   const length=j?6.664:2.49,depth=j?.312:.539;
   box(O,[depth,.037,length],poolBlue);
   for(let s of both){
    box([s*(depth*.5+.036),.041,0],[.091,.089,length],turquoise);
    box([s*(depth*.5+.036),.081,0],[.102,.047,length],paleGold);
   }
 });
 const p=[0,1.092,1.34];
 layers(p,[[0,1.246,.083,lapis],[.083,1.199,.114,turquoise],[.197,1.129,.028,poolBlue]],8,PI/8);
 for(let [r,h,m] of [[1.207,.194,faience],[1.173,.236,paleGold],[.36,.226,turquoise],[.521,.226,lapis],[.825,.226,glint]]){
   const q=polygon(offset(p,0,h),r,8,PI/8);
   for(let j=0;j<8;j++)beam(q[j],q[(j+1)%8],r>1?.077:.014,r>1?.079:.009,m);
 }
 for(let s of both){
   let x=s*2.563;
   layers([x,1.067,1.34],[[.072,.412,.201,lapis],[.263,.423,.067,faience],[.329,.363,.022,poolBlue]],8,PI/8);
   poolJet(x,1.34,.31,1.315,1.418);
   for(let z of [.373,2.289]){
     const x=s*3.273;
     post(x,1.061,z,.121,.267,lapis,8,.057);post(x,1.321,z,.109,.067,gilded,8);
     hangingStar([x,1.51,z],.685,z>1);
     finial([x,1.883,z],.381);
   }
   for(let x=1.038;x<3.294;x+=.732){
     const q=x*s;tilePanel([q,.698,2.567],.749,.413,3,azure);
     box([q,.919,2.573],[.759,.039,.062],paleGold);
     trail([[q-.152,1.245,2.208],[q-.127,1.147,2.521],[q+.029,1.003,2.664],[q+.068,R(.455,.838),2.708]],.12,orchid,.747,.063);
   }
 }
 poolJet(0,1.34,.815,1.826,1.326,true);
 box([0,1.151,2.466],[.657,.074,.349],poolBlue);
 poolDrop(0,2.531,1.183,.612,.551);
}
function fourRivers(){
 reserve(0,-1.346,3.279,1.354,0,true);reserve(0,1.343,3.472,1.223,0,true);
 plinth(0,-1.243,6.452,2.676,[[-.095,1.146,0,clayWall],[1.051,.055,.081,lapis],[1.106,.054,.123,faience]]);
 frame([0,1.159,-.029],0,1,iwan);
 frame([0,0,-2.115],0,.979,()=>{
  layers(O,[[.07,1.561,1.064,clayWall],[1.126,1.56,.103,lapis],[1.224,1.495,2.149,clayWall],[3.357,1.521,.108,lapis],[3.456,1.46,.437,cobalt],[3.893,1.463,.066,paleGold]],12,PI/12);
  for(let j=0;j<12;j++){
    const a=j*TAU/12;
    if(sin(a)<.03)frame(polar(a,1.446,1.243),halfPI-a,1,()=>{
     tilePanel([0,1.067,.01],.779,2.126,4,marine);
     frame([0,.314,.037],0,1,()=>archScreen(.248,.432,.955,bronze));
     box([0,.007,.051],[.806,.076,.183],faience);
    });
  }
  for(let j=0;j<24;j++){
    const a=j*TAU/24;frame(polar(a,1.445,3.665),halfPI-a,1,()=>{
      box(O,[.211,.36,.071],lapis);starLattice([0,0,.067],.123,.263,1);
    });
  }
  gemCupola(3.915);
 });
 for(let s of both)gardenWing(s);
 roseBeds();
 cypress(3.872,-.69,4.272,.481,.038);cypress(4.519,-.119,3.447,.424,-.017);cypress(3.598,-1.717,3.681,.357,-.026);cypress(-3.519,-1.918,3.844,.387,-.061);
 floweringTree(-3.786,-.534,3.021,[0xffbfd6,0xff7f9c,0xf2a5d7,0xe5c0ff],1);
 rockery([[-4.347,1.084,.733,.42],[-3.394,2.108,.559,.491],[-1.351,2.536,.442,.284],[1.324,2.478,.546,.29],[3.711,1.979,.684,.44],[4.593,.955,.777,.444],[5.012,-.669,.496,.524],[-4.149,-1.591,.496,.387]],
 [[-4.871,.409,.669,.633],[-3.906,.616,.971,.619],[-4.372,-.929,1.06,.739],[-3.672,1.741,.768,.541],[3.788,.592,.943,.622],[4.569,.331,.799,.591],[3.589,1.645,.819,.572],[4.028,-1.258,.869,.677]]);
 for(let s of both)for(let [x,z,r,h] of [[3.928,.627,.577,.822],[4.204,1.614,.568,.616],[4.947,.32,.466,.651],[3.596,2.166,.517,.64],[2.841,2.493,.519,.44],[1.65,2.623,.447,.39]])bouquet(s*x,z,r,orchid,h);
}
