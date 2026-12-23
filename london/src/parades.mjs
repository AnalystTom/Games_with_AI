// Street walls for the joined walk. Dimensions in metres. A plot has a real
// shop recess, two planes of stock, a signwriter's fascia and a run of bays.
// Everything, including the lettering, is drawn here; no font or image loads.
import * as T from 'three';
import {LitMatte} from './pbr.mjs';
import {addresses,letter,fascia} from './shopSigns.mjs';
const {PI,cos,sin,min,max,round,floor,ceil,abs}=Math;
const stream=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
const gold='#edc476',milk='#fff0cd',ink='#192028',paper='#f3e3bf';
const W=4096,H=3456;
// Each trade has four liveries. The number in a livery selects joinery,
// typography, highlights and matching paint for the Dutch blind / stallriser.
const trade=[
 ['BOOKSELLERS',[0,'FAWN & FOLIO'],[1,'Low Quarto'],[2,'BRACKEN BOOKS'],[5,'Margin Notes']],
 ['BESPOKE CLOTHIERS',[2,'SALT & LOOM'],[0,'PENHALLOW'],[4,'Bramble Row'],[8,'TACK STUDIO']],
 ['BREAD & PATISSERIE',[3,'Petal & Rye'],[4,'HONEYCRUST'],[9,'Flour Finch'],[7,'Bun Bureau']],
 ['FLOWERS',[0,'Ivy & Ember'],[3,'Pink Moss'],[6,'STEM THEORY'],[5,'Meadow Jar']],
 ['PUBLIC HOUSE',[1,'THE BRASS FINCH'],[0,'THE LOST CAB'],[2,'THE GILDED HARE'],[10,'THE BLUE ANVIL']],
 ['WATCHES & FINE JEWELS',[2,'V E R L I N'],[1,'CLOVELY'],[0,'WREN & SON'],[4,'HALLINGFORD']],
 ['COFFEE ROASTERS',[4,'SEVEN BEANS'],[8,'RUSH HOUR'],[6,'Filter Works'],[5,'KETTLE YARD']],
 ['COLLECTIONS',[3,'Belle Saison'],[2,'A V E I L'],[5,'LARK CLUB'],[7,'WAVEFORM']],
 ['EDITIONS',[7,'Paper Tigers'],[8,'INK INDEX'],[6,'Overprint'],[11,'TINT ROOM']],
 ['PERFUMERS',[0,'FERN & FLINT'],[3,'Rose Linen'],[2,'VESPERS'],[9,'Juniper Muse']],
 ['CYCLE WORKS',[8,'CADENCE LAB'],[10,'RIM & ROAD'],[5,'Backpedal'],[6,'RIDE UNIT']],
 ['TOYS & GAMES',[1,'THE TIN BEAR'],[0,'Fox in a Box'],[10,'TOY MERCHANTS'],[9,'Little Wonders']],
 ['LONDON',[2,'CROWN MEWS'],[0,'SEDGEWICK HALL'],[1,'THE ALBION ROOMS'],[2,'ASHLAR HOUSE']],
 ['STUDIOS',[11,'FORM / FIELD'],[6,'LOFT 27'],[8,'UNIT : SIX'],[2,'CAIRN YARD']],
 ['KITCHEN & BAR',[1,'Chilli Lantern'],[7,'NOODLE PRESS'],[8,'Sizzle Club'],[10,'Prawn & Pearl']],
 ['FINE FOODS',[0,'ACORN STORES'],[10,'PORTER’S PANTRY'],[1,'Fig & Barrel'],[4,'GOLDEN PEAR']]
];
const coats=[
 ['#184940',milk,gold],['#751d30',milk,gold],['#19273b','#ffe4a7','#bb995c'],['#e9aea4','#532436','#fff3d1'],
 ['#eed3a3','#4f241b','#946331'],['#11666b','#fff7c4','#ecb056'],['#2648b3','#f7f6d6','#6adde2'],['#ea5032','#fff8e9','#48142b'],
 ['#1e222b','#eeff63','#fff4da'],['#ffd257','#34213e','#b14129'],['#284e7c','#f7dfb1','#97c6e1'],['#6b49a9','#ffffff','#ffc1d7']
];
const fillHex=s=>parseInt(s.slice(1),16);
const signs=trade.flatMap(([caption,...a],i)=>a.map(([paint,name])=>({caption,name,paint,i,colour:fillHex(coats[paint][0])})));

