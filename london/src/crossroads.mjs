// Four street elevations for the compressed city. The station proportions, ironwork
// and signwriting are adapted from kings.mjs; Oxford's wire stars revisit oxford.mjs.
// Everything is made locally. In particular the moving screens are NOT video textures:
// one static sheet of original artwork and a time uniform serve both junctions.
import * as T from 'three';
import {LitMatte} from './pbr.mjs';

const { PI, cos, sin, sqrt, abs, max, min, floor, hypot } = Math;
const tau=2*PI, half=PI/2, white=0xffffff, ink=0x17202c, iron=0x35414b, brass=0xc4985a,
  cream=0xe5d4b4, stone=0xbfae92, stock=0xc9aa83, slate=0x384b58, zinc=0x899398;
const tint=(c,k)=>new T.Color(c).multiplyScalar(k);
const unit=[0,0,1,1];
function paper(w,h){
 const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
 const c=sheet.getContext('2d');
 const rect=(col,x,y,w,h,r=0)=>{c.fillStyle=col;if(!r)c.fillRect(x,y,w,h);else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}};
 function shape(fill,line,width=1){
  if(fill){c.fillStyle=fill;c.fill()}
  if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
 }
 function oval(x,y,r,s,col,line,l){c.beginPath();c.ellipse(x,y,r,s,0,0,tau);shape(col,line,l)}
 const dot=(x,y,r,col,line,l)=>oval(x,y,r,r,col,line,l);
 function path(col,pts,line,l){c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);if(col)c.closePath();shape(col,line,l)}
 const stroke=(col,l,...pts)=>path(null,pts,col,l);
 function text(t,x,y,size,width,col='#fff8e2',font='bold @px Arial, sans-serif',align='center',line,l){
  c.textAlign=align;c.textBaseline='middle';c.font=font.replace('@',size);
  if(line){c.strokeStyle=line;c.lineWidth=l;c.strokeText(t,x,y,width)}
  if(col){c.fillStyle=col;c.fillText(t,x,y,width)}
 }
 function grad(x,y,u,v,...stops){const g=c.createLinearGradient(x,y,u,v);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g}
 function halo(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');dot(x,y,r,g)}
 function local(x,y,a,draw){c.save();c.translate(x,y);c.rotate(a);draw();c.restore()}
 const texture=new T.CanvasTexture(sheet);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 return {c,rect,shape,oval,dot,path,stroke,text,grad,halo,local,texture};
}
const serif='bold @px Georgia,serif', italic='italic bold @px Georgia,serif', mono='bold @px monospace';
function rail(p,x,y,s,col){
 p.local(x,y,0,()=>{p.c.scale(s/100,s/100);p.rect(col,-77,-25,154,12);p.rect(col,-77,13,154,12);
  p.stroke(col,12,[-19,-51],[40,-19],[-40,19],[19,51])});
}

// A separate, small live strip. Only repainted when a minute changes near the station.
function schedules(){
 const p=paper(1024,256),{rect,text,texture}=p;
 const pad=i=>String(i).padStart(2,'0');let last=-1;
 function set(clock){
  const now=floor(clock/60);if(now===last)return;last=now;
  for(const side of [0,1]){
   const x=side*512;
   rect('#090f16',x,0,512,256);rect(side?'#08635d':'#114284',x,1,511,40);rail(p,x+31,21,24,'white');
   text(side?'Arrivals':'Departures',x+65,22,29,230,'white',undefined,'left');text('King’s Cross',x+494,22,23,180,'white',undefined,'right');
   const names=side?['Lincoln','Edinburgh','Leeds','Newcastle','York','Stevenage']:['Cambridge','York','Edinburgh','Leeds','Newcastle','King’s Lynn'];
   for(let i=-1;i<names.length;i++){
    let m=(now+[3,7,12,16,21,30][i]+1440-6*side)%1440;
    const fields=i<0?['Time',side?'From':'Destination','Plat.','Expected']:
     [pad(floor(m/60))+':'+pad(m%60),names[i],side?[4,1,0,8,9,3][i]:[11,6,2,5,'–','–'][i],i<2?(side?'Arriving':'Boarding'):'On time'];
    const y=85+i*30;if(i%2===0)rect('#192534',x+2,y-15,508,29);
    fields.forEach((t,j)=>text(t,x+[13,113,309,379][j],y,i<0?17:22,[90,191,63,126][j],i<0?'#b7d7fd':j!==3?'#ffbc4c':i<2?'#86f8a9':'#fffdf4',mono,'left'));
   }
  }
  texture.needsUpdate=true;
 }
 set(18*3600+7*60);return {texture,set};
}

