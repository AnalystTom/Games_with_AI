// Small-scale craft shared by the five shores. Points passed to these helpers
// are local to the current frame; animated pieces are mounted in world space.
const gilded=mat(K.brass,0xf2b54a),honey=mat(K.brass,0xd68435),ebony=mat(K.wood,0x2d1e18),shadowGap=mat(K.solid,0x241a1a);
const both=[-1,1],halfPI=PI*.5;
function turned(p,profile,m,n=18,flutes=0,deep=0,twist=0){
 // A continuous lathed profile. Points are [height,radius,light], in order.
 grid(n,profile.length-1,(u,v,i,j)=>{
   const [h,r,l=1]=profile[j],a=u*TAU;
   const fac=flutes?1+deep*(.5-.5*cos((a+v*twist)*flutes)):1;
   V(circle(p,r*fac,a,h),m,l*(1+(fac-1)*.29),u,v);
 });
}
function layers(p,profile,n=8,angle=PI/8){
 for(let [y,r,h,m,r2=r] of profile)slab(offset(p,0,y),r,n,h,m,angle,r2);
}
function plinth(x,z,w,d,levels){
 for(let [y,h,over,m] of levels)box([x,y+h*.5,z],[w+over*2,h,d+over*2],m);
}
function rosette(p,r,n,m,core=gold,spin=0,slender=.47){
 // Raised relief in the vertical XY plane, facing the visitor at +Z.
 const at=(a,res,d=0)=>offset(p,r*res*cos(a),r*res*sin(a),r*d);
 for(let j=0;j<n;j++){
   const a=j*TAU/n+spin,h=slender*PI/n,u=at(a,.122),q=at(a,1,.012),v=at(a-h,.57,.018),w=at(a+h,.57,.018),t=at(a,.64,.123);
   tri(u,v,t,m);tri(t,v,q,m);tri(u,t,w,shade(m,.76));tri(t,q,w,shade(m,.92));
 }
 if(core)cylinder(offset(p,0,0,-.012),offset(p,0,0,r*.104),r*.21,r*.184,core,max(7,n));
}
function discZ(p,r,m,thick=.022,n=24){cylinder(offset(p,0,0,-thick*.5),offset(p,0,0,thick*.5),r,r,m,n)}
function chevrons(p,w,h,n,m,fill=false){
 for(let j=0;j<n;j++){
  let x=(j/n-.5)*w,b=w/n,a=offset(p,x,0,0),c=offset(a,.5*b,h),d=offset(a,b);
  if(fill)tri(a,c,d,m);else{beam(a,c,.016,.022,m);beam(c,d,.016,.022,m)}
 }
}
function muzzle(p,w,h,co,points=6,star=false){
 // A small sunburst or star medallion, projected forward off its backing.
 frame(p,0,[w,h,w],()=>{discZ(O,1.04,co,.072,28);ring([0,0,.052],.94,.053,gilded,28,Z);rosette([0,0,.056],.854,points,star?pale:gilded,gold,PI*.5,.73)});
}
function fillArch(w,h,y,top,z,d,m,thick,trim,shape){
 // Join the opening curve to a horizontal lintel. Trim follows the reveal
 // with constant thickness, even when the curve is pointed or cusped.
 const f=shape||((a)=>[cos(PI*a),sin(PI*a)]),N=48;
 let prev;
 for(let i=0;i<=N;i++){
   const [x,k]=f(i/N),p=[x*w,y+k*h,z];
   if(i){
    let a=prev,b=p,c=[a[0],top,z],e=[b[0],top,z];
    quad(a,b,e,c,m);quad(a,b,offset(b,0,0,-d),offset(a,0,0,-d),shade(m,.87));
    quad(offset(a,0,0,-d),offset(b,0,0,-d),offset(e,0,0,-d),offset(c,0,0,-d),m);
    if(thick)beam(offset(a,0,0,.014),offset(b,0,0,.014),thick*.89,thick,trim);
   }
   prev=p;
 }
}
function courses(x,z,w,d,base,h,rows,m,bay=.57,lip=.004){
 // Four courses of alternating bond continue around the back of each wall.
 box([x,base+h*.5,z],[w-.03,h,d-.03],shade(m,.67));
 for(let j=0;j<rows;j++){
   let height=h/rows,y=base+height*(j+.5);
   for(let k=0;k<4;k++){
     let a=k*halfPI,W=k%2?d:w,D=k%2?w:d,n=ceil(W/bay),step=W/n;
     frame([x+sin(a)*(D*.5-.033),y,z+cos(a)*(D*.5-.033)],a,1,()=>{
      for(let i=0;i<n+(j%2);i++){
       const u=-W/2+max(0,i-.5*(j%2))*step,v=-W/2+min(n,i+1-.5*(j%2))*step;
       box([(u+v)*.5,0,R(-lip,lip)],[v-u-.005,height-.007,.071],shade(m,R(.91,1.053)));
      }
     });
   }
 }
}
function stoneRun(p,w,rise,run,count,m,rail=null){
 // Bottom towards +Z. Each stone has its own nosing and fine joint shadow.
 for(let i=0;i<count;i++){
  let k=i/count,y=p[1]-k*rise,z=p[2]+(i+.5)*run/count,d=run/count;
  const h=max(.112,rise/count+.017,y+.08);
  box([p[0],y-h*.5,z],[w,h,d+.002],shade(m,R(.85,1.015)));
  box([p[0],y-.018,z+.01],[w+.031,.038,d+.019],shade(m,R(1,1.095)));
  if(rail)for(let s of both)box([p[0]+s*(w*.5+.082),y-h*.5+.079,z],[.168,h+.264,d+.015],rail);
 }
}
function flameTongue(p,h,r,phase=rand(),kind=K.fire,mood=0){
 const m=mat(kind,0xff9833,kind===K.wick?mood:phase);
 grid(7,5,(u,t)=>{
   const c=offset(p,h*.081*t*sin(phase*17+t*3),h*t,h*.063*t*cos(phase*9+t*3));
   const q=circle(c,r*(.33+.67*sin((.07+.91*t)*PI))*(1.-t*t),TAU*u);
   const ink=mat(kind,blend(0xfff2a0,0xff450c,t**.68),m[4]);V(q,ink,1,u,t*sqrt(h)*.78);
 });
}
function brazier(p,s=1,lit=true){
 frame(p,0,s,()=>{
   turned(O,[[0,.164],[.042,.162],[.09,.091],[.151,.065],[.392,.032],[.434,.118],[.455,.116],[.512,.208],[.545,.228],[.575,.227],[.584,0]],bronze,14);
   for(let h of [.042,.373,.543])ring([0,h,0],h>.5?.23:h>.3?.066:.145,.016,gilded,14);
   if(lit){
    for(let j=0;j<7;j++)flameTongue(polar(2.4*j,j?.114:0,.558),j?R(.206,.345):.469,j?.068:.087);
    light([0,.693,0],1.19*s,1.177*s);
   }
 });
}
function pennant(p,h,w,dx,m,notch=.1,border=null){
 // The second coordinate is distance from the staff, used for wind weighting.
 function flagPoint(u,t,d=0){return offset(p,dx*w*t,h*(-u+.064*sin(5*t+.63*u)+.137*t-(u-.5)*notch*t),d+.073*sin(8*t+.56*u)*t)}
 grid(15,5,(t,u)=>V(flagPoint(u,t),m,.92+.14*sin(t*12+u),u,t,p[1]));
 if(border)for(let y of [.026,.938])grid(15,1,(t,u)=>V(flagPoint(y+.026*u,t,.004),border,1,y+.026*u,t,p[1]));
}
function eff(fn){garden.effects.push(fn)}
function atGround(entries,fn){for(const data of entries)fn(...data)}
function rockery(stones,brush=[]){atGround(stones,stoneGroup);atGround(brush,bush)}
function registerTree(x,z,h,r){const root=ground(x,z,-.038);garden.trees.push([x,root[1]+h*.63,z,r]);reserve(x,z,r*.116);return root}
function sprayBloom(o,col,count,r,size){
 for(let i=0;i<count;i++){
   let [x,z]=disk(),p=offset(o,x*r,R(-.47,.61)*r,z*r);
   const hue=mat(K.flower,tint(pick(col),R(.72,1.15)));
   if(i%3)folded(p,i*2.4,size*R(.72,1.33),size*.37,R(-.61,1.182),hue,1.08,.19);
   else floret(p,size*.69,hue,R(0,TAU),.42*size);
 }
}
function trail(points,w,hues,scatter=.49,step=.054){
 let n=ceil(points.slice(1).reduce((s,p,i)=>s+len(sub(p,points[i])),0)/step);
 pipe(points,[.018,.004],stem,4,n);
 for(let i=0;i<n;i++){
   let p=curve(points,i/n);let a=R(0,TAU),r=w*R(.5,1.24);
   for(let j=0;j<5;j++)folded(circle(p,r*rand()*.42,a+j*2),a+j*2,r*R(.72,1.3),r*.247,R(-1.13,.84),mat(K.evergreen,pick(grove)),R(.65,1.12));
   if(rand()<scatter)sprayBloom(p,hues,8,r*.648,r*.559);
 }
}
function bouquet(x,z,r,col,h=.628){
 const root=ground(x,z,-.036);
 for(let i=0;i<14;i++){
   const a=i*2.3999,f=sqrt((i+.34)/14),p=circle(root,r*f,a,h*(1.03-.41*f*f)*R(.74,1.1));
   pipe([root,mix(root,p,.52),p],[.008,.003],stem,3);
   shoot(p,r*.335,h*.229,K.evergreen,pick(grove),25,-.12);
   if(i%3!==1)sprayBloom(offset(p,0,.075),col,13,r*.273,.073);
 }
}
