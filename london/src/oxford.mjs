// Oxford Circus, the Christmas windows. Footprints and local control points:
// © OpenStreetMap contributors, ODbL. The festive shop fit-outs are imagined.
import * as T from 'three';
import {LitMatte,LitSurface} from './pbr.mjs';
import {rng,District} from './city.mjs';
const {PI,sin,cos,hypot,atan2,round,floor,max,min}=Math, TAU=PI*2;
const mix=(a,b,k)=>a+(b-a)*k;
const cream=0xf4dfbb,ink=0x182027,lead=0x434953,brass=0xc19851,white=0xffffff;
const colour=new T.Color();

// Each local shop frame has +Z pointing out of the window and +X to the right
// of a shopper looking in. Geometry is baked directly into world-space batches.
function frame(x,z,a=0){
 const c=cos(a),s=sin(a);
 function p(u,y,v=0){return [x+u*c-v*s,y,z+u*s+v*c]}
 p.sub=(u,v=0,r=0)=>frame(x+u*c-v*s,z+u*s+v*c,a+r);
 p.plan=(u,v=0)=>[x+u*c-v*s,z+u*s+v*c];
 return p;
}
const world=frame(0,0);
class Batch{
 constructor(name,mat){this.name=name;this.mat=mat;this.pos=[];this.col=[];this.uv=[];this.index=[]}
 quad(a,b,c,d,color=white,tile=null,power=1){
  const i=this.pos.length/3;this.pos.push(...a,...b,...c,...d);
  this.index.push(i,i+1,i+2);if(d!==c)this.index.push(i,i+2,i+3);
  const [u,v,s,t]=tile||[0,0,1,1];this.uv.push(u,v,s,v,s,t,u,t);
  colour.setHex(color).multiplyScalar(power);
  for(let k=0;k<4;k++)this.col.push(colour.r,colour.g,colour.b);
 }
 card(p,u,y,v,w,h,tile=null,c=white,g=1){
  let l=u-w/2,r=l+w,b=y-h/2,t=b+h;
  this.quad(p(l,b,v),p(r,b,v),p(r,t,v),p(l,t,v),c,tile,g);
 }
 // Open backs for wall-mounted trim, closed ends and real soffits.
 box(p,u,y,v,w,h,d,color,g=1,closed=true){
  const l=u-w/2,r=u+w/2,b=y-h/2,t=y+h/2,i=v-d/2,o=v+d/2;
  const A=p(l,b,o),B=p(r,b,o),C=p(r,t,o),D=p(l,t,o),E=p(l,b,i),F=p(r,b,i),G=p(r,t,i),H=p(l,t,i);
  const q=(a,b,c,d,f)=>this.quad(a,b,c,d,color,null,g*f);
  q(A,B,C,D,1);q(D,C,G,H,1.04);q(E,F,B,A,.63);q(E,A,D,H,.86);q(B,F,G,C,.9);
  if(closed)q(F,E,H,G,1);
 }
 flat(p,u,y,v,w,d,c,tile=null,g=1){
  const a=u-w/2,b=a+w,l=v-d/2,r=l+d;
  this.quad(p(a,y,r),p(b,y,r),p(b,y,l),p(a,y,l),c,tile,g);
 }
 // Lathed sections: base radius, top radius, number of faces.
 turn(p,u,y,v,r,R,h,n,c,g=1,offset=0){
  const at=(j,k,t)=>p(u+sin(j*TAU/n+offset)*k,y+t,v+cos(j*TAU/n+offset)*k);
  for(let j=0;j<n;j++){
   const b=at(j+1,R,h);this.quad(at(j,r,0),at(j+1,r,0),b,R?at(j,R,h):b,c,null,g);
  }
 }
 rod(a,b,r,c,g=1,n=5){
  let A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A).normalize();
  let x=v.clone().cross(Math.abs(v.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize().multiplyScalar(r),y=v.clone().cross(x);
  const pt=(P,k)=>P.clone().addScaledVector(x,cos(k*TAU/n)).addScaledVector(y,sin(k*TAU/n)).toArray();
  for(let j=0;j<n;j++)this.quad(pt(A,j),pt(A,j+1),pt(B,j+1),pt(B,j),c,null,g);
 }
 bake(scene,shadow=false){
  if(!this.index.length)return;
  const g=new T.BufferGeometry();g.setIndex(this.index);
  for(let [name,a,n] of [['position',this.pos,3],['color',this.col,3],['uv',this.uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,n));
  g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,this.mat);m.name='Oxford • '+this.name;m.castShadow=shadow;m.receiveShadow=true;scene.add(m);
  this.pos=this.col=this.uv=this.index=null;
  return m;
 }
}

// Original window art. The small drawings are *layers* at different depths:
// stock rooms, hanging garments, ornaments on the sill and finally glass.
function sheet(width,height,scale=1){
 const canvas=document.createElement('canvas');canvas.width=width*scale;canvas.height=height*scale;
 const c=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 c.scale(scale,scale);
 function tile(x,y,w,h,paint){
  c.save();c.beginPath();c.rect(x+2,y+2,w-4,h-4);c.clip();c.translate(x,y);c.scale(w/512,h/512);paint(c);c.restore();
  return [(x+3)/width,1-(y+h-3)/height,(x+w-3)/width,1-(y+3)/height];
 }
 return {tex,tile};
}
function art(compact){
 const R=rng(268417),book=sheet(4096,2560,compact?.5:1),images={};let id=0;
 const pick=a=>a[floor(R()*a.length)];
 function draw(key,paint){
  const i=id++;images[key]=book.tile(i%8*512,floor(i/8)*512,512,512,c=>{
   function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
   function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
   function grad(x,y,X,Y,...cols){let g=c.createLinearGradient(x,y,X,Y);cols.forEach((k,i)=>g.addColorStop(i/(cols.length-1),k));return g}
   function halo(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(255,160,52,0)');rect(x-r,y-r,2*r,2*r,g)}
   function line(x,y,a,b,w,col){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
   function text(s,x,y,size,col,font='Georgia',maxW=490){c.fillStyle=col;c.font=`${font.startsWith('bold ')?'bold ':''}${size}px ${font.replace('bold ','')}`;c.textAlign='center';c.fillText(s,x,y,maxW)}
   function shape(path,fill,stroke,w=1){if(fill){c.fillStyle=fill;c.fill(path)}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(path)}}
   function star(x,y,r,inner=.41,n=5,a=0){let p=new Path2D();for(let j=0;j<n*2;j++){let t=j*PI/n+a,d=r*(j%2?inner:1);p.lineTo(x+d*sin(t),y-d*cos(t))}p.closePath();return p}
   function light(x,y,r){halo(x,y,r*5,'#ffb418bb');dot(x,y,r*1.4,'#ffcd55');dot(x,y,r,'#fffeda')}
   function bow(x,y,size){
    c.save();c.translate(x,y);c.scale(size,size);
    for(let k=0;k<2;k++){
     shape(new Path2D('M0 0 Q-4 24 -34 48 L-16 43 L-14 54 Q-4 43 5 5 Z'),grad(-32,40,0,0,'#8b0b1b','#dc1929','#600717'));
     shape(new Path2D('M0 0 C-30 -30 -45 -24 -38 6 C-35 18 -14 6 0 4 Z'),grad(0,-18,0,13,'#ff5a35','#ae071d','#57081a','#ed2c2d'),'#e09146');c.scale(-1,1)
    }dot(0,1,7,'#e63735');c.restore();
   }
   paint({c,rect,dot,grad,halo,line,text,shape,star,light,bow});
  });
 }
 // Shop interiors: different joinery, individually stocked shelves and rails.
 const cloth=['#93203d','#e3b28d','#15505a','#b46b2c','#f5e3bd','#152330','#b93228','#817067'];
 for(let k=0;k<6;k++)draw('room'+k,({c,rect,dot,grad,line,halo,text,light})=>{
  const base=['#76351b','#162936','#304f42','#5d1226','#894d37','#492439'][k],lit=['#fff2b5','#bee3f3','#ffdf9d','#ffad77','#fff3df','#ffc489'][k];
  rect(0,0,512,512,grad(0,0,0,512,'#140f13',base,'#271319','#c68c54'));
  for(let j=0;j<3;j++){
   const x=16+j*164;
   rect(x,76,152,342,grad(x,0,x+155,0,'#160d15',base,'#1e1013'));
   for(let a of [x,x+151]){rect(a,50,6,406,'#33191a');rect(a,50,1.6,400,'#dcb77a')}
   let fashion=(k===1||k===4)&&j!==1;
   for(let n=0;n<4;n++){
    let y=100+n*78;
    rect(x+4,y,147,9,'#301b14');rect(x+4,y+7,147,2,lit);rect(x+6,y+9,144,68,grad(0,y+9,0,y+77,lit+'bc','#ffffff00'));halo(x+76,y+12,86,'#ffc5727f');
    if(fashion){
     line(x+8,155,x+146,155,4,'#e3be80');
     for(let a=0;a<10;a++){
      const q=x+22+a*12,b=170+R()*8,h=110+R()*80,col=pick(cloth);
      line(q,b,q,154,2,'#efc791');rect(q-10,b,21,h,grad(q-11,0,q+9,0,'#21131e',col,col,'#391d20'));line(q-10,b+7,q-16,b+h*.8,6,col);
     }break;
    }
    for(let a=x+10;a<x+136;){
     const h=13+R()*33,w=8+R()*12,col=pick(cloth);
     let v=y+78-h;
     rect(a-2,v+2,w+1,h,'#150d15a8');rect(a,v,w,h,grad(a,0,a+w,0,base,col,lit,col,'#311819'));
     rect(a+1,v+1,w*.67,2,'#ffdc86');
     if(k===0){
      rect(a-.3,v,w,h,'#8c5530');rect(a+1,v+1,w-2,h-2,grad(a,v,a+w,v+h,'#15131b','#4b2523'));
      dot(a+w/2,v+h*.43,w*.29,'#fabe4b');dot(a+w/2,v+h*.40,w*.225,'#47241e');dot(a+w/2,v+h*.18,w*.107,'#fffce9');
      rect(a+3,y+74,w-6,3,'#ffd898');
     }else if(k%2===0){rect(a+w*.25,y+69-h,w*.5,11,'#d4ac60');rect(a+1,y+83-h,w-2,h*.29,'#fff0c5')}
     else {rect(a+1,y+72,w-2,3,'#30161a');rect(a+w*.74,v,1.5,h,'#ffd194ca')}
     a+=w+2+R()*3;
    }
   }
   rect(x,406,153,52,base);rect(x+4,407,145,3,'#dcac67');dot(x+78,426,4,'#d39b59');
   line(x+80,0,x+80,50,1.6,'#19171a');light(x+80,56,9);halo(x+80,77,91,'#ffd68476');
  }
  rect(0,458,512,56,grad(0,457,0,512,'#281a16','#c2976b'));
  if(k===2||k===3){rect(183,96,146,280,base);halo(248,187,114,'#ec873b8c');text('✦',256,205,64,'#ffc369');text('Noël',256,263,54,'#ffecc4');text('L O N D O N',256,293,14,'#ffe1a4')}
 });
 // Sash windows include return shadows, fabric, a view of the ceiling and
 // wandering reflections. Mullions on the principal storey are also modelled.
 for(let j=0;j<8;j++)draw('sash'+j,({c,rect,grad,line,halo,dot})=>{
  const lit=j>=3,col=['#152238','#2c4860','#36415d','#cf8241','#836254','#c7a16b','#eead5b','#ffca83'][j];
  rect(0,0,512,512,'#18191c');rect(22,19,468,485,grad(0,25,0,500,lit?'#5c321e':'#172637',col,'#2d2430'));
  if(lit){halo(276,158,220,'#ffe6a8cc');rect(66,96,380,13,'#ffdda2');rect(380,100,23,374,'#633e2c');for(let i=0;i<7;i++)rect(74+i*48,301+R()*63,38,122,'#351b1e6e')}
  if(j%3===0)for(let k=0;k<10+j;k++)rect(19,24+k*12,470,9,lit?'#efd3a99e':'#9bb6cd40');
  if(j%3===1)for(let side of [0,1])for(let k=0;k<18;k++)rect(side?483-k*6:22+k*6,20,7,465,`rgba(249,211,154,${.18+.17*sin(k)})`);
  for(let i of [24,260])rect(i,18,228,475,grad(i,0,i+230,455,'#bbdbff66','#7797d20d','#05132955'));
  for(let i of [16,248,478]){rect(i,0,17,512,'#26242a');rect(i+1,13,4,488,'#b5a58e')}
  for(let y of [14,166,481]){rect(14,y,479,14,'#262427');rect(14,y+12,476,3,'#b6a888')}
  for(let i=0;i<700;i++)dot(R()*512,R()*512,R()*2,'#fbc98915');
  rect(0,0,512,97,grad(0,0,0,97,'#000000b4','#00000000'));
 });
 for(let k=0;k<2;k++)draw('pine'+k,({c,dot,light,star,shape,line,bow,grad})=>{
  line(251,108,252,500,21,'#4c2e20');
  for(let a=0;a<340;a++){
   let y=462-a*1.07,t=(y-65)/395,u=(R()-.5)*t*310,v=u*.85+Math.sign(u)*t*(24+R()*62),z=y+R()*46;
   let col=pick(k?['#063f34','#0a4e4a','#648c7e','#0a201e']:['#0e301f','#284b26','#526130','#0e4231']);
   line(255,y-29,255+v,z,11,col);for(let m=0;m<14;m++){let q=R(),x=255+v*q,b=mix(y-29,z,q);line(x,b,x+(R()-.5)*47,b+R()*34-10,2.8,col)}
  }
  for(let h=0;h<5;h++)for(let i=-42;i<=42;i++){
   let y=138+h*69+sin(i*.069)*12+cos(i*.033)*15,x=255+i*(1+h*.78);
   if(i%4===0)light(x,y,1.4+R()*2.4);else dot(x,y,2,'#f5c467')
  }
  for(let i=0;i<95;i++){
   let y=108+R()*346,x=256+(R()-.5)*(y-50)*.92,r=3+R()*9;
   if(i%3===0)light(x,y,r*.4);else{dot(x,y,r+1,'#311611');dot(x,y,r,grad(x-r,y-r,x+r,y+r,'#fff9d9',i%2?'#dc1721':'#e5a02b','#641112'));dot(x-r*.35,y-r*.55,r*.24,'#fff6d9')}
  }
  bow(227,342,.83);bow(300,193,.61);shape(star(254,65,58), '#ffcd55','#fffae7',3);light(254,65,10);
 });
 draw('garland',({c,line,dot,light,bow})=>{
  for(let i=0;i<2870;i++){
   const x=R()*526-7,y=88+233*sin(x*PI/512),t=R()*TAU;
   line(x,y,x+21*sin(t),y+86*cos(t)+26,2.4,pick(['#0e2512','#205532','#03231a','#3e6838','#82883a']));
  }
  for(let i=0;i<105;i++){
   const x=R()*512,y=85+233*sin(x*PI/512)+(R()-.5)*112;
   if(i%3)light(x,y,1+R()*3);else{dot(x,y,6,pick(['#b90f20','#fbba3d','#a72015']));dot(x-1.5,y-2,2,'#fff6c7')}
  }
 });
 draw('wreath',({line,light,bow,dot})=>{
  for(let i=0;i<1250;i++){
   let a=R()*TAU,r=166+R()*57,x=256+sin(a)*r,y=237+cos(a)*r;
   line(x,y,x+39*cos(a)+(R()-.5)*47,y-39*sin(a)+(R()-.5)*47,7,pick(['#165634','#083616','#2d5845','#0d2419','#697036']));
  }
  for(let i=0;i<111;i++){let t=i*2.4,r=151+R()*76,x=256+sin(t)*r,y=237+cos(t)*r;i%4?light(x,y,2+R()*5):dot(x,y,14,pick(['#cd1f33','#ed9e27']))}bow(252,381,2.4)
 });
 draw('jewels',({c,shape,grad,dot,light,rect,text})=>{
  shape(new Path2D('M194 61 Q248 35 318 61 L337 106 Q364 122 434 138 Q425 243 358 280 L348 393 L169 393 L155 283 Q99 242 78 138 Q134 128 177 102Z'),grad(56,0,423,280,'#554238','#ede2c2','#dac2a0','#675244'));
  for(let l=0;l<3;l++)for(let i=-32;i<=32;i++){
   let f=i/32,x=256+f*(86+l*21),y=220+32*l-106*f*f;
   dot(x,y,6,'#916720');dot(x-1,y-1,i%3?3.7:5,l===1?'#fffdec':'#f9c250');if(i%11===0)light(x,y,3)
  }
  shape(new Path2D('M256 271 L277 312 L255 332 L234 310Z'),'#16675b','#fff4bc',7);light(247,305,6);
  rect(104,390,304,60,'#251725');rect(104,390,304,6,'#dbaf69');text('FINE   JEWELLERY',255,431,23,'#ffe6ae');
 });
 for(let j=0;j<3;j++)draw('gown'+j,({c,shape,grad,line,dot,rect})=>{
  const col=['#ce1436','#bf985d','#005e55'][j];
  line(239,338,223,476,23,'#ccb89e');line(266,338,298,476,21,'#b29775');rect(196,466,39,18,'#261619');rect(289,466,43,19,'#261619');
  c.beginPath();c.ellipse(254,62,33,44,-.1,0,TAU);c.fillStyle=grad(217,0,291,0,'#634633','#fbeac4','#bdb396');c.fill();rect(237,87,32,31,'#c7a986');
  shape(new Path2D('M195 125 L236 111 L254 139 L273 111 L316 126 L362 262 L335 271 L296 177 L282 208 Q335 294 375 399 Q204 425 127 393 Q161 314 217 208 L210 172 L166 267 L138 253Z'),grad(142,0,360,20,'#211219',col,'#431a23',col,'#140f1c',col));
  for(let i=0;i<10;i++)line(220+i*7,218,147+i*22,386,3,'#ffd28545');
  line(218,209,286,209,6,'#deaf59');dot(252,209,8,'#ffdda8');
 });
 for(let j=0;j<3;j++)draw('poster'+j,({c,rect,dot,grad,line,text,halo,shape,star})=>{
  rect(0,0,512,512,grad(0,0,512,512,['#b50024','#123331','#263866'][j],['#510a18','#027260','#100e27'][j]));
  for(let i=0;i<105;i++){const x=R()*512,y=R()*512;if(y<147||y>360)shape(star(x,y,R()*11+1,.26,4),'#ffdf8c')}
  halo(256,248,226,'#ffbe6055');shape(star(256,126,64,.34),'#ffe6ad');
  text(['The gift','All is','Midnight'][j],256,244,80,'#fff3d6');text(['of magic','bright','in Mayfair'][j],256,326,80,'#fff3d6');text('C H R I S T M A S    •    W 1',256,396,19,'#fff0be');
  c.lineWidth=3;c.strokeStyle='#dbb264';c.strokeRect(20,19,473,474);
 });
 // Five pointed wire sculptures, miniature lamps along the outer ribs, with
 // a second floating star within. The mask is used additively in HDR.
 for(let j=0;j<2;j++)draw('star'+j,({c,shape,star,line,light,dot,halo})=>{
  c.globalCompositeOperation='lighter';const tint=j?'#afd8ff':'#ffcf73';
  halo(256,265,230,j?'#7abfff15':'#ffb42a22');
  for(let r of [236,211,184,112]){
   const p=star(256,265,r,.447);c.shadowBlur=13;c.shadowColor=tint;shape(p,null,tint,2.7);c.shadowBlur=0;
   for(let k=0;k<10;k++){
    const pt=i=>[256+sin(PI*i/5)*r*(i%2?.447:1),265-cos(PI*i/5)*r*(i%2?.447:1)];let [x,y]=pt(k),[X,Y]=pt(k+1);
    for(let m=0;m<r/13;m++){
     let q=m/(r/13),a=mix(x,X,q),b=mix(y,Y,q);dot(a,b,3.8,tint);dot(a,b,2.3,'#fff');
     if(k%2===0&&m===0){halo(a,b,34,'#ffe8b780');line(a-11,b,a+11,b,1.5,'#fff');line(a,b-13,a,b+13,1.5,'#fff')}
    }
    if(r===236)line(x,y,mix(256,x,.44),mix(265,y,.44),1.25,tint);
   }
  }
  shape(star(256,265,72,.37),tint);dot(256,265,16,'#fff');
 });
 draw('tube',({c,rect,dot,text})=>{
  dot(256,256,225,'#141b23');dot(256,256,217,'#e80825');c.globalCompositeOperation='destination-out';dot(256,256,151,'#000');c.globalCompositeOperation='source-over';
  rect(6,205,500,103,'#101521');rect(10,210,492,93,'#0e2466');text('UNDERGROUND',256,276,57,'#fff','bold Arial',461);
 });
 draw('way',({rect,text,dot,line})=>{
  rect(0,0,512,512,'#121d29');rect(14,11,484,54,'#f9c91f');text('Oxford Circus',252,59,56,'#0c1923','bold Arial');
  text('↑   Bond Street',228,116,49,'#fff','Arial');text('←   Soho',158,167,45,'#fff','Arial');text('Regent Street  →',274,217,46,'#fff','Arial');
  rect(24,248,464,222,'#588184');for(let i=0;i<9;i++){line(i*57,248,73+i*57,470,8,'#b5c6c4');line(24,263+i*21,488,258+i*21,4,'#b5c6c4')}
  line(202,248,290,470,20,'#ffe7bd');line(25,372,489,348,19,'#ffe7bd');dot(247,361,22,'#07457a');dot(247,361,14,'#ef3529');text('C I T Y   O F   W E S T M I N S T E R',256,498,19,'#fff');
 });
 draw('bauble',({c,rect,dot,grad,light,star,shape})=>{
  rect(223,18,64,83,'#ce8c29');dot(256,275,210,grad(92,150,430,405,'#ffd0a6','#ec2130','#6f0a19','#e6381b'));dot(182,158,39,'#ffffffad');shape(star(296,261,97,.33),'#ffdf86');light(149,137,12);
 });
 draw('spill',({c,rect})=>{let g=c.createRadialGradient(256,256,3,256,256,250);g.addColorStop(0,'white');g.addColorStop(.35,'#ffffff66');g.addColorStop(1,'#ffffff00');rect(0,0,512,512,g)});
 draw('rail',({c,line,rect,shape,dot})=>{
  for(let y of [24,85,430,490])rect(0,y,512,17,'#1b1c21');
  for(let i=0;i<=12;i++){
   let x=i*42.66;rect(x-3,21,6,443,'#1e2022');line(x+2,22,x+2,431,1.4,'#897252');
   if(i%2===0){c.beginPath();c.ellipse(x,254,38,143,0,0,TAU);c.strokeStyle='#23262b';c.lineWidth=6;c.stroke();dot(x,250,12,'#b58a49')}
  }
 });
 // Textile and brass details use their own cut-outs so that the ribbons,
 // leaves and baubles stay in proportion across different sizes of window.
 draw('ribbon',({c,shape,grad,dot,line})=>{
  c.translate(256,207);
  for(let s of [-1,1]){
   c.save();c.scale(s,1);c.rotate(s*.064);
   const tail=new Path2D('M -7 18 C -75 86 -26 164 -146 256 L -65 233 L -58 287 C 16 163 -25 131 30 38 Z');
   shape(tail,grad(-49,52,-117,266,'#550614','#ed2538','#85071d','#fb3842','#7e0516'),'#e9893f',3);
   shape(new Path2D('M-17 15 Q-58 40 -175 59 C-254 68 -250 -103 -199 -155 Q-141 -208 -16 -25Z'),grad(-94,-154,-132,53,'#8f0817','#ff6061','#d0122e','#9e0621','#ff493a','#580819'),'#ff9c4a',3);
   shape(new Path2D('M-199 49 Q-167 -30 -16 5 Q-117 43 -199 49Z'),'#53041c','#cb4b29',4);
   for(let j=0;j<5;j++)line(-11,j*7-21,-154,-26-j*18,2,'#ffc97071');
   c.restore();
  }
  shape(new Path2D('M-47 -41 Q-4 -69 42 -41 L47 44 Q2 53 -44 44 Z'),grad(-47,0,47,0,'#660819','#ff5345','#a71224','#650a19'),'#ff9944',3);
  dot(-24,-24,8,'#ffd492');
 });
 draw('paper',({c,rect,grad,star,shape})=>{
  rect(0,0,512,512,grad(0,0,514,36,'#aca7ac','#f3efed','#d6d2cd','#fffdfb','#c9c7c8'));
  for(let i=0;i<5000;i++)rect(R()*512,R()*512,1.9,1,'#8475713a');
  for(let i=0;i<15;i++)for(let j=0;j<15;j++){
   shape(star(i*38+(j%2)*19,j*38,(i+j)%2?15:10,.24,4,.09),'#ffffff3e','#6e6b725b',1.8);
  }
  rect(0,0,512,34,grad(0,0,0,34,'#332421c7','#48332700'));
 });
 draw('spray',({c,line,light,dot,grad})=>{
  const stem=(x1,y1,x2,y2,depth)=>{
   const w=x2-x1,h=y2-y1;
   line(x1,y1,x2,y2,depth?6:3,'#66522a');
   for(let j=0;j<24;j++){
    const f=(j+.18)/24,x=x1+f*w,y=y1+f*h;
    for(let s of [-1,1]){
     const ax=x+w*.12+s*h*.18*(1-f),ay=y+h*.12-s*w*.18*(1-f);
     if(depth&&j%3===0)stem(x,y,x+w*.22+s*h*.36*(1-f),y+h*.22-s*w*.36*(1-f),0);
     line(x,y,ax+R()*18,ay+R()*21,3,pick(['#365a25','#597036','#113f2a','#153326','#b4b48b']));
    }
   }
  };
  stem(48,189,403,312,1);stem(43,233,306,373,1);stem(50,122,379,174,1);
  light(287,232,9);light(181,275,10);light(358,304,7);
  dot(183,211,27,grad(164,199,212,243,'#fff7ab','#df9107','#581f07'));
 });
 draw('gold',({c,dot,rect,grad,shape,star})=>{
  rect(224,10,60,84,'#ca8626');dot(256,265,211,grad(119,95,311,462,'#8a4917','#fff1a5','#de9c36','#834816','#efb343'));
  dot(157,165,34,'#ffffedbd');dot(194,141,16,'#ffffedcf');
  for(let j=0;j<12;j++)shape(star(256+155*sin(j*TAU/12),270+155*cos(j*TAU/12),26,.34),'#ffe893');
 });
 draw('dial',({c,grad,dot,line,text,shape,star})=>{
  dot(256,256,251,'#47281a');dot(256,256,240,grad(55,21,440,470,'#fff5c2','#a54616','#fec171','#78370e','#ffdcc4'));
  dot(256,256,224,'#061e26');dot(256,256,161,'#b9782a');dot(256,256,157,'#123039');
  for(let j=0;j<60;j++){
   const a=j*TAU/60;line(256+sin(a)*214,256-cos(a)*214,256+sin(a)*206,256-cos(a)*206,j%5?2:6,'#edc779');
   if(j%5===0)text(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][j/5],256+181*sin(a),264-181*cos(a),24,'#ffe3a1');
   if(j%3===1)shape(star(256+144*sin(a),256+144*cos(a),10,.25,4),'#e8ad57');
  }
  text('L O N D O N',256,189,17,'#eae3c7');text('W 1',256,353,21,'#fff0d3');
  line(256,256,311,381,11,'#ffd273');line(256,256,415,204,7,'#fff1c8');line(231,306,325,92,2,'#bc2335');dot(256,256,14,'#f7c96e');
 });
 draw('snowfall',({c,rect,dot,grad,shape,star,text,halo})=>{
  rect(0,0,512,512,grad(0,0,0,512,'#070f2b','#1d4461','#602939','#faaf60'));
  for(let j=0;j<138;j++){
   const x=R()*512,y=R()*384;
   if(j%17===0)shape(star(x,y,12,.26,4),'#fff5d3');else dot(x,y,R()*1.86,'#faf1e2');
  }
  halo(385,132,144,'#fad79986');dot(385,132,50,'#ffe2aa');
  for(let i=-4;i<512;i+=27){
   let h=264+R()*108;
   rect(i,h,28,512-h,'#141925');rect(i+5,h-13,4,13,'#141925');rect(i,h-5,27,6,'#fbead2');
   for(let j=0;j<4;j++)for(let n=0;n<3;n++)rect(i+n*7+4,h+8+j*19,3,9,pick(['#927033','#ffd585','#faf2be','#211a1b']));
  }
  rect(0,441,512,72,'#ffebd1');text('Christmas in London',180,114,33,'#fff2d7','italic Georgia',264);
 });
 draw('banner',({c,text,rect,grad,line,shape,star})=>{
  rect(0,0,512,512,grad(0,0,486,53,'#590a23','#bb1232','#850822','#bd122d','#5a0819'));
  for(let x=0;x<500;x+=32)line(x,0,x,512,2,'#32051c27');
  for(let i=0;i<72;i++){
   const x=R()*512,y=R()*512;
   if(y<142||y>381)shape(star(x,y,3+R()*15,.31,4),'#ffde8d');
  }
  c.save();c.scale(1,.61);
  for(let r of [43,82,104])shape(star(256,171,r,.436),r===43?'#ffeac4':null,'#ffe4a6',5);
  for(let [s,y] of [['OXFORD',367],['STREET',469]])text(s,256,y,101,'#fff4cb','bold Arial',440);
  text('L O N D O N   •   W 1',256,564,35,'#ffe39c','Arial');c.restore();
  for(let y of [12,501])rect(12,y,484,2,'#fab252');
 });
 draw('ticket',({rect,text,line,grad,halo,dot})=>{
  rect(0,0,512,512,grad(0,0,512,0,'#ddd7c7','#fcf7ea','#bcbebd'));
  rect(0,0,512,89,'#14245d');text('Tickets',240,64,59,'#fff','bold Arial');
  for(let j=0;j<3;j++){
   const x=17+j*166;rect(x,141,147,337,'#474c50');rect(x+8,183,131,225,'#1d2430');rect(x+15,204,77,96,'#93b9bb');
   rect(x+21,221,65,19,'#144876');rect(x+21,247,65,19,'#ea8746');dot(x+116,231,17,'#ffdb30');
   rect(x+29,338,77,11,'#363f45');rect(x+36,428,79,22,'#161828');halo(x+72,130,98,'#ffcf735b');
  }
 });
 return {map:book.tex,images};
}

// Hand-set transoms, enamel street nameplates, and the smaller wayfinding.
function lettering(compact){
 const atlas=sheet(2048,2048,compact?.75:1),cache=new Map();
 function label(text,kind=0,colour='#ffefbf'){
  const key=text+kind+colour;if(cache.has(key))return cache.get(key);
  let i=cache.size;if(i>=64)throw Error('Oxford: full sign sheet');
  const uv=atlas.tile((i%4)*512,floor(i/4)*128,512,128,c=>{
   c.scale(1,4);c.textAlign='center';c.textBaseline='middle';
   if(kind===4){
    c.fillStyle='#13171a';c.fillRect(0,0,512,128);c.fillStyle='#f6f2e6';c.fillRect(8,8,496,112);
    c.fillStyle='#13171a';c.font='bold 60px Arial';c.fillText(text,232,51,421);
    c.font='bold 38px Arial';c.fillStyle='#bf001e';c.fillText('W1',469,64,52);
    c.font='bold 24px Arial';c.fillText('CITY OF WESTMINSTER',242,97,450);return;
   }
   const [family,row]=[['Georgia',91],['bold Arial',79],['italic Georgia',96],['Anton, Impact, sans-serif',94],[],['bold Manrope, Arial',71],['bold Arial',86]][kind];
   const font=family.split(' '),style=['bold','italic'].includes(font[0])?font.shift()+' ':'';
   c.font=style+row+'px '+font.join(' ');
   c.fillStyle=colour;c.shadowColor=colour;c.shadowBlur=kind===6?0:3;c.fillText(text,256,69,478);
  });cache.set(key,uv);return uv;
 }
 return {label,map:atlas.tex};
}

// The local light rig is baked into the finish, not a forest of dynamic
// point lights. The ground itself uses the shared live planar reflection.
function workshop(scene,ctx){
 const decor=art(ctx.compact),type=lettering(ctx.compact),R=rng(170912),blocks=[],blockers=[],omit=[];
 const atlas=decor.images,lit=(params={})=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...params});
 const stone=new LitMatte({side:T.DoubleSide,vertexColors:true});
 const grain=ctx.tex('paving');grain.wrapS=grain.wrapT=T.RepeatWrapping;
 stone.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{night:ctx.u.night,grain:{value:grain}});
  sh.vertexShader='varying vec3 localP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position;');
  sh.fragmentShader=`varying vec3 localP;uniform float night;uniform sampler2D grain;\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 wall=vec2(localP.x+localP.z,localP.y);
    float r=texture2D(grain,wall*vec2(.18,.28)).g;
    float trough=abs(fract(localP.y*1.923)-.5);
    float course=1.-.23*smoothstep(.455,.487,trough)*smoothstep(4.9,6.1,localP.y);
    float porosity=texture2D(grain,wall*vec2(.063,.224)).r;
    if(diffuseColor.r>.12 && diffuseColor.g<diffuseColor.r*.36 && localP.y>.08){
     vec2 bond=wall*vec2(4.32,12.62);bond.x+=.5*mod(floor(bond.y),2.);
     float mortar=1.-smoothstep(.016,.069,min(fract(bond).x,fract(bond).y));
     float brick=fract(dot(floor(bond),vec2(.37283,.72341)));
     diffuseColor.rgb=mix(diffuseColor.rgb*(.56+.39*brick),vec3(.28,.22,.18),.73*mortar);
    }
    diffuseColor.rgb*=(.71+.93*r+.39*porosity)*course;
    float band=.6+.4*cos(wall.x*2.03);
    float wash=exp(-abs(localP.y-5.3)*.32)+.53*exp(-abs(localP.y-18.4)*.59);
    totalEmissiveRadiance+=night*diffuseColor.rgb*(vec3(.088,.104,.138)+vec3(.88,.473,.155)*band*wash);
  `);
 };
 const metal=new LitSurface({vertexColors:true,metalness:.37,roughness:.32,side:T.DoubleSide});
 const add={map:decor.map,blending:T.AdditiveBlending,depthWrite:false,transparent:true,forceSinglePass:true};
 const glints=lit(add);
 glints.onBeforeCompile=sh=>{
  sh.uniforms.night=ctx.u.night;sh.uniforms.clock=clock;
  sh.vertexShader=`varying float glow;uniform float night,clock;\n`+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    glow=(.37+.63*night)*(.92+.13*sin(position.x*.317+clock*1.12+position.z*.22));`);
  sh.fragmentShader='varying float glow;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*=glow;\n#include <opaque_fragment>');
 };
 const glassMat=new T.ShaderMaterial({uniforms:{night:ctx.u.night,wet:ctx.u.wet},transparent:true,depthWrite:false,
  vertexShader:`varying vec3 P,N;varying vec2 st;
   void main(){P=position;N=normal;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
  fragmentShader:`varying vec3 P,N;varying vec2 st;uniform float night,wet;
   float roll(vec2 x){return fract(sin(dot(x,vec2(12.73,7.231)))*842.21);}
   void main(){
    vec3 d=normalize(P-cameraPosition),ray=reflect(d,N);
    float grazing=pow(1.-abs(dot(d,N)),3.);
    vec3 hit=P+ray*min(68.,21./max(.04,abs(dot(ray,N))));
    vec2 q=vec2(hit.x+hit.z,hit.y);
    vec2 doors=q/vec2(3.13,4.05);float lit=roll(floor(doors));
    vec2 window=abs(fract(doors)-.5);
    float shape=(1.-smoothstep(.27,.337,max(window.x,window.y)))*step(0.,hit.y);
    vec3 image=mix(vec3(.23,.34,.44),vec3(.042,.072,.126),night);
    image+=shape*mix(vec3(.13,.22,.33),vec3(.84,.48,.17),smoothstep(.46,.72,lit));
    vec2 mask=st*vec2(184.,144.);vec2 off=fract(mask)-.5;
    float beads=wet*step(.953,roll(floor(mask)))*(1.-smoothstep(.013,.117,length(off)));
    gl_FragColor=vec4(image+.62*beads,.108+.47*grazing+.21*beads);
   }`});
 const outer=stone.clone();outer.side=T.FrontSide;outer.shadowSide=T.DoubleSide;outer.onBeforeCompile=stone.onBeforeCompile;
 const shell=new Batch('Portland stone',outer),trim=new Batch('Carved surrounds',stone),iron=new Batch('Painted castings',metal);
 const returns=new Batch('Side elevations',lit({map:decor.map,alphaTest:.38,side:T.FrontSide}));
 const lamps=new Batch('Illuminated cases',lit()),paint=new Batch('Window dressing',lit({map:decor.map,alphaTest:.35}));
 const signs=new Batch('Lettering',lit({map:type.map,alphaTest:.26})),spark=new Batch('Goldwork',glints),glass=new Batch('Window reflections',glassMat);
 const road=new Batch('Christmas carriageway',ctx.road),clock={value:0};
 const contacts=new Batch('Soft contact shadows',lit({map:decor.map,transparent:true,depthWrite:false,opacity:.57,forceSinglePass:true}));
 const shade=(p,x,y,z,w,d)=>contacts.flat(p,x,y,z,w,d,0x23151a,atlas.spill);
 const pos=[],tint=[],scale=[],phase=[],sparkR=rng(183);
 function bulb(point,size=.34,c=0xffcb76,g=3,twinkle=1){
  pos.push(...point);colour.setHex(c).multiplyScalar(g);tint.push(colour.r,colour.g,colour.b);scale.push(size);phase.push(sparkR()*TAU,twinkle);
 }
 function spill(p,x,v,w,d,c=0xffad4d,power=.11,y=.014){spark.flat(p,x,y,v,w,d,c,atlas.spill,power)}
 function barrier(p,u,v,w,d){blocks.push([p.plan(u-w/2,v-d/2),p.plan(u+w/2,v-d/2),p.plan(u+w/2,v+d/2),p.plan(u-w/2,v+d/2)])}
 function finish(){
  shell.bake(scene,true);returns.bake(scene);trim.bake(scene);iron.bake(scene);lamps.bake(scene);paint.bake(scene);signs.bake(scene);road.bake(scene);
  contacts.bake(scene).renderOrder=1;
  const windows=glass.bake(scene),halo=spark.bake(scene);windows.renderOrder=2;halo.renderOrder=3;
  const geom=new T.BufferGeometry(),view={value:720};
  for(let [n,a,s] of [['position',pos,3],['tint',tint,3],['extent',scale,1],['phase',phase,2]])geom.setAttribute(n,new T.Float32BufferAttribute(a,s));
  const fairy=new T.ShaderMaterial({uniforms:{night:ctx.u.night,clock,screenH:view},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
   vertexShader:`attribute vec3 tint;attribute vec2 phase;attribute float extent;uniform float night,clock,screenH;varying vec3 shine;
   void main(){
    vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
    float radius=extent*screenH*.5*projectionMatrix[1][1]/max(.01,-v.z);
    float pulse=sin(phase.x+clock*(1.08+.22*sin(phase.x*11.)));
    float chase=sin(clock*1.31-position.x*.144+position.z*.164);
    float b=1.+phase.y*(.153*pulse+1.4*pow(max(0.,pulse),21.)+.22*chase);
    gl_PointSize=clamp(radius,3.,158.);shine=tint*(.2+.8*night)*b*min(1.,radius/3.);
   }`,fragmentShader:`varying vec3 shine;
   void main(){vec2 q=abs(gl_PointCoord-.5)*2.;float d=length(q);if(d>1.)discard;
    float light=exp(-d*6.6)*.54+1.05*exp(-d*d*145.)+.093*exp(-min(q.x,q.y)*64.)*(1.-d);
    gl_FragColor=vec4(shine*light,1.);}`});
  const points=new T.Points(geom,fairy);points.name='Oxford • sequenced fairy lights';points.renderOrder=4;
  const vp=new T.Vector4();points.onBeforeRender=renderer=>{view.value=renderer.getCurrentViewport(vp).w};scene.add(points);
 }
 const mechanisms=[];
 function animate(batch,fn){
  const mesh=batch.bake(scene);mechanisms.push(t=>fn(mesh,t));
 }
 const update=state=>{clock.value=state.reduced?0:state.time;for(const tick of mechanisms)tick(clock.value)};
 return {shell,returns,trim,iron,lamps,paint,glass,signs,spark,road,shade,R,atlas,label:type.label,bulb,spill,barrier,blocks,blockers,omit,animate,finish,update};
}
// Most of the store names are fictional. The colours run into the individual
// showcases: pelmet, display lining, velvet, light temperature and sign face.
const themes=[
 // fascias,           cases,     lamps,     lettering, typography
 [0x18282a,0x805123,0xffdba1,'#ffe8ac',0], // jewellery
 [0x141820,0xc2b8ac,0xfff3df,'#fffdf9',1], // fashion
 [0x063d31,0x346952,0xffcc85,'#ffe4a0',0], // gifts
 [0x790d23,0xa41622,0xffb461,'#ffe6a9',2], // Christmas shop
 [0x4a2822,0xb1633d,0xffd7b1,'#ffe9dd',5], // tailoring
 [0x38223d,0x80495d,0xffcdb1,'#ffe9da',2], // beauty
 [0x741424,0x27141a,0xfaf7ef,'#ffffff',5] // station
];
function wrapped(K,p,y,w,h,c){
 const {lamps,paint,atlas}=K;
 const gold=0xffcb60;
 K.shade(p,0,y+.004,0,w*2.96,w*2.86);
 lamps.box(p,0,y+h*.5,0,w,h,w,c,.46);
 for(let s of [0,1,-1]){
  const q=p.sub(0,0,s*PI*.5);
  paint.card(q,0,y+h*.5,w*.504,w,h,atlas.paper,c,s?.61:.913);
  lamps.card(q,0,y+h*.5,w*.51,w*.136,h,null,gold,.911);
  lamps.card(q,0,y+h*.616,w*.514,w,h*.097,null,gold,.9);
 }
 lamps.box(p,0,y+h,0,w*1.036,w*.109,w*1.036,c,.89);
 const top=y+h+w*.064;
 lamps.flat(p,0,top,0,w*.146,w,gold);lamps.flat(p,0,top,0,w,w*.146,gold);
 paint.card(p,0,top+w*.061,.023,w*.721,w*.496,atlas.ribbon,white,.96);
}
function christmasTree(K,p,x,y,z,h,style){
 const {paint,atlas,bulb,lamps,spark,R}=K;
 const t=atlas['pine'+(style%2)];
 K.shade(p,x,y+.011,z,h*.919,h*.697);
 paint.card(p,x,y+h*.5,z,h*.81,h,t,white,1.19);
 paint.card(p.sub(x,z,-1.19),0,y+h*.5,0,h*.66,h,t,white,.97);
 for(let i=0;i<27;i++){
  const a=i*2.401+style*.124,f=i/27,r=(1-f)*.31+.031;
  const q=p.sub(x,z,a),height=y+(.185+f*.61)*h;
  paint.card(q,h*r*.53,height,0,h*r*1.23,h*r*.82,atlas.spray,white,.746);
  if(i%2===0){
   paint.card(p,x+cos(a)*h*r*.876,height-.064,z+sin(a)*h*r*.859,h*.063,h*.07,i%6?atlas.bauble:atlas.gold,white,1.029);
  }
 }
 for(let k=0;k<41;k++){
  const r=h*.33*(1-k/45),a=k*1.01;
  bulb(p(x+sin(a)*r,y+h*(.094+.018*k),z+cos(a)*r),h*(.04+R()*.056),k%6===1?0xff381a:0xffc457,2.7);
 }
 bulb(p(x,y+h*.893,z+.04),.95,0xffbf4e,4.1);
 spark.card(p,x,y+h*.883,z+.065,.43,.43,atlas.star0,white,2.1);
 for(let s=-1;s<2;s++){
  let u=x+(s+R()*.31)*h*.121,w=h*(.082+R()*.049),a=w*(.75+R()*.67),v=z+h*.215;
  const q=p.sub(u,v,s*.16);
  wrapped(K,q,y,w,a,[0xbe1833,0xe1a537,0x136458,0xe5b8ca,0xa41824][(style+s+2)%5]);
  const b=q(0,y+a+.034,0);bulb(b,.15,0xffbd42,1.8);
 }
}
// A mechanical Christmas window at the toy shop. The rolling stock has its
// own transforms; roofs, lit cottages and the oval of brass rails stay baked.
function clockwork(K,p,w){
 const {lamps,paint,atlas,bulb,animate,signs,label}=K;
 paint.card(p,0,1.97,-3.63,w,3.94,atlas.snowfall,white,1.14);
 lamps.box(p,0,.328,-1.761,w-.143,.656,3.242,0x133445,.674);
 lamps.flat(p,0,.664,-1.761,w-.123,3.244,0xffedda,null,.814);
 for(let y of [.092,.59])lamps.card(p,0,y,-.137,w-.149,.041,null,0xffbf57,1.23);
 signs.card(p,0,.367,-.134,3.1,.364,label('The Christmas Express',2),white,1.12);
 const z=-1.796,a=w*.395,b=1.13;
 for(let j=0;j<5;j++){
  const t=j*.702-1.423,v=z+sin(j*4.3)*.308,h=.531+.29*cos(j*4.41);
  const q=p.sub(t,v,(j-2)*.178);
  lamps.box(q,0,.667+h/2,0,.538,h,.511,[0xa03d29,0xccab79,0x0d5e55][j%3],.629);
  const peak=q(0,h+.988,.263);
  lamps.quad(q(-.297,h+.664,.263),q(.297,h+.664,.263),peak,peak,0x7a4129);
  for(let side of [-1,1]){
   lamps.quad(q(0,h+.998,-.342),q(0,h+.998,.342),q(side*.331,h+.639,.342),q(side*.331,h+.639,-.342),0xfff0c4,null,side>0?.72:1.12);
   for(let y=.814;y<.664+h;y+=.215){
    lamps.card(q,side*.161,y,.258,.106,.132,null,0xffbf55,2.079);
    lamps.card(q,side*.161,y,.26,.012,.134,null,0x623819,.864);
   }
  }
  lamps.card(q,0,.813,.261,.105,.268,null,0x301d18);
  lamps.box(q,.142,h+.939,-.11,.078,.318,.098,0x98321b);
  bulb(q(0,h+.763,.29),.4,0xffb04b,2.68);
 }
 for(let j=0;j<90;j++){
  const f=j*TAU/90;
  const edge=(t,r)=>p((a+r)*sin(t),Math.abs(r)>.141?.688:.691,z+(b+r)*cos(t));
  for(let r of [-.094,.094])lamps.quad(edge(f,r),edge(f+TAU/90,r),edge(f+TAU/90,r+.026),edge(f,r+.026),0x65412c);
  lamps.quad(edge(f,-.149),edge(f+.016,-.149),edge(f+.016,.149),edge(f,.149),0x845237);
 }
 const O=p(0,0,0),X=p(1,0,0),rot=atan2(X[2]-O[2],X[0]-O[0]);
 for(let n=0;n<3;n++){
  const car=new Batch(n?'Toy carriage':'Clockwork locomotive',lamps.mat);
  const colour=[0xbd172c,0x195149,0xb04022][n];
  car.box(world,0,.13,0,.706,.094,.322,0x201626,.86);
  for(let s of [-1,1])for(let i of [-1,1]){
   for(let j=0;j<12;j++){
    const x=i*.211,u=s*.164,d=(j,r)=>[x+r*sin(j*TAU/12),.092+r*cos(j*TAU/12),u];
    car.quad(d(j,.099),d(j+1,.099),d(j+1,.066),d(j,.066),0xd09247);
    const c=[x,.092,u];car.quad(d(j,.069),d(j+1,.069),c,c,0x831420);
   }
  }
  if(n){
   car.box(world,0,.283,0,.624,.242,.253,colour,.95);
   for(let s of [-1,1])for(let j=-1;j<2;j++)car.card(world,j*.188,.316,.128*s,.117,.101,null,0xffdc89,1.67);
   car.box(world,0,.422,0,.679,.058,.322,0xefdcb5);
  }else{
   car.box(world,-.192,.344,0,.269,.349,.289,colour);
   car.box(world,-.192,.546,0,.331,.072,.331,0x15604c);
   for(let s of [-1,1])car.card(world,-.197,.387,s*.147,.156,.123,null,0xffc251,2.1);
   car.box(world,.156,.259,0,.424,.195,.224,0x13443a);
   car.turn(world,.249,.321,0,.046,.079,.189,10,ink);car.turn(world,.249,.498,0,.084,.084,.027,10,brass);
   car.box(world,.373,.287,0,.039,.089,.092,0xffecb2,3.51);
  }
  animate(car,(mesh,t)=>{
   const u=t*.672-n*.524;
   mesh.position.set(...p(a*sin(u),.704,z+b*cos(u)));
   mesh.rotation.y=atan2(b*sin(u),a*cos(u))-rot;
  });
 }
}
// Turned wooden nutcracker, on a slow shop-window turntable. All the painted
// parts share one mesh so that only the base transform changes per frame.
function nutcracker(K,p,u,y,v,colour){
 const {lamps,bulb,animate}=K;
 const gold=0xffb945,blue=0x18345c,snow=0xf7e5bf,black=0x251721;
 const toy=new Batch('Music box',lamps.mat);
 const lathe=(x,z,base,h,r,s,c,n=12)=>{
  const at=(j,a,k)=>[x+a*sin(j*TAU/n),k,z+a*cos(j*TAU/n)];
  for(let j=0;j<n;j++){
   const top=at(j+1,s,base+h);
   toy.quad(at(j,r,base),at(j+1,r,base),top,s?at(j,s,base+h):top,c,null,.353+.551*max(0,cos((j+.5)*TAU/n+.59)));
  }
 };
 for(let [a,h,r,s,c] of [[0,.081,.555,.555,colour],[.081,.052,.589,.579,gold],[.133,.194,.523,.455,blue],[.327,.041,.52,.52,gold],[.368,.021,.511,0,0xe2a438]])lathe(0,0,a,h,r,s,c,24);
 for(let j=0;j<24;j++)bulb(p(u+.529*sin(j*TAU/24),y+.212,v+.529*cos(j*TAU/24)),.113,0xffbb44,2.1,.39);
 for(let s of [-1,1]){
  const x=s*.137;
  lathe(x,0,.396,.663,.089,.123,blue);
  lathe(x,0,.41,.37,.092,.096,black);
  lathe(x,0,.708,.061,.102,.101,gold);
  toy.box(world,x,.436,.057,.193,.091,.306,black);
  toy.card(world,x,.456,.216,.084,.039,null,gold,.9);
  const a=s*.337;
  lathe(a,0,1.086,.532,.082,.111,colour);
  lathe(a,0,1.57,.09,.144,.098,gold);
  lathe(a,0,1.089,.102,.094,.092,blue);lathe(a,0,1.189,.042,.096,.095,gold);
  lathe(a,0,.974,.122,.074,.081,snow);
 }
 lathe(0,0,.973,.192,.262,.248,colour);
 lathe(0,0,1.157,.494,.222,.279,colour);
 lathe(0,0,1.095,.089,.259,.254,black);lathe(0,0,1.611,.062,.259,.233,gold);
 toy.card(world,0,1.142,.266,.122,.1,null,gold);toy.card(world,0,1.142,.269,.083,.056,null,black);
 for(let i=0;i<3;i++){
  toy.card(world,0,1.296+i*.099,.279,.357,.029,null,gold);
  for(let s of [-1,1])toy.card(world,.176*s,1.296+i*.099,.287,.041,.051,null,cream);
 }
 lathe(0,0,1.65,.459,.249,.259,0xffc496,20);
 for(let s of [-1,1]){
  lathe(s*.244,-.039,1.698,.371,.079,.071,snow);
  toy.card(world,s*.117,1.932,.239,.071,.069,null,white);
  toy.card(world,s*.117,1.933,.242,.04,.066,null,blue);
  toy.card(world,s*.117,2.001,.238,.137,.023,null,black);
  const tip=[s*.217,1.87,.278];toy.quad([0,1.852,.28],[s*.127,1.792,.281],tip,tip,black);
 }
 toy.box(world,0,1.876,.277,.061,.111,.076,0xeb754d);
 toy.card(world,0,1.744,.254,.208,.081,null,black);
 for(let j=-2;j<=2;j++)toy.card(world,j*.035,1.757,.264,.031,.042,null,snow);
 const point=[0,1.48,.294];toy.quad([-.102,1.686,.264],[.102,1.686,.264],point,point,snow);
 lathe(0,0,2.046,.396,.28,.318,black,18);lathe(0,0,2.434,.054,.341,.339,gold);lathe(0,0,2.486,.026,.332,0,black);
 lathe(0,0,2.045,.076,.318,.312,colour);lathe(0,0,2.113,.018,.319,.319,gold);
 toy.quad([0,2.397,.317],[-.088,2.303,.317],[0,2.191,.317],[.088,2.303,.317],gold);
 const O=p(u,y,v),X=p(u+1,0,v),rot=atan2(X[2]-O[2],X[0]-O[0]);
 animate(toy,(mesh,t)=>{mesh.position.set(...O);mesh.rotation.y=-rot+.45*sin(.63*t+u)});
}
function studio(K){
 const {trim,iron,lamps,paint,glass,signs,spark,atlas,label,bulb,spill,R}=K;
 function roundel(p,x,y,v,w){
  paint.card(p,x,y,v,w,w,atlas.tube,white,1.34);
  paint.card(p,x,y,v-.052,-w,w,atlas.tube,white,1.34);
 }
 function nameplate(p,x,y,v,street){
  trim.box(p,x,y,v,2.68,.693,.105,ink);
  signs.card(p,x,y,v+.06,2.61,.65,label(street,4),white,.74);
 }
 function garland(p,x,y,z,w){
  const h=min(1.17,w*.244);
  paint.card(p,x,y-h*.39,z,w,h,atlas.garland,white,.828);
  paint.card(p,x,y-h*.578,z+.09,.491,.51,atlas.ribbon,white,1.08);
  for(let j=0;j<9;j++){
   const f=(j+.47)/9,a=x+w*(f-.5),b=y-h*(.103+.443*sin(f*PI));
   const q=p.sub(a,z+.017+(j%2)*.013,j%2?.43:-.56);
   paint.card(q,0,b,.012,(f<.5?1:-1)*w*.154,.445,atlas.spray,white,.774);
   if(j%3===0)paint.card(p,a,b-.088,z+.101,.118,.122,j%2?atlas.bauble:atlas.gold,white,1.46);
  }
  for(let j=0;j<22;j++){
   const f=(j+.33)/22;bulb(p(x+w*(f-.5),y+h*(.11-.188-.453*sin(f*PI))+R()*.094,z+.035),.148+R()*.093,j%6?0xffc95e:0xff2712,2);
  }
 }
 function station(p,W){
  lamps.flat(p,0,.046,-2,W,4,0xb9b0a2,null,.41);
  lamps.flat(p,0,3.64,-2,W,4,0xe6ddd1,null,.53);
  // Two receding banks of down escalators seen between the ticket gates.
  lamps.card(p,0,1.82,-6.049,W,3.67,null,0x252939,.344);
  lamps.flat(p,0,3.629,-5,W,2.1,0xacb5be,null,.41);
  lamps.flat(p,0,.052,-5,W,2.1,0x26272a,null,.846);
  for(let j=0;j<15;j++){
   const t=j/15;
   if(!(j%3))lamps.card(p,0,2.873-1.64*t,-4.01-t*1.974,W*(.612-t*.264),.052,null,0xc8dbef,.84-.716*t);
   for(let s of [-1,1]){
    const x=s*(W*.299-1.106*t);
    lamps.card(p,x,1.489-.773*t,-4-t*1.967,.154,2.58-t*1.474,null,0x798794,.72-t*.614);
    if(!(j%3))lamps.card(p,x,1.489-.773*t,-3.99-t*1.967,.057,2.58-t*1.474,null,0xc7d7dc,.782-t*.583);
   }
  }
  for(let s of [-1,0,1])lamps.rod(p(s*W*.26,1.103,-3.416),p(s*W*.134,.089,-5.999),.066,0x5b6f77);
  for(let y=.58;y<3.61;y+=.203)for(let s of [-1,1]){
   const t=p.sub(W*.47*s,-1.99,s*PI/2);
   lamps.card(t,0,y,.01,3.98,.009,null,0x797771,.622);
  }
  lamps.box(p,0,2.826,-1.61,W*.752,.749,.163,0x0b225e,.999);
  signs.card(p,0,2.865,-1.511,W*.616,.39,label('↓    Bakerloo   •   Central   •   Victoria',5,'#ffffff'),white,1.179);
  for(let j=0;j<3;j++)lamps.card(p,(j-1)*W*.249,2.517,-1.511,W*.243,.087,null,[0xc97132,0xf01d23,0x3090d6][j],1.1);
  for(let s of [-1,1]){
   const t=p.sub(W*.47*s,-2,s*PI/2);
   lamps.card(t,0,1.83,0,4,3.66,null,0xe1d8cb,.58);
   lamps.card(t,0,2.73,.02,4,.27,null,0x16387c,.74);
   paint.card(t,0,1.55,.034,.98,1.62,atlas.way);
   paint.card(t,1.377*s,1.238,.075,1.48,2.38,atlas.ticket,white,.894);
   lamps.card(t,0,.23,.03,3.994,.461,null,0x131f31);
   paint.card(p,s*W*.341,1.663,-3.89,1.84,2.463,atlas.ticket,white,.72);
   for(let j=0;j<3;j++)lamps.box(p,s*W*.29,3.58,-.6-j*1.37,W*.42,.063,.21,white,1.42);
   iron.box(p,s*W*.457,1.865,0,W*.092,3.75,.58,0x71212b);
   for(let h=.22;h<3.7;h+=.26)lamps.card(p,s*W*.457,h,.294,W*.088,.012,null,0xd25c46,.49);
  }
  lamps.box(p,0,4.36,.07,W,1.47,.7,0x731524,.54);
  lamps.box(p,0,4.03,.51,W,.72,.21,0x142553,.75);
  signs.card(p,0,4.05,.63,min(W-.3,6.4),.61,label('OXFORD CIRCUS',5,'#ffffff'),white,1.16);
  for(let x=-W*.34;x<W*.42;x+=1.23){
   lamps.box(p,x,.53,-2.91,.37,1.06,1.13,0x919793,.59);
   lamps.box(p,x,.918,-2.91,.404,.291,1.145,0x222835,.93);
   lamps.turn(p,x,1.064,-2.518,.098,.098,.009,12,0xe5af17,.91);
   lamps.turn(p,x,1.073,-2.518,.098,0,.011,12,0xffc218,1.15);
   const top=p(x,.986,-2.326);
   lamps.quad(p(x-.061,.913,-2.326),p(x+.061,.913,-2.326),top,top,0x29d981,null,1.82);
   lamps.card(p,x,.886,-2.323,.046,.091,null,0x29d981,1.899);
   if(x<W*.27){lamps.box(p,x+.62,.517,-2.949,.846,.487,.082,ink,.948);lamps.card(p,x+.62,.674,-2.904,.812,.04,null,brass,.823)}
  }
  const q=p.sub(-.19*W,1.814,-PI/2);
  iron.box(q,.39,5.29,0,2.98,.089,.09,ink);
  roundel(q,0,4.23,0,2.1);
  spill(p,0,.8,W,6,0xffc37b,.19);
 }
 function display(p,w,k,door,hero,bay){
  const [base,wood,light]=themes[k],deep=hero?4.37:3.44;
  const [X,Z]=p.plan(0),toy=X>66&&X<72&&Z> -4;
  const fashion=k===1||k===4||k===2&&X>5&&X<28;
  const music=k===3&&!door&&(X> -51&&X< -45||X< -205&&X> -215||X>50&&X<55);
  const silver=k===0&&X>32&&X<54;
  const winter=!door&&((k===3||k===2&&X< -85)&&bay%2===1||music||silver);
  const stock=fashion?(bay%2?4:1):k;
  // Back counter, return walls and detail at ankle height.
  paint.card(p,0,2.04,-deep,w+.16,4.12,winter?atlas.snowfall:atlas['room'+stock],white,.845);
  for(let s of [-1,1]){
   // Taper the returns into the room. The surveyed party walls rarely
   // meet Oxford Street at 90 degrees; this keeps them out of the window.
   const edge=s*(w/2-.016),back=edge-s*deep*.132;
   const style=fashion?stock:(k===3||k===2)&&s>0?5:stock;
   const front=[p(edge,-.04,0),p(edge,4.02,0)],far=[p(back,-.04,-deep),p(back,4.02,-deep)];
   const [a,b]=s===1?[far,front]:[front,far];
   paint.quad(a[0],b[0],b[1],a[1],white,atlas['room'+style],.641);
  }
  lamps.flat(p,0,.051,-deep/2,w,deep,0xc1906a,null,.39);
  lamps.flat(p,0,3.85,-deep/2,w,deep,0xeab983,null,.58);
  for(let depth of [-.34,-1.83,-3.22]){
   lamps.flat(p,0,3.828,depth,w-.18,.12,light,null,2.56);
   for(let s of [-1,1])bulb(p(s*w*.24,3.8,depth),.7,light,1.4,0);
  }
  if(toy){
   clockwork(K,p,w);
   for(let s of [-1,1]){
    const x=w*.326*s;lamps.card(p,x,3.4,-1.39,.013,.88,null,brass);
    spark.card(p,x,2.677,-1.39,.761,.772,atlas.star0,white,2.24);
   }
  }else if(door){
   const d=min(1.28,w*.36);
   for(let s of [-1,1]){
    const q=p.sub(s*d/2,-.2);
    iron.box(q,s*d*.5,1.79,0,.088,3.59,.13,brass);
    iron.box(q,-s*d*.49,1.79,0,.062,3.59,.13,ink);
    iron.box(q,-s*d*.34,1.29,.154,.05,1.07,.049,brass);
    for(let y of [.79,1.78])iron.box(q,-s*d*.34,y,.088,.04,.048,.15,brass);
    lamps.box(q,0,.138,0,d,.22,.04,base,.58);
    for(let j=0;j<6;j++)lamps.card(q,(j-2.5)*d*.145,1.51,.024,.048,.047,null,white,.64);
   }
   lamps.box(p,0,3.41,-.175,d*2.19,.28,.19,base,.51);
   signs.card(p,0,3.412,-.067,1.81,.184,label('SEASON’S GREETINGS',1),white,1.56);
   lamps.flat(p,0,.065,-.49,d*2.04,.94,ink);
   paint.card(p,w*.31,1.81,-2.11,w*.278,2.7,atlas['poster'+bay%3],white,1.04);
   christmasTree(K,p,-w*.31,.05,-2.26,2.72,bay);
  }else{
   const h=.21+R()*.12;
   lamps.box(p,0,h*.5,-.87,w*.956,h,1.71,wood,.46);
   lamps.flat(p,0,h+.007,-.87,w*.954,1.61,cream,null,.592);
   lamps.card(p,0,h-.049,.004,w*.935,.035,null,light,2.37);
   const s=bay%2?-1:1;
   const tree=(bay%3!==1||k===2||k===3)&&w>3.32;
   const right=s*w*(tree?.205:.291);
   if(tree)christmasTree(K,p,-s*w*.249,h+.02,-1.03,min(w*.674,2.98),bay);
   else{
    paint.card(p,-s*w*.288,1.91,-1.72,w*.31,2.82,atlas['poster'+bay%3],white,1.13);
    paint.card(p,-s*w*.21,1.43,-.94,1.45,2.21,atlas['gown'+bay%3],white,1.12);
   }
   if(k===0||k===5){
    // Brass-edged, underlit vitrine, necklace busts and velvet ring trays.
    const span=w*(tree?.46:.49),x=right*.77;
    K.shade(p,x,h+.015,-.761,span*1.54,1.743);
    lamps.box(p,x,h+.342,-.71,span,.679,1.086,base,.81);
    for(let u of [-.464,0,.464])lamps.card(p,x+u*span,h+.328,-.164,.016,.562,null,brass,.77);
    for(let b of [.061,.609])lamps.card(p,x,h+b,-.164,span*.94,.014,null,brass,.9);
    lamps.box(p,x,h+.695,-.71,span+.045,.052,1.1,light,.96);
    if(silver){
     const a=x-.13;
     for(let j=-7;j<=7;j++){
      const low=1.721+.041*j*j;
      lamps.card(p,a+j*.14,(3.781+low)/2,-1.912,.012,3.781-low,null,0x9baebe);
      for(let yy=3.57;yy>low;yy-=.188)bulb(p(a+j*.14,yy,-1.899),.153,0xe7f6ff,1.8);
     }
     spark.card(p,a,2.44,-1.785,1.896,1.896,atlas.star1,white,2.161);
    }else if(k===0){
     const a=x-.13;
     paint.card(p,a,2.091,-1.973,1.387,1.387,atlas.dial,white,1.183);
     for(let j=0;j<15;j++){
      const v=j*TAU/15;bulb(p(a+.649*sin(v),2.091+.649*cos(v),-1.952),.168,0xffb75c,1.18);
     }
    }
    for(let t of [-1,1]){
     iron.box(p,x+t*span*.492,h+1.057,-.18,.028,.75,.028,brass);
     const a=x+t*span*.246;
     paint.card(p,a,h+1.045,-.795,.774,.84,atlas.jewels,white,.934);
     lamps.box(p,a,h+.739,-.38,.725,.043,.295,0x4e202f);
     for(let j=-2;j<3;j++){
      const u=a+j*.114;
      lamps.turn(p,u,h+.759,-.39,.043,.032,.065,6,brass,1.141);
      bulb(p(u,h+.83,-.39),.102,white,3.224);
     }
    }
    lamps.box(p,x,h+1.425,-.17,span,.043,.057,brass,1.25);
    glass.card(p,x,h+1.074,-.164,span,.68);
   }else if(fashion){
    for(let a=0;a<2;a++){
     const q=p.sub(right*.66+s*(a-.5)*.74,-1.13+a*.52,s*(.29-a*.43));
     lamps.turn(q,0,h,0,.346,.346,.16,8,wood,.86);paint.card(q,0,h+1.16,0,1.42,2.29,atlas['gown'+(a+bay)%3],white,.996);
    }
   }else if(music){
    nutcracker(K,p,right*.743,h+.012,-.878,X>0?0x136443:0xd41625);
    wrapped(K,p.sub(right*.742-.709,-.843,.132),h+.021,.421,.347,0x175a61);
    wrapped(K,p.sub(right*.742+.688,-.645,-.297),h+.018,.46,.451,0xcb2134);
   }else{
    const size=.47+R()*.218;
    for(let j=0;j<4;j++){
     const x=right*.83+[0,-.651,.658,0][j],a=j===0?size:.353+R()*.226,y=h+.02+(j===3?size+.058:0),v=-.842+(j%3===2?.302:0);
     wrapped(K,p.sub(x,v,sin(j*4.231)*.234),y,j===3?.401:.577,a,[0xd13926,0xf4c648,0x276658,0x9b1127][j]);
    }
    const ribbon=bay%3===1||X> -60&&X< -54;
    if(k===2&&X< -152)paint.card(p,right*.532,1.948,-2.414,1.943,2.856,atlas['poster'+bay%3],white,.861);
    paint.card(p,right*.61,2.27,-1.66,1.43,1.52,ribbon?atlas.ribbon:atlas.wreath,white,1.069);
    if(ribbon)for(let t of [-1,1])lamps.card(p,right*.61+.278*t,3.101,-1.694,.107,1.531,null,0xb51122);
   }
   for(let j=0;j<3;j++){
    const x=(j-1)*w*.292+.13,y=2.42+.67*R(),r=.18+R()*.25;
    lamps.card(p,x,(3.83+y)/2,-.193,.009,3.83-y,null,brass,1.38);
    if(silver)spark.card(p,x,y,-.178,r*1.793,r*1.793,atlas.star1,white,2.18);
    else if(j%2)paint.card(p,x,y,-.178,r,r,bay%2?atlas.gold:atlas.bauble,white,1.27);
    else spark.card(p,x,y,-.18,r*1.65,r*1.65,atlas.star0,white,1.76);
    bulb(p(x,y,-.145),.234,light,1.7);
   }
  }
  glass.card(p,0,1.969,.042,w-.1,3.79);
  lamps.box(p,0,3.781,-.06,w,.142,.384,base,.69);
  lamps.card(p,0,3.691,.126,w,.034,null,light,2.24);
  for(let s of [-1,1]){
   let x=s*(w*.5-.056);
   iron.box(p,x,1.938,.05,.104,3.876,.196,base);
   lamps.card(p,x-.022,1.951,.151,.014,3.862,null,brass,.7);
   if(hero)iron.box(p,x,.21,.068,.198,.43,.226,brass);
  }
  if(hero||k===3||k===2)garland(p,0,3.861,.211,w);
  spill(p,0,.21,w*1.83,6.78,light,.107);
 }
 function shop(p,w,name,k,hero,flag,offset){
  const [base,wood,light,letter,font]=themes[k];
  if(k===6){station(p,w);return}
  const n=max(1,round(w/5.22)),span=w/n;
  for(let i=0;i<n;i++){
   let bay=offset+i,x=-w*.5+(i+.5)*span;
   display(p.sub(x),span,k,n>1&&i===floor(n*.5)&&n!==2||n===2&&i===offset%2||n===1&&flag===2,hero,bay);
  }
  // Built-up fascia and its cove. Keep strips off the glass transom.
  lamps.box(p,0,4.387,.002,w,1.087,.49,base,.655);
  iron.box(p,0,4.943,.016,w,.115,.649,brass);
  lamps.card(p,0,4.832,.254,w,.028,null,light,1.52);
  lamps.card(p,0,3.901,.252,w,.023,null,brass,1.16);
  if(name){
   const sw=min(w*.896,9.93,max(2.24,name.length*.524));
   const letters=label(name,font,letter);
   signs.card(p,0,4.382,.264,sw,name.length<7?1.012:min(.923,sw*.33),letters,white,1.29);
   if(w>sw+3.44)for(let s of [-1,1])paint.card(p,s*(w+sw)*.25,4.38,.288,.99,.974,atlas.wreath,white,1.33);
  }
  if(name==='MAYFAIR  •  JEWELLERS'){
   const q=p.sub(-.213*w,1.367,PI/2);
   // The jeweller’s own gilt double-sided street clock and wrought bracket.
   iron.box(q,-.293,4.966,0,2.33,.065,.068,ink);
   iron.rod(q(-1.16,4.481,0),q(-.687,4.964,0),.043,brass);
   for(let a of [-.22,.22])iron.rod(q(a,4.97,0),q(a,4.263,0),.027,ink);
   for(let s of [-1,1])paint.card(q,0,3.778,s*.124,s*1.466,1.466,atlas.dial,white,1.142);
   for(let i=0;i<40;i++){
    const v=(k,d)=>q(.695*cos(k*TAU/40),3.778+.695*sin(k*TAU/40),d);
    iron.quad(v(i,-.119),v(i+1,-.119),v(i+1,.119),v(i,.119),0xd9b26b);
    if(i%4===0)bulb(v(i,.126),.118,0xffb945,1.32,.21);
   }
  }else if(flag===1&&w>6){
   // Double-sided projecting signs are readable looking along the pavement.
   const q=p.sub(-w*.43,1.02,PI/2);
   iron.box(q,-.293,4.44,0,1.69,.072,.071,ink);
   lamps.box(q,0,3.796,0,1.33,1.21,.14,base,.71);
   for(let s of [-1,1]){
    signs.card(q,0,3.74,.077*s,s*1.21,.389,label(name,font,letter),white,1.43);
    spark.card(q,0,4.11,.079*s,.35,.36,atlas.star0,white,2);
    lamps.card(q,0,3.265,.078*s,1.29,.033,null,light,1.65);
   }
  }
 }
 return {shop,roundel,nameplate,garland};
}
// A moulded stone arch over the piano nobile; radial fanlights and projecting
// keystone. Segment strips instead of placing a prism for every voussoir.
function arch(K,p,x,y,z,r,c,glazing){
 const {trim,lamps}=K;
 const v=(i,d,a)=>p(x+d*cos(PI*i/12),y+d*sin(PI*i/12),z+a);
 const hub=p(x,y,z);
 for(let i=0;i<12;i++){
  const a=v(i,r,0),b=v(i+1,r,0);
  lamps.quad(hub,a,b,b,glazing,null,.54);
  trim.quad(v(i,r,.08),v(i,r+.219,.08),v(i+1,r+.219,.08),v(i+1,r,.08),c,null,1+(i%2)*.15);
  trim.quad(a,v(i,r,.08),v(i+1,r,.08),b,0x756c62);
  if(i%2===0){const q=v(i+.15,r,.015);trim.quad(p(x,y,z+.01),v(i,r,.011),q,q,0x302d25)}
 }
 trim.box(p,x,y+r+.103,z+.116,.221,.452,.19,cream,1.29,false);
 trim.box(p,x,y,z+.051,r*2.04,.098,.091,ink,1,false);
}
function cupola(K,p,r,y){
 const {trim,iron,lamps,paint,atlas,bulb}=K;
 const count=24;
 const lathe=(mesh,points,color)=>{
  for(let i=1;i<points.length;i++){
   const [a,u]=points[i-1],[b,v]=points[i];
   mesh.turn(p,0,y+u*r,0,r*a,r*b,(v-u)*r,count,color);
  }
 };
 lathe(trim,[[1.03,-.55],[1.03,-.04],[1.1,.03],[1.09,.095],[.985,.11],[.985,.671],[1.06,.706],[1.06,.771],[.947,.803]],0xdac395);
 for(let j=0;j<12;j++){
  const q=p.sub(0,0,j*TAU/12);
  paint.card(q,0,y+.391*r,.998*r,.298*r,.487*r,atlas['sash'+(j%4===1?3:1)],white,.89);
  trim.box(q,.224*r,y+.39*r,.98*r,.109*r,.618*r,.112*r,cream,1.1,false);
  lamps.card(q,0,y+.699*r,1.049*r,.56*r,.023*r,null,0xffbd56,1.52);
  bulb(q(0,y+.748*r,1.04*r),.52,0xffdc85,1.37,.22);
 }
 const profile=[[1,.794],[.993,.884],[.916,.941],[.852,1.105],[.745,1.327],[.618,1.506],[.415,1.669],[.219,1.767],[.172,1.812]];
 lathe(iron,profile,0x506368);
 for(let j=0;j<16;j++){
  const a=j*TAU/16;
  const v=(i,d)=>p(sin(a+d)*r*(profile[i][0]+.018),y+r*profile[i][1],cos(a+d)*r*(profile[i][0]+.018));
  for(let i=1;i<profile.length;i++)trim.quad(v(i-1,-.023),v(i-1,.023),v(i,.023),v(i,-.023),0x91a2a1);
 }
 lathe(trim,[[.22,1.764],[.252,1.83],[.173,1.87],[.165,2.09],[.221,2.12],[.218,2.156]],cream);
 lathe(iron,[[.231,2.149],[.16,2.288],[.05,2.353],[.026,2.615]],0x545762);
 lamps.turn(p,0,y+2.535*r,0,r*.068,0,.203*r,8,0xffc243,1.32);
 bulb(p(0,y+2.613*r,0),1.27,0xffbe41,2.49,.04);
}
function architecture(K,data){
 const {shell,returns,trim,iron,lamps,signs,paint,atlas,label,bulb,blocks,omit,R,spark}=K;
 const {shop,nameplate}=studio(K);let store=0;
 const stone=[0xe1d4be,0x995542,0xc2b49a,0xb6a48a,0xe6d0a6];
 // Front elevation modes: Portland, terracotta, Edwardian, modern curtain wall,
 // and the longer, ribbon-windowed west department stores.
 function elevation(p,w,H,mode,arc){
  const classical=mode<3,principal=mode===0,modern=mode===3;
  const ornate=arc||principal,side=stone[mode],c=mode===1?0xdfbd92:mode===3?0x454749:0xf5e4c5;
  const levels=max(2,round((H-5.17)/3.88)),dy=(H-5.3)/levels,n=max(1,round(w/(arc?3.7:principal?3.23:mode===4?4.7:2.86))),span=w/n;
  shell.card(p,0,(H+5)/2,0,w+.026,H-4.987,null,side);
  function stripe(y,d,h,col,widen=.084){trim.box(p,0,y,d*.36,w+widen,h,d,col,1,false)}
  stripe(5.07,.77,.31,c);stripe(5.317,.54,.151,c);stripe(H-.582,.413,.201,c);
  stripe(H-.232,.792,.364,c);stripe(H+.06,.896,.175,c);
  if(classical){stripe(H-1.01,.25,.14,c);stripe(5.46+dy,.31,.17,c)}
  if(principal||mode===4){
   for(let y of [5.207,H-.399])lamps.card(p,0,y,.727,w+.041,.039,null,0xffb443,1.175);
  }
  for(let i=0;i<n;i++){
   const x=span*(i+.5)-w/2;
   for(let j=0;j<levels;j++){
    const bottom=5.35+dy*j,low=j===0,top=j===levels-1;
    const curve=low&&ornate&&dy>3.4;
    const width=span*(arc?.636:principal?.612:mode===4?.938:modern?.932:mode===1?.543:.641);
    const h=dy*(modern?.861:top?.602:curve?.531:mode===4?.698:.687),y=bottom+dy*(curve?.403:top?.428:.491);
    const lit=R()<(low&&mode!==1?.79:top?.317:.514);
    const seed=lit?3+floor(R()*5):floor(R()*3);
    const g=lit?(.47+R()*.46)*(low?1.29:1):.53+R()*.49;
    if(!modern)trim.card(p,x,y,.026,width+.268,h+.224,null,0x454345);
    paint.card(p,x,y,.049,width,h,atlas['sash'+seed],white,g);
    if(curve)arch(K,p,x,y+h/2,.066,width*.493,c,lit?0xd3a36b:0x324566);
    if(classical){
     trim.box(p,x,y-h/2-.076,.146,width+.45,.158,.373,c,1,false);
     if(!curve&&!top&&mode!==1){
      trim.box(p,x,y+h/2+.109,.084,width+.36,.21,.27,c,.959,false);
      if(principal){
       const b=y+h/2+.288;
       trim.box(p,x,b-.041,.177,width+.517,.097,.332,c,1.02,false);
       if(j===1&&(arc||i%2===0)){
        const r=width*.587;
        for(let s of [-1,1]){
         const a=p(x+s*r,b,.25),e=p(x,b+.382,.25);
         trim.quad(p(x,b,.25),a,e,e,0xbbab96);
         trim.quad(a,p(x+s*r,b+.096,.356),p(x,b+.496,.356),e,c);
         trim.box(p,x+s*(r-.266),b-.218,.287,.172,.312,.202,c,.9,false);
        }
       }
      }
     }
     if(ornate&&j<levels-1){
      for(let s of [-1,1])trim.box(p,x+s*(width/2+.073),y,.092,.134,h+.09,.223,c,1,false);
      trim.card(p,x,y,.069,.063,h,null,0x292828);
     }
     if((low||arc&&j===1)&&span>2){
      paint.card(p,x,y-h/2+.304,.48,width+.45,.724,atlas.rail,white,.714);
      iron.box(p,x,y-h/2+.676,.476,width+.5,.058,.073,0x282825);
      trim.box(p,x,y-h/2-.081,.347,width+.56,.153,.576,c,1,false);
     }
    }else{
     iron.box(p,x-span*.5,bottom+dy*.5,.132,.11,dy,.212,0x504836,1,false);
     trim.card(p,x,bottom+.095,.128,span,.137,null,0x302f2c);
     if(mode===4&&low)lamps.card(p,x,bottom+.175,.156,span,.044,null,0xffc85e,1.33);
    }
   }
   const v=x-span*.5;
   if(ornate){
    let r=arc?.353:.247;
    trim.turn(p,v,5.55,.147,r,r*.894,H-6.94,9,cream,1.01);
    for(let [y,h,w] of [[5.74,.461,2.46],[6.01,.162,2.41],[H-1.428,.201,2.23],[H-1.222,.248,2.78]])trim.box(p,v,y,.22,r*w,h,r*1.93,c,1,false);
    if(i%2===0||arc){
     let a=v+(i===0?.299:0);
     paint.card(p,a,8.643,.522,1.281,1.343,atlas.wreath,white,1.13);
     bulb(p(a,8.172,.562),.469,0xffb83f,1.97,.4);
    }
    for(let j=0;j<4;j++)trim.box(p,v+(j+.5)*span/4,H-.529,.44,.159,.249,.203,cream,.944,false);
    if(arc||!(i%2)){
     // Projecting impost blocks, acanthus drops and the spiral faces of the
     // Ionic capital. Light catches the edges under the projecting cornice.
     for(let j of [-1,0,1]){
      const u=v+j*r*.66;
      trim.box(p,u,H-1.76,.396,.096,.457,.096,0x9c896c,1,false);
      const q=p(u,H-2.284+Math.abs(j)*.184,.43);
      trim.quad(p(u-.077,H-1.933,.435),p(u+.077,H-1.933,.435),q,q,cream);
     }
     for(let s of [-1,1])for(let b=0;b<13;b++){
      const point=(k,l)=>p(v+s*(r*1.04+.138*cos(.625*k)),H-1.379+.125*sin(.625*k),.513+l);
      const mid=p(v+s*r*1.04,H-1.375,.52);
      trim.quad(point(b,0),point(b+1,0),mid,mid,b%2===0?cream:0xc7ae87);
     }
     trim.box(p,v,6.177,.204,r*2.14,.15,r*1.995,0xd5c09c,1,false);
    }
   }else if(classical){
    trim.box(p,v,(5.16+H)*.5,.084,.248,H-5.33,.33,side,1.19,false);
    if(mode===1&&i%2===0)trim.box(p,v,H+.451,-.3,.934,1.235,.926,0x9b533f);
   }
   if(classical&&(!arc||i%2===0)){
    // Slated mansard and cast-iron dormers.
    const wide=span*.426;
    trim.box(p,x,H+1.201,-.267,wide+.254,1.798,.858,0x686564,.78,false);
    paint.card(p,x,H+1.157,.169,wide,1.428,atlas['sash'+(R()<.27?4:1)],white,.78);
    trim.box(p,x,H+2.091,-.205,wide+.41,.174,1.067,c,1,false);
    const top=p(x,H+2.536,.326);trim.quad(p(x-wide*.67,H+2.139,.326),p(x+wide*.67,H+2.139,.326),top,top,lead);
   }
  }
  if(classical){
   trim.quad(p(-w/2-.1,H,-.24),p(w/2+.1,H,-.24),p(w/2+.54,H+2.67,-1.572),p(-w/2-.54,H+2.67,-1.572),lead);
   trim.box(p,0,H+1.31,-3.573,w+.02,2.67,4.06,lead);
   for(let i=0;i<w/15;i++){
    let x=w*.5-min(2.1,w*.7)-15*i;
    if(x< -w/2)break;
    trim.box(p,x,H+2.335,-3.331,1.416,2.26,.743,0xb4a08a);trim.box(p,x,H+3.473,-3.331,1.571,.19,.837,cream);
    for(let j=-1;j<2;j++)trim.turn(p,x+j*.403,H+3.537,-3.313,.162,.129,.671,6,0x996044);
   }
  }
 }
 // Lift houses, clerestories and banked skylights on the large retail roofs.
 function roofworks(p,y,w,d){
  const light=0x9b9b97,bronze=0x565453;
  trim.box(p,0,y+.923,0,w,1.85,d,light);
  trim.box(p,0,y+1.961,0,w+.66,.26,d+.66,lead);
  for(let i=0;i<w/1.57-1;i++)paint.card(p,1.618*i-w/2+.82,y+1.014,d*.51,1.45,1.33,atlas[i%9?'sash2':'sash4'],white,.72);
  for(let x=-w/2+2.58;x<w/2-1.69;x+=5.77){
   trim.box(p,x,y+2.52,.51,3.448,.89,1.849,bronze);
   for(let t of [-1,1]){
    iron.turn(p,x+.743*t,y+2.935,.49,.64,.668,.172,10,0x778585);
    iron.turn(p,x+.743*t,y+3.107,.49,.609,0,.031,10,ink);
   }
   for(let s of [-1,1]){
    const a=x+s*1.827,b=y+.131;
    trim.quad(p(a,b,d+10),p(a,b,d+2),p(x,b+.884,d+2),p(x,b+.884,d+10),0x667880);
    for(let j=0;j<=4;j++)trim.rod(p(a,b+.018,d+2+j*2),p(x,b+.884,d+2+j*2),.066,cream,1,4);
   }
  }
 }
 function mass(id,H,mode,faces,back){
  const [start,...list]=faces;
  const outline=[start,...list.map(a=>a[0]),...back];
  const tri=T.ShapeUtils.triangulateShape(outline.map(([x,z])=>new T.Vector2(x,-z)),[]);
  const cap=outline.map(([x,z])=>[x,H,z]);
  for(let [i,j,k] of tri)shell.quad(cap[i],cap[j],cap[k],cap[k],0x5b5954);
  if(id)omit.push(id);blocks.push(outline);
  if(id===45405644){roofworks(frame(-111.3,-49.6,-.027),H,73.17,10);roofworks(frame(-126.6,-103,-.093),H,52.4,11.2)}
  if(id===45405645){roofworks(frame(-221,-44,-.052),H,61.6,10.6);roofworks(frame(-226,-86,-.038),H,37.6,14)}
  if(id===106772291)roofworks(frame(42.9,-58.64,-.042),H,45.4,11);
  if(id===202183893)roofworks(frame(85.14,12.14,PI-.032),H,17.8,3);
  let A=start;
  for(let i=1;i<=outline.length;i++){
   const B=outline[i%outline.length],dx=B[0]-A[0],dz=B[1]-A[1],w=hypot(dx,dz),p=frame(A[0]+dx/2,A[1]+dz/2,atan2(dz,dx));
   if(i<faces.length){
    const [,stores,arc=false,plaque=null]=faces[i];
    elevation(p,w,H,mode,arc);
    let left=-w/2;
    for(let [name,k,flag=0,fraction=1/stores.length] of stores){
     const width=w*fraction,q=p.sub(left+width*.5);
     shop(q,width,name,k,arc||Math.abs(A[0])<102||Math.abs(B[0])<96,flag,++store*7);left+=width;
    }
    if(arc){
     for(let s of [-1,1])trim.box(p,s*(w*.5-.022),2.472,.151,.347,5.097,.554,0xe1c098,1.04);
     trim.box(p,0,5.78,.137,w+.036,.878,.409,0xc7b8a1,1,false);
     if(plaque==='CIRCUS'){
      signs.card(p,0,5.761,.373,w*.901,.56,label('OXFORD CIRCUS',1,'#31261b'));
      const q=p.sub(0,-4.06);cupola(K,q,3.63,H+.852);
      // Raised centre of the quadrant and the lead-backed roof cartouche.
      trim.box(p,0,H+.133,.49,w+.407,.644,.677,cream,1.059);
      trim.box(p,0,H+.528,.493,w+.591,.171,.852,cream,.92);
      for(let s of [-1,1]){
       trim.rod(p(s*w*.512,H+.69,.67),p(0,H+1.461,.67),.144,cream);
       trim.turn(p,s*w*.434,H+.632,.62,.197,.184,.504,8,cream);
       trim.turn(p,s*w*.434,H+1.121,.62,.232,.008,.407,8,brass);
      }
      paint.card(p,0,H+1.236,.896,1.799,1.816,atlas.wreath,white,1.19);
      spark.card(p,0,H+1.206,.932,.81,.81,atlas.star0,white,1.631);
     }else if(plaque)nameplate(p,0,5.792,.422,plaque);
    }
    if(mode===4){
     for(let j=0;j<2;j++){
      const v=(j===0?-.284:.284)*w;
      lamps.box(p,v,(5+H)*.5,.359,1.554,H-4.74,.16,0xb01227,.72);
      for(let s of [-1,1])lamps.card(p,v+s*.69,(5+H)*.5,.46,.061,H-4.86,null,0xffc55a,1.28);
      paint.card(p,v,11.168,.501,3.44,3.44,atlas.wreath,white,1.37);
      if(id===45405645){
       paint.card(p,v,17.901,.716,6.949,6.53,atlas.ribbon,white,1.07);
       for(let j=0;j<86;j++)bulb(p(v+2.73*cos(j*TAU/86),17.94+2.734*sin(j*TAU/86),.703),.304,0xffc451,2.24);
      }
     }
     const sw=min(w*.425,21);
     lamps.box(p,0,10.679,.312,sw,2.348,.261,0x132622,.72);
     signs.card(p,0,10.705,.466,sw*.94,1.77,label(stores[0][0],5,'#ffffff'),white,1.24);
     lamps.card(p,0,9.52,.467,sw,.081,null,0xffc65d,2.76);
     for(let x=-w*.5;x<w*.5;x+=.641){
      let y=1.625+R()*3.63;
      for(let j=0;j<y;j+=.24)bulb(p(x,H-j,.84),.311,0xffc163,2.1);
     }
    }
   }else{
    shell.card(p,0,H*.5-.087,0,w,H+.174,null,stone[mode]);
    if(w>3.76){
     trim.box(p,0,H-.274,.02,w,.51,.39,cream,1,false);
     const cols=min(25,round(w/3.3)),b=w/cols;
     const retail=(id===330873700||id===194259719||id===110459432)&&i===outline.length||id===40863633&&i===faces.length;
     if(retail){
      trim.box(p,0,.309,.036,w,.638,.173,ink);trim.box(p,0,4.527,.056,w,1.013,.228,ink,1,false);
      trim.box(p,0,5.142,.132,w,.284,.338,cream);
      const plateX=(id===40863633?-1:1)*(w*.5-1.77);
      nameplate(p,plateX,4.554,.198,'OXFORD STREET');
      for(let j=0;j<cols;j++){
       let u=-w*.5+b*(j+.5);
       returns.card(p,u,2.322,.068,b-.32,3.384,atlas['room'+(id===330873700?3:1)],white,.72);
       if(j%2===1)returns.card(p,u,2.401,.093,b*.613,2.885,atlas['poster'+j%3],white,1.036);
       else returns.card(p,u,2.079,.093,b*.769,2.83,atlas.pine1,white,1.095);
       lamps.card(p,u,4,.178,b-.23,.071,null,0xffce8b,1.012);
       trim.box(p,u-b*.5,2.375,.067,.249,3.919,.181,0x393332,1,false);
      }
     }
     for(let j=0;j<cols;j++)for(let y=2.64;y<H-1.45;y+=3.94){
      const x=b*(j+.5)-w/2;
      const sash=atlas['sash'+(R()>.572?4:1)];if(retail&&y<5)continue;
      returns.card(p,x,y,.04,min(b*.6,2.17),2.416,sash,white,.711);
      if(retail)trim.box(p,x,y-1.267,.097,min(b*.73,2.433),.201,.297,cream,1,false);
     }
    }
   }
   A=B;
  }
 }
 // Three tangent chords per arc follow the real set-backs, not a convex
 // fillet on a rectangular block. The curved bays face the diagonal crossings.
 function quadrant(a,b,c,name,theme){
  const curve=(t)=>a.map((s,i)=>mix(mix(s,b[i],t),mix(b[i],c[i],t),t));
  const e=curve(.34),f=curve(.66);
  const at=(P,Q)=>Math.abs(P[0]-Q[0])>Math.abs(P[1]-Q[1])?'OXFORD STREET':'REGENT STREET';
  return [[e,[['',theme]],true,at(a,e)],[f,[[name,theme,2]],true,'CIRCUS'],[c,[['',theme]],true,at(f,c)]];
 }
 const row=(point,name,k,flag=1)=>[point,[[name,k,flag]]];
 mass(110459432,21.3,0,[[-40.4,-23.6],row([-26.1,-23.3],'H & M',1),
  ...quadrant([-26.1,-23.3],[-23.39,-29.9],[-18,-33.2],'H & M',1),
  [[-17.9,-69.7],[['WINTER EDIT',1],['The Perfumer',5,1],['CAVENDISH',0]]]],
  [[-21.5,-73.9],[-32.6,-72.4],[-29.6,-47],[-46.7,-42.2]]);
 mass(106772291,22.096,0,[[9.1,-76.7],[[9,-35],[['REGENT HOUSE',4],['ATELIER N°9',1,1],['NIKE TOWN',1]]],
  ...quadrant([9,-35],[16.51,-30.3],[19.9,-22.8],'NIKE TOWN',1),
  row([34,-24.3],'NIKE TOWN',1,0),[[78.7,-26.4],[['LUMIÈRE',0,1],['The Music Box',3],['MAISON  •  W1',1,1]]]],
  [[80.3,-28.2],[75.7,-80.9],[73.9,-82.6]]);
 mass(40863633,21.4,0,[[-18.4,27.7],row([-18.3,13],'MAYFAIR',0),
  ...quadrant([-18.3,13],[-25.62,8.78],[-28.2,.7],'MAYFAIR',0),row([-41.9,1.2],'MAYFAIR  •  JEWELLERS',0)],
  [[-40.8,20.1],[-34.1,19.9],[-34.2,27.6]]);
 mass(194259718,22.35,0,[[26.5,-.7],row([19.7,-.5],'BENETTON',2,0),
  ...quadrant([19.7,-.5],[16.47,6.61],[8.2,11.1],'BENETTON',2),row([8.6,28.4],'UNITED COLORS',2)],
  [[21.2,27.9],[19.9,18.9],[25,13.5],[24.8,11.4],[27.3,9]]);
 mass(194259719,24.81,2,[[39.7,-1.8],row([35.1,-1.39],'Silk & Sage',5,0),row([26.5,-.7],'',6,0)],
  [[27.3,9],[32.6,8.5],[33.4,17.7],[42.4,16.9]]);
 mass(194259723,16.88,1,[[65.7,-.9],row([57.7,-.42],'',6,0),row([54.35,.68],'W1',1,0),row([56.78,14.53],'Argyll Gifts',3)],
  [[61.1,31],[71.4,28],[68.3,17],[66.1,10.2]]);
 mass(202183893,21.2,3,[[97.2,-2.1],[[65.7,-.9],[['NEW LOOK',1,1],['THE OXFORD TOY CO.',3,1]]]],
  [[66.1,10.2],[68.4,10.2],[68.5,16],[78.2,16],[91.3,59.2],[92.6,60.8],[114,54.8],[110.4,38.2],[101.6,38.2]]);
 mass(807588030,19.377,2,[[111.4,-2.3],row([97.2,-2.1],'Gold & Silver',5)],[[101.6,38.2],[111.8,38.2]]);
 mass(474509312,20.37,2,[[96.3,-23.6],[[133.8,-24],[['TOTTENHAM HOUSE',4],['SILK & SNOW',1,1]]]],[[131.5,-50.6],[95.3,-47.1]]);
 mass(330873700,18.43,1,[[-45.5,.8],row([-60,1.2],'The Christmas Shop',3)],
  [[-58.5,17.7],[-48.4,17.2],[-47.2,20.4],[-43.3,20.2]]);
 mass(330873702,20.676,2,[[-60,1.2],[[-83.7,2.2],[['BELL & HART',0,1],['Rose & Co.',5]]]],
  [[-79.3,37.5],[-62.2,38.2],[-43.6,36],[-47.2,20.4],[-48.4,17.2],[-58.5,17.7]]);
 mass(45405644,23.766,4,[[-157.5,-21],row([-113.8,-22.15],'OXFORD HOUSE',2,0),
  [[-65.6,-23.4],[['OXFORD HOUSE',2,1],['Christmas at No. 12',3],['BELL & HART',0,1]]],row([-61,-28],'Gifts',2,0)],
  [[-94,-127.6],[-172.5,-119.6],[-163.8,-27.9]]);
 mass(45405645,28.16,4,[[-260.5,-16.5],[[-177.4,-18.1],[['JOHN LEWIS & PARTNERS',2],['Gifts for everyone',3],['JOHN LEWIS & PARTNERS',2,1]]]],
  [[-184.4,-115.7],[-266.7,-108.3]]);
 // Remaining shopfronts use the full surveyed rings, retaining the alleys.
 const other=[
  [291333393,20.28,2,[-16.4,48.8],[-18.4,27.7],'ONITSUKA',1],
  [48180830,21.91,2,[8.6,28.4],[9.6,59.3],'REGENT STREET',4],
  [330873696,15.05,1,[-83.7,2.2],[-93.3,3.2],'SWEET W1',3],
  [291293260,20.91,2,[-93.3,3.2],[-105.9,4.2],'REGENT HALL',4],
  [330873698,16.531,3,[-105.9,4.2],[-114.3,4.7],'FOOT LOCKER',1],
  [330873693,17.41,2,[-114.3,4.7],[-123.7,5],'SAMSONITE',1],
  [587849716,18.58,1,[-123.7,5],[-139.8,5.5],'OXFORD OPTICS',4],
  [587851048,20.98,2,[-139.8,5.5],[-157.8,6.2],'CAROLS',3],
  [291263231,22.9,2,[-173.7,5.9],[-187.4,6.7],'HANOVER',0],
  [588205120,21.99,3,[-187.4,6.7],[-199.6,7.2],'JUNO',1],
  [588205121,24.9,0,[-199.6,7.2],[-209.2,8.1],'The Goldsmith',5],
  [588205122,20.41,3,[-209.2,8.1],[-230.3,9.9],'JACK & JONES',1],
  [588205119,17.33,1,[-230.3,9.9],[-240.8,10.4],'NOËL',2],
  [588205124,19.42,3,[-240.8,10.4],[-264.6,11.1],'UNIQLO',1]
 ];
 for(let [id,h,m,a,b,n,k] of other){
  const ring=data.buildings.find(q=>q[0]===id)?.[3];if(!ring)continue;
  const closest=([u,v])=>ring.reduce((i,[x,z],j)=>hypot(x-u,z-v)<hypot(ring[i][0]-u,ring[i][1]-v)?j:i,0);
  let start=closest(a),end=closest(b);if(start===end)continue;
  const d=(start-end+ring.length)%ring.length<ring.length*.5?-1:1,back=[];
  for(let i=(end+d+ring.length)%ring.length;i!==start;i=(i+d+ring.length)%ring.length)back.push(ring[i]);
  mass(id,h,m,[a,row(b,n,k,0)],back);
 }
}
// Surveyed street set-backs, line of the former bus lanes and the southern
// kerb. Oxford Street is rotated, but is not actually straight or parallel.
const widths=[
 //  x,  north facade,  centre,   south facade, road half-width
 [-310,-15.8,-3.2,12,4.55],[-260,-16.56,-3.9,11,4.55],[-212,-17.42,-5.46,8.4,4.6],
 [-177,-18.27,-6.15,6.5,4.71],[-157,-21.01,-6.91,5.9,4.82],[-118,-22.0,-9.36,4.82,4.94],
 [-88,-22.76,-10.42,2.8,4.86],[-63,-23.41,-10.97,1.35,4.74],[-45,-23.65,-10.81,.8,4.74],
 [-30,-23.39,-10.16,.71,4.89],[-6,-23,-9.89,.02,5.63],[20,-22.84,-10.69,-.53,4.84],
 [37,-24.46,-11.55,-1.47,4.636],[58,-25.44,-12.24,-.55,4.75],[78,-26.34,-13.89,-1.45,4.76],
 [94,-23.56,-15.2,-2.05,3.41],[115,-23.81,-15.29,-2.27,3.39],[121,-23.83,-14.45,-1.9,4.64],
 [150,-24,-13.23,-1.4,5.17],[192,-23,-12.16,-.63,5.32]
];
function street(x){
 const i=widths.findIndex(a=>a[0]>=x);if(i<1)return widths[i===0?0:widths.length-1];
 const A=widths[i-1],B=widths[i];return A.map((a,j)=>mix(a,B[j],(x-A[0])/(B[0]-A[0])));
}

