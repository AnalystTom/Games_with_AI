// A little company: cranes, koi, folding wings, airborne seeds, lanterns and snow.
const fishColors=[0xdc4512,0xe37a23,0xf5b133,0xd6331e,0xd96117,0xe3b545,0xbe3521,0xf6902d];
function makeKoi(color,id){
 const m=mat(K.fish,color),fin=mat(K.fish,blend(color,0xebe8ba,.58)),black=mat(K.fish,0x271c16),phase=R(0,6.28),pat=R(.05,1.75);
 const point=(p,m,d=1)=>V(p,m,d,p[0],phase,pat);
 grid(12,19,(a,t)=>{
    const x=lerp(-.316,.361,t),r=pow(sin(t*PI),.501)*(.044+.167*t-.076*t*t)*smooth(.025,.738,t+.196);
    const wide=r*(1-.09*sin(t*4));
    point([x,r*.76*cos(TAU*a),wide*sin(TAU*a)],m,.97+.089*cos(TAU*a));
 });
 for(let s of [-1,1]){
   grid(5,3,(u,t)=>{point([-.261-.219*u+.067*t*u,.032*u+.019*sin(t*PI),s*(.013+.093*(1-t)*u)],fin,.664+.23*abs(cos(9.*t)))});
   grid(4,3,(u,t)=>{point([.143-.149*u+.074*t,-.014+.014*sin(u*PI),s*(.063+.118*u*pow(sin(t*PI),.48))],fin,.87)});
   let a=point([.276,.056,.065*s],black),b=point([.307,.05,.061*s],black),c=point([.28,.059,.051*s],black);batch.tri(a,b,c);
 }
 const a=point([-.125,.049,0],fin),b=point([-.126,.113,0],fin),c=point([.075,.081,0],fin);batch.tri(a,b,c);
}
function craneGeometry(){
 const white=mat(K.bird,0xf5f5ed),ink=mat(K.bird,0x20212a),silver=mat(K.bird,0xb2c0c8),eye=mat(K.bird,0xc42b15);
 ell(O,[.178,.071,.081],white,16,10);
 pipe([[.075,.018,0],[.176,.001,0],[.235,.005,0],[.296,.023,0],[.393,.028,0]],[.047,.022],ink,8,13);
 pipe([[.147,.028,-.016],[.286,.041,-.012],[.392,.052,-.01]],[.013,.011],white,5,9);
 ell([.39,.034,0],[.048,.037,.032],white,10,7);ell([.388,.057,0],[.033,.019,.024],eye,8,5);
 cylinder([.416,.033,0],[.574,.029,0],.017,.001,ink,7);
 for(let s of [-1,1]){
   ell([.41,.046,.026*s],.0065,ink,6,4);
   cylinder([-.056,-.036,s*.02],[-.442,-.047,s*.026],.009,.005,ink,5);
   cylinder([-.44,-.048,s*.026],[-.526,-.04,s*.029],.008,.001,ink,4);
   tri([-.081,.034,0],[-.267,.009,.082*s],[-.219,.036,0],white);
   const wing=(r,f)=>{
     let v=.638*r,lead=.095+.089*sin(r*PI)-.078*r*r;
     let chord=(.281+.057*sin(r*PI))*(.98-.51*r**3);
     return [lead-f*chord,.036+sin(r*PI)*.068-.035*f-.066*r*r,v*s];
   };
   grid(17,5,(r,f)=>V(wing(r,f*.69),white,1.-.085*f));
   for(let j=0;j<14;j++){
     let r=j/14,m=j<8?ink:white;
     let a=wing(r,.47),b=wing(r+1/14,.47),c=wing(r+.063,1),d=wing(r,1.03);
     c[2]+=s*.044;d[2]+=s*.054;
     quad(a,b,c,d,shade(m,.87+.11*(j%2)));
     tri(c,d,offset(mix(c,d,.5),-.022,-.009,.012*s),m);
   }
   for(let j=0;j<5;j++){
     let a=wing(.872,j*.11),b=wing(.89,(j+1)*.11),c=wing(1.,.12*j+.07);
     tri(a,b,offset(c,-j*.011,.004,.088*s),j===4?silver:white);
   }
 }
}
function skyLantern(){
 const goldPaper=mat(K.light,0xff8025);
 grid(12,8,(u,t)=>{let r=.174*(.61+.39*pow(sin(2.43*t),.5));V(polar(u*TAU,r,.426*t),goldPaper,.45+1.01*exp(-3.7*t))});
 post(0,.003,0,.108,.021,bronze,12);post(0,.41,0,.159,.024,red,12,.133);
 ell([0,.074,0],[.043,.089,.043],lamp,7,5);
}
const spriteVS=commonGL+`
attribute vec4 particle;
attribute vec3 ink;
varying vec4 pt;
varying vec3 tint;
uniform float focalPixels;
void main(){
 vec4 mv=viewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*mv;
 pt=particle;tint=ink;
 gl_PointSize=clamp(particle.x*focalPixels/max(.01,-mv.z),1.,384.);
}`;
const spriteFS=commonGL+`
varying vec4 pt;
varying vec3 tint;
void main(){
 vec2 p=gl_PointCoord-.5;float d=2.*length(p),a=pt.y,th=pt.w;
 int k=int(pt.z+.5);
 if(d>1.)discard;
 if(k==0){a*=pow(1.-smoothstep(.0,1.,d),2.1);}
 if(k==1){
   a*=(.29*pow(1.-d,2.)+.45*exp(-d*7.));
 }else if(k==2){
   float c=cos(th),s=sin(th);p=mat2(c,s,-s,c)*p;
   p.x*=1.27+.57*sin(1.73*th);
   a*=1.-smoothstep(.184,.48,length(p)+.116*p.y);
 }else if(k==3){
   float c=cos(.55*sin(th*.187)),s=sin(.55*sin(th*.187));
   p=mat2(c,s,-s,c)*p;p.x=abs(p.x)/(.625+.354*cos(th));
   a*=max(1.-smoothstep(.14,.237,length((p-vec2(.213,-.076))*vec2(1.,.87))),1.-smoothstep(.074,.152,length(p-vec2(.126,.134))));
 }else if(k==4){
   a*=smoothstep(.011,.84,1.-d)*(.13+1.26*texture(atlas,p*.66+vec2(.1,th)).r);
 }else if(k==5){
   a*=(.86*exp(-d*8.)+.35*(exp(-abs(p.x*58.))+exp(-abs(p.y*56.)))*(1.-d));
 }else if(k==6){a*=1.-smoothstep(.23,.91,d);}
 if(a<.012)discard;
 gl_FragColor=vec4(tint,a);
}`;
function makeSprites(){
 const g=new T.BufferGeometry(),N=3500,points=new Float32Array(N*3),ink=new Float32Array(N*3),attr=new Float32Array(N*4);
 for(let [name,data,n] of [['position',points,3],['particle',attr,4],['ink',ink,3]])g.setAttribute(name,new T.BufferAttribute(data,n).setUsage(T.DynamicDrawUsage));
 const disc=shader(spriteVS,spriteFS,{blending:T.NormalBlending,depthTest:true,depthWrite:false,transparent:true});
 const mesh=new T.Points(g,disc);mesh.frustumCulled=false;mesh.renderOrder=3;skyScene.add(mesh);
 let count=0;
 const dot=(x,y,z,w,alpha,k,hue,t=0)=>{
    if(alpha<.012||w<=0)return;
    const c=rgb(hue);let i=count*3,j=count*4;
    points[i]=x;points[i+1]=y;points[i+2]=z;ink[i]=c[0];ink[i+1]=c[1];ink[i+2]=c[2];
    attr[j]=w;attr[j+1]=alpha;attr[j+2]=k;attr[j+3]=t;count++;
 };
 return {dot,commit(){g.setDrawRange(0,count);for(let a of Object.values(g.attributes)){a.clearUpdateRanges();a.addUpdateRange(0,a.itemSize*count);a.needsUpdate=true}count=0}};
}
let food=null,life=null;
function addLife(){
 food=null;
 const sprites=makeSprites(),g=garden;
 life={sprites,shoal:[],flock:[],silk:[],seeds:[],wake:[],lanterns:[],flutter:null,flight:0,pace:0};
 let crane=build(g.bird||craneGeometry);
 for(let i=0;i<3;i++){
   const m=new T.Mesh(crane,landMaterial);m.scale.setScalar([.862,.72,.766][i]*(g.birdScale||1));m.frustumCulled=false;
   m.userData.tag='crane';solids.add(m);life.flock.push(m);
 }
 for(let i=0;i<13;i++){
   const id=i%8,m=new T.Mesh(build(()=>makeKoi(g.fish?g.fish[i%g.fish.length]:fishColors[id],id)),landMaterial);
   const a=[.52,.79,1.094,1.34,1.84,2.03,2.422,2.712,3.36,3.978,4.494,5.05,5.64][i],rx=R(5.87,7.19),rz=R(3.25,4.28);
   m.scale.setScalar(R(.707,1.084));m.position.set(rx*cos(a),-.082,rz*sin(a));
   koiScene.add(m);life.shoal.push({m,rx,rz,a,phase:R(0,6.283),da:R(.058,.134)*(i<4||i>9?-1:1),swim:0});
 }
 for(let i=0;i<1370;i++)life.seeds.push([R(-10,10),R(0,8.7),R(-9,6.7),R(.46,1.38),R(0,119.35),R(.2,.99)]);
 life.pace=g.pace||0;
 if(g.extraBirds)g.extraBirds();
 if(!g.shore&&mode===4){
   let geo=build(skyLantern);
   for(let i=0;i<16;i++){
     const m=new T.Mesh(geo,landMaterial);m.scale.setScalar(R(.52,1.063));m.userData.tag='lantern';solids.add(m);
     life.lanterns.push({m,x:(i%2?1:-1)*R(3.46,7.6),z:R(-5.2,.05),phase:R(0,TAU),v:R(.32,.698)});
   }
 }
}
function scatter(p,n=30,style=0){
 const L=life.seeds;life.flutter={p,time:clock,style,n};
 for(let i=0;i<n;i++){
   let a=i*2.399,vel=R(.24,1.9);
   life.wake.push({p,t:clock+R(0,.43),c:style===3?0xffdb73:style===1?pick([0xffc0cd,0xfff8f0,0xffafb6]):pick([0xf5ff9e,0xffffdf,0xfee193]),a,vel,d:R(1.23,3.52),size:R(.031,.112),b:R(.06,.7)});
 }
 life.wake=life.wake.slice(-224);
}
function swim(dt,t){
 const shoal=life.shoal;
 for(let j=0;j<shoal.length;j++){
   const f=shoal[j],m=f.m,rate=f.da*(1+.18*cos(t*.82+f.phase));
   f.a+=dt*rate;
   let x=f.rx*cos(f.a)+.078*cos(f.phase+1.477*t),z=f.rz*sin(f.a)+.123*sin(f.phase+1.12*t);
   let p=m.position,dx=x-p.x,dz=z-p.z;
   if(food){
      let d=clock-food.t,dist=hypot(p.x-food.x,p.z-food.z),speed=smooth(0,.46,d)*(1-smooth(2.4,5.25,d))*smooth(5.8,2.6,dist);
      if(speed>.005){
       let a=f.phase+.91*d;
       dx=lerp(dx,food.x+.415*cos(a)-p.x,speed);dz=lerp(dz,food.z+.375*sin(a)-p.z,speed);
      }
   }
   if(dt===0){m.rotation.y=-atan2(f.rz*cos(f.a)*rate,-f.rx*sin(f.a)*rate)}
   else{
     let speed=hypot(dx,dz),turn=-atan2(dz,dx)-m.rotation.y;
     if(speed>.014)m.rotation.y+=clamp(atan2(sin(turn),cos(turn)),-4.71*dt,4.71*dt);
     let step=min(1.733,speed*2.98)*dt;
     p.x+=step*cos(m.rotation.y);p.z-=step*sin(m.rotation.y);
   }
   p.y=-.124+.039*cos(t*1.59+f.phase);m.rotation.z=.027*sin(f.phase+t*3.1);
   if(j===0&&t>(life.lastKoi||1.8)){
     let q=shoal[floor(t*5.32)%8].m.position;ripple(q.x,q.z,.42);life.lastKoi=t+2.76;
   }
 }
}
function flight(dt,t){
 let boost=exp(-max(0,clock-life.flight)*.64)*(life.flight?1:0);
 life.pace+=dt*(.158+boost*.216);
 for(let [i,m] of life.flock.entries()){
   let a=life.pace+1.114-i*.178,z=-sin(a)*5.04+[-.08,-.84,.09][i],x=10.1*cos(a);
   let y=1.981+sin(a)*.976+.19*sin(1.04*t+i*3.91)+.08*cos(a*5.6)+[0,.47,-.16][i]+boost*.758;
   m.position.set(x,y,z);m.rotation.y=-atan2(-5.04*cos(a),-10.1*sin(a));m.rotation.z=-.069*cos(t*.921+i)+.053*boost;m.rotation.x=(.14+.026*i)*cos(a)+.05*sin(t*1.18);
 }
}
const firefly=[1.27,1.18,.657],moonlit=[1.14,1.251,1.446],flame=[1.416,.67,.196],rose=[1.3,.813,.927];
function advanceLife(dt,now){
 const g=garden,t=g.clock,a=U.uSeason.value,night=g.night,since=g.trigger;
 const {seeds,sprites,lanterns}=life,dot=sprites.dot;
 swim(dt,t);flight(dt,t);
 // Light halos have a tiny viewward offset to sit outside the opaque paper.
 for(let [x,y,z,intensity,r] of g.lights){
   let front=unit([camera.position.x-x,camera.position.y-y,camera.position.z-z]);let q=madd([x,y,z],front,.141+.14*r);
   let pulse=.46*U.uFire.value+.26*U.uGlass.value,bright=.111+.28*night+g.dusk*.26+pulse;
   dot(...q,1.23*r,bright,1,flame);dot(...q,.477*r,bright*.937,1,[1.3,.896,.484]);
 }
 const count=min(seeds.length,212+ceil(a.x*154+night*262+a.z*96+a.w*984));
 for(let i=0;i<count;i++){
   let [x,y,z,w,j,f]=seeds[i],u=j+t*.812;
   let snow=i>=216&&a.w>.12;
   let speed=snow?.462:.03+.253*a.x+.237*a.z;
   x+=.37*sin(u*.43)+.17*cos(j*.41+t*.609);z+=.29*sin(u*.66);
   y=((y-t*speed*(.521+f))%8.7+8.7)%8.7;
   let alpha=(.63+.29*sin(j+t*2.13))*smooth(0.,.59,y)*smooth(8.7,7.3,y);
   if(snow)dot(x+.31*sin(t*.628+j),y,z,.041*w,alpha*a.w*.826,0,moonlit);
   else if(i%3!==1&&(a.x+a.z)>.24&&i<388){
      let pink=a.x>a.z;
      dot(x,y,z,.063*w,alpha*(a.x+a.z),2,pink?rose:f<.52?0xffbb44:0xff7b27,j+t*2.29);
   }else{
      let hue=night>.4?moonlit:firefly;
      dot(x,y,z,.031*w,alpha*(.65+night*.44),0,hue);
      if(night>.4&&i%4===0)dot(x,y,z,.124*w,alpha*.87,5,hue);
   }
 }
 for(let i=0;i<68;i++){
   let [x,y,z,w,j,f]=seeds[i];
   x=.61*x+.25*cos(j+t*.76);y=.133+.183*y+.21*cos(t*.601+j);z=.485*z+.27*sin(u0(j,t));
   let light=pow(max(0,sin(t*1.451+j)),2);
   dot(x,y,z,.037*w,light,6,firefly);dot(x,y,z,.224*w,light*.41,1,firefly);
 }
 for(let i=0;i<12;i++){
   let [x,y,z,w,j,f]=seeds[500+i];
   x=x*.49+.46*cos(t*.84+j);z=.346*z+.26*sin(t*1.6+j);y=.83+.16*y+.162*sin(t*2.34+j);
   dot(x,y,z,.112*w,.71*(1-a.w),3,i%3===2?firefly:[1.21,1.17,1.095],j+t*17.63);
 }
 for(let b of life.wake){
   let age=clock-b.t,f=age/b.d;if(f<0||f>1)continue;
   let size=age*b.vel,s=age*.84+b.a;
   let x=b.p[0]+size*cos(s),z=b.p[2]+size*sin(s),y=b.p[1]+b.b*age+.687*sin(f*PI);
   dot(x,y,z,b.size,smooth(1,.347,f),2,b.c,s*6.42);
 }
 life.wake=life.wake.filter(q=>clock-q.t<q.d);
 if(g.shore){
   for(const render of g.effects)render(dot,t,since,seeds);
   sprites.commit();return;
 }
 if(mode===3&&since<9.9){
   for(let i=0;i<43;i++){
     let [x,y,z,w,j,f]=seeds[i],age=since-2.2*f,progress=age/6.8;
     if(age<0||progress>1)continue;
     let r=progress*4.871+.23;
     let u=j+1.46*age;
     dot(r*cos(u)+.183*sin(u*4.6),1.69+age*.632+.4*sin(j+age*2.32),.48+age*.483+.78*sin(u),w*.204,smooth(1,.61,progress),3,i%3?firefly:rose,j+age*16.03);
   }
 }
 // A pulse of pollen follows the chime.
 if(mode===0&&since<4.33){
   for(let i=0;i<91;i++){
     let a=i*2.399,R=.36+since*1.23,fade=smooth(3.68,.01,since);
     dot(.764+R*cos(a),1.822+since*.89+.109*cos(a*3)+sin(i*18)*.177,-.349+R*sin(a),.023+.033*fade,fade,0,firefly);
   }
 }
 if(mode===2){
   let pulse=exp(-since*.363);
   for(let i=0;i<119;i++){
     let [x,y,z,w,j,f]=seeds[i];let age=(t*(1.546+w*.852)+j)%1;
     dot(2.622+.56*sin(j)*age,.106+.46*age*(1-age)*(1+pulse)*2.14,1.542+.537*cos(j)*age,w*(.023+pulse*.016),.63*(1-age),6,moonlit);
     if(i<26)dot(2.676+.218*cos(j)-.23*age,1.725-1.43*age*age,1.361+.373*f,.034*w,.462,6,moonlit);
     if(i<18){let h=(t*.181+j)%1;dot(-2.22+h*.65,4.098+h*1.518,-.242+h*.27,.467+.764*h,.124*pow(sin(h*PI),1.1),4,0xf5ebd4,t*.064+j)}
   }
 }
 if(mode===4){
  for(let [i,q] of lanterns.entries()){
   const tick=i>3?since-.164*(i-4):((t*.463+q.phase*2)%10)-1.1;
   q.m.visible=tick>0&&tick<13;
   if(!q.m.visible)continue;
   const r=smooth(0,1,tick)*smooth(12.97,8.1,tick),v=1+.057*cos(t*2.37+q.phase),lift=i>3?q.v+.281:q.v;
   q.m.position.set(q.x+.482*sin(t*.48+q.phase),tick*lift+.14,q.z+.223*cos(t*.573+q.phase));
   q.m.rotation.z=.17*sin(t+q.phase);q.m.rotation.y=t*.229+q.phase;q.m.scale.setScalar(r*(i>3?.634:.45));
   dot(q.m.position.x,q.m.position.y+.08,q.m.position.z+.12,.973*r,.623*v,1,flame);
  }
  for(let j=0;j<44;j++){
    let a=j*2.4+t*.38,h=cos(j*9.13+t*.51),r=sqrt(max(0,1-h*h))*(1.62+.5*exp(-since*.4));
    dot(g.at[0]+r*cos(a),4.04+h*1.64,-.44+r*sin(a),.085,.41+.31*sin(j*1.1+t),5,firefly);
  }
 }
 sprites.commit();
}
function u0(j,t){return t*.724+j*.573}
