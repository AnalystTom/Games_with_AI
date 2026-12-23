// Three London coachbuilders. Metres, nose -Z. One rigid joint per vertex:
// body, offside door, wipers and four hubs. The shadow pass uses the same rig.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';
import {seatRails} from './kerb.mjs';
const {PI,sin,cos,abs,min,max}=Math, sides=[-1,1];
const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i)),mix=(a,b,t)=>a+(b-a)*t;
// Half-beam, half-length, tyre, axles, belt, header, screen feet & headers, B pillar.
const types={
 cab:[.91,2.30,.338,1.43,1.064,1.665,-.954,-.69,1.78,1.56,.16],
 hatch:[.856,2.025,.302,1.27,.873,1.319,-.98,-.344,1.74,1.41,.48],
 van:[.945,2.375,.347,1.49,1.17,1.99,-1.44,-.88,2.197,2.174,-.144]
};
const black=0x101116,trim=[0x282930,.49],rubber=0x222328,paint=[0xffffff,.19,.21,1],
 chrome=[0xe4e7ed,.154,.89],alloy=[0xb3b4ba,.304,.64],glass=[0x213244,.117,.25],
 red=[0xcc0b17,.247,.12,3],amber=[0xff7114,.26,.1,4],beam=[0xfff3cf,.19,.24,2],
 white=[0xffffff,.36,.08,5],taxi=[0xffffff,.25,.09,6],flash=[0xfc2218,.27,.2];