function shopPaper(random){
 const p=paper(2048,2048),{c,rect,oval,dot,path,stroke,text,grad,halo,local,texture}=p;
 const list=[],tiles={};const tile=(id,w,h,draw)=>list.push({id,w,h,draw});
 for(let i=0;i<2;i++)tile('dial'+i,320,320,()=>{
  const fg=i?'#ffdc83':'#111d29';dot(160,160,159,i?'#142338':'#fff1cc',fg,3);
  for(const r of [150,135,96,89])dot(160,160,r,null,fg,r===135?3:1.6);
  for(let j=0;j<60;j++)local(160,160,j*tau/60,()=>{
   rect(fg,j%5?-1:-3,-150,j%5?2:6,j%5?9:15);
   if(!(j%5))text(['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'][j/5],0,-114,39,56,fg,serif);
  });dot(160,160,9,fg);dot(160,160,5,'#b99158');
 });
 tile('roundel',300,250,()=>{dot(150,125,123,'#ed1027');dot(150,125,90,'#fcf9ee');rect('#101e61',1,95,298,60);text('UNDERGROUND',150,128,35,277,'white')});
 tile('double',230,195,()=>{rect('#e32021',0,0,230,195);rail(p,115,97,125,'white')});
 tile('cross',920,118,()=>{rect('#101924',0,0,920,118);rail(p,91,58,84,'#fc3829');text('King’s Cross',193,65,103,697,'#fffdf4',undefined,'left')});
 tile('plaque',200,292,()=>{
  rect('#ab8e50',0,0,200,292);rect('#292933',6,6,188,280);text('1852',100,44,48,177,'#ffe79d',serif);
  ['KING’S CROSS','STATION','•','Lewis Cubitt','Architect','Great Northern','Railway'].forEach((s,i)=>text(s,100,98+26*i,18,175,'#ffe9a9',serif));
 });
 for(const [id,s,bg,fg,font] of [
  ['train','↑  Departures     0 – 11','#153f78'],['arrive','Way out  ↑   Euston Road','#142138','#ffe433'],
  ['tube','King’s Cross St Pancras   ↓','#0f2765'],['west','←   St Pancras International','#0d293e'],['tickets','Tickets     •     Information','#13366b'],
  ['book','P A P E R   &   P I N E','#143851','#ffde9a',serif],['roast','PLATFORM  ROASTERY','#183d37'],['flower','The  Violet  Hour','#512640','#ffdaa7',italic],
  ['record','◉   GROOVE   INDEX','#101727','#89fff0'],['bakery','LITTLE   SUN   BAKERY','#862f2a','#ffe6b5',serif],['cafe','M A R B L E   C A F É','#1d3136','#ffdb90',serif],
  ['pic','PICCADILLY   CIRCUS    W1','#fffaf0','#181821'],['old','OLD   STREET    EC1','#f2efe6','#162539'],['oldTube','Old Street    ↓','#0d245e'],
  ['store','NIGHT   OWL   •   OPEN  24H','#212030','#fff2c5'],['arcade','✦   THE   ARCADE   ✦','#65222d','#ffd886',serif],['midland','M I D L A N D    G R A N D','#331c2a','#fcd392',serif],
  ['line','Northern line       •       Trains','#101e51']
 ])tile(id,464,64,()=>{rect(bg,0,0,464,64);text(s,232,34,40,440,fg,font)});
 tile('sash',126,211,()=>{
  rect(grad(0,0,43,211,'#2c3b50','#839bac','#3e4852','#202735'),0,0,126,211);
  rect('#241c1b88',0,0,126,19);rect('#b8bbb855',0,117,126,11);
  for(let x of [0,60,120])rect('#dfd8c7',x,0,6,211);for(let y of [0,49,101,156,205])rect('#e4d5b9',0,y,126,6);
 });
 tile('gothic',190,340,()=>{
  function arch(x,y,w,h,bg,col,l){let b=y-h+w*1.48;c.beginPath();c.moveTo(x-w,y);c.lineTo(x-w,b);c.quadraticCurveTo(x-w,b-w*.78,x,y-h);c.quadraticCurveTo(x+w,b-w*.78,x+w,b);c.lineTo(x+w,y);c.closePath();p.shape(bg,col,l)}
  arch(95,337,89,327,'#442e2d','#d39867',11);arch(95,336,80,310,'#2c2430','#ffd099',5);
  for(let x of [59,131]){
   arch(x,334,32,230,grad(x,118,x,334,'#192536','#6c7b85','#2b2c34'),'#ebc49a',6);
   for(let i=0;i<5;i++)rect('#ddc3a5',x-32,159+i*35,64,3);rect('#ceae8d',x-2,149,4,185);
  }
  dot(95,88,29,'#221927','#e6b989',5);for(let i=0;i<4;i++)dot(95+12*cos(i*half),88+12*sin(i*half),10,'#455969','#f1c898',3);
  rect('#e7b57e',0,330,190,10);
 });
 // The glass doors are closed; converging roof bays and platform lights sit behind the transom.
 tile('shed',512,414,()=>{
  rect(grad(0,0,0,414,'#13233a','#4d6070','#a89b84','#263244'),0,0,512,414);
  const centre=263;
  for(let i=14;i>=0;i--){let t=1/(i*.22+1),a=256-270*t,b=256+270*t,y=centre-182*t;
   stroke('#262c33',t*13,[a,centre+39*t],[a,y],[256,y-105*t],[b,y],[b,centre+39*t]);
   for(let s of [-1,1]){let x=256+s*201*t;rect('#ffe3a4',x-27*t,y-8*t,54*t,8*t);halo(x,y,48*t,'#ffbe6144')}
  }
  for(let i=-4;i<=4;i++)stroke('#564947',3,[256,centre],[256+i*135,414]);
  for(let s of [-1,1]){
   path('#d4c7ab',[[256+90*s,233],[256+274*s,159],[256+274*s,354],[256+90*s,287]]);
   path('#27303a',[[256+90*s,248],[256+274*s,218],[256+274*s,291],[256+90*s,269]]);
   for(let j=0;j<6;j++)rect('#ffc976',256+s*(115+27*j)-9,248-3*j,18,14+5*j);
  }
  rect('#111e2b',135,96,242,93);for(let j=0;j<6;j++)for(let i=0;i<5;i++)rect('#ffc566',142+46*i,107+j*13,16+28*random(),4);
  for(let j=0;j<18;j++){let x=40+random()*432,y=247+random()*40,h=20+random()*42;dot(x,y-h,h*.14,'#242027');rect('#272331',x-h*.19,y-h*.89,h*.38,h*.84,6)}
  for(let x of [71,193,315,437]){rect('#39414a',x-12,269,24,91,5);rect('#86f4ac',x-6,279,12,8);rect('#bbbac4',x-12,269,5,91)}
  rect('#20406044',0,0,512,414);
 });
 // Display windows are lit dioramas, each with a different trade and pendant lights.
 for(const id of ['roastery','records','florist','loaves','books','hall'])tile(id,368,342,()=>{
  const blue=id==='records'||id==='hall';
  rect(grad(0,0,0,342,'#171921',blue?'#49607a':'#996044',blue?'#1d253d':'#4d2c23','#1e1824'),0,0,368,342);
  for(let i=0;i<17;i++)rect('#1b131c44',i*23,24,2,267);
  if(id==='records'||id==='books'||id==='loaves'){
   for(let i=0;i<3;i++){
    const y=131+71*i;rect('#312128',0,y-67,368,72);rect('#d4a068',0,y,368,6);
    if(id==='records')for(let j=0;j<5;j++){
     let x=10+71*j;rect(['#b23359','#ceae67','#3c7985','#a76657','#866d9f'][(j+2*i)%5],x,y-60,60,60);
     dot(x+30,y-30,26,'#100f22');dot(x+30,y-30,20,null,'#373748',2);dot(x+30,y-30,10,j%2?'#e68f4e':'#ecbad1');dot(x+30,y-30,2,'black');
    }
    if(id==='books')for(let j=0;j<22;j++){
     let h=29+random()*32,x=4+j*16.5;rect(['#d6a33d','#eec18a','#34776c','#c94228','#405972'][floor(random()*5)],x,y-h,15,h);
     rect('#ffdb9e',x+2,y-h+4,11,2);rect('#ffda93',x+2,y-h+8,11,2);dot(x+7,y-10,4,'#32212c66');
    }
    if(id==='loaves')for(let j=0;j<7;j++){
     let x=27+53*j;for(let k=0;k<2;k++){oval(x,y-15-k*25,24,13,'#bf6227');oval(x,y-18-k*25,21,10,'#f3ab51');for(let a=-1;a<=1;a++)stroke('#ffe194',3,[x+a*9-4,y-15-k*25],[x+a*9+2,y-25-k*25])}
    }
   }
  }else if(id==='florist'){
   for(let j=0;j<290;j++)local(366*random(),85+random()*159,random()*2-1,()=>path(['#152e29','#245145','#4e772c','#899746'][j%4],[[0,-33],[8,0],[0,30],[-8,0]]));
   for(let i=0;i<8;i++){
    let x=i*48+14,y=125+random()*70;path('#bc8558',[[x-23,y],[x+23,y],[x+12,242],[x-12,242]]);
    for(let k=0;k<40;k++){let a=random()*tau,r=random()*28;dot(x+cos(a)*r,y+sin(a)*r,4+random()*4,['#ff5063','#fff7c9','#ffb52b','#cf7eb6'][i%4])}
   }
  }else if(id==='roastery'){
   for(let i=0;i<2;i++){
    let x=12+180*i;rect('#b17647',x,56,165,95);rect('#182e2a',x+4,60,157,87);
    text(i?'THE BLEND':'SPECIALS',x+82,79,17,132,'#f8d790',serif);
    for(let j=0;j<4;j++){rect('#ceb694',x+19,95+j*11,54+random()*26,3);rect('#ceb694',x+129,95+j*11,18,3)}
   }
   rect('#39282d',10,165,177,75);rect('#a7412a',11,164,176,36,8);
   for(let j=0;j<3;j++){let x=27+j*55;dot(x+14,186,9,'#252230','#d6af7e',3);rect('#ffe0b6',x,216,27,14,5)}
   for(let j=0;j<5;j++)for(let k=0;k<4+j%3;k++)rect(k%2?'#f4c476':'#6f4431',208+j*29,226-k*12,26,11);
  }else{
   for(let s of [-1,1]){
    path('#c5c7c8',[[184+s*184,56],[184+s*64,134],[184+s*64,222],[184+s*184,342]]);
    path('#18285a',[[184+s*184,123],[184+s*64,153],[184+s*64,175],[184+s*184,183]]);
    for(let i=0;i<8;i++)rect('#1e26385c',184+s*(66+1.9*i*i),115-i*i,3,108+3*i*i);
   }
   for(let j=0;j<13;j++)rect('#928f8d',120-j*4,215+.83*j*j,128+j*8,3+j*.38);
   rect('#162053',112,135,144,33);text('All lines  ↓',184,153,22,123);
  }
  if(id!=='hall'){
   const y=id==='roastery'||id==='florist'?238:281;
   rect('#311d20',0,y,368,342-y);rect('#dfa56d',0,y,368,6);for(let x=3;x<368;x+=20)rect('#653929',x,y+7,15,94);
  }
  for(let x of [40,183,328]){rect('#261e25',x,0,3,46);halo(x,52,72,blue?'#5ccfff77':'#ffd47b88');dot(x,51,10,blue?'#c8f6ff':'#fff6c5');path('#242127',[[x-24,50],[x-8,30],[x+8,30],[x+24,50]])}
  path('#afdbff19',[[0,0],[205,0],[49,342],[0,342]]);path('#fffbe914',[[218,0],[246,0],[94,342],[66,342]]);
 });
 tile('ticket',368,342,()=>{
  rect(grad(0,0,0,342,'#11243d','#658295','#1c2a38'),0,0,368,342);
  rect('#ffefd3',10,26,348,6);rect('#162957',0,45,368,44);text('Buy / collect tickets',184,69,26,311);
  for(let x of [13,190]){
   rect('#142848',x,123,163,224,9);rect('#657d91',x+6,129,151,215,9);
   rect('#182f46',x+18,141,128,92,6);rect('#164e98',x+25,147,114,80);text('Your journey',x+82,159,13,104);
   for(let j=0;j<3;j++){rect(j?'#d7eaee':'#ffe258',x+32,169+j*19,101,16);text(['Buy tickets','Collect tickets','Information'][j],x+82,178+j*19,11,82,'#15284b')}
   rect('#152335',x+17,241,76,13);rect('#9bea9b',x+30,245,51,4);rect('#172536',x+113,239,26,38,4);
   rect('#1d2b3a',x+22,285,119,32,7);rect('#ffdc65',x+34,299,92,4);
  }
 });
 tile('foyer',368,342,()=>{
  rect(grad(0,0,0,342,'#24161e','#a36438','#3e2132','#976442'),0,0,368,342);
  for(let j=0;j<9;j++)stroke('#edc48355',2,[184,199],[-218+101*j,342]);
  for(let x of [0,265]){
   rect('#47232b',x,0,103,261);for(let j=0;j<4;j++)rect('#9c6335',x+j*27,5,4,249);
   rect('#c5a269',x+8,88,87,117);rect('#4d2b33',x+13,93,77,107);oval(x+51,146,25,39,'#a66c46');
  }
  rect('#efd294',127,55,114,163);rect('#182637',132,60,104,152);rect('#d59553',109,166,150,64);rect('#321828',112,172,144,57);
  for(let x of [71,184,297]){rect('#40212a',x,0,3,37);halo(x,49,78,'#ffbc61ab');dot(x,49,15,'#ffecb3')}
  rect('#ecc575',16,257,343,7);rect('#ffc98f22',0,0,364,342);
 });
 tile('show',368,342,()=>{
  rect(grad(0,0,368,342,'#34102a','#961546','#170e2c'),0,0,368,342);
  for(let s of [-1,1])for(let i=0;i<7;i++){
   const x=184+s*(142+i*8);stroke('#e7774966',4,[x,0],[x+s*12,169],[x,342]);
  }
  for(let i=0;i<15;i++)for(let y of [24,309]){dot(16+i*24,y,5,'#ffec8a');halo(16+i*24,y,19,'#ffc34088')}
  dot(184,155,111,'#210f35','#ffb76a',6);dot(184,155,99,null,'#ff739a',3);
  for(let i=0;i<15;i++)local(184,155,i*tau/15,()=>dot(0,88,3,'#fff381'));
  text('✦',184,119,69,84,'#ffe076',serif);text('TONIGHT',184,174,31,148,'#fff0ce',serif);text('8 PM',184,204,22,110,'#ffae71');
  text('T I C K E T S',184,281,21,205,'#fff2ad');
 });
 // Supersampled cage of five-pointed wire stars; the side walls are real geometry.
 tile('star',384,384,()=>{
  halo(192,192,173,'#fff4e23a');
  for(let r of [172,161,148,135,115,91,78,62,51,32]){
   const pt=i=>[192+sin(i*PI/5)*r*(i%2?.44:1),192-cos(i*PI/5)*r*(i%2?.44:1)];
   for(let i=0;i<10;i++){
    const a=pt(i),b=pt(i+1);stroke('#ffffffad',2.1,a,b);
    for(let j=0;j<r/11;j++)dot(a[0]+(b[0]-a[0])*j*11/r,a[1]+(b[1]-a[1])*j*11/r,r>147?2.8:2,'#ffffff');
   }
  }
  halo(192,192,66,'#ffffff');dot(192,192,11,'white');
 });
 tile('flare',128,128,()=>{halo(64,64,62,'#ffffff2c');halo(64,64,38,'#ffffff72');halo(64,64,21,'#ffffffff');dot(64,64,9,'white');stroke('#ffffff85',1,[64,9],[64,119]);stroke('#ffffff85',1,[9,64],[119,64])});
 const rows=[];let end=0;
 for(const {id,w,h,draw} of list.sort((a,b)=>b.h-a.h)){
  let row=rows.find(r=>r.x+w+8<=2048);
  if(!row){row={x:0,y:end};rows.push(row);end+=h+8}
  if(end>2048)throw Error('Crossroads typesheet overflow');
  const x=row.x+4,y=row.y+4;row.x+=w+8;
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();draw();c.restore();
  tiles[id]=[(x+1)/2048,1-(y+h-1)/2048,(x+w-1)/2048,1-(y+1)/2048];
 }
 return {texture,tiles};
}