// Drawing primitives use top-left coordinates. Keep the padding *inside* the
// tile; contracting the sampling rect by a few pixels also pads lower mips.
function paintBook(compact){
 const canvas=document.createElement('canvas'),scale=compact?.5:1;
 canvas.width=W*scale;canvas.height=H*scale;
 const c=canvas.getContext('2d'),R=stream(268421),pick=a=>a[floor(R()*a.length)],book={};
 c.scale(scale,scale);
 function tile(key,x,y,w,h,fn){
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();fn(w,h);c.restore();
  book[key]=[x+3,y+3,w-6,h-6];
 }
 function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
 function oval(x,y,r,t,k,a=0){c.fillStyle=k;c.beginPath();c.ellipse(x,y,r,t,a,0,2*PI);c.fill()}
 function dot(x,y,r,k){oval(x,y,r,r,k)}
 function ring(x,y,r,k,w=2){c.beginPath();c.arc(x,y,r,0,2*PI);c.lineWidth=w;c.strokeStyle=k;c.stroke()}
 function line(x,y,u,v,k,w=2){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=k;c.stroke()}
 function poly(k,...p){c.fillStyle=k;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()}
 function grad(x,y,u,v,...cs){let g=c.createLinearGradient(x,y,u,v);cs.forEach((k,i)=>g.addColorStop(i/(cs.length-1),k));return g}
 const vert=(y,h,...cs)=>grad(0,y,0,y+h,...cs),across=(x,w,...cs)=>grad(x,0,x+w,0,...cs);
 function glow(x,y,r,col='#ffb546aa'){let g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'#ffd58900');rect(x-r,y-r,2*r,2*r,g)}
 function light(x,y,r=3){glow(x,y,r*6);dot(x,y,r*1.35,'#ffad40');dot(x,y,r,'#ffffde')}
 function text(s,x,y,size,w,k,font='Georgia',weight='bold'){
  c.fillStyle=k;c.font=`${weight} ${size}px ${font}`;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,w);
 }
 function border(x,y,w,h,col,t=1){c.lineWidth=t;c.strokeStyle=col;c.strokeRect(x,y,w,h)}
 function relief(x,y,w,h,k){rect(x,y,w,h,k);rect(x,y,w,2,'#fff3ce89');rect(x,y,2,h,'#fffff446');rect(x,y+h-2,w,2,'#200f0c80');rect(x+w-2,y,2,h,'#250e0b50')}
 function star(x,y,r,k,n=5){let p=[];for(let j=0;j<2*n;j++){let a=j*PI/n,t=r*(j%2?.42:1);p.push(x+t*sin(a),y-t*cos(a))}poly(k,...p)}
 function rosette(x,y,r,dark,lit){dot(x,y,r,dark);ring(x,y,r*.94,lit,1.5);for(let j=0;j<8;j++){let a=j*PI/4;oval(x+cos(a)*r*.44,y+sin(a)*r*.44,r*.32,r*.128,lit,a)}dot(x,y,r*.18,lit)}
 function brick(col,stone=false){
  const h=stone?48:9.6,w=stone?128:25.6;
  rect(0,0,256,384,col);
  for(let j=0;j<round(384/h);j++)for(let i=-(j%2)*.5;i<256/w;i++){
   let x=i*w,y=j*h;
   c.globalAlpha=R()*(stone?.065:.22);rect(x,y,w,h,R()>.53?'#ffe5c3':'#290e0a');c.globalAlpha=1;
   rect(x,y,w,stone?2:1.05,stone?'#47352275':'#ecd9b778');rect(x,y,stone?1.5:1,h,stone?'#46332369':'#dfc8a773');
   if(stone)rect(x,y+2,w,2,'#fffced9b');
  }
  for(let j=0;j<53;j++)rect(R()*256,0,R()*10,384,R()>.5?'#36170609':'#fff5cb08');
 }
 // Glass is identified by half-coverage in this part of the atlas only. The
 // surrounding frame, including curved tracery, stays opaque under relighting.
 const bays=['#944c39','#a48a62','#b25940','#8e523a','#e1d1b5','#d2bca4','#ebdeca','#d69c77','#a45133','#754339','#443634','#283f50','#42616b','#735142','#46505c','#d6c2a4'];
 for(let i=0;i<16;i++)tile('bay'+i,i*256,0,256,384,()=>{
  const stone=i>=4&&i<=7||i===15,industrial=i>=8&&i<=10,office=i===11||i===12;
  const arch=[2,4,7,8,15].includes(i),segment=i===0||i===9;
  const width=office?246:industrial?201:[5,6,15].includes(i)?134:i===1?118:145;
  const x=128-width/2,right=x+width,top=office?9:industrial?49:i===1?65:58,bottom=office?316:industrial?342:316;
  const dark=industrial||office||i===3||i===7||i===15,frame=dark?'#252d32':'#e9e3d4',stonework=i===7?'#af674b':i===3?'#c5ad85':'#e2d4ba';
  if(!office&&i!==14)brick(bays[i],stone);else rect(0,0,256,384,bays[i]);
  if(i===13){
   for(let j=0;j<5;j++)rect(R()*240,0,20,384,'#1c142445');
   rect(0,0,256,384,vert(0,384,'#150a1644','#12090900','#281f2444'));return;
  }
  if(i===14)for(let n=0;n<256;n+=16){rect(n,0,2,384,'#22212a');rect(n+2,0,2,384,'#65717a')}
  if(stone||i===2||i===3){
   for(let a of [0,256]){
    if(i===5||i===15){
     rect(a-27,0,54,384,'#3424165c');rect(a-22,0,44,384,across(a-22,44,'#9d876f',milk,'#d6c3a3','#997f66'));
     for(let j=-3;j<=3;j++)rect(a+j*5-1,69,2,217,'#56391d64');
     for(let y of [29,40,53,285,299,307])relief(a-26,y,52,10,stonework);
     rosette(a,48,13,'#70553f',milk);
    }else if(i!==6)for(let j=0;j<8;j++)relief(a-(j%2?15:21),j*48,2*(j%2?15:21),46,i===3?'#864732':stonework);
   }
  }
  const rise=arch?width/2:segment?24:0;
  function path(d,dy=0){
   let p=new Path2D(),l=x-d,r=right+d,t=top-d+dy,b=bottom+d+dy;
   p.moveTo(l,b);p.lineTo(l,t+rise);
   if(arch)p.bezierCurveTo(l,t+rise*.44,128-(width*.5+d)*.56,t,128,t),p.bezierCurveTo(128+(width*.5+d)*.56,t,r,t+rise*.44,r,t+rise);
   else if(segment)p.quadraticCurveTo(128,t-rise,r,t+rise);else p.lineTo(r,t);
   p.lineTo(r,b);p.closePath();return p;
  }
  function outline(n,k,dy){c.fillStyle=k;c.fill(path(n,dy))}
  outline(office?4:18,'#30190f55',7);
  if(!office){
   const surround=stone||i===2||i===14;
   if(surround){outline(15,stonework);outline(12,'#887057');outline(9,stonework)}
   if(arch){
    for(let j=0;j<15;j++){
     let a=(j+.04)*PI/15,b=(j+.96)*PI/15,r=width/2+2,t=r+(j===7?29:17),y=top+rise;
     poly(j===7?milk:i===8?j%2?'#cb936a':'#b36949':j%2?stonework:'#c9b799',128+r*cos(a),y-r*sin(a),128+t*cos(a),y-t*sin(a),128+t*cos(b),y-t*sin(b),128+r*cos(b),y-r*sin(b));
    }
   }else if(!industrial){
    if(i===0||i===1||i===3){
     for(let j=-5;j<=5;j++){let u=width/11;poly(j%2?'#a56440':'#824532',128+(j-.45)*u,top+rise,128+(j-.45)*u*1.19,top-18,128+(j+.45)*u*1.19,top-18,128+(j+.45)*u,top+rise)}
    }else{
     rect(x-21,top-21,width+42,16,'#48372477');relief(x-24,top-27,width+48,9,stonework);
     relief(x-19,top-19,width+38,10,stonework);
     if(i===5)for(let j=0;j<13;j++)relief(x-16+j*13,top-17,7,8,'#ebdabe');
    }
   }
   if(arch||segment||i===3){poly('#846142',114,top-23,144,top-23,138,top+10,120,top+10);poly(stonework,114,top-25,142,top-25,136,top+6,120,top+6)}
  }
  outline(6,'#221d20');outline(1,frame);
  c.save();c.clip(path(-5));c.clearRect(0,0,256,384);rect(0,0,256,384,'#19304480');
  const bars=industrial?i===8?5:4:office?i===11?2:1:i===1||i===6?1:i===0||i===5||i===15?3:2;
  const rows=industrial?5:office?1:i===1||i===6?2:4;
  const bar=(a,b,w,h)=>{rect(a-1,b-1,w+2,h+3,'#151621');rect(a,b,w,h,frame);if(dark)rect(a,b,w>h?w:1.5,w>h?1.5:h,'#68727b')};
  for(let j=1;j<bars;j++)bar(x+j*width/bars-1.5,top+rise,industrial?3:office?5:2.6,bottom-top-rise);
  for(let j=1;j<rows;j++)bar(x,top+rise+j*(bottom-top-rise)/rows-1,width,j*2===rows?7:3);
  if(arch){for(let j=1;j<8;j++)line(128,top+rise,128+cos(j*PI/8)*rise,top+rise-sin(j*PI/8)*rise,frame,3);ring(128,top+rise,rise*.43,frame,4)}
  if(rise)bar(x,top+rise-2,width,6);
  c.restore();
  if(office){
   rect(0,318,256,66,vert(318,66,'#141e28','#576271',i===11?'#2a353f':'#254753','#111b29'));
   for(let y of [319,326,361,375])rect(0,y,256,2,'#809295');
   for(let x of [0,249])rect(x,0,7,384,across(x,7,'#172130','#96afb6','#39444e'));
  }else{
   rect(x-23,bottom+12,width+46,28,vert(bottom+12,28,'#27120da1','#27120d00'));
   relief(x-15,bottom+6,width+30,10,stonework);relief(x-19,bottom+5,width+38,6,i===10?'#68717b':stonework);
   if(i===2||stone){for(let a of [x,right])relief(a-7,bottom+16,14,16,stonework);relief(x+11,340,width-22,29,bays[i]);
    if(i!==6){border(x+16,344,width-32,18,'#84694d',1.8);rosette(128,354,12,'#937759',milk)}
   }
   rect(0,0,256,24,vert(0,24,'#31140848','#17101500'));
  }
 });
 // Joinery, fanlights, brass furniture and the cast balusters. White paint in
 // these tiles is multiplied by the colour of the house or shop at the vertex.
 const part=(n,key,fn,count=1)=>tile(key,n*256,384,256*count,384,fn);
 for(let i=0;i<4;i++)part(i,'door'+i,()=>{
  const k=['#254741','#782530','#1e2a3b','#413232'][i];
  rect(0,0,256,384,'#181820');relief(9,0,238,384,k);
  rect(25,12,206,54,vert(12,54,'#432619','#e0b571'));for(let j=0;j<9;j++)line(128,66,20+j*27,12,ink,3);
  oval(128,63,32,17,k);ring(128,66,26,gold,2);
  relief(10,65,236,12,k);
  if(i===1||i===2){
   for(let x of [24,134])for(let [y,h] of [[85,129],[224,45],[280,74]]){relief(x,y,98,h,'#100f15');relief(x+6,y+5,86,h-10,k);border(x+8,y+8,82,h-16,'#ffffff33',2)}
   ring(128,185,15,'#c5974e',6);dot(128,170,8,gold);
  }else{
   relief(24,82,208,171,ink);rect(30,87,196,161,grad(0,90,54,239,'#437086','#243238','#be864d','#432f28'));
   for(let j=0;j<6;j++)rect(37+j*32,105,18,120,'#19161e68');
   poly('#bbdeff36',33,87,151,87,61,247,31,247);border(38,96,180,140,'#dbbd87',2);
   rosette(128,151,26,'#382314',gold);text(i?'EST. 1963':'EST. 1928',128,192,12,126,milk,'Georgia');relief(27,262,202,94,k);border(36,269,184,77,'#ccad7499',2);
  }
  relief(80,275,96,15,vert(275,15,'#633715',milk,'#ad7e3d'));rect(87,283,82,3,'#241d1a');
  dot(27,215,12,'#733f20');dot(27,214,9,gold);dot(24,210,4,milk);relief(18,358,220,19,'#8b714a');
 });
 part(4,'iron',()=>{
  for(let y of [11,37,279,364])relief(0,y,256,12,ink);
  for(let n=0;n<4;n++){
   let x=n*64;rect(x,10,6,364,'#191a23');rect(x+1,10,2,364,'#737476');
   for(let s of [-1,1]){oval(x+34,157+67*s,23,39,ink);c.globalCompositeOperation='destination-out';oval(x+34,157+67*s,17,33,ink);c.globalCompositeOperation='source-over'}
   poly(ink,x+2,158,x+34,112,x+65,158,x+34,199);dot(x+34,159,10,'#b08d50');ring(x+34,326,24,ink,6);
  }
 });
 part(5,'pier',()=>{
  rect(0,0,256,384,across(0,256,'#836e62','#faf4dd','#e9dcbe','#f9e8cd','#938475'));
  for(let j=0;j<8;j++){let x=24+j*27;rect(x,74,19,239,across(x,19,'#796b5c','#e3d8bc','#fffcf3'))}
  for(let y of [0,15,52,62,310,322,345,370])relief(0,y,256,11,'#ece5d7');
  for(let x of [43,128,213])rosette(x,37,19,'#605b58','#fffdeb');
 });
 part(6,'plinth',()=>{
  rect(0,0,256,384,'#dedcdc');relief(7,31,242,300,'#565259');relief(13,51,230,258,'#ededec');border(17,65,222,229,'#aba49b',4);
  rect(0,331,256,53,'#6d6d70');relief(0,318,256,17,'#d0cbca');
 });
 part(7,'stoneRail',()=>{
  for(let j=0;j<5;j++){const x=25+j*51.2;let k=across(x-21,42,'#67503c',milk,'#d1bda0','#68513e');
   poly(k,x-21,56,x+21,56,x+9,126,x+10,163,x+21,223,x+16,253,x+8,276,x+16,312,x-16,312,x-8,276,x-16,253,x-21,223,x-10,163,x-9,126);
   for(let y of [67,122,270,298])relief(x-19,y,38,15,'#c3af97');
  }
  relief(0,9,256,56,'#d0bda3');relief(0,311,256,70,'#d8c2a4');rect(0,66,256,58,vert(66,58,'#30180c7d','#30180c00'));
 });
 function paste(x,y,s,a,i){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);let k=['#f5643b','#00a997','#faea80','#e784b8'][i];
  rect(-2,1,92,139,'#0e1018bb');rect(0,0,90,137,k);rect(4,5,82,126,ink);
  text(['FLUX','RUSH','DUB','POP'][i],45,24,34,76,k,'Arial');
  for(let j=7;j>=0;j--)dot(45,74,j*4.25+3,j%2?k:ink);star(45,74,18,paper);
  text(['LECTURE','ALL NIGHT','LIVE SET','ART SHOW'][i],45,115,15,76,milk,'Arial');rect(0,61,90,3,'#ffe7d334');poly('#c9bea9',74,137,90,122,90,137);c.restore();
 }
 part(8,'shutter',()=>{
  rect(0,0,512,384,'#626868');
  for(let j=0;j<384;j+=8)rect(0,j,512,8,vert(j,8,'#171f28','#abaaa5','#777d7f','#575657'));
  for(let j=0;j<80;j++)rect(R()*512,R()*384,2+R()*9,R()*133,'#342a231e');
  rect(0,0,512,384,vert(0,384,'#141116b3','#220e1100','#2b1c2238','#140c16b3'));
  rect(0,0,512,384,across(0,512,'#191419b6','#1a111400','#1a0c1100','#191419b6'));
  for(let j=0;j<3;j++){
   c.save();c.translate(164+j*62,277-j*13);c.transform(1,-.4,-.21,1,0,0);
   c.font='italic 900 104px Arial';c.textAlign='center';c.strokeStyle='#171721';c.lineWidth=14;c.strokeText('ZIP'[j],0,0);
   c.strokeStyle='#e0dcd1';c.lineWidth=5;c.strokeText('ZIP'[j],0,0);c.restore();
  }
  paste(389,131,.65,.08,1);paste(410,168,.54,-.04,2);rect(0,361,512,23,ink);
 },2);
 part(10,'mural',()=>{
  rect(0,0,512,384,'#242041');for(let j=0;j<7;j++)ring(144,179,214-j*28,['#f25938','#f29e46','#ffd68d','#181d34','#199eac','#20617f','#363566'][j],28);
  poly('#163042',85,384,202,244,179,130,231,47,333,85,381,183,338,242,391,384);
  poly('#dd512d',164,119,175,11,275,91,387,47,360,163,321,278,242,245,210,172);
  poly('#ff9741',164,119,175,11,197,105,275,91,231,158,293,231,242,245,210,172);
  poly('#7b2540',307,120,375,65,354,139);poly(milk,188,155,256,187,290,222,330,166,380,154,333,242,300,280,242,231);
  for(let x of [231,324]){oval(x,151,18,10,ink,x<260?.37:-.37);dot(x,149,4,milk)}
  poly(ink,272,215,313,210,292,232);for(let j=0;j<40;j++)rect(0,j*10,512,1,'#29152359');
  for(let j=0;j<30;j++)rect(R()*512,R()*384,2,R()*40,'#e4d9b284');
  paste(12,191,.83,-.06,0);paste(69,213,.86,.1,3);paste(399,220,.96,-.08,2);
 },2);
 tile('date',3072,384,512,192,()=>{
  rect(0,0,512,192,'#c6b39a');relief(9,11,494,168,'#ecdac0');border(22,22,468,143,'#9c8261',5);
  for(let x of [83,429])rosette(x,93,46,'#8f7861',paper);text('1897',256,102,82,200,'#876847');text('1897',256,98,82,200,'#4c433c');
 });
 tile('fringe',3072,576,512,192,()=>{
  for(let j=0;j<8;j++){let k=j%2?'#fff0d8':'#ffffff';rect(j*64,0,64,120,k);oval(j*64+32,116,32,61,k);rect(j*64,0,64,116,across(j*64,64,'#15060b4a','#fff6d600','#230b151c'))}
  rect(0,28,512,9,'#ecc385');
 });
 tile('flag',3584,384,512,192,()=>{
  rect(0,0,512,192,'#1e3768');for(let s of [-1,1]){let a=s>0?0:192;line(0,a,512,192-a,'#fff7e7',36);line(0,a,512,192-a,'#bb1536',13)}
  for(let [w,k] of [[64,'#fff7e7'],[38,'#bd1832']]){rect(256-w*.75,0,w*1.5,192,k);rect(0,96-w/2,512,w,k)}
  rect(0,0,512,192,across(0,512,'#13112666','#fff7dc13','#150b1f71','#ffffee05'));
 });
 tile('swag',3584,576,512,192,()=>{
  for(let j=0;j<=85;j++){
   const x=j*6,y=26+90*sin(PI*x/512);
   for(let n=0;n<8;n++)oval(x+R()*17-8,y+R()*33-16,17,5,pick(['#142721','#245232','#446338','#143834']),R()*PI);
   if(j%3===0)light(x,y+R()*18,5);if(j%8===0){dot(x,y+21,13,'#be1932');dot(x-5,y+15,4,milk)}
  }
  for(let s of [-1,1]){poly('#a61128',256,111,256+s*54,73,256+s*54,127,256,120,256+s*39,180,256+s*12,173);line(256,113,256+s*48,79,'#ea493d',6)}dot(256,113,14,gold);
 });
 // Window displays. Rear walls are continuous and opaque, the second set of
 // tiles are silhouettes several feet closer to the glass. Shared between
 // trades, but never mapped as a whole flattened photograph of a shop.
 const cloth=['#961e31','#d4a64b','#1d6974','#ddd1b8','#df6033','#304469','#833e51','#005155'];
 function bottle(x,y,h,k){
  let w=h*.28;rect(x-w*.21,y-h,w*.42,h*.32,k);rect(x-w*.23,y-h,w*.46,h*.1,gold);
  oval(x,y-h*.68,w*.5,h*.105,k);rect(x-w/2,y-h*.68,w,h*.68,k);rect(x-w/2,y-h*.48,w,h*.31,pick([paper,'#b7803f','#cc5237']));
  rect(x-w*.36,y-h*.68,w*.11,h*.58,'#ffffff66');rect(x+w*.27,y-h*.66,w*.21,h*.66,'#1b0c2177');
 }
 function flower(x,y,r){
  let k=pick(['#ef684c','#e72154','#ffdc4c','#fff2c9','#f8a5c0']);
  for(let i=0;i<7;i++){let a=i*2*PI/7;oval(x+cos(a)*r*.58,y+sin(a)*r*.58,r*.56,r*.31,k,a)}dot(x,y,r*.35,'#8d3a19');dot(x-2,y-1,r*.21,'#ffdd84');
 }
 function posy(x,y,r){
  for(let n=0;n<29;n++)oval(x+(R()-.5)*r*1.8,y+(R()-.5)*r*1.25,r*.48,r*.16,pick(['#193b25','#668140','#91a747','#365542']),PI*R());
  for(let n=0;n<17;n++)flower(x+(R()-.5)*r*1.85,y+(R()-.5)*r,r*(.12+.19*R()));
 }
 function loaf(x,y,r){oval(x,y,r,r*.58,vert(y-r*.62,r,'#ffdc82','#be6521','#713412'),-.17);for(let j=-1;j<=1;j++)oval(x+r*j*.49,y-r*.29-j*r*.07,r*.08,r*.23,'#ffeca8',.72)}
 function jacket(x,y,s,k,skirt=false){
  c.save();c.translate(x,y);c.scale(s,s);oval(0,-15,15,17,'#daaa7b');rect(-10,-10,20,21,'#edc799');
  for(let f of [-1,1]){line(f*32,18,f*42,113,'#e5bd8c',13);line(f*13,118,f*15,190,'#ba8865',16);oval(f*16,190,14,6,'#40251f')}
  poly(k,-14,-2,-37,7,-58,88,-39,95,-27,45,-23,71,skirt?-51:-34,skirt?152:123,skirt?51:34,skirt?152:123,23,71,27,45,39,95,58,88,37,7,14,-2);
  poly('#fff2cb',-12,-3,12,-3,0,41);poly('#1b142144',-24,10,-12,-4,0,41,12,-4,24,10,14,13,20,24,0,49,-20,24,-14,13);
  rect(-27,69,54,8,'#21161f');border(-6,68,12,10,gold,2);for(let j=0;j<5;j++)dot(0,48+j*14,2.5,gold);poly('#ffffff29',-32,9,-49,76,-31,36,-25,134,-14,74);c.restore();
 }
 function pendant(x,y,r){line(x,0,x,y,ink,2.5);glow(x,y+16,r*3.5);dot(x,y+8,r*.52,'#fff4bd');poly('#a66631',x-6,y-r,x+6,y-r,x+r,y+3,x-r,y+3);rect(x-r,y,2*r,5,milk)}
 function clock(x,y,r){dot(x,y,r+4,ink);dot(x,y,r,paper);ring(x,y,r-1,gold,4);for(let i=0;i<12;i++)dot(x+r*.8*sin(i*PI/6),y+r*.8*cos(i*PI/6),2,ink);line(x,y,x+r*.5,y-r*.39,ink,3);line(x,y,x-r*.41,y-r*.47,ink,4)}
 function bike(x,y,r){
  for(let j of [-1,1]){
   const u=x+j*r*1.53;for(let n=0;n<18;n++)line(u,y,u+r*cos(n*PI/9),y+r*sin(n*PI/9),'#b2b7ac',1.5);
   ring(u,y,r,ink,9);ring(u,y,r-6,milk);dot(u,y,8,ink);
  }
  const a=x-r*.67,b=x+r*1.02,t=y-r*1.29;
  for(let [p,q,u,v] of [[a,t,x-10,y],[a,t,b,t],[b,t,x-10,y],[a,t,x-r*1.53,y],[x-r*1.53,y,x-10,y],[b,t,x+r*1.53,y]])line(p,q,u,v,'#ff592a',8);
  line(b,t,b-13,t-34,ink,6);line(b-17,t-34,b+28,t-34,ink,9);oval(a,t-7,26,6,ink);ring(x-10,y,16,ink,6);
 }
 const walls=['#673c26','#704838','#9a512e','#275747','#452020','#473541','#51625b','#602e45','#41415b','#a8654b','#24424e','#86222e','#372c27','#375769','#802a20','#614532'];
 for(let i=0;i<16;i++){
  const X=i%8*512,Y=floor(i/8),wall=walls[i];
  tile('room'+i,X,768+Y*448,512,448,()=>{
   rect(0,0,512,448,vert(0,448,'#171319',wall,wall,'#2f1821','#a66940'));
   const hall=i===12||i===13,cafe=[4,6,14].includes(i);
   for(let n=0;n<3;n++){
    const x=9+n*168;
    rect(x,83,158,293,across(x,158,'#291b20',wall,'#29191a'));border(x,83,158,293,'#171319',6);
    rect(x,83,3,289,'#e7b6789e');
    if(hall){
     rect(x+13,96,132,245,vert(96,245,i===12?'#ffdb8d':'#a2cde2','#312a2d','#71503e'));
     if(i===12){border(x+19,106,120,221,gold,3);rosette(x+79,176,37,'#452918',gold);rect(x+16,254,126,78,'#2e1c1c');border(x+25,265,108,51,gold)}
     else{rect(x+76,91,6,250,ink);rect(x+9,159,140,5,ink);rect(x+42,219,66,43,ink);rect(x+72,260,6,18,ink);rect(x+4,276,157,10,'#998073')}
    }else if((cafe&&n===1)||i===8||i===10){
     if(cafe){
      rect(x+8,97,143,160,'#182224');border(x+13,101,133,150,milk);text(['ALES','BREW','SOUP'][[4,6,14].indexOf(i)],x+80,126,24,103,paper);
      for(let j=0;j<6;j++){rect(x+25,151+j*15,36+R()*48,3,'#efe0b9');rect(x+113,151+j*15,19,3,'#efbe6f')}
     }else{paste(x+14,97,1.42,.01,(i+n)%4);for(let j=0;j<4;j++)ring(x+38+j*32,331,24,paper,3)}
    }else if(i===1||i===7){
     rect(x+10,124,139,5,gold);for(let j=0;j<9;j++){let a=x+20+j*15,k=pick(cloth);line(a,124,a,143,ink,2);poly(k,a,135,a+14,145,a+22,304,a-12,305,a-12,181);rect(a-12,148,5,153,'#18131988')}
    }else for(let j=0;j<4;j++){
     const y=93+j*67,lightCol=i===5?'#ffe9b5':'#ffca77';
     rect(x+5,y,148,62,vert(y,62,lightCol+'ca',wall,'#221118'));
     rect(x+3,y-4,152,6,'#411923');rect(x+8,y+1,142,2,lightCol);
     for(let u=x+9;u<x+142;){
      let k=pick(cloth),h=25+R()*22;
      if(i===3){posy(u+21,y+39,22);u+=47}
      else if(i===2){loaf(u+21,y+47,21);u+=47}
      else if([4,6,9,14,15].includes(i)){bottle(u+8,y+61,h+6,k);u+=17}
      else if(i===5){clock(u+21,y+36,19);u+=48}
      else{let w=i===0?5+R()*10:25;rect(u,y+61-h,w-1,h,k);rect(u+1,y+67-h,w-3,3,gold);rect(u+1,y+55,w-3,2,milk);u+=w}
     }
    }
   }
   if(cafe||hall){rect(0,301,512,82,vert(301,82,'#8b583c','#371e1a'));for(let j=0;j<6;j++)relief(5+j*85,315,75,56,wall);relief(0,294,512,11,'#e7b070')}
   rect(0,0,512,448,across(0,512,'#100c128f','#110e1800','#1a121500','#110e188f'));
   for(let j=0;j<3;j++){const a=j*167+88;if(i===13)rect(a-60,60,120,7,'#d1f5ff');else pendant(a,54+R()*40,23)}
   if(i===14){for(let j=0;j<4;j++){let a=56+j*133;oval(a,127,34,49,'#f34820');for(let y=-3;y<=3;y++)oval(a,127+10*y,33-abs(y)*2,2,'#9a281d');glow(a,127,69)}}
  });
  // The perfumer's goods use a tall tile below. Use this space for a set
  // of individual vitreous enamel house numbers above the recessed doors.
  if(i===9){
   for(let n=0;n<64;n++)tile('no'+n,X+n%8*64,1664+Y*320+floor(n/8)*40,64,40,()=>{
    rect(0,0,64,40,'#172430');border(5,5,54,30,gold,1.5);text(String(11+n),32,21,25,45,milk);
   });
   continue;
  }
  tile('stock'+i,X,1664+Y*320,512,320,()=>{
   if(i===0||i===8){
    for(let j=0;j<4;j++){
     let x=22+j*121,y=108+(j%2)*28;rect(x-6,y+8,110,144,ink);rect(x,y,109,145,pick(cloth));border(x+6,y+6,96,132,gold,2);
     text((i?['PRINT','TYPE','GIG','PRESS']:['NORTH','TIDES','LARK','LOST'])[j],x+54,y+27,24,86,milk);
     for(let n=0;n<4;n++)ring(x+54,y+80,30-n*6,n%2?ink:gold,3);star(x+54,y+80,17,milk);rect(x+22,y+119,64,3,paper);
    }
    for(let j=0;j<4;j++)for(let n=0;n<4;n++)relief(12+j*125+R()*11,270-12*n,107,12,pick(cloth));
   }else if(i===1||i===7){
    for(let j=0;j<3;j++){let x=96+j*160;jacket(x,55+(j%2)*22,1.15,(i===1?['#94402b','#c1ab8a','#203955']:['#ffc254','#c32852','#247a8a'])[j],i===7);if(i===7)oval(x,17+(j%2)*22,31,8,'#422444',-.1)}
   }else if(i===2){
    for(let j=0;j<3;j++){
     let y=127+j*74;
     for(let n=0;n<7;n++){
      let x=37+n*73;
      if(j===0){loaf(x,y-18,32);continue}
      if(j===1){oval(x,y-15,26,15,'#974f30');oval(x,y-22,25,10,n%2?'#ef9aa2':'#fbc490');oval(x,y-22,9,4,'#69391d');for(let k=0;k<7;k++)dot(x+R()*40-20,y-28+R()*11,1.7,milk)}
      else{relief(x-25,y-31,49,31,'#a34a29');rect(x-25,y-22,49,5,'#ffd886');oval(x,y-33,26,8,paper);dot(x,y-41,7,'#ad213a')}
     }
     relief(0,y,512,13,'#a0562f');let x=98+131*j;rect(x-28,y-8,56,24,milk);text(['£2.40','£1.80','£3.20'][j],x,y+4,15,50,ink);
    }
   }else if(i===3||i===12){
    for(let j=0;j<(i===12?2:5);j++){
     let x=i===12?70+j*378:54+j*104,y=145+R()*79;
     poly(i===12?'#96713f':'#988883',x-33,y,x+33,y,x+22,292,x-22,292);rect(x-30,y+8,60,7,gold);
     if(i===12)for(let n=0;n<20;n++){let a=R()*1.9-.95;oval(x+sin(a)*60,y-cos(a)*54,14,84,pick(['#284928','#789452','#49663a']),a)}else posy(x,y-16,65);
    }
   }else if(i===5){
    for(let j=0;j<5;j++){
     let x=51+j*103,y=193+(j%2)*44;relief(x-46,y,92,110,'#29212a');rect(x-46,y,92,6,gold);
     if(j%2)clock(x,y-37,33);else{poly('#ead9b2',x-24,y,x-41,y-98,x-19,y-118,x+19,y-118,x+41,y-98,x+24,y);for(let n=-6;n<=6;n++)dot(x+n*5,y-52-n*n*1.67,4,'#b48239');star(x,y-45,14,milk);light(x,y-42,4)}
    }
   }else if(i===10)bike(248,197,82);
   else if(i===11){
    for(let x of [130,366]){
     const fur=across(x-52,104,'#783619','#c07838','#e9a854','#8b4a1d');
     oval(x,211,52,68,fur);oval(x,221,30,43,'#f1bf75');
     for(let s of [-1,1]){oval(x+s*44,193,18,46,fur,-s*.71);dot(x+s*34,92,19,'#82411d');dot(x+s*34,92,12,'#d49660')}
     dot(x,122,46,fur);for(let s of [-1,1]){dot(x+s*16,119,5,ink);dot(x+s*16-1,117,1.8,milk);oval(x+s*13,170,15,9,'#b9152e',s*-.29)}
     oval(x,142,22,15,'#ffd48b');oval(x,135,8,6,ink);dot(x,170,7,gold);
    }
    for(let j=0;j<7;j++){const x=5+j*73,y=199+R()*65,k=pick(cloth);relief(x,y,69,101,k);rect(x+29,y,11,97,gold);rect(x,y+22,69,11,gold);for(let s of [-1,1])oval(x+35+s*14,y-6,18,7,gold,s*-.6)}
   }else if(i===6||i===14||i===13){
    for(let x of [123,398]){
     const k=i===13?'#244859':'#842a28';rect(x-94,191,62,90,k);rect(x+33,191,62,90,k);rect(x-10,195,20,105,ink);relief(x-81,186,162,15,'#b68251');
     if(i===13){rect(x-61,96,122,75,ink);rect(x-5,169,10,18,ink)}else{for(let j of [-1,1]){oval(x+j*41,168,19,18,milk);rect(x+j*41-19,150,38,17,paper);oval(x+j*41,150,19,5,'#533320')}bottle(x,185,72,'#39562f')}
    }
   }else{
    for(let j=0;j<2;j++){let y=161+113*j;for(let n=0;n<12;n++)bottle(28+n*42,y,73+R()*29,pick(['#2d4b31','#74412a','#a13b22','#48223a']));relief(0,y,512,13,'#824628')}
   }
   rect(0,288,512,32,vert(288,32,'#ffd396','#72452c','#171117'));
  });
 }
 // Repack the fascia rows only. Seven full rows and three signs leave
 // 180px for the inset displays, with a narrow strip under the last signs.
 const enamel=(j,key,f)=>tile(key,j%10*400,2304+84*floor(j/10),400,84,f);
 signs.forEach(({name,caption,paint,i},j)=>enamel(j,'sign'+j,()=>{
  c.scale(400/512,84/96);
  const [k,fg,accent]=coats[paint],modern=[6,7,8,11].includes(paint);
  rect(0,0,512,96,k);rect(0,0,512,96,vert(0,96,'#130d1755','#ffffff06','#ffffff00','#100b1826'));
  if(!modern){
   border(10,10,492,76,accent,1.6);border(14,14,484,68,accent,.8);
   for(let x of [40,472]){rosette(x,48,14,k,accent);for(let y of [22,74])dot(x,y,2,accent)}
  }else for(let x of [15,451]){rect(x,16,45,5,accent);rect(x,75,45,5,accent);star(x+22,48,17,fg,8)}
  const font=modern?'Arial':i===7?'Times New Roman':'Georgia';
  text(name,257,43,modern?45:38,380,'#110a1577',font);text(name,256,41,modern?45:38,380,fg,font);
  text(caption.split('').join(' '),256,70,11,245,modern?accent:fg,'Arial');
  if(!modern)for(let a of [74,386])line(a,70,a+52,70,accent,1.4);
 }));
 // Foreground merchandise stands, printed separately from the deeper rooms.
 const word=(...a)=>letter(c,...a);
 addresses.forEach(([,,i,k,name],n)=>{
  enamel(64+n,name,()=>fascia(c,name,k));
  tile('show'+name,1248+272*n,2892,272,180,()=>{
   if(name==='Boots'){
    for(let j=0;j<5;j++){
     let x=j*53+31,h=j%2?88:61,y=156-h,col=['#58c5db','#faa29b',paper,'#9bd6d0','#e7b36f'][j];
     rect(x-8,y-14,16,15,ink);rect(x-8,y-15,16,3,milk);
     rect(x-20,y,40,h,across(x-20,40,'#434757',col,'#fff',col,'#727687'));
     rect(x-15,y+10,30,38,'#f9f0dc');word('No7',x,y+24,24,13,ink,'italic 80px Georgia');rect(x-9,y+38,18,2,'#786654');
    }
    rect(0,11,272,28,k);word('PHARMACY',136,25,132,14);glow(118,61,88,'#91eaff68');
   }else if(i===15){
    // Raked crates of citrus, Bramleys and tomatoes with chalk prices.
    for(let j=0;j<3;j++){
     let x=j*90+3;rect(x,81,86,81,'#432e23');
     for(let u=0;u<26;u++){
      let a=x+10+u%5*16+cos(u)*4,y=83+floor(u/5)*12+4*sin(u),col=['#fd9321','#90b83b','#ef3122'][(j+n)%3];
      dot(a,y,11,'#50230e');dot(a,y-2,10,col);dot(a,y-2,10,across(a-10,20,'#230a0644','#ffffff11','#1a0a0577'));
      oval(a-4,y-6,2.6,1.5,'#fff2ac');oval(a+2,y-10,3,1.4,'#426136',-.61);
     }
     for(let y of [128,143])relief(x,y,86,13,'#b98045');
     rect(x+16,119,56,26,ink);word(['85p','£1','65p'][j],x+44,132,36,14);
    }
    rect(28,24,216,30,k);word(name==='TESCO'?'Everyday value':'Fresh fruit & veg',136,39,162,16);
   }else if(name==='hmv'){
    for(let j=0;j<3;j++){
     let x=46+j*90,y=j===1?83:107;
     dot(x,y-24,40,'#12131b');for(let r=20;r<40;r+=4)ring(x,y-24,r,'#56535e',1);
     dot(x,y-24,13,'#f6298f');relief(x-40,y-17,80,80,[ink,'#9d175b','#188792'][j]);
     for(let t=0;t<6;t++)star(x+9*t-23,y+20*sin(t)+21,14-t,milk);
    }
    rect(0,133,272,29,'#e81374');word('NEW VINYL',136,147,163,17);
   }else if(name==='GREGGS'){
    for(let j=0;j<3;j++){
     const y=64+j*43;
     rect(0,y-30,272,31,'#533423');
     for(let x=35;x<260;x+=67){
      oval(x,y-4,32,5,'#20171a');
      rect(x-28,y-23,54,20,vert(y-23,20,'#ffcf79','#dd8239','#94491a'));
      oval(x+25,y-13,6,10,'#ffbb5a');oval(x+25,y-12,4,7,'#753215');
      for(let t=-22;t<=13;t+=10)line(x+t-2,y-11,x+t+3,y-20,'#ffda80',2);
     }
     relief(0,y,272,10,'#76615a');rect(0,y,272,2,milk);glow(138,y-17,99,'#ffb54042');
    }
    rect(60,4,152,28,k);word('Sausage Rolls',136,18,127,19);
   }else if(name==='COSTA'){
    for(let x of [48,136,224]){
     let y=x===136?41:67;glow(x,y,73);poly(k,x-34,y,x+34,y,x+26,150,x-26,150);
     rect(x-34,y,68,80,across(x-33,66,'#410e2211','#ffffff2a','#280d1922'));
     relief(x-38,y-6,76,10,milk);rect(x-33,y-12,66,7,milk);word('COSTA',x,y+32,53,11);
    }
   }else if(name==='M&S'){
    c.save();c.scale(.53,.56);jacket(94,63,1.1,'#beac8e');jacket(399,64,1.1,'#7a203e',true);
    rect(173,68,148,186,'#133932');word('WINTER',247,126,120,27);word('EDIT',247,178,94,33);c.restore();
   }else{
    for(let j=0;j<3;j++){
     const x=12+85*j,y=j===1?30:50;relief(x-3,y+4,76,101,ink);relief(x,y,76,101,['#b83326','#137588','#d49a3a'][j]);
     word((name==='WHSmith'?['SPORT','TIME','TRAVEL']:['TIDES','NORTH','LARK'])[j],x+38,y+18,63,16,milk,'bold 80px Georgia');
     for(let t=0;t<5;t++)ring(x+38,y+60,25-4*t,t%2?gold:ink);star(x+38,y+60,14,paper);
     for(let t=0;t<3;t++)relief(x,151-t*7,73,7,t%2?paper:k);
    }
   }
   rect(0,157,272,23,vert(157,23,milk,k,ink));
  });
 });
 tile('glazed',3712,2892,144,180,()=>{
  rect(0,0,144,180,vert(0,180,'#344351','#7b6b5e','#271926'));
  for(let j=0;j<4;j++){
   for(let x=4;x<140;x+=10)rect(x,49+j*22,8,16,cloth[(x/2+j)%8]);
   rect(0,66+j*22,144,3,'#ffdb93');
  }
  rect(0,0,144,180,'#0e1b2c80');poly('#cef4ff32',0,103,144,23,144,53,0,133);
  for(let x of [0,133])relief(x,0,11,180,ink);for(let y of [0,32,107,166])relief(0,y,144,8,ink);
  rect(20,18,104,3,milk);rect(49,74,46,17,paper);word('PUSH',72,82,32,8,ink);
  relief(119,82,5,40,'#bfb7a1');poly('#fffce134',0,143,144,63,144,66,0,146);
 });
 // Cool fluorescent cosmetics aisle behind the No7 stand.
 tile('dispensary',0,2976,228,96,()=>{
  rect(0,0,228,96,vert(0,96,'#3b5d77','#b7f4ff','#426682'));
  for(let a of [40,114,188]){
   rect(a-33,20,66,76,'#303b53');rect(a-26,9,52,3,'#efffff');
   for(let y=21;y<90;y+=16){
    for(let j=0;j<10;j++){
     const x=a-30+j*6,h=9+(j+y)%5;
     rect(x,y+14-h,5,h,['#d4ffff','#639be3','#eeeae3','#e88996'][(floor(j/3)+a+y)%4]);rect(x,y+7,5,2,'#19184460');
    }
    rect(a-32,y+14,64,1.6,'#b5edfa');
   }
  }
 });
 tile('chemist',3860,2892,180,180,()=>{
  rect(0,0,180,180,'#0d342e');glow(90,90,90,'#24ff84');
  for(let s of [28,14]){const k=s===28?'#00ec63':'#caffcc';rect(18,90-s,144,2*s,k);rect(90-s,18,2*s,144,k)}
 });
 // Handbill walls, joiners' yards and a few seasonal alternatives to the
 // main displays. Keep these in the same sampler as the sash windows.
 const extra=(j,key,draw)=>tile(key,j*512,3072,512,384,draw);
 extra(0,'goodsIn',()=>{
  for(let y=0;y<384;y+=10)rect(0,y,512,10,vert(y,10,'#142531','#4c7579','#315454','#153039'));
  rect(0,0,512,384,across(0,512,'#091d30bc','#04101b00','#05121c00','#07151ede'));
  text('03',256,159,166,298,'#d7d5bdd6','Arial');text('G O O D S   I N',256,247,25,271,'#dad8c3','Arial');
  for(let j=-1;j<15;j++)poly(j%2?'#352a1e':'#ebbe57',j*41,317,j*41+41,317,j*41+17,349,j*41-24,349);
  for(let j=0;j<130;j++)rect(R()*512,R()*384,2+R()*5,44*R(),'#140f1c26');
 });
 extra(1,'yard',()=>{
  rect(0,0,512,384,'#241c18');
  for(let j=0;j<20;j++)relief(j*25.6,0,24.3,384,pick(['#75392b','#824231','#7a392a','#6f3024']));
  for(let x of [0,256]){
   for(let j=0;j<5;j++)relief(x+18+j*45,28,42,79,grad(x,32,x+77,117,'#799095','#20333f','#172530'));
   line(x+21,324,x+228,144,'#421e17',26);line(x+21,318,x+228,138,'#99523d',17);
   for(let y of [5,114,330])relief(x,y,253,24,'#9e583c');
   for(let y of [153,287]){rect(x+4,y,74,9,ink);dot(x+68,y+4,3,gold)}
  }
  rect(252,0,7,384,'#21191c');for(let x of [231,282])ring(x,214,11,ink,6);
  for(let j=0;j<133;j++)rect(R()*512,R()*384,1+R()*4,44*R(),'#32151838');
  rect(0,0,512,384,vert(0,384,'#121114b5','#16081100','#16081100','#100c18aa'));
 });
 extra(2,'paste',()=>{
  rect(0,0,512,384,'#524a46');for(let n=0;n<8;n++)relief(n*64,0,63,384,'#4a4a4b');
  for(let n=0;n<3;n++)for(let j=0;j<6;j++)paste(92*j+R()*20-19,n*131+R()*17-35,1+R()*.29,(R()-.5)*.3,floor(R()*4));
  rect(0,0,512,384,vert(0,384,'#121114b5','#16081100','#16081100','#100c18bf'));
  for(let j=0;j<110;j++)rect(R()*512,R()*384,4+R()*12,R()*17,'#180f1635');
 });
 extra(3,'arch',()=>{
  rect(0,0,512,384,'#794633');for(let j=0;j<36;j++)rect(0,j*11,512,1,'#c29570');
  for(let n=0;n<2;n++){
   const x=128+n*256;
   dot(x,153,118,'#bc8d66');dot(x,153,103,'#251d23');rect(x-103,149,206,235,'#211d24');
   for(let y=0;y<5;y++)for(let j=0;j<4;j++){
    let k=pick(['#273641','#405268','#302f34','#513c25','#725235']);
    rect(x-93+j*48,157+42*y,42,36,vert(155+42*y,43,k,'#18232d'));
   }
   for(let j=0;j<9;j++)line(x,148,x+91*cos(j*PI/8),148-91*sin(j*PI/8),'#596466',3);
   for(let j=-5;j<=5;j++){rect(x+j*18-2,234,5,150,'#0f131b');poly(ink,x+j*18,216,x+j*18+6,241,x+j*18-6,241)}
   relief(x-102,242,204,8,ink);relief(x-115,369,230,15,'#9c8a76');
  }
 });
 extra(4,'tree',()=>{
  rect(245,163,22,207,'#714323');
  for(let j=0;j<7;j++){
   let y=300-j*38,r=173-j*20;
   poly(vert(y-88,108,'#1c5439','#0b392d','#132419'),256-r,y,256,y-109,256+r,y);
   for(let n=0;n<36;n++)oval(256+R()*r*1.71-r*.855,y-21+R()*28,r*.134,6,pick(['#34553b','#11412c','#27604a']),R());
   for(let n=-5;n<=5;n++){let x=256+n*r*.167,t=y-46+24*cos(n*.45);if(n%3===0)dot(x,t,10,j%2?'#d51a39':gold);else light(x,t,3.7)}
  }
  glow(256,39,53);star(256,39,37,'#ffe4a2');
  for(let n=0;n<8;n++){
   let x=4+n*63,y=284+R()*61,k=pick(['#b82f39','#e6aa49','#266c7e']);relief(x,y,63,104,k);rect(x+26,y,10,101,milk);rect(x,y+9,63,11,gold);
   for(let s of [-1,1])oval(x+31+s*12,y-6,17,7,gold,s*-.6);
  }
 });
 extra(5,'perfume',()=>{
  for(let j=0;j<5;j++){
   let x=52+j*102,y=j%2?304:237,k=j%2?'#b75857':'#c98a36';
   rect(x-47,y,94,164,across(x-47,94,'#a38061','#ffdcb1','#e4b483'));rect(x-47,y,94,7,milk);
   glow(x,y-64,94);relief(x-36,y-97,72,95,across(x-36,72,'#572925',k,'#ffcd85',k));
   rect(x-26,y-79,52,52,paper);rosette(x,y-54,17,k,milk);rect(x-14,y-114,28,18,gold);relief(x-24,y-128,48,16,'#efe4c6');light(x-26,y-129,3);
  }
  for(let x of [53,241,457])flower(x,323,40);
 });
 extra(6,'tap',()=>{
  rect(0,0,512,384,vert(0,384,'#81231776','#23212400','#be741237','#53251bc7'));
  for(let x=0;x<512;x+=64)for(let y=0;y<384;y+=96){
   poly((x+y)%3?'#ebbf5161':'#d328316d',x,y,x+32,y+48,x,y+96,x-32,y+48);
   line(x,y,x+32,y+48,ink,4);line(x,y,x-32,y+48,ink,4);line(x+32,y+48,x,y+96,ink,4);line(x-32,y+48,x,y+96,ink,4);
  }
  oval(256,176,166,86,'#1b372f');oval(256,176,161,80,gold);oval(256,176,157,76,'#1b372f');star(256,132,18,gold);
  text('REAL ALES',256,175,43,262,milk);text('F R E E   H O U S E',256,212,17,230,gold);
  for(let j=0;j<10;j++)bottle(23+51*j,377,76+R()*32,pick(['#2e3018','#56261b','#32483b']));
 });
 for(let j=0;j<4;j++)tile('crest'+j,3584+j%2*256,3072+floor(j/2)*192,256,192,()=>{
  rect(0,0,256,192,vert(0,192,'#967754','#e8d7bb','#cfb99d'));border(7,9,242,175,'#876c4f',6);
  if(j===3)rosette(128,96,78,'#87694e','#e9d4b6');else{
   rosette(128,52,32,'#715744',milk);text(['1912','1884','1826'][j],128,133,66,207,'#72563e');
  }
 });
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 map.name='Parades • stock, shopwriting and stonework';return {map,book};
}