// Horizontal rolled corners, ordered clockwise from the back.
function ring(w,a,b,r,d=r,n=3){
 const row=[];
 for(let k=0;k<4;k++)row.push(...seq(n,t=>[(k===0||k===3?w-r:r-w)+r*cos((k+t)*PI/2),(k<2?b-d:a+d)+d*sin((k+t)*PI/2)]));
 return [...row,row[0]];
}
class Skin{
 constructor(low,compact){this.low=low;this.compact=compact;this.p=[];this.c=[];this.m=[];this.uv=[];this.i=[];this.j=0}
 grid(rows,style,uv){
  const [hex,r=.78,m=0,k=0]=typeof style==='number'?[style]:style,c=new T.Color(hex),n=rows[0].length;
  for(const [j,row] of rows.entries())for(const [i,p] of row.entries()){
   const a=this.p.length/3;this.p.push(...p);this.c.push(c.r,c.g,c.b);this.m.push(r,m,k,this.j);
   this.uv.push(...(uv?.(i,j)||[.01,.01]));
   if(i&&j)this.i.push(a-n-1,a-n,a-1,a-1,a-n,a);
  }
 }
 box(x,y,z,w,h,l,c,r=0){
  if(!r||this.low||this.compact&&r<.03){
   const p=(a,b,d)=>[x+a*w/2,y+b*h/2,z+d*l/2];
   for(const s of sides)for(let i=0;i<3;i++)this.grid(sides.map(a=>sides.map(b=>i===0?p(s,a,b):i===1?p(a,s,b):p(a,b,s))),c);
   return;
  }
  const e=min(r,h*.45,w*.44,l*.44),row=(v,f)=>ring(w/2-f,z-l/2+f,z+l/2-f,e-f*.9,e-f*.9,2).map(([u,t])=>[x+u,y+v,t]);
  const q=h/2,A=row(-q,e*.8),B=row(q,e*.8);
  this.grid([A,row(e-q,0),row(q-e,0),B],c);
  for(const a of [A,B])this.grid([a,a.map(()=>[x,a[0][1],z])],c);
 }
 ball(x,y,z,w,h,l,c,n=12){
  if(this.low)n=6;else if(this.compact)n=min(n,10);
  this.grid(seq(n/2,v=>seq(n,u=>[x+w*cos(2*PI*u)*sin(v*PI),y+h*cos(v*PI),z+l*sin(2*PI*u)*sin(v*PI)])),c);
 }
 line(points,r,c,n=5){
  if(this.low&&r<.023)return;
  const v=points.map(p=>new T.Vector3(...p)),up=new T.Vector3(0,1,0);
  this.grid(v.map((p,i)=>{
   const a=v[min(i+1,v.length-1)].clone().sub(v[max(0,i-1)]).normalize();
   if(abs(a.dot(up))>.96)up.set(1,0,0);
   const b=up.clone().cross(a).normalize();up.crossVectors(a,b);
   return seq(n,t=>p.clone().addScaledVector(b,r*cos(2*PI*t)).addScaledVector(up,r*sin(2*PI*t)).toArray());
  }),c);
 }
 label(x,y,z,w,h,s,id,side=false){
  this.grid(sides.map(b=>sides.map(a=>[x+(side?0:s*a*w/2),y+b*h/2,z-(side?s*a*w/2:0)])),id===6?taxi:white,(i,j)=>[.005+.99*i,1-(id+.99-.98*j)/10]);
 }
 finish(){
  const g=new T.BufferGeometry();
  for(const [key,a,n] of [['position',this.p,3],['color',this.c,3],['coat',this.m,4],['uv',this.uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(a,n));
  g.setIndex(this.i);g.computeVertexNormals();g.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),3.4);return g;
 }
}
function lettering(){
 const a=document.createElement('canvas');a.width=512;a.height=1280;
 const c=a.getContext('2d');c.textAlign='center';c.textBaseline='middle';
 function text(str,x,y,h,w,col,font='900'){
  c.fillStyle=col;c.font=font+' '+h+'px Arial';c.fillText(str,x,y,w);
 }
 for(const [i,str] of ['K482 LDN','M717 GTI','P304 WEC','K482 LDN','M717 GTI','P304 WEC','T A X I','SWIFT','16V','LONDON'].entries()){
  c.save();c.translate(0,128*i);c.fillStyle=i===7?'#132944':i===8?'#12121a':i===6?'#ffad14':i<3?'#ffbd0e':'#fff6de';c.fillRect(0,0,512,128);
  if(i===7){
   for(let j=0;j<3;j++){c.fillStyle=['#ffbc18','#ff7712','#e02e1f'][j];c.fillRect(0,26+19*j,132-18*j,14)}
   text(str,303,57,103,354,'#fff9df','italic 900');text('W E S T   E N D   C O U R I E R S',301,106,19,366,'#ffc52a');
  }else if(i===9){text('LICENSED TAXI',256,32,46,472,'#20252a');text('LONDON   42187',256,89,62,472,'#152130')}
  else text(str,256,73,115,473,i===8?'#ff3724':'#101219');
  c.restore();
 }
 const m=new T.CanvasTexture(a);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m;
}
function model(kind,low,compact){
 const b=new Skin(low,compact),g=new Skin(low,compact),cab=kind==='cab',van=kind==='van',hot=!cab&&!van;
 const [W,E,r,A,Y,H,F,U,B,V,D]=types[kind],L=E-.108,G=W-(cab?.092:.038),R=G-(hot?.128:van?.043:.076);
 const sill=hot?.15:.205,cut=A-r-.067,hinge=max(F,-cut+.02),lip=cab?paint:trim,top=Y-(hot?.174:.212),n=low?6:16;
 const arch=z=>[[z-r-.052,sill],...seq(n,t=>[z-(r+.052)*cos(PI*t),r+(r+.046)*sin(PI*t)]),[z+r+.052,sill]];
 const cap=s=>L-(van&&s>0?.055:.166);
 const screen=(s,t,u)=>[u*mix(G,R,t),mix(Y,H,t)+.038*(1-u*u),mix(s<0?F:B,s<0?U:V,t)+s*(1-u*u)*(van&&s>0?.016:.082)];
 b.box(0,sill+.063,0,W*2-.596,.141,cap(-1)*2,black);
 for(const s of sides){
  // Actual wheel openings: turned bead, dark return and an inner tub.
  for(const a of sides){
   const z=a*A,arc=arch(z),row=(x,d)=>arc.map(([q,h])=>[s*x,h+d*max(0,h-r)/r,q+(q-z)*d/r]);
   b.grid([arc.map(()=>[s*(W-.31),r,z]),row(W-.31,0),row(W+.012,0)],black);
   b.grid([row(W,0),row(W+.027,.006),row(W+.031,.021),row(W+.013,.043),row(W-.032,.056)],lip);
  }
  function flank(edge,end,door){
   b.j=door&&s>0?1:0;
   const from=edge[0][0],to=edge.at(-1)[0],pts=[from,to];
   const layer=(x,t)=>edge.map(([z,h])=>[s*x,mix(h,top,t),z]);
   b.grid([layer(W-.041,0),layer(W-.014,.13),layer(W+.003,.48),layer(W+.003,.82),layer(W,1)],paint);
   if(end)pts.splice(1,0,end<0?F:B);
   const band=(x,t)=>pts.map(z=>[s*x,mix(top,Y-(abs(z)===cap(end)?(end<0?hot?.116:van?.158:.085:cab?.099:.029):0),t),z]);
   b.grid([band(W,0),band(W+.006,.19),band(W+.003,.4),band(W-.008,.62),band(G+.024,.918),band(G,1)],paint);
   if(!end){
    const l=to-from,z=(to+from)/2,x=s*W;
    b.box(s*(W-.071),sill+.339,z,.089,.657,l-.01,trim,.03);
    b.box(x,sill+.029,z,.043,.067,l,cab?trim:paint,.013);
    if(hot)b.box(x,sill+.085,z,.054,.019,l,trim);
    b.box(x,Y-(cab?.186:.213),z,.029,cab?.023:.083,l,cab?chrome:trim,.01);
    if(hot)b.box(s*(W+.017),Y-.198,z,.006,.014,l,flash);
    if(door||cab)b.line([[x,sill+.032,to],[s*(W+.004),top,to],[s*(W+.008),top+.062,to],[s*G,Y,to]],.006,black);
    if(door||cab){
     const h=Y-.124;
     b.ball(x,h,to-.153,.025,.034,.112,black);
     b.box(s*(W+.029),h+.009,to-.153,.036,.033,.177,cab?chrome:trim,.016);
    }
   }
  }
  flank([[-cap(-1),sill],...arch(-A),[hinge,sill]],-1);
  flank([[hinge,sill],[D,sill]],0,true);flank([[D,sill],[cut,sill]],0);
  flank([[cut,sill],...arch(A),[cap(1),sill]],1);
  // The nose and tail run into the flanks around rolled corners. A pressed
  // bonnet spine lifts the cab bonnet above its two separate lamp nacelles.
  const rise=s<0?(hot?.116:van?.158:.085):cab?.099:.029;
  const end=(w,y,d=0)=>seq(n,t=>{
   const u=sin((t-.5)*PI),v=Math.sqrt(max(0,1-u**8));
   return [u*w,y,s*mix(cap(s),L-d,v)];
  });
  const belt=(w,t,d)=>end(w,mix(top,Y-rise,t),d);
  const rim=belt(G,1,cab?.085:.036);
  b.grid([end(W-.041,sill,.055),end(W-.014,mix(sill,top,.13)),end(W+.003,mix(sill,top,.48)),end(W+.003,mix(sill,top,.82)),belt(W,0),belt(W+.006,.19),belt(W+.003,.4,.004),belt(W-.008,.62,.013),belt(G+.024,.918,cab?.04:.023),rim],paint);
  const deck=seq(9,t=>rim.map(([x,y,z])=>{
   const u=x/G,p=screen(s,0,u),v=abs(u);
   const crease=s<0?(cab?.117*(1-min(1,max(0,(v-.39)*6)))+.049*Math.exp(-(((v-.779)*8)**2)):.029*(1-v*v)+.014*cos(PI*u*3)):.037*(1-v*v);
   return [mix(x,p[0],t),mix(y,p[1],t)+crease*sin(PI*t),mix(z,p[2],t)];
  }));
  b.grid(deck,paint);
  if(!low&&s<0)for(const i of [cab?5:4,cab?11:12])b.line(deck.map(row=>row[i]),.005,cab?chrome:black);
  // Panes and seals follow the same curved surface, including door glass.
  function window(at,wide=false){
   const rr=(a,d,r=cab?.172:.111)=>{
    if(r&&wide&&cab&&s>0){a+=.066;d+=.049}
    const p=ring(1-a,d,1-d,r,r,low?1:4);
    return p.flatMap(([x,t],i)=>{
     const u=p[i+1]?.[0];
     return wide&&abs(x-u)>1?seq(n,v=>at(mix(x,u,v),t)).slice(0,-1):[at(x,t)];
    });
   };
   const edge=rr(0,0,0);
   b.grid([edge,rr(.057,.065)],paint);
   b.grid([rr(.057,.065),rr(.084,.101)],black);
   const pane=rr(.084,.101),half=(pane.length-1)/2;
   g.grid([pane.slice(0,half),pane.slice(half,-1).reverse()],glass);
   if(!low)b.line(rr(.062,.071),cab?.011:.009,cab?chrome:trim);
  }
  if(van&&s>0){
   b.grid([0,1].map(t=>seq(10,u=>screen(s,t,2*u-1))),paint);
  }else window((u,t)=>screen(s,t,u),true);
  const side=(z,t)=>[s*mix(G,R,t),mix(Y,H,t),z];
  function panel(a,d,e,f,door){
   b.j=g.j=door&&s>0?1:0;
   const at=(u,t)=>side(mix(mix(a,d,t),mix(e,f,t),.5+.5*u),t);
   if(van&&!door)b.grid([0,1].map(t=>[-1,1].map(u=>at(u,t))),paint);
   else window(at);
  }
  const post=van?-1.315:hinge;
  panel(post,U,D,D,true);
  const mz=hinge+.183,my=Y+.124;
  b.line([[s*G,Y+.022,mz],[s*(W+.093),my,mz]],.027,trim);
  b.box(s*(W+.096),my+.026,mz,.213,van?.299:.128,.113,cab?chrome:hot?paint:trim,.051);
  b.ball(s*(W+.096),my+.026,mz+.054,.091,van?.129:.054,.011,alloy);
  b.j=g.j=0;
  b.grid([[side(F,0),side(post,0)],[side(U,1),side(U,1)]],paint);
  if(cab){panel(D,D,1.115,1.09);panel(1.115,1.09,B,V)}
  else if(hot){
   panel(D,D,B-.107,V-.097);
   b.grid([[side(B-.107,0),side(B,0)],[side(V-.097,1),side(V,1)]],paint);
  }else panel(D,D,B,V);
  b.line([[s*R,H,U],[s*R,H,V]],.017,cab?chrome:trim);
  if(van)b.line([[s*G,Y,post],[s*G,Y,hinge]],.009,black);
  // Curved header, rain gutters and crown.
  const roof=seq(5,t=>seq(n,v=>{
   const u=2*v-1,p=screen(s,1,u),a=t*PI/2;
   return [p[0]-u*.107*(1-cos(a)),p[1]+.084*sin(a),p[2]-s*.084*(1-cos(a))];
  }));
  b.grid(roof,paint);
  if(s<0)continue;
  const span=(i,t)=>{const [x,y,z]=roof[i][0];return [-x,y,mix(U+V-z,z,t)]};
  for(const k of sides)b.grid(roof.map((row,i)=>[0,1].map(t=>{const [x,y,z]=span(i,t);return [x*k,y,z]})),paint);
  b.grid(seq(6,t=>roof[5].map(([x,y,z])=>[x,y+.024*sin(PI*t),mix(U+V-z,z,t)])),paint);
 }
 const plate=cab?0:hot?1:2,wipers=[];
 for(const s of sides){
  const front=s<0,z=s*(E-.118),y=hot?.347:.386;
  if(!low){
   // Two pairs of soft haloes live in the glass pass, not four sprites.
   for(const l of sides){
    const x=front?.626:hot?.54:van?.82:.622,h=front?hot?.594:.77:hot?.562:van?.902:.692;
    const centre=[l*x,h,s*(L+(front?.102:van?.076:.073))];
    g.grid([[centre,centre],[centre,centre]],[0xffffff,0,0,front?7:8],(i,j)=>[2*i-1,2*j-1]);
   }
   if(!front&&!van)for(let i=0;i<5;i++){
    const t=.27+i*.107;
    b.line(seq(12,u=>{const p=screen(1,t,(u-.5)*(cab?1.51:1.696));p[2]-=.012;return p}),.0016,0x583d2f,3);
   }
  }
  b.box(0,y,z,W*2+.032,hot?.217:van?.247:.123,.233,trim,.056);
  if(!van)b.box(0,y+.025,z,W*2+.043,cab?.039:.014,.244,cab?chrome:flash,.009);
  const py=front?y:hot?.595:van?.644:.683,pz=front?-E-.008:L+.048;
  b.box(0,py,pz,.561,.145,.046,black,.018);b.label(0,py,pz+s*.025,.516,.115,s,plate+(front?3:0));
  if(!low){
   // Blade and arm share a spindle on the raked windscreen.
   const base=screen(-1,.105,s<0?-.813:.002),blade=hot?.516:.535;
   base[2]-=.039;
   b.j=6+wipers.length;wipers.push(base);
   const point=t=>[base[0]+t*blade,base[1]+t*.031,base[2]-.013*sin(PI*t)];
   b.line([base,point(.66)],.008,alloy);
   b.line(seq(6,t=>point(.199+t*.927)),.012,black);b.j=0;
   b.ball(s*(W+.008),top-.064,-cut-.048,.014,.026,.057,amber);
   b.line([[s*(W+.002),sill+.057,hinge],[s*(W+.005),top,hinge],[s*G,Y,hinge]],.007,black);
  }
 }
 const lens=(x,y,z,d)=>{
  b.ball(x,y,z,d,d,.058,chrome,20);b.ball(x,y,z-.026,d*.86,d*.86,.047,beam,20);
  if(!low)for(let k=-3;k<=3;k++){
   const f=k*.21;
   b.line(seq(7,t=>{const a=(t-.5)*2.04;return [x+d*f,y+d*.83*sin(a)*cos(f),z-.027-.047*cos(a)*cos(f)]}),.003,alloy);
  }
 };
 if(cab){
  // High vertical radiator with a rolled chrome rim and individual flutes.
  b.box(0,.747,-L,.742,.581,.165,chrome,.077);b.box(0,.744,-L-.061,.664,.517,.062,black,.026);
  for(let i=-9;i<=9;i++)b.box(.033*i,.747,-L-.097,.012,.476,.012,chrome);
  b.ball(0,1.051,-L+.042,.048,.045,.082,chrome);
  b.box(0,1.815,-.476,.511,.054,.207,trim,.024);
  b.box(0,1.91,-.476,.643,.209,.249,black,.062);
  b.label(0,1.91,-.602,.566,.149,-1,6);
  b.box(0,1.921,-.351,.5,.084,.012,amber);
  b.box(0,.512,L+.024,.375,.114,.028,trim,.009);
  b.line([[.469,.211,L-.232],[.469,.211,E]],.036,alloy,14);
  b.ball(.469,.211,E,.029,.029,.005,black);
  b.box(0,.876,L+.018,1.448,.028,.041,chrome,.01);
  b.box(0,.811,L+.04,.308,.03,.053,chrome,.012);
  b.label(0,.518,L+.043,.349,.092,1,9);
  for(const s of sides){
   const x=.623*s;
   b.ball(x,.752,-L+.248,.247,.252,.308,paint,20);
   lens(x,.766,-L-.036,.143);
   b.ball(x,.551,-L-.031,.063,.062,.024,chrome);b.ball(x,.551,-L-.042,.054,.052,.023,amber);
   b.ball(x,1.002,-L+.235,.065,.05,.078,amber);
   b.box(x,.69,L,.167,.443,.112,chrome,.05);
   b.box(x,.693,L+.038,.144,.406,.062,black,.028);
   b.line([[x-.051,.687,L+.089],[x+.051,.687,L+.089]],.004,red);
   for(const [h,c] of [[.818,amber],[.692,red],[.558,white]]){
    b.box(x,h,L+.068,.118,.104,.038,c,.015);
    if(!low)for(let i=-1;i<=1;i++)b.box(x,h+i*.022,L+.087,.114,.004,.003,trim);
   }
   for(const k of sides)b.box(s*.472,.398,k*(E-.042),.073,.212,.093,trim,.032);
   b.line([[s*.514,.908,L-.032],[s*.514,.834,L+.01],[s*.514,.48,L+.01]],.006,black);
  }
 }else if(hot){
  // Three-door homologation special: four lamps, deep chin and twin tips.
  b.box(0,.592,-L,1.62,.288,.093,trim,.042);
  b.box(0,.595,-L-.048,1.48,.249,.025,black);
  for(let i=-3;i<=3;i++)b.box(0,.598+i*.029,-L-.067,.724,.012,.015,trim);
  b.box(0,.713,-L-.068,1.453,.015,.014,flash);
  b.label(0,.593,-L-.078,.179,.061,-1,8);
  b.box(0,.204,-L+.008,1.663,.132,.166,paint,.053);
  b.box(0,.164,-L,.848,.101,.194,black,.026);
  b.box(0,.598,L,1.491,.265,.083,trim,.029);
  b.label(.48,.784,L+.007,.173,.059,1,8);
  b.box(0,H+.108,V+.043,1.446,.066,.327,trim,.032);
  b.box(0,H+.139,V+.072,1.43,.041,.241,paint,.019);
  b.box(0,H+.089,V+.209,.475,.025,.009,red);
  b.line([[-.31,.922,1.823],[.165,1.008,1.773]],.012,black);
  b.box(0,.739,L+.028,.271,.028,.058,trim,.012);
  b.box(0,.723,L+.046,.214,.009,.026,alloy);
  b.line([[0,H+.141,1.055],[0,H+.428,1.418]],.009,black);
  for(const s of sides){
   lens(s*.603,.595,-L-.06,.116);lens(s*.384,.595,-L-.06,.086);
   b.box(s*.597,.363,-E,.216,.069,.022,amber,.009);
   b.box(s*.59,.217,-L-.083,.184,.072,.029,beam,.012);
   b.box(s*.535,.562,L+.046,.412,.103,.035,red,.016);
   for(const k of sides)b.box(s*(.535+k*.106),.672,L+.046,.201,.085,.036,k>0?amber:white,.012);
   for(let i=0;i<3;i++)b.box(s*.533,.523+i*.03,L+.065,.408,.006,.005,trim);
   const x=-.55+s*.048;
   b.line([[x,.158,L-.244],[x,.158,E]],.044,alloy,16);b.ball(x,.158,E,.037,.037,.004,black);
   b.box(s*(W-.079),.234,A+.352,.172,.244,.046,rubber,.019);
  }
 }else{
  // Panel van: stamped barn doors, cargo ribs and painted courier boards.
  b.box(0,.728,-L,.99,.377,.104,black,.049);
  for(let i=-2;i<=2;i++)b.box(0,.727+i*.059,-L-.06,.915,.021,.024,trim);
  b.ball(0,.733,-L-.085,.093,.043,.018,chrome);
  b.box(0,1.333,L-.112,1.655,1.486,.251,paint,.056);
  b.box(0,1.364,L+.018,.014,1.41,.009,trim);
  b.label(-.362,.937,L+.023,.587,.165,1,7);
  b.box(.146,1.105,L+.019,.196,.057,.047,trim,.017);
  for(const s of sides){
   b.box(s*.689,.789,-L,.423,.237,.138,trim,.046);
   b.box(s*.654,.797,-L-.065,.293,.181,.046,beam,.021);
   b.box(s*.851,.797,-L-.019,.092,.18,.129,amber,.026);
   b.box(s*.833,.881,L-.017,.166,.64,.102,trim,.041);
   for(let i=-3;i<=3;i++)b.box(s*.657+.031*i,.794,-L-.089,.004,.141,.004,alloy);
   b.box(.697*s,.41,-E,.173,.058,.011,0x43464b);
   b.box(s*.704,.384,E,.213,.046,.011,[0xa00d12,.33,.2]);
   for(const [y,c] of [[1.074,amber],[.903,red],[.733,white],[.633,red]])b.box(s*.823,y,L+.035,.125,y>.8?.151:.078,.04,c,.015);
   for(const y of [.794,1.905])b.box(s*.729,y,L+.033,.114,.057,.05,trim,.012);
   b.box(s*.397,1.561,L+.021,.665,.739,.033,trim,.014);
   b.box(s*.397,1.562,L+.04,.64,.71,.021,glass);
   b.box(s*.409,1.182,L+.067,.636,.044,.032,red);
   b.box(s*(G-.022),1.575,.992,.051,.646,2.132,trim,.025);
   b.label(s*(G+.008),1.58,.992,2.106,.611,s,7,true);
   b.box(s*(W+.004),1.002,.99,.033,.056,2.195,0xe83220);
   b.box(s*(W+.004),1.058,.99,.026,.024,2.191,amber);
   b.box(s*W,.888,1.554,.039,.05,1.096,trim,.014);
   b.box(s*W,.794,.101,.078,.073,.211,trim,.016);
   b.line([[s*W,.246,1.02],[s*(W+.004),.909,1.02],[s*G,Y,1.02],[s*R,H,1.02]],.005,trim);
   for(const x of [.17,.42,.648])b.box(s*x,H+.126,.611,.085,.037,2.478,paint,.018);
  }
 }
 const [seat,hip]=seatRails[kind],head=H-.178;
 b.box(0,Y-.149,F+.179,G*1.89,.268,.388,trim,.056);
 b.box(0,Y-.108,B-.387,1.443,.319,.641,trim,.054);
 if(van)b.box(0,1.205,-.024,1.668,1.605,.059,trim);
 for(const s of sides){
  b.box(.401*s,Y-.087,seat+.184,.519,.515,.161,trim,.072);
  b.box(.401*s,head-.063,seat+.19,.277,.201,.143,black,.056);
  b.box(.401*s,hip-.122,seat-.044,.513,.137,.499,trim,.061);
 }
 if(!low){
  b.line(seq(18,t=>[.398+.166*cos(2*PI*t),Y+.16*sin(2*PI*t),seat-.346-.065*sin(2*PI*t)]),.021,black);
  b.box(0,H-.078,U+.105,.254,.079,.036,trim,.018);
 }
 // Lathed tyres and dished wheels in hub-local coordinates.
 let joint=2;
 for(const a of sides)for(const s of sides){
  b.j=joint++;
  const turn=(profile,c)=>b.grid(profile.map(([x,d])=>seq(low?12:compact?20:28,t=>[s*x,d*cos(2*PI*t),d*sin(2*PI*t)])),c);
  const h=hot?.221:.207;
  turn([[-.093,0],[-.099,r-.044],[-.076,r],[.068,r],[.093,r-.026],[.103,r-.059],[.095,h]],rubber);
  turn([[.096,h],[.107,h-.004],[.104,h-.018],[.08,h-.022]],chrome);
  turn([[.08,h-.021],[.076,0]],low?alloy:black);
  if(low)continue;
  if(!compact)for(const x of [-.048,0,.048])turn([[x-.005,r+.001],[x+.005,r+.001]],black);
  turn([[.103,r-.061],[.105,r-.066],[.102,r-.069]],0x333438);
  if(hot){
   turn([[.081,.155],[.082,.146],[.082,.079]], [0x57555a,.42,.55]);
   turn([[.098,.188],[.096,.194]],alloy);
  }
  const count=hot?5:10;
  for(let i=0;i<count;i++){
   const v=2*PI*i/count;
   b.grid([[.036,.58,.117],[h-.054,hot?.155:.19,.106],[h-.018,hot?.188:.242,.09]].map(([d,q,x])=>seq(4,t=>[s*(x+.011*sin(PI*t)),d*cos(v+q*(2*t-1)),d*sin(v+q*(2*t-1))])),alloy);
   if(hot)b.ball(s*.123,.049*cos(v),.049*sin(v),.011,.009,.009,black,6);
  }
  b.ball(.104*s,0,0,.033,cab?.127:.072,cab?.127:.072,cab?chrome:alloy);
  b.ball(.137*s,0,0,.008,.031,.031,trim,8);
 }
 return [b.finish(),g.finish(),hinge,wipers];
}
// Share the Standard lighting, sun shadows and London panorama. A second
// reflection lobe gives lacquer and wet glass the passing high street.
function finish(u,panes=false,depth=false){
 const mat=depth?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}):new LitSurface({vertexColors:true,transparent:panes,depthWrite:!panes});
 mat.side=T.DoubleSide;mat.forceSinglePass=true;
 mat.customProgramCacheKey=()=>`kerb-${panes}-${depth}`;
 mat.onBeforeCompile=q=>{
  Object.assign(q.uniforms,u);
  const vary='varying vec3 surface,wp; varying vec2 st;\n';
  q.vertexShader='attribute vec4 coat;uniform mat4 rig[8];\n'+vary+q.vertexShader
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    objectNormal=mat3(rig[int(coat.w)])*objectNormal;`)
   .replace('#include <begin_vertex>',`vec3 transformed=(rig[int(coat.w)]*vec4(position,1.)).xyz;
    wp=(modelMatrix*vec4(transformed,1.)).xyz; surface=coat.xyz;st=uv;
    ${panes?`if(coat.z>6.5){
     vec3 eye=normalize(-(modelViewMatrix*vec4(transformed,1.)).xyz);
     surface.x=dot(eye,normalMatrix*vec3(0.,0.,sign(position.z)));
     transformed+=(vec4(vec3(uv*(coat.z>7.5?.338:.481),0.)+.231*eye,0.)*modelViewMatrix).xyz;
    }`:''}`);
  if(depth)return;
  q.fragmentShader=vary+`uniform vec3 tint,lamps;uniform float dusk;uniform sampler2D panorama,ink;\n`+q.fragmentShader
   .replace('#include <map_fragment>',`float k=floor(surface.z+.5);
    ${panes?`if(k>6.5){
     float d=dot(st,st),f=.213*exp(-5.9*d)+.36*exp(-32.*d)+.13*exp(-4.*d-201.*st.y*st.y);
     float scale=lamps.x*(.077+.547*dusk)*smoothstep(.23,.91,surface.x);
     gl_FragColor=k>7.5?vec4(3.,.019,.009,f*scale*(.65+lamps.y)):vec4(3.9,2.62,1.29,f*scale);return;
    }`:''}
    if(k==1.)diffuseColor.rgb*=tint;
    if(k>=5.&&st.y>.03)diffuseColor.rgb*=texture2D(ink,st).rgb;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=surface.x;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=surface.y;')
   .replace('#include <emissivemap_fragment>',`
    float light=k==2.?lamps.x*(1.55+5.8*dusk):k==3.?lamps.x*(.92+1.27*dusk+4.47*lamps.y):
     k==4.?lamps.x*.37:k==5.?(st.y>.03?.16+dusk*.32:lamps.z*3.):k==6.?1.1+1.56*dusk:.013+.073*dusk;
    totalEmissiveRadiance+=diffuseColor.rgb*light;`)
   .replace('#include <opaque_fragment>',`
    if(surface.x<.4){
     vec3 V=normalize(vViewPosition),R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
     float edge=pow(1.-clamp(dot(normal,V),0.,1.),3.);
     float az=atan(R.z,R.x+.00001)*.159155+dot(wp.xz,vec2(.0032,-.0029));
     vec2 angle=vec2(az,.588+.566*R.y);
     vec3 env=texture2D(panorama,angle,surface.x*2.).rgb;
     env=mix(vec3(.026,.023,.025),env,smoothstep(-.38,-.142,R.y));
     env*=mix(vec3(1.),vec3(.129,.231,.45),dusk);
     // Narrow warm shop windows and a higher row of sodium street lamps.
     vec2 p=wp.xz+R.xz*9.;
     float h=R.y*8.+wp.y;
     vec2 d=abs(mod(p,3.2)-1.6),pole=mod(p,14.)-7.;
     vec2 shop=(1.-smoothstep(vec2(.81),vec2(1.25),d))*(1.-smoothstep(.53,1.27,abs(h-1.89)))*(.316+.44*exp(-d*9.));
     vec2 light=shop+3.1*exp(-pole*pole-2.*abs(h-4.8));
     env+=vec3(.87,.44,.16)*dusk*mix(light.x,light.y,smoothstep(.42,.82,abs(R.x)));
     float sheen=.112+.363*edge+.72*surface.y*surface.y;
     outgoingLight+=env*sheen*(1.-smoothstep(.23,.42,surface.x));
     ${panes?`diffuseColor.a=.386+.456*edge;outgoingLight=outgoingLight*.48+env*.212+vec3(.005,.014,.022);`:''}
    }
    #include <opaque_fragment>`);
 };
 return mat;
}
function contact(u){
 return new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,premultipliedAlpha:true,
  vertexShader:`varying vec2 p,q;
   void main(){p=position.xz;vec4 w=modelMatrix*vec4(position,1.);q=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec2 p,q;uniform vec3 dims,lamps;uniform float dusk,rain,mirror;uniform sampler2D grit;
   void main(){
    if(mirror>.5)discard;
    vec2 a=abs(p),d=max(vec2(0.),a-dims.xy+.19),t=(a-vec2(dims.x-.098,dims.z))*vec2(5.,3.7);
    float shadow=max(.79*(1.-smoothstep(.01,.61,length(d))),exp(-dot(t,t)));
    float grain=texture2D(grit,q*.783).b;
    float f=max(0.,-p.y-dims.y),r=max(0.,p.y-dims.y),x=a.x-.636+.112*(grain-.5);
    float tail=exp(-x*x/(.019+r*.072)-1.39*r)*smoothstep(.0,.124,r);
    float beam=exp(-x*x/(.165+.103*f*f)-.416*f)*smoothstep(.0,.58,f);
    vec3 light=vec3(1.,.017,.006)*tail*(.47+lamps.y*.783)+vec3(1.,.81,.52)*(beam+.6*lamps.z*tail);
    gl_FragColor=vec4(light*lamps.x*(.162+.66*dusk)*(.41+.59*rain)*(.23+grain),shadow);
   }`});
}
export function kerbArt(scene,ctx){
 const cars=new Map(),forms=new Map(),sky=ctx.tex('trafficReflections'),grit=ctx.tex('tarmacN');
 sky.wrapS=grit.wrapS=grit.wrapT=T.RepeatWrapping;grit.colorSpace=T.NoColorSpace;
 const ink={value:lettering()},floor=new T.PlaneGeometry(8,16).rotateX(-PI/2).translate(0,.033,-3);
 const turn=new T.Euler(),tmp=new T.Matrix4();
 function create(kind){
  const [w,e,r,a,y,h,f,z]=types[kind],rig=seq(7,()=>new T.Matrix4()),tint=new T.Color(),lamps=new T.Vector3();
  const axis=new T.Vector3(0,f-z,h-y).normalize();
  const u={ink,panorama:{value:sky},grit:{value:grit},rig:{value:rig},lamps:{value:lamps},tint:{value:tint},dims:{value:new T.Vector3(w,e,a)},dusk:ctx.u.night,rain:ctx.u.wet,mirror:ctx.u.mirror};
  const root=new T.Group(),body=new T.Mesh(floor,finish(u)),window=new T.Mesh(floor,finish(u,true)),pool=new T.Mesh(floor,contact(u));
  root.name='Kerb • '+kind;body.customDepthMaterial=finish(u,false,true);body.receiveShadow=true;
  pool.renderOrder=1;window.renderOrder=2;root.add(body,window,pool);scene.add(root);
  function pose(m,state,dist){
   const low=!m.active&&!m.door&&dist>(ctx.compact?15:28),key=kind+low;
   if(!forms.has(key))forms.set(key,model(kind,low,ctx.compact));
   const [opaque,clear,hinge,wipers]=forms.get(key);
   body.geometry=opaque;window.geometry=clear;body.castShadow=!low;pool.visible=dist<55;
   root.visible=true;root.position.set(m.x,m.y,m.z);root.rotation.y=-m.yaw;
   tint.setHex(m.tint);lamps.set(+!!m.active,+!!m.braking,+(m.speed<-.04));
   const roll=state.reduced?0:m.lean||0,nod=state.reduced?0:m.nod||0;
   rig[0].makeRotationFromEuler(turn.set(nod,0,roll,'ZXY')).setPosition(roll*.45,.006,nod*.37);
   rig[1].makeRotationY((m.door||0)*1.12).setPosition(w,0,hinge).multiply(tmp.makeTranslation(-w,0,-hinge)).premultiply(rig[0]);
   const sweep=m.active&&!state.reduced&&state.shower>.2 ? .625*(1-cos(state.time*6.7))*state.shower : 0;
   for(let i=0;i<wipers.length;i++){
    const [x,y,z]=wipers[i];
    rig[i+6].makeRotationAxis(axis,sweep).setPosition(x,y,z).multiply(tmp.makeTranslation(-x,-y,-z)).premultiply(rig[0]);
   }
   let j=2;
   for(const end of sides)for(const s of sides){
    const lock=m.lock||0,spin=(end<0?m.spin:m.rearSpin??m.spin)||0;
    rig[j++].makeRotationFromEuler(turn.set(-spin,end<0?-lock*(1+s*.149*lock):0,0,'YXZ')).setPosition((w-.091)*s,r,a*end);
   }
  }
  return {kind,root,pose};
 }
 return state=>{
  for(const car of cars.values())car.root.visible=false;
  const rides=state.patrol?.rides;if(!rides)return;
  const p=state.camera.position;
  for(const m of rides){
   if(m.active&&state.cockpit)continue;
   const dist=Math.hypot(m.x-p.x,m.z-p.z);
   if(!m.active&&dist>(ctx.compact?84:110))continue;
   let car=cars.get(m.id);
   if(!car||car.kind!==m.kind){
    if(car){scene.remove(car.root);for(const part of car.root.children){part.material.dispose();part.customDepthMaterial?.dispose()}}
    car=create(m.kind);cars.set(m.id,car);
   }
   car.pose(m,state,dist);
  }
 };
}