// Artwork designed for the *unrolled* LED ribbons. Coordinates below are in printer's
// pixels; keep the gutters in register with the sampling rectangles in screenInk.
function advertisements(random){
 const p=paper(2048,2048),{c,rect,oval,dot,path,stroke,text,grad,halo,local,texture}=p;
 const heavy='900 @px Arial Black, Arial, sans-serif',gold='#ffdd91',milk='#fff4cf';
 function plate(x,y,w,h,draw){
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();draw();c.restore();
 }
 function glitter(w,h,n){
  for(let i=0;i<n;i++){
   let x=random()*w,y=random()*h,r=random()**5*4+.5;dot(x,y,r,'#fff8e5aa');
   if(r>3.5){halo(x,y,26,'#ffebad60');stroke('#fffbca',1.5,[x-3*r,y],[x+3*r,y]);stroke('#fffdee',2,[x,y-5*r],[x,y+5*r])}
  }
 }
 function orange(x,y,r,a){
  local(x,y,a,()=>{
   dot(0,0,r,'#ff8124','#ffbb40',4);dot(0,0,.92*r,'#fff3b8');
   for(let j=0;j<10;j++)local(0,0,j*tau/10,()=>{
    c.beginPath();c.moveTo(.09*r,0);c.arc(0,0,.85*r,-.278,.278);c.closePath();p.shape(j%3?'#ffae1f':'#ff8321');
    for(let k=0;k<33;k++){
     let t=random()*.48-.24,d=r*(.21+random()*.58);stroke('#fff68c92',1+random()*3,[d*cos(t),d*sin(t)],[(d+r*.072)*cos(t),(d+r*.072)*sin(t)])
    }
   });
  });
 }
 function swoosh(col,w,x,y,a,b,d,e,f,g){c.beginPath();c.moveTo(x,y);c.bezierCurveTo(a,b,d,e,f,g);p.shape(null,col,w)}
 // Blood orange soda, screen printed script with a gilded keyline. A cold aluminium can
 // deliberately shares the incoming light direction with the painted citrus slices.
 plate(0,0,1024,512,()=>{
  rect(grad(0,0,440,512,'#990326','#fb1825','#ec0928','#960129'),0,0,1024,512);
  for(let i=0;i<38;i++)local(767,238,i*tau/38,()=>path('#ffdd5e18',[[0,0],[1200,-54],[1200,40]]));
  halo(772,215,366,'#ffcc4288');dot(780,241,203,'#ffc033');dot(780,241,189,'#ff7325',milk,5);
  for(let i=0;i<110;i++){let r=1+random()**3*16;dot(random()*1024,random()*512,r,'#ffdfac17','#ffefa966',1.7)}
  swoosh('#ffab38',50,-70,408,319,630,714,127,1087,428);swoosh(milk,17,-70,393,319,615,714,112,1087,413);
  swoosh('#ff7c24',7,-70,452,319,674,714,171,1087,472);
  orange(653,363,85,-.24);orange(956,281,93,.31);
  local(783,253,.202,()=>{
   const silver=grad(-97,0,97,0,'#5a4653','#efebe4','#a89684','#f9f9e6','#6b6574','#c1bac4');
   rect(silver,-86,-219,172,435,20);oval(0,-211,88,10,silver,'#eee6df',4);oval(0,210,80,9,silver);
   rect(grad(-101,0,100,0,'#6b0221','#dc0a1c','#ff3015','#fa0925','#84031b','#e7421b'),-99,-195,198,390,16);
   for(const y of [-174,163]){rect(gold,-99,y,198,5);rect('#fe732a',-99,y+9,198,3)}
   dot(0,11,81,'#ef2915',milk,4);text('Zestelle',0,-3,63,182,milk,italic);text('BLOOD ORANGE',0,43,15,126,milk,heavy);
   orange(23,118,36,.32);text('F I Z Z   •   3 3 0',0,-121,16,151,milk);
   rect(grad(-92,0,-16,0,'#ffffff00','#ffffff70','#ffffff00'),-92,-190,76,375);
   for(let j=0;j<170;j++){let x=random()*181-91,y=random()*368-184,r=.7+random()**3*5;dot(x,y,r,'#7c071745');dot(x+.2*r,y-.33*r,r*.54,'#fff2bf8f')}
  });
  orange(887,417,92,.37);
  local(327,222,-.146,()=>{
   text('✦   B L O O D    O R A N G E   ✦',0,-134,25,407,milk);
   text('Zestelle',0,13,207,571,'#9f0022',italic,'center','#91011a',11);text('Zestelle',0,0,207,571,milk,italic);
   swoosh(milk,9,-223,93,-52,40,84,75,258,87);text('S U N S H I N E    •    O N   I C E',13,130,24,433,milk);
  });
 });
 // The reverse of the centre sail: midnight perfume, crescents, gold-leaf irises.
 plate(1024,0,1024,512,()=>{
  rect(grad(0,0,960,512,'#050c28','#201551','#0b2f6a','#0a0928'),0,0,1024,512);glitter(1024,512,180);
  halo(694,218,426,'#5ad8fd83');dot(713,241,216,gold);dot(774,214,200,'#193572');
  for(let i=0;i<7;i++)dot(713,241,224+12*i,null,'#f8e5ad78',1.6);
  const petal=(x,y,r)=>{
   for(let i=0;i<6;i++)local(x,y,tau*i/6+.18,()=>{
    oval(0,r*.43,r*.247,r*.52,grad(0,0,0,r,'#60164b','#ac5287','#ffe1ac'),gold,2);
    for(let j=-2;j<=2;j++)swoosh('#f5e3babe',1,0,0,j*r*.17,r*.24,j*r*.1,r*.66,0,r*.91);
   });dot(x,y,.16*r,gold);
  };
  petal(934,315,143);petal(593,387,103);petal(935,88,62);
  local(759,303,0,()=>{
   const glass=grad(-110,0,110,0,'#18246b','#537dbb','#0b245b','#172965','#366c9b','#20235e');
   rect(glass,-66,-240,132,69,11);rect(gold,-43,-171,86,39,4);for(let i=0;i<8;i++)rect('#a2753c',-40,-168+4*i,80,1);
   rect(gold,-120,-138,240,283,43);rect(glass,-116,-134,232,275,42);
   rect('#13234c',-85,-71,170,146);rect(gold,-77,-65,154,134);rect('#080f2f',-75,-63,150,130);
   text('LUNÉVA',0,-7,32,131,milk,serif);text('P A R F U M',0,30,15,97,gold);
   rect('#f3fbffd5',-106,-93,6,181,3);rect('#ffffff70',-93,-103,2,134);rect('#cafafa75',-79,120,158,6,2);
  });
  petal(883,431,84);text('✦',264,126,72,88,gold,serif);text('LUNÉVA',260,241,121,445,milk,serif,'center','#1e2053',4);text('E A U   D E   M I N U I T',260,337,28,413,gold);
 });
 // A mechanical watch on sea green enamel. The red seconds hand runs in the shader.
 plate(0,512,512,640,()=>{
  rect(grad(0,0,512,610,'#05414b','#039a9f','#0b3b4c'),0,0,512,640);
  for(let j=0;j<32;j++)dot(256,350,151+j*12,null,'#74ffe940',2);
  for(let i=0;i<13;i++)rect(grad(176,0,336,0,'#502b22','#b66f39','#603027'),174,138+i*36,164,33,6);
  rect(gold,417,330,39,42,6);dot(256,350,177,grad(97,165,412,493,'#ffeda8','#ad6132','#fff5bc','#a37950'),'#ffc989',5);
  dot(256,350,157,'#092a38','#513729',7);dot(256,350,144,null,'#e8b766',2);
  for(let j=0;j<60;j++)local(256,350,j*tau/60,()=>{rect(gold,j%5?-1:-4,-140,j%5?2:8,j%5?8:19);if(j%15===0)text(j/5||12,0,-100,31,48,milk,serif)});
  text('AUREL',256,302,21,154,milk,serif);stroke(milk,11,[202,297],[256,350],[346,286]);dot(256,350,13,gold);
  rect('#082d3d',0,0,512,144);text('AUREL',256,70,81,446,milk,serif);text('L O N D O N   •   1 8 9 4',256,121,19,348,gold);
  rect('#083344',0,556,512,84);text('EVERY  SECOND',256,598,36,426,milk,serif);
 });
 // Bent-tube flamingo and rising sun. Several individually lit tubes, not a logo.
 plate(512,512,512,640,()=>{
  rect(grad(0,0,367,640,'#270838','#521354','#171240','#050b28'),0,0,512,640);
  halo(266,247,261,'#ff23a25e');dot(261,221,169,grad(266,52,266,380,'#ffc65e','#ff445f','#b81772'));
  for(let j=0;j<13;j++)rect('#3c1047',78,133+j*21,360,2+j*1.25);
  c.lineJoin='round';c.lineCap='round';
  for(let w of [26,12,4]){
   let col=w>20?'#ff057666':w>5?'#ff1b84':'#fff4f8';c.shadowColor='#ff0088';c.shadowBlur=w===12?21:0;
   swoosh(col,w,252,261,154,145,384,226,295,100);swoosh(col,w,295,100,247,52,203,105,209,135);
   swoosh(col,w,252,261,298,220,376,275,422,314);swoosh(col,w,422,314,372,299,275,414,252,261);
   swoosh(col,w,294,279,310,309,343,295,374,304);stroke(col,w,[207,129],[179,165],[180,179]);
   stroke(col,w,[313,341],[313,435],[290,435]);stroke(col,w,[281,322],[207,371],[263,404]);
  }
  c.shadowBlur=0;dot(234,108,7,'#ffe7cf');for(let i=0;i<5;i++)stroke('#35eaff',3,[98+i*27,415+i*10],[441-i*27,415+i*10]);
  local(252,504,-.095,()=>{c.shadowBlur=16;c.shadowColor='#ff197f';text('Afterglow',0,0,101,476,'#fff0ed',italic,'center','#ff2776',7)});
  text('D A N C E    T I L L    D A W N',256,599,24,431,'#6dffff');
 });
 plate(1024,512,1024,234,()=>{
  rect(grad(0,0,1024,0,'#082f90','#026cf0','#08b3da','#0a51bb'),0,0,1024,234);
  for(let i=0;i<22;i++)stroke('#cbfcff54',2+random()*3,[-60,245+i*11],[1024,-141+i*11]);
  path('#dfffff',[[45,80],[303,31],[149,202],[127,122]]);path('#7bc1fb',[[127,122],[303,31],[167,142],[149,202]]);
  text('NIGHT FLIGHT',620,105,93,611,'white',heavy);text('L O N D O N    /    T O K Y O',620,184,33,510,'#c9fdff');
 });
 plate(1024,746,1024,204,()=>{
  rect('#070d25',0,0,1024,204);for(let j=0;j<112;j++){
   const h=35+125*random();rect(j%5?'#097eaa':'#52f2ed',j*9.2,102-h/2,5,h);
  }
  rect('#050f22',193,6,638,192);text('OLD  STREET',512,83,93,602,'#cdfffc',heavy);text('•   L O N D O N    E C 1   •',512,161,31,446,'#50fff4');
 });
 // A product portrait for the Old Street drum: anodised headphones, stitched pads,
 // satin-metal gimbals and a chartreuse wave cut into the deep violet background.
 plate(0,1152,2048,896,()=>{
  rect(grad(0,0,0,896,'#140e47','#281781','#0d0735'),0,0,2048,896);halo(1413,397,777,'#7332ffca');
  for(let i=0;i<54;i++)swoosh(i%6?'#21ddec4d':'#60feffb2',i%6?2:5,0,420+i*3,623,-347+i*18,1315,1107-i*10,2048,420+i*3);
  for(let i=0;i<7;i++)dot(1445,445,284+i*33,null,i%2?'#caf73c55':'#1bfdfc86',4);
  dot(1445,445,353,'#bdef28');
  local(1420,445,.326,()=>{
   c.lineCap='round';
   const metal=grad(-305,0,338,0,'#4c587c','#c2d6f4','#505285','#061431','#7f83ac','#d3fbfb','#10112d');
   for(let [dy,w,col] of [[14,88,'#171334'],[0,71,metal],[11,49,'#261c4c'],[-28,6,'#e2fff7']]){
    c.beginPath();c.ellipse(0,50+dy,288,355,0,PI-.16,tau+.16);p.shape(null,col,w);
   }
   for(let s of [-1,1])local(s*231,167,-s*.289,()=>{
    rect('#100e28',-31,-218,73,230,26);rect(metal,-21,-202,49,165,12);rect('#98fbf1',-11,-179,13,81,5);
    oval(-46*s,0,105,208,'#080c26','#353754',16);oval(-66*s,0,77,195,'#17102d','#a994cd',5);
    for(let j=0;j<50;j++)dot(-64*s+63*cos(tau*j/50),180*sin(tau*j/50),2,'#7c688e');
    oval(26*s,0,113,182,metal,'#191236',9);oval(38*s,0,99,156,grad(-39,-170,52,131,'#3f3d82','#18113c','#070923'),'#9e92f7',6);
    oval(38*s,0,71,116,null,'#78f7fb',7);oval(38*s,0,61,100,null,'#597abb',3);
    for(let i=-2;i<=2;i++)rect('#cfff57',38*s+i*12-3,-49+abs(i)*16,6,98-abs(i)*32,3);
   });
  });
  local(645,392,-.087,()=>{
   text('PULSE',0,13,261,758,null,heavy,'center','#51fff7',10);text('PULSE',0,-10,261,758,'#f6ffed',heavy);
   rect('#ccfc37',-360,147,733,97);text('F E E L   T H E   S I G N A L',6,200,47,667,'#191043',heavy);
   text('S T E R E O     /     0 1',-92,-188,37,606,'#6fffff',heavy);
  });
 });
 return texture;
}