// The fragment shader sees continuous *bay* coordinates even across long
// runs of identical windows. Keep derivatives from before fract() so the
// gutters don't bleed across a row while walking along it at a grazing angle.
const PAINT=0, INK=1, SASH=2, OFFICE=3, ROOM=4, STOCK=5, SIGN=6, LACE=7, LAMP=8, FESTOON=9, BLIND=10, DOOR=11;
function finish(ctx,map){
 const m=new LitMatte();m.name='Parades • shop glass and London stock';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{paradeDusk:ctx.u.night,paradeBook:{value:map},paradeStone:{value:ctx.tex('paving')}});
  s.vertexShader=`
   attribute vec4 swatch, cut;
   varying vec3 pStreet, nStreet, houseTint;
   varying vec2 run;
   flat varying vec4 patchRect;
   flat varying float surfaceKind;
  `+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   pStreet=position; nStreet=normal;run=uv;
   houseTint=pow(swatch.rgb/255.,vec3(2.2));surfaceKind=swatch.a;
   patchRect=cut/vec4(${W}.,${H}.,${W}.,${H}.);
  `);
  s.fragmentShader=`
   varying vec3 pStreet, nStreet, houseTint;
   varying vec2 run;
   flat varying vec4 patchRect;
   flat varying float surfaceKind;
   uniform sampler2D paradeBook,paradeStone;
   uniform float paradeDusk;
   float die(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.zyx+31.31);return fract((a.x+a.y)*a.z);}
   // A virtual street reflected across this wall. Brick roofs, gaps of sky,
   // and lit dots in the opposite windows move with the observer, not the UVs.
   vec3 opposite(vec3 N,vec3 V,vec3 tangent,float night,float seed){
    vec3 R=reflect(-V,N);float span=1./max(.16,dot(N,R));
    vec2 farSide=vec2(dot(pStreet,tangent),pStreet.y)+vec2(dot(R,tangent),R.y)*span*18.;
    farSide.y+=seed*.45;
    float row=die(vec2(floor(farSide.x*.09),3.));
    float roof=smoothstep(0.,.29,farSide.y-7.-row*14.);
    vec2 panes=farSide*vec2(.38,.28);
    vec2 e=abs(fract(panes)-.5);
    float mark=(1.-smoothstep(.23,.27,e.x))*(1.-smoothstep(.26,.33,e.y))*step(2.,farSide.y);
    vec3 daySky=mix(vec3(.28,.4,.52),vec3(.15,.34,.61),clamp(R.y,0.,1.));
    vec3 sky=mix(daySky,vec3(.017,.027,.061),night);
    vec3 city=mix(vec3(.075,.09,.107)*(.74+row*.72-mark*.52),vec3(.012,.02,.043)+mark*step(.68,die(floor(panes)))*vec3(.29,.128,.047),night);
    return mix(city,sky,roof);
   }
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float night=paradeDusk,k=surfaceKind;
   vec3 N=normalize(nStreet),V=normalize(cameraPosition-pStreet);
   vec3 tangent=vec3(N.z,0.,-N.x);
   float angle=clamp(dot(N,V),0.,1.);
   vec2 bay=fract(run),cell=floor(run);
   vec2 texel=patchRect.xy+patchRect.zw*vec2(bay.x,1.-bay.y);
   vec2 slope=run*patchRect.zw;
   vec2 dx=dFdx(slope),dy=dFdy(slope);
   vec2 filterSize=fwidth(run);
   vec4 printInk=vec4(1.);
   if(k!=0. && k!=8. && k!=10.){
    printInk=textureGrad(paradeBook,vec2(texel.x,1.-texel.y),dx,dy);
    if((k==5.||k==7.||k==9.)&&printInk.a<.42) discard;
    if(k==5.||k==7.||k==9.) printInk.rgb/=max(.45,printInk.a);
   }
   vec3 paint=printInk.rgb*houseTint,lightOut=vec3(0.);
   float skyWell=smoothstep(.0,13.,pStreet.y);
   if(k<=3.){
    vec2 stoneUV=vec2(dot(pStreet,tangent)+pStreet.x*N.y,pStreet.y+pStreet.z*N.y)*.263;
    float wear=textureGrad(paradeStone,fract(stoneUV),dFdx(stoneUV),dFdy(stoneUV)).g;
    paint*=clamp(.821+wear*1.07,.82,1.24)*(.72+.28*skyWell);
    // Pavement bounce and a faint light wash along the first string course.
    float shopGlow=(1.-smoothstep(3.6,7.8,pStreet.y))*(.55+.45*smoothstep(.0,.62,pStreet.y));
    lightOut+=paint*night*(vec3(.21,.114,.048)*shopGlow+.026);
    if(k>1.){
     bool office=k==3.;
     float glaze=clamp((1.-printInk.a)*2.01,0.,1.);
     // Stable room identity per house/bay, even on a single long quad.
     vec2 key=cell+floor(vec2(dot(N,pStreet),dot(N.xz,vec2(17.,-43.)))+.2);
     float a=die(key+.31),b=die(key.yx+17.2),q=die(key+41.);
     float lit=office?step(.55,die(vec2(floor(key.x/3.),key.y))):step(.54,b);
     vec2 inside=bay-vec2(dot(V,tangent),V.y)*(.22/max(.43,angle));
     float fine=1.-smoothstep(.04,.18,max(filterSize.x,filterSize.y));
     float blind=step(1.-a*a*.68,inside.y);
     float slats=.83+.17*cos(inside.y*139.)*fine;
     vec2 fringe=abs(inside-.5);
     float curtains=office?0.:smoothstep(.18+b*.14,.205+b*.14,fringe.x);
     float pools=1.-smoothstep(.04,.48,length((inside-vec2(.3+a*.32,.61))*vec2(1.4,1.)));
     float desk=step(inside.y,.31)*step(.12,fract(inside.x*2.+q))*.53;
     float pendant=(1.-smoothstep(.048,.057,length((inside-vec2(.3+a*.32,.61))*vec2(.65,1.))));
     if(office){pendant=step(abs(inside.y-.74),.016)*step(.14,inside.x)*step(inside.x,.89);pools=.44;}
     vec3 heat=mix(vec3(1.,.375,.095),vec3(1.,.76,.47),q);
     if(office||a>.94)heat=mix(vec3(.29,.6,1.),vec3(.98,.81,.56),a);
     float cover=(1.-.65*curtains)*(1.-blind*(1.-.43*slats));
     vec3 room=heat*lit*cover*(.28+q*.47)*(.052+.87*night)*(.72+pools*.68+fine*(pendant*2.-desk));
     float reveal=office?1.:.61+.39*smoothstep(.038,.158,min(bay.y,1.-bay.y));
     vec3 mirror=opposite(N,V,tangent,night,a)*(.47+.47*q+.55*pow(1.-angle,3.))*(office?1.12:.74)*reveal;
     vec3 glazing=vec3(.027,.049,.061)+blind*slats*vec3(.21,.17,.122)+curtains*vec3(.117,.061,.034);
     paint=mix(paint,glazing,glaze);
     lightOut=mix(lightOut,room+mirror,glaze);
    }
   }else if(k==4.||k==5.){
    bool goods=k==5.;
    vec3 mirror=opposite(N,V,tangent,night,.0);
    float gloss=.29+.92*pow(1.-angle,2.);
    float strength=goods?.78:.57;
    float rim=smoothstep(.0,.11,min(bay.x,1.-bay.x));
    float pelmet=1.-.51*smoothstep(.74,1.,bay.y);
    float glassLine=fract(.36*dot(pStreet,tangent)+.12*pStreet.y-.28*dot(V,tangent));
    float streak=1.-smoothstep(.02,.28,glassLine);
    vec3 sheen=vec3(.083,.13,.19)*(streak*.54+.31*(1.-smoothstep(.0,.028,abs(glassLine-.31))))*(1.-night*.79);
    lightOut=paint*(strength+night*.39)*(.59+.41*rim)*pelmet+gloss*(mirror+sheen);
    paint*=.18;
   }else if(k==6.){
    lightOut=paint*(.215+night*(.32+smoothstep(.29,.74,max(max(paint.r,paint.g),paint.b))*.79));paint*=.88;
   }else if(k==8.){lightOut=paint*(.56+night*2.12);}
   else if(k==9.){lightOut=paint*(.24+night*(.32+smoothstep(.24,.85,paint.g)*2.1));}
   else if(k==10.){
    float stripe=smoothstep(.455,.51,bay.x);paint=mix(houseTint,vec3(.96,.815,.616),stripe*.92);
    paint*=.86+.14*sin(bay.x*6.283);lightOut=paint*(.06+.16*night);
   }else if(k==11.){lightOut=paint*(.08+.28*night);}
   diffuseColor.rgb=paint;totalEmissiveRadiance+=lightOut;
  `);
 };
 return m;
}

const white=0xffffff, limestone=0xe0ceb0,slate=0x414856,black=0x1f232b,brass=0xc69b57,shadow=0x3c302e;
const shade=(k,f)=>(round((k>>16)*f)<<16)+(round((k>>8&255)*f)<<8)+round((k&255)*f);
// One indexed buffer per spatial cell, not per building. Positions are in
// world space. Normals, atlas rect and paint are packed; UVs count repetitions.
class Run {
 constructor(book){this.book=book;this.n=0;this.size=0}
 grow(){
  this.size=this.size*2||256;
  for(const [key,Type,count] of [['p',Float32Array,12],['nrm',Int8Array,12],['tone',Uint8Array,16],['rect',Uint16Array,16],['uv',Float32Array,8]]){
   let arr=new Type(this.size*count);if(this[key])arr.set(this[key]);this[key]=arr;
  }
 }
 place(x,z,c,s){this.x=x;this.z=z;this.c=c;this.s=s;return this}
 q(a,b,c,d,col,key,kind=key?INK:PAINT,u=1,v=1){
  if(this.n===this.size)this.grow();
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],X=d[0]-a[0],Y=d[1]-a[1],Z=d[2]-a[2];
  const r=y*Z-z*Y,t=z*X-x*Z,f=x*Y-y*X,k=127/(Math.sqrt(r*r+t*t+f*f)||1);
  const nx=round((this.c*r+this.s*f)*k),ny=round(t*k),nz=round((-this.s*r+this.c*f)*k),tile=key&&this.book[key];
  let i=this.n++*4;
  for(let j=0;j<4;j++,i++){
   const pt=j===0?a:j===1?b:j===2?c:d;
   this.p[i*3]=this.x+pt[0]*this.c+pt[2]*this.s;this.p[i*3+1]=pt[1];this.p[i*3+2]=this.z-pt[0]*this.s+pt[2]*this.c;
   this.nrm[i*3]=nx;this.nrm[i*3+1]=ny;this.nrm[i*3+2]=nz;
   this.tone[i*4]=col>>16;this.tone[i*4+1]=col>>8;this.tone[i*4+2]=col;this.tone[i*4+3]=kind;
   if(tile){this.rect[i*4]=tile[0];this.rect[i*4+1]=tile[1];this.rect[i*4+2]=tile[2];this.rect[i*4+3]=tile[3]}
   this.uv[i*2]=(j===1||j===2)?u:0;this.uv[i*2+1]=j>1?v:0;
  }
 }
 // Vertical faces run from (x,z) to (X,Z). The building is on the left
 // looking along the base in the x,+z plan; face normals point outwards.
 face(x,z,X,Z,y,h,...args){this.q([x,y,z],[X,y,Z],[X,y+h,Z],[x,y+h,z],...args)}
 front(x,y,z,w,h,...args){this.face(x-w/2,z,x+w/2,z,y,h,...args)}
 top(x,y,z,w,d,...args){let a=x-w/2,b=x+w/2;this.q([a,y,z],[b,y,z],[b,y,z-d],[a,y,z-d],...args)}
 // y is the foot and z the outer face. Most trim is planted against a
 // surface: skip buried backs. End returns and soffits are real geometry.
 box(x,y,z,w,h,d,col,key,kind,u,v,back=false){
  let a=x-w/2,b=a+w,t=y+h,B=z-d,side=shade(col,.85);
  this.front(x,y,z,w,h,col,key,kind,u,v);this.top(x,t,z,w,d,col);
  this.top(x,y,B,w,-d,shade(col,.71));this.face(a,B,a,z,y,h,side);this.face(b,z,b,B,y,h,side);
  if(back)this.face(b,B,a,B,y,h,side);
 }
 solid(x,y,z,w,h,d,col){this.box(x,y,z,w,h,d,col,null,PAINT,1,1,true)}
 // Cards visible from both sides, e.g. a hanging flag or an iron return.
 sheet(a,b,c,d,...args){this.q(a,b,c,d,...args);this.q(b,a,d,c,...args)}
 bake(scene,m,name){
  let n=this.n,g=new T.BufferGeometry(),idx=n*4>65535?new Uint32Array(n*6):new Uint16Array(n*6);
  for(let j=0,i=0;j<n;j++,i+=4){let a=j*6;idx[a]=i;idx[a+1]=i+1;idx[a+2]=idx[a+3]=i+2;idx[a+4]=i+3;idx[a+5]=i}
  g.setIndex(new T.BufferAttribute(idx,1));
  for(let [key,buf,k] of [['position','p',3],['normal','nrm',3],['swatch','tone',4],['cut','rect',4],['uv','uv',2]]){
   g.setAttribute(key,new T.BufferAttribute(this[buf].slice(0,n*4*k),k,key==='normal'));this[buf]=null;
  }
  g.computeBoundingBox();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,m);mesh.name='Parades • '+name;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;scene.add(mesh);return mesh;
 }
}

// Counters, entrances and pavement lights. All three detail bands share a
// plot-local frame. A is watertight on its own; B and C add progressively
// shallower relief. Nothing is projected onto the parent's pavement.
function shop(plot,x,w,id,number,address){
 const {A,B,C,F,G,R,royal,west,east,rail,glass,stone}=plot;
 const brand=address?.[4],chemist=brand==='Boots',{paint,i:unit,colour}=signs[id];
 const i=address?.[2]??unit,k=address?fillHex(address[3]):colour;
 const steel=glass||[6,7,8,11].includes(paint),modern=brand?brand!=='Waterstones':steel;
 const big=unit===12,pub=i===4,pier=royal?.36:steel?.19:.235;
 const outer=chemist?.17:brand?.093:min(.083,F+.15),wood=shade(k,.72);
 const h=G-(royal?1.21:.98),signH=G-h-.21,z=F-.16,inside=w-2*pier,trim=modern?0x363842:brass;
 const left=x-w/2,right=x+w/2;
 const d=min(inside*.34,big?2.08:modern?1.59:1.36),jamb=.095,side=inside*.5-d*.5;
 // Roll fittings against the original building, not its new tenant. This
 // keeps the seeded stream for every following shop, roof and bay identical.
 const centre=big||unit===4||inside>=7.45||inside>=5.67&&R()>.51;
 const door=x+(centre?0:(R()>.5?-side:side));
 const blind=!big&&h>2.94&&R()<(royal?.17:west?.63:rail?.35:steel?.23:.45);
 const depth=blind?.79+R()*.56:0;
 const portico=royal&&centre&&(big||number%2===1);
 const canopyFit=!depth&&!portico&&(big||unit===4||steel&&R()>.64);
 const blade=!big&&(unit===4||R()<(east?.58:.37));
 const signKey=brand||'sign'+id;
 // Fascia, box ends and recessed, tiled threshold.
 A.box(x,h,outer,w,signH+.21,.56,wood);
 A.front(x,h+.045,outer+.012,w-.28,signH,white,signKey,SIGN);
 B.box(x,h-.053,outer+.069,w,.105,.42,k);
 C.front(x,h-.02,outer+.074,w-.03,.018,trim,null,LAMP);
 C.box(x,h+signH+.04,outer+.081,w,.07,.28,trim);
 // The end of Jubilee's west gallery closes this five-metre return. A shallow
 // aluminium case mounts on the tiled cheek instead of cutting into the gallery.
 if(chemist){
  const u=left+1.036,v=x+.81,width=w-2.016;
  A.box(x,.02,.049,w,h,.08,wood);
  A.front(u,.094,.071,1.44,h-.11,white,'glazed',DOOR);
  A.front(v,.32,.067,width,h-.32,white,'dispensary',ROOM);
  B.front(v,.33,.116,width,h-.91,white,'showBoots',STOCK);
  for(let a of [left+.13,left+1.81,right-.115])B.box(a,0,.178,.22,h,.18,k);
  B.box(v,0,.169,width,.33,.172,k);B.box(v,h-.41,.17,width,.055,.15,k);
  B.box(right-.54,h+.03,.197,.78,.78,.15,k);B.front(right-.54,h+.05,.202,.74,.74,white,'chemist',SIGN);
  C.front(v,h-.47,.141,width-.13,.042,0xb6fbff,null,LAMP);return;
 }
 const open=door-d/2,shut=door+d/2,dz=z-.42,step=royal?.165:.103;
 A.front(door,-.22,dz,d,h+.23,wood);
 A.front(door,step,dz+.013,d-.085,h-step-.04,white,brand?'glazed':'door'+(big?2:pub?1:modern?3:0),DOOR);
 A.face(open,z,open,dz,0,h,shade(k,.83));A.face(shut,dz,shut,z,0,h,shade(k,.86));
 A.top(door,h,dz,d,dz-outer,wood);
 A.box(door,-.17,.094,d+.059,step+.17,.115-dz,royal?limestone:0x8d8985);
 B.front(door,.037,.101,d,.022,brass);
 for(let a of [open,shut]){
  B.box(a,step,z+.077,jamb,h-step,.57,k);
  C.front(a,step+.09,z+.08,.018,h-step-.17,trim);
 }
 C.front(door,h-.434,dz+.026,.296,.178,white,'no'+((plot.streetNo+number*2)%64),DOOR);
 C.box(open+.16,1.02,dz+.066,.032,.31,.06,brass);
 C.top(door,step+.006,z+.07,d-.18,.285,0x383034);
 for(let s of [-1,1]){
  const u=x+s*(w-pier)*.5,edge=x+s*inside/2,start=door+s*d/2,len=abs(edge-start);
  const paintPier=royal?stone:k;
  A.box(u,-.21,outer,pier,h+.22,.61,paintPier,modern?null:'pier');
  B.box(u-s*.018,-.08,outer+.038,pier+.035,.52,.3,royal?stone:wood);
  B.box(u-s*.037,h-.21,outer+.066,pier+.073,.205,.42,royal?stone:k);
  if(!modern){C.box(u-s*.032,.42,outer+.057,pier+.064,.045,.36,trim);C.box(u-s*.035,h-.243,outer+.069,pier+.069,.036,.21,trim)}
  if(len<.09)continue;
  // Each pane gets its own light box. The returns and the underside of the
  // pelmet close the box even with the camera flush against a mullion.
  const n=max(1,round(len/(modern?3.85:3.28))),pane=len/n,bottom=pub?.68:modern?.26:.465;
  for(let j=0;j<n;j++){
   const p=start+s*(j+.5)*pane,l=p-pane/2,r=p+pane/2,back=z-(modern?1.27:.93),sill=z+.089;
   A.front(p,bottom-.02,back,pane,h-bottom+.03,white,'room'+i,ROOM);
   A.face(l,z,l,back,bottom,h-bottom,0x8e7963,'room'+i,ROOM);
   A.face(r,back,r,z,bottom,h-bottom,0x958570,'room'+i,ROOM);
   A.top(p,h,back,pane,back-outer,shade(k,.8));
   A.top(p,bottom,sill-.38,pane,sill-.38-back,0x9f744a);
   A.box(p,-.25,sill,pane,bottom+.25,.38,k,'plinth',INK,max(1,round(pane/1.25)));
   const second=centre?(brand==='GREGGS'?s<0:s>0):j>0;
   const tree=west&&second&&i!==4&&i!==12;
   const display=brand&&!second?'show'+brand:tree?'tree':i===9?'perfume':pub&&!second?'tap':'stock'+i;
   B.front(p,bottom+.008,z-.215,pane-.025,(h-bottom)*(tree||i===1||i===7?.94:.79),white,display,STOCK);
   B.box(p,bottom-.025,sill+.049,pane,.08,.21,wood);
   B.box(p,h-.49,z+.085,pane,.067,.14,k);
   C.front(p,bottom+.02,sill+.054,pane,.018,brass);
   C.top(p,h-.022,back+.18,pane*.74,-.06,0xffdb92,null,LAMP);
   if(j>0)B.box(p-s*pane/2,bottom,z+.087,.088,h-bottom,.14,k);
   if(pane>3.57&&!pub&&(!brand||second))B.box(p,bottom,z+.076,.044,h-bottom,.109,k);
   const lights=modern?2:round(pane/.526);
   for(let m=1;m<lights;m++)C.front(l+m*pane/lights,h-.43,z+.042,.035,.433,trim);
   if(pub){
    C.front(p,1.19,z+.018,pane,.042,brass);C.front(p,1.47,z+.018,pane,.024,brass);
    for(let a of [-1,1])C.front(p+a*pane*.27,bottom,z+.027,.06,h-bottom,k);
   }
   if(west&&(!modern||number%2===0))B.front(p,h-.71,z+.114,pane,.64,white,'swag',FESTOON,max(1,round(pane/2.15)));
  }
 }
 // Projecting canvas. Ends, a striped top, dark underside and scalloped tape.
 if(depth&&!brand){
  const a=left+pier*.58,b=right-pier*.58,y=h-.422,tip=outer+depth;
  const awning=modern||paint===3?k:pub?0x284c40:paint===4||paint===9?0x96372a:k;
  let u=[a,y,tip],v=[b,y,tip],s=[b,h+.033,outer],t=[a,h+.033,outer];
  B.q(u,v,s,t,awning,null,BLIND,round((b-a)/.51));B.q(v,u,t,s,shade(awning,.72));
  B.front(x,y-.216,tip,b-a,.222,awning,'fringe',LACE,max(1,round((b-a)/2.1)));
  B.face(b,tip,a,tip,y-.15,.154,shade(awning,.69));
  for(let j of [a,b]){
   const f=[j,y,outer],e=[j,y,tip],g=[j,h+.033,outer];B.sheet(f,e,g,g,awning);
   C.face(j,outer,j,tip,y-.046,.046,black);C.face(j,tip,j,outer,y-.046,.046,black);
  }
 }else if(portico){
  // A small stone portico instead of trade canvas and a light box.
  const port=d+.92;
  for(let side of [-1,1]){
   let post=door+side*(d*.5+.194);
   B.box(post,.05,.119,.36,h-.14,.59,stone,'pier');
   C.box(post,-.07,.151,.51,.53,.66,stone);C.box(post,h-.52,.15,.52,.336,.63,stone);
  }
  B.box(door,h-.48,.429,port+.21,.183,.99,stone);
  pediment(B,door,h-.31,.462,port+.37,.312,.77,stone);
 }else if(canopyFit){
  const pw=min(w-.25,d+1.27),canopy=max(left+pw/2,min(door,right-pw/2));
  B.box(canopy,h-.193,1.04,pw,.17,1.65,wood);C.box(canopy,h-.118,1.09,pw,.042,.095,brass);
  C.top(canopy,h-.2,.31,pw-.16,-.45,0xffd995,null,LAMP);
 }
 if(blade){
  // Suspended perpendicular blade. Faces read correctly in both directions.
  const post=left+pier*.5+.032,top=G-.087,tip=1.21,colour=modern?k:0x25262b;
  B.solid(post,top-.08,tip+.16,.071,.076,tip+.39,black);
  B.solid(post,top-.94,tip,.121,.81,1.016,colour);
  for(let dir of [-1,1]){
   let q=post+dir*.064,a=dir>0?tip-.04:tip-.965,b=dir>0?tip-.965:tip-.04;
   B.face(q,a,q,b,top-.724,.279,white,signKey,SIGN);
   C.face(q,a,q,b,top-.429,.207,white,modern?'swag':'crest3',modern?FESTOON:INK);
   C.face(q,a,q,b,top-.814,.025,brass,null,LAMP);
  }
 }
 // A restrained pair of brass lamps beside a club or dining room.
 if(big||pub||royal)for(let s of [-1,1]){
  let u=x+s*(w-pier)*.5;
  C.box(u,2.21,.263,.137,.29,.47,black);C.solid(u,2.32,.346,.16,.29,.153,0x473a29);
  C.front(u,2.354,.349,.134,.22,0xffde93,null,LAMP);
  C.solid(u,2.602,.37,.184,.078,.193,brass);
 }
}

function service(plot,x,w,variant){
 const {A,B,C,F,G,R}=plot,z=F-.13,gate=min(w*.57,4.51,w-2.14),left=x-w/2,door=x+w/2-.99;
 const lintel=G-.42,u=left+gate/2+.39;
 A.front(x,-.27,z-.12,w,G+.27,0xc3ae96,'bay13',INK,max(1,round(w/2.8)));
 A.front(u,-.16,z,gate,lintel+.16,white,['mural','yard','goodsIn','paste','shutter','arch'][variant]);
 A.front(door,.02,z,1.31,2.86,0xbaa894,'door'+(1+variant%2),DOOR);
 A.box(door,-.12,.076,1.42,.206,.69,0x827c73);
 for(let s of [-1,1])B.box(u+s*gate*.5,-.11,F+.019,.124,lintel+.12,.37,slate);
 B.box(u,lintel,F+.094,gate+.35,.315,.44,0x343c44);
 B.box(door,2.896,F+.05,1.64,.177,.47,0x655446);
 C.box(door,2.998,F+.14,.554,.165,.167,black);C.front(door,3.015,F+.145,.495,.121,0xffd798,null,LAMP);
 if(w>8.9){
  let a=(u+gate/2+door-.69)/2,b=door-.69-u-gate/2;
  if(variant===1)A.front(a,.29,z+.02,b-.34,2.88,0xcdbda7,'paste');
  else{
   B.box(a,1.44,F,b-.44,1.13,.34,0x696b67);
   for(let j=0;j<10;j++)C.front(a,1.52+j*.094,F+.01,b-.52,.054,0x30353b);
   C.box(a,.22,F-.03,b-.44,.86,.26,0x5a5151);
  }
 }
 if(R()>.42){let p=left+w-.24;B.box(p,-.08,F+.069,.112,G+.26,.29,black);for(let h of [.41,1.8,3.16])C.box(p,h,F+.108,.159,.087,.28,0x767067)}
}

function pediment(m,x,y,z,w,h,d,col){
 const l=x-w/2,r=l+w,L=[l,y,z],X=[x,y+h,z],D=[r,y,z],a=[l,y,z-d],b=[x,y+h,z-d],c=[r,y,z-d];
 m.q(L,D,X,X,col);m.q(c,a,b,b,col);m.q(L,X,b,a,col);m.q(X,D,c,b,col);
}
function chimney({A,B,stone},x,y,z,w,k){
 A.solid(x,y,z,w,1.73,.83,k);A.solid(x,y+1.69,z+.068,w+.14,.165,.98,stone);
 B.solid(x,y+1.36,z+.04,w+.08,.08,.91,0x533632);
 for(let j=0;j<3;j++){
  let u=x+(j-1)*w*.282,h=j===1?.78:.67;
  B.solid(u,y+1.84,z-.232,.245,h,.25,0xad5d40);
  B.solid(u,y+1.82+h,z-.196,.317,.105,.319,0x693c31);
 }
}
function roof(plot){
 const {A,B,C,w,F,back,T:top,stone,R,royal,west,rail,lane,glass,works,n,bay}=plot;
 const l=-w/2,r=w/2,depth=F-back,ridge=royal||west&&!works&&R()>.45||rail&&R()>.68;
 const cap=glass?0x536571:works?0x9d7d67:stone;
 // Set vertical gable ends in from intersecting streets, including the
 // ends of sawtooth roofs. Otherwise they can draw across a taller sash.
 const L=l+max(0,plot.leftJoin-1.39),Dedge=r-max(0,plot.rightJoin-1.39);
 // Light catches a double bed mould and the overhanging coping. A complete
 // lead roof underneath keeps the plot closed when seen over the next one.
 A.top(0,top,F,w,depth,slate);
 A.box(0,top-.26,F+.33,w,.285,.58,cap);
 B.box(0,top-.56,F+.173,w,.165,.21,glass?black:cap);
 B.box(0,top-.315,F+.245,w,.078,.32,shade(cap,.69));
 if(ridge){
  let y=top-.025,h=royal?2.69:2.22,z=F-.56,t=z-1.14,D=back+.55;
  A.solid(0,top-.06,F-.016,w,.48,.37,shade(stone,.83));
  A.q([L,y,z],[Dedge,y,z],[Dedge,y+h,t],[L,y+h,t],slate);
  A.q([Dedge,y,D],[L,y,D],[L,y+h,D+1.05],[Dedge,y+h,D+1.05],slate);
  A.top((L+Dedge)/2,y+h,t,Dedge-L,t-D-1.05,0x565c65);
  for(let s of [-1,1]){
   let x=s<0?L:Dedge,a=[x,y,z],b=[x,y,D],c=[x,y+h,D+1.05],d=[x,y+h,t];
   if(s<0)A.q(b,a,d,c,slate);else A.q(a,b,c,d,slate);
  }
  for(let j=0;j<n;j++){
   const x=l+(j+.5)*bay,dw=min(1.52,bay*.72);
   B.box(x,top+.45,z+.112,dw,h*.73,1.28,0xaca7a2);
   B.front(x,top+.46,z+.126,dw,h*.73,white,'bay14',SASH);
   if(royal||west)pediment(B,x,top+.44+h*.73,z+.277,dw+.22,.407,1.61,stone);
   else B.box(x,top+.43+h*.73,z+.207,dw+.18,.13,1.23,slate);
  }
  if(royal){
   let a=min(w*.34,6.4);
   A.box(0,top-.04,F+.176,a,1.34,1.36,stone);
   A.front(0,top+.12,F+.188,min(2.41,a*.79),1.026,white,'crest'+plot.crest);
   pediment(A,0,top+1.21,F+.37,a+.42,1.22,1.63,stone);
   pediment(B,0,top+1.32,F+.39,a-.69,.72,.28,shade(stone,.76));
   pediment(B,0,top+1.39,F+.419,a-1.31,.49,.31,stone);
   B.box(0,top+1.166,F+.496,a+.51,.18,.51,stone);
  }else if(west&&w>7){
   for(let j of [-1,1])B.solid(j*(w*.5-.283),top+.39,F-.11,.42,.57,.46,stone);
  }
 }else if(glass||works||lane){
  let pw=w*(.26+R()*.28),u=(R()-.5)*w*.39,Y=top+(glass?1.44:1.03);
  if(!works||R()<=.46){
   A.solid(u,top-.06,F-2.53,pw,Y-top+.06,2.92,0x69747a);
   B.solid(u,Y,F-2.48,pw+.13,.114,3.01,0x41464c);
   for(let j=0;j<6;j++)B.front(u,top+.12+.125*j,F-2.52,pw-.26,.071,black);
   if(!lane){B.solid(-u,top,F-5.34,1.23,1.41,1.54,0x9c9689);B.solid(-u,top+1.3,F-5.29,1.36,.182,1.64,black)}
  }else{
   for(let j=0;j<3;j++){
    let width=(Dedge-L)/3,x=L+width*j;
    A.q([x,top,F-.42],[x+width,top,F-.42],[x+width*.75,top+1.32,F-.42],[x+width*.75,top+1.32,F-.42],0x705042);
    A.q([x+width,top,back],[x,top,back],[x+width*.75,top+1.32,back],[x+width*.75,top+1.32,back],0x64473b);
    A.q([x,top,F-.42],[x+width*.75,top+1.32,F-.42],[x+width*.75,top+1.32,back],[x,top,back],slate);
    A.q([x+width*.75,top+1.32,F-.42],[x+width,top,F-.42],[x+width,top,back],[x+width*.75,top+1.32,back],0x718c93);
   }
  }
 }else{
  const crenels=west&&R()<.48;
  A.solid(0,top-.076,F-.051,w,.66,.48,shade(stone,.84));
  B.solid(0,top+.56,F+.03,w,.131,.58,stone);
  if(crenels)for(let j=0;j<=n*2;j++){
   const b=(w-.69)/(n*2),x=l+.345+j*b;
   B.solid(x,top+.63,F+.023,.661,.56,.55,stone);
  }
  if(west||R()>.64){
   const pw=min(w-.31,2.1+bay*.58);
   A.solid(0,top+.58,F-.072,pw,.973,.668,stone);
   B.front(0,top+.648,F-.064,pw-.27,.804,white,rail?'date':'crest'+plot.crest);
   pediment(A,0,top+1.54,F+.078,pw+.29,1.06,.89,stone);
  }
 }
 if(!glass&&(!works||R()>.62)){
  chimney(plot,l+.828,top+(ridge?1.98:0),F-2.04,1.27,royal?0xbda88d:0x955340);
  if(w>11||royal)chimney(plot,r-.915,top+(ridge?1.93:.24),F-4.5,1.46,royal?0xa99881:0x825443);
 }
 if(royal||west&&R()>.45){
  // Dentils and modillions are real below-eye silhouettes under the eaves.
  for(let j=0;j<n*3;j++)C.box(l+(j+.5)*bay/3,top-.598,F+.265,.232,.294,.29,stone);
 }
}
function balcony(plot,x,y,w,depth,stonework=false){
 const {B,C,F,stone}=plot,z=F+depth,k=stonework?stone:black,rail=stonework?'stoneRail':'iron';
 B.box(x,y-.189,z+.034,w,.203,depth+.22,stonework?stone:0x565356);
 B.front(x,y,z,w,.953,white,rail,LACE,max(1,round(w/(stonework?1.43:.927))));
 B.solid(x,y+.878,z+.041,w,.073,.08,k);
 for(let d of [-1,1]){
  let u=x+(w-.064)*.5*d;
  B.face(u,z,u,F,y,.944,white,rail,LACE);B.face(u,F,u,z,y,.944,white,rail,LACE);
  C.solid(u,y,z+.027,.08,.933,.068,k);
  C.box(u-d*.169,y-.411,z-.174,.173,.229,max(.07,depth-.164),stonework?stone:black);
 }
}
function flag({B,C,F,G},x){
 let z=F+.23,y=G+1.56;
 B.solid(x,y,z+1.91,.05,.056,2.17,0x60584a);
 C.solid(x,y-.026,z+1.98,.108,.111,.114,brass);
 B.sheet([x,y-1.147,z+.23],[x+.245,y-1.22,z+1.86],[x,y,z+1.86],[x,y,z+.23],white,'flag');
}
function elevation(plot,hasNext){
 const {A,B,C,F,G,T:top,w,n,bay,back,kind,rows,R,stone,royal,west,rail,glass,works,lane}=plot;
 const high=top-G,level=high/rows,side=kind===11||kind===12?kind:royal?6:works?9:1;
 const l=-w/2,r=w/2,tone=plot.tint,fx=glass?OFFICE:SASH;
 const sheet=(x,z,X,Z,y,h,i,count,levels)=>A.face(x,z,X,Z,y,h,tone,'bay'+i,fx,count,levels);
 // Quiet party walls and a different rear elevation. Individual ridge and
 // rear offsets avoid coincident roof planes at the inside of block corners.
 sheet(l,F,r,F,G,high,kind,n,rows);
 // At a convex corner the neighbouring frontage may start right on this
 // lot's end plane. Tuck both the return and the rear behind its displays,
 // otherwise a side wall would erase the neighbour's last shop.
 const L=plot.leftJoin,D=plot.rightJoin;
 const upper=cut=>max(0,cut-1.41);
 if(L||D){
  sheet(r-D,back,l+L,back,-.23,G+.23,side,n,1);
  sheet(r-upper(D),back,l+upper(L),back,G,high,side,n,rows);
 }else sheet(r,back,l,back,-.23,top+.23,side,n,rows+1);
 for(let s of [-1,1]){
  const cut=s<0?L:D,x=s*r,end=s<0?plot.first:!hasNext;
  const z=s<0?back:F,Z=s<0?F:back;
  if(cut){
   let low=x-s*cut,hi=x-s*upper(cut);
   sheet(low,s<0?back:F-1.85,low,s<0?F-1.85:back,-.23,G+.23,side,2,1);
   sheet(hi,z,hi,Z,G,high,side,3,rows);
   A.top((x+hi)*.5,top-.025,back,abs(hi-x),back-F,slate);
  }else{
   sheet(x,z,x,Z,-.23,top+.23,end?side:glass?12:13,3,rows+1);
  }
 }
 const band=glass?0x354651:works?0x755243:stone;
 A.box(0,G-.15,F+.28,w,.246,.53,band);
 B.box(0,G+.08,F+.357,w,.115,.491,glass?0x819799:stone);
 if(works||glass){
  const beam=glass?0x3c545d:kind===10?0x61392e:0x99543c;
  for(let j=0;j<=n;j++){
   if(glass&&j%2&&j!==n)continue;
   const wide=glass?.119:.277;
   let x=l+wide/2+(w-wide)*j/n;
   B.box(x,G+.11,F+(glass?.24:.149),wide,high-.38,.309,beam);
   C.front(x,G+.151,F+(glass?.249:.16),wide*.48,high-.492,glass?0x83918b:0xb37355);
  }
  for(let j=1;j<rows;j++)B.box(0,G+j*level-.09,F+.143,w,glass?.106:.181,.171,glass?0x99a5a1:band);
  if(!glass&&n>=3&&!lane){
   // Hoist-bay balcony and beam at a former furniture warehouse.
   let a=l+(floor(n*.5)+.5)*bay;
   for(let j=0;j<rows-1;j+=2)balcony(plot,a,G+j*level+.48,bay*.862,.517);
   B.solid(a,top-.81,F+1.138,.19,.203,1.23,black);
   C.solid(a,top-1.23,F+.986,.089,.471,.062,brass);
  }
 }else{
  const pier=royal?.468:west?.326:.218;
  for(let s of [-1,1]){
   let x=s*(w-pier)*.5;
   if(royal||west&&kind!==0)B.box(x,G+.18,F+.207,pier,high-.42,.27,stone,'pier',INK,1,max(1,round(rows/2)));
   if(s===-1&&!royal){
    let u=l+.073;B.box(u,G+.04,F+.298,.089,high-.37,.158,0x393736);
    for(let j=0;j<rows;j++)C.box(u,G+.62+j*level,F+.318,.121,.082,.19,black);
   }
  }
  if(rows>2||royal){
   let y=G+level-.14;
   B.box(0,y,F+.238,w,.169,.302,stone);
   if(royal||kind===2)C.box(0,y-.119,F+.209,w,.062,.262,shade(stone,.81));
  }
  if(royal){
   for(let j=1;j<n;j++){
    let x=l+j*bay;
    B.box(x,G+.165,F+.292,.36,high-.6,.418,stone,'pier',INK,1,ceil(rows/2));
    B.box(x,G+.193,F+.366,.535,.421,.453,stone);
   }
   balcony(plot,0,G+.612,w-.4,.911,true);
   if(w>8.6&&R()>.26)flag(plot,-bay+.17);
   if(w>17.3&&R()>.53)flag(plot,bay-.17);
  }else if(!lane&&R()<(west?.72:.46)){
   const continuous=west&&R()>.54;
   if(continuous)balcony(plot,0,G+.553,w-.56,.684,kind===5||kind===7);
   else for(let j=0;j<n;j++){
    if(j%2===1&&n>3&&!rail)continue;
    balcony(plot,l+(j+.5)*bay,G+.581,bay*.718,.53);
   }
  }
  // Projecting stone stools and first-floor hoods break the silhouette at
  // oblique views. The underlying painted arch remains at the far LOD.
  for(let j=0;j<n;j++){
   let x=l+(j+.5)*bay;
   for(let k=0;k<min(3,rows);k++)C.box(x,G+(k+.142)*level,F+.143,bay*.687,.089,.185,stone);
   if(royal||kind===5||kind===6){
    let y=G+level*.918;C.box(x,y,F+.248,bay*.723,.139,.26,stone);
    if((j%2===0||n<4)&&kind!==4)pediment(C,x,y+.125,F+.224,bay*.697,.396,.26,stone);
   }
  }
 }
 if(west){
  B.front(0,G-.379,F+.394,w,.62,white,'swag',FESTOON,max(2,round(w/2.79)));
  for(let j=0;j<n;j++)C.front(l+(j+.5)*bay,G+.219,F+.379,bay*.82,.033,0xffd585,null,LAMP);
 }
 roof(plot);
}

const houseTypes={
 royal:[4,5,5,6,15,15,4],west:[0,2,2,3,4,5,6,7,7,15],east:[8,8,9,9,10,10,11,12],rail:[0,0,1,1,2,3,3,6,9],lane:[0,1,3,8,9,9,10]
};
const trades={
 royal:[0,1,4,5,5,9,12,12,12,12],west:[0,1,2,3,4,5,6,7,7,7,9,11,11,15],east:[0,2,3,4,6,6,7,8,8,10,13,13,14,14],rail:[0,1,2,2,3,4,4,6,9,10,12,14,15,15]
};
function buildStrip({x,z,w,yaw=0,style},region,fronts){
 if(!(w>0))return;
 const seed=Math.imul(round(x*271),73856093)^Math.imul(round(z*271),19349663)^round(yaw*937),R=stream(seed);
 const pick=a=>a[floor(R()*a.length)],c=cos(yaw),s=sin(yaw);
 if(!Object.hasOwn(houseTypes,style))style='rail';
 const royal=style==='royal',west=style==='west',east=style==='east',lane=style==='lane',rail=style==='rail';
 const pace=royal?21:east?16:rail?8.65:west?11.82:12.43;
 const count=max(1,round(w/pace*(.87+.27*R()))),types=houseTypes[style];
 // Only join genuinely adjacent returns; gaps for entrances and landmarks
 // must retain their full end elevations. Input ordering isn't significant.
 function join(dir){
  const px=x+dir*c*w*.5,pz=z-dir*s*w*.5;
  for(const f of fronts){
   const ca=cos(f.yaw||0),sa=sin(f.yaw||0),nx=dir*(c*sa-s*ca),nz=c*ca+s*sa;
   if(nx<.66)continue;
   const dx=px-f.x,dz=pz-f.z,offset=dx*sa+dz*ca,along=dx*ca-dz*sa;
   if(abs(offset)<.35&&abs(along)<=f.w*.5+.35&&abs(along+1.51*dir)<f.w*.5+.35)return (1.79+offset+max(0,-8*nz))/nx;
  }
  return 0;
 }
 const left=join(-1),right=join(1);
 let start=-w*.5,last=-1,course=pick(types),previous=[],number=0;
 for(let j=0;j<count;j++){
  let span=(w*.5-start)/(count-j),width=j===count-1?span:span*(.852+R()*.296),u=start+width*.5;
  const a=x+u*c,b=z-u*s;
  const A=region(0,a,b,c,s),B=region(1,a,b,c,s),C=region(2,a,b,c,s);
  // A terrace can share the same stock brick for several lots. On the high
  // street an accidental duplicate neighbour is much less likely.
  if(!rail||j%3===0||R()>.66)course=pick(types);
  if(!rail&&course===last)course=pick(types);
  let kind=course;last=kind;
  const glass=kind===11||kind===12,works=kind>=8&&kind<=10;
  const n=max(1,round(width/(glass?1.84:works?3.37:royal?3.26:2.79))),bay=width/n;
  const G=(royal?4.66:west?4.19:lane?3.77:glass?4.4:3.95)+.141*R();
  const rows=glass?4+floor(R()*3):royal?3+floor(R()*2):west?3+floor(R()*3):lane?2+floor(R()*2):rail?2+floor(R()*2):2+floor(R()*4);
  const level=(royal?4.06:works?3.64:rail?3.27:3.56)+R()*.303,T=G+rows*level;
  const F=-.036-R()*(lane?.17:.194),back=-7.77-R()*.571,stone=pick([limestone,0xd4c1a4,0xc3b197,0xe0d7c5]);
  const tint=pick(royal?[white,0xf6efe2,0xf5f6f6]:[0xead9c2,white,0xeddece,0xc9c3c1,0xe7e8ed,0xe2c7be]);
  const leftJoin=j?0:min(width*.43,left),rightJoin=j===count-1?min(width*.43,right):0;
  const plot={A,B,C,R,w:width,F,G,T,back,n,bay,kind,tint,rows,royal,west,rail,east,lane,glass,works,stone,first:j===0,leftJoin,rightJoin,streetNo:abs(seed)%32,crest:(abs(seed)+j)%4};
  if(width<4.42){
   A.front(0,-.32,F,width,T+.32,tint,'bay13',INK,1,rows+1);
   A.face(width*.5,back,-width*.5,back,-.32,T+.32,tint,'bay13',INK,1,rows+1);
   for(let dir of [-1,1]){let end=width*.5*dir;A.face(end,dir>0?F:back,end,dir>0?back:F,-.32,T+.32,tint,'bay13',INK,3,rows+1)}
   A.top(0,T,F,width,F-back,slate);
  }else{
   elevation(plot,j+1<count);
   const sections=max(1,min(floor(width/5.46),round(width/(royal?10.67:east?8.61:lane?8.25:7.03))));
   for(let h=0;h<sections;h++){
    const size=width/sections,mid=(h+.5)*size-width*.5;
    const address=abs(s)<.001?addresses.find(([px,pz])=>pz===z&&abs(px-a-mid*c)<size/2):null;
    if(lane||works&&R()<(rail?.35:.19))service(plot,mid,size,(abs(seed)+number++)%6);
    else{
     let id;
     for(let attempt=0;attempt<12;attempt++){
      const t=glass&&R()>.59?13:pick(trades[style]);
      id=t*4+floor(R()*4);
      if(!previous.includes(id)&&t!==floor(previous[0]/4)&&signs[id].paint!==signs[previous[0]]?.paint)break;
     }
     previous.unshift(id);previous.length=min(8,previous.length);
     shop(plot,mid,size,id,number++,address);
    }
   }
  }
  start+=width;
 }
}

/** Build once on a world-space scene/group. The owner drives ctx.u.night;
 * update only changes band visibility, never rebuilds buffers or shop art. */
export function parades(scene,ctx,fronts){
 if(!fronts.length)return ()=>{};
 const {map,book}=paintBook(ctx.compact),material=finish(ctx,map);
 const cells=[new Map(),new Map(),new Map()],size=[144,68,38];
 function region(layer,x,z,c,s){
  let grid=cells[layer],scale=size[layer],key=floor(x/scale+.5)+':'+floor(z/scale+.5);
  let m=grid.get(key);if(!m){m=new Run(book);grid.set(key,m)}return m.place(x,z,c,s);
 }
 for(const front of fronts)buildStrip(front,region,fronts);
 const bands=[];
 for(let layer=0;layer<3;layer++){
  const range=[485,139,49][layer]*(ctx.compact?.84:1);
  for(let r of cells[layer].values()){
   const mesh=r.bake(scene,material,['street walls','silhouettes','joinery'][layer]);
   bands.push({mesh,box:mesh.geometry.boundingBox,layer,r2:range*range});
  }
  cells[layer].clear();
 }
 return function update(state){
  const {x,y,z}=state.camera.position,wide=y>33;
  for(const band of bands){
   const {min:a,max:b}=band.box;
   const dx=max(0,a.x-x,x-b.x),dz=max(0,a.z-z,z-b.z),dy=max(0,y-b.y);
   const d2=dx*dx+dy*dy+dz*dz;
   band.mesh.visible=(wide&&band.layer===0)||d2<band.r2;
   band.mesh.castShadow=band.layer===0&&d2<23500;
  }
 };
}
