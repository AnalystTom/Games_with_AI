// I. Ember Grove. Wattle, oak logs, a thick thatch with a bound ridge, and
// ornaments cut into the gable, not a substitution of one roof for another.
const madder=mat(K.lacquer,0xb5351b),flax=mat(K.wood,0xf6d69a),warmPine=mat(K.wood,0xab632e),cutOak=mat(K.wood,0xc5894a);
function gableHead(p,reverse){
 frame(p,0,[reverse,1,1],()=>{
   let pts=[[0,0],[.146,.221],[.233,.396],[.254,.338],[.392,.343],[.571,.225],[.521,.136],[.361,.169],[.26,.178],[.158,.037],[.106,-.066]];
   let map=([x,y],s)=>[x,y,s*.054];
   for(let j=0;j<pts.length;j++){
    let a=pts[j],b=pts[(j+1)%pts.length];
    quad(map(a,-1),map(b,-1),map(b,1),map(a,1),cutOak);
    for(let s of both)tri(map(a,s),map(b,s),map([.266,.23],s),warmPine);
   }
   for(let s of both)ell([.323,.268,s*.055],.023,ebony,6,4);
   for(let i=0;i<4;i++)beam([.039+i*.045,.081+i*.047,.005],[-.012+i*.04,.202+i*.046,.005],.089,.042,oak);
 });
}
function bindRoof(){
 const w=1.858,d=1.651,base=1.448,rise=2.11;
 for(let s of both){
   // The thatch is laid in courses of bundles, each spilling slightly over the next.
   function line(t,z,off=0){return [s*(t*w+.67*off),base+rise*(1-t)-.107*sin(t*PI)+.127*(z/d)**4+.74*off,z]}
   const straw=mat(K.straw,0xc6964d);
   grid(9,39,(u,v)=>V(line(u,(2*v-1)*d,-.092),inkwood,.75));
   for(let i=0;i<68;i++){
     let z=(i/34-1)*d,u=z+d/34,end=1+R(-.019,.014),col=shade(straw,R(.679,1.074));
     grid(9,2,(t,v)=>V(line(t*end,lerp(z,u,v),.063+.022*sin(v*PI)),col,.77+.222*t,z+v*.051,t));
     quad(line(end,z,-.112),line(end,z,.082),line(end,u,.08),line(end,u,-.108),shade(col,.71));
     for(let j=0;j<5;j++){
       const a=lerp(z,u,j*.2),q=R(.08,.123),v=R(.18,.65),p0=line(v,a,q*.71),p1=line(v+.17,a+.005,q),p2=line(end+R(-.017,.027),a+.005,q);
       pipe([p0,p1,p2],[R(.006,.014),.006],shade(col,R(.66,1.37)),3);
     }
     if(i%3===0){
       cylinder(line(.041,z,-.132),line(end-.027,z,-.142),.036,.031,timber,6);
       cylinder(line(1,z,-.14),line(1.027,z,-.14),.034,.03,cutOak,7);
     }
   }
   for(let t of [.147,.359,.62,.858]){
     let pts=Array.from({length:16},(_,k)=>line(t,(k/7.5-1)*d,.118));
     pipe(pts,.026,oak,6);
     for(let z of [-1.52,-.784,0,.784,1.52])ring(line(t,z,.119),.039,.009,cutOak,8,Z);
   }
   for(let z of [-1.147,-.37,.372,1.147]){
     pipe([line(.34,z,.117),line(.082,z,.096),line(-.082,z,.052)],[.065,.037],timber,6);
   }
   for(let face of both){
     let z=face*(d+.023);
     let a=line(1.054,z,-.04),b=line(-.061,z,-.04);
     beam(a,b,.126,.185,timber);beam(offset(a,0,.068),offset(b,0,.068),.144,.083,cutOak);
     for(let j=1;j<=15;j++){
       let v=(j-.33)/16,pt=offset(mix(a,b,v),0,.004,face*.077);
       const A=offset(pt,.044,0),B=offset(pt,-.044,0),C=offset(pt,0,.061),D=offset(pt,0,-.061);
       quad(A,C,B,D,j%2===0?flax:madder);
     }
     const horse=offset(b,s*.004,-.079,0);
     beam(offset(b,s*.044,-.094,0),offset(horse,-s*.174,.163,.002),.112,.151,warmPine);
     gableHead(horse,-s);
   }
 }
 const ridge=Array.from({length:24},(_,j)=>{let z=j/11.5-1;return [0,base+rise+.069+.133*z**4,z*d]});
 pipe(ridge,.138,mat(K.straw,0xb37738),10);
 for(let j=0;j<15;j++)ring(curve(ridge,(j+.5)/15),.143,.02,timber,13,Z);
}
function logHall(x,z,y,yaw){
 const w=1.382,d=1.172;
 reserve(x,z,1.482,1.452,yaw,true);
 reserve(x+sin(yaw)*1.63,z+cos(yaw)*1.63,.709,.39,yaw,true);
 frame([x,y,z],yaw,1,()=>{
   courses(0,0,2.781,2.435,-.532,.522,2,granite);
   for(let j=0;j<10;j++){
     let h=.071+.158*j,col=shade(oak,R(.84,1.156));
     for(let s of both){
       cylinder([-w-.184,h,s*d],[w+.182,h,s*d],.098,.094,col,9);
       cylinder([s*w,h+.071,-d-.189],[s*w,h+.071,d+.187],.096,.086,col,9);
       for(let f of both){
         cylinder([s*w,h+.071,f*(d+.184)],[s*w,h+.071,f*(d+.207)],.083,.083,shade(cutOak,R(.73,1.14)),9);
         cylinder([s*(w+.173),h,f*d],[s*(w+.198),h,f*d],.084,.08,cutOak,9);
       }
     }
   }
   for(let side of both)frame([0,0,side*d],side<0?PI:0,1,()=>{
     for(let j=0;j<14;j++){
       let h=j*.147+1.603,r=1.59*(1-j/14);
       cylinder([-r,h,0],[r,h,0],.087,.091,shade(timber,R(.847,1.096)),8);
     }
     for(let s of both){
       beam([s*1.501,1.57,.117],[0,3.364,.117],.127,.123,oak);
       beam([s*1.143,1.726,.116],[0,3.133,.116],.077,.058,cutOak);
       for(let i=0;i<6;i++){
         let h=.59+.063*i;
         box([s*.882,h,.123],[.579,.065,.084],i%2?oak:cutOak);
       }
       let h=.701;
       box([s*.9,h+.214,.12],[.468,.502,.086],mat(K.light,0xffa034));
       for(let j=-1;j<=1;j++)box([s*.899+j*.223,.927,.177],[.038,.566,.052],inkwood);
       for(let z of [.665,.93,1.201])box([s*.9,z,.182],[.534,.048,.053],timber);
       box([s*.9,1.266,.183],[.651,.067,.184],cutOak);
       box([s*.9,.634,.194],[.613,.068,.214],warmPine);
       if(side===1)light([s*.89,.91,.209],.48,.678);
     }
     box([0,1.535,.114],[3.058,.193,.158],madder);
     for(let j of [-1,1])chevrons([0,1.533+j*.063,.196],2.883,-j*.114,16,flax,true);
     for(let j of [-1,1])box([0,1.53+.112*j,.134],[3.216,.044,.202],warmPine);
     // A circular six-petal carving with a gilt heart.
     muzzle([0,2.294,.141],.394,.394,cutOak,6);discZ([0,2.294,.194],.316,madder);
     rosette([0,2.294,.216],.294,6,flax,gilded,.5*PI,.886);
     if(side>0){
       box([0,.712,.126],[.793,1.372,.112],ebony);
       box([0,.681,.195],[.717,1.262,.041],mat(K.paper,0xd2712d));
       for(let side of both){
         box([side*.31,.681,.226],[.123,1.218,.061],oak);
         for(let h of [.103,.546,1.205])box([side*.31,h,.267],[.124,.039,.027],timber);
       }
       for(let i=0;i<5;i++)box([0,.059+i*.035,.233],[.504,.044,.021],shade(timber,.71+.074*i));
       for(let s of both){
         box([.409*s,.681,.256],[.113,1.406,.207],cutOak);box([.409*s,.686,.377],[.065,1.384,.035],madder);
         for(let j=0;j<7;j++)rosette([.413*s,.159+j*.168,.415],.058,4,flax,null,0,1);
         frame([s*.37,0,.257],s*1.108,1,()=>{
           for(let j=0;j<4;j++)box([-s*(.045+j*.085),.67,0],[.083,1.268,.053],shade(oak,R(.79,1.07)));
           for(let h of [.19,1.02])box([-s*.178,h,.031],[.362,.049,.029],bronze);
         });
       }
       box([0,1.37,.258],[1.019,.147,.314],timber);light([0,.702,.624],.733,.982);
       for(let i=0;i<6;i++)box([0,-.016,.163+i*.129],[1.121,.087,.126],shade(warmPine,R(.75,1.071)));
       for(let s of both)for(let j of [0,1])post(.493*s,-.714,j*.638+.161,.062,.754,timber);
     }
   });
   for(let s of both){
    for(let z of [-.537,.537]){
      box([s*(w+.082),.826,z],[.035,.62,.549],mat(K.light,0xffa039));
      for(let a of [-1,0,1]){
        box([s*(w+.115),.826,.261*a+z],[.084,.656,.042],timber);
        box([s*(w+.116),.826+.29*a,z],[.083,.044,.584],oak);
      }
    }
   }
   bindRoof();garden.vent=world([0,3.689,-.91]);
 });
}
function totem(x,z,s,angle){
 const o=ground(x,z,-.09);reserve(x,z,.169*s);
 frame(o,angle,s,()=>{
   layers(O,[[0,.173,.31,timber,.145],[.302,.139,.768,oak,.14],[1.055,.163,.107,warmPine,.176],[1.157,.169,.359,warmPine,.17],[1.514,.17,.031,oak],[1.544,.169,.117,oak,.127]],6,PI/6);
   for(let j=0;j<6;j++){
     const t=.381+j*.12;post(0,t,0,.147,.021,j%2?madder:cutOak,8);
   }
   for(let d of both){
    const x=.063*d;beam([0,1.421,.162],[.124*d,1.44,.126],.036,.043,oak);
    ell([x,1.39,.153],[.042,.018,.011],ebony,7,4);
    tri([0,1.322,.191],[x*1.71,1.283,.154],[0,1.152,.165],shade(oak,.79));
    beam([0,1.317,.181],[x*1.573,1.277,.144],.023,.023,timber);
   }
   box([0,1.371,.171],[.035,.139,.046],cutOak);rosette([0,.772,.162],.111,6,flax,madder,0,.85);
   post(0,1.064,0,.167,.052,shade(madder,.793),9);
   for(let j=0;j<2;j++){
     const c=mat(K.linen,j?0xbe2412:0xe49840);
     grid(1,9,(u,v)=>V([.113+.06*u+.232*v,1.097-v*(.35+.26*j),.125+.03*sin(v*6+j)],c,1,u,v,j));
   }
 });
}
function wattle(path){
 const pts=path.map(([x,z])=>ground(x,z,-.157)),L=pts.length;
 for(let i=0;i<L;i++){
    let [x,y,z]=pts[i],h=R(.83,1.232);post(x,y,z,.087,h,shade(oak,R(.731,1.126)),8,.075);post(x,y+h,z,.077,.14,cutOak,8,.009);
    for(let h of [.33,.65])ring([x,y+h,z],.098,.013,cutOak,9);
 }
 for(let j=0;j<8;j++){
   const weave=pts.map((p,i)=>{let a=unit(cross(UP,sub(pts[min(L-1,i+1)],pts[max(0,i-1)])));return madd(offset(p,0,.27+j*.051),a,(i+j)%2?.094:-.094)});
   pipe(weave,.025,shade(timber,R(.78,1.721)),5,L*4);
 }
}
function councilFire(x,z){
 const p=ground(x,z,.033);garden.hearth=p;reserve(x,z,.633);
 frame(p,0,1,()=>{
   slab([0,-.231,0],.633,13,.213,mat(K.stone,0x514336));
   for(let j=0;j<13;j++)boulder(polar(TAU*j/13,.477,.03),.181,.158,.135,pick(rocks),2);
   for(let j=0;j<9;j++){
     let a=j*2.398;let p=polar(a,.374,.069),q=polar(a+2.249,.097,R(.41,.566));
     cylinder(p,q,.078,.051,ebony,6);cylinder(p,mix(p,q,.091),.079,.079,warmPine,6);
   }
   for(let j=0;j<26;j++)flameTongue(polar(2.399*j,R(.013,.233),.162),j<4?R(.57,.862):R(.218,.584),R(.057,.114));
   light([0,.551,0],2.328,2.22);light([0,.24,.247],.631,1.124);
 });
}
function willowWreath(){
 ring([0,.066,0],.263,.048,mat(K.evergreen,0x446725),21);
 for(let j=0;j<29;j++){
   const a=j*2.3999,q=polar(a,R(.219,.307),R(.057,.116));
   folded(q,a+.15,.15,.043,.35,mat(K.evergreen,pick(greens)));
   floret(q,R(.042,.076),mat(K.flower,pick([0xffeeee,0xf5ca38,0xe53428,0x8da8fe,0xff8521])),a,.036,6);
 }
 post(0,.013,0,.161,.045,timber);post(0,.048,0,.044,.187,flax);flameTongue([0,.226,0],.176,.039);
}
function logPier(){
 const pts=[[1.58,1.088,.901],[1.836,.866,1.352],[1.731,.652,1.887],[1.277,.423,2.365],[1.12,.21,2.938]];
 stairs(pts,12,.927);
 frame([1.082,.18,3.081],-.133,1,()=>{
  for(let i=0;i<7;i++)box([0,0,.163*i],[1.591+R(-.062,.073),.083,.156],shade(oak,R(.718,1.2)));
  for(let s of both){
    box([s*.534,-.091,.463],[.123,.118,1.22],timber);
    for(let z of [.03,.951]){
       post(s*.688,-.392,z,.071,.795,timber,9);post(s*.688,.388,z,.074,.036,cutOak);
       for(let i=0;i<4;i++)ring([s*.688,.211+i*.019,z],.076,.014,warmPine,10);
    }
  }
 });
}
function emberGrove(){
 logHall(1.11,-.815,1.111,.268);elderOak(-2.055,-.74,1.108,-.034);
 birch(3.456,-.493,3.647,.673);birch(3.737,-.872,4.371,.147);birch(4.467,-.465,3.154,.447);
 logPier();councilFire(-.941,1.257);
 wattle([[-4.66,1.057],[-4.225,1.31],[-3.814,1.33],[-3.43,1.546],[-3.063,1.444],[-2.726,1.113]]);
 wattle([[2.787,.39],[3.167,.681],[3.569,.96],[3.946,.934],[4.364,.715],[4.814,.478]]);
 wattle([[-3.585,-1.436],[-3.108,-1.824],[-2.635,-2.21],[-2.205,-2.31],[-1.718,-2.304],[-1.246,-2.303],[-.847,-2.215]]);
 for(let a of [[-2.463,.914,1.136,.29],[.135,1.087,1.085,.066],[-3.807,1.178,.86,.238],[2.71,.845,.828,-.289],[3.351,1.312,.677,-.393]])totem(...a);
 rockery([[-4.628,.223,.684,.536],[-3.853,1.538,.582,.29],[-3.126,2.283,.613,.329],[-1.892,2.074,.56,.394],[.317,2.185,.434,.31],[2.199,1.921,.475,.37],[3.412,1.778,.719,.392],[4.376,.76,.59,.48],[4.882,-.619,.588,.558],[-3.144,-1.573,.653,.577],[-1.29,-1.862,.621,.519],[3.194,-1.73,.622,.6]],
 [[-4.126,-.411,1.275,.884,K.needle],[-3.041,-.624,.688,.68],[-4.505,.878,.736,.63,K.needle],[-3.441,1.913,.57,.497,K.needle],[-2.315,1.806,.394,.433],[-1.514,-1.741,1.111,.723,K.needle],[-.812,.039,.654,.493,K.needle],[.777,1.24,.472,.466],[2.623,1.71,.523,.482],[3.668,1.51,.587,.57,K.needle],[4.718,.276,1.068,.815,K.needle],[3.239,-1.455,1.363,.772,K.needle],[4.656,-1.231,.83,.693],[.409,-2.273,.92,.62]]);
 for(let [x,z] of [[-2.814,1.816],[-1.863,.546],[-.023,2.217],[2.443,1.442],[4.142,1.099],[-4.177,1.606]])bouquet(x,z,.441,[0xe22d15,0xff5b15,0xfaa314,0xd92411],.46);
 for(let j=0;j<7;j++){
   let pos=[.737,.004,3.886],anchor=[[-3.829,3.591],[4.174,3.014],[-2.201,4.311],[3.154,4.159],[-4.69,3.189],[.102,5.132],[5.488,2.288]][j];
   const m=mobile('wreath',willowWreath,pos,(m,dt,t,since)=>{
     const age=since-.59*(j-2),v=clamp(age/6.4);let f=v*(1.7-.7*v);
     if(j<2)f=1;
     m.visible=j<2||(age>=0&&age<10.8);if(!m.visible)return;
     const k=j<2?1:smooth(0,.43,age)*smooth(10.8,8.1,age);
     const radius=(j%2?.737:.841)*k;
     const startX=j%2?1.947:.041;
     m.position.set(lerp(startX,anchor[0],f)+.147*sin(.693*t+j*3.82),.007+.013*sin(1.793*t+j),lerp(3.785,anchor[1],f)+.286*sin(f*PI)+.109*cos(.822*t+j*2.51));
     m.scale.setScalar(radius);m.rotation.y=.427*t+j*3.42;
     if(t>(m.userData.next||1)&&radius>.47){ripple(m.position.x,m.position.z,.207);m.userData.next=t+1.36+j*.277}
   });
   m.visible=false;eff((dot,t)=>{if(!m.visible)return;let p=m.position,s=m.scale.x;dot(p.x,.318*s,p.z+.021,s*1.15,.918,1,flame);dot(p.x,.281*s,p.z+.06,.134*s,.83,6,[2,1.59,.641])});
 }
 eff((dot,t,age,seeds)=>{
   const root=garden.hearth,vent=garden.vent,burst=exp(-.394*age);
   for(let i=0;i<128;i++){
     const [x,y,z,w,j,f]=seeds[i],u=(t*(.348+f*.676)+j)%1,turn=u*3.5+j,rad=.127+u*(.267+.147*f+burst*1.36);
     const p=offset(root,.357*u*u+rad*sin(turn),.39+u*(.66+f*1.086+2.96*burst),rad*cos(turn));
     dot(...p,.041*w*(1+burst),(.6+burst*.28)*(1-u),6,[1.8,1.17,.351]);
     if(i<24){
       let h=(t*.224+j)%1,r=.061*h+.454*h*h,b=h*8+j;
       dot(vent[0]+h*.687+sin(b)*r*.34,vent[1]+1.697*h,vent[2]+r*cos(b),.277+.873*h,.131*sin(h*PI),4,0xffebd4,j+t*.09);
       dot(root[0]+h*.51+sin(b)*r*.367,root[1]+.57+h*1.84,root[2]+h*.28,.412+.91*h,.072*(1.-h),4,0xfad6ad,j+t*.096);
     }
   }
   for(let i=0;i<113;i++){
     let [x,y,z,w,j,f]=seeds[224+i],v=((j+t*.21)%1),r=v*(.41+1.31*f);let a=j+v*1.2;
     dot(x*.627+r*sin(a),.473+v*1.83+burst*f,z*.354+.918+.3*cos(a),.052*w,.91*pow(sin(v*PI),2),6,firefly);
   }
 });
}