// Switchovers, light chases, carbonated bubbles and the running seconds hand are
// evaluated in surface coordinates, so they stay registered around the corners.
const screenInk=`
 vec3 printLED(vec4 bounds, vec2 p){
  vec2 uvp=(bounds.xy+vec2(3.)+clamp(p,0.,1.)*(bounds.zw-6.))/2048.;
  return texture2D(map,vec2(uvp.x,1.-uvp.y)).rgb;
 }
 float traceLight(float x,float width){return 1.-smoothstep(0.,width,abs(x));}
 vec3 displayAt(vec2 p,float id){
  float t=xcTime;vec3 art;
  if(id<.5){
   float turn=mod(t,18.);
   float wave=.55*p.x+.24*p.y;
   float iris=smoothstep(8.1,8.68,turn-wave)-smoothstep(16.45,17.1,turn-wave);
   float z=.978+.018*cos(t*.64);
   art=printLED(vec4(0.,0.,1024.,512.),(p-.5)*z+.5);
   vec2 b=p*vec2(19.,8.);float phase=fract(sin(floor(b.x)*37.34)*854.354);
   b.y+=t*(.37+.48*phase)+phase*5.;
   float bubble=length(fract(b)-.5);
   art+=vec3(1.,.76,.22)*(.59*traceLight(bubble-.055-.127*phase,.033)+.18*traceLight(bubble,.13))*smoothstep(.03,.39,abs(p.y-.44));
   if(iris>.001){
    vec3 moon=printLED(vec4(1024.,0.,1024.,512.),(p-.5)*(.977+.018*sin(.84*t))+.5);
    float glint=traceLight(p.x-.24*p.y+1.-mod(t*.39,2.3),.083);
    art=mix(art,moon*(1.+glint)+vec3(.35,.23,.11)*glint,iris);
   }
  }else if(id<1.5){
   art=printLED(vec4(0.,512.,512.,640.),p);
   float a=floor(t+9.)*.10471976;
   vec2 q=(p-vec2(.5,.546875))*vec2(1.,1.25),v=vec2(sin(a),-cos(a));
   float hand=length(q-v*clamp(dot(q,v),-.048,.268));
   art=mix(art,vec3(1.,.047,.021),1.-smoothstep(.002,.007,hand));
  }else if(id<2.5){
   art=printLED(vec4(512.,512.,512.,640.),p);
   art*=1.+.26*sin(3.7*t+p.y*9.);
   art+=vec3(.36,.023,.19)*traceLight(p.y+mod(t*.4,1.9)-1.4,.16);
  }else if(id<3.5){
   art=printLED(vec4(1024.,512.,1024.,234.),p);
   art+=vec3(.27,.39,.48)*traceLight(p.x+.18*p.y+1.-mod(.73*t,2.5),.091);
  }else if(id<4.5){
   art=printLED(vec4(1024.,746.,1024.,204.),p);
   art*=.98+.42*sin(29.*p.x-t*3.2);
  }else{
   vec2 q=(p-.5)*(.978+.012*cos(1.47*t))+.5;
   // Compensate for foreshortening at the edges of the half-cylinder.
   q.x+=.084*sin(6.283185*(q.x-.5));
   art=printLED(vec4(0.,1152.,2048.,896.),q);
   float d=length((q-vec2(.702,.496))*vec2(2.286,1.));
   float beat=traceLight(fract(d*3.2-t*.55)-.5,.133)*smoothstep(.34,.47,d);
   art+=vec3(.019,.63,.73)*beat;
   art+=vec3(.12,.24,.28)*traceLight(p.x-.22*p.y+1.-mod(t*.42,2.3),.106);
  }
  // Resolve the LED mask only where the pixel pitch can actually be sampled.
  vec2 dotGrid=p*(id>5.5?vec2(688.,302.):id<.5?vec2(540.,274.):vec2(270.,308.));
  float aa=1.-smoothstep(.25,.85,length(fwidth(dotGrid)));
  float gap=smoothstep(.28,.52,length(fract(dotGrid)-.5));
  return art*(1.-.29*gap*aa)*(1.19+.16*xcNight);
 }`;

function masonry(random){
 const {rect,c,texture}=paper(512,512);rect('#bbb3a6',0,0,512,512);
 for(let i=0;i<40;i++)for(let j=-1;j<16;j++){
  let x=(j+.5*(i%2))*32,y=i*12.8,g=158+floor(90*random());
  rect(`rgb(${g},${g},${g})`,x,y,31,11.8);rect('#30201439',x,y,31,1.6);rect('#fff8f52a',x+1,y+10,30,1.4);
 }
 const img=c.getImageData(0,0,512,512),d=img.data;
 for(let i=0;i<d.length;i+=4){let v=(random()-.5)*47;d[i]+=v;d[i+1]+=v;d[i+2]+=v}c.putImageData(img,0,0);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.colorSpace=T.NoColorSpace;return texture;
}

function materials(ctx,press,boards,random){
 const standard={vertexColors:true,side:T.DoubleSide},basic=opt=>new T.MeshBasicMaterial({...standard,...opt});
 const u={xcTime:{value:0},xcNight:ctx.u.night,xcWet:{value:0}};
 function shader(m,id,body,header='',stage='#include <color_fragment>'){
  m.customProgramCacheKey=()=>'crossroads-'+id;
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,u);
   s.vertexShader='varying vec3 xcPos,xcN;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    xcPos=position;xcN=normal;`);
   s.fragmentShader='varying vec3 xcPos,xcN;uniform float xcTime,xcNight,xcWet;\n'+s.fragmentShader;
   s.fragmentShader=s.fragmentShader.replace('void main() {',header+'\nvoid main() {').replace(stage,body);
  };
  return m;
 }
 const wall=shader(new LitMatte({...standard,map:masonry(random)}),'wall',`
  #include <color_fragment>
  vec2 uvB=vMapUv;
  float surface=texture2D(map,uvB).r;
  float stain=texture2D(map,uvB*vec2(.17,.031)).g;
  float y=xcPos.y;
  float plinth=.68+.32*smoothstep(0.,2.9,y);
  diffuseColor.rgb*=(.23+.89*surface+.064*stain)*plinth*(1.-.105*xcWet);
  float x=xcPos.x+197.;
  float r=length(vec2(abs(x)-24.5,max(0.,y-9.2)));
  float lamp=abs(mod(x+4.+.52*xcPos.z,8.)-4.);
  float wash=.38/(1.+.31*lamp*lamp+.006*(y-4.)*(y-4.));
  wash+=.42/(1.+.31*(r-20.)*(r-20.))+.19/(1.+.023*x*x);
  wash+=.32*smoothstep(30.,39.,y);
  totalEmissiveRadiance+=xcNight*diffuseColor.rgb*vec3(1.,.63,.34)*wash;
 `,'','#include <map_fragment>\n\t#include <color_fragment>');
 const solid=shader(new LitMatte(standard),'trim',`#include <color_fragment>
  float y=xcPos.y;
  float station=1.-smoothstep(-450.,-407.,xcPos.z);
  float led=1.-smoothstep(5.,19.,abs(y-9.));
  vec3 spill=xcPos.x< -150.?vec3(.26,.102,.096):vec3(.061,.18,.32);
  totalEmissiveRadiance+=diffuseColor.rgb*xcNight*mix(led*spill,vec3(.29,.185,.091),station);
 `);
 const window=shader(basic(),'glass',`#include <color_fragment>
  vec3 n=normalize(xcN);vec3 ray=normalize(xcPos-cameraPosition);vec3 d=reflect(ray,n);
  float rim=pow(1.-min(1.,abs(dot(ray,n))),3.);
  float az=atan(d.x,d.z)*7.64;float seed=fract(sin(floor(az)*45.643)*3614.3);
  float skyline=.12+.25*seed-.054*abs(fract(az)-.5);
  float sky=smoothstep(skyline-.006,skyline+.009,d.y);
  float lit=step(.66,fract(az*9.))*step(.69,fract(d.y*31.+seed));
  vec3 city=vec3(.032,.056,.093)+vec3(.1,.058,.032)*lit;
  vec3 haze=mix(vec3(.34,.48,.61),vec3(.071,.17,.29),smoothstep(0.,.75,d.y));
  vec3 reflection=mix(city,haze,sky);
  vec3 indoors=diffuseColor.rgb;
  diffuseColor.rgb=mix(indoors*(.46+.33*xcNight),reflection*(1.-.82*xcNight),.43+.34*rim);
  diffuseColor.rgb+=lit*xcNight*vec3(.07,.04,.016)*(1.-sky);
  if(xcPos.z< -450.8 && xcPos.z> -451.1 && xcPos.y>9.){
   float lift=max(0.,xcPos.y-9.8);
   float centre=abs(xcPos.x+197.)-24.5;
   float truss=length(vec2(centre,lift));
   float glow=.27/(1.+.084*lift*lift)+.079/(1.+.42*(truss-15.)*(truss-15.));
   diffuseColor.rgb+=xcNight*glow*vec3(1.,.61,.19);
  }
 `);
 const shop=shader(basic({map:press.texture,alphaTest:.36}),'shop',`#include <color_fragment>
  diffuseColor.rgb*=.93+.15*xcNight;`);
 const lamp=shader(basic(),'lamp',`#include <color_fragment>
  diffuseColor.rgb*=1.12+1.07*xcNight;`);
 const board=basic({map:boards.texture});
 const ad=shader(basic({map:advertisements(random)}),'ribbons',`
  diffuseColor.rgb=displayAt(vec2(vMapUv.x,1.-vMapUv.y),vColor.r);
 `,screenInk,'#include <map_fragment>\n\t#include <color_fragment>');
 const sparkle=shader(basic({map:press.texture,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),'spark',`#include <color_fragment>
  float a=xcPos.z*12.15+xcPos.y*4.16+xcPos.x*.31;
  float pulse=pow(.5+.5*cos(2.54*xcTime+a),6.);
  diffuseColor.rgb*=(.5+.98*xcNight)*(.79+.49*pulse);`);
 sparkle.forceSinglePass=true;
 return {u,paint:{solid,wall,window,shop,board,ad,lamp,sparkle}};
}

