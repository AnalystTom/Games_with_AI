// II. Lotus Stepwell — descending zigzag flights, deep chhajja eaves, a
// pierced stone screen, cusped openings and three open-sided chhatris.
const kesar=mat(K.stone,0xd57846),pinkStone=mat(K.rock,0xcc7445),agri=mat(K.stone,0xa44d2b),
      jaipur=mat(K.porcelain,0xee995a),sandstone=mat(K.stone,0xedb679),saffron=mat(K.lacquer,0xe84911),
      carved=mat(K.porcelain,0xffca89),lotusRed=mat(K.wood,0x82311d),terra=mat(K.stone,0x8b391b);
function cusps(t){
 const a=PI*t,u=2*abs(t-.5),f=1-.092*pow(abs(sin(5*PI*t)),.69);
 return [f*cos(a),sin(a)*f*(.867+.133*(1-u))];
}
function jali(w,h,d){
 for(let j of [0,h])box([0,j,0],[w,.048,d*1.32],sandstone);
 for(let x of [-w*.5,w*.5])box([x,h*.5,0],[.054,h,d],kesar);
 let n=ceil(w/.161),r=w/n;
 for(let j=0;j<n;j++){
   let x=(j+.5)*r-.5*w;
   for(let a of both)for(let b of both)beam([x,h*(.5+.459*a),0],[x+r*.5*b,h*.5,0],d*.83,.024,jaipur);
   box([x,h*.5,0],[.026,h,.021],kesar);
 }
}
function festoon(a,b,sag,r=.053){
 let count=ceil(len(sub(a,b))/(r*1.394));
 const f=t=>offset(mix(a,b,t),0,-sag*4*t*(1-t),.066*sin(PI*t));
 for(let j=0;j<=count;j++){
   let q=f(j/count),hue=j%5===0?0xd32812:j%5===1?0xffbf17:0xff7211;
   ell(q,[r,r*1.109,r],mat(K.flower,hue),7,4);
   if(j%2===1)folded(q,j*2.4,r*1.676,r*.41,-1.19,mat(K.evergreen,pick(grove)));
 }
 for(let t of [.016,.5,.984]){
   let p=f(t);post(...offset(p,0,-.103),r*.43,.117,gilded,5);
   turned(offset(p,0,-.179),[[0,.078],[.026,.078],[.056,.046],[.096,.026]],gold,8);
   ell(offset(p,0,-.176),.019,gold,6,4);
 }
}
function carvedPillar(x,z){
 frame([x,0,z],0,1,()=>{
   plinth(0,0,.274,.274,[[0,.082,.043,kesar],[.082,.058,.025,sandstone],[.14,.248,-.006,agri],[.388,.071,.016,jaipur],[.459,.051,.041,sandstone],[.508,.067,.013,kesar]]);
   layers(O,[[.555,.156,.081,jaipur,.115],[.624,.126,.468,kesar,.105],[1.082,.118,.081,sandstone,.143],[1.147,.174,.089,agri,.146],[1.222,.128,.089,jaipur,.205]],8,.3927);
   for(let j=0;j<8;j++){
     let a=j*PI/4;
     cylinder(polar(a,.115,.627),polar(a,.104,1.113),.014,.011,sandstone,5,false);
   }
   for(let h of [.578,.686,1.075,1.117,1.25])ring([0,h,0],h>1.22?.169:h<.6?.155:.123,.018,h===.578?honey:carved,12);
   for(let j=0;j<4;j++)frame(O,j*halfPI,1,()=>{
     rosette([0,.261,.142],.101,8,carved,gilded,0,.815);
     for(let i=0;i<3;i++)box([0,1.322+i*.061,.203+.047*i],[.143,.072,.202+.079*i],i===1?kesar:sandstone);
     beam([0,1.076,.104],[0,1.484,.53],.084,.059,kesar);
     rosette([0,1.337,.312],.087,6,agri,carved);
   });
   plinth(0,0,.422,.422,[[1.301,.064,0,kesar],[1.365,.091,.031,jaipur],[1.456,.081,.089,sandstone]]);
 });
}
function kalash(p,s){
 frame(p,0,s,()=>{
   turned(O,[[0,.21],[.058,.191],[.107,.097],[.171,.083],[.267,.166],[.35,.152],[.417,.068],[.464,.134],[.51,.055],[.685,.032],[.784,0]],gilded,18);
   for(let j=0;j<14;j++){
     let a=j*TAU/14;
     tri(polar(a-.18,.075,.376),polar(a+.18,.075,.376),polar(a,.182,.569),j%2?gold:honey);
   }
   ell([0,.61,0],.065,gold,10,5);
 });
}
function lotusDome(y,s,central){
 frame([0,y,0],0,s,()=>{
   layers(O,[[0,1.14,.086,agri],[.086,1.162,.107,jaipur,1.061],[.193,1.068,.072,sandstone],[.263,1.063,.142,kesar],[.406,1.091,.046,carved]],16,PI/16);
   for(let j=0;j<32;j++){
     let a=j*PI/16;
     frame(polar(a,1.047,.336),halfPI-a,1,()=>rosette(O,.085,6,gold,sandstone,0,.783));
   }
   const m=central?jaipur:sandstone;
   const profile=[[.432,.913],[.479,.966],[.604,1.009],[.76,1.014],[.934,.969],[1.075,.883],[1.212,.732],[1.317,.543],[1.414,.31],[1.547,.167],[1.65,.073],[1.661,0]];
   turned(O,profile,m,112,28,.037);
   for(let i=0;i<28;i++){
     let a=i*TAU/28;
     const rib=profile.slice(0,-1).map(([y,r])=>polar(a,r+.011,y));
     pipe(rib,[.023,.011],i%2?carved:honey,5);
     const leaf=t=>[.438+.29*t,.912+.092*sin(t*PI*.58)];
     let r=PI/28;
     grid(2,5,(v,t)=>{
       let [y,d]=leaf(t),angle=a+r+.89*r*(2*v-1)*sin(t*PI);
       V(polar(angle,d+.074+.011*cos(6*v),y),i%2?kesar:gilded,.81+.21*t,v,t);
     });
   }
   turned([0,1.402,0],[[0,.367],[.045,.379],[.098,.275],[.176,.172],[.261,.108]],gold,48,16,.21);
   for(let j=0;j<18;j++){
     let a=j*TAU/18;
     tri(polar(a-.183,.252,1.55),polar(a+.182,.252,1.55),polar(a,.489,1.362),j%2?gold:honey);
   }
   kalash([0,1.562,0],.814);
 });
}
function chhatri(p,scale,central){
 frame(p,0,scale,()=>{
   plinth(0,0,2.041,2.041,[[0,.082,.157,agri],[.082,.118,.092,kesar],[.2,.044,.143,carved]]);
   frame([0,.245,0],0,1,()=>{
    for(let x of both)for(let z of both)carvedPillar(x*.917,z*.917);
    for(let j=0;j<4;j++)frame(O,j*halfPI,1,()=>{
      fillArch(.874,.593,.967,1.543,1.016,.196,kesar,.069,carved,cusps);
      for(let s of both)rosette([.661*s,1.364,1.024],.101,10,carved,gold,.15,.694);
      if(!central||j!==0)frame([0,.043,.927],0,1,()=>jali(1.548,.305,.064));
      if(j!==2)festoon([-.879,1.406,1.072],[.879,1.406,1.072],.368,.061);
      box([0,1.527,.991],[2.222,.085,.21],agri);
      for(let i=-6;i<=6;i++){
        let x=i*.172;
        beam([x,1.486,1.046],[x,1.662,1.336],.081,.085,i%2?kesar:sandstone);
        if(i%2)box([x,1.566,1.188],[.108,.045,.324],kesar);
      }
    });
    if(central){
      post(0,1.16,0,.019,.488,gilded,8);
      turned([0,.777,0],[[.0,.244],[.044,.233],[.121,.185],[.284,.137],[.353,.042]],gilded,24,8,.067);
      ring([0,.791,0],.261,.021,bronze,24);ell([0,.763,0],.052,gold,8,5);
      turned([0,0,0],[[0,.414],[.126,.381],[.143,.23],[.227,.212],[.31,.33]],bronze,19);
      for(let i=0;i<11;i++)flameTongue(polar(i*2.4,i?.196:0,.273),i?.234:.413,.082);
      light([0,.623,0],1.394,1.23);
    }else{brazier(O,1.156);}
   });
   for(let j=0;j<4;j++)frame(O,j*halfPI,1,()=>{
     quad([-1.482,1.916,1.482],[1.482,1.916,1.482],[.986,2.144,.986],[-.986,2.144,.986],sandstone);
     box([0,1.862,1.436],[2.961,.102,.102],kesar);box([0,1.821,1.449],[2.986,.036,.126],carved);
     for(let i=-9;i<10;i++){
        let x=i*.134;box([x,2.102,1.161],[.098,.178,.12],i%2?jaipur:agri);
        if(i%2===0)ell([x,2.206,1.16],[.069,.086,.062],sandstone,6,4);
     }
     for(let j=-7;j<=7;j++)if(j%2===0)ell([.194*j,1.782,1.439],[.038,.068,.038],gold,6,4);
   });
   box([0,1.94,0],[2.432,.291,2.429],kesar);
   for(let x of both)for(let z of both)frame([1.147*x,2.079,1.147*z],0,1,()=>{
     post(0,0,0,.139,.284,sandstone,8,.132);ell([0,.321,0],[.146,.155,.146],kesar,11,6);kalash([0,.436,0],.481);
   });
   lotusDome(2.093,.939,central);
 });
}
function diya(p,size,delay=0,permanent=false){
 frame(p,0,size,()=>{
   turned(O,[[0,.068],[.039,.123],[.069,.141],[.074,.128],[.066,.028]],terra,11);
   ring([0,.067,0],.133,.012,gold,11);
   flameTongue([.013,.067,0],.189,.047,.69,permanent?K.fire:K.wick,delay);
   if(permanent||delay>=0)garden.wicks.push([...world([.002,.168,.009]),size,permanent?-1:delay]);
 });
}
function baoriWall(w,h,depth,levels,cells){
 // A serrated cross-section at every landing. The flights alternate direction,
 // so pairs of stairs meet underneath the preceding level's low points.
 const dh=h/levels,dz=depth/levels;
 for(let j=0;j<levels;j++){
   const y=j*dh,z=-j*dz,W=w+(levels===3?j*dz*2:0),count=cells+(levels===3&&j>0?1:0);
   const bays=count*12,step=W/bays;
   box([0,y*.5+dh*.5-.046,z-dz*.878],[W,y+dh+.092,dz*.287],agri);
   for(let i=0;i<bays;i++){
     const x=(i+.5)*step-W*.5,v=(i+6*(j%2))%12,k=min(v,11-v),height=dh*(k+1)/6;
     const front=z+(k===5?.079:0),d=dz*(k===5?1.17:.943);
     box([x,(y+height-.142)*.5,front-d*.5],[step+.001,y+height+.142,d],shade(kesar,R(.821,1.05)));
     box([x,y+height-.024,front-d*.5+.013],[step+.002,.044,d+.031],shade(sandstone,R(.88,1.032)));
     if(k===5&&v===5){
       const x1=x+step*.5;
       box([x1,y+height*.39,front+.014],[step*1.565,.31,.032],agri);
       rosette([x1,y+height*.42,front+.039],step*.623,8,carved,gold,PI/8,.91);
       if(levels!==3||abs(x1)>.674)diya([x1,y+height+.001,front-.08],.652,(levels-1-j)*.73+.19*abs(x1)+.28);
     }
   }
   box([0,y+dh-.018,z-dz*.914],[W,.036,dz*.197],jaipur);
 }
}
function stepwell(){
 garden.wicks=[];
 const lift=1.83,inner=1.671,z0=1.167;
 reserve(0,-1.578,3.631,1.239,0,true);reserve(0,1.041,1.917,2.119,0,true);
 for(let s of both)reserve(s*2.581,.985,1.02,1.792,0,true);
 // A three-sided stepped tank, left open to the water in front.
 courses(0,-1.637,6.704,2.443,-.244,1.972,8,kesar,.628);
 plinth(0,-1.637,6.691,2.47,[[1.581,.099,.021,agri],[1.68,.078,.091,kesar],[1.758,.076,.137,sandstone]]);
 frame([0,0,z0],0,1,()=>baoriWall(3.42,lift,1.601,3,2));
 for(let s of both){
   frame([s*inner,0,1.139],-s*halfPI,1,()=>baoriWall(3.08,lift,1.604,4,2));
   courses(s*3.391,1.089,.315,3.24,-.083,1.826,9,kesar,.51);
   box([s*3.366,1.771,1.073],[.462,.128,3.32],sandstone);
   for(let i=0;i<4;i++){
     let x=s*(inner+(i+.5)*.4),h=(i+1)*lift*.25,z=2.71;
     box([x,(h-.149)*.5,z],[.409,h+.149,.263],agri);
     box([x,h-.067,z],[.436,.105,.298],kesar);box([x,h-.016,z],[.447,.033,.316],sandstone);
     for(let j=0;j<=i;j++)rosette([x,.186+.411*j,z+.144],.126,8,jaipur,gilded,.52,.689);
     diya([x,h,z],.719,(3-i)*.541+1.243);
   }
   for(let i=0;i<8;i++)frame([s*3.399,1.844,2.274-i*.608],0,.887,()=>{
     post(0,.0,0,.169,.153,agri,8,.107);post(0,.147,0,.086,.142,jaipur,8,.128);
     diya([0,.274,0],1.014,i*.164+.73,i%5===0);
   });
   for(let i=0;i<4;i++)box([s*3.398,1.91,1.99-i*.596],[.17,.124,.62],kesar);
   // A fine pierced parapet and a line of shallow arches behind the tank.
   for(let i=0;i<3;i++){
     let x=s*(1.411+i*.739);
     frame([x,1.943,-2.374],0,1,()=>{
       carvedPillar(.341*s,0);fillArch(.358,.313,.838,1.222,.08,.173,kesar,.034,sandstone,cusps);
       box([0,1.273,.0],[.79,.132,.401],agri);box([0,1.359,0],[.843,.095,.589],sandstone);
       frame([0,1.391,0],0,1,()=>jali(.78,.284,.102));
     });
   }
   frame([s*1.63,1.856,-.367],0,1,()=>jali(1.026,.319,.107));
   frame([s*2.489,1.839,-.573],0,1,()=>{
     plinth(0,0,1.667,1.664,[[0,.108,.065,agri],[.108,.059,.163,sandstone]]);
     chhatri([0,.166,0],.531,false);
   });
   frame([s*1.263,1.84,-.345],0,1,()=>brazier(O,.796));
 }
 // The centre flight goes all the way down to a single submerged landing.
 stoneRun([0,lift,-.409],.851,1.83,2.471,17,kesar,sandstone);
 for(let j=0;j<6;j++)for(let s of both){
   const i=j*3;diya([s*.512,2.041-i*1.83/17,-.336+i*2.471/17],.671,.397*j);
 }
 tread([0,.062,2.185],0,1.494,.409,.189,0xcca170);
 chhatri([0,1.834,-1.437],.978,true);
 floweringTree(-4.343,-1.258,3.758,goldenReds,1);
 datePalm(4.031,-1.387,3.464,1.028,.091);datePalm(4.73,-.611,2.491,.743,.185);
 rockery([[-4.333,1.873,.629,.331],[-3.844,2.272,.546,.372],[-5.174,.345,.577,.492],[-4.792,-.922,.609,.623],[4.211,1.829,.637,.44],[4.981,.757,.652,.317],[5.142,-.682,.547,.421],[4.004,-2.076,.579,.499],[-3.97,-2.158,.745,.544]],
 [[3.856,-.53,1.29,.712],[4.647,.143,.921,.762],[5.124,1.037,.646,.532],[-4.628,.031,1.021,.765],[-4.174,.777,.667,.523],[-4.973,.974,.665,.639],[-4.716,-1.174,.941,.616],[-3.811,-2.016,1.22,.653]]);
 for(let s of both){
   for(let [x,z,r,h] of [[3.97,1.678,.621,1.287],[4.386,1.05,.48,.961],[4.836,.71,.466,.674],[4.027,-.479,.481,1.317],[3.749,2.318,.461,.609]])bouquet(x*s,z,r,hotFlowers,h);
   for(let j=0;j<5;j++){
     let z=.461*j+.581;
     trail([[s*3.77,1.037,z],[s*3.63,1.633,z-.19],[s*3.494,1.867,z+.13],[s*3.147,1.42-j*.11,z+.12]],.111,hotFlowers,.77,.061);
   }
   for(let i=0;i<5;i++)diya([s*(.83+.261*i),1.864,-.516],.59,i*.251+.074);
 }
 // Clay lamps drift between the lotuses as the light travels down the steps.
 for(let j=0;j<20;j++){
   const a=j*2.4,x=j%2===0?-1:1,rad=.197+1.52*((j*.381966)%1),dep=2.461+(j%5)*.382+R(-.026,.056),delay=1.347+j*.134;
   let m=mobile('diya',()=>{
     turned(O,[[0,.088],[.025,.13],[.053,.141],[.068,.126]],terra,13);
     post(0,.05,0,.115,.011,honey,12);flameTongue([0,.038,0],.198,.042);
     for(let j=0;j<10;j++)ell(polar(j*.628,.119,.065),.03,mat(K.flower,j%2?0xff8915:0xd2271f),4,3);
   },[0,.039,2.75],(m,dt,t,age)=>{
     const k=(age-delay),progress=clamp(k/6.177),r=j<4?.738:smooth(0,.56,k)*smooth(10,7.388,k)*.748;
     m.visible=r>.01;if(!m.visible)return;
     m.scale.setScalar(r);m.position.set(x*rad+.087*cos(t+j)+(j>=4?.756*x*progress:0),.018+.009*sin(2.336*t+j),dep+.148*sin(t*.48+a)+(j>=4?1.499*progress-.448:0));
     if(t>(m.userData.next||1)&&j%4===1){ripple(m.position.x,m.position.z,.251);m.userData.next=t+2.65}
   });
   m.visible=false;eff(dot=>{if(m.visible)dot(m.position.x,.128,m.position.z+.026,.886*m.scale.x,.92,1,flame)});
 }
 eff((dot,t,age,seeds)=>{
  for(let [x,y,z,s,delay] of garden.wicks){
    let light=delay<0?.797:smooth(0,.258,age-delay)*smooth(9.,6.,age),a=light*(.87+.104*sin(8*t+x*3+z*5));
    dot(x,y,z+.034,1.233*s,a,1,[1.97,.754,.12]);dot(x,y+.016,z+.041,.121*s,a*.96,6,[2.721,1.632,.588]);
  }
  for(let j=0;j<143;j++){
   let [x,y,z,w,p,f]=seeds[j],h=(t*(.167+f*.076)+p)%1,fade=sin(PI*h);
   dot(.573*x+.688*sin(h*3.9+p),.174+3.986*(1-h),z*.34+.88+.51*cos(t*.58+p),.073*w,fade*(.42+.54*smooth(0,.6,age)*smooth(8,3,age)),2,j%2?0xff8824:0xff5853,p+t*2.61);
  }
 });
}
