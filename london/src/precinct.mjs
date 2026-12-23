// Jubilee Square EC1 | the precinct, opened 1977. Metres, Y up.
// A signwriter's book, a bricklayer's bond and one set of local elevation tools.
import * as T from 'three';
import {LitMatte} from './pbr.mjs';
import {letter} from './shopSigns.mjs';
const {PI,sin,cos,abs,min,max,floor,round,hypot}=Math,TAU=PI*2;
const paper='#fff0cb',gold='#ffc359',coal='#1d2027',red='#eb432c',ice='#74efff',white='#ffffff';
const W=3072,H=3456;
// Name, strip, enamel, lettering, trim, window scene (-1..-3: roller doors), blade sign.
const shops=[
 ['HARDWICK’S','HOME FURNISHINGS   •   CARPETS   •   VINYLS','#54312e','#f7d99c','#d88f40',-1,'SALE'],
 ['REWIND','VIDEO','#142050','#fcf1dc','#ff3268',0,'VHS'],
 ['WOOLWORTHS','PIC ’N’ MIX','#c51123',white,'#ffbb48',1,'W'],
 ['STARLINE','AMUSEMENTS','#501036','#fff6ac','#ff5073',2,'PLAY'],
 ['Cut & Curl','UNISEX   •   NO APPOINTMENT NECESSARY','#295650','#d7edda','#e4a582',-2,'CUTS'],
 ['Penny Press','NEWS   •   TOBACCO   •   MAGAZINES','#762323',paper,'#ffa34b',3,'NEWS'],
 ['BLUE SPIN','SELF SERVICE   •   LAUNDERETTE','#175086','#effff7','#44d6db',4,'WASH'],
 ['BELL ELECTRICAL','TV  •  HI-FI  •  REPAIRS','#dfbe77','#291e20','#ad3224',-3,'TV'],
 ['OUR PRICE','RECORDS   •   TAPES  &  CDs','#ce1521',white,'#ffdc92',5,'LPs'],
 ['Golden Haddock','FISH & CHIPS','#142e45','#ffdf83','#59c2cf',6,'FISH'],
 ['L. MARTIN & SON','FRUIT   •   FLOWERS   •   VEGETABLES','#215540',paper,'#dbac4c',7,'FRUIT'],
 ['MORNING ROLL','HOT BREAD ALL DAY','#922e16',paper,'#f79226',8,'HOT'],
 ['DIXONS','CAMERAS   •   HI-FI','#132d76',white,'#fe3525',-1,'Hi-Fi'],
 ['Heel & Key','SHOE REPAIRS   •   KEYS CUT WHILE YOU WAIT','#6f211e','#ffc44f','#ffedc3',9,'KEYS'],
 ['GALAXY TV','TELEVISION   •   HI-FI   •   RENTALS','#1e363d',ice,'#ec603f',10,'TV'],
 ['Clock Café','BREAKFAST   •   DINNERS   •   TEA','#207674',paper,'#f8b534',11,'TEA'],
 ['NIGHT OWL','OFF LICENCE   •   OPEN TILL ELEVEN','#342645','#e7be7d','#bd745b',-2,'WINES']
];
function book(compact){
 const a=document.createElement('canvas'),s=compact?2/3:1;
 a.width=W*s;a.height=H*s;const c=a.getContext('2d'),cuts={};c.scale(s,s);
 let seed=19770607;const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=l=>l[floor(r()*l.length)];
 function tile(id,x,y,w,h,f){
  cuts[id]=[x+2,y+2,w-4,h-4];c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();f(w,h);c.restore();
 }
 function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
 function frame(x,y,w,h,k,t=2){c.strokeStyle=k;c.lineWidth=t;c.strokeRect(x,y,w,h)}
 function poly(k,...p){c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=k;c.fill()}
 function line(k,t,...p){c.strokeStyle=k;c.lineWidth=t;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()}
 function oval(x,y,w,h,k,b=0){c.fillStyle=k;c.beginPath();c.ellipse(x,y,w,h,b,0,TAU);c.fill()}
 function dot(x,y,w,k){oval(x,y,w,w,k)}
 function ring(x,y,w,k,t=2){c.strokeStyle=k;c.lineWidth=t;c.beginPath();c.arc(x,y,w,0,TAU);c.stroke()}
 function grad(y,h,...pal){const g=c.createLinearGradient(0,y,0,y+h);pal.forEach((k,i)=>g.addColorStop(i/(pal.length-1),k));return g}
 function bloom(x,y,w,k){const g=c.createRadialGradient(x,y,0,x,y,w);g.addColorStop(0,k);g.addColorStop(1,k.slice(0,7)+'00');rect(x-w,y-w,2*w,2*w,g)}
 // Set to a measured width: optical tracking and copy fit do not depend on platform fonts.
 function txt(str,x,y,size,w,k,f='900',outline=null,th=2){
  c.save();c.translate(x,y);c.font=f+' '+size+'px '+(f.includes('italic')?'Georgia,serif':'Arial,sans-serif');c.textAlign='center';c.textBaseline='middle';
  c.scale(w/max(c.measureText(str).width,1),1);if(outline){c.lineWidth=th;c.strokeStyle=outline;c.strokeText(str,0,0)}c.fillStyle=k;c.fillText(str,0,0);c.restore();
 }
 function star(x,y,d,k,n=4){let p=[];for(let i=0;i<2*n;i++){const t=i*PI/n,h=i%2?d*.33:d;p.push(x+h*sin(t),y-h*cos(t))}poly(k,...p)}
 function wear(w,h,n){
  for(let i=0;i<n;i++){
   const x=r()*w,y=r()*h;rect(x,y,1+5*r(),1+2*r(),pick(['#1e110e38','#25211d55','#ffedd349']));
   if(i%14===0)rect(x,y,r()*8,2+r()*h*.5,'#1f191318');
  }
 }
 tile('brick',0,0,512,512,()=>{
  rect(0,0,512,512,'#ae8b73');
  for(let j=0;j<48;j++)for(let i=-1;i<16;i++){
   const x=i*32+(j%2)*16,y=j*512/48;
   rect(x+.6,y+.6,30.8,9.6,pick(['#88382b','#9c4733','#883626','#a44d38','#813828','#713630','#9b402b','#914031']));
   rect(x+1,y+.6,30,1.4,'#2c16106a');rect(x+2,y+8.8,27,.8,'#f888526e');
   rect(x+1+r()*9,y+3,6+r()*15,2+r()*3,r()>.5?'#5215142a':'#ffb99220');
  }wear(512,512,3400);
 });
 tile('crete',512,0,512,512,()=>{
  rect(0,0,512,512,'#c1b7a6');for(let i=0;i<260;i++){
   const x=r()*512;rect(x,0,r()*23,512,r()>.4?'#3125180b':'#fffce41a');
   rect(x,0,r()*6,r()**3*450,grad(0,360,'#291f1860','#342e2600'));
  }
  for(let i=0;i<4;i++){
   rect(i*128,0,2,512,'#55443966');rect(i*128+2,0,2,512,'#f2e7d6b3');
   for(let j=0;j<4;j++)for(const x of [13,115]){dot(i*128+x,j*128+25,2.8,'#ffecd6aa');dot(i*128+x,j*128+24,2.7,'#5e554c')}
  }wear(512,512,6100);
 });
 tile('tile',1024,0,256,512,()=>{
  rect(0,0,256,512,'#4d4441');for(let y=0;y<512;y+=32)for(let x=0;x<256;x+=32){
   rect(x+1,y+1,30.5,30.5,pick(['#f7ebe0','#e0dcd5','#eeeee9','#e6d9ce']));rect(x+2,y+2,28,2,white);rect(x+3,y+29,27,2,'#af9e86');
   if(r()<.09)poly('#645447',x+2,y+1,x+10,y+1,x+1,y+12);
  }wear(256,512,600);
 });
 tile('fins',1280,0,256,512,()=>{
  for(let x=0;x<256;x+=16){rect(x,0,16,512,'#595351');rect(x+3,0,10,512,'#c1bfb5');rect(x+3,0,2,512,'#ffefde')}
  wear(256,512,1000);
 });
 tile('opal',1536,0,512,512,()=>{
  rect(0,0,512,512,'#efa04e');bloom(256,256,320,'#ffffee');dot(256,256,226,'#fff3cb');
  for(let j=0;j<60;j++){
   c.save();c.translate(256,256);c.rotate(j*TAU/60);rect(-2,-239,4,13,coal);
   if(!(j%5)){rect(-8,-222,16,j%15?46:64,'#211b1b');rect(-4,-219,3,36,'#886738');rect(-1,-149,2,119,'#d095484f')}
   c.restore();
  }
  for(let q of [114,218,242])ring(256,256,q,'#a76d3a',2);
  txt('J U B I L E E',256,198,15,99,'#613317');txt('1977',256,319,16,46,'#613317');
 });
 // Vitreous mosaic. A rising sun in the loop of the river, repeated on the council enamel.
 tile('sun',2048,0,384,512,()=>{
  rect(0,0,384,512,'#732c24');c.save();c.translate(192,224);
  for(let i=0;i<32;i++){c.rotate(PI/16);poly(i%2?gold:'#d95a23',-12,-99,0,-326,12,-99)}
  c.restore();dot(192,224,114,'#972b1b');dot(192,224,100,'#ffbd44');dot(192,224,82,'#ffeaa1');
  for(let j=0;j<10;j++){const y=248+j*26;let p=[];for(let i=-10;i<400;i+=4)p.push(i,y+18*cos(i*.028+j*.45));poly(['#202b3a','#287071','#e0b55c','#883727'][j%4],...p,400,530,-10,530)}
  for(let i=0;i<2;i++)line(coal,7,102+i*76,178-i*24,131+i*76,187-i*24,143+i*76,200-i*24,154+i*76,187-i*24,183+i*76,179-i*24);
  for(let x=0;x<384;x+=8)for(let y=0;y<512;y+=8){rect(x,y,8,8,'#2c140f55');rect(x+1,y+1,7,7,r()>.55?'#fffabf66':'#ffffff2a')}
 });
 for(let j=0;j<8;j++)tile('bay'+j,2432+160*(j%4),256*floor(j/4),160,256,()=>{
  rect(0,0,160,256,grad(0,256,...(j<5?['#182433','#535764','#252830']:j===7?['#3f444b','#afd3d7','#584f42']:['#54311c','#ffd48a','#ad632f'])));
  if(j>4){bloom(80,96,105,'#fff7baac');rect(33,44,91,6,paper)}
  if(j===2||j===6)for(let x=0;x<160;x+=9)rect(x,5,6,244,'#563b3399');
  const h=[42,122,18,195,0,72,32,108][j];
  for(let y=0;y<h;y+=6){rect(0,y,160,5,j<5?'#a9b3b27d':'#ab723dda');rect(0,y,160,1,'#fcdb9899')}
  for(let i=0;i<7;i++)rect(r()*160,238,13+r()*39,-r()*56,'#19182493');
  rect(0,0,160,80,grad(0,80,'#0a0911ad','#00000000'));frame(1,1,158,254,'#0f101777',12);
 });
 // The outlines and the fills sit UNDER the steel's pressed ribs and weathering.
 for(let j=0;j<3;j++)tile('sh'+j,1024*j,512,1024,384,(w,h)=>{
  rect(0,0,w,h,grad(0,h,'#352f30',['#8a8380','#6d807f','#7a7671'][j],'#564d46'));
  const tag=['SOUR','MELT','HAZE'][j],tint=['#e56137','#55d6b6','#db7bb7'][j];
  for(let i=0;i<180;i++){let x=r()*740+100,y=210+(r()-.5)*170;dot(x,y,r()**3*60,pick([coal,tint,'#f4d792']));if(i%4===0)rect(x,y,3,r()*116,coal)}
  c.save();c.translate(428,214);c.transform(1,-.104,-.24,1,0,0);c.lineJoin='round';
  for(const [stroke,k,dy] of [[52,tint,17],[40,coal,14],[27,coal,0],[10,paper,0],[4,coal,0]]){
   for(let i=0;i<4;i++){c.save();c.translate((i-1.5)*147,i%2?0:-18);c.rotate(i%2?-.14:.109);
    txt(tag[i],0,dy,242,174,grad(-90,180,paper,tint,'#654055'),'900',k,stroke);c.restore()}
  }c.restore();
  line(paper,8,154,337,555,290,834,285,653,310);star(716,117,37,paper);star(204,161,18,paper);
  for(let i=0;i<6;i++){
   c.save();c.translate([13,755,836,662,330,6][i],[40,40,234,271,42,268][i]);c.transform(1,-.19,-.32,1,0,0);
   const k=pick([coal,paper,'#2b2134']);c.lineJoin='round';
   for(let l=0;l<6;l++){let x=l*20;line(k,4,x,64,x+18,8+r()*22,x-5,27,x+25,51,x+17,16)}
   line(k,4,0,80,130,64,100,82);txt(['98','EC1','?','97','BZ','II'][i],155,51,26,36,k);c.restore();
  }
  for(let y=0;y<h;y+=12){rect(0,y,w,3,'#1c12105e');rect(0,y+4,w,2,'#ffecd25a');rect(0,y+8,w,3,'#160e0c24')}
  wear(w,h,3250);rect(0,0,w,80,grad(0,80,'#0c080bbd','#00000000'));
 });
 function band(i,fn){tile('band'+i,i%4*768,896+128*floor(i/4),768,128,fn)}
 function fish(x,y,d,k){c.save();c.translate(x,y);c.scale(d,d);oval(0,0,43,19,k);poly(k,-30,0,-60,-23,-60,23);dot(27,-4,4,coal);line(coal,3,19,-14,13,0,19,15);c.restore()}
 function key(x,y,d,k){ring(x,y,17*d,k,9*d);rect(x+14*d,y-4*d,63*d,9*d,k);for(let i=0;i<2;i++)rect(x+(52+i*17)*d,y,9*d,17*d,k)}
 // The singles shop's hanging record is repeated in its window.
 const word=(...a)=>letter(c,...a);
 function record(x,y,r){
  dot(x,y,r,white);dot(x,y,r*.93,'#17131a');for(let n=3;n<8;n++)ring(x,y,r*n/9,'#655564',1.7);
  dot(x,y,r*.36,'#ed2432');dot(x,y,r*.08,paper);
 }
 shops.forEach(([name,sub,bg,k,trim,stock,blade],i)=>{
  band(i,(w,h)=>{
   rect(0,0,w,h,bg);rect(0,0,w,h,grad(0,h,'#ffffff0a','#fff4ae12','#0e070b2b'));
   if(i===1){
    for(let j=0;j<5;j++)rect(0,10+j*23,768,7,['#33c5ff','#9670e3','#ed316a','#ff7444','#ffcf43'][j]);
    poly(bg,118,0,714,0,664,128,62,128);c.save();c.transform(1,0,-.27,1,22,0);
    for(let x of [72,117])poly(ice,x,64,x+46,27,x+46,101);
    txt('REWIND',352,73,86,348,trim);txt('REWIND',349,65,86,348,k);
    txt('VIDEO',601,67,67,166,gold);c.restore();
   }else if(i===2){
    for(let y of [7,118])rect(0,y,768,3,'#ff9588');
    word(name,393,70,664,76,'#911020','italic bold 80px Arial',2);
    word(name,390,63,664,76,k,'italic bold 80px Arial',2);
   }else if(i===8){
    record(91,64,55);word(name,429,63,502,73,k,'italic bold 80px Arial',3);
   }else if(i===12){
    for(let a of [0,641])for(let j=0;j<3;j++)rect(a,33+24*j,127,13,trim);
    word(name,384,65,424,70,k,'italic bold 80px Arial',2);
   }else if(i===3){
    for(let j=0;j<2;j++)for(let x=9;x<w;x+=15){bloom(x,9+j*110,11,'#ff6719');dot(x,9+j*110,3,paper)}
    for(let x of [70,698]){star(x,64,47,trim,5);star(x,64,33,paper,5)}
    txt(name,384,50,69,476,k,'900',trim,9);txt('A M U S E M E N T S',384,94,33,515,ice);
   }else if(i===9){
    for(let x of [83,700])fish(x,58,1,trim);
    txt(name,384,50,70,472,k,'italic bold');txt('F I S H   &   C H I P S',384,101,31,312,paper);
    for(let y of [7,119])rect(0,y,w,3,trim);
   }else{
    const script=/[a-z]/.test(name)&&i!==2,f=script?'italic bold':'900';
    if(i===6||i===14)for(let x of [0,666])for(let j=0;j<4;j++)rect(x,28+j*18,104,10,[trim,gold,red,k][j]);
    else {frame(6,6,756,116,trim,3);for(let x of [66,702]){
     if(i===13)key(x-26,61,1,k);
     else if(i===15){oval(x,85,36,6,k);rect(x-21,51,42,27,k);ring(x+24,63,10,k,5);line(k,3,x,46,x+4,34,x-2,22)}
     else {ring(x,62,32,trim,2);star(x,62,25,k,8)}
    }}
    txt(name,386,55,68,510,'#110d12',f);txt(name,384,51,68,510,k,f);txt(sub,384,99,21,min(540,sub.length*13),trim);
   }
   wear(w,h,340);for(let x of [12,756])for(let y of [13,115])dot(x,y,2,'#2b2324');
  });
  if(stock<0)return;
  tile('flag'+stock,stock*256,3200,256,256,()=>{
   rect(0,0,256,256,bg);frame(10,10,236,236,trim,7);frame(20,20,216,216,k,2);
   if(i===8){
    record(128,128,126);rect(9,74,238,107,bg);
    word('OUR',128,100,123,39,k,'italic bold 80px Arial',2);
    word('PRICE',128,151,192,44,k,'italic bold 80px Arial',2);wear(256,256,210);return;
   }
   if(stock===0)for(let x of [56,119])poly(trim,x,85,x+65,42,x+65,123);
   else if(i===9)fish(140,87,1.35,trim);else if(i===13)key(80,79,1.5,trim);
   else if(i===6)for(let x of [24,33,42])ring(128,82,x,ice,4);
   else {star(128,79,47,trim,5);star(128,79,32,k,5)}
   txt(blade,128,174,74,178,k);wear(256,256,210);
  });
 });
 [ ['←  Shopping parade','Old Street  →'],['←  Upper Street','City Road  →'],['JUBILEE SQUARE','EC1'],['OLD STREET','EC1'],['JUBILEE   •   1977',''],['←  Library  &  Reading Room',''],['DELIVERIES   /   SERVICE  B',''] ].forEach(([left,right],j)=>band(17+j,()=>{
  const street=j===2||j===3,k=street?coal:paper;rect(0,0,768,128,street?'#efe7d6':'#163638');frame(6,6,756,116,k,4);
  if(street){txt(left,325,68,82,582,coal);txt(right,694,76,56,107,'#a12223')}
  else if(right){txt(left,190,64,46,326,k);txt(right,579,64,304/6,295,k);rect(383,18,3,92,gold)}
  else txt(left,384,65,60,630,k);wear(768,128,330);
 }));
 // Display windows: two distinct planes plus real joinery in front of the glass.
 const covers=['#e2433c','#e9ad44','#ebe4c9','#287984','#6c4169','#2a2835','#6096ae'];
 function shelf(x,y,w,h,kind){
  rect(x,y,w,h,'#321e20');let p=x+4;
  while(p<x+w-10){const z=kind===0?5+r()*5:kind===5?3+r()*3:12+r()*11,t=h*(.68+r()*.23);rect(p,y+h-t,z-1,t,pick(covers));
   rect(p+1,y+h-t+4,z-3,2,paper);rect(p+2,y+h-t+9,z/3,6,coal);p+=z}
  rect(x,y+h-3,w,4,'#c08148');rect(x,y+h,w,3,coal);
 }
 function screen(x,y,w,h,i){
  rect(x,y,w,h,coal);frame(x+2,y+2,w-4,h-4,'#575155',3);rect(x+w-11,y+8,5,h-23,'#0f0d16');dot(x+w-9,y+h-8,2,red);
  c.save();c.translate(x+6,y+6);c.scale((w-22)/100,(h-13)/80);c.beginPath();c.roundRect(0,0,100,80,9);c.clip();
  if(i%3){rect(0,0,100,80,'#1558cf');bloom(50,40,60,'#3faeff');txt('PLAY  ▶',25,13,10,36,white);txt('SP   0:12:37',58,69,9,61,white)}
  else {for(let q=0;q<7;q++)rect(q*15,0,16,78,[paper,'#ddd22f',ice,'#66d638','#b749b2',red,'#235ad6'][q]);rect(0,56,100,15,coal)}
  for(let q=0;q<80;q+=3)rect(0,q,100,1,'#07152d8c');c.restore();
 }
 function bill(x,y,w,h,n){
  c.save();c.translate(x,y);c.scale(w/90,h/130);rect(-2,-1,94,135,'#160d1199');rect(0,0,90,130,paper);
  const k=[red,'#225482','#463055','#bf4137'][n%4];rect(3,3,84,124,k);dot(47,57,32,n%2?'#ef9784':gold);
  if(n%2){poly(coal,2,68,18,48,38,66,62,33,87,75,87,112,3,112);star(20,26,12,paper)}
  else for(let i=3;i<84;i+=8)rect(i,40+r()*36,8,50,coal);
  rect(3,92,84,32,coal);txt(['NIGHT BUS','BEYOND','ORBIT','RED SUN'][n%4],45,15,16,75,paper);
  txt(['OUT NOW','ALL NIGHT','LIMITED','SAT  28'][n%4],45,100,10,73,gold);for(let i=0;i<3;i++)rect(12,109+4*i,66,1,paper);
  poly('#b9a897',90,111,90,130,71,130);poly(paper,90,111,71,130,71,112);wear(90,130,60);c.restore();
 }
 function notice(x,y,w,h,lines,bg,k){rect(x+2,y+4,w,h,'#120c1499');rect(x,y,w,h,bg);frame(x+4,y+4,w-8,h-8,k,1.6);lines.forEach((l,i)=>txt(l,x+w*.5,y+6+(h-12)*(i+.5)/lines.length,(h-11)/lines.length*.89,w*.78,k))}
 function display(t,front){
  const cool=[0,4,10].includes(t),k=cool?ice:gold;
  if(!front){
   rect(0,0,512,256,grad(0,256,coal,cool?'#7693a0':'#ca915a','#593739'));
   for(let i=-1;i<6;i++)line('#23181b80',2,256+i*136,0,256+i*77,74);
   rect(0,68,512,7,'#271c21');
   for(let x of [61,215,369]){bloom(x+39,32,76,k+'91');rect(x,24,86,6,paper);rect(x+22,53,60,3,white)}
   if(t===2){
    rect(0,0,512,256,'#211029');for(let x=0;x<512;x+=24){bloom(x,20,30,'#fc226999');dot(x,20,4,gold)}
    for(let j=0;j<6;j++){let x=j*85;rect(x,65,83,200,coal);notice(x+3,68,77,29,[['RALLY','COMET','777'][j%3]],pick([red,'#c3266c','#4744c7']),paper);screen(x+1,99,81,80,j);rect(x+5,182,70,6,red);dot(x+50,179,5,gold)}
   }else if([4,6,11].includes(t)){
    rect(0,76,512,180,t===4?'#8cb8b4':'#f2d8a2');for(let i=0;i<512;i+=22)rect(i,76,2,185,'#54443564');for(let y=76;y<255;y+=22)rect(0,y,512,2,'#54443555');
    if(t===4)for(let j=0;j<6;j++){
     const x=j*86;rect(x,130,83,118,'#dcded3');rect(x,135,83,19,'#327695');txt('0'+(j+1),x+18,146,14,23,paper);dot(x+42,195,36,coal);ring(x+42,195,31,'#8e8c79',6);dot(x+42,195,25,'#314155');oval(x+32,183,13,5,ice,-.67)
    }else {
     for(let i=0;i<4;i++)notice(5+127*i,81,122,58,t===6?[['COD    £1.80','CHIPS   55p','PLAICE  £1.70','PICKLES  20p'][i],['ROCK   £1.60','LARGE   85p','SCAMPI  £1.90','PEAS    30p'][i]]:['EGG & BACON','TEA    35p'],t===6?'#162d42':'#9a4227',paper);
     for(let x=10;x<500;x+=75){rect(x,170,62,46,'#453537');for(let j=0;j<6;j++)oval(x+31,188-j*3,23,4,paper)}
    }
   }else if(t===10){for(let j=0;j<10;j++)screen(j%5*103,73+floor(j/5)*85,100,84,j)}
   else if(t===9){
    rect(0,72,512,190,'#6d3721');for(let i=0;i<66;i++){let x=i%22*23+11,y=91+floor(i/22)*43;ring(x,y,6,gold,4);rect(x-2,y+5,5,21,gold);rect(x,y+19,6,4,gold)}
   }else if(t===7||t===8){
    for(let j=0;j<3;j++){rect(0,88+j*50,512,46,'#6e3821');for(let i=0;i<40;i++)oval(r()*512,102+j*50+r()*21,t===7?10:22,9,t===7?pick([red,gold,'#87b342']):pick(['#df823a','#ffe097','#e4a761']),-.26)}
   }else for(let j=0;j<4;j++)for(let x=0;x<510;x+=127)shelf(x,77+j*42,123,40,t);
   rect(0,230,512,26,coal);rect(0,0,512,256,grad(0,256,'#14112844','#22151b02','#1c0d25a1'));return;
  }
  if(t===0){
   for(let i=0;i<3;i++)bill(10+i*64,84,61,98,i);screen(214,103,118,88,1);
   notice(357,43,128,129,['3 FILMS','£5','2 NIGHTS'],gold,'#ab1938');rect(0,184,512,13,'#fb2860');rect(0,197,512,8,ice);txt('V H S     •     N E W   R E L E A S E S     •     V H S',250,191,11,392,paper);
   shelf(0,206,512,47,0);
  }else if(t===2){
   for(let i=0;i<3;i++){let x=i*152+31;rect(x,133,132,126,'#231730');notice(x+3,136,126,27,[['TURBO','LUCKY 7','GOLD'][i]],'#ed2357',paper);screen(x+12,164,107,83,i)}
   txt('OPEN',266,72,54,174,ice,'900','#196fb9',7);star(123,72,31,gold,5);star(402,72,31,gold,5);
  }else if(t===6||t===11){
   rect(0,142,512,114,grad(142,114,'#fffcc2','#da985c','#555e61','#bbbcb2'));rect(0,148,512,8,paper);
   for(let x=4;x<488;x+=83){rect(x,164,78,42,'#71372d');for(let j=0;j<5;j++)oval(x+37,169+j*7,32-j,5,j%2?'#e59126':'#ffda72',-.05);rect(x,205,79,7,'#ffdf92')}
   for(let i=0;i<6;i++){rect(23+i*84,214,35,15,coal);dot(81+i*84,222,6,coal)}
   notice(21,44,111,83,t===6?['PIE &','CHIPS','£1.25']:['ALL DAY','FRY UP','£2.50'],'#e54923',paper);
   if(t===6)fish(369,85,1.4,gold);else txt('CAFÉ',357,77,60,165,paper,'italic bold');
  }else if(t===9){
   for(let j=0;j<4;j++){const x=j*125+16;poly('#2c201e',x,177,x+5,127,x+47,126,x+70,147,x+101,153,x+109,177);rect(x,177,109,8,'#d08845');line(gold,3,x+41,135,x+55,131,x+49,141,x+61,139)}
   rect(0,187,512,75,'#774632');rect(0,190,512,4,gold);key(63,67,1.8,gold);txt('KEYS CUT',339,69,47,249,paper);txt('SAME DAY SERVICE',256,219,25,318,paper);
  }else if(t===1){
   // Acrylic sweet bins. Keep each ticket clear of the centre glazing bar.
   for(let j=0;j<2;j++){
    let x=j*256;
    for(let n=0;n<11;n++)rect(x+9+n*22,53,22,56,n%2?paper:'#ed2836');
    notice(x+23,62,214,44,[j?'29p / 100g':'PIC ’N’ MIX'],'#cf1421',white);
    for(let u=0;u<3;u++)for(let v=0;v<2;v++){
     const a=x+10+u*80,y=111+v*61;
     rect(a,y,77,57,'#47212a');
     for(let m=0;m<32;m++){
      let p=a+6+9*(m%8)+cos(m)*3,q=y+17+10*floor(m/8)+4*sin(m);
      dot(p,q,7,'#663029');dot(p,q-1,5,['#d92a27','#e79825','#83a420','#cf5d91','#f1da84','#98274d'][(u+3*v+j+m%2)%6]);dot(p-2,q-2,1.4,paper);
     }
     poly('#fff5bd37',a,y+2,a+51,y+2,a+24,y+51,a,y+51);frame(a,y,77,55,paper);
     rect(a+24,y+47,32,10,red);
    }
   }
   rect(0,233,512,24,red);
  }else if(t===10){screen(33,98,160,135,0);screen(318,98,161,135,2);notice(204,98,101,111,['RENT','£4.99','A WEEK'],gold,coal)}
  else if(t===4){rect(0,88,512,12,ice);rect(0,106,512,5,paper);txt('SERVICE   WASH',255,62,34,353,white);notice(392,127,90,81,['LAST','WASH','7PM'],paper,'#285e81')}
  else if(t===7||t===8){
   for(let j=0;j<4;j++){const x=j*128;rect(x,140,124,116,'#915127');for(let i=0;i<27;i++)oval(x+10+r()*102,151+r()*51,t===7?12:24,10,t===8?gold:[red,'#95ba39','#ff8527','#e7c628'][j],-.4);notice(x+14,182,98,48,[['49p','65p','35p','99p'][j]],coal,paper)}
  }else{
   for(let j=0;j<5;j++)bill(9+j*100,80+(j%2)*21,90,136,j+t);
   if(t===5){record(104,141,68);record(401,141,68);notice(201,68,109,132,['CHART','CDs','£9.99'],red,white)}
   rect(0,221,512,39,t===5?'#ba1123':'#7f2137');txt(t===5?'SINGLES   •   TAPES   •   CDs':'EVENING   PAPER',256,239,22,372,paper);
  }
 }
 for(let t=0;t<12;t++)for(let f=0;f<2;f++)tile((f?'stock':'room')+t,t%6*512,1664+floor(t/6)*256+512*f,512,256,()=>display(t,f));
 for(let j=0;j<4;j++)tile('bill'+j,j*160,2688,160,256,()=>bill(2,4,156,248,j));
 tile('entry',640,2688,256,256,()=>{rect(0,0,256,256,'#293f47');notice(12,12,232,232,['OPEN','MON – SAT','9.00 – 6.00','PUSH'],paper,coal)});
 tile('fan',896,2688,256,256,()=>{
  rect(0,0,256,256,'#aba498');dot(128,128,113,coal);for(let j=0;j<7;j++){c.save();c.translate(128,128);c.rotate(j*TAU/7);oval(30,51,28,47,'#656662',.4);c.restore()}
  for(let i=20;i<113;i+=9)ring(128,128,i,'#bcb8a9',3);dot(128,128,25,'#827d6d');wear(256,256,400);
 });
 tile('grill',1152,2688,256,256,()=>{rect(0,0,256,256,coal);for(let y=0;y<256;y+=13){rect(0,y,256,6,'#685d54');rect(0,y,256,2,'#938a7e')}wear(256,256,550)});
 // The other side of the Woolies entrance: the singles chart on cassette.
 tile('chart',2176,2688,512,256,()=>{
  for(let j=0;j<2;j++){
   const x=j*256;
   notice(x+15,52,226,62,[j?'£1.99':'TOP 40'],j?'#eece39':'#bb1025',j?coal:white);
   for(let i=0;i<4;i++){
    const a=x+8+119*(i%2),y=118+63*floor(i/2);
    const shade=2*j+i;rect(a,y,116,60,covers[shade]);record(a+76,y+30,28);
    word(String(1+i+4*j),a+27,y+30,26,35,shade===1||shade===2?coal:white);
   }
  }
  rect(0,240,512,16,red);
 });
 // Clouded door glass with a steel kick plate, wire mesh and reflections of
 // the clerestory opposite.
 for(let i=0;i<3;i++)tile('door'+i,1408+i*256,2688,256,512,()=>{
  const cool=i===0;rect(0,0,256,512,grad(0,512,cool?'#385477':'#714535','#1e2331','#574141','#231a1d'));
  for(let j=0;j<5;j++)shelf(7,153+j*54,236,52,0);
  rect(0,0,256,512,grad(0,512,'#bf9d767a','#422e30be','#191921df'));rect(21,35,211,7,cool?ice:paper);
  for(let j=0;j<4;j++){rect(8+j*62,76,52,65,'#fae8bc3e');rect(8+j*62,76,52,14,'#e3c6a04a')}
  poly('#99b9ef36',0,222,256,82,256,114,0,263);poly('#faead125',0,289,256,144,256,155,0,296);
  if(i===1){for(let x of [14,142])notice(x,369,99,44,['PUSH'],'#b01826',paper)}
  else notice(39,369,174,44,[i===0?'VHS   RETURNS':'P U S H'],i===0?'#1f2a52':'#663427',paper);
  wear(256,512,380);
 });
 const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.name='Jubilee | signwriter and stock';return {map,cuts};
}