export function crossroads(scene,ctx){
 let seed=26841852;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const press=shopPaper(random),boards=schedules(),{u,paint}=materials(ctx,press,boards,random);
 const {tiles}=press;
 const root=new T.Group();root.name='Crossroads • London';scene.add(root);
 const ranges=[],dials=[],batches=new Map();let range=0;
 // Elevations are drawn looking at +z faces, moving right in +x. An orthonormal
 // frame lets the same brick returns, portals and windows serve both approaches.
 let X=0,Z=0,A=0,C=1,S=0;
 const world=(x,z)=>[X+x*C-z*S,Z+x*S+z*C];
 function at(x,z,a,draw){
  const before=[X,Z,A,C,S];[X,Z]=world(x,z);A+=a;C=cos(A);S=sin(A);draw();[X,Z,A,C,S]=before;
 }
 // Quantise cut-offs so trim of the same material shares a single near batch.
 function detail(r,draw){const old=range;range=r<100?90:155;draw();range=old}
 const colour=new T.Color();
 function quad(k,col,a,b,c,d,uv=unit){
  const key=k+range;let g=batches.get(key);
  if(!g){g={k,range,p:[],uv:[],rgb:[],idx:[]};batches.set(key,g)}
  if(k==='ad')colour.setRGB(col,0,0);else colour.set(col);
  const j=g.p.length/3;g.idx.push(j,j+1,j+2);if(c!==d)g.idx.push(j,j+2,j+3);
  const side=k==='wall'&&abs(a[2]-b[2])>abs(a[0]-b[0]);
  for(const [x,y,z] of [a,b,c,d]){
   g.p.push(X+x*C-z*S,y,Z+x*S+z*C);g.rgb.push(colour.r,colour.g,colour.b);
   if(k==='wall')g.uv.push((side?z:x)/4.86,y/4.29);
  }
  if(k!=='wall'){const [l,f,r,t]=uv;g.uv.push(l,f,r,f,r,t,l,t)}
 }
 function face(k,col,x,y,z,w,h,uv){
  const l=x-w/2,r=x+w/2,f=y-h/2,t=y+h/2;
  quad(k,col,[l,f,z],[r,f,z],[r,t,z],[l,t,z],uv);
 }
 function panel(id,x,y,z,w,h,col=white){face('shop',col,x,y,z,w,h,tiles[id])}
 function box(col,x,y,z,w,h,d,k='solid'){
  const a=x-w/2,b=x+w/2,f=z+d/2,r=z-d/2;
  const p=[[a,y-h/2,f],[b,y-h/2,f],[b,y-h/2,r],[a,y-h/2,r]],q=p.map(([x,,z])=>[x,y+h/2,z]);
  for(let i=0;i<4;i++){let j=(i+1)%4;quad(k,col,p[i],p[j],q[j],q[i])}
  quad(k,col,...q);quad(k,col,...p.reverse());
 }
 const brick=(...v)=>box(...v,'wall');
 function tube(col,x,y,z,r,t,h,n=12,a=0,k='solid'){
  const point=(i,w,Y)=>[x+w*cos(a-tau*i/n),Y,z+w*sin(a-tau*i/n)];
  for(let i=0;i<n;i++){
   const l=point(i,t,y+h),b=point(i+1,t,y+h);
   quad(k,col,point(i,r,y),point(i+1,r,y),b,l);
   if(i>0&&i<n-1&&t>.001)quad(k,col,point(0,t,y+h),l,b,b);
  }
 }
 const e=new T.Vector3(),v=new T.Vector3(),w=new T.Vector3();
 function beam(col,a,b,width,depth=width,k='solid'){
  e.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
  if(abs(e.y)<.99)v.set(e.z,0,-e.x).normalize();else v.set(1,0,0);
  w.crossVectors(e,v).multiplyScalar(depth/2);v.multiplyScalar(width/2);
  const end=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[p[0]+i*v.x+j*w.x,p[1]+i*v.y+j*w.y,p[2]+i*v.z+j*w.z]);
  const l=end(a),r=end(b);for(let i=0;i<4;i++){let j=(i+1)%4;quad(k,col,l[i],l[j],r[j],r[i])}
 }
 function flush(name){
  for(let b of batches.values()){
   const geo=new T.BufferGeometry();
   for(let [key,data,n] of [['position',b.p,3],['color',b.rgb,3],['uv',b.uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(data,n));
   geo.setIndex(b.idx);geo.computeVertexNormals();geo.computeBoundingSphere();
   const o=new T.Mesh(geo,paint[b.k]);o.name=name+' • '+b.k+(b.range?' • detail':'');
   o.receiveShadow=b.k==='wall'||b.k==='solid';o.castShadow=o.receiveShadow&&!b.range;
   if(b.k==='wall')o.onBeforeShadow=(_r,_s,_cam,_sc,_g,depth)=>{depth.map=null};
   if(b.k==='sparkle')o.renderOrder=3;
   root.add(o);if(b.range)ranges.push([o,b.range]);
  }
  batches.clear();
 }
 function flare(x,y,z,size,col,energy=1){face('sparkle',tint(col,energy),x,y,z,size,size,tiles.flare)}
 function sign(id,x,y,z,width,h,col=ink){
  box(col,x,y,z,width+.1,h+.11,.16);panel(id,x,y,z+.091,width,h);
 }
 function roundel(x,y,z,r){
  box(iron,x,y-.4*r,z-.09,.174,2.23*r,.14);
  panel('roundel',x,y,z,2.46*r,2.04*r);
 }
 function retail(id,x,z,width,h=5.3){
  const back=({book:'books',roast:'roastery',record:'records',bakery:'loaves',cafe:'roastery',flower:'florist',arcade:'show',store:'books',tickets:'ticket',midland:'foyer',west:'shed'})[id]||'hall';
  const tube=back==='hall',base=tube?0x15285b:({flower:0x4c2033,roast:0x143834,arcade:0x511528,bakery:0x6f3024})[id]||0x18242b;
  const count=max(3,Math.round(width/2.72)),step=width/count,top=h-1.36;
  face('solid',ink,x,h/2,z,width,h);
  for(let i=0;i<count;i++){
   let a=x-width/2+(i+.5)*step,door=i===floor(count/2);
   const view=door?(tube?'hall':id==='tickets'?'shed':'foyer'):back;
   panel(view,a,top/2+.09,z+.04,step-.07,top-.24,tint(door&&!tube?0xbab3a7:0xfff6e9,.65+random()*.44));
   box(base,a-step/2,top/2,z+.135,.122,top,.214);
   if(door){
    box(ink,a,top/2,z+.14,.094,top,.147);box(iron,a,2.94,z+.14,step,.107,.166);
    for(let s of [-1,1])box(brass,a+.18*s,1.26,z+.238,.041,.79,.089);
   }else detail(67,()=>{
    for(let y of [.36,top-.27])box(brass,a,y,z+.144,step,.035,.119);
   });
  }
  box(base,x+width/2,top/2,z+.137,.124,top,.217);box(iron,x,.127,z+.08,width,.254,.21);
  box(base,x,h-.658,z+.17,width,1.39,.39);box(brass,x,h-.156,z+.38,width,.066,.051);
  const signW=min(width-.29,7.68);panel(id,x,h-.725,z+.397,signW,min(1.04,signW*.16));
  box(base,x,h+.023,z+.2,width,.19,.562);face('lamp',0xffce8e,x,top-.023,z+.213,width-.38,.055);
  for(let s of [-1,1]){
   let a=x+s*(width-.4)/2;box(base,a,top/2,z+.148,.347,top,.377);
   detail(77,()=>{box(brass,a,.43,z+.351,.36,.056,.033);box(brass,a,top-.23,z+.35,.365,.062,.032)});
  }
 }

 // Cubitt's south elevation. Positions run from -101 to +91 about the clock;
 // the building closes at z=-531. No posts, paving overlays or props in the plaza.
 const arc=(x,y,z,r,a)=>[x+cos(a)*r,y+sin(a)*r,z];
 function rim(col,x,y,z,r,t,depth,n=24,sweep=PI,variation=0,k='solid'){
  for(let i=0;i<n;i++){
   const a=i*sweep/n,b=(i+1)*sweep/n;
   const l=arc(x,y,z,r,a),m=arc(x,y,z,r+t,a),p=arc(x,y,z,r+t,b),q=arc(x,y,z,r,b);
   quad(k,variation?tint(col,1+variation*(random()-.5)):col,l,m,p,q);
   if(depth)quad(k,tint(col,.66),q,l,arc(x,y,z-depth,r,a),arc(x,y,z-depth,r,b));
  }
 }
 function archHead(x,y,r,top,n){
  for(let i=0;i<n;i++){
   const l=arc(x,y,0,r,(i+1)*PI/n),p=arc(x,y,0,r,i*PI/n);
   quad('wall',stock,l,p,[p[0],top,0],[l[0],top,0]);
   quad('solid',0x755742,p,l,[l[0],l[1],-1.24],[p[0],p[1],-1.24]);
  }
 }
 function roman(x,y,z,r,h,louvre=false){
  face('solid',ink,x,y-h/2,z,2*r,h);
  for(let i=0;i<10;i++){let p=arc(x,y,z,r,(i+1)*PI/10);quad('solid',ink,[x,y,z],arc(x,y,z,r,i*PI/10),p,p)}
  rim(0xd8ae7b,x,y,z+.11,r,.18,.126,12,PI,.4);
  if(louvre)for(let j=0;j<12;j++)face('solid',0x61605b,x,y-j*h/12,z+.03,1.93*r,.12);
  else panel('sash',x,y-h*.5,z+.047,1.78*r,h-.145,0x9cb0bc);
  box(cream,x,y-h,z+.073,2*r+.54,.172,.36);
 }
 function dial(y,z,r,type){
  rim(type?brass:stone,0,y,z,r,r*.142,.245,44,tau,.25);
  rim(type?cream:ink,0,y,z+.049,.961*r,.055*r,.071,44,tau);
  panel('dial'+type,0,y,z+.021,2.04*r,2.04*r);
  const [x,d]=world(0,z+.108);dials.push({x,y,d,a:A,r,type});
 }
 function clocktower(){
  brick(stock,0,21.4,-3.99,8.22,42.8,8.75);
  for(const [y,w,h,col] of [[.58,8.55,1.16,stone],[1.23,8.63,.17,cream],[7.76,8.79,.47,stone],[8.26,8.85,.23,cream],[30.59,8.78,.36,stone],[31.08,9.06,.38,cream],[31.47,9.36,.23,stone],[32.33,8.77,.34,cream],[40.8,8.58,.26,stone],[41.68,9.15,.53,cream],[42.08,9.65,.31,stone],[43.02,8.74,.22,cream],[43.28,8.96,.24,slate]])box(col,0,y,-3.99,w,h,w+.56);
  for(let i=0;i<4;i++)at(0,-3.99,i*half,()=>{
   const z=i%2?4.11:4.375;
   for(let s of [-1,1]){
    brick(0xc1a378,s*3.67,36.6,z+.132,.736,8.28,.31);
    for(let y of [32.77,40.46])box(cream,s*3.67,y,z+.2,.98,.41,.44);
    if(i===0){
     brick(0xc0a079,s*3.49,19.25,z+.086,1.016,22.37,.209);
     for(let y of [9.2,29.4,29.92])box(cream,s*3.49,y,z+.2,1.16,.238,.56);
     roman(s*1.12,26.6,z+.05,.79,5.48,true);
    }
   }
   dial(36.62,z+.252,2.86,0);
   for(let j=-6;j<=6;j++)box(stone,j*.641,41.18,z+.29,.339,.468,.449);
  });
  for(let x of [-3.81,3.81])for(let z of [-8.12,.16]){
   box(stone,x,42.93,z,1.08,1.13,1.08);box(cream,x,43.55,z,1.19,.18,1.19);
  }
  roman(0,18.51,.414,1.07,5.77);box(cream,0,20.75,.486,5.57,.351,.373);
  panel('plaque',0,1.89,.423,1.06,1.55);
 }
 const span=24.5,R=19.6,spring=9.2,parapet=31.02;
 function fanlight(x){
  archHead(x,spring,R,parapet,58);
  for(const [offset,t,z,col] of [[0,.48,.104,0xb77c52],[.48,.522,.14,0xc09164],[1.002,.47,.181,0xb98655],[1.472,.213,.248,0xe2bd8a]]){
   rim(col,x,spring,z,R+offset,t,.15,122,PI,.51);
   rim(0x876345,x,spring,z+.009,R+offset+t-.036,.038,0,87);
  }
  rim(ink,x,spring,-.381,R-.63,.645,.54,60);
  rim(zinc,x,spring,-.34,R-.68,.109,.089,60);
  const r=R-.56,rise=a=>sqrt(max(0,r*r-a*a));
  // A layered truss in front of a saw-cut, reflective fanlight. Each pane has a
  // distinct tint and the lit lower rows give a view into the night-time shed.
  for(let i=0;i<40;i++){
   const a=(i-20)*r/20,b=a+r/20,h=rise(a),H=rise(b);
   const p=[x+a,spring,-1.13],q=[x+b,spring,-1.13],l=[x+a,spring+h,-1.13],m=[x+b,spring+H,-1.13];
   const col=tint(i%7===0?0x839db3:0x516f86,.78+.49*random());
   if(!i)quad('window',col,p,q,m,m);else if(i===39)quad('window',col,p,q,l,l);else quad('window',col,p,q,m,l);
   if(i){
    const major=i%4===0;
    if(major)box(0x253645,x+a,spring+h/2,-.622,.263,h,.52);
    else face('solid',0x4e5c6a,x+a,spring+h/2,-.953,.078,h);
    if(major){
     face('solid',0x778489,x+a,spring+h/2,-.343,.115,h);
     detail(125,()=>{for(let j=1;j<h-.25;j+=2.5)box(iron,x+a,spring+j,-.348,.388,.133,.167)});
    }
   }
   if(h>2.4&&i%4!==0){
    face('lamp',i%5?0xffd394:0xc4eeff,x+a+.47,spring+.81,-1.103,.68,.063);
    face('solid',iron,x+a+.47,spring+.94,-1.106,.72,.19);
   }
  }
  for(let j=0;j<16;j++){
   const y=.36+j*1.21,major=j%4===0;
   if(major)box(iron,x,spring+y,-.84,2*rise(y),.207,.41);
   else face('solid',0x829095,x,spring+y,-1.01,2*rise(y),.064);
  }
  rim(iron,x,spring,-.937,r-1.42,.20,0,60);rim(zinc,x,spring,-.916,r-1.477,.069,0,60);
  detail(155,()=>{for(let i=0;i<60;i++)beam(iron,arc(x,spring,-.921,i%2?r:r-1.34,i*PI/60),arc(x,spring,-.921,i%2?r-1.34:r,(i+1)*PI/60),.113)});
  for(let y of [1.75,6.35,11.04]){
   let b=rise(y)*.84;
   for(let a=-b;a<b-.9;a+=3.21)face('lamp',0xffc785,x+a,spring+y,-1.09,.74,.061);
  }
 }
 function arcade(x,side){
  const bay=2*R/5,r=3.06,y=3.88;
  for(let j=-2;j<=2;j++){
   const a=x+j*bay;
   archHead(a,y,r,7.64,18);rim(0xb28057,a,y,.124,r,.405,.14,22,PI,.48);
   rim(0xe1bf92,a,y,.146,r+.407,.114,.151,22);
   for(let s of [-1,1]){
    let px=a+s*(bay/2+r)/2,w=bay/2-r;
    brick(stock,px,y/2,-.65,w,y,1.3);
    box(stone,px,.412,-.62,w+.056,.824,1.48);box(cream,px,3.686,-.602,w+.103,.261,1.54);
   }
   for(let i=0;i<16;i++){
    let l=arc(a,y,-.82,r,i*PI/16),b=arc(a,y,-.82,r,(i+1)*PI/16);
    quad('window',0xab8453,[a,y,-.82],l,b,b);
    if(i%2===0)detail(155,()=>beam(iron,[a,y,-.723],arc(a,y,-.722,r,i*PI/16),.092));
   }
   rim(iron,a,y,-.67,r*.38,.1,.1,14);
   panel(j===side*2?'ticket':'shed',a,y/2,-.987,2*r+.055,y+.02,j%2?0xead9b8:0xd3e4ff);
   for(let k=-2;k<=2;k++)box(0x25333f,a+k*r/2,y/2,-.815,.106,y,.224);
   for(let h of [.127,1.014,1.561,3.252]){
    if(h<.25)box(iron,a,h,-.72,2*r,.254,.121);
    else detail(155,()=>face('solid',cream,a,h,-.652,2*r,.048));
   }
   box(iron,a,3.657,-.729,2*r,.407,.47);face('lamp',0xffddac,a,3.427,-.477,4.24,.076);
   detail(81,()=>{
    for(let s of [-1,1])box(zinc,a+.176*s,1.357,-.605,.052,.76,.12);
    for(let k=-6;k<=6;k++)face('shop',white,a+k*.44,1.337,-.683,.118,.096,tiles.double);
   });
  }
  brick(0xc8ad8b,x,8.42,-.63,2*R,1.56,1.26);
  for(let [y,h,col] of [[7.55,.177,stone],[7.822,.36,cream],[8.86,.197,stone],[9.13,.204,cream]])box(col,x,y,-.526,2*R,h,1.55);
  for(let j=-5;j<=5;j++){
   const a=x+j*3.44;face('solid',0x392e28,a,8.41,.025,2.31,.625);
   for(let k=-2;k<=2;k++)face('solid',0x8b7760,a,8.41+k*.11,.038,2.32,.044);
  }
  // On the leading edge, so the canopy cannot mask the last rows at eye height.
  const bx=x-side*7.84,index=side===1?1:0;
  box(ink,bx,6.651,3.381,8.13,4.136,.293);box(zinc,bx,8.778,3.375,8.27,.12,.341);
  face('board',white,bx,6.651,3.548,7.828,3.901,[.001+index*.5,.004,.499+index*.5,.996]);
  for(const s of [-1,1]){
   let a=bx+s*3.145;box(iron,a,6.522,3.189,.143,4.31,.245);
   beam(iron,[a,8.391,3.229],[a,8.931,0],.142);
  }
 }
 function canopy(x,width){
  // Cantilever only. Every support returns to the head of the station wall.
  for(let j=0;j<20;j++){
   const l=x-width/2+j*width/20,r=l+width/20;
   quad('window',j%3?0xb0c7ce:0x9badb1,[l,4.49,3.28],[r,4.49,3.28],[r,5.02,0],[l,5.02,0]);
   beam(zinc,[l,4.49,3.28],[l,5.02,0],.084);
   if(j%2===1){
    beam(iron,[l,4.172,3.14],[l,4.31,0],.16,.24);beam(iron,[l,4.49,2.86],[l,6.19,0],.086);
    face('lamp',0xffdda5,l,4.166,3.218,1.9,.055);
   }
  }
  for(let f of [0,.5,1])box(iron,x,4.36+.53*f,3.28*(1-f),width,.273,.17);
  box(zinc,x,4.51,3.31,width,.112,.208);
 }
 function shedRoof(x){
  const pt=(i,z,r=20.04)=>arc(x,8.54,z,r,PI*i/28),back=-81.15;
  for(let i=0;i<28;i++){
   let a=pt(i,-1.36),b=pt(i+1,-1.36),c=pt(i+1,back),d=pt(i,back);
   quad(i>6&&i<21?'window':'solid',i%3?0x73828b:0x536472,a,b,c,d);
   beam(iron,a,d,.168);
   quad('solid',slate,[x,8.54,back],c,d,d);
  }
  for(let i=0;i<9;i++)rim(iron,x,8.54,-2-i*9.84,20,.218,.31,28);
  box(iron,x,28.892,-41,3.34,.728,79.66);box(zinc,x,29.341,-41,3.99,.198,79.85);
 }
 function station(){
  box(iron,0,4.293,-41.21,98,8.586,79.89);
  for(let side of [-1,1]){
   const x=span*side;
   fanlight(x);arcade(x,side);
   for(let edge of [-1,1]){
    const a=x+edge*(span+R)/2,b=span-R;
    brick(stock,a,parapet/2,-.721,b,parapet,1.442);
    box(stone,a,.573,-.61,b+.129,1.146,1.649);
    for(let y of [1.19,7.76,9.09,30.41])box(cream,a,y,-.51,b+.095,.27,1.738);
    if(edge!==side)continue;
    brick(0xbd9c76,47.43*side,15.45,.054,2.98,30.9,.502);
    for(let y of [6.32,12.42,18.21,24.18,28.104])roman(47.43*side,y,.343,.617,2.77);
    for(let y of [1.27,8.98,30.22,31.2])box(cream,47.42*side,y,.236,3.41,.398,.561);
    box(stone,47.12*side,31.037,-1.49,3.786,1.276,3.7);box(cream,47.1*side,31.74,-1.42,3.8,.186,3.92);
    sign('double',47.34*side,2.274,.496,1.91,1.585);
   }
   for(let [y,h,z,c] of [[30.03,.27,.156,stone],[30.52,.536,.344,cream],[30.925,.192,.42,stone],[31.116,.187,.372,slate]])box(c,x,y,z-1,49,h,2.11);
   detail(164,()=>{for(let i=-25;i<=25;i++)box(stone,x+i*.932,30.297,.289,.415,.368,.416)});
   canopy(x,2*R+.297);
   for(let i of [-2,0,2])sign(side===1?'arrive':'train',x+i*7.846,3.934,3.391,5.44,.75);
   shedRoof(x);
  }
  for(let x of [-46.72,0,46.72])brick(stock,x,11.94,-41.42,4.46,23.88,79.46);
  clocktower();
  box(ink,0,5.47,3.427,18.87,2.475,.387);box(zinc,0,6.764,3.42,19,.127,.481);
  panel('cross',0,5.47,3.638,18.34,2.318);
  for(let x of [-8.74,-4.27,0,4.27,8.74])beam(iron,[x,6.496,3.311],[x,7.537,0],.218);
  for(let x of [-3.17,3.17])roundel(x,2.368,.695,.981);
 }
 at(-197,-449.83,0,station);flush('King’s Cross');

 // The western skyline compresses Scott's red-brick hotel and its clock spire into
 // the return behind the glazed concourse. The east range is London stock brick.
 const red=0xb65c42,buff=0xeac297;
 function lancet(x,y,z,w,h,lit=false){
  panel('gothic',x,y+h/2,z,w,h,lit?0xffce84:0xb5acac);
 }
 function turret(x,z,y,r,h){
  tube(red,x,y,z,r,r,h,8,PI/8);
  for(const q of [.11,.67,.77,.97])tube(buff,x,y+h*q,z,r*1.131,r*1.12,.264,8,PI/8);
  tube(slate,x,y+h,z,r*1.23,.057,h*.78,8,PI/8);
  tube(brass,x,y+1.78*h-.14,z,.179,.034,1.47,6);
 }
 function gable(x,y,z,r,h){
  const a=[x-r,y,z],b=[x+r,y,z],t=[x,y+h,z];
  quad('wall',red,a,b,t,t);beam(buff,a,t,.21);beam(buff,b,t,.21);
  lancet(x,y+.182,z+.071,r*.936,h*.644);tube(brass,x,y+h-.11,z,.211,.026,1.34,6);
 }
 function pancras(){
  brick(red,0,27.13,0,11.36,54.26,11.36);
  for(let y of [22.14,29.37,30.41,37.71,38.46,39.12,47.97,48.74,53.42,54.18])box(buff,0,y,0,12+(y>53?.75:0),y>53?.48:.31,12+(y>53?.75:0));
  for(let i=0;i<4;i++)at(0,0,i*half,()=>{
   for(let s of [-1,1]){
    brick(0xad4c32,s*4.61,37.82,5.83,.842,31.46,.491);
    for(let h of [24,29.3,33,37.4,39.34,46.87,51.79])box(buff,s*4.61,h,5.84,1.062,.261,.618);
    lancet(s*1.78,23.17,5.711,2.81,5.79);
   }
   dial(43.55,6.051,3.47,1);
   for(let j=-1;j<=1;j++){
    let x=j*2.34;lancet(x,30.96,5.723,2.08,6.511);
    face('solid',ink,x,32.82,5.78,1.471,3.48);
    detail(196,()=>{for(let k=0;k<9;k++)face('solid',0x94543b,x,31.37+k*.354,5.81,1.489,.133)});
   }
   for(let j=-3;j<=3;j++){
    const x=j*1.138;lancet(x,49.07,5.715,.996,3.76);box(buff,x,54.656,5.87,.748,1.136,.622);
   }
   gable(0,54.27,6.083,3.81,5.271);
  });
  for(let x of [-5.327,5.327])for(let z of [-5.327,5.327])turret(x,z,41.81,1.138,14.71);
  tube(slate,0,54.301,0,8.64,6.4,4.93,4,PI/4);tube(slate,0,59.23,0,6.4,.86,15,4,PI/4);
  for(let j=1;j<6;j++){
   let d=9.1-7.82*j/6;box(j===2?brass:0x73898a,0,59.23+15*j/6,0,d,.143,d);
  }
  tube(brass,0,74.18,0,.844,.19,.95,8);tube(brass,0,75,0,.2,.053,3.39,6);box(brass,0,77.38,0,3.012,.102,.102);
 }
 function wings(){
  at(-80,-23.47,0,pancras);
  brick(red,-75,10.88,-44.19,52,21.76,73.84);
  box(slate,-75,21.98,-44.22,51.97,.47,73.88);
  for(let j=0;j<13;j++){
   let x=-99+4*j;
   for(let i=0;i<3;i++)lancet(x,6.62+i*5.03,-7.214,3.14,4.731,random()<.26);
   gable(x,21.83,-7.049,1.88,j%3?3.49:5.413);
   if(j%3===0)turret(x,-8.42,15.67,1.27,j===3?8.21:j%2?10.8:13.112);
   box(buff,x-1.84,14.147,-7.21,.238,15.33,.423);
  }
  for(let y of [6.2,11.401,16.516,21.624])box(buff,-75,y,-7.292,52,.343,.842);
  brick(red,-75,3.067,-4.07,52,6.134,7.21);
  for(let [i,id] of ['midland','west','tube','tickets','book'].entries())retail(id,-95.8+i*10.4,-.44,10.23,5.728);
  // A faceted sweep of the western concourse. Each diamond sits on the same
  // paraboloid as its neighbours, with a fan of white ribs growing from the sill.
  const net=(i,j)=>{
   let f=i/26,t=j/4,b=sin(PI*f);
   return [-100.922+51.922*f,6.038+1.44*b+t*(4.58+4.42*b),-.17-6.89*t];
  };
  for(let i=0;i<26;i++)for(let j=0;j<4;j++){
   const a=net(i,j),b=net(i+1,j),d=net(i,j+1),q=net(i+1,j+1);
   quad('window',tint(0x86c6db,.53+random()*.431),a,b,q,d);
   beam(cream,a,d,.135);beam(cream,(i+j)%2?a:b,(i+j)%2?q:d,.114);
   if(j===0)beam(zinc,a,b,.311);if(j===3)beam(cream,d,q,.224);
  }
  for(let x of [-90.6,-80.2,-69.8,-59.4]){
   for(let s of [-1,1])beam(cream,[x,4.28,-.261],[x+s*2.4,6.74,-.34],.211);
   box(cream,x,2.561,-.282,.322,5.122,.385);
  }
  for(let x of [-80.2,-69.8])roundel(x,6.308,.381,1.17);
  brick(0xbfa07c,70,10.25,-41.028,42,20.5,80.247);
  for(let j=0;j<12;j++){
   const x=50.75+3.5*j;
   for(let k=0;k<3;k++){
    const y=7.92+k*4.45;
    if(k===2)roman(x,y+1.14,-.807,.87,2.34);
    else{
     face('solid',0x523f31,x,y,-.852,1.966,3.271);panel('sash',x,y,-.804,1.736,3.094,random()<.28?0xffce89:0xa7bace);
     box(cream,x,y-1.671,-.702,2.317,.175,.453);box(stone,x,y+1.761,-.719,2.204,.326,.41);
    }
   }
   if(j%3===1){brick(stock,x,21.193,-3.21,1.851,3.317,1.162);box(stone,x,22.93,-3.21,2.101,.353,1.441)}
  }
  for(let y of [5.562,9.962,14.462,19.79,20.54])box(cream,70,y,-.872,42,.327,.642);
  box(slate,70,20.731,-40.971,42,.191,80.273);
  for(let [i,id] of ['tickets','roast','flower','book','bakery'].entries())retail(id,53.2+8.4*i,-.551,8.24);
 }
 at(-197,-449.83,0,wings);flush('Western concourse & York Way');
 // All four faces of both tower clocks, one instanced draw and one time base.
 const hands=new T.InstancedMesh(new T.BoxGeometry(1,1,1).translate(0,.403,0),new T.MeshBasicMaterial(),2*dials.length);
 hands.name='London railway time';root.add(hands);
 const hand=new T.Object3D();let last=-1;
 function setHands(clock){
  const now=floor(clock/15);if(now===last)return;last=now;
  for(let [i,{x,y,d,a,r,type}] of dials.entries())for(let j=0;j<2;j++){
   hand.position.set(x,y,d);hand.rotation.set(0,-a,-tau*now/(j?240:2880),'YXZ');
   hand.scale.set(r*(j?.051:.081),r*(j?.961:.71),.047);hand.updateMatrix();hands.setMatrixAt(i*2+j,hand.matrix);
   if(!hands.boundingSphere)hands.setColorAt(i*2+j,new T.Color(type?0xffdf83:0x101c24));
  }
  hands.instanceMatrix.needsUpdate=true;
 }
 setHands(18*3600+420);hands.computeBoundingSphere();hands.boundingSphere.radius+=6;

 // A corner is unrolled left-to-right from its west return to its south return.
 // Use arc length rather than angle for UVs so glyphs don't stretch on the straights.
 function corner(width,depth,r){
  const left=depth-r,right=left+r*half,length=right+width-r;
  function pt(s,h,d=0){
   if(s<=left)return [d,h,s-depth];
   if(s>=right)return [r+s-right,h,-d];
   const a=(s-left)/r;
   return [r-(r-d)*cos(a),h,-r+(r-d)*sin(a)];
  }
  function run(a,b,fn){
   let l=a;
   for(let i=0;i<=30;i++){
    let m=left+i*r*half/30;if(m>l&&m<b){fn(l,m);l=m}
   }
   fn(l,b);
  }
  function skin(k,col,y,h,d,a=0,b=length,uv=unit){
   const u=s=>uv[0]+(uv[2]-uv[0])*(s-a)/(b-a);
   run(a,b,(l,q)=>quad(k,col,pt(l,y,d),pt(q,y,d),pt(q,y+h,d),pt(l,y+h,d),[u(l),uv[1],u(q),uv[3]]));
  }
  function top(col,y,d=0){
   const v=[width,y,-depth];run(0,length,(a,b)=>quad('solid',col,pt(a,y,d),pt(b,y,d),v,v));
  }
  function band(col,y,h,d,thickness=.21,k='solid'){
   skin(k,col,y,h,d);
   for(let z of [y,y+h])run(0,length,(a,b)=>quad('solid',col,pt(a,z,d),pt(b,z,d),pt(b,z,d+thickness),pt(a,z,d+thickness)));
  }
  function close(y,h,d){
   quad('solid',iron,pt(0,y,d),[width,y,-depth],[width,y+h,-depth],pt(0,y+h,d));
   quad('solid',iron,[width,y,-depth],pt(length,y,d),pt(length,y+h,d),[width,y+h,-depth]);
  }
  return {left,right,length,skin,pt,band,top,close};
 }
 function podium(width,depth,pic){
  const r=pic?4.24:3.08,{length:L,left,right,skin,band,top,close,pt}=corner(width,depth,r);
  const body=pic?0xa89479:0x485769,mould=pic?cream:0x85939a;
  // A continuous opaque shell, even behind the glazing and the corner shop.
  skin('solid',body,-.08,6.64,.536);close(-.08,6.64,.536);top(iron,6.56,.03);
  band(ink,.02,.269,.021,.553);band(body,5.23,1.018,.141,.438);
  band(mould,5.339,.184,.017);band(ink,6.181,.229,.029);band(mould,6.386,.221,.003);
  skin('lamp',pic?0xffc077:0x92eafc,5.559,.064,.122);
  for(let side of [0,1]){
   const d=side?width:depth,len=d-r,bay=len/3;
   const ids=pic?(side?['record','cafe','book']:['bakery','flower','store']):(side?['record','roast','store']:['store','bakery','book']);
   at(side?r:.515,side?-.515:-depth,side?0:half,()=>{
    for(let j=0;j<3;j++){
     const a=(j+.5)*bay;
     retail(ids[j],a,0,bay-.18,5.172);
     box(body,j*bay+.243,2.69,.218,.422,5.38,.501);
     box(mould,j*bay+.26,4.99,.25,.505,.42,.511);
     if(pic)detail(87,()=>{for(let i=0;i<12;i++)box(stone,j*bay+.242,.516+i*.351,.47,.424,.026,.05)});
    }
    box(body,len-.234,2.69,.208,.451,5.38,.504);
    sign(pic?'pic':'old',side?2.83:len-2.83,5.889,.408,3.644,.504);
   });
  }
  const step=(right-left)/3;
  for(let i=0;i<3;i++){
   let a=left+i*step;
   const id=pic?(i===1?'foyer':'show'):(i===1?'hall':'ticket');
   skin('shop',0xe8dfcf,.28,3.64,.342,a,a+step,tiles[id]);
   const p=pt(a,0,.159);tube(iron,p[0],0,p[2],.126,.126,4.12,8);
  }
  skin('solid',ink,3.922,1.314,.213,left,right);
  skin('shop',white,4.124,.884,.184,left+.116,right-.116,tiles[pic?'arcade':'oldTube']);
  skin('lamp',0xffe8a5,3.933,.073,.164,left,right);
  if(!pic){
   const p=pt((left+right)/2,6,.272);at(p[0],p[2],PI/4,()=>roundel(0,6.18,.315,.964));
  }
 }
 function circus(){
  podium(36,32,true);
  const {length:L,skin,top,band,pt,close}=corner(36,32,17.72);
  const left=14.14,right=L-16.06;
  skin('solid',0x161522,6.48,19.95,.453);close(6.48,19.95,.453);top(iron,26.412,.056);
  // The billboard is one continuous radius with only the physical black mullions
  // between panels. Extend the centre almost all the way to both tangent points.
  skin('ad',1,7.236,18.428,.173,.28,left-.137);
  skin('ad',2,7.236,18.428,.173,right+.137,L-.28);
  skin('ad',0,11.592,14.072,.173,left,right);
  skin('ad',3,7.236,4.173,.173,left,right);
  for(let at of [.14,left-.067,right+.067,L-.14]){
   skin('solid',ink,7.11,18.582,.053,at-.079,at+.079);
   skin('solid',zinc,7.11,18.582,.038,at-.022,at+.022);
  }
  skin('solid',ink,11.38,.23,.061,left-.04,right+.04);
  band(ink,6.57,.615,.006,.46);band(0x767779,7.131,.1,.019,.453);
  band(ink,25.66,.697,.087,.421);band(zinc,26.284,.237,.006,.521);
  for(let y of [6.716,26.036])skin('lamp',0xffcf8b,y,.064,.003);
  // Lit gilded cornice, catwalk rail, rooftop air-handling plant and narrow ladders.
  for(let y of [26.83,27.42])skin('solid',iron,y,.073,.41);
  for(let i=0;i<=33;i++){
   let a=.18+(L-.36)*i/33;beam(iron,pt(a,26.48,.41),pt(a,27.493,.41),.081);
  }
  detail(118,()=>{
   for(let i=.34;i<L;i+=.54)skin('lamp',0xffe5c4,6.858,.112,0,i-.064,i+.064);
  });
  for(let i=0;i<5;i++){
   let x=14+i*4.42,z=-25+(i%2)*6;
   box(0x626a70,x,27.34,z,3.15,2.16,3.31);box(zinc,x,28.49,z,3.43,.175,3.56);
   detail(139,()=>{for(let j=0;j<7;j++)face('solid',iron,x,26.777+j*.198,z+1.674,2.666,.124)});
  }
  for(let x of [22,24]){tube(iron,x,26.4,-27,.089,.057,7,6);for(let y of [30.4,31.1,32.45])box(zinc,x,y,-27,1.925,.055,.06)}
 }
 at(-227,-105,0,circus);flush('Piccadilly Circus');

 function oldStreet(){
  podium(34,34,false);
  // Lower service wings sit behind the drum, never intersecting its emissive face.
  for(let side of [0,1])at(side?23.5:1.01,side?-.97:-33.86,side?0:half,()=>{
   const width=10.32;
   box(ink,width/2,10.378,-5.81,width,7.78,11.6);
   for(let i=0;i<5;i++){
    let x=(i+.5)*width/5;
    for(let j=0;j<2;j++){
     face('window',i%3?0x59727e:0xaf9879,x,8.285+3.8*j,.044,width/5-.08,3.31);
     box(zinc,x-width/10,8.285+3.8*j,.159,.11,3.79,.261);
     if(i%2)face('lamp',0xffd8a3,x,9.55+3.8*j,.066,1.26,.061);
    }
   }
   for(let y of [6.71,10.21,14.1])box(iron,width/2,y,.072,width,.39,.633);
   box(zinc,width/2,14.41,-5.71,width,.198,12.28);
  });
  box(iron,27.76,10.321,-27.72,12.398,7.631,12.331);
  at(12,-12,0,()=>{
   const n=80,pt=(a,r,h)=>[-cos(a)*r,h,sin(a)*r];
   // Two independent, correctly oriented half wraps keep a complete advertisement
   // on the north-west approach and a second complete view from the roofscape.
   function ring(k,col,y,h,r,count=1,uv=unit){
    for(let i=0;i<n;i++){
     let a=i*tau/n-(count===4?half:PI/4),b=a+tau/n,step=n/count,t=(i%step)/step;
     const u=f=>uv[0]+f*(uv[2]-uv[0]);
     quad(k,col,pt(a,r,y),pt(b,r,y),pt(b,r,y+h),pt(a,r,y+h),[u(t),uv[1],u(t+1/step),uv[3]]);
    }
   }
   tube(iron,0,6.54,0,10.72,10.72,23.59,n);
   for(let i=0;i<n;i++){
    const a=i*tau/n-PI/4,b=a+tau/n;
    quad('window',tint(i%11?0x517795:0xf1b975,.72+random()*.311),pt(a,11,6.7),pt(b,11,6.7),pt(b,11,10.42),pt(a,11,10.42));
    beam(iron,pt(a,11.026,6.67),pt(a,11.026,10.52),.109);
    if(i%4===0){
     for(let s of [-1,1])beam(zinc,pt(a,11.16,6.57),pt(a+s*tau/40,11.16,10.47),.167);
    }
    if(i%2===0)beam(0x718795,pt(a,11.362,28.04),pt(a,11.362,30.14),.11,.367);
   }
   ring('ad',6,10.837,14.15,11.79,2);ring('ad',4,25.521,2.383,11.739,4);
   for(const [y,h,r,col] of [[6.61,.243,11.38,iron],[10.384,.43,11.98,iron],[25,.515,11.958,ink],[27.91,.264,11.94,iron],[30.08,.36,11.65,zinc]]){
    ring('solid',col,y,h,r);
    for(let j=0;j<n;j++){
     let a=j*tau/n,b=(j+1)*tau/n;
     for(let Y of [y,y+h])quad('solid',col,pt(a,r,Y),pt(b,r,Y),pt(b,10.62,Y),pt(a,10.62,Y));
    }
   }
   for(let y of [10.44,25.17,28.02,30.204])ring('lamp',y===25.17?0xbcb0ff:0x71e9ff,y,.089,11.992);
   for(let y of [28.53,29.113,29.74])ring('solid',zinc,y,.112,11.194);
   tube(0x364757,0,30.4,0,11.49,9.45,.591,56);tube(0x202e3a,0,30.96,0,6.81,6.81,2.18,32);
   tube(zinc,0,33.13,0,7,7,.248,32);
   for(let i=0;i<12;i++){
    let a=i*tau/12;
    beam(zinc,pt(a,6.9,31),pt(a,6.9,33.26),.104);
    if(i%3===0){let [x,,z]=pt(a,5.89,0);tube(iron,x,33.23,z,.196,.051,i===3?6.78:3.41,8);box(0xd0d4d7,x,35.01,z,.331,1.79,.354)}
   }
   ring('lamp',0x84baff,33.216,.087,7.042);
   // Raise the line name above the sightline to the corner roundel.
   for(let i=-7;i<7;i++){
    const a=PI/4+i*.067,b=a+.067,U=tiles.line;
    const u=t=>U[0]+(t+7)/14*(U[2]-U[0]);
    quad('shop',white,pt(a,11.469,8.491),pt(b,11.469,8.491),pt(b,11.469,9.966),pt(a,11.469,9.966),[u(i),U[1],u(i+1),U[3]]);
   }
  });
 }
 at(-102,-297,half,oldStreet);flush('Old Street • EC1');

 // Oxford Street. Parabolic taut cables, a slacker second string, and the hanging
 // sculpture between them. Keep the whole of the junction free, including its sky.
 const honey=0xffc068,moon=0xb5e6ff;
 function wire(x,y,X,Y,width,col=iron,k='solid'){
  const f=width*.5/hypot(X-x,Y-y),dx=(y-Y)*f,dy=(X-x)*f;
  quad(k,col,[x-dx,y-dy,0],[X-dx,Y-dy,0],[X+dx,Y+dy,0],[x+dx,y+dy,0]);
 }
 function star(x,y,size,cold,angle){
  at(x,0,angle,()=>{
   let col=cold?moon:honey,r=size*.448,t=.031*size;
   const pt=(i,z)=>{let a=i*PI/5,d=r*(i%2?.44:1);return [sin(a)*d,y+cos(a)*d,z]};
   face('sparkle',tint(col,1.06),0,y,0,size,size,tiles.star);
   flare(0,y,.021,size*1.28,col,.108);
   if(size<1)return;
   for(let j=0;j<10;j++){
    let a=pt(j,t),b=pt(j+1,t);
    quad('lamp',tint(col,.96),pt(j,-t),pt(j+1,-t),b,a);
    // A solid edge to read gold even against a bright sky.
    wire(a[0],a[1],b[0],b[1],.016*size,brass);
    if(!(j%2))flare(...a,.361*size,col,2.14);
    detail(82,()=>{
     if(size<1.7)return;
     for(let f of [.25,.5,.75])flare(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,t*1.05,.178*size,col,2.21);
    });
   }
   flare(0,y,t,.371*size,0xfff9da,1.91);
  });
 }
 function garland(index){
  let mid=12.97+.45*cos(index*1.41);
  const upper=s=>mid+2.15*(s/13)**2;
  const lower=s=>upper(s)-1.09-.691*cos(s*.552+index*1.43);
  for(let i=-12;i<12;i++){
   let x=i*12.986/12,b=(i+1)*12.986/12;
   wire(x,upper(x),b,upper(b),.054);wire(x,lower(x),b,lower(b),.031);
  }
  for(let s of [-12.87,12.87])for(let h of [upper(s),lower(s)])box(iron,s,h,0,.26,.387,.426);
  for(let j=-36;j<=36;j++){
   let x=j*12.93/37,h=upper(x),l=lower(x);
   flare(x,h,0,.387,honey,2.39);flare(x,l,0,.422,index%3?moon:honey,2.09);
   if(j%8===0){
    const central=!j,big=j%16===0;
    let size=central?4.159:big?2.48+random()*.322:1.16+random()*.554;
    let y=h-(central?3.86:big?3.114+random()*.82:1.53+random()*1.305);
    wire(x,h,x,y+size*.441,.032);star(x,y,size,!central&&(j/8+index)%3===0,(random()-.5)*.56);
    for(let a=h-.215;a>y+.444*size;a-=.275)flare(x,a,0,.294,honey,1.83);
   }else if(j%2){
    const y=h-.985-random()*2.95,col=j%3?honey:moon;
    detail(137,()=>{
     wire(x,h,x,y,.023);for(let a=h-.232;a>y;a-=.294)if(random()<.83)flare(x,a,0,.267+random()*.165,col,1.91);
    });
    if(random()>.66)star(x,y-.13,.528+random()*.411,j%3===0,.31);
    else flare(x,y,0,.622,col,2.33);
   }
  }
 }
 for(let [i,x] of [-351,-333,-315,-297,-279,-261,-219,-202,-185,-168,-151,-134].entries()){
  at(x,-198,half,()=>garland(i));
  if(i===5||i===11)flush('Oxford Street • '+(i===5?'west':'east'));
 }
 return function update({camera,time=0,clock=0,reduced=false,wet=0,shower=0}){
  u.xcTime.value=reduced?0:time;u.xcWet.value=max(wet,shower);
  const eye=camera?.position;
  if(!eye||abs(eye.z+450)<217&&abs(eye.x+197)<240){
   setHands(clock);
   if(!eye||abs(eye.z+450)<89&&abs(eye.x+197)<123)boards.set(clock);
  }
  if(eye)for(const [obj,limit] of ranges){
   const {center,radius}=obj.geometry.boundingSphere;
   obj.visible=(eye.x-center.x)**2+(eye.y-center.y)**2+(eye.z-center.z)**2<(radius+limit)**2;
  }
 };
}