// Across the street: spun wire stars with a luminous inner filigree and a
// three-dimensional rim. Light positions remain fixed; a travelling phase
// gives the lamps a delicate shimmer even in the wet-road reflection.
function illuminations(K){
 const {R,trim,lamps,spark,atlas,bulb}=K;
 const gold=0xffcb6b,moon=0xd6ebff;
 function wire(p,x,y,X,Y,v,size=.018,c=0x2d2b2c){
  const a=atan2(Y-y,X-x),dx=sin(a)*size/2,dy=cos(a)*size/2;
  trim.quad(p(x-dx,y+dy,v),p(x+dx,y-dy,v),p(X+dx,Y-dy,v),p(X-dx,Y+dy,v),c);
 }
 function star(p,u,y,v,w,cold,angle=0){
  const q=p.sub(u,v,angle);
  const col=cold?moon:gold;
  const z=w*.025;
  spark.card(q,0,y,z,w,w,cold?atlas.star1:atlas.star0,white,2.12);
  // Two parallel hoops, with ties down their edges so that the sculpture
  // does not disappear when seen from directly beneath the cable.
  if(w>1.03){
   spark.card(q,0,y,-z,w,w,cold?atlas.star1:atlas.star0,white,.74);
   function corner(j,d){let a=j*PI/5,r=w*(j%2?.207:.466);return q(sin(a)*r,y+cos(a)*r-w*.017,d)}
   for(let j=0;j<10;j++){
    lamps.quad(corner(j,-z),corner(j,z),corner(j+1,z),corner(j+1,-z),col,null,1.69);
    if(j%2===0)bulb(corner(j,z),.342*w,col,2.681);
    if(w>2)for(let m=1;m<=4;m++){
     const t=m/5,A=corner(j,z),B=corner(j+1,z);bulb(A.map((e,k)=>mix(e,B[k],t)),w*.095,col,2.74);
    }
   }
  }
  bulb(q(0,y,z),.51*w,col,2.82);
  spark.card(q,0,y,0,w*1.4,w*1.4,atlas.spill,col,.082);
 }
 function curtain(p,w,index,grand=false){
  const count=grand?14:8,mid=grand?14.96:11.86+sin(index*2.3)*.52;
  const upper=u=>mid+(u*2/w)**2*(grand?3.2:1.68);
  const lower=u=>upper(u)-1.36-.691*cos(u*.535+index);
  const half=w*.5;
  for(let j=0;j<24;j++){
   let l=mix(-half,half,j/24),r=l+w/24;
   wire(p,l,upper(l),r,upper(r),0,.032);wire(p,l,lower(l),r,lower(r),0,.017);
  }
  for(let j=0;j<=count*8;j++){
   let u=w*(j/(count*8)-.5),h=upper(u),l=lower(u),v=0;
   if(j===0||j===count*8){trim.box(p,u,h,0,.41,.38,.291,ink);continue}
   bulb(p(u,h,v),.282,gold,2.36);
   bulb(p(u,l,v),.377,index%3?moon:gold,2.21);
   if(j%8===0){
    const central=j===count*4,big=j%16===0;
    const width=(central?3.751:big?2.176+R()*.47:1.051+.55*R())*(grand?1.26:1);
    let center=h-(central?3.63:big?2.72+R()*.86:1.38+R()*1.451);
    if(grand)center-=.89;
    wire(p,u,h,u,center+width*.4,v,.027);
    for(let y=h-.17;y>center+width*.434;y-=.178)bulb(p(u,y,v),.224,gold,1.68);
    star(p,u,center,v,width,!central&&(j/8+index)%3===0,(R()-.5)*.469);
   }else if(j%2){
    let y=h-.76-R()*(grand?3.83:2.64);
    wire(p,u,h,u,y,v,.013);
    for(let a=h-.237;a>y;a-=.218)if(R()<.83)bulb(p(u,a,v),.179+.138*R(),j%3?gold:moon,1.96);
    if(R()>.66)star(p,u,y-.11,0,.44+.38*R(),j%3===0,.117);
    else bulb(p(u,y,v),.412,moon,3.34);
   }
  }
 }
 for(let [i,x] of [-287,-268,-251,-235,-219,-201,-184,-156,-141,-125,-109,-93,-78,-65.9,-46.64,-29.58,21.4,35.26,56.76,67.41,77.928,98,116,135,155,176].entries()){
  const [,a,,b]=street(x);curtain(frame(x,(a+b)/2,PI/2+.04*sin(i*17)),b-a+.39,i);
 }
 // Diagonal anchor points on the actual four quadrants leave the scramble
 // crossing open yet give it a single very large centrepiece from either end.
 curtain(frame(-4.95,-11.1,.9214),52.22,9,true);
 for(let [j,z] of [-61.76,-39.61,17.76,38.11].entries()){
  const p=frame(-4.7,z),w=26.98;
  // Regent Street: flared wings of pearl light running out from a central star.
  const wing=(u,t)=>9.18+3.8*(1-Math.exp(-u*.34))+sin(u*.524)*(1.71-t*.37)-t*(.29+2.26*sin(u*PI/13));
  for(let s of [-1,1]){
   for(let v=0;v<6;v++)for(let i=0;i<76;i++){
    const u=.275+i*.172,y=wing(u,v/5),x=s*u;
    if(v===0||v===5)wire(p,x,y,x+s*.177,wing(u+.177,v/5),0);
    bulb(p(x,y,sin(u*.432)*.22*v),v%2?.258:.414,v%3?gold:moon,1.75+R());
   }
   wire(p,0,14.862,s*w/2,15.25,0,.019);
  }
  wire(p,0,10.39,0,14.862,0);star(p,0,9.61,0,2.77,j%2===1);
 }
}
function streetwork(K,data){
 const {trim,iron,road,lamps,paint,signs,spark,glass,atlas,label,bulb,spill,barrier,blockers}=K;
 const {roundel}=studio(K),district=new District(data);
 // The survey records the new pedestrian scheme. For a Christmas with the
 // Oxford Street buses running, lay a flush, temporary raised carriageway on
 // the same alignment. Keep the surrounding surveyed kerbs and Regent Street.
 const flush=district.ground(-68,-11)===0;
 const ground=(x,z)=>{
  const [,,c,,r]=street(x);return flush&&x>=-310&&x<=94&&Math.abs(z-c)<r?.009:district.ground(x,z);
 };
 const surface=flush?.009:-.134;
 const marking=(a,b,w,c,y=surface+.012)=>{
  const u=b[0]-a[0],v=b[1]-a[1],q=frame(a[0]+u*.5,a[1]+v*.5,atan2(v,u));
  trim.flat(q,0,y,0,hypot(u,v),w,c);
 };
 const kerbPoint=(x,s,off)=>{const [,,c,,r]=street(x);return [x,c+s*(r+off)]};
 for(let i=1;i<widths.length;i++){
  let [x,,c,,r]=widths[i-1],[X,,C,,R]=widths[i];if(X>94)break;
  if(flush)road.quad([x,surface,c+r],[X,surface,C+R],[X,surface,C-R],[x,surface,c-r]);
  if(x>=-30&&X<=20)continue;
  for(let s of [-1,1]){
   for(let [off,w,col] of [[.108,.216,0xbfb6ab],[-.076,.131,0x373636],[-.228,.08,0xd4a123],[-.399,.08,0xd4a123]]){
    marking(kerbPoint(x,s,off),kerbPoint(X,s,off),w,col,off>0?.014:surface+.009);
   }
   for(let j=x+.596;j<X;j+=1.347)marking(kerbPoint(j,s,.021),kerbPoint(j,s,.216),.022,lead,.017);
  }
 }
 for(let x=-302;x<86;x+=6.21)if(x< -33||x>20)marking([x,street(x)[2]],[x+2.031,street(x+2.031)[2]],.128,0xb5b0a3);
 // Enameled road markings, dots on the scramble, tacky brass studs.
 for(let [x,z,s] of [[-20.44,-10.1,-1],[8.17,-10.18,1]]){
  const p=frame(x,z,s>0?0:PI);
  trim.flat(p,4.09,surface+.022,-2.19,.34,4.11,0xe0d9cd);
  for(let j=-5;j<=5;j++)for(let l of [-1,1])trim.flat(p,l*2.546,surface+.02,j*.844,.172,.148,0xe7d4af);
  for(let t of [-1,1]){
   const sign=p.sub(0,t*3.86,t>0?0:PI);
   signs.flat(sign,0,surface+.022,0,3.58,.528,0xffffff,label('LOOK RIGHT   →',6,'#ebdfcd'),.479);
  }
 }
 for(let s of [-1,1]){
  for(let j=0;j<27;j++){
   const x=-16.98+j*.842,z=-9.89+s*(x+5.92)*.838;
   for(let v of [-1,1]){
    let X=x+v*1.03,Z=z-v*s*1.26;
    trim.flat(world,X,ground(X,Z)+.014,Z,.125,.125,0xcbb584);
   }
  }
 }
 // Every exit has two railings, cap lamps, a blue station bar and an actual
 // street-facing double-sided roundel. The stairwell is a barred, dark cut-out
 // at grade: it is scenery, not an entrance to a below-ground level.
 function subway(x,z,a){
  const p=frame(x,z,a),w=2.243,d=4.65;
  barrier(p,0,0,w+.18,d+.14);
  K.shade(p,0,.009,0,5.891,9.358);
  lamps.flat(p,0,.031,0,w,d,0x050913);
  for(let j=0;j<12;j++)lamps.flat(p,0,.048,d/2-.16-j*.369,w-.19,.104,0xcbc7b8,null,.25*Math.exp(-j*.279));
  for(let s of [-1,1]){
   const x=s*w/2;
   trim.box(p,x,.208,0,.224,.437,d+.211,0xb5a89a);
   iron.box(p,x,.729,0,.08,.731,d,0x17202c);
   for(let y of [.446,1.026,1.164])iron.box(p,x,y,0,.088,.062,d+.168,ink);
   for(let j=0;j<19;j++)iron.box(p,x,.801,d*(j/18-.5),.117,.677,.058,0x263333);
   iron.rod(p(x*.78,.918,-d*.45),p(x*.78,.471,d*.44),.042,brass);
   for(let j of [-1,1]){
    const y=j===1?3.57:1.338,v=d*.5*j;
    iron.turn(p,x,0,v,.123,.097,y,8,ink);
    for(let b of [.187,1.13,y-.097])iron.turn(p,x,b,v,.147,.132,.122,8,0x37372b);
    lamps.turn(p,x,y,v,.116,.199,.207,9,0xffe0a6,1.631);
    iron.turn(p,x,y+.201,v,.231,.036,.104,9,ink);
    bulb(p(x,y+.09,v),1.019,0xffc562,2.49,.14);
   }
  }
  iron.box(p,0,.58,-d*.5,w,1.11,.137,0x152434);
  iron.box(p,0,3.407,d*.5,w,.066,.099,ink);
  lamps.box(p,0,2.497,d*.5,w,.463,.166,0x0a2058,.962);
  signs.card(p,0,2.496,d*.5+.091,w-.046,.379,label('Oxford Circus',5,'#ffffff'),white,1.384);
  signs.card(p,0,2.496,d*.5-.091,-w+.046,.379,label('Oxford Circus',5,'#ffffff'),white,1.384);
  roundel(p,0,3.696,d*.5+.039,1.982);
  spill(p,0,d*.43,4.9,5.27,0xffbf5d,.103);
 }
 subway(-18.57,-25.09,.777);subway(5.916,-25.37,-.814);
 subway(-19.53,2.715,2.396);subway(8.24,1.46,-2.295);
 function totem(x,z,a){
  const p=frame(x,z,a);iron.box(p,0,1.328,0,.858,2.669,.202,ink);
  for(let s of [-1,1])paint.card(p,0,1.612,s*.104,.794*s,2.042,atlas.way,white,.82);
  lamps.box(p,0,2.636,0,.85,.043,.213,0xffc30d,1.528);
  barrier(p,0,0,.883,.244);
 }
 totem(-25.9,-4.454,1.93);totem(15.41,-17.134,-1.137);totem(-149.99,-1.5,1.4);totem(42.474,-1.16,-1.44);
 const add=(x,z,r)=>blockers.push([x,z,r]);
 function signal(x,z,a,red){
  const p=frame(x,z,a);add(x,z,.143);
  iron.turn(p,0,-.12,0,.086,.062,4.36,8,ink);iron.turn(p,0,0,0,.154,.11,.641,8,0x191e24);
  iron.box(p,0,3.436,.142,.536,1.42,.262,ink);trim.card(p,0,3.428,.28,.5,1.411,null,0xdcd5c8);
  trim.card(p,0,3.428,.281,.429,1.318,null,ink);
  for(let i=0;i<3;i++){
   const y=3.839-i*.4,col=i===0?0xff1307:0x36ffd5,live=red?i===0:i===2;
   iron.box(p,0,y+.157,.384,.335,.033,.273,ink);
   for(let j=0;j<12;j++){
    const at=a=>p(.124*sin(a*TAU/12),y+.124*cos(a*TAU/12),.299),q=p(0,y,.299);
    lamps.quad(at(j+1),at(j),q,q,live?col:0x211e1c,null,live?2.69:.69);
   }
   if(live){bulb(p(0,y,.328),.975,col,2.7,0);spark.card(p,0,y,.332,1.56,1.56,atlas.spill,col,.193)}
  }
  const wait=p.sub(0,0,PI/2);iron.box(wait,0,1.144,.123,.217,.36,.149,0xf4b322);
  lamps.card(wait,0,1.204,.209,.165,.132,null,ink);bulb(wait(0,1.204,.223),.17,0xff6c12,1.17,0);
 }
 signal(-23.79,-16.176,PI/2,false);signal(13.36,-4.317,-PI/2,false);
 signal(-13.28,-24.97,PI,true);signal(1.56,4.76,0,true);
 function lamp(x,z,angle,banner=false){
  const p=frame(x,z,angle);add(x,z,.174);
  K.shade(p,0,.01,0,1.423,1.459);
  for(let [y,h,r,R] of [[0,.22,.234,.217],[.21,1.041,.177,.135],[1.22,.152,.178,.134],[1.35,6.39,.119,.062],[7.71,.17,.145,.118]])iron.turn(p,0,y,0,r,R,h,9,0x1c252a);
  for(let y of [.299,1.143,1.32,7.65])iron.turn(p,0,y,0,.17,.173,.038,8,brass);
  for(let s of [-1,1]){
   const x=s*.79;
   iron.rod(p(0,7.624,0),p(x,7.423,0),.066,ink);
   iron.rod(p(x,7.37,0),p(x,7.563,0),.051,ink);
   iron.turn(p,x,7.154,0,.388,.096,.26,9,ink);iron.turn(p,x,7.082,0,.419,.398,.101,9,0x363b40);
   lamps.turn(p,x,6.957,0,.103,.333,.132,9,0xffedcf,2.43);
   bulb(p(x,7,0),2.664,0xffcc7d,3.64,.017);
   spark.card(p,x,6.974,0,2.62,2.62,atlas.spill,0xffbf6a,.21);
  }
  if(banner){
   const u=z< -12?-1:1;
   for(let y of [3.36,6.35])iron.box(p,1.098*u,y,0,2.353,.068,.066,ink);
   for(let s of [-1,1])paint.card(p,1.147*u,4.853,.024*s,1.956*s,2.891,atlas.banner,white,1.11);
   for(let y of [3.36,6.35])bulb(p(2.218*u,y,0),.39,0xffc645,2.21);
  }else{
   const q=p.sub(0,.17,PI/2);
   paint.card(q,0,5.42,.213,1.511,1.636,atlas.wreath,white,1.07);
   for(let i=0;i<18;i++)bulb(q(.589*cos(i*.35),5.44+.63*sin(i*.35),.269),.213,0xffbb36,2.19);
  }
  spill(p,0,0,10.4,8.13,0xffad4a,.102);
 }
 for(let x of [-239,-211,-184,-153,-127,-101,-74,-48,-31,24,48,73,98])for(let s of [-1,1]){
  if(s===1&&x===-31)continue;
  const t=x-(s<0?4.1:0);
  lamp(...kerbPoint(t,s,.624),PI/2,[-31,-48,-101,-153,-211,24,73].includes(x));
 }
 for(let [x,z] of [[-13.33,-42],[1.21,-40],[-13.65,16],[1.23,22],[-13.55,39],[1,49]])lamp(x,z,0);
 function phone(x,z,a){
  const p=frame(x,z,a),red=0xc41221;
  barrier(p,0,0,.944,.941);
  lamps.box(p,0,1.157,0,.882,2.32,.883,0x381f1c,.79);
  lamps.box(p,0,.167,0,1.017,.332,1.015,red,.73);
  lamps.box(p,0,2.217,0,1.048,.34,1.041,red,.86);
  for(let i=0;i<4;i++){
   const q=p.sub(0,0,i*PI/2);
   lamps.box(q,.456,1.157,.462,.102,2.32,.094,red,.79);
   lamps.card(q,0,1.179,.454,.84,1.766,null,0xfaa84f,.281);
   for(let t of [-1,1])lamps.card(q,t*.269,1.179,.463,.041,1.768,null,red,.744);
   for(let j=0;j<9;j++)lamps.card(q,0,.336+j*.209,.464,.881,.038,null,red,.751);
   lamps.card(q,0,2.232,.527,.817,.179,null,0xfff6d4,1.28);
   signs.card(q,0,2.226,.531,.798,.162,label('TELEPHONE',6,'#191810'));
   const top=q(0,2.688,0);lamps.quad(q(-.52,2.381,.52),q(.52,2.381,.52),top,top,red,null,.614);
  }
 }
 phone(52.05,-22.476,.086);phone(53.53,-22.576,.086);
 function bench(x,z,a){
  const p=frame(x,z,a);barrier(p,0,0,2.67,.693);
  for(let s of [-1,1])iron.box(p,s*.946,.218,0,.131,.431,.57,ink);
  for(let j=-2;j<3;j++)trim.box(p,0,.468,j*.131,2.62,.093,.107,0x99724b);
 }
 bench(-88.81,-4.526,PI);bench(-74,-16.863,0);bench(-144.31,-1.012,PI);bench(-126.4,-15.647,0);
 for(let [x,z] of [[-27.2,-16.614],[15.25,-4.406],[-53.08,-4.817],[-87,-16.35],[71.68,-6.495],[34.32,-17.55],[-151,-13.79],[-182,-.31]]){
  iron.turn(world,x,0,z,.292,.371,.974,10,ink);trim.turn(world,x,.974,z,.368,0,.139,10,ink);
  for(let y of [.14,.814,.91])lamps.turn(world,x,y,z,.366,.367,.026,10,brass,.735);
  add(x,z,.382);
 }
 return ground;
}
// Shopping lanes do not cross the bus corridor. At the Circus, desire lines
// bend around both the street stairwells and the queues of window shoppers.
function movement(){
 const paths=[];
 const walk=(count,spread,...points)=>paths.push({points,count,spread});
 const wait=(count,yaw,...points)=>paths.push({points,count,spread:0,still:true,yaw});
 walk(35,.666,[-87,-1.1],[-56,-1.72],[-30,-1.94],[-19,-2.6],[-3,-2.748],[10,-2.53],[21,-2.611],[37,-3.76],[54,-3.45],[89,-4.94]);
 walk(31,.69,[-98,-18.993],[-62,-19.948],[-42,-20.18],[-24,-20.371],[-12,-19.3],[5,-19.48],[21,-20.21],[42,-21.3],[55,-20.44],[77,-22.73]);
 walk(16,.471,[-81,-3.411],[-49,-3.564],[-31,-3.42],[-27,-2.66],[-21,-3.43],[-10,-3.74],[7,-3.81]);
 walk(15,.421,[-74,-18.389],[-38,-18.027],[-17,-17.69],[2,-17.599],[19,-18.462],[43,-19.25]);
 walk(10,.54,[-15.49,-47],[-14.73,-29],[-14.58,-22],[-17.3,-19.43],[-35,-19.3]);
 walk(11,.57,[-15.078,28],[-15.54,11],[-15.37,1],[-13.8,-1.89],[6.7,-2.5]);
 walk(10,.652,[3.42,26],[3.48,8],[3.82,.846],[1.84,-2.52],[-8,-2.81]);
 walk(10,.593,[3.81,-48],[2.3,-30],[1.92,-21.974],[4,-19.46],[24,-19.687]);
 walk(8,.496,[47.77,15],[45.71,5],[44.29,-3.9],[25,-3.453]);
 walk(13,.63,[-218,-12.33],[-180,-14.4],[-153,-16.793],[-119,-18.94],[-85,-20.17]);
 walk(13,.69,[-218,4.918],[-186,3.276],[-148,1.346],[-108,.49],[-83,-1.18]);
 wait(3,PI,[-58.39,.005],[-54.17,-.178]);wait(2,PI,[-51.3,-.289],[-46.66,-.31]);wait(5,PI,[-41.21,-.121],[-30,-.569]);
 wait(5,0,[-39,-22.02],[-27.72,-21.944]);wait(5,0,[22,-21.91],[37,-23.16]);
 wait(5,PI,[23,-1.582],[35.52,-2.778]);wait(5,0,[-79,-21.75],[-67,-21.995]);
 wait(4,PI,[67,-2.432],[72.21,-2.6]);wait(4,0,[60,-24],[71,-24.682]);
 const lane=s=>widths.map(([x,,z,,w])=>[x,z+s*(x<121?w*.511:x===121?3.4:w*.68)]);
 const traffic=[
  {points:lane(-1),count:12,speed:5.71,fleet:['cab','bus','cab','bike','bus','car']},
  {points:lane(1).reverse(),count:12,speed:5.239,fleet:['bus','cab','bike','cab','bus','car']}
 ];
 return {paths,traffic};
}
export function buildWalk(scene,ctx,data){
 const K=workshop(scene,ctx);
 architecture(K,data);illuminations(K);
 const ground=streetwork(K,data);K.finish();
 const views=[
  {name:'Under the stars',x:-39.396,z:-3.141,yaw:1.291,pitch:.22},
  {name:'Oxford Circus',x:-22.691,z:-2.7,yaw:2.229,pitch:.209},
  {name:'The Underground',x:39.24,z:-5.86,yaw:-1.437,pitch:.233},
  {name:'Christmas windows',x:-61.38,z:-3.29,yaw:2.021,pitch:.139},
  {name:'The department store',x:-234.95,z:4.824,yaw:1.056,pitch:.246}
 ];
 const route=[[-234.95,4.824],[-180,2.7],[-153,1.64],[-113,.31],[-83,-1.09],[-61.38,-3.29],[-55,-2.433],[-39.396,-3.141],[-30,-2.999],[-22.691,-2.7],[-14.381,-2.711],[1,-2.81],[11,-2.491],[21,-2.813],[39.24,-5.86],[43,-4.84],[69,-4.27],[80,-4.621]];
 const trees=data.trees.filter(([x,z])=>Math.abs(z+10)>17||x>108||x< -260);
 return {views,route,bounds:[-246,-57,104,33],trees,ground,...movement(),
  blocks:K.blocks,blockers:K.blockers,omit:K.omit,update:K.update,
  postcard:{name:'The Oxford Street star',at:[-29.58,8.17,-11.34],range:96}};
}
