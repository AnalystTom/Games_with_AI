// Botanical forms. The willow filaments, blossom sprays and wind-pruned crowns
// use the same folded-leaf primitive, but distinct branching rules.
const bark=mat(K.bark,0x5d4333),darkBark=mat(K.bark,0x462f23),twig=mat(K.twig,0x4c3826),stem=mat(K.grass,0x535d27);
const greens=[0x7f9a3b,0x708733,0x8aab45,0x57842d,0x506631,0x859f50,0x506e35,0x81a53a];
const grove=[0x486d32,0x567934,0x7b8e44,0x516629,0x617f34,0x67913e];
const needles=[0x3f6741,0x446b37,0x476137,0x466e4c,0x678a50,0x59803a];
function folded(p,a,l,w,t,m,light=1,arc=.15,variation=rand(),base=.64){
 let dx=cos(a),dz=sin(a),r=l*cos(t),dy=l*sin(t),mid=offset(p,r*.53*dx,dy*.53+l*arc,r*.53*dz),top=offset(p,r*dx,dy,r*dz);
 let i=V(p,m,base*light,0,0,variation),j=V(offset(mid,-w*dz,-.24*w,w*dx),m,light*.92,-1,.53,variation),k=V(mid,m,light*1.07,0,.53,variation),u=V(offset(mid,w*dz,-.22*w,-w*dx),m,light,1,.53,variation),v=V(top,m,light*1.15,0,1,variation);
 batch.tri(i,j,k);batch.tri(i,k,u);batch.tri(j,v,k);batch.tri(k,v,u);
}
function floret(c,r,m,a=0,drop=.02,petals=5){
 const key=rand();
 for(let i=0;i<petals;i++){
   const t=i*TAU/petals+a,p=circle(c,.95*r,t,drop),q=circle(c,.75*r,t+.51,drop*.53),b=circle(c,.75*r,t-.51,drop*.58);
   const j=V(c,m,.85,0,0,key),k=V(q,m,1.1,0,.75,key),l=V(p,m,1.32,0,1,key),h=V(b,m,1.15,0,.75,key);batch.quad(j,k,l,h);
 }
 let p=offset(c,0,r*.28);tri(offset(p,r*.29),offset(p,-r*.27,0,r*.16),offset(p,-r*.15,.001,-r*.31),mat(K.flower,0xffba38));
}
function shoot(p,rad,vertical,kind,col,leaves=50,lift=0,orientation=R(0,TAU),stretch=1){
 const m=mat(kind,col),factor=kind===K.needle?.894:kind===K.bloom?.92:.933;
 for(let j=0;j<leaves;j++){
   let a=R(0,TAU),u=pow(rand(),.57),b=R(-1,1),hh=vertical*(.91*b*sqrt(1-u*u)-.36*u+.25),q=offset(p,rad*u*cos(a),hh,rad*u*sin(a)*stretch),r=R(.068,.151)*factor*clamp(.56+rad*2.3,.67,1.16),angle=a+R(-1.2,1.2);
   const tinting=(.72+.48*(b*.37+.51)+.08*sin(orientation)+lift)*R(.77,1.23);
   folded(q,angle,r,r*R(.186,.338),R(-.46,.75)+.18*b,m,tinting,R(.04,.16),rand());
 }
}
function gnarl(pts,r0,r1,m=bark){
 let n=pts.length,parts=(n-1)*(r0>.087?5:3),sides=r0>.18?22:r0>.096?15:r0>.045?10:6;
 const radius=t=>lerp(r0,r1,pow(t,.73))*(1+.042*sin(t*10.6));
 pipe(pts,radius,m,sides,parts,r0>.12?.093:.054);
 if(r0<.08)return;
 for(let j=0;j<(r0>.16?9:4);j++){
   const len1=R(.48,.98),o=R(.01,.18),p=R(0,TAU),lean=R(-.94,1.11),cracks=[];
   for(let i=0;i<=12;i++){
     const t=o+len1*i/12*(1-o),q=curve(pts,t),dir=unit(sub(curve(pts,t+.002),curve(pts,t-.002))),a=unit(cross(dir,Z)),b=cross(dir,a),ang=p+lean*4.1*t+.22*sin(9*t+.1*j),rat=radius(t)*(.91+.07*cos(4.1*t+p));
     cracks.push(madd(madd(q,a,cos(ang)*rat),b,sin(ang)*rat));
   }
   pipe(cracks,t=>radius(o+t*len1*(1-o))*.165*(1-.56*t),shade(m,R(.66,1.22)),5);
 }
}
function roots(r){
 for(let i=0;i<9;i++){
   const a=TAU*i/9+R(-.27,.27),w=r*R(1.4,2.57);
   gnarl([polar(a,r*.4,r*1.5),polar(a+.29,r*.87,r*.51),polar(a-.15,w*.86,-.005),polar(a-.25,w*1.26,-r*.73)],r*.42,.009,darkBark);
 }
}
// Rounded, separated pads with a negative-space gap below each major bough.
function crown(base,tip,r,k=K.leaf,abundance=1){
 let delta=sub(tip,base),d=len(delta),turn=atan2(delta[2],delta[0]),mid=madd(base,delta,.53);
 mid[1]-=min(.17,d*.11);mid[2]+=R(-.14,.19);
 let path=[base,mid,offset(tip,0,-.12*r)];
 gnarl(path,min(.109,r*.14),.019,shade(bark,R(.81,1.12)));
 const palette=k===K.needle?needles:k===K.bloom?grove:greens,n=ceil((6+7*r)*abundance);
 const col=pick(palette);
 for(let j=0;j<n;j++){
   let t=j*2.39996+turn,u=pow((j+.35)/n,.59)*R(.78,1.04),rr=r*R(.24,.50),spread=sqrt(max(0,1.-u*u)),p=offset(tip,r*u*cos(t),r*(.37*spread-.11*u+R(-.21,.14)),r*u*sin(t)*.79),q=curve(path,R(.45,1));
   let s=offset(mix(q,p,.62),R(-.09,.09),-rr*.45,R(-.06,.06));
   pipe([q,s,p],[.022*r+.007,.003],twig,5);
   for(let a=0;a<3;a++){
     const h=circle(p,rr*R(.57,1.19),t+a*2.2,rr*R(-.06,.4));
     pipe([mix(s,p,.72),h],[.009*r+.001,.0018],twig,3);
   }
   let leafColour=blend(col,pick(palette),R(.11,.97));
   shoot(p,rr,rr*.72,k,leafColour,ceil((30+rr*177)*abundance),.1*(spread-u),t);
   if(k===K.bloom){
     for(let i=0;i<8;i++){
       let at=circle(p,rr*R(.31,1.1),R(0,TAU),R(-.16,.65)*rr);
       floret(at,R(.028,.055),mat(k,leafColour),R(0,TAU),R(.006,.041));
     }
   }
 }
}
function pine(x,z,scale,yaw=0,mirror=1,species=K.leaf){
 const start=ground(x,z,-.018);garden.trees.push([x,start[1]+scale*2.25,z,scale*2.55]);
 frame(start,yaw,[mirror*scale,scale,scale],()=>{
   const tr=[[.04,-.21,0],[.03,.22,0],[.26,.87,.08],[.22,1.32,.05],[-.21,1.89,-.04],[-.37,2.21,-.05],[-.31,2.66,.02],[-.62,3.13,.17],[-.46,3.62,.13]];
   const left=[[-.045,1.63,.01],[-.56,1.99,.03],[-1,2.13,.05],[-1.56,2.13,.05],[-2.27,2.39,.13]],right=[[-.32,2.28,-.05],[.04,2.62,-.17],[.52,2.74,-.27],[.88,3.19,-.32]];
   gnarl(tr,.335,.045);roots(.35);gnarl(left,.149,.023);gnarl(right,.141,.018);
   gnarl([[.17,.73,.012],[-.22,1.04,.16],[-.4,1.48,.09],[-.62,1.82,.07],[-.75,2.09,0]],.094,.035,darkBark);
   gnarl([tr[5],[-.61,2.55,.13],[-1.22,2.78,.21],[-1.65,3.05,.24]],.116,.025);
   gnarl([tr[5],[-.82,2.4,-.43],[-1.23,2.83,-.77]],.09,.02);
   gnarl([left[1],[-.87,2.44,.38],[-1.31,2.47,.61]],.087,.021);
   const b=[
    [left[3],[-2.42,2.28,.23],.67],[left[2],[-1.69,2.54,.01],.68],[left[2],[-1.32,2.36,.69],.49],
    [tr[5],[-1.32,2.76,-.77],.71],[left[2],[-2.06,2.69,-.5],.54],
    [tr[6],[-1.53,3.17,.23],.7],[tr[5],[-.67,2.92,.68],.53],
    [tr[6],[-.52,3.26,-.65],.71],[right[1],[.46,3.,-.66],.62],[right[2],[1.08,3.29,-.25],.52],
    [tr[7],[-1.03,3.59,.41],.69],[tr[6],[.02,3.47,.36],.64],[tr[7],[.43,3.68,-.22],.68],
    [tr[7],[-.54,3.98,.11],.7],[tr[7],[-1.22,3.74,-.21],.59]];
   for(let [a,t,r] of b)crown(a,t,r,species,clamp(.8+.15*scale,.77,1.06));
 });reserve(x,z,.212*scale);
}
function plum(x,z,h=1,yaw=0,mirror=1,kind=K.bloom){
 const o=ground(x,z);garden.trees.push([x,o[1]+2.17*h,z,2.03*h]);
 frame(o,yaw,[h*mirror,h,h],()=>{
   let m=shade(bark,.81),tr=[[0,-.15,0],[.1,.42,.06],[-.14,1.08,.15],[-.14,1.35,.08],[-.53,1.8,0],[-.74,2.45,-.04],[-.61,3.05,.07]];
   gnarl(tr,.23,.024,m);roots(.24);
   let branches=[[tr[2],[.36,1.55,-.04],[.91,1.75,.11],[1.43,2.19,.12]],
      [tr[3],[-.87,1.57,.23],[-1.17,1.98,.37],[-1.82,2.19,.29]],
      [tr[4],[-.66,2.07,-.46],[-.78,2.33,-1.07]],
      [tr[5],[-1.17,2.84,.29],[-1.48,2.88,.48]],
      [tr[3],[-.36,1.89,.51],[-.31,2.21,.81]],
      [tr[4],[-.06,2.27,-.29],[.62,2.67,-.49],[.89,2.94,-.46]],
      [tr[4],[-.14,2.3,.41],[.17,2.95,.65]],
      [tr[2],[.12,1.33,-.45],[.8,1.57,-.81],[1.24,1.61,-1.07]],
      [tr[5],[-.33,2.94,-.43],[-.02,3.35,-.42]]];
   for(let [i,q] of branches.entries()){
     gnarl(q,i>2?.072:.109,.011,m);let tip=q[q.length-1];
     crown(q[q.length-2],tip,R(.55,.73),kind,1.07);
     let attach=curve(q,.56);crown(attach,offset(attach,R(-.68,.54),R(.34,.77),R(-.56,.54)),R(.36,.65),kind,.92);
   }
   crown(tr[5],[-.73,3.32,.16],.66,kind);
 });reserve(x,z,.18*h);
}
function willow(x,z,h=1,yaw=0,mirror=1){
 const o=ground(x,z);garden.trees.push([x,o[1]+2*h,z,2.4*h]);
 frame(o,yaw,[mirror*h,h,h],()=>{
   const tr=[[0,-.1,0],[-.25,.49,-.03],[-.21,.95,.08],[.19,1.69,.02],[.25,2.29,-.06],[.19,2.81,.14],[.39,3.38,.2]];
   gnarl(tr,.303,.051);roots(.3);
   for(let b=0;b<13;b++){
     const a=b*2.4,r=b>9?R(.65,1.14):R(1.39,2.05),attach=curve(tr,b>9?.69:R(.39,.63)),tip=polar(a,r,(b>9?3.45:2.93)+R(-.48,.33)),mid=offset(mix(attach,tip,.65),0,.34);
     gnarl([attach,mid,tip],.082,.014);
     crown(mid,tip,.663,K.leaf,.92);
     for(let j=0;j<13;j++){
       let c=R(-.37,.37)+a,f=r*R(.93,1.28),s=polar(c,f,tip[1]+R(-.12,.33)),l=min(s[1]+R(-.67,.3),R(.92,2.84)),phase=R(0,5);
       pipe([mix(mid,tip,.55),s],[.018,.006],twig,5,6);
       let prev=s,mp=mat(K.willow,pick([0x96aa48,0x748d34,0x88a54a,0x88b753,0x7c9936,0x5b7f38]));
       const N=ceil(17*l);let swing=R(-.25,.33);
       for(let i=0;i<N;i++){
         let t=(i+1)/N,pt=offset(s,.2*(1-pow(1-t,6))*cos(c)+swing*t+.042*sin(t*7+phase),-t*l,.23*sin(c)*sqrt(t)+.049*sin(t*13+phase));
         if(i%2===0){pipe([prev,pt],[.004,.002],stem,3);prev=pt}
         folded(pt,c+1.25*(i%2?1:-1)+R(-.26,.26),R(.116,.225),R(.014,.026),R(-1.39,-.76),mp,R(.86,1.22),R(.11,.15),rand());
       }
     }
   }
 });reserve(x,z,.29*h);
}
function bamboo(x,z,h,n=9){
 const y=islandHeight(x,z);garden.trees.push([x,y+h*.62,z,h*.55]);
 for(let j=0;j<n;j++){
   let p=ground(x+R(-.56,.56),z+R(-.41,.41),-.08),l=h*R(.57,1.11),lean=R(-.29,.29)*l,r=R(.021,.042)*sqrt(h/3),steps=ceil(l/.33),hue=pick([0x54723a,0x667f31,0x71883d,0x91a653]);
   let top=offset(p,lean,l,R(-.19,.19)*l);
   let pt=t=>[p[0]+lean*(.58*t+.42*t*t),p[1]+l*t,p[2]+(top[2]-p[2])*t*t];
   for(let i=0;i<steps;i++){
     let t=i/steps,start=pt(t),end=pt(t+1/steps),rr=r*(1-.66*t);
     cylinder(start,end,rr,rr*.92,mat(K.wood,hue),7,false);cylinder(start,mix(start,end,.048),rr*1.21,rr*1.2,mat(K.twig,0x939765),7,false);
     if(t<.36||rand()<.2)continue;
     let a=R(0,TAU),branch=circle(start,R(.24,.67),a,R(.19,.42));
     pipe([start,branch],[.012,.004],stem,4);let m=mat(K.needle,pick(grove));
     for(let q=0;q<22;q++){
       let b=a+R(-1.38,1.38),o=circle(branch,R(0,.26),b,R(-.07,.12));folded(o,b,R(.16,.39),R(.017,.047),R(-1.08,.34),m,R(.83,1.35),.22);
     }
   }
 }
}
function bush(x,z,h,spread=h*.65,k=K.leaf){
 let p=ground(x,z,-.042),m=pick(k===K.needle?needles:grove);
 for(let i=0;i<7;i++){
   let t=i*2.399,r=sqrt((i+.2)/7)*R(.67,1.04),height=(1-.47*r*r)*R(.8,1.18)*h;
   let tip=circle(p,r*spread,t,height),a=circle(p,.45*r*spread,t,height*.58);
   pipe([p,a,tip],[.037*h,.006*h],darkBark,6);
   for(let j=0;j<4;j++){
     let b=circle(tip,spread*R(.14,.38),t+j*1.57,R(-.15,.27)*h);
     pipe([a,b],[.016*h,.004],twig,4);
     shoot(b,spread*R(.22,.39),.254*h,k,blend(m,pick(greens),R(.04,.81)),ceil(12+33*h),-.12+.19*height/h);
   }
 }
}
function grassTuft(p,s,col){
 let blades=5+floor(rand()*6),hue=mat(K.grass,col),o=R(0,TAU);
 for(let b=0;b<blades;b++){
   let a=b*2.4+o,h=s*R(.53,1.31),lean=h*R(.15,1.04),r=R(-.03,.037),w=R(.0037,.0123),x=cos(a),z=sin(a),d=R(.65,1.23),base=circle(p,r,a,-.036),q=offset(base,lean*.33*x,h*.64,lean*.33*z),top=offset(base,lean*x,h,lean*z);
   let i=V(offset(base,w*z,0,-w*x),hue,.29*d,0,0),j=V(offset(base,-w*z,0,w*x),hue,.29*d,1,0),l=V(offset(q,.67*w*z,0,-.67*w*x),hue,.93*d,0,.63),k=V(offset(q,-.67*w*z,0,.67*w*x),hue,.93*d,1,.63),u=V(top,hue,1.42*d,.5,1);
   batch.quad(i,j,k,l);batch.tri(l,k,u);
 }
}
function fern(p,h,fancy=false){
 const m=mat(K.reeds,pick([0x789332,0x6c9c3e,0x709a40,0x829f35,0x9da649,0x426a37]));
 let a0=R(0,TAU);
 for(let i=0;i<10;i++){
   let a=a0+i*2.4,d=R(.6,1.25),L=h*R(.65,1.22),w=L*R(.037,.105),tilt=lerp(1.51,-.22,i*.09)+R(-.26,.24);
   const point=t=>circle(p,L*t*cos(tilt)*.91,a,L*t*(sin(tilt)+.97*(1-t)));
   if(!fancy||i%2){
    let n=5;grid(2,n,(s,t)=>{
     let width=w*(.1+.91*pow(sin(PI*t),.69))*(1-t*.21);
     V(circle(point(t),2*width*(s-.5),a+1.57,s==.5?width*.31:0),m,(.32+sqrt(t)*.8+(s===.5?.13:0))*d,s,t);
    });
   }else{
     pipe([p,point(.26),point(.51),point(.78),point(1)],[.007,.002],m,3);
     for(let j=2;j<=12;j++)for(let g of [-1,1]){
       const t=(j+g*.21)/13;folded(point(t),a+g*1.08,(1-t*.92)*L*.35,L*.03,tilt*.53+.3-t,m,d*(.68+.49*t));
     }
   }
 }
}
function flowerSpray(p,c){
 const hue=mat(K.flower,c),top=R(.15,.36);
 for(let j=0;j<5;j++){
   let a=j*2.4,b=circle(p,R(.05,.22),a,top*R(.63,1.23));pipe([p,b],[.004,.002],stem,3);
   folded(mix(p,b,.49),a+R(-1,1),.09,.02,.4,stem,1.37);
   floret(b,R(.019,.043),hue,a,R(.009,.026));
 }
}
function meadow(){
 const grasses=garden.grass||[0x889a46,0x697737,0x596d31,0x6e8531,0x7a9137,0x6e7f33,0x9ba655];
 for(let i=0;i<(garden.density||14300);i++){
   let x=R(-5.95,6.05),z=R(-3.46,3.49),p=ground(x,z),y=p[1],top=garden.surface(x,z);
   if(max(y,top)<.011||reserved(x,z,-.027))continue;
   const rock=top-y>.065,patch=fb(x*1.176,z*1.176),w=clamp(.102+patch*.205+R(-.081,.044),.075,.309);
   if(rock){
     const footing=fb(x*3.172+3.83,z*2.96-.528);
     if(footing+.17*patch-.26*min(1,top-y)<.512||top-y>1.02)continue;
     p[1]=top-.018;
   }else p[1]=max(y,top-.021);
   let v=rand(),f=rock?.63:1;
   if(v<.027)fern(p,w*R(1.53,2.471)*f,rand()<.22);
   else if(v<.086&&patch>.43)flowerSpray(p,pick(garden.flowers||[0xffaf90,0xffc7c0,0xfdeee4,0xfffaf1,0xfdece3,0xe59ac8,0xffbf49]));
   else grassTuft(p,w*f,tint(pick(grasses),.65+patch*.77));
 }
 for(let i=0;i<85;i++){
   let x=R(-5.41,5.56),z=R(-2.26,2.51),y=islandHeight(x,z);
   if(y>.064&&openAt(x,z,y)&&!reserved(x,z,.22)&&x*x+z*z>3.7){
    let h=R(.16,.48);shoot([x,y+.46*h,z],h*.71,h*.62,K.leaf,pick(greens),floor(77*h)+27,-.11);
   }
 }
}
function waterLily(x,z,r,bloom){
 let a=R(0,TAU),v=rand(),light=R(.7,1.19),m=mat(K.pad,pick([0x50733d,0x566831,0x486437,0x436d36,0x36613b,0x587833,0x768237]));
 let p=[x,R(.013,.03),z];
 grid(15,2,(u,t)=>{
    const at=a+u*(TAU-.24),d=t*r*(.98+.058*sin(at*6+a)+.024*cos(at*3));
    V(circle(p,d,at,(.024*sin(2*at)+.08*cos(at*3)+.11)*r*t),m,light*(.59+.42*t+.143*sin(at*4.1)),u,t,v);
 });
 if(!bloom)return;
 let center=[x+.075,.072,z-.049],pk=garden.lily?pick(garden.lily):blend(0xff87ac,0xfff0f0,R(.12,1)),s=R(.77,1.21)*(garden.lilySize||1);
 garden.pads.push(center);
 for(let j=0;j<22;j++){
   let t=j*2.3999,level=j/22,w=.048*s*(1-.46*level),spread=s*(.157-.101*level),h=s*(.058+level*.116),co=mat(K.lotus,blend(pk,0xfffaf7,(garden.lily?.53:.78)*level));
   grid(2,4,(l,f)=>{
     let b=circle(center,spread*f,t,h*(.28*f+.72*f*f)+.009*sin(j));
     b=circle(b,(l-.5)*w*2*sin(f*PI),t+PI/2,abs(l-.5)*w*.46*sin(f*PI));
     V(b,co,.64+.69*sqrt(f),cos(t),f,sin(t));
   });
 }
 ell(offset(center,0,.076),[.04,.03,.04],mat(K.flower,0xffbc3d));
}
function lotusBeds(beds){
 const all=[];
 for(const [cx,cz,rx,rz,num,blooms] of beds){
  let n=0;
  for(let j=0;j<num*6&&n<num;j++){
    let [a,b]=disk(),x=cx+a*rx,z=cz+b*rz,r=R(.066,.19);
    if(islandHeight(x,z)>-.027||inStone(x,z,.008))continue;
    if(all.some(o=>(x-o[0])**2+(z-o[1])**2<(.76*(r+o[2]))**2))continue;
    all.push([x,z,r]);waterLily(x,z,r,n++<blooms);
  }
 }
}