// One opaque material. Masked displays retain depth and parallax, including in
// the rain reflection pass. 'Power' is local to a light box, not a scene light.
function finish(ctx,map,weather){
 const m=new LitMatte({vertexColors:true});m.name='Jubilee | wet enamel, brick & tungsten';
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{jubBook:{value:map},jubNight:ctx.u.night,jubAir:{value:weather}});
  const v=`varying vec3 jp,jn; varying vec2 jt; flat varying vec4 jd; flat varying vec3 ji;\n`;
  sh.vertexShader=v+'attribute vec4 patchUV; attribute vec3 fitting;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   jp=position;jn=normal;jt=uv;jd=patchUV/vec4(${W}.,${H}.,${W}.,${H}.);ji=fitting;`);
  sh.fragmentShader=v+`uniform float jubNight;uniform vec4 jubAir; uniform sampler2D jubBook;
  float chips(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.zyx+33.33);return fract((a.x+a.y)*a.z);}
  `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 eye=cameraPosition-jp;float dist=length(eye);vec3 V=normalize(eye),N=normalize(jn);
   vec2 delta=jt*jd.zw,dx=dFdx(delta),dy=dFdy(delta),uvJ=fract(jt);
   if(ji.z>0.&&smoothstep(ji.z*.69,ji.z,dist)>chips(gl_FragCoord.xy))discard;
   float modeJ=ji.y,nightJ=jubNight,wetJ=jubAir.y;
   vec4 texJ=vec4(1.);
   if(jd.z>0.)texJ=textureGrad(jubBook,vec2(0.,1.)+vec2(1.,-1.)*(jd.xy+jd.zw*vec2(uvJ.x,1.-uvJ.y)),dx,dy);
   if(modeJ==2.&&texJ.a<.49)discard;
   vec3 paint=diffuseColor.rgb*texJ.rgb;
   float dusk=1.-jubAir.x;
   float power=ji.x*(.39+.55*dusk+.34*nightJ);
   float height=jp.y;float wall=dot(jp,vec3(N.z,0.,-N.x));
   float gloss=pow(1.-clamp(dot(N,V),0.,1.),3.);
   if(modeJ==1.||modeJ==2.||modeJ==3.){
    vec3 R=reflect(-V,N);vec2 q=vec2(wall,height)+vec2(dot(R,vec3(N.z,0.,-N.x)),R.y)*21./max(.21,dot(V,N));
    vec2 cell=q*vec2(.42,.34);float seedJ=chips(floor(cell));
    float row=chips(vec2(2.,floor(q.x*.086)));
    vec2 win=abs(fract(cell)-.5);float pane=(1.-smoothstep(.24,.32,max(win.x,win.y)))*step(3.,q.y);
    vec3 opposite=mix(vec3(.067,.084,.117)*(1.-pane*.6),vec3(.007,.014,.027)+vec3(.38,.17,.06)*step(.69,seedJ)*pane,nightJ);
    vec3 sky=mix(mix(vec3(.73,.28,.124),vec3(.22,.37,.56),smoothstep(.23,.71,R.y)+.23*jubAir.x),vec3(.034,.052,.137),nightJ);
    vec3 mirror=mix(opposite,sky,smoothstep(12.+row*7.,13.+row*7.,q.y));
    if(modeJ==3.){power*=.21+.67*nightJ+.25*dusk;mirror*=.84;}
    else {mirror*=.48;power*=.8+.25*smoothstep(0.,.12,min(uvJ.x,1.-uvJ.x));}
    if(modeJ==2.&&paint.b>paint.r*2.)power*=1.08+.13*sin(56.*uvJ.y+jubAir.z*3.);
    totalEmissiveRadiance+=mirror*(.35+gloss*.83)+vec3(.057,.076,.088)*gloss*wetJ;
    diffuseColor.rgb=paint*.14;
   }else{
    float stain=chips(vec2(floor(wall*5.),floor(height*.31)));
    float damp=1.-smoothstep(.05,.85,height);
    float cover=1.-smoothstep(3.7,5.6,height);
    diffuseColor.rgb=paint*(1.-damp*(.35+.24*wetJ)-cover*.18-.06*jubAir.w);
    if(modeJ==4.){
     float drip=fract(height*.31);float dirt=smoothstep(.65,1.,drip+stain*.26);
     diffuseColor.rgb*=1.-.26*dirt*(.45+wetJ*.55);
     if(height>8.&&abs(jp.x+17.5)<3.9&&jp.z< -376.){
      float wash=pow(.5+.5*cos((jp.x+17.5)*2.),2.);
      totalEmissiveRadiance+=paint*vec3(1.,.38,.086)*(.14+wash*.46)*dusk;
     }
    }
    if(modeJ==5.)diffuseColor.rgb*=.32;
    if(modeJ==6.)totalEmissiveRadiance+=vec3(.06,.09,.12)*gloss*(.31+.69*wetJ);
    totalEmissiveRadiance+=paint*(.085*nightJ+cover*dusk*vec3(.22,.13,.064));
   }
   totalEmissiveRadiance+=paint*power;
  `);
 };
 return m;
}

// Face coordinates are local: x to the viewer's right, z out of the elevation.
// A block's z is its FRONT, so its footprint is always [z-depth,z].
export function precinct(scene,ctx){
 const {map,cuts}=book(ctx.compact),weather=new T.Vector4(),mat=finish(ctx,map,weather);
 const batches=[],hands=[],C=new T.Color(),zero=[0,0,0,0];
 const dark='#282327',metal='#60574e',stone='#ede0cd',iron='#333235',bronze='#b1905e';
 const repeat={brick:[3.6,3.6],crete:[3.2,3.2],tile:[1.25,2.5],fins:[1.8,3.6]};
 let base,near,detail,b,X,Z,A,D;
 function orient(x,z,a,d){X=x;Z=z;A=a;D=d}
 function pt(x,y,z){return [X+A*x+D*z,y,Z-D*x+A*z]}
 function corner(x,z,sign,fn){const t=[X,Z,A,D],[u,,v]=pt(x,0,z);orient(u,v,-D*sign,A*sign);fn();orient(...t)}
 function batch(name,range=0){const q={name,range,p:[],col:[],tile:[],uv:[],style:[],idx:[]};batches.push(q);return q}
 function face(points,k,id,e=0,mode=0,w=1,h=1,shade=1,uv){
  const n=b.p.length/3,t=cuts[id]||zero;C.set(k);const rep=repeat[id];
  if(rep){w/=rep[0];h/=rep[1];if(!mode)mode=id==='tile'?6:4}else w=h=1;
  for(let j=0;j<points.length;j++){
   b.p.push(...pt(...points[j]));b.col.push(C.r*shade,C.g*shade,C.b*shade);
   b.tile.push(...t);b.style.push(e,mode,b.range);b.uv.push(...(uv?uv[j]:[j===1||j===2?w:0,j>=2?h:0]));
   if(j>=2)b.idx.push(n,n+j-1,n+j);
  }
 }
 function Q(x,y,z,w,h,k=white,id,e=0,m=0){const l=x-w/2,r=x+w/2,u=y+h/2,v=y-h/2;face([[l,v,z],[r,v,z],[r,u,z],[l,u,z]],k,id,e,m,w,h)}
 function B(x,y,z,w,h,d,k,id,e=0,m=0){
  const l=x-w/2,r=x+w/2,u=y+h/2,v=y-h/2,s=z-d,t=repeat[id]?id:null;
  Q(x,y,z,w,h,k,id,e,m);
  face([[l,v,s],[l,v,z],[l,u,z],[l,u,s]],k,t,e,m,d,h,.69);
  face([[r,v,z],[r,v,s],[r,u,s],[r,u,z]],k,t,e,m,d,h,.76);
  face([[r,v,s],[l,v,s],[l,u,s],[r,u,s]],k,t,e,m,w,h,.78);
  face([[l,u,z],[r,u,z],[r,u,s],[l,u,s]],k,t,e,m,w,d,1.05);
  if(v>.001)face([[l,v,s],[r,v,s],[r,v,z],[l,v,z]],k,t,e,m,w,d,.46);
 }
 function disk(x,y,z,r,k,id,e=0,n=48){
  for(let i=0;i<n;i++){
   const a=i*TAU/n,d=(i+1)*TAU/n;
   face([[x,y,z],[x+r*cos(a),y+r*sin(a),z],[x+r*cos(d),y+r*sin(d),z]],k,id,e,5,1,1,1,[[.5,.5],[.5+.5*cos(a),.5+.5*sin(a)],[.5+.5*cos(d),.5+.5*sin(d)]]);
  }
 }
 function hoop(y,z,r,w,depth,k,e=0){
  for(let j=0;j<56;j++){
   const a=j*TAU/56,d=(j+1)*TAU/56,p=(u,s,t=z)=>[s*cos(u),y+s*sin(u),t];
   face([p(a,r),p(d,r),p(d,r-w),p(a,r-w)],k,null,e);
   face([p(a,r,z-depth),p(d,r,z-depth),p(d,r),p(a,r)],k,null,e,0,1,1,.51);
   face([p(a,r-w),p(d,r-w),p(d,r-w,z-depth),p(a,r-w,z-depth)],dark);
  }
 }
 // Drawn cap-height alphabet. Inner contours are punched through the returns,
 // not painted dark; the shadow gap behind the light boxes is real.
 function letters(){
  const font={
   J:['8,10 8,2 6,0 2,0 0,2 0,4 2,4 2,3 3,2 5,2 6,3 6,8 3,8 3,10'],
   U:['0,10 2,10 2,3 3,2 5,2 6,3 6,10 8,10 8,2 6,0 2,0 0,2'],
   B:['0,0 0,10 6.3,10 8,8.3 8,6.2 6.8,5 8,3.8 8,1.7 6.3,0','2,6 5.4,6 6,6.6 6,7.4 5.4,8 2,8','2,2 5.4,2 6,2.6 6,3.4 5.4,4 2,4'],
   I:['0,0 0,10 2,10 2,0'],L:['0,10 2,10 2,2 7,2 7,0 0,0'],
   E:['0,10 7,10 7,8 2,8 2,6 6,6 6,4 2,4 2,2 7,2 7,0 0,0'],
   S:['8,7 6,7 5.3,8 2.7,8 2,7.3 2,6.7 2.7,6 6.3,6 8,4.3 8,1.7 6.3,0 1.7,0 0,1.7 0,3 2,3 2.7,2 5.3,2 6,2.7 6,3.3 5.3,4 1.7,4 0,5.7 0,8.3 1.7,10 6.3,10 8,8.3'],
   Q:['0,2 0,8 2,10 6,10 8,8 8,2 9,1 7.5,-.5 6.6,.4 6,0 2,0','2,3 3,2 4.9,2 3.8,3.1 5,4.4 6,3.4 6,7 5,8 3,8 2,7'],
   A:['0,0 3,10 6,10 9,0 6.7,0 6.1,2.3 2.9,2.3 2.3,0','3.4,4.2 5.6,4.2 4.5,8'],
   R:['0,0 0,10 6,10 8,8 8,5.7 6,3.7 8.4,0 5.9,0 3.7,3.6 2,3.6 2,0','2,5.6 5.2,5.6 6,6.4 6,7.2 5.2,8 2,8']
  };
  const glyphs=[];let pen=0;
  for(const ch of 'JUBILEE SQUARE'){
   if(ch===' '){pen+=5.6;continue}
   const loops=font[ch].map(s=>s.split(' ').map(pair=>{let [x,y]=pair.split(',').map(Number);return new T.Vector2(x+pen,y)}));
   glyphs.push(loops);pen=max(...loops[0].map(p=>p.x))+2.15;
  }
  const width=pen-2.15,at=(p,z)=>[(p.x-width*.5)*.238,5.48+p.y*.226,z];
  for(const loops of glyphs){
   const all=loops.flat();for(let tri of T.ShapeUtils.triangulateShape(loops[0],loops.slice(1))){
    face(tri.map(i=>at(all[i],-.075)),'#ffda92',null,1.72,5);
   }
   loops.forEach((ring,i)=>{
    if(T.ShapeUtils.isClockWise(ring)!==(i===0))ring.reverse();
    ring.forEach((p,j)=>{let q=ring[(j+1)%ring.length];
     for(let [z,t,k,e] of [[-.075,-.14,'#ff993e',.93],[-.14,-.55,'#ae4624',.16]])face([at(p,z),at(q,z),at(q,t),at(p,t)],k,null,e);
    });
   });
  }
 }
 function tower(){
  const yc=23.25;orient(-17.5,-380.58,1,0);
  B(0,17.59,3.03,6.06,18.22,6.06,white,'brick');
  for(const [y,w,h,k,id] of [[19.54,6.64,.34,stone,'crete'],[19.91,7.04,.39,stone,'crete'],[20.21,6.72,.19,iron],[26.58,6.78,.31,iron],[26.91,7.33,.42,stone,'crete'],[27.32,6.72,.4,white,'brick'],[28.26,5.84,1.57,iron,'fins'],[29.17,6.61,.37,stone,'crete'],[29.46,6.09,.23,metal],[29.71,4.35,.35,iron],[30,2.4,.25,metal],[30.96,.2,1.93,bronze]])B(0,y,w*.5,w,h,w,k,id);
  for(let j=0;j<4;j++){
   orient(-17.5,-380.58,[1,0,-1,0][j],[0,1,0,-1][j]);
   for(let s of [-1,1]){
    B(2.89*s,14,3.28,.59,10.91,.67,white,'brick');B(2.48*s,14.13,3.32,.17,10.47,.39,stone,'crete');
    B(3.04*s,yc,3.21,.48,6.25,.47,white,'brick');
    B(2.11*s,14.13,3.09,.52,10.36,.12,iron);
    for(let i=0;i<8;i++)Q(2.11*s,9.75+i*1.25,3.1,.38,1.13,white,'bay'+(i%3===0?5:1),.38,3);
   }
   for(let i=-4;i<=4;i++)B(i*.661,28.26,3.18,.19,1.52,.55,stone,'crete');
   B(0,14.07,3.18,3.32,8.8,.21,'#593328','fins');
   B(0,15.05,3.29,2.95,5.76,.21,bronze);Q(0,15.05,3.3,2.73,5.52,white,'sun',.42);
   for(let i=-2;i<=2;i++)B(i*.56,10.98,3.41,.14,1.74,.25,stone,'crete');
   Q(0,18.43,3.29,3.26,.58,white,'band21',.48);
   hoop(yc,3.46,3.13,.29,.47,dark);hoop(yc,3.5,3.04,.095,.064,bronze,.36);hoop(yc,3.47,2.87,.11,.17,'#4b3529');
   disk(0,yc,3.36,2.83,white,'opal',1.42,64);
   disk(0,yc,3.56,.244,coal,null,0,24);disk(0,yc,3.57,.124,gold,null,.51,20);
   const save=b;b=movement;
   for(const [z,l,w,period] of [[3.43,1.45,.169,43200],[3.48,2.14,.105,3600]]){
    const start=b.p.length/3;Q(0,yc,z,2*w,l+.36,'#14111a');hands.push({start,z,l,w,period,A,D});
   }b=save;
  }
  orient(-17.5,-376.88,1,0);
  B(0,6.64,-.54,33.6,3.31,1.32,'#51352f','fins');
  for(let y of [5.09,8.14])B(0,y,-.38,33.66,.12,.31,bronze,null,.22);
  for(let y of [5.27,7.96])Q(0,y,-.42,32.7,.054,'#ff6b24',null,1.73);
  letters();
  for(let s of [-1,1]){
   B(19.07*s,6.66,-.63,4.4,3.45,1.57,white,'brick');
   disk(19.07*s,6.65,-.59,1.34,bronze);disk(19.07*s,6.65,-.57,1.22,white,'sun',.43);
  }
 }
 const movement=batch('minute & hour hands');
 // Above the walk: three storeys in a precast frame. Ribbons alternate
 // with blank stair cores, whose tall wired glass lights cut the parapet.
 function upper(x,w,z,roof,back,stair,t,id){
  const foot=back?8.35:4.47,n=back?2:3,dy=(roof-foot-.97)/n;
  B(x,(foot+roof)/2,z,w,roof-foot,t,white,'brick');
  B(x,roof-.27,z+.09,w,.47,.31,stone,'crete');B(x,roof+.054,z+.14,w,.14,.42,iron);
  B(x,roof-.58,z+.042,w,.14,.22,dark);
  const inset=stair?2.53:.38,span=w-inset-.46,cx=x+(inset-.46)/2;
  if(stair){
   const h=roof-foot+1.11,sx=x-w/2+1.25;
   B(sx,foot+h/2,z+.49,2.41,h,1.59,white,'brick');B(sx,foot+h,z+.61,2.49,.22,1.89,stone,'crete');
   B(sx,foot+h*.5,z+.52,1.1,h-1.32,.1,dark);
   for(let j=0;j<2*n;j++){
    const y=foot+.81+(j+.5)*(h-1.69)/(n*2);
    Q(sx,y,z+.54,.91,(h-1.69)/(n*2)-.08,white,'bay'+(j===3?7:1),j===3?.7:0,3);
    B(sx,y,z+.61,.052,(h-1.69)/(n*2),.14,bronze);
   }
   for(let a of [-1,1])B(sx+a*.65,foot+h*.5,z+.7,.19,h-1.03,.3,stone,'crete');
  }
  const count=max(3,round(span/(id%2?1.29:1.59))),pitch=span/count;
  for(let j=0;j<n;j++){
   const y=foot+dy*(j+.6),h=dy*.59;
   B(cx,y,z+.088,span,h+.31,.18,iron);
   B(cx,y-h*.5-.145,z+.41,span+.24,.2,.55,stone,'crete');
   B(cx,y+h*.5+.156,z+.31,span+.19,.19,.47,metal,'crete');
   Q(cx,y-h*.5-.37,z+.012,span+.08,.22,'#654436','brick');
   for(let i=0;i<count;i++){
    const tx=cx-span*.5+(i+.5)*pitch,kind=(i*11+j*13+id*3+floor(i*j*1.2))%8;
    Q(tx,y,z+.106,pitch-.08,h,white,'bay'+kind,kind<5?0:kind===6?.48:.84,3);
    b=near;B(tx-pitch*.5+.02,y,z+.24,.086,h+.13,.16,id%2?bronze:metal);
    if(i===count-1)B(tx+pitch*.5-.038,y,z+.24,.086,h+.13,.16,metal);
    if(i%3===0&&!back)B(tx,y,z+.21,.043,h,.091,metal);b=base;
   }
   B(cx,y+h*.242,z+.233,span,.082,.15,id%2?bronze:metal);
   if(j===0&&!back&&id%3===0){
    B(cx,y-.96,z+.94,span+.21,.21,1.01,stone,'crete');B(cx,y-.04,z+.93,span,.084,.081,metal);
    b=near;for(let i=0;i<=count*4;i++)B(cx+(i/(count*4)-.5)*span,y-.49,z+.91,.038,.86,.057,iron);b=base;
   }
  }
  for(let a of [-1,1])B(cx+a*(span*.5+.124),(roof+foot-.45)/2,z+.36,.244,roof-foot-.45,.52,id%2?stone:white,id%2?'crete':'brick');
  // Rainwater stack and clips
  const pipe=x+w*.5-.13;
  B(pipe,(roof+4.4)/2,z+.54,.127,roof-4.4,.14,'#48433d');
  b=near;for(let y=5.09;y<roof;y+=1.54)B(pipe,y,z+.58,.201,.079,.61,iron);b=base;
  if(id%2){
   B(cx,roof+.52,z-.69,2.45,1.11,1.44,metal);B(cx,roof+1.11,z-.58,2.59,.15,1.67,iron);
   Q(cx,roof+.53,z-.67,2.35,.89,white,'grill');
  }else for(let s of [-1,1]){
   B(cx+s*.4,roof+.4,z-1.18,.42,1,.42,metal);B(cx+s*.4,roof+.93,z-1.1,.58,.12,.58,dark);
  }
  if(id%3!==1){
   const ax=cx+.51,ay=roof+2.8+(id%3)*.44;
   B(ax,(roof+ay)/2,z-.57,.062,ay-roof,.062,metal);
   for(let j=0;j<2;j++){
    const y=ay-j*.91;B(ax,y,z-.55,2.22,.053,.074,iron);
    for(let q=-3;q<4;q++)B(ax+q*.33,y,z-.21,.038,.043,.83,iron);
    B(ax-.98,y,z-.54,.043,.69,.072,metal);
   }
  }
 }
 function pier(x,z,back,cornerPost=false){
  const w=cornerPost?.8:.62;
  B(x,2.12,z,w,4.24,back?2.61:1.93,stone,'crete');B(x,.33,z+.032,w+.057,.66,.64,metal,'tile');
  B(x,1.84,z+.013,w-.083,2.35,.04,'#a58467','tile');
  for(let y of [.73,2.96])B(x,y,z+.019,w-.07,.13,.05,'#63352c','tile');
  B(x,3.92,z+.06,w+.28,.41,.71,stone,'crete');
  for(let j=0;j<3;j++)B(x,3.51+j*.13,z+.034,w+.03+j*.08,.13,.64,'#998572','crete');
 }
 function trade(x,w,z,i,back){
  const [, ,bg,,trim,t]=shops[i],frame=i%2?bronze:'#89827a';
  const l=x-w*.5,r=x+w*.5;
  // Shadow box. The returns, dividing walls and soffit close all grazing angles.
  B(x,1.94,z-1.23,w,3.88,.62,iron);B(x,.044,z+.023,w,.088,1.36,metal,'crete');
  B(x,3.28,z+.065,w,.94,1.42,dark);B(x,3.28,z+.096,w-.06,.89,.092,bg);
  Q(x,3.28,z+.105,w-.16,.825,white,'band'+i,i===12?.73:t<0?.115:i===1||i===3?1.38:i===2?1.17:.77,5);
  for(let y of [2.824,3.731])B(x,y,z+.113,w,.048,.18,frame);
  if(t<0){
   B(x,1.43,z-.077,w,2.84,1.25,metal);Q(x,1.43,z-.06,w-.16,2.72,white,'sh'+(-1-t),.13);
   B(x,.125,z+.004,w,.14,.2,metal);B(x,2.68,z+.035,w,.21,.32,iron,'fins');
   for(let a of [-1,1]){
    B(x+a*(w/2-.08),1.36,z+.04,.154,2.6,.17,iron);
    B(x+a*.77,.24,z+.03,.32,.085,.091,metal);
   }
   b=detail;
   for(let j=0;j<3;j++)Q(l+.47+j*.313,1.1+(j%2)*.34,z-.047+j*.006,.354,.56,white,'bill'+(i+j)%4,.13);
   B(r-.43,.195,z+.05,.127,.19,.145,bronze);b=base;
   return;
  }
  // Double doors to Woolworths; narrower aluminium frames elsewhere.
  const door=t===1?2.25:1.21,dLeft=i%2===0,dx=t===1?x:dLeft?l+door/2+.16:r-door/2-.16;
  const windows=t===1?[[x-(w+door)/4,(w-door)/2],[x+(w+door)/4,(w-door)/2]]:[[x+(dLeft?1:-1)*(door+.14)*.5,w-door-.18]];
  Q(x,1.432,z-1.19,w,2.77,white,'room'+t,.98,1);
  B(x,2.64,z+.031,w,.275,.31,bg,'fins');B(x,2.473,z+.05,w,.041,.17,trim,null,.73);
  for(let [cx,cw] of windows){
   B(cx,.285,z+.023,cw,.57,1.31,bg,'tile');B(cx,.596,z+.072,cw,.085,.24,frame);
   B(cx,.13,z+.05,cw,.168,.28,metal);Q(cx,1.555,z-.303,cw-.06,1.925,white,t===1&&cx>x?'chart':'stock'+t,1.02,2);
   const n=t===1?2:3;
   for(let q=0;q<=n;q++)B(cx+cw*(q/n-.5),1.54,z+.037,.073,1.91,.113,frame);
   B(cx,2.189,z+.026,cw,.053,.097,frame);
   // Fine white glints in the bead, and a tube in the reveal.
   b=detail;B(cx,2.378,z-.44,cw*.84,.036,.065,paper,null,1.21,5);
   for(let q=0;q<n;q++)Q(cx+cw*(q/n-.5)+.025,1.54,z+.04,.009,1.8,paper,null,.105);
   b=base;
  }
  B(dx,1.235,z-.099,door,2.39,.17,iron);Q(dx,1.36,z-.085,door-.11,2.04,white,'door'+(t===0?0:t===1?1:2),.54,1);
  B(dx,.197,z-.048,door,.29,.18,frame,'fins');B(dx,1.012,z-.045,door,.109,.124,frame);
  for(const sign of [-1,1])B(dx+sign*door*.5,1.27,z+.024,.094,2.54,.22,frame);
  if(t===1)B(dx,1.24,z+.024,.092,2.41,.22,frame);
  else Q(dx,1.65,z-.041,.341,.362,white,'entry',.39);
  b=detail;for(let side of t===1?[-1,1]:[1]){
   const px=dx+side*(t===1?.14:door*.29);B(px,1.16,z+.056,.046,.52,.055,bronze);
   for(let y of [.93,1.39])B(px,y,z+.039,.047,.056,.18,metal);
  }b=base;
 }
 function blade(x,y,z,t){
  B(x,y,z+.86,.169,1.25,1.24,iron);B(x,y+.68,z+.88,.213,.089,1.91,metal);
  for(let s of [-1,1])corner(x+s*.094,z+.24,s,()=>Q(0,y,0,1.19,1.19,white,'flag'+t,1.08,5));
 }
 function endWall(x,sign,depth,h,back,main){
  // Bookends close the entire surveyed depth, including the service alley ends.
  const dz=depth/2;
  B(x-sign*.5,h/2,0,.947,h,depth,white,'brick');
  corner(x-.026*sign,-dz,sign,()=>{
   // The brick cheek is recessed 26 mm to house the enamel and pasted bills.
   Q(0,1.68,.002,depth-.17,3.36,'#c1aa95','tile');
   Q(0,2.85,.009,min(3.78,depth-.38),.608,white,'band'+(main?20:19),.19);
   Q(0,4.63,.005,depth-.06,.33,stone,'crete');Q(0,h-.21,.005,depth-.02,.41,stone,'crete');
   Q(0,8.74,.007,depth*.56,5.57,'#855d4c','fins');Q(0,8.9,.012,depth*.46,3.63,white,'sun',.16);
   if(!main){Q(0,1.22,.008,1.61,2.42,metal,'fins');Q(0,1.95,.013,1.37,.28,white,'band23',.19)}
   for(let j=0;j<3;j++)Q((main?-.71:-1.78)+j*.33,1.38+j%2*.33,.018+j*.003,.382,.577,white,'bill'+(j+(sign>0?1:0)),.087);
  });
 }
 function walk(side){
  const back=!side,west=side===1,L=back?43:46.56,depth=back?7.4:4.7;
  orient(back?-17.5:west?-39:4,back?-376.88:-346.28,back?1:0,side);
  const label=back?'Clock court':west?'Western parade':'Eastern parade';
  b=base=batch(label);near=batch(label+' • joinery',86);detail=batch(label+' • ironmongery',37);
  const units=back?[0,1,2,3,4]:west?[5,6,7,8,9,10]:[11,12,13,14,15,16];
  const sizes=back?[7.26,9.95,8.58,9.95,7.26]:west?[7.26,8.3,6.65,8.2,9.08,7.07]:[7.56,6.9,7.44,8.81,8.14,7.71];
  const heights=back?[15.17,15.88,15.15,15.88,15.17]:west?[14.4,14.4,14.97,14.97,14.97,13.85]:[14.1,15.2,15.2,14.3,14.3,14.3];
  const f=back?-1.47:-.108,upperZ=back?-1.78:-.7,lip=back?-.031:1.62;
  B(0,2.32,f-1.76,L-.12,4.64,depth+f-1.76,white,'brick');
  // Leave a 2 mm construction tolerance on both passage-side soffit ends.
  const run=back?L:L-.004;
  B(0,4.24,lip,run,.716,lip-upperZ+1.06,stone,'crete');
  B(0,4.537,lip+.015,run,.176,.27,metal);B(0,3.96,lip+.021,run,.117,.11,iron);
  B(0,3.833,lip-.091,run,.137,lip-f+.14,'#886b4a','fins');
  for(let j=0;j<2;j++)Q(0,4.126+j*.136,lip+.014,run,.1,j?gold:'#b04225','tile',.2);
  if(back)B(0,6.51,upperZ,42.88,4.09,depth+upperZ,white,'brick');
  let p=-L/2;
  for(let j=0;j<units.length;j++){
   let i=units[j],w=sizes[j],x=p+w/2,h=heights[j],t=shops[i][5];
   const first=j===0,last=j===units.length-1;
   // Stop the carcass inside the cheek; the full-width canopy caps the joint.
   upper(x+(first?.03:last?-.03:0),w-((first||last)?.06:0),upperZ,h,back,!back&&((west&&[0,3].includes(j))||(!west&&[1,4].includes(j))),depth+upperZ,i);
   const a=p+(first?1.04:.37),d=p+w-(last?1.04:.37);
   trade((a+d)*.5,d-a,f,i,back);
   if(!first){
    pier(p,back?-.63:.036,back);
    B(p,3.629,lip-.019,.4,.32,lip+.52,stone,'crete');
    if(i%2===1){
     b=detail;const v=back?-.524:.114;
     B(p,1.57,v,.369,.574,.059,metal);Q(p,1.65,v+.004,.299,.245,white,'grill');B(p,1.38,v+.011,.22,.114,.042,bronze);b=base;
    }
   }
   for(let s of [-1,1]){
    B(x+s*w*.248,3.748,lip-.351,1.687,.092,.293,metal);
    B(x+s*w*.248,3.686,lip-.393,1.565,.062,.213,i%3?paper:ice,null,1.46,5);
   }
   if(i===8)blade(x+w*.33,5.54,1.05,t);
   else if(!back&&t>=0&&(j%2===0||i===9||i===14))blade(x-w*.27,5.44,1.05,t);
   if(!back&&t<0){
    B(x,5.028,.056,1.49,.861,.94,'#b6ada0');Q(x-.31,5.028,.062,.746,.746,white,'fan');Q(x+.41,5.037,.064,.482,.713,white,'grill');
    B(x+.81,4.805,.04,.065,.65,.109,metal);
   }
   if((back&&(first||last))||(!back&&j===2)){
    B(x,4.248,lip+.023,4.18,.573,.171,iron);Q(x,4.248,lip+.026,4.107,.524,white,'band'+(back?18:17),.68,5);
   }
   p+=w;
  }
  for(let s of [-1,1]){
   const main=s===-side;
   endWall(s*L/2,s,depth,heights[s<0?0:heights.length-1],back,main);
   pier(s*(L/2-.65),back?-.2:.036,back,true);
   if(!back){
    const x=(L*.5-1.7)*s;B(x,5.09,.12,3.25,.65,.94,iron);Q(x,5.09,.135,3.15,.549,white,'band19',.41);
   }
  }
  if(back)tower();
 }
 walk(0);walk(1);walk(-1);
 const visible=[];
 for(const part of batches){
  const {p,col,tile,uv,style,idx,name,range}=part,g=new T.BufferGeometry();
  for(const [k,data,n] of [['position',p,3],['color',col,3],['patchUV',tile,4],['uv',uv,2],['fitting',style,3]])g.setAttribute(k,new T.Float32BufferAttribute(data,n));
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,mat);mesh.name='Jubilee Square • '+name;mesh.matrixAutoUpdate=false;
  mesh.receiveShadow=part!==movement;mesh.castShadow=!range&&part!==movement;scene.add(mesh);
  visible.push({mesh,range,box:g.boundingBox});
 }
 const handGeo=visible[0].mesh.geometry,handPos=handGeo.attributes.position;
 let previous=-1;
 function setTime(seconds){
  if(seconds===previous)return;previous=seconds;
  for(const {period,l,w,z,start,A,D} of hands){
   const angle=TAU*seconds/period,u=sin(angle),v=cos(angle);
   for(let i=0;i<4;i++){
    const h=i<2?-.36:l,j=(i===0||i===3?-w:w)*(i<2?1:.71),x=h*u+j*v;
    handPos.setXYZ(start+i,-17.5+A*x+D*z,23.25+h*v-j*u,-380.58-D*x+A*z);
   }
  }
  handPos.needsUpdate=true;
 }
 setTime(67320);
 return function update({camera,clock=67320,day=0,time=0,wet=0,reduced=false,shower=0}){
  setTime(clock);weather.set(day,wet,reduced?0:time,shower);
  const pos=camera.position;
  for(const {mesh,range,box} of visible){
   const d=box.distanceToPoint(pos);mesh.visible=d<(range||430);
   mesh.castShadow=!range&&mesh.geometry!==handGeo&&d<150;
  }
 };
}
