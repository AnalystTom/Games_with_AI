// King's Cross • Cubitt's twin spans, the Western Concourse and the Midland Grand.
// Set out in metres from © OpenStreetMap contributors (ODbL 1.0). Elevations,
// interior, railway, shop windows and signwriting are original interpretations.
import * as T from 'three';

const {PI, sin, cos, hypot, atan2, sqrt, abs, max, min, round} = Math;
const TAU=2*PI, HALF=PI*.5, white=0xffffff, cream=0xe3d5b9, lead=0x42444a,
  blue=0x122237, soot=0x222933, iron=0x394451, zinc=0x99a0a3, gold=0xc49751,
  ashlar=0xb9a993, sandstone=0xe4d3b7, stock=0xe9e2d7, oxblood=0xdc8775;
const KX=[-9.33,-26.48,.0436];
const lighten=(c,n)=>new T.Color(c).multiplyScalar(n);
const corner=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
const arc=(x,y,z,r,a)=>[x+r*cos(a),y+r*sin(a),z];
const rect=(u=0,v=0,s=1,t=1)=>[u,v,s,v,s,t,u,t];

// One live typesheet; never a canvas or a material per shop, pane or destination.
function letterpress(random){
 const sheet=document.createElement('canvas'), size=2048, faces={};
 sheet.width=sheet.height=size;
 const c=sheet.getContext('2d'), tiles=[];
 const add=(id,w,h,draw)=>tiles.push({id,w,h,draw});
 const fill=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const disk=(col,x,y,r)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
 const label=(s,x,y,h,w,col='#fff9ea',align='center',font='bold @px Manrope, Arial, sans-serif')=>{
  c.textAlign=align;c.textBaseline='middle';c.font=font.replace('@',round(h));c.fillStyle=col;c.fillText(s,x,y,w);
 };
 function rail(x,y,h,col){
  c.save();c.translate(x,y);c.scale(h/100,h/100);c.lineWidth=12;c.strokeStyle=col;
  c.beginPath();c.moveTo(-76,-19);c.lineTo(76,-19);c.moveTo(-76,19);c.lineTo(76,19);
  c.moveTo(-20,-51);c.lineTo(39,-19);c.lineTo(-39,19);c.lineTo(20,51);c.stroke();c.restore();
 }
 for(const [k,t] of [['cubitt','#fff3d4'],['midland','#152333']])add(k,416,416,()=>{
  c.translate(208,208);disk('#141c24',0,0,207);disk('#be985d',0,0,201);disk(t,0,0,197);
  const ink=k==='cubitt'?'#131e26':'#ffdf92';
  for(const r of [190,172,125,118]){c.strokeStyle=ink;c.lineWidth=r===172?3:1.8;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()}
  for(let i=0;i<60;i++){
   fill(ink,i%5?-1.7:-3.5,-189,i%5?3.4:7,i%5?11:17);
   if(!(i%5))label(['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'][i/5],0,-144,48,68,ink,'center','bold @px Georgia,serif');
   c.rotate(TAU/60);
  }
  if(k==='midland')for(let i=0;i<12;i++){disk('#b79558',0,-103,4);c.rotate(TAU/12)}
  disk(ink,0,0,10);disk('#ac8752',0,0,6);
 });
 add('roundel',396,328,()=>{disk('#db0d14',198,164,161);c.globalCompositeOperation='destination-out';disk('black',198,164,118);c.globalCompositeOperation='source-over';fill('#061b62',1,126,394,76);label('UNDERGROUND',198,167,47,366,'white')});
 add('cross',916,126,()=>{rail(89,63,93,'#e63527');label('King’s Cross',196,67,110,701,'#fffdf4','left')});
 add('double',256,206,()=>{fill('#e41c24',0,0,256,206);rail(128,104,132,'white')});
 // Three different timetable pages, using the same timebase as the clock hands.
 let minute=1122;
 for(let page=0;page<3;page++)add('board'+page,665,274,()=>{
  c.scale(665/892,274/368);
  fill('#0c141b',0,0,892,368);fill(page===2?'#11645d':'#094289',0,0,892,48);rail(48,24,28,'white');label(page===2?'Arrivals':'Departures',90,26,34,396,'white','left');label('London King’s Cross',874,26,29,340,'white','right');
  const cities=[['Leeds','Cambridge','Edinburgh','Newcastle','York','King’s Lynn','Hull'],['Peterborough','Bradford','Edinburgh','Cambridge','Doncaster','Lincoln','Harrogate'],['Newcastle','Leeds','York','Cambridge','Newark','Edinburgh','Stevenage']];
  const two=n=>('0'+n).slice(-2);
  const list=cities[page].map((name,i)=>{
   const mins=minute+[3,6,10,18,21,24,27][i]+[0,31,-3][page];
   return [two(Math.floor(mins/60)%24)+':'+two(mins%60),name,page===2?[3,9,4,10,5,0,2][i]:page||i>=3?'—':[6,11,1][i],page===0&&i<3?'Boarding':page===2&&!i?'Arriving':'On time'];
  });
  const text=['Time',page===2?'From':'Destination','Plat.','Expected'];
  [text,...list].forEach((line,i)=>{
   if(i%2)fill('#19222c',2,53+i*39,888,39);
   line.forEach((v,j)=>label(v,[21,170,569,694][j],74+i*39,i?30:24,[131,371,100,173][j],!i?'#b8d7ff':j!==3?'#ffbd50':i===1||i===3?'#99fc9d':'white','left','bold @px monospace'));
  });
 });
 add('map',216,414,()=>{
  fill('#1a2735',0,0,216,414);fill('#ffcf16',0,0,216,45);label('i',27,23,38,31,'#141f2e');label('King’s Cross',48,25,22,156,'#141f2e','left');
  label('St Pancras    ←',16,73,20,185,'white','left');label('Euston Road  →',16,105,20,185,'white','left');
  fill('#e4d3ac',9,133,198,240);c.save();c.beginPath();c.rect(9,133,198,240);c.clip();c.translate(106,251);c.rotate(-.48);
  for(let i=-6;i<=6;i++)for(let j=-5;j<=5;j++)fill(random()>.89?'#66aa7d':'#9ca6b2',i*31,j*35,18+8*random(),26+5*random());
  fill('#91b9cc',-170,-63,350,9);fill('#fffae0',-190,41,380,14);disk('#192d55',0,0,10);disk('#f7b931',0,0,6);c.restore();label('You are here',108,393,16,180);
 });
 add('railway',234,334,()=>{fill('#4a3531',0,0,234,334);fill('#bc9655',4,4,226,326);fill('#282934',9,9,216,316);label('1852',117,69,52,190,'#ffecac','center','@px Georgia');for(let [i,l] of ['KING’S CROSS','STATION','•','Lewis Cubitt','Architect','Great Northern','Railway'].entries())label(l,117,125+27*i,19,189,'#fff2bc','center','@px Georgia')});
 add('poster',256,392,()=>{
  fill('#0a354a',0,0,256,392);disk('#e87c4c',158,166,78);for(let i=0;i<3;i++){c.fillStyle=['#c7e1cb','#689d92','#154e5d'][i];c.beginPath();c.moveTo(0,279);for(let j=0;j<=8;j++)c.lineTo(32*j,123+56*i+random()*44);c.lineTo(260,298);c.lineTo(0,298);c.fill()}
  for(let i=0;i<5;i++)disk('#0a354a',27+i*51,276,19);fill('#0a354a',0,272,256,36);fill('#fff2b6',1,246,179,8);fill('#db5735',1,254,180,7);label('THE HIGHLANDS',128,36,34,233,'#ffefcd','center','@px Anton, sans-serif');label('Over the viaduct',128,337,29,238,'#ffdf91','center','italic @px Georgia');label('LONDON   /   INVERNESS',128,374,15,219);
 });
 add('shop',624,306,()=>{
  const g=c.createLinearGradient(0,0,0,306);g.addColorStop(0,'#45291d');g.addColorStop(.24,'#c48144');g.addColorStop(.38,'#4b3431');g.addColorStop(1,'#161727');fill(g,0,0,624,306);
  for(let i=0;i<4;i++){
   for(let j=0;j<46;j++){const h=9+random()*21;fill(['#ba792c','#a44621','#4d6f5f','#ede1af','#713829','#cc9753'][round(random()*5)],14+j*13,139+31*i-h,10,h);fill('#ffde9b',14+j*13,135+31*i-h*.3,9,3)}
   fill('#382521',0,139+31*i,624,6);
  }
  for(let i=0;i<6;i++){
   const x=49+i*105;fill('#392629',x,0,3,62);c.shadowBlur=21;c.shadowColor='#ffe59e';disk('#fff3ac',x,63,13);c.shadowBlur=0;fill('#58301d',x-17,46,35,15);
  }
  fill('#291e1c',5,243,607,65);for(let j=0;j<30;j++)fill('#603723',9+21*j,250,14,47);fill('#d2a471',0,242,624,7);
 });
 // The displays are painted per trade, then recessed behind real glass.
 const path=(colour,...points)=>{c.fillStyle=colour;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fill()};
 const print='bold @px Georgia, serif';
 for(const name of ['espresso','books','oven','garden'])add(name,374,298,()=>{
  const wall=c.createLinearGradient(0,0,0,298);wall.addColorStop(0,'#1b1520');wall.addColorStop(.61,'#885537');wall.addColorStop(1,'#332224');fill(wall,0,0,374,298);
  if(name==='espresso'){
   for(let j=0;j<9;j++)for(let i=-1;i<13;i++)fill((i+j)%3?'#bb9d7d':'#cfb79b',i*31+15*(j%2),96+j*13,30,12);
   for(let j=0;j<2;j++){
    const x=15+j*183;fill('#705138',x,45,159,80);fill('#20352e',x+4,49,151,72);
    label(j?'FRESH TODAY':'THE BLEND',x+79,63,15,133,'#ffe4b2','center',print);
    for(let i=0;i<4;i++){fill('#b4a782',x+19,77+i*10,60+random()*37,2.4);fill('#dad9b7',x+128,77+i*10,14,3)}
   }
   fill('#392c2b',3,204,362,66);fill('#b37e52',47,183,249,30);fill('#2f3538',22,158,155,54);fill('#985139',19,147,163,35);
   for(let i=0;i<7;i++){const x=27+i*22;fill('#ecd6a6',x,136,15,11);disk('#4e2420',x+7,164,6);disk('#a5a295',x+5,163,2)}
   for(let i=0;i<3;i++){fill('#c3b19c',33+52*i,183,29,7);fill('#efe6c5',41+52*i,198,19,12)}
   for(let i=0;i<5;i++)for(let j=0;j<4+i%3;j++)fill(i%2?'#833331':'#e9ba72',220+i*27,201-j*9,19,7);
  }else if(name==='books'){
   for(let j=0;j<4;j++){
    const y=81+j*48;fill('#402928',0,y,374,9);fill('#c69860',0,y,374,2);
    for(let i=0;i<18;i++){
     const x=i*21+1,h=24+random()*17;fill(['#d9a738','#ede7c2','#1e6565','#ae352b','#33485c'][round(random()*4)],x,y-h,18,h);
     fill('#f7d599',x+2,y-h+3,14,2);fill('#f2ca96',x+2,y-h+7,10,2);disk('#180e1c88',x+9,y-9,5);
    }
   }
   fill('#214659',72,192,216,43);label('NEW THIS WEEK',180,215,21,197,'#ffdda4','center',print);
  }else if(name==='garden'){
   for(let i=0;i<220;i++){
    const x=random()*374,y=82+random()*118;c.save();c.translate(x,y);c.rotate(random()*2-1);
    path(['#183327','#33502f','#58794e','#84973a'][round(random()*3)],[0,-24],[7,0],[0,31],[-8,3]);c.restore();
   }
   for(let i=0;i<8;i++){
    const x=i*54+3,y=113+random()*48;
    path(i%2?'#b98548':'#c7b496',[x-24,y],[x+24,y],[x+8,229],[x-9,229]);
    for(let k=0;k<23;k++){const r=random()*22,a=TAU*random();disk(['#d12e43','#fff1ca','#faae37','#a02d58'][i%4],x+cos(a)*r,y+sin(a)*r,4+random()*3)}
   }
  }else{
   fill('#2c2225',16,26,347,179);fill('#916542',24,37,331,163);
   for(let i=0;i<4;i++){
    const y=70+i*43;
    for(let j=0;j<9;j++){
     const x=26+36*j;fill('#5d3628',x,y-18,37,19);disk('#d0853f',x+14,y-11,11);disk('#efb050',x+20,y-12,10);fill('#ffda7c',x+10,y-15,14,3);
    }
    fill('#33231d',24,y,327,11);fill('#f2b657',25,y,324,3);for(let j=0;j<4;j++)fill('#ddbf9f',60+j*80,y+3,18,8);
   }
  }
  fill('#342423',0,223,374,75);fill('#d8a567',0,223,374,6);for(let x=0;x<374;x+=19)fill('#734329',x,231,14,67);
  for(let x of [58,297]){
   fill('#191b22',x,0,3,44);c.shadowBlur=23;c.shadowColor='#ffdb78';disk('#ffe494',x,49,11);c.shadowBlur=0;path('#1c2827',[x-24,49],[x-9,31],[x+9,31],[x+24,49]);
  }
 });
 add('menu',226,316,()=>{
  fill('#9b6345',0,0,226,316);fill('#20312d',7,7,212,302);
  label('PARCEL',113,40,31,190,'#ffe1a1','center',print);label('•  ROASTERY  •',113,71,19,193);
  fill('#d6b674',25,94,176,2);
  for(let [i,row] of ['Espresso    2.40','Flat white  3.45','Latte       3.60','Iced mocha  4.10','Tea         2.50'].entries())label(row,113,119+i*28,18,182,'#efe6d1','center','@px monospace');
  label('Open from 6 am',113,277,21,183,'#ffc082','center','italic @px Georgia');
 });
 add('coast',228,350,()=>{
  fill('#448fa5',0,0,228,350);disk('#ffe6a2',157,141,44);path('#ffc685',[0,180],[42,140],[98,164],[117,149],[229,187],[229,268],[0,269]);fill('#156679',0,193,228,157);
  for(let i=0;i<93;i++)fill('#eae3ba96',random()*228,196+random()*76,random()*23,1.5);
  path('#fcf2ce',[84,103],[84,204],[18,204]);path('#f35933',[90,117],[90,204],[131,204]);path('#183547',[0,208],[153,208],[137,226],[17,226]);
  label('THE COAST',114,45,42,204,'#ffffdc','center',print);label('A day away',114,291,31,206,'#ffdf8f','center','italic @px Georgia');label('LONDON    /    BERWICK',114,325,15,198);
 });
 add('roast',225,350,()=>{
  fill('#9e3028',0,0,225,350);disk('#ecaa54',110,172,94);disk('#f8d4a7',110,170,63);disk('#5a1d18',110,170,54);disk('#9a4226',110,170,51);
  for(let i=0;i<4;i++){disk('#ebc38d',110,150+12*i,27-i*3);disk('#9a4226',110,156+12*i,24-i*3)}
  label('Next stop:',112,41,32,200,'#ffdcab','center','italic @px Georgia');label('COFFEE',112,291,41,190,'#fff4cd','center',print);label('P A R C E L    /    N 1 C',112,328,15,191);
 });
 add('escalator',501,246,()=>{
  fill('#211f2c',0,0,501,246);
  for(let i=0;i<8;i++){
   const y=23+i*13;fill(i%2?'#504d54':'#282e3c',0,y,501,8);for(let s of [-1,1])fill('#f4efd2',250+s*(198-i*17)-32,y,64,4);
  }
  for(let s of [-1,1]){
   path('#b2a992',[250+s*250,28],[250+s*76,129],[250+s*69,207],[250+s*248,255]);
   for(let j=1;j<=9;j++){const x=250+s*(75+j*j*2.21);fill('#595252',x,120-j*j,2,168)}
   path('#132a50',[250+s*250,91],[250+s*76,148],[250+s*76,158],[250+s*248,131]);
  }
  fill('#142956',159,90,182,34);label('All lines   ↓',250,108,26,150);
  for(let j=0;j<12;j++){const y=187+j*j*.52;fill('#55535b',250-98-j*j*.65,y,196+j*j*1.3,1+j*.26)}
 });
 add('saloon',249,110,()=>{
  fill('#272d34',0,0,249,110);fill('#ac956b',6,6,237,95);fill('#fff3ba',6,11,237,8);
  for(let i=0;i<6;i++){
   const x=12+i*39;fill('#514943',x,29,34,9);if(random()<.7){disk('#36343a',x+7,60,10);fill('#343036',x-3,68,22,23)}fill('#652931',x,71,28,28);
  }
  fill('#93bfd04f',7,5,235,99);fill('#302b34',124,0,5,110);
 });
 add('buslane',271,187,()=>{label('BUS',136,44,98,261,'#efc25f');label('STOP',136,137,99,265,'#efc25f')});
 // Paired pointed lights and a small quatrefoil. Transparent spandrels let the
 // relief of the red-brick wall come through between the archivolts.
 add('gothic',218,408,()=>{
  function arch(x,y,w,h,fillColor,line,width){
   const b=y-h+w*1.47;
   c.beginPath();c.moveTo(x-w,y);c.lineTo(x-w,b);c.quadraticCurveTo(x-w,b-w*.78,x,y-h);c.quadraticCurveTo(x+w,b-w*.78,x+w,b);c.lineTo(x+w,y);c.closePath();c.fillStyle=fillColor;c.fill();c.lineWidth=width;c.strokeStyle=line;c.stroke();
  }
  arch(109,399,98,385,'#432628','#c88e65',13);arch(109,398,88,368,'#58403b','#edbd87',7);
  for(let x of [68,150]){
   arch(x,391,36,267,'#32485a','#f5d6a2',7);
   for(let j=0;j<5;j++){
    fill(j%2?'#627a8b':'#708591',x-32,186+j*39,64,36);
    fill('#253542',x-30,186+j*39,61,6);
    fill('#d0b99b',x-35,219+j*39,70,4);
   }
   fill('#d0bdac',x-2.5,170,5,222);
  }
  disk('#d2b08c',109,103,36);disk('#362328',109,103,31);
  for(let i=0;i<4;i++){disk('#e6ba89',109+14*cos(i*HALF),103+14*sin(i*HALF),14);disk('#516379',109+14*cos(i*HALF),103+14*sin(i*HALF),10)}
  fill('#d1ab83',0,395,218,12);
 });
 add('sash',160,274,()=>{
  const g=c.createLinearGradient(0,0,84,274);g.addColorStop(0,'#344052');g.addColorStop(.59,'#889da6');g.addColorStop(.6,'#574e4a');g.addColorStop(1,'#242b36');fill(g,0,0,160,274);
  for(let x of [0,137])fill('#d5baa24d',x,0,24,274);fill('#19212c99',0,0,160,23);
  for(let x of [0,76,152])fill('#ded7c3',x,0,8,274);for(let y of [0,62,127,199,266])fill('#ded7c3',0,y,160,8);
 });
 for(const [id,name,bg,fg] of [
  ['departs','↑  Departures     0–11','#113769'],['arrive','Way out  ↑    Euston Road','#122134','#ffdd37'],['gates','Platforms  0 – 8  ↑','#0c3a70'],['tube','Underground  ↓','#0c2666'],['station','King’s Cross St. Pancras','#102358'],['west','←  St Pancras International','#12233a'],['east','↑   King’s Cross     Trains','#172736'],['tickets','Tickets    i    Information','#122f5d'],['gn','G R E A T   N O R T H E R N   H O T E L','#16222b','#f2d297'],['bar','G N H    •    B A R','#252221','#ffeab8'],['pancras','St Pancras International','#122539'],['coal','C O A L    &    S T E A M','#3c201a','#ffebca'],['bake','THE   LITTLE   BAKEHOUSE','#862b20'],['florist','Wild  •  Flowers','#194638'],['coffee','P A R C E L    C O F F E E','#16423c'],['news','BOOKS   &   PAPERS','#162545'],['food','THE  PANTRY','#383327'],['st','EUSTON ROAD    NW1','#f8f5ed','#1b1c25'],['bus','King’s Cross Station','#c82129'],['hotel','M I D L A N D    G R A N D','#31232c','#ffe7ae']
 ])add(id,470,60,()=>{fill(bg,0,0,470,60);label(name,235,32,41,442,fg)});
 add('stop',166,212,()=>{fill('#faf5e8',0,0,166,212);disk('#d81922',83,74,60);disk('#fffce9',83,74,45);fill('#d81922',11,63,144,23);label('BUS STOP',83,76,19,134);fill('#d81922',0,146,166,66);label('30   73  205',83,181,25,157)});
 add('platform',466,138,()=>{
  fill('#111719',0,0,466,138);fill('#eed7ae',6,6,454,126);fill('#192024',10,10,446,118);
  label('PLATFORM',161,73,49,252,'#fff2ce','center',print);
  label('9',342,70,97,65,'#fff2ce','center',print);
  label('3',393,47,44,42,'#fff2ce','center',print);label('4',393,94,44,42,'#fff2ce','center',print);fill('#eed7ae',372,66,42,4);
  for(let x of [19,447])for(let y of [20,118])disk('#ba9861',x,y,4);
 });
 add('machine',229,139,()=>{
  fill('#11479b',0,0,229,139);label('Your journey',114,21,21,205);
  for(let j=0;j<3;j++){
   fill(j?'#def0f3':'#ffe269',10,39+32*j,209,28);
   label(['Buy tickets    →','Collect tickets  →','Travel information  →'][j],20,54+j*32,16,189,'#11264b','left');
  }
 });
 add('info',113,113,()=>{disk('#092956',56,56,55);disk('#f4f3db',56,56,51);disk('#0b3c72',56,56,48);label('i',56,61,90,61,'#fef8da','center',print)});
 add('travel',378,70,()=>{fill('#163467',0,0,378,70);label('Travel information',189,37,35,357)});
 add('collect',421,71,()=>{fill('#154280',0,0,421,71);label('Buy  /  Collect tickets',211,38,38,390)});
 const rows=[],displays=[];let bottom=0;
 for(const tile of tiles.sort((a,b)=>b.h-a.h)){
  let row=rows.find(r=>r.x+tile.w+8<=size);
  if(!row){row={x:0,y:bottom};bottom+=tile.h+8;rows.push(row)}
  if(bottom>size)throw Error('Station typesheet full');
  const {x,y}=row;row.x+=tile.w+8;
  const draw=()=>{c.save();c.translate(x+4,y+4);c.beginPath();c.rect(0,0,tile.w,tile.h);c.clip();tile.draw();c.restore()};
  draw();if(tile.id.startsWith('board'))displays.push(draw);
  faces[tile.id]=rect((x+5)/size,1-(y+tile.h+3)/size,(x+tile.w+3)/size,1-(y+5)/size);
 }
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=6;
 function service(clock){
  const next=Math.floor(clock/60);if(next===minute)return;
  minute=next;for(let draw of displays)draw();map.needsUpdate=true;
 }
 return {faces,map,service};
}

function finishes(ctx,map){
 const options={vertexColors:true,side:T.DoubleSide};
 const base=(o={})=>new T.MeshBasicMaterial({...options,...o});
 const blocks=ctx.tex('kingsStocks');blocks.wrapT=blocks.wrapS=T.RepeatWrapping;blocks.anisotropy=8;
 const stocks=new T.MeshStandardMaterial({...options,map:blocks,bumpMap:blocks,bumpScale:.011,roughness:.86});
 const stone=new T.MeshLambertMaterial(options),iron=new T.MeshStandardMaterial({...options,roughness:.47,metalness:.29});
 // Rain streaks, soot above the plinth and pools of light from the stone uplighters.
 for(const mat of [stocks,stone]){
  mat.customProgramCacheKey=()=>mat===stocks?'kx-stocks':'kx-dressings';
  mat.onBeforeCompile=s=>{
   s.uniforms.kNight=ctx.u.night;s.uniforms.kWet=ctx.u.wet;s.uniforms.kBlocks={value:blocks};
   s.vertexShader='varying vec3 kP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nkP=position;');
   s.fragmentShader='uniform float kNight,kWet;uniform sampler2D kBlocks; varying vec3 kP;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 q=vec2(kP.x+.651*kP.z,kP.y);
    float stain=texture2D(kBlocks,q*vec2(.053,.0085)).r;
    float stoneGrain=texture2D(kBlocks,q*.137).g;
    float grime=.63+.31*smoothstep(.05,1.72,kP.y)+.06*smoothstep(.8,3.2,kP.y);
    diffuseColor.rgb*=grime*(.689+stain*.43+stoneGrain*.322)*(1.-.109*kWet);
    float high=step(25.,kP.y);float x=kP.x+9.33+.0436*(kP.z+26.48);
    float station=1.-smoothstep(1.8,6.,abs(kP.z+26.48-.0436*x));
    float span=abs(abs(x)-16.79);float r=length(vec2(span,max(0.,kP.y-8.)));
    float wash=.8/(1.+.26*pow(abs(r-14.),2.))+.43/(1.+.18*x*x);
    float spot=min(abs(mod(q.x+4.,8.)-4.),4.);
    float ups=.42/(1.+.14*spot*spot+.007*abs(q.y-3.)*abs(q.y-3.));
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.46)*kNight*(ups+station*wash+.46*high);
   `);
  };
 }
 // Two-sided, through-lit iron and glass roof. The colours are specified at the
 // ribs, so even the shaded side catches light from the skylight and light wells.
 const shell=new T.MeshLambertMaterial({...options,emissive:0x292e38});
 shell.onBeforeCompile=s=>{
  s.uniforms.kNight=ctx.u.night;
  s.fragmentShader='uniform float kNight;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(.41,.48,.58)*(.76+.5*kNight);`);
 };
 const glass=base({transparent:true,depthWrite:false,opacity:.74});glass.forceSinglePass=true;
 glass.onBeforeCompile=s=>{
  s.uniforms.kNight=ctx.u.night;s.uniforms.kSky=ctx.u.sky;
  s.vertexShader='varying vec3 kP,kN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nkP=position;kN=normal;');
  s.fragmentShader='varying vec3 kP,kN;uniform float kNight;uniform sampler2D kSky;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 eye=normalize(cameraPosition-kP);vec3 n=normalize(kN);
   vec3 d=reflect(-eye,n);float angle=atan(d.x,d.z)*.15915+.5;
   vec2 st=vec2(angle,.5+.319*asin(clamp(d.y,-1.,1.)));
   vec3 sky=texture2D(kSky,st).rgb;
   float b=floor(angle*48.);float city=fract(sin(b*153.32)*385.34);
   float roof=.115+.137*city-.017*abs(fract(angle*48.)-.5);
   float horizon=smoothstep(roof-.011,roof+.011,d.y);
   float flare=pow(max(0.,1.-abs(dot(n,eye))),4.);
   vec3 buildings=vec3(.019,.027,.048)+vec3(.088,.074,.061)*city*step(.56,fract(d.y*29.))*step(.41,fract(angle*383.));
   diffuseColor.rgb*=mix(buildings+.073,vec3(.207,.31,.438)+sky*vec3(.22,.32,.48),horizon)*(.87+flare*.92)*(1.-kNight*.85);
   diffuseColor.rgb+=vec3(.016,.031,.053);
   diffuseColor.a=clamp(diffuseColor.a+flare*.23-kNight*.27,.29,.94);
  `);
 };
 const lettering=base({map,alphaTest:.39}),lights=base();
 function fade(add){
  const m=base({transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending});m.forceSinglePass=true;
  m.customProgramCacheKey=()=>add?'kx-spot':'kx-shade';
  m.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 footprint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfootprint=2.*uv-1.;');
   s.fragmentShader='varying vec2 footprint;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    diffuseColor.a*=pow(max(.0,1.-dot(footprint,footprint)),2.);`);
  };return m;
 }
 const contact=fade(false);contact.color.set(0x0c1015);contact.opacity=.52;
 const tile=ctx.tex('paving');tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.anisotropy=6;
 const floor=new T.MeshStandardMaterial({...options,map:tile,roughness:.458,metalness:.074,emissive:0x11141b});
 return {stocks,stone,iron,shell,lights,lettering,glass,contact,pool:fade(true),floor,rooms:base({map,alphaTest:.42})};
}

export function buildWalk(scene,ctx,data){
 let seed=18101852;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const {faces,map,service}=letterpress(random), paint=finishes(ctx,map);
 const blocks=[],blockers=[],batches=new Map(),clocks=[];
 // Rotate local elevations into the surveyed plan. Decorations and collisions use the same transform.
 let X=0,Z=0,A=0,C=1,S=0,area='Cubitt';
 const xy=(x,z)=>[X+x*C-z*S,Z+x*S+z*C];
 function at(x,z,a,draw){
  const prev=[X,Z,A,C,S];[X,Z]=xy(x,z);A+=a;C=cos(A);S=sin(A);draw();[X,Z,A,C,S]=prev;
 }
 function edge(a,b,draw){
  const dx=b[0]-a[0],dz=b[1]-a[1];at(a[0]+dx/2,a[1]+dz/2,atan2(dz,dx),()=>draw(hypot(dx,dz)));
 }
 const solid=(x,z,w,d)=>blocks.push(corner(x,z,w,d).map(p=>xy(...p)));
 const stop=(x,z,r)=>blockers.push([...xy(x,z),r]);
 const ink=new T.Color(),unit=rect();
 function quad(kind,col,a,b,c,d,uv){
  const key=area+' • '+kind;
  let g=batches.get(key);if(!g)batches.set(key,g={kind,p:[],uv:[],rgb:[],index:[]});
  const pts=[a,b,c,d],i=g.p.length/3;
  g.index.push(i,i+1,i+2);if(c!==d)g.index.push(i,i+2,i+3);
  const brick=kind==='stocks'&&!uv,side=brick&&abs(a[0]-b[0])<abs(a[2]-b[2]);
  ink.set(col);
  for(const [x,y,z] of pts){
   g.p.push(X+x*C-z*S,y,Z+x*S+z*C);g.rgb.push(ink.r,ink.g,ink.b);
   if(brick)g.uv.push((side?z:x)/5.4,y/4.8);
  }
  if(!brick)g.uv.push(...(uv||unit));
 }
 function face(k,col,x,y,z,w,h,uv){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2;
  quad(k,col,[l,b,z],[r,b,z],[r,t,z],[l,t,z],uv);
 }
 function panel(key,x,y,z,w,h,col=white){face('lettering',col,x,y,z,w,h,faces[key])}
 function box(k,col,x,y,z,w,h,d){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,u=z+d/2,v=z-d/2;
  const p=[[l,b,u],[r,b,u],[r,b,v],[l,b,v]],q=p.map(([a,,c])=>[a,t,c]);
  for(let j=0;j<4;j++){const n=(j+1)%4;quad(k,col,p[j],p[n],q[n],q[j])}
  quad(k,col,...q);quad(k,col,...p.reverse());
 }
 const trim=(...v)=>box('iron',...v), stone=(...v)=>box('stone',...v), brick=(...v)=>box('stocks',...v),
   light=(...v)=>box('lights',...v);
 function pole(k,col,x,y,z,r,R,h,n=10,angle=0){
  const pt=(i,w,l)=>[x+w*cos(angle-TAU*i/n),y+l,z+w*sin(angle-TAU*i/n)];
  for(let i=0;i<n;i++){
   const a=pt(i,r,0),b=pt(i+1,r,0),c=pt(i+1,R,h),d=pt(i,R,h);
   quad(k,col,a,b,c,d);if(i>0&&i<n-1&&R>.001)quad(k,col,pt(0,R,h),d,c,c);
  }
 }
 const v=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3();
 function beam(col,a,b,r,s=r,k='iron'){
  v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
  if(abs(v.y)<.98)u.set(v.z,0,-v.x).normalize();else u.set(1,0,0);
  w.crossVectors(v,u).normalize().multiplyScalar(s/2);u.multiplyScalar(r/2);
  const ends=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[p[0]+i*u.x+j*w.x,p[1]+i*u.y+j*w.y,p[2]+i*u.z+j*w.z]);
  const p=ends(a),q=ends(b);for(let j=0;j<4;j++){const l=(j+1)%4;quad(k,col,p[j],p[l],q[l],q[j])}
 }
 // Radial voussoirs. A narrow reveal matters more than a flat black outline from the pavement.
 function rim(col,x,y,z,r,t,d,n=20,sweep=PI,variation=0,k='stone'){
  for(let i=0;i<n;i++){
   const start=i*sweep/n, end=(i+1)*sweep/n;
   const a=arc(x,y,z,r,start),b=arc(x,y,z,r+t,start),c=arc(x,y,z,r+t,end),e=arc(x,y,z,r,end);
   const front=variation?lighten(col,1+(random()-.5)*variation):col;
   quad(k,front,a,b,c,e);
   if(d){quad(k,col,e,a,arc(x,y,z-d,r,start),arc(x,y,z-d,r,end));quad(k,col,b,c,arc(x,y,z-d,r+t,end),arc(x,y,z-d,r+t,start))}
  }
 }
 function spandrel(x,y,z,r,top,depth,n,col=stock){
  for(let i=0;i<n;i++){
   const a=arc(x,y,z,r,(i+1)*PI/n),b=arc(x,y,z,r,i*PI/n),p=[a[0],a[1],z-depth],q=[b[0],b[1],z-depth];
   quad('stocks',col,a,b,[b[0],top,z],[a[0],top,z]);
   quad('stocks',col,q,p,[a[0],top,z-depth],[b[0],top,z-depth]);
   quad('stone',0x907661,p,q,b,a);
  }
 }
 function shade(x,z,w,d){const q=corner(x,z,w,d).map(([a,b])=>[a,.021,b]);quad('contact',white,...q)}
 function pool(x,z,w,d,col=0xffbb6b){const q=corner(x,z,w,d).map(([a,b])=>[a,.025,b]);quad('pool',col,...q)}
 function sign(key,x,y,z,width,h,back=blue){trim(back,x,y,z,width+.08,h+.08,.13);panel(key,x,y,z+.069,width,h)}
 // The brickwork is opaque. Keep its colour texture out of r169's shared
 // shadow material: that pass can otherwise revive it after a chapter unload.
 function opaqueDepth(renderer,mesh,camera,shadowCamera,geometry,depth){depth.map=null}
 function flush(){
  for(const [name,b] of batches){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(b.rgb,3));
   g.setIndex(b.index);g.computeVertexNormals();g.computeBoundingSphere();
   const o=new T.Mesh(g,paint[b.kind]);o.name='King’s Cross • '+name;
   o.castShadow=['stone','stocks','iron','shell'].includes(b.kind);
   o.receiveShadow=o.castShadow||b.kind==='floor';
   if(b.kind==='stocks')o.onBeforeShadow=opaqueDepth;
   if(o.material.transparent)o.renderOrder=b.kind==='glass'?3:1;
   scene.add(o);
  }
  batches.clear();
 }
 // A single set of moving hands for all eight dials. The time follows the game clock.
 function dial(type,y,z,r){
  const dark=type==='midland';
  rim(dark?gold:ashlar,0,y,z,r,.13*r,.21,48,TAU,.21);
  rim(dark?cream:soot,0,y,z+.033,.965*r,.058*r,.083,48,TAU);
  panel(type,0,y,z+.014,r*2.02,r*2.02);
  const [x,d]=xy(0,z+.075);clocks.push({x,d,y,r,a:A,dark});
 }
 function timepieces(){
  const blade=new T.BoxGeometry(1,1,1).translate(0,.398,0);
  const hands=new T.InstancedMesh(blade,new T.MeshBasicMaterial(),clocks.length*2);
  const obj=new T.Object3D();hands.name='King’s Cross • Station clocks';hands.frustumCulled=false;
  for(let i=0;i<hands.count;i++)hands.setColorAt(i,new T.Color(clocks[i>>1].dark?0xffebaa:0x10161c));
  scene.add(hands);let last=-1;
  return clock=>{
   const now=Math.floor(clock/15);if(now===last)return;last=now;
   for(let [i,{x,d,y,r,a}] of clocks.entries())for(let j=0;j<2;j++){
    obj.position.set(x,y,d);obj.rotation.set(0,-a,-TAU*now/(j?240:2880),'YXZ');
    obj.scale.set(r*(j?.049:.075),r*(j?.94:.698),.035);obj.updateMatrix();hands.setMatrixAt(2*i+j,obj.matrix);
   }
   hands.instanceMatrix.needsUpdate=true;
  };
 }
 // Sash windows, inlaid lintels, individual sills and occasional occupied rooms.
 function sash(x,y,z,w,h,lux=.17){
  const on=random()<lux;
  face('stone',0x352d27,x,y,z+.01,w+.22,h+.2);
  face(on?'rooms':'lettering',on?lighten(0xffca92,1.405+random()*.7):lighten(0xb6cad6,.41+random()*.42),x,y,z+.032,w,h,faces.sash);
  stone(sandstone,x,y-h*.5-.07,z+.092,w+.34,.154,.31);
  stone(ashlar,x,y+h*.5+.135,z+.051,w+.26,.225,.19);
 }
 function roundTop(x,y,z,r,col,k='iron',n=12){
  const o=[x,y,z];for(let i=0;i<n;i++){const a=arc(x,y,z,r,PI*i/n),b=arc(x,y,z,r,PI*(i+1)/n);quad(k,col,o,a,b,b)}
 }
 function roman(x,y,z,r,h,vent=false){
  face('iron',soot,x,y-h*.5,z,2*r,h);roundTop(x,y,z,r,soot);
  rim(0xc3a078,x,y,z+.11,r,.18,.118,14,PI,.44);
  for(let j of [-1,1])stone(ashlar,x+j*(r+.065),y-h/2,z+.052,.127,h,.12);
  if(vent)for(let i=0;i<10;i++)trim(lead,x,y-h+i*h/10,z+.07,2*r,.058,.078);
  else {panel('sash',x,y-h*.5,z+.025,1.85*r,h-.14,0x97aabb);for(let j=-1;j<=1;j++)beam(zinc,[x,y,z+.052],arc(x,y,z+.05,r,HALF+j*.75),.041)}
  stone(cream,x,y-h,z+.088,2*r+.44,.15,.294);
 }
 function shop(key,x,z,w,h=4.6){
  face('iron',soot,x,h/2,z,w,h);
  const n=max(2,round(w/2.68)),step=w/n;
  for(let i=0;i<n;i++){
   const px=x-w/2+step*(i+.5);
   const display=({coffee:'espresso',bake:'oven',food:'oven',florist:'garden',news:'books',coal:'shop',bar:'shop'})[key];
   const door=i===Math.floor(n/2);
   panel(door?'shop':display,px,1.67,z+.05,step-.04,2.73,lighten(door?0xcbb990:0xfff3ce,door?.444:.677+random()*.571));
   if(door){
    trim(soot,px,1.637,z+.19,.064,2.86,.081);
    trim(iron,px,2.594,z+.193,step-.064,.073,.095);
    for(let side of [-1,1])trim(gold,px+.155*side,1.207,z+.246,.036,.573,.057);
   }else if(i===0&&n>2){
    const adv=key==='coffee'?'menu':key==='news'?'coast':key==='bake'?'roast':'poster';
    panel(adv,px,1.84,z+.106,.822,1.236);
   }
   face('glass',0xaeab94,px,1.67,z+.152,step-.05,2.72);
   trim(lead,px-step/2,1.62,z+.153,.084,3.24,.19);
   trim(gold,px,.48,z+.173,step,.037,.07);
  }
  trim(soot,x+w/2,1.62,z+.153,.09,3.24,.2);trim(iron,x,.14,z+.12,w,.28,.23);
  trim(soot,x,3.46,z+.128,w,.91,.24);panel(key,x,3.46,z+.255,min(w-.23,5.28),.648);
  light(0xffd9a4,x,3.012,z+.205,w-.36,.041,.146);trim(lead,x,3.934,z+.218,w+.084,.107,.5);
  pool(x,z+.97,w*1.22,4.4);
 }
 // The Euston Road elevation is a pier-and-spandrel construction; the openings
 // go all the way through. Each half of the roof has a different platform setback.
 const span=16.82, R=13.56, spring=8.12, parapet=23.32;
 function italianate(){
  brick(stock,0,16.24,-2.54,5.86,32.48,6.32);solid(0,-2.54,5.86,6.32);
  for(const [y,w,h,col] of [[.44,6.12,.88,0x83776a],[.996,6.26,.18,ashlar],[6.31,6.04,.38,ashlar],[7.65,6.32,.22,cream],[23.49,6.15,.29,ashlar],[24,6.52,.4,sandstone],[24.48,6.69,.19,cream],[25.06,5.96,.23,ashlar],[31.81,6.22,.24,ashlar],[32.38,6.51,.25,sandstone],[32.62,6.94,.29,cream]])stone(col,0,y,-2.54,w,h,w+.46);
  brick(stock,0,33.16,-2.54,6.03,.88,6.46);stone(ashlar,0,33.68,-2.54,6.34,.17,6.81);
  trim(lead,0,33.816,-2.54,6.42,.112,6.88);
  for(let i=0;i<4;i++)at(0,-2.54,i*HALF,()=>{
   const z=i%2?2.93:3.16;
   for(let s of [-1,1]){
    brick(0xd3c6af,s*2.626,28.33,z+.076,.49,6.36,.19);
    stone(ashlar,s*2.626,25.47,z+.16,.67,.29,.29);
    stone(cream,s*2.626,31.49,z+.13,.685,.28,.41);
    for(let j=0;j<2;j++)stone(ashlar,s*(2.47+.37*j),33.17,z+.1,.169,.82,.145);
    if(i===0){
     brick(stock,s*2.535,15.7,z+.154,.745,15.61,.348);
     for(let y of [8.22,22.82,23.14])stone(sandstone,s*2.535,y,z+.213,.931,.203,.48);
    }
   }
   for(let j=-5;j<=5;j++)stone(ashlar,j*.54,32.055,z+.264,.244,.336,.28);
   dial('cubitt',28.45,z+.256,2.01);
   if(i===0){
    for(let s of [-1,1])roman(s*.829,20.92,z+.024,.576,4.24,true);
    roman(0,14.21,z+.031,.718,3.44);stone(sandstone,0,16.3,z+.072,3.827,.222,.26);
    panel('railway',0,1.853,z+.036,.89,1.27);shade(0,z,10,2);
   }
  });
  for(let x of [-2.48,2.48])for(let z of [.198,-5.26]){
   stone(ashlar,x,33.535,z,.853,.749,.85);stone(cream,x,33.963,z,.98,.135,.98);
  }
 }
 function arcade(x){
  const bay=R*2/5,r=2.154,y=3.45;
  for(let j=-2;j<=2;j++){
   const cx=x+j*bay;
   spandrel(cx,y,0,r,6.55,2.05,18,stock);
   rim(0xb3825e,cx,y,.092,r,.311,.152,24,PI,.55);
   rim(0xe0bd8e,cx,y,.136,r+.31,.074,.174,18);
   roundTop(cx,y,-.63,r,0x796547,'glass');
   for(let i=0;i<=8;i++)beam(iron,[cx,y,-.56],arc(cx,y,-.57,r,i*PI/8),.062);
   rim(iron,cx,y,-.517,.853,.077,.055,12,PI,0,'iron');
   trim(iron,cx,y,-.543,2*r,.148,.254);
   // Broad, permanently open centre passage between the two sliding door leaves.
   for(let side of [-1,1]){
    const dx=cx+side*(bay/2+r)*.5,w=bay*.5-r;
    brick(stock,dx,3.275,-1.025,w,6.55,2.05);solid(dx,-1.025,w,2.05);
    stone(ashlar,dx,.362,-1.02,w+.041,.724,2.138);
    stone(sandstone,dx,3.338,-1.02,w+.089,.212,2.249);
    const ox=cx+side*(r-.335);
    face('glass',0x758a99,ox,1.58,-1.138,.67,3.15);
    trim(iron,ox-side*.322,1.569,-1.14,.078,3.157,.115);
    for(let h of [.107,.976,1.529,3.014])trim(h<.2?iron:cream,ox,h,-1.136,.655,h<.2?.196:.038,.096);
    solid(ox,-1.14,.67,.128);
   }
   trim(soot,cx,3.19,-1.133,4.37,.39,.26);
   light(0xffdb93,cx,2.988,-1.116,3.018,.044,.089);
   light(0xffda99,cx,3.296,-1.94,1.33,.046,.06);
   trim(0x22272d,cx,.008,-1.116,3.95,.016,1.66);
   for(let i=-3;i<=3;i++)trim(zinc,cx,.017,-1.1+i*.208,3.93,.007,.014);
   pool(cx,.64,5.51,7.05);
  }
  brick(0xd2c8ad,x,7.336,-1.025,2*R,spring-6.55,2.05);
  for(let [y,h,z,col] of [[6.52,.183,.064,ashlar],[6.783,.309,.079,sandstone],[7.828,.186,.093,ashlar],[8.049,.199,.267,cream]])stone(col,x,y,-1+z,2*R+.05,h,2.23);
  for(let j=-4;j<=4;j++){
   const n=x+j*2.885;face('iron',0x443f3b,n,7.316,.027,1.698,.61);
   for(let l=-2;l<=2;l++)trim(0x796955,n,7.317+l*.103,.055,1.757,.042,.092);
  }
 }
 function fanlight(x){
  spandrel(x,spring,0,R,parapet,2.05,72);
  // Deep stepped arch rings with alternating brick headers and narrow joint lines.
  for(const [a,t,z,col] of [[0,.32,.094,0xb88a68],[.32,.29,.128,0xaf825b],[.61,.35,.162,0xc09265],[.96,.144,.23,0xd7aa79]]){
   rim(col,x,spring,z,R+a,t,.26,152,PI,.51);
   if(a<.95)rim(0x92694b,x,spring,z+.012,R+a+t-.023,.025,0,72);
  }
  for(let j=0;j<152;j++){
   const a=j*PI/152;beam(0x92725b,arc(x,spring,.188,R+.011,a),arc(x,spring,.188,R+.958,a),.016,.022,'stone');
  }
  rim(lead,x,spring,-.673,R-.461,.46,.466,64,PI,0,'iron');
  rim(zinc,x,spring,-.642,R-.462,.082,.04,64,PI,0,'iron');
  rim(0x151d25,x,spring,-.594,R-.071,.071,.064,64,PI,0,'iron');
  const r=R-.378, rise=u=>sqrt(max(.0,r*r-u*u));
  const n=36,step=r*2/n;
  for(let i=0;i<n;i++){
   const a=(i-n/2)*step,b=a+step,h=rise(a),H=rise(b),y=spring;
   // Cut the glazing to each curved head, including the very short corner lights.
   const left=[x+a,y,-1.21],right=[x+b,y,-1.21],lt=[x+a,y+h,-1.21],rt=[x+b,y+H,-1.21];
   if(i===0)quad('glass',0xbbcce1,left,right,rt,rt);
   else if(i===n-1)quad('glass',0xbbcce1,left,right,lt,lt);
   else quad('glass',lighten(0xc7d9e4,.784+.444*random()),left,right,rt,lt);
   if(i>0){
    const major=i%4===2;
    trim(major?0x263443:0x4b575e,x+a,y+h*.5,major?-.83:-1.132,major?.222:.064,h,major?.421:.10);
    if(major){
     trim(0x737d81,x+a,y+h*.5,-.601,.128,h,.041);
     for(let v=y+.34;v<y+h-.139;v+=2.06)trim(0x394553,x+a,v,-.623,.315,.131,.124);
    }
   }
  }
  for(let i=0;i<14;i++){
   const y=.265+i*.936,b=rise(y),major=i===0||i===4||i===8||i===12;
   trim(major?0x28353e:0x6d797d,x,spring+y,major?-.977:-1.106,2*b,major?.153:.057,major?.372:.078);
   if(major)trim(0x9ba29e,x,spring+y+.094,-.759,2*b,.049,.062);
  }
  // The second truss is visible in silhouette through the glass.
  rim(iron,x,spring,-1.84,12.11,.245,.23,56,PI,0,'iron');
  for(let i=0;i<44;i++)beam(iron,arc(x,spring,-1.847,i%2?12.31:r,i*PI/44),arc(x,spring,-1.847,i%2?r:12.31,(i+1)*PI/44),.115);
 }
 function canopy(x,width,z,depth,n){
  const y=3.81,bay=width/n;
  for(let j=0;j<n;j++){
   const a=x-width/2+j*bay,b=a+bay;
   for(let i=0;i<3;i++){
    const l=a+i*bay/3,r=l+bay/3;
    quad('glass',0xcde7ec,[l,y,z+depth],[r,y,z+depth],[r,y+.39,z],[l,y+.39,z]);
    beam(0x9fa9a8,[l,y,z+depth],[l,y+.39,z],.065);
   }
   const m=a+bay/2;
   beam(zinc,[m,3.53,z],[m,y-.13,z+depth-.56],.143,.198);
   beam(iron,[m,3.62,z+depth-.66],[m,5.51,z],.057);
   trim(lead,m,5.49,z,.254,.35,.29);
   if(j%2===0)light(0xffdf9d,m+bay*.5,3.588,z+depth-.38,bay*1.28,.049,.156);
  }
  for(let f of [0,.37,.73,1])trim(0x7b898e,x,y+.39*(1-f)-.082,z+depth*f,width,.152,.131);
  trim(iron,x,3.671,z+depth,width,.31,.224);trim(0xdad9cf,x,3.854,z+depth,width+.05,.102,.223);
 }
 function front(){
  for(let side of [-1,1]){
   const x=span*side;
   arcade(x);fanlight(x);
   for(let edge of [-1,1]){
    const a=x+edge*(span+R)*.5,b=span-R;
    brick(stock,a,parapet/2,-1.025,b,parapet,2.05);
    solid(a,-1.025,b,2.05);
    stone(ashlar,a,.391,-1,b+.032,.782,2.171);
    for(let [y,h] of [[.851,.119],[6.77,.263],[7.98,.283],[22.68,.222]])stone(sandstone,a,y,-1,b+.115,h,2.504);
    if(edge!==side)continue;
    brick(stock,side*32.638,11.486,-.054,1.989,22.972,.563);
    for(let y of [5.951,10.612,15.263,19.886])roman(side*32.614,y,.244,.472,2.417);
    for(let y of [1.179,7.91,22.719,23.384])stone(sandstone,side*32.578,y,.215,2.45,.276,.471);
    stone(ashlar,side*32.021,.655,-.913,3.296,1.31,2.568);
    stone(ashlar,side*32.132,23.541,-1.519,3.334,.902,3.712);
    stone(cream,side*32.132,24.081,-1.519,3.574,.18,3.984);
   }
   for(let [y,h,z,c] of [[22.687,.176,.148,ashlar],[23.037,.371,.273,sandstone],[23.376,.137,.39,cream]])stone(c,x,y,-1+z,33.64,h,2.246);
   for(let i=0;i<42;i++)stone(ashlar,x+(.5+i-21)*.799,22.868,.183,.32,.26,.24);
   trim(lead,x,23.487,-1.071,33.62,.123,2.816);
   canopy(x,2*R+.176,.067,3.23,10);
   for(let j of [-2,2])sign(side===1?'arrive':'departs',x+j*5.43,3.427,3.438,3.91,.512);
  }
  italianate();
  canopy(0,6.52,.586,2.706,2);
  trim(soot,0,4.495,3.472,13.512,1.654,.23);
  trim(0x747878,0,5.343,3.478,13.613,.072,.311);
  panel('cross',0,4.487,3.597,12.287,1.64);
  for(let x of [-5.79,-2.9,0,2.9,5.79])beam(iron,[x,5.285,3.389],[x,3.809,2.39],.124);
  for(let x of [-32.598,32.598])sign('double',x,2.344,.359,1.247,1.026);
  shade(0,1.862,87,10.7);
 }
 at(...KX,front);
 // Inside the south apron: a double barrel vault with tie rods and filigree gussets,
 // real space behind the glass, staggered ticket lines and recessed platform ends.
 area='Train sheds';
 function express(x,z){
  // A curved, tapering cab behind the gateline. Only the leading coaches can be seen.
  at(x,z,0,()=>{
   const special=x< -20||x>20,body=special?0x264669:0xd9d8cf,swirl=special?0x3a9bbb:0xbb1a2b;
   const sections=[[0,.426,.43,1.02],[.124,.696,.297,1.174],[.32,.86,.207,1.29],[.59,1.036,.173,1.417],[1.03,1.187,.173,1.597],[1.43,1.241,.173,1.762],[1.84,1.292,.173,1.993],[2.298,1.32,.173,2.321],[3.116,1.349,.173,2.913],[3.83,1.371,.173,3.243],[4.74,1.389,.173,3.461],[6.382,1.397,.173,3.511],[22.721,1.397,.173,3.511],[46.522,1.397,.173,3.511]];
   const profile=([d,w,b,t])=>{
    const side=[[.82,.0],[.94,.064],[.997,.164],[1,.193],[1,.46],[.976,.74],[.917,.856],[.811,.927],[.592,.981],[.316,.999],[0,1]];
    return [...side.map(([x,y])=>[-x,y]),...side.slice(0,-1).reverse()].map(([x,y])=>[x*w,b+(t-b)*y,-d]);
   };
   for(let i=1;i<sections.length;i++){
    const p=profile(sections[i-1]),q=profile(sections[i]);
    for(let j=0;j<20;j++){
     const k=min(j,19-j),windscreen=(i>=7&&i<=9&&k>=7)||(i===10&&k>=5&&k<=7);
     let color=k<2?0x262d31:k===2?swirl:k===4?0x1f2833:body;
     if(i<=7&&k>=2)color=i<4||i===4&&k>4?0xffbd26:swirl;
     if(i===8&&k===3||i===9&&k===3)color=swirl;
     if(windscreen)color=0x142233;
     quad('iron',color,p[j],q[j],q[j+1],p[j+1]);
     if(windscreen)quad('glass',0x697982,p[j],q[j],q[j+1],p[j+1]);
    }
   }
   trim(0xffba28,0,.723,-.021,.718,.602,.058);
   trim(0x313234,0,.493,-.012,.581,.239,.093);trim(0x0c1319,0,.519,.042,.406,.181,.032);
   trim(0xe1d49b,0,1.113,-.097,.281,.067,.067);
   trim(soot,0,.206,-24.8,1.619,.364,43.29);
   trim(lead,0,3.518,-26.131,1.18,.116,36.61);
   for(let s of [-1,1]){
    const rear=x< -20||x>19;
    at(s*.836,-.495,-s*.563,()=>{
     const o=[0,1.095,.131];
     for(let i=0;i<14;i++){
      const p=a=>[.295*cos(a),1.095+.161*sin(a),.131];
      quad('iron',0x191c23,o,p(TAU*i/14),p(TAU*(i+1)/14),p(TAU*(i+1)/14));
     }
     for(let j of [-1,1]){
      const x=j*.118;
      rim(zinc,x,1.11,.145,.058,.023,.013,10,TAU,0,'iron');
      const p=[x,1.11,.149];
      for(let i=0;i<8;i++){const q=arc(x,1.11,.149,.061,TAU*(i+1)/8);quad('lights',rear?0xfc3b21:0xfff7db,p,arc(x,1.11,.149,.061,TAU*i/8),q,q)}
     }
    });
    beam(iron,[.234*s,2.073,-1.877],[.776*s,2.439,-2.578],.051);
    beam(zinc,[.247*s,2.032,-1.879],[.804*s,2.024,-2.084],.029);
    at(s*1.404,0,-s*HALF,()=>{
     for(let j=0;j<16;j++){
      const x=s*(8.826+j*2.334);
      if(j===6||j===7)continue;
      panel('saloon',x,2.071,0,1.947,.938,lighten(0xffebb8,.81+random()*.462));
     }
     for(let j of [6.89,22.014,24.238,45.456]){
      trim(swirl,s*j,1.603,.023,1.031,2.218,.073);trim(soot,s*j,2.051,.078,.728,.823,.051);
      trim(gold,s*(j-.412),1.396,.079,.06,.121,.041);
     }
     for(let j of [2.858,4.614,18.449,20.228,27.324,29.129,42.117,43.801]){
      rim(0x171b22,j*s,.371,-.431,.13,.212,.116,10,TAU,0,'iron');
      trim(lead,j*s,.38,-.39,.346,.338,.087);
     }
     trim(0xff9536,28*s,2.914,-.095,36.706,.033,.118);
     trim(0x15191f,23.069*s,1.828,.007,.297,2.871,.152);
    });
    trim(zinc,1.442*s,1.949,-5.521,.052,.46,.041);
    light(rear?0xf32921:0xffdd79,.162*s,3.315,-3.96,.103,.063,.046);
   }
  });
 }
 function roof(x){
  function spanPoint(i,z,r=16.556){return arc(x,6.228,z,r,PI*i/24)}
  const bents=[-2,-7.9,-14.1,-20.3,-26.5,-32.7,-45,-58,-82,-131,-191,-250];
  for(let i=0;i<24;i++){
   const inner=i>=6&&i<18;
   for(let j=0;j<bents.length-1;j++){
    const z=bents[j],d=bents[j+1];
    quad(inner?'shell':'stone',inner?(j%2?0x697f8c:0x87979d):0x685f58,spanPoint(i,z),spanPoint(i+1,z),spanPoint(i+1,d),spanPoint(i,d));
   }
   beam(lead,spanPoint(i,-2,16.407),spanPoint(i,-250,16.407),.154,.224);
   if(inner)beam(zinc,spanPoint(i,-2,16.65),spanPoint(i,-250,16.65),.193);
  }
  for(const z of bents){
   const near=z>-44;
   rim(iron,x,6.228,z,15.82,.56,.249,24,PI,0,'iron');
   if(near){
    rim(zinc,x,6.228,z+.06,14.87,.21,.238,24,PI,0,'iron');
    for(let i=0;i<24;i++)beam(zinc,spanPoint(i,z,i%2?15.928:14.976),spanPoint(i+1,z,i%2?14.976:15.928),.133);
    trim(lead,x,9.04,z,32.92,.142,.147);
    for(let j=4;j<=20;j+=4){const pt=spanPoint(j,z,14.91);beam(iron,[pt[0],9.04,z],pt,.083)}
   }
   for(let side of [-1,1]){
    trim(lead,x+side*16.308,3.49,z,.464,7.16,.6);
    if(near){
     beam(zinc,[x+side*16.166,4.711,z],[x+side*13.607,9.22,z],.234);
     light(0xffd797,x+side*10.113,8.827,z,3.55,.091,.192);
     beam(iron,[x+side*10.113,8.827,z],[x+side*10.113,16.91,z],.041);
    }
   }
  }
  const gates=x>0?-8.441:-14.115;
  solid(x,(-251+gates)/2,2*span,251+gates);
  for(let j=-7;j<=7;j++){
   const cx=x+1.936*j;
   trim(lead,cx,.473,gates,.402,.961,1.28);trim(zinc,cx,.974,gates,.408,.108,1.309);
   trim(0xffb528,cx,.938,gates+.648,.306,.16,.071);
   trim(0x24242a,cx,.515,gates+.646,.312,.641,.044);
   trim(soot,cx,1.037,gates+.224,.297,.064,.519);
   pole('iron',0xf1bf31,cx,1.07,gates+.352,.125,.123,.022,10);
   trim(0xcdd0c6,cx,.894,gates+.689,.184,.031,.037);
   for(let s of [-1,1])beam(j%3?0x56ff97:0xff3931,[cx-.084*s,.53,gates+.675],[cx+.084*s*(j%3?0:1),.672,gates+.675],.027,.036,'lights');
   if(j<7)face('glass',0x99bfc1,cx+.968,.738,gates,1.547,.92);
  }
  for(let s of [-1,1]){
   const z=gates-.77;trim(iron,x+s*14.918,1.885,z,.199,3.77,.199);
   trim(soot,x+s*15.101,.62,gates,2.862,1.248,.106);
   sign('gates',x+s*10.979,3.735,z+.175,5.239,.671);
   express(x+s*5.793,gates-(s===1?4.81:6.966));
   for(let r of [-1,1])trim(zinc,x+s*5.793+r*.715,.044,gates-42,.09,.091,81);
  }
  trim(lead,x,3.605,gates-.781,30,.206,.227);
  for(let j=-1;j<=1;j++){
   sign('board'+(j+1),x+j*5.262,5.741,gates+.755,5.14,2.131);
   trim(iron,x+j*5.262,7.885,gates+.755,.079,2.21,.08);
  }
  at(x,-2.221,PI,()=>sign('arrive',0,4.12,0,5.416,.712));
 }
 function station(){
  for(let s of [-1,1]){
   roof(s*span);
   brick(stock,s*33.497,5.921,-126.287,.499,11.851,248.565);
   brick(stock,s*40.899,6.411,-128.68,14.598,12.822,243.639);
   solid(s*40.899,-128.68,14.598,243.639);
   trim(lead,s*40.91,12.952,-128.623,14.799,.322,243.723);
   const x=s*40.893;
   for(let j=0;j<2;j++)for(let i=-2;i<=2;i++)roman(x+i*2.731,7.753+j*3.404,-6.842,.672,1.986);
   shop(s===1?'news':'coffee',x,-6.838,12.89);
   for(let y of [.51,4.471,8.864,12.466,12.914])stone(ashlar,x,y,-6.797,14.689,.261,.48);
   for(let j of [-1,1]){
    brick(stock,x+6.798*j,6.656,-6.789,.947,13.312,.713);
    stone(sandstone,x+6.798*j,13.365,-6.781,1.193,.259,1.131);
   }
   at(s*33.246,-6.878,s*HALF,()=>shop(s>0?'food':'news',0,0,8.47));
   for(let z of [-2.469,-7.9,-14.1])solid(s*33.063,z,.729,.719);
   // Exposed east flank along York Way.
   if(s===1)at(48.199,-63.714,-HALF,()=>{
    for(let i=-17;i<=17;i++){
     const x=i*3.224;
     for(const y of [2.776,6.743,10.516])sash(x,y,.005,1.462,2.297);
     if(i%3===0)brick(stock,x-1.619,6.353,.098,.631,12.706,.219);
    }
    for(let y of [.39,4.384,8.49,12.643])stone(ashlar,0,y,.1,113.35,.331,.363);
   });
  }
  for(let z of [-2.228,-7.9,-14.1])solid(0,z,1.669,.6);
  trim(iron,0,.531,-8.446,.345,1.062,5.691);solid(0,-8.446,.345,5.691);
  brick(0x594f48,0,11.463,-250.597,67.391,22.926,.543);
  for(let s of [-1,1]){
   const x=span*s;
   face('shell',0x637c8d,x,8.946,-249.97,28.94,17.827);
   for(let j=-7;j<=7;j++)trim(iron,x+j*1.979,8.947,-249.787,.178,17.9,.248);
   for(let j=1;j<=4;j++)trim(iron,x,j*3.929,-249.526,28.94,.257,.338);
  }
 }
 at(...KX,station);
 // Dry stone in the covered areas, contrasting with the puddled square outside.
 function tiles(points,col=0xc7c4bd){
  const p=points.map(([x,z])=>[x,.009,z]);quad('floor',col,...p,p.flatMap(([x,,z])=>[x/3,-z/3]));
 }
 at(...KX,()=>{
  tiles(corner(0,-125.56,67.23,247.01));
  for(let side of [-1,1]){
   const x=span*side,gates=side>0?-8.441:-14.115;
   for(let lane of [-1,1]){
    const mid=x+lane*5.793;
    // Dark ballast and the continuous safety stripe read through the turnstiles.
    stone(0x3b3938,mid,.02,gates-46,4.404,.02,86);
    for(let s of [-1,1]){
     stone(ashlar,mid+s*2.02,.051,gates-46,.303,.113,86);
     stone(0xf7cb50,mid+s*2.546,.036,gates-46,.108,.012,86);
     if(s>0)for(let j=0;j<43;j++)trim(0x766c63,mid,.041,gates-3.463-j*.856,2.24,.023,.19);
    }
    for(let i=0;i<4;i++){
     const z=gates-6-i*14.27;
     trim(lead,mid,5.47,z,8.81,.186,.186);
     trim(lead,mid+3.67,2.69,z,.214,5.47,.214);
     light(0xffe7bc,mid+3.082,5.31,z,.976,.067,.14);
    }
   }
   for(let j=0;j<9;j++){
    const z=gates-6-j*9.711;
    trim(iron,x+side*16.268,4.418,z,.483,8.833,.82);
    light(0xffbe78,x+side*16.051,5.18,z,.25,1.671,.27);
    trim(zinc,x,.031,z,.063,.018,9.711);
   }
  }
 });
 // Western Concourse. Meridian samples run from the foot of the trumpet to the
 // cantilevered eaves. Alternating half-pitches give continuous left/right helices.
 area='Western Concourse';
 // The visitor photograph at the north end of the Western Range. Model just the
 // trailing half of the brass luggage cart; the rest has already gone through.
 function trolley(){
  sign('platform',0,2.449,.09,2.063,.609,0x30271e);
  for(let s of [-1,1]){
   trim(0xb59568,s*1.827,2.279,.147,.093,4.426,.111);
   trim(iron,s*1.827,1.623,.307,.286,.583,.349);
   light(0xffd18a,s*1.827,1.636,.509,.217,.434,.094);
   trim(iron,s*1.827,1.964,.332,.427,.092,.471);
   pool(s*1.827,.618,2.11,2.92);
  }
  stone(0x716457,0,.126,.069,9.991,.252,.126);
  shade(0,.582,1.759,2.493);solid(0,.579,.906,1.187);
  for(let s of [-1,1]){
   const x=s*.337;
   at(x,.864,-s*HALF,()=>{
    rim(0x26272a,0,.153,.045,.095,.063,.098,20,TAU,0,'iron');
    rim(gold,0,.153,.055,.031,.068,.106,16,TAU,0,'iron');
    trim(iron,0,.233,.074,.094,.226,.047);
    trim(gold,0,.15,.097,.063,.067,.062);
   });
   beam(0xd5b36c,[x,.321,.86],[x,1.063,1.117],.046);
   beam(gold,[x,.319,0],[x,.319,.927],.056);
   beam(zinc,[x,.331,.198],[x,.871,1.047],.034);
   for(let j=0;j<3;j++)trim(gold,x,.336+j*.102,.873+j*.047,.069,.059,.081);
  }
  trim(0x47342a,0,1.071,1.121,.783,.068,.063);
  for(let j=-2;j<=2;j++)trim(zinc,j*.106,.312,.464,.033,.041,.928);
  // Leather trunks with corner caps, straps, buckles and a dangling ticket.
  for(const [i,w,h,d,y,col] of [[0,.741,.269,.753,.486,0x64331e],[1,.641,.231,.658,.737,0x99442d]]){
   const z=d/2-.021;
   trim(col,0,y,z,w,h,d);trim(0x462a1e,0,y+h*.203,z,w+.018,.022,d+.019);
   for(let s of [-1,1]){
    trim(0x331d16,s*w*.286,y,z,.059,h+.015,d+.031);
    trim(gold,s*w*.286,y+.015,d-.002,.068,.049,.029);
    for(let k of [-1,1])trim(gold,s*(w/2-.037),y+k*(h/2-.029),d-.052,.088,.067,.091);
   }
   trim(0x352325,0,y-.029,d+.018,.169,.029,.028);
   if(i===1)trim(cream,.113,y-.023,d+.037,.062,.103,.009);
  }
  // Empty wire cage, made from bent hoops rather than a solid prop.
  at(.076,.299,0,()=>{
   for(let h of [.893,.956,1.236])pole('iron',gold,0,h,0,.177,.177,.019,14);
   for(let j=0;j<14;j++){
    const a=j*TAU/14,p=(r,y)=>[cos(a)*r,y,sin(a)*r];
    beam(gold,p(.172,.914),p(.172,1.266),.009);
    beam(gold,p(.172,1.266),p(.12,1.371),.009);
    beam(gold,p(.12,1.371),p(.023,1.427),.009);
   }
   rim(gold,0,1.475,.008,.043,.012,.014,10,TAU,0,'iron');
  });
  for(let i of [-1,1]){
   const x=i*2.418;
   for(let z of [.492,2.035]){
    pole('iron',iron,x,0,z,.176,.173,.063,8);pole('iron',gold,x,.057,z,.032,.034,.854,8);
    pole('iron',gold,x,.906,z,.059,.055,.1,7);stop(x,z,.148);
   }
   for(let n=0;n<6;n++){
    const p=j=>[x,.892-.243*sin(j*PI/6),.491+j*.257];beam(0x771b26,p(n),p(n+1),.048);
   }
   solid(x,1.264,.096,1.563);
  }
  for(let x of [-4.104,4.104])sign(x>0?'poster':'coast',x,1.788,.177,1.167,1.868);
 }
 function machines(){
  trim(0x202830,0,1.379,.237,9.938,2.758,.418);
  sign('collect',0,3.122,.296,5.166,.822);
  for(let j=-3;j<=3;j++){
   const x=j*1.337;trim(0x12538a,x,1.066,.639,1.211,2.119,.436);
   trim(lead,x,1.343,.871,1.082,1.109,.088);trim(0xa9b3b6,x,1.899,.907,1.066,.181,.145);
   panel('machine',x-.087,1.498,.929,.712,.486);
   trim(0xffba47,x+.351,1.419,.962,.131,.182,.083);
   trim(0x161a22,x,1.011,.949,.763,.216,.114);trim(zinc,x,.883,.973,.819,.053,.269);
   trim(0x0e2940,x,.182,.868,1.193,.362,.037);
   light(0xc9edff,x,2.084,.881,1.095,.055,.033);
  }
  solid(0,.571,9.243,.889);pool(0,.94,11.733,4.871,0xc9deff);
 }
 function concourse(){
  const profile=[[2.66,0],[2.84,4.34],[3.51,7.62],[4.84,10.64],[7.33,13.6],[11.13,16.028],[16.1,17.87],[21.98,19.01],[28.25,19.62],[34.72,19.79],[41.4,19.467],[47.57,18.702],[53.63,17.39],[59.47,15.57],[64.873,13.167],[70.61,10.138]];
  const bays=32,da=PI/bays;
  const p=(r,a)=>[-r*sin(a),r*cos(a)];
  const roofPt=(i,j,dy=0)=>{const [r,y]=profile[i],a=min(PI,max(0,(j+.5*(i%2))*da)),[x,z]=p(r,a);return [x,y+dy,z]};
  for(let i=0;i<profile.length-1;i++){
   const low=i<4,glass=i===5||i===6||i===7||i===14,delta=i%2?1:-1;
   for(let j=-(i%2);j<=bays;j++){
    const a=roofPt(i,j),b=roofPt(i+1,j),d=roofPt(i+1,j+delta);
    const len=hypot(a[0]-b[0],a[2]-b[2]),t=low?.122:i<6?.185:.279;
    if((j!==bays||!(i%2))&&j>=0){
     beam(low?0xd9e9ff:0xe1e3e3,a,b,t,t*1.26,'shell');beam(low?0xd9e9ff:0xe2e5e4,a,d,t,t*1.26,'shell');
    }
    if(j===bays)continue;
    const c=roofPt(i,j,.295),e=roofPt(i,j+1,.295),f=roofPt(i+1,j+1,.295),g=roofPt(i+1,j,.295);
    const color=glass?(i===14?0x63849e:0x70a0c6):(i<5?0x41649a:0x59616a);
    quad('shell',lighten(color,(.84+.27*random())*(glass?1.61:1)),c,e,f,g);
    if(i===4||i===7||i===14)beam(i===4?0x82ceff:0xffeabb,a,roofPt(i,j+1),.093,.093,'lights');
    if(i>8&&len>0&&j%2===0&&i%2===0){
     const [x,y,z]=a;
     pole('iron',iron,x,y-.383,z,.154,.17,.316,6);
     light(0xffe2b2,x,y-.4,z,.235,.079,.203);
    }
   }
  }
  // Closing clerestory along the straight diameter of the half-dome.
  for(let s of [-1,1])for(let i=4;i<profile.length-1;i++){
   const [r,y]=profile[i],[R,Y]=profile[i+1],a=[-.045,y+.029,r*s],b=[-.045,Y+.04,R*s];
   if(y<12.96||Y<12.96)continue;
   quad('glass',0xd1e9f6,[-.045,12.66,r*s],a,b,[-.045,12.66,R*s]);
   beam(cream,a,b,.244,.312,'shell');
   for(let j=0;j<3;j++){
    const z=s*(r+(R-r)*j/3),h=y+(Y-y)*j/3;
    trim(zinc,-.062,(h+12.72)*.5,z,.145,h-12.72,.122);
   }
  }
  // Deep tapered white tree columns fork under the perimeter of the steel net.
  for(let i=0;i<16;i++){
   const a=(i+.5)*da*2,[x,z]=p(62.63,a);
   at(x,z,a,()=>{
    pole('iron',0x687781,0,0,0,.49,.512,.55,10);pole('shell',0xcecfc7,0,.55,0,.501,.312,5.4,12);
    stop(0,0,.53);shade(0,0,4.7,4.7);
    for(let j of [-1,1]){
     beam(0xd4d7cf,[0,3.91,0],[j*3.12,10.21,.06],.483,.587,'shell');
     for(let k of [-1,1])beam(0xd4d7cf,[j*3.12,10.17,.06],[j*(3.12+1.729*k),13.81,-.167],.351,.41,'shell');
     beam(0xbfc1b7,[0,4.359,0],[j*2.598,10.268,6.697],.335,.361,'shell');
    }
   });
  }
  for(let i=0;i<bays;i++){
   const a=i*da;const [x,z]=p(70.585,a+da/2),wd=2*70.585*sin(da/2);
   at(x,z,a+da/2,()=>{
    for(let [y,h,d,col] of [[10.22,.302,.429,iron],[10.443,.157,.44,zinc],[10.568,.105,.475,0xb5bdc0]])trim(col,0,y,-.114,wd+.081,h,d);
    if(i<3)light(0xffdb9d,0,10.041,-.313,wd-.163,.073,.148);
   });
  }
  const n=24,aStep=PI/n;
  for(let j=0;j<n;j++){
   const a=aStep*j,b=a+aStep;
   tiles([p(.025,a),p(.025,b),p(61.42,b),p(61.42,a)],0xc0bfbc);
   for(let r of [8.45,25.83,45.44,49.31]){
    const [x,z]=p(r,a),[u,v]=p(r,b);beam(0x676764,[x,.012,z],[u,.012,v],.142,.009,'stone');
   }
   const [x,z]=p(2.5,a),[u,v]=p(2.5,b);
   quad('shell',0x426690,[x,0,z],[u,0,v],[u,6.73,v],[x,6.73,z]);
  }
  stop(0,0,2.93);
  // Western Range wall under the skylight. A projecting departures board floats
  // in front of the old brickwork; a string of shopfronts runs below it.
  at(0,0,HALF,()=>{
   for(let j=-14;j<=14;j++){
    const x=j*4.187;
    if(abs(j)>1)roman(x,9.317,.023,.858,2.892);
    if(j%2===0){brick(stock,x-2.072,6.272,.148,.614,12.544,.32);stone(ashlar,x-2.072,12.624,.176,.826,.246,.518)}
   }
   for(let y of [4.722,5.013,11.516,12.235])stone(ashlar,0,y,.19,121.427,.24,.414);
   for(let i=-5;i<=5;i++)if(i){
    const x=i*10.568;
    if(i===-4){at(x,0,0,trolley);continue}
    if(i===-3||i===3)at(x,0,0,machines);
    else shop(['news','coffee','bake','food','coal'][abs(i)-1],x,.37,10.04);
    solid(x,.278,10.15,.642);
    if(abs(i)===3||abs(i)===1)sign(abs(i)===3?'tickets':'gates',x,5.293,.628,6.253,.833);
   }
   for(let j of [-1,1]){
    const x=20.118*j;
    for(let i of [-1,0,1]){
     sign('board'+(i+1),x+i*8.786,7.523,4.675,8.58,3.522);
     trim(iron,x+i*8.786,12.119,4.675,.108,5.83,.114);
     beam(iron,[x+i*8.786,14.958,4.675],[x+i*8.786,12.428,.073],.136);
    }
    trim(iron,x,5.667,4.625,26.781,.225,.435);
    light(0xffdfb1,x,5.541,4.642,26.28,.051,.119);
    pool(x,3.6,31.481,8.13);
   }
   sign('cross',0,4.936,3.747,9.583,1.307);
  });
  // Ticket hall doors at the two ends, and the curved mezzanine retail frontage.
  for(let j=0;j<n;j++){
   const a=(j+.5)*aStep,front=j<2||j>=22,dist=front?60.738:52.249;
   const [x,z]=p(dist*cos(aStep/2),a),width=2*dist*sin(aStep/2);
   at(x,z,a,()=>{
    const gap=j===0||j===1||j===22;
    if(front){
     for(let h of [4.124,7.711,11.069]){
      face('glass',0xa2b6c1,0,h+1.715,.131,width,3.391);
      trim(iron,0,h,.085,width+.052,.167,.313);
     }
     for(let dx of [-width*.5,-width*.25,0,width*.25])trim(zinc,dx,9.133,.122,.094,10.263,.231);
     if(gap){
      for(let s of [-1,1]){
       const v=s*width*.428;
       trim(lead,v,2.026,.1,1.13,4.081,.274);solid(v,.1,1.13,.29);
       panel('poster',v,1.769,.249,1.005,1.599);
      }
      sign('departs',0,4.62,.456,6.212,.872);
      at(0,0,PI,()=>sign('arrive',0,4.5,.297,6.117,.824));
     }else{face('glass',0x8397a3,0,2.054,.116,width,4.108);solid(0,0,width,.156)}
    }else{
     const d=j<8?9.826:10.861;
     brick(0xa59480,0,5.615,d/2,width+.41,11.23,d);
     blocks.push([[-width/2,0],[width/2,0],[width*.605,d],[-width*.605,d]].map(p=>xy(...p)));
     trim(lead,0,11.415,d/2,width+1.55,.39,d+.833);
     if(j>=8){
      face('glass',0x576979,0,7.733,d+.167,width+1.5,6.472);
      for(let i of [-1,1])trim(iron,i*width*.292,7.724,d+.259,.136,6.953,.172);
      shop(['bake','news','food','coffee'][j%4],0,d+.023,width+1.044);
     }
     at(0,0,PI,()=>{
      shop(['coffee','food','bake','news','florist','coal'][j%6],0,.067,width-.061);
      trim(0xa8987b,0,4.905,1.527,width+.51,.607,3.621);
      light(0xffcf9a,0,4.588,2.787,width-.198,.091,.157);
      face('glass',0xa2bbc9,0,5.772,3.159,width-.261,1.127);
      trim(zinc,0,6.34,3.12,width-.189,.119,.122);
      for(let i=-1;i<=1;i++){
       trim(0x493b34,i*width/3,8.132,.1,width/3-.044,4.318,.283);
       const u=i*width/3;
      panel((j+i)%3?'sash':'shop',u,7.991,.271,width/3-.236,3.107,(j+i)%3===0?0xaa997b:0x76685f);
      face('glass',0x828984,u,8.064,.319,width/3-.236,3.26);
      }
      trim(0x625244,0,10.317,.1,width+.183,.634,.583);
     });
    }
   });
  }
  // The visitor can actually pass from the forecourt into the hall under the sweep.
  at(-7.676,68.298,.118,()=>{
   trim(iron,0,7.083,0,15.029,.28,.363);
   for(let x of [-5.1,0,5.1])trim(zinc,x,8.956,0,.129,4.614,.133);
   sign('cross',0,6.366,0,12.547,1.733);
   for(let x of [-6.17,6.17])beam(iron,[x,7.157,0],[x,10.75,0],.079);
  });
 }
 at(...KX,()=>at(-48.198,-70,0,concourse));
 // Street elevations on the actual curved hotel site and the Midland frontage.
 function edifice(id,h,col,dress){
  const p=data.buildings.find(b=>b[0]===id)?.[3];if(!p)return;
  const path=p.map(([x,z])=>new T.Vector2(x,-z));
  const roof=T.ShapeUtils.triangulateShape(path,[]),vert=i=>[p[i][0],h,p[i][1]];
  blocks.push(p.map(a=>a.slice()));
  for(const [a,b,c] of roof){const v=vert(c);quad('iron',lead,vert(a),vert(b),v,v)}
  for(let i=0;i<p.length;i++){
   const a=p[i],b=p[(i+1)%p.length];
   edge(b,a,width=>{face('stocks',col,0,h/2-.06,0,width,h+.12);dress?.(i,width)});
  }
 }
 area='Great Northern Hotel';
 edifice(46821177,20.87,0xcdbd9d,(i,width)=>{
  const front=i>=5,side=i===5||i===11;
  if(!front)return;
  const n=round(width/2.972),step=width/n;
  for(let [h,t,z,col] of [[.51,1.043,.1,ashlar],[4.646,.237,.18,sandstone],[5.047,.356,.113,ashlar],[8.733,.162,.14,cream],[16.122,.175,.11,sandstone],[19.776,.562,.224,ashlar],[20.081,.128,.306,cream],[20.819,.237,.194,sandstone]])stone(col,0,h,z,width+.244,t,z*2+.122);
  for(let j=0;j<n;j++){
   const x=step*(.5+j)-width/2;
   for(let f=0;f<4;f++){
    const y=[6.936,10.866,14.328,17.969][f],h=[2.418,2.317,2.057,1.935][f];
    sash(x,y,.026,1.28,h,.29);
    if(f===0){
     trim(iron,x,y-.868,.337,1.857,.059,.053);
     for(let dx=-.715;dx<.83;dx+=.231)trim(soot,x+dx,y-1.101,.333,.041,.467,.052);
     stone(sandstone,x,y+1.545,.207,1.851,.205,.478);
    }
   }
   stone(cream,x,19.489,.174,.281,.272,.326);
  }
  if(!side)shop(i%2?'bar':'coffee',0,.181,width-.334);
  else {
   shop('bar',0,.27,width-.379);canopy(0,width-.3,.29,2.76,4);
   sign('gn',0,4.231,3.136,width-.298,.835,soot);
   for(let s of [-1,1]){
    const x=s*(width/2-1.03);pole('iron',0x404030,x,0,2.46,.129,.118,3.76,8);
    stop(x,2.46,.18);pole('iron',gold,x,3.356,2.46,.149,.261,.317,8);
    brick(0xa59377,x,10.459,.211,.644,20.91,.516);
    stone(ashlar,x,20.979,.169,.915,.327,.889);
   }
  }
  for(let j=0;j<3;j++){
   const dx=(j-1)*.471;
   pole('stone',0x9b593d,dx,22.206,-1.49,.143,.168,.788,7);
   pole('stone',0xb86c4b,dx,22.907,-1.49,.189,.195,.147,7);
  }
  brick(0xb8a58a,0,21.224,-1.49,1.924,1.967,.971);stone(ashlar,0,22.213,-1.49,2.148,.224,1.133);
  trim(lead,0,20.614,-1.279,width+.35,1.862,2.074);
 });
 // The Midland Grand: orange-red brick, cream bands, pointed tracery, very steep
 // green slate and little gilded ridge spikes. All roofs have actual returns.
 area='Midland Grand';
 const terracotta=0xb85a41,slate=0x374958,buff=0xe6c49a;
 function pyramid(x,z,y,r,t,h,col=slate,sides=4){
  const pt=(i,y,r)=>{const a=(i+.5)*TAU/sides;return [x+cos(a)*r/cos(PI/sides),y,z+sin(a)*r/cos(PI/sides)]};
  for(let i=0;i<sides;i++){
   const a=pt(i,y,r),b=pt(i+1,y,r),c=pt(i+1,y+h,t),d=pt(i,y+h,t);
   quad('iron',col,a,b,c,d);beam(0x697476,a,d,.082);
  }
 }
 function pin(x,y,z,r,h){
  pyramid(x,z,y,r,.087,h,slate,8);
  pole('iron',gold,x,y+h-.152,z,.121,.028,1.158,6);
  pole('iron',gold,x,y+h+.165,z,.211,.145,.259,6);
 }
 function gothic(x,y,z,w,h,lit=false){
  face(lit?'rooms':'lettering',lit?lighten(0xffcd86,1.326):lighten(0xa2adbd,.63+random()*.304),x,y+h*.5,z+.035,w,h,faces.gothic);
 }
 function gable(x,y,z,r,h,deep){
  const a=[x-r,y,z],b=[x+r,y,z],c=[x,y+h,z],p=[x-r,y,z-deep],q=[x+r,y,z-deep],v=[x,y+h,z-deep];
  quad('stocks',oxblood,a,b,c,c);quad('iron',slate,a,c,v,p);quad('iron',slate,c,b,q,v);
  beam(buff,a,c,.176,.19,'stone');beam(buff,b,c,.176,.19,'stone');
  gothic(x,y+.153,z,r*.884,h*.62,random()<.24);
  pole('stone',buff,x,y+h-.155,z,.168,.019,1.043,5);
 }
 function turret(x,z,base,r,h){
  pole('stone',terracotta,x,base,z,r,r,h,8,PI/8);
  for(let q of [.035,.343,.691,.851,.932,.987])pole('stone',q===.932?terracotta:buff,x,base+q*h,z,r*1.129,r*1.12,.212,8,PI/8);
  pin(x,base+h,z,r*1.148,h*.69);
 }
 function grandClock(){
  const base=10.892,roof=57.81;
  solid(0,0,11.567,11.567);
  brick(oxblood,0,roof/2,0,base,roof,base);
  for(const [y,w,h,col] of [[.64,11.62,1.28,ashlar],[5.268,11.386,.336,buff],[6.128,11.411,.309,ashlar],[14.276,11.233,.254,buff],[19.921,11.606,.311,buff],[25.933,11.722,.522,buff],[27.172,11.355,.233,terracotta],[34.337,11.628,.281,buff],[35.242,11.495,.508,buff],[42.579,11.386,.377,buff],[43.319,11.688,.42,terracotta],[44.053,11.873,.369,buff],[52.654,11.497,.335,buff],[53.197,11.636,.343,terracotta],[56.785,11.766,.338,buff],[57.572,12.199,.729,ashlar],[57.968,12.652,.138,buff]])stone(col,0,y,0,w,h,w);
  // The Great Clock has a dark face with gold Roman numerals.
  for(let i=0;i<4;i++)at(0,0,i*HALF,()=>{
   const z=base/2;
   for(let s of [-1,1]){
    const x=s*4.571;
    brick(0xc47766,x,25.531,z+.194,.847,51.067,.494);
    stone(buff,x,34.446,z+.27,1.129,.449,.783);
    for(let h of [7.081,15.436,21.326,27.151,36.191,41.76,44.466,52.449])stone(cream,x,h,z+.328,.94,.239,.762);
    for(let f=0;f<3;f++)gothic(1.663*s,7.046+6.152*f,z,2.924,5.621,random()<.26);
    gothic(s*1.664,26.675,z,2.79,7.156);
    beam(buff,[.24*s,33.221,z+.16],[3.112*s,31.87,z+.16],.213,.242,'stone');
    brick(oxblood,s*3.81,39.254,z+.214,.352,8.067,.49);
    for(const y of [45.668,51.136]){
     const xx=s*3.094;rim(buff,xx,y,z+.209,.402,.111,.043,12,TAU);
     roundTop(xx,y,z+.118,.396,slate);
    }
   }
   for(let j=-1;j<=1;j++){
    const x=j*2.166;
    gothic(x,35.758,z+.048,2.027,6.665);
    face('iron',soot,x,37.871,z+.119,1.421,3.591);
    for(let k=0;k<9;k++)trim(0x704637,x,36.397+k*.356,z+.147,1.382,.069,.101);
    for(let s of [-1,1])beam(cream,[x+s*.968,40.287,z+.199],[x,42.385,z+.188],.143,.19,'stone');
   }
   dial('midland',48.321,z+.467,3.219);
   rim(cream,0,48.321,z+.275,3.584,.145,.22,40,TAU);
   for(let j=-3;j<=3;j++){
    const x=j*1.031;gothic(x,53.521,z,.904,2.951);
    stone(buff,x,57.155,z+.415,.383,.341,.706);
   }
   for(let j=-4;j<=4;j++)stone(buff,j*1.07,58.388,z+.27,.771,1.125,.465);
   gable(0,57.91,z+.541,3.567,5.793,2.712);
   for(let j of [-1,1]){
    beam(0x997257,[0,63.66,5.973],[j*3.567,57.944,5.976],.181);
    trim(gold,j*2.517,59.564,5.962,.136,1.436,.147);
   }
   if(i===0||i===3){
    sign('pancras',0,4.713,z+.524,8.398,1.026);
    for(let j=-1;j<=1;j++){
     const x=j*2.698;face('glass',0xa9ad9c,x,2.027,z+.184,2.534,4.054);
     trim(iron,x-1.267,2.027,z+.215,.144,4.054,.195);
     for(let s of [-1,1])trim(gold,x+s*.176,1.241,z+.283,.048,.613,.143);
    }
   }
  });
  for(let x of [-5.158,5.158])for(let z of [-5.158,5.158]){
   pole('stone',terracotta,x,0,z,.719,.663,47.813,8);
   for(let y of [6.258,12.043,19.841,26.203,35.321,42.497])pole('stone',buff,x,y,z,.863,.887,.4,8);
   turret(x,z,47.047,1.083,12.861);
  }
  pyramid(0,0,57.928,5.899,4.412,4.587);pyramid(0,0,62.515,4.412,.571,15.128);
  for(let j=1;j<=5;j++){
   const r=4.412-3.841*j/6;
   trim(j===2?gold:0x718587,0,62.515+15.128*j/6,0,r*2+.099,.093,r*2+.1);
  }
  pole('iron',gold,0,77.52,0,.729,.225,.832,8);pole('iron',gold,0,78.222,0,.182,.063,3.171,7);
  pole('iron',gold,0,78.676,0,.421,.371,.564,8);trim(gold,0,80.413,0,2.726,.075,.075);
  const t=[1.117,80.436,0];quad('iron',gold,t,[.324,80.683,0],[.324,80.201,0],t);
 }
 function lodge(i,width){
  if(i===0||i===1){
   for(let y of [.72,5.613,10.296,15.395,20.353,25.778,27.423])stone(buff,0,y,.182,width+.146,.276,.447);
   const n=round(width/3.238);
   for(let j=0;j<n;j++)for(let k=0;k<5;k++)gothic((j+.5)*width/n-width/2,.851+k*5.006,.073,width/n-.477,4.238,k===0||random()<.184);
   return;
  }
  if(i<3||i>18||width<4)return;
  if(i===3){
   // Stop the hotel roof and its gables at the clock tower, not through it.
   const d=11.014;at(-d/2,0,0,()=>lodge(3.1,width-d));return;
  }
  for(let y of [.657,4.951,5.806,10.087,14.241,18.262,22.484,26.421,27.329])stone(y===.657?ashlar:buff,0,y,.121,width+.232,y===.657?1.281:y===27.329?.356:.174,.367);
  const n=max(1,round(width/3.32)),step=width/n;
  for(let j=0;j<n;j++){
   const x=-width/2+step*(j+.5);
   for(let f=0;f<5;f++){
    const y=6.201+4.091*f;
    gothic(x,y,.023,min(step-.333,2.763),3.659,random()<.264);
    if(f<2)stone(buff,x,y-.09,.134,step-.333,.176,.382);
   }
   if(j%3===0){
    brick(0xd47e6b,x-step*.491,13.479,.177,.551,26.958,.381);
    for(let y of [5.093,14.243,22.537,26.6])stone(buff,x-step*.491,y,.232,.747,.247,.548);
    if(j>0)gable(x,27.49,.286,2.975,5.427,3.397);
   }else gable(x,27.525,.18,1.18,2.771,1.916);
   face('iron',soot,x,2.5,.073,step-.328,4.314);gothic(x,.443,.103,step-.45,4.316,true);
   if(j%3===1){
    trim(iron,x,6.538,.538,step,.061,.057);
    for(let k=0;k<7;k++)trim(lead,x+(k-3)*step*.14,6.198,.538,.047,.673,.046);
    stone(ashlar,x,5.839,.31,step+.087,.204,.844);
   }
  }
  const l=-width/2,r=width/2;
  quad('iron',slate,[l,27.524,.119],[r,27.524,.119],[r,33.258,-3.214],[l,33.258,-3.214]);
  trim(lead,0,30.476,-7.326,width+.531,5.797,8.286);
  for(let j=0;j<width/10;j++){
   const x=l+j*10+3.115;
   brick(oxblood,x,33.287,-4.132,1.767,6.347,1.256);
   stone(terracotta,x,36.343,-4.132,1.997,.348,1.427);
   for(let s of [-1,1])pole('stone',terracotta,x+s*.362,36.447,-4.147,.166,.194,.751,6);
  }
  if(i===4||i===5||i===6||i===12){
   turret(l,-.375,19.644,1.362,11.912);
   sign('hotel',0,5.345,.747,min(13.47,width-.517),.763);
   canopy(0,width-.438,.337,3.813,max(3,round(width/3.74)));
  }
 }
 edifice(15694166,27.543,oxblood,lodge);
 at(-92.04,59.22,-.448,grandClock);
 // The Barlow shed is set back behind the polychrome brick side range.
 edifice(4256246,17.146,0xd77967,(i,width)=>{
  if(i>2)return;
  const n=round(width/4.67),step=width/n;
  for(let [y,h] of [[.423,.878],[5.362,.264],[5.833,.178],[10.933,.181],[16.338,.343],[17.287,.327]])stone(y<1?ashlar:buff,0,y,.122,width+.311,h,.442);
  for(let j=0;j<n;j++){
   const x=(j+.5)*step-width/2;
   for(let f of [6.086,11.39]){
    gothic(x,f,.029,step*.704,4.682,random()<.165);
    stone(buff,x,f-.037,.137,step*.81,.216,.303);
   }
   if(i===2||(j%2===0)){
    brick(0xc87869,x-step/2,8.578,.194,.618,17.156,.436);
    stone(buff,x-step/2,17.287,.171,.862,.472,.677);
   }
   if(j%3===1&&i===2){
    trim(iron,x,2.374,.072,step-.653,4.748,.162);
    panel('poster',x,2.267,.16,1.316,2.109);
   }else{face('iron',soot,x,2.644,.063,step-.542,4.989);gothic(x,.341,.119,step-.77,4.617,true)}
   if(j%6===1){
    turret(x-step/2,-.269,13.267,.924,5.644);
    if(i===2)sign('pancras',x+step,5.204,.619,9.136,1.011);
   }
  }
  trim(lead,0,17.68,-6.211,width+.969,.621,12.825);
 });
 at(-146.26,55.22,-.453,()=>{
  const rail=(a,z)=>[36.96*cos(a),14.01+20.125*sin(a),z];
  for(let i=0;i<26;i++){
   const a=PI*i/26,b=PI*(i+1)/26;
   quad('iron',i<4||i>21?lead:0x637986,rail(a,0),rail(b,0),rail(b,-457),rail(a,-457));
   beam(zinc,rail(a,0),rail(a,-457),.249);
   for(let z=0;z>-125;z-=17.497)beam(lead,rail(a,z),rail(b,z),.416);
  }
 });
 // The louvred pavilions, escalator headhouses and granite benches follow the
 // diagonal of Euston Road, not the orthogonal grid of the train sheds.
 area='King’s Cross Square';
 function drum(x,z,r,a,cafe){
  at(x,z,a,()=>{
   const n=cafe?26:22,d=TAU/n,h=cafe?5.61:6.834;
   const width=2*r*sin(d/2),depth=r*cos(d/2);
   stop(0,0,r);shade(0,0,2.887*r,2.887*r);
   pole('iron',0x28272a,0,0,0,r,r,h,n,HALF+d/2);
   pole('iron',0x6a6359,0,h,0,r+.142,r+.168,.176,n,HALF+d/2);
   for(let i=0;i<n;i++)at(0,0,i*d,()=>{
    const open=cafe&&(i>13&&i<23||i<2||i>23);
    if(open){
     const wall=['oven','espresso','shop','espresso'][i%4];
     panel(wall,0,1.676,depth+.026,width-.029,2.734,lighten(0xffe7ca,.68+random()*.483));
     face('glass',0x99a6ad,0,1.672,depth+.236,width-.036,2.799);
     trim(0x71422f,width/2,1.693,depth+.154,.106,3.38,.278);
     trim(0x8b5b38,0,1.033,depth+.212,width+.024,.09,.331);
     if(i===18||i===21||i===24){
      const kind=i===21?'menu':i===18?'roast':'coast';
      panel(kind,0,2.002,depth+.227,.923,1.329);
      for(let s of [-1,1])trim(0x3a3530,s*.388,2.871,depth+.17,.018,.601,.026);
     }else{
      for(let j=0;j<4;j++){
       const x=(j-1.5)*.197;
       pole('stone',j%2?0xb85e38:0xd5bf9a,x,1.08,depth+.137,.057,.074,.205,7);
       pole('stone',cream,x,1.277,depth+.137,.078,.077,.029,7);
      }
     }
     light(0xffc990,0,3.064,depth+.134,width-.093,.047,.174);
     pool(0,depth+.62,4.213,3.9);
    }else{
     face('iron',cafe?0x493832:0x454a49,0,1.641,depth+.032,width,3.282);
     for(let j=-1;j<=1;j++)trim(cafe?0x705042:0x676964,j*width/3,1.647,depth+.079,.061,3.294,.08);
     if(i%5===2)sign(i%2?'poster':cafe?'roast':'coast',0,1.7,depth+.16,1.095,1.694);
    }
    trim(0x948578,0,.169,depth+.086,width+.139,.338,.23);
    trim(0x20272a,0,3.492,depth+.116,width+.161,.767,.36);
    const slats=cafe?9:12;
    for(let j=0;j<slats;j++){
     const y=3.938+j*(h-3.92)/slats;
     // Creased bronze louvres with lit upper and rain-dark lower faces.
     const b=(width+.065)*.5,t=depth+.216;
     quad('iron',cafe?0x967257:0x7d8380,[-b,y,t],[b,y,t],[b,y+.108,t-.238],[-b,y+.108,t-.238]);
     quad('iron',cafe?0x775442:0x595e5f,[-b,y-.057,t],[b,y-.057,t],[b,y,t],[-b,y,t]);
    }
   });
   if(cafe)for(let a of [PI,-1.427])at(0,0,a,()=>sign('coffee',0,3.492,depth+.393,a>0?4.974:3.242,a>0?.709:.469,0x182b25));
  });
 }
 drum(-20.512,13.077,6.859,-.16,true);drum(-78.248,7.371,7.237,.341,false);
 function roundel(x,z,h,a,r=1.08){
  at(x,z,a,()=>{
   pole('iron',soot,0,0,0,.11,.098,h,10);pole('iron',iron,0,0,0,.19,.141,.871,9);
   stop(0,0,.179);
   for(let a of [0,PI])at(0,0,a,()=>{
    panel('roundel',0,h,.143,2.43*r,2.042*r);panel('station',0,h-r-.223,.098,2.897*r,.379*r);
   });
   trim(0x14214f,0,h-r-.223,0,2.931*r,.414*r,.177);
   trim(0x14214f,0,h,0,2.38*r,.426*r,.224);
   rim(0xb92325,0,h,.094,.769*r,.204*r,.191,32,TAU,0,'iron');
  });
 }
 function tube(x,z,a,w,d){
  at(x,z,a,()=>{
   solid(0,0,w,d);shade(0,0,w*1.716,d*1.381);
   trim(iron,0,1.906,0,w,3.812,d);
   for(let j of [-1,1]){
    const dx=j*(w/2+.051);
    for(let i=0;i<6;i++)stone(i%2?0x938879:0x9f9688,dx,.291+.569*i,0,.174,.548,d-.047);
    at(dx,0,-j*HALF,()=>{
     for(let v of [-1,1])sign(v>0?'poster':'map',v*2.02,1.771,.137,v>0?1.338:1.044,2.048);
    });
    trim(0x959b98,dx,3.677,0,.211,.318,d+.096);
   }
   for(let t of [0,PI])at(0,0,t,()=>{
    const z=d*.5;
    panel('escalator',0,1.551,z+.036,w-.272,3.102,0xc5c4cc);
    sign('station',0,3.363,z+.162,w-.256,.524,0x142458);
    light(0xffdfad,0,3.024,z+.167,w-.431,.072,.145);
    for(let j of [-1,0,1]){
     trim(zinc,j*(w/2-.297),.462,z+.167,.164,.924,.48);
     trim(0x161d22,j*(w/2-.297),.961,z+.197,.183,.087,.472);
    }
    pool(0,z+.227,w+.319,4.471);
   });
   trim(0x5e6364,0,3.956,0,w+.511,.218,d+.41);
   trim(0xb1b3ae,0,4.122,0,w+.613,.114,d+.562);
  });
 }
 tube(-44.672,32.329,-.581+HALF,8.823,12.895);
 at(-27.32,22.849,-.567,()=>{
  trim(iron,0,3.717,0,25.114,.292,5.046);trim(0xa4a7a5,0,3.923,0,25.224,.127,5.194);
  for(let z of [-1.914,1.914])light(0xffdfbc,0,3.553,z,24.859,.06,.141);
  for(let i=-2;i<=2;i++){
   const x=i*5.278;
   pole('iron',zinc,x,0,0,.134,.174,3.185,9);pole('iron',zinc,x,3.161,0,.178,.636,.451,9);stop(x,0,.18);
   shade(x,0,2.146,2.206);
  }
 });
 roundel(-35.77,27.733,5.487,PI-.479,1.246);
 tube(-49.771,-23.166,HALF,6.921,11.664);roundel(-43.406,-19.095,5.618,.125,1.13);
 // Sculpted hardwood benches on rain-dark granite, with hoops for elbows and bags.
 function bench(x,z,a,len=3.583,back=false){
  at(x,z,a,()=>{
   solid(0,0,len,.826);shade(0,0,len*1.51,1.818);
   stone(0x685f5d,0,.168,0,len-.492,.337,.568);stone(0xa99e8d,0,.353,0,len,.103,.848);
   for(let i=-4;i<=4;i++)stone(i%2?0x8f4927:0xa95f36,0,.431,i*.089,len-.132,.074,.075);
   for(let j of [-1,0,1]){
    const u=j*(len/2-.284);
    for(let s of [-1,1])trim(iron,u,.518,s*.238,.053,.31,.061);
    trim(zinc,u,.667,0,.056,.057,.514);
   }
   if(back){
    for(let s of [-1,1])trim(lead,s*(len/2-.427),.648,-.364,.088,.684,.102);
    for(let i=0;i<3;i++)stone(0x905338,0,.706+i*.108,-.357,len-.055,.086,.072);
   }
  });
 }
 for(let v of [[-45.4,-5.77,HALF,5.91],[-45.4,5.844,HALF,5.91],[-59.8,-4.487,HALF,6.644],[-60.33,8.875,HALF,6.644],[-31.117,7.558,-.552,5.103],[-26.07,4.439,-.552,3.858],[9.413,2.663,-.538,4.783],[15.993,-1.647,-.538,5.052],[21.271,-5.367,-.538,4.211],[-76.12,-12.55,.392,4.336],[-78.795,20.871,-.587,4.38]])bench(...v);
 function guide(x,z,a){
  at(x,z,a,()=>{
   trim(0x191f27,0,1.287,0,.851,2.574,.189);trim(zinc,0,.101,0,.923,.201,.263);
   for(let yaw of [0,PI])at(0,0,yaw,()=>{panel('map',0,1.555,.102,.764,1.787);trim(gold,0,2.479,.086,.851,.054,.036)});
   shade(0,0,1.891,.886);solid(0,0,.858,.256);
  });
 }
 guide(-35.04,-12.877,.343);guide(-1.806,-6.184,-.34);guide(-31.27,13.766,PI-.552);guide(-60.287,-25.514,.327);guide(-70.854,16.834,.841);
 function direction(x,z,a){
  at(x,z,a,()=>{
   pole('iron',iron,0,0,0,.103,.087,3.921,9);stop(0,0,.138);shade(0,0,1.813,1.613);
   for(let t of [0,PI])at(0,0,t,()=>{
    for(const [j,name] of ['tube','west','east'].entries()){
     if(!t)trim(blue,0,2.701+j*.452,0,3.02,.407,.239);
     panel(name,0,2.69+j*.452,.127,2.964,.369);
    }
   });
  });
 }
 direction(-1.778,4.429,-.334);direction(-41.44,-9.061,.198);direction(-66.5,1.865,-.37);
 function lamp(x,z,a=0,h=9.68){
  at(x,z,a,()=>{
   pole('iron',0x45505b,0,0,0,.149,.087,h,10);pole('iron',iron,0,0,0,.223,.182,.924,9);
   for(let y of [.12,.916,h-.827])pole('iron',zinc,0,y,0,.186,.186,.093,9);
   for(let s of [-1,1]){
    beam(iron,[0,h-.947,0],[s*.72,h,.133],.094);
    trim(lead,s*.745,h,.121,1.026,.191,.366);
    light(0xffdfb3,s*.745,h-.115,.125,.923,.047,.352);
   }
   shade(0,0,1.99,2.109);stop(0,0,.19);pool(0,.542,10.967,9.264);
  });
 }
 for(let v of [[-39.227,-13.435,-.251],[-39.424,5.942,.2],[21.23,-14.379,-.12],[1.06,7.9,-.59],[-62.129,-14.641],[31.617,-7.866],[-13.878,24.881,-.571],[-68.371,24.364],[-88.204,-18.621],[-106.413,-30.843],[-85.223,26.247],[-37.037,46.127,-.57],[-98.554,8.039],[-106.982,101.351],[-66.525,68.698]])lamp(...v);
 function bollard(x,z,h=.814){
  pole('iron',0x515963,x,0,z,.114,.111,h,8);
  pole('iron',0xabb2b2,x,h-.136,z,.115,.115,.053,8);
  stop(x,z,.114);shade(x,z,1.127,1.127);
 }
 function posts(a,b,n){for(let i=0;i<=n;i++)bollard(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n)}
 posts([29.611,-11.041],[39.191,-18.821],6);posts([36.847,-22.83],[36.887,-28.641],4);
 posts([-11.912,27.664],[-7.339,24.704],3);posts([4.179,17.411],[18.214,8.527],8);
 posts([-79.665,20.315],[-64.371,35.72],11);posts([-83.921,14.795],[-86.083,9.582],3);
 // Drainage slots and pale stone inlays traverse the wet pavers without flattening the mirror.
 function line(a,b,w,col,y=.018){edge(a,b,len=>{
  const p=corner(0,0,len,w).map(([x,z])=>[x,y,z]);quad('stone',col,...p);
 })}
 at(...KX,()=>{
  for(let x of [-29.713,-18.452,-7.192,4.069,15.329,26.589]){
   const end=min(48,44-.597*x);
   line([x,3.507],[x,end],.087,0xb3b1ad);line([x+.117,3.507],[x+.117,end],.038,0x626660);
  }
  for(let z of [3.506,12.07]){
   line([-33.654,z],[33.647,z],.143,0x434445);
   for(let j=-123;j<=123;j++){
    const x=j*.272;line([x,z-.064],[x,z+.064],.048,0x99978d,.022);
   }
  }
  for(let z of [6.176,6.459,24.964])line([-33.654,z],[33.647,z],.129,0xb8ab9c);
 });
 // Concourse seating islands, orientation maps and standing clusters at the boards.
 area='Western Concourse';
 for(let [x,z,a] of [[-91.71,-92.08,HALF],[-92.311,-101.107,HALF],[-78.73,-118.21,-.137],[-78.293,-113.47,-.137],[-69.23,-85.182,.068],[-69.741,-90.521,.068],[-77.7,-72.321,.055]])bench(x,z,a,5.3,true);
 guide(-75.69,-82.349,.38);guide(-72.417,-51.84,-.563);guide(-87.417,-105.182,PI/2);
 // The reverse view is the Euston Road interchange. Keep buses on their
 // surveyed lanes; the flags, shelter glazing and lean rails live on the kerb.
 area='Euston Road';
 function shelter(x,z,a,length=6.23){
  at(x,z,a,()=>{
   const half=length/2;
   for(let i=0;i<4;i++){
    const u=(i-1.5)*length/4;
    face('glass',0xb5c9ce,u,1.437,-.738,length/4-.07,2.146);
    trim(iron,u-length/8,1.364,-.737,.083,2.728,.102);
    trim(0xb62129,u,2.281,-.713,length/4-.045,.223,.076);
    panel('bus',u,2.281,-.663,length/4-.021,.209);
    at(u,-.767,PI,()=>panel('bus',0,2.281,0,length/4-.021,.209));
    trim(0xc93229,u,1.315,-.74,length/4,.055,.135);
   }
   trim(iron,half,1.364,-.737,.086,2.728,.111);
   solid(0,-.737,length,.148);shade(0,-.379,length*1.38,3.184);
   trim(0x535556,0,2.658,0,length+.312,.174,2.186);
   trim(0xbf2627,0,2.692,1.094,length+.388,.151,.165);
   trim(0xc82c27,0,2.692,-1.094,length+.388,.151,.165);
   for(let s of [-1,1]){
    trim(iron,s*half,1.338,.824,.097,2.676,.097);
    trim(0xbd2425,s*half,2.691,0,.103,.156,2.172);
    beam(iron,[s*half,2.094,-.734],[s*half,2.55,.83],.068);
    stop(s*half,.824,.093);
    trim(iron,s*length*.261,.265,-.333,.09,.531,.396);
   }
   trim(0xdb352a,0,.527,-.353,length*.711,.147,.417);
   trim(zinc,0,.897,-.531,length*.72,.086,.071);
   solid(0,-.355,length*.741,.43);
   at(-half,.044,HALF,()=>{
    trim(iron,0,1.349,0,1.473,2.416,.144);
    for(let t of [0,PI])at(0,0,t,()=>panel(t?'poster':'coast',0,1.347,.083,1.346,2.133));
    solid(0,0,1.44,.17);
   });
   light(0xffe2b5,0,2.534,0,length-.892,.078,.16);pool(0,.868,length+1.297,5.086);
  });
 }
 function busFlag(x,z,a){
  at(x,z,a,()=>{
   pole('iron',0xb2b1aa,0,0,0,.072,.053,3.792,9);stop(0,0,.108);
   pole('iron',0x303437,0,0,0,.103,.09,.627,8);
   trim(iron,0,3.412,0,.794,1.047,.095);trim(soot,0,1.569,0,.463,.86,.147);
   for(let t of [0,PI])at(0,0,t,()=>{panel('stop',0,3.413,.053,.757,.997);panel('map',0,1.579,.081,.419,.801)});
  });
 }
 shelter(-1.79,22.173,-.563);shelter(23.14,6.677,-.533,5.62);
 shelter(-99.446,89.011,-.563,5.51);
 busFlag(-5.339,25.247,.981);busFlag(19.73,9.19,.974);busFlag(-102.38,91.31,.987);busFlag(-99.75,19.87,-.449);busFlag(41.57,-80.57,HALF);
 function marks(a,b,width=3.321,divided=false){
  edge(a,b,len=>{
   const stripe=(z,w,col,start=-len/2,end=len/2)=>line([start,z],[end,z],w,col,-.121);
   for(let i=0;i<len-1;i+=5.731)for(let s of divided?[-1,1]:[0])stripe(s*1.512,.111,0xd2cebb,i-len/2,min(len/2,i+2.439-len/2));
   for(let s of [-1,1])for(let q of [.352,.536])stripe(s*(width-q),.084,0xa4312d);
  });
 }
 marks([-41.454,55.383],[-1.1,29.7],4.962,true);marks([-1.1,29.7],[23.7,14],4.962,true);
 marks([24.92,23.112],[.4,40.4]);marks([-2.983,42.732],[-24.64,57.838]);marks([-78.3,98.9],[-41.112,73.23]);
 marks([-150.4,145.8],[-100.3,113.7]);marks([-100.3,113.7],[-78.3,98.9]);marks([-130.25,118.416],[-80.137,86.232],4.962,true);
 marks([-95.91,14.207],[-122.971,-40.435]);marks([-122.971,-40.435],[-130.97,-54.399]);marks([-141.832,-78.453],[-156.269,-106.857]);
 for(let [x,z] of [[.584,25.944],[-99.808,95.094]])at(x,z,-.565,()=>{
  const q=corner(0,0,3.213,1.878).map(([x,z])=>[x,-.113,z]);quad('lettering',0xbeb291,q[3],q[2],q[1],q[0],faces.buslane);
  for(let i=-5;i<=5;i++)line([i*1.62-.489,1.253],[i*1.62+.489,1.253],.12,0xe1b257,-.114);
 });
 // Diagonal pedestrian stud crossings and hooded signals.
 function crossing(x,z,a,w){
  at(x,z,a,()=>{
   for(let side of [-1,1]){
    line([side*3.911,.08],[side*3.911,side*(w/2-.32)],.234,0xe1dfcb,-.114);
    const n=round(w/.827);
    for(let i=0;i<n;i++){
     const y=(i+.5)*w/n-w/2;
     line([side*2.45-.085,y],[side*2.45+.085,y],.183,0xe1decd,-.113);
    }
   }
  });
 }
 crossing(9.12,28.07,-.574,16.936);crossing(-27.807,46.891,-.564,9.243);crossing(-96.663,12.766,1.115,6.642);
 function signal(x,z,a,go){
  at(x,z,a,()=>{
   pole('iron',0x252a2e,0,-.16,0,.078,.079,3.816,8);stop(0,0,.112);
   trim(0x26292b,0,3.173,.119,.389,1.093,.232);trim(0xcca93f,0,1.069,.101,.15,.227,.116);
   for(let j=-1;j<=1;j++){
    const y=3.171+j*.326,on=go?j===-1:j===1;
    const col=go?0x43e89e:0xfc3f22;
    for(let i=0;i<10;i++){
     const p=[0,y,.24],q=arc(0,y,.24,.121,i*TAU/10),r=arc(0,y,.24,.121,(i+1)*TAU/10);
     quad(on?'lights':'iron',on?col:0x13161c,p,q,r,r);
    }
    trim(0x272d32,0,y+.126,.295,.286,.044,.242);
   }
  });
 }
 for(let p of [[1.564,21.156,1,true],[17.781,34.946,-2.144,true],[-30.537,40.629,1,true],[-100.947,13.729,-.448,true],[-91.343,11.63,2.682,true],[39.624,-2.973,-1.94,false],[-79.282,79.567,.92,true],[-64.902,94.819,-2.046,false]])signal(...p);
 // The curved corner parade and Belgrove House close the reverse view of the square.
 // Unlike the hotel rings these two outlines run the other way round.
 function shopParade(id,h,body,modern=false){
  edifice(id,h,body,(i,width)=>at(0,0,PI,()=>{
   for(let y of modern?[.449,4.249,4.759,9.352,13.422,17.518,h]:[.439,4.411,5.211,9.462,13.727,17.665,h]){
    const big=y===h||y===4.411||y===.449;
    stone(modern?0x786040:y===h?cream:ashlar,0,y,.101,width+.184,big?.414:.193,.416);
   }
   if(!modern&&i===8||modern&&i===2)return;
   const n=max(1,round(width/(modern?2.408:3.38))),step=width/n;
   for(let j=0;j<n;j++){
    const x=step*(j+.5)-width/2;
    if(modern){
     face('iron',0x2e3945,x,13.369,.057,step-.065,16.61);
     for(let k=0;k<4;k++){
      const y=7.135+4.128*k;
      face('glass',lighten(0xb6d4d9,.787+random()*.342),x,y,.125,step-.089,3.647);
      if(random()<.23)face('lights',0x976d4a,x,y+.821,.106,step-.264,.076);
     }
     trim(j%3===0?0xb99772:0x745e48,x-step/2,13.426,.242,j%3===0?.204:.09,16.698,.466);
    }else{
     for(let k=0;k<3;k++)sash(x,7.414+4.081*k,.022,min(step-.173,1.806),2.693,.297);
     if(i===3&&j%3===1){
      brick(0xb59079,x,19.619,-1.142,1.416,3.601,1.093);stone(ashlar,x,21.406,-1.142,1.741,.282,1.235);
      for(let s of [-1,1])pole('stone',terracotta,x+s*.342,21.548,-1.144,.161,.175,.584,7);
     }
     if(step>2.5)stone(cream,x,18.236,.173,.356,.564,.494);
    }
   }
   const count=max(1,round(width/8.263)),keys=modern?['news','coffee','florist','food']:['coal','bake','food','coffee'];
   if(width<4.27){
    panel(modern?'books':'oven',0,1.853,.041,width-.111,3.449);
    trim(iron,0,3.819,.121,width+.083,.611,.373);
    return;
   }
   for(let j=0;j<count;j++){
    const x=width*((j+.5)/count-.5),w=width/count;
    shop(keys[(j+i)%keys.length],x,.044,w-.168);
    trim(modern?0x947459:0x3f3029,x-w*.5,2.355,.159,.274,4.71,.514);
    if(!modern){
     const col=[0x7d191a,0x17514a,0x2c3443][j%3];
     quad('stone',col,[x-w*.5,3.754,.272],[x+w*.5,3.754,.272],[x+w*.5,3.236,1.927],[x-w*.5,3.236,1.927]);
     trim(col,x,3.127,1.932,w,.219,.062);
     for(let s of [-1,1])beam(iron,[x+s*.452*w,2.716,.287],[x+s*.452*w,3.197,1.883],.051);
    }
   }
   if(!modern&&i===3||modern&&i===5)sign('st',0,4.872,.398,3.251,.384);
  }));
 }
 shopParade(107005662,18.676,0xc99077);shopParade(137827419,21.916,0xa09182,true);
 // The information island in the nave and the ticket hall. The white steel
 // trumpet stays in the clear behind them when seen through the south doors.
 area='Western Concourse';
 function information(){
  stop(0,0,2.98);shade(0,0,9.4,9.4);
  for(let [y,r,h,c] of [[0,2.84,.18,iron],[.18,2.777,.772,0x80593d],[.951,2.946,.109,ashlar],[1.059,2.876,.075,soot],[2.687,2.813,.139,0xc9c9c0],[2.841,2.78,.63,0x122d4a],[3.476,2.823,.086,zinc]])pole('iron',c,0,y,0,r,r,h,24);
  for(let i=0;i<12;i++)at(0,0,i*PI/6,()=>{
   trim(zinc,0,1.95,2.452,.091,1.823,.102);
   for(let j=-2;j<=2;j++)trim(0xb17b4f,j*.247,.568,2.728-.054*j*j,.163,.682,.107);
   if(!(i%3)){
    sign('travel',0,3.148,2.829,2.952,.537);
    trim(iron,.177,1.392,2.393,.582,.333,.073);
    trim(iron,.177,1.179,2.388,.075,.245,.075);
    panel('map',-.519,1.488,2.479,.33,.674);
   }else{
    face('glass',0xb7c3c1,.626,1.901,2.286,1.253,1.597);
    panel('info',0,3.146,2.794,.484,.484);
   }
   light(0xffe3ac,0,2.669,2.451,1.168,.047,.139);
   pool(0,2.763,3.371,3.649);
  });
  trim(zinc,0,4.156,0,.128,1.248,.129);
  for(let a of [0,PI])at(0,0,a,()=>{trim(soot,0,5.394,.122,1.711,1.747,.262);panel('info',0,5.396,.266,1.623,1.623)});
 }
 at(-76.533,-96.233,-.127,information);
 // Pair of queue belts, with space to walk between the ticket machines.
 function rail(a,b){
  edge(a,b,length=>{
   const n=max(1,round(length/2.257));
   for(let i=0;i<=n;i++){
    const x=length*(i/n-.5);
    pole('iron',iron,x,0,0,.174,.164,.056,8);
    pole('iron',zinc,x,.057,0,.037,.036,.841,7);
    pole('iron',soot,x,.886,0,.067,.068,.166,7);
   }
   trim(0x153857,0,.946,0,length,.09,.031);solid(0,0,length+.278,.201);
  });
 }
 rail([-58.47,-134.116],[-55.338,-134.116]);rail([-58.644,-126.054],[-55.614,-126.054]);
 rail([-61.832,-70.847],[-58.19,-70.847]);rail([-61.605,-62.81],[-58.814,-62.81]);
 // Small letterpress racks and the platform end safety line.
 area='Train sheds';
 function magazineRack(){
  trim(0x232b33,0,.812,0,1.469,1.623,.461);trim(0x733729,0,1.746,0,1.546,.288,.484);
  panel('news',0,1.739,.253,1.459,.219);solid(0,0,1.546,.614);
  for(let j=0;j<3;j++){
   const y=.422+j*.396;
   for(let i=0;i<4;i++)panel(['poster','coast','books','roast'][(i+j*3)%4],(i-1.5)*.339,y+.165,.239,.309,.349);
   trim(zinc,0,y,.269,1.451,.049,.143);
  }
  trim(iron,0,.224,0,1.532,.448,.585);shade(0,0,2.413,1.902);
 }
 at(...KX,()=>{
  for(const s of [-1,1]){
   const x=s*span,z=s>0?-8.441:-14.115;
   for(let j=-7;j<=7;j++){
    const px=x+j*1.936;
    line([px-.877,z+1.207],[px+.877,z+1.207],.129,0xc9aa57,.027);
    for(let k=0;k<3;k++)line([px-.853,z+1.472+.094*k],[px+.853,z+1.472+.094*k],.031,0x918675,.027);
   }
   for(let side of [-1,1]){
    const cx=x+side*12.708;
    // Poster vitrines and a bronze-edged information totem at the gateline ends.
    trim(0x223042,cx,1.214,z-1.894,1.259,2.431,.231);trim(zinc,cx,2.481,z-1.893,1.308,.094,.253);
    panel(side>0?'poster':'coast',cx,1.26,z-1.769,1.087,1.822);
    light(0xffeac5,cx,2.262,z-1.731,1.122,.039,.117);
    trim(0x142039,cx,3.003,z-1.891,.128,1.251,.171);
   }
  }
  at(-32.546,-10.764,HALF,magazineRack);at(32.596,-5.92,-HALF,magazineRack);
  at(-2.04,-4.826,PI,magazineRack);at(2.04,-4.826,PI,magazineRack);
  // Illuminated platform numerals in the sheds, on the near side of the crossbeam.
  for(let i=0;i<4;i++){
   const x=(i<2?span:-span)+(i%2?-9.865:9.865),z=(i<2?-8.441:-14.115)-4.022;
   trim(blue,x,4.149,z,1.281,1.342,.179);trim(iron,x,5.102,z,.074,.786,.088);
   const bits=[6,91,79,102,109,125,7,127][2*i];
   for(let [b,dx,dy] of [[0,0,1],[1,1.001,.5],[2,1,-.5],[3,0,-1],[4,-1,-.5],[5,-1,.5],[6,0,0]]){
    if(bits&(1<<b))face('lights',0xffdc95,x+dx*.266,4.149+dy*.462,z+.094,dx?.063:.52,dx?.448:.071);
   }
  }
 });
 // At hand height: waste bins, the steel tree grilles, paper timetables,
 // station forecourt flower boxes and the Sheffield stands along York Way.
 area='King’s Cross Square';
 function bin(x,z){
  stop(x,z,.326);shade(x,z,1.835,1.835);
  pole('iron',soot,x,0,z,.326,.319,.815,10);pole('iron',iron,x,.815,z,.332,.254,.203,10);
  for(let y of [.121,.743])pole('iron',gold,x,y,z,.338,.338,.026,10);
  for(let a of [0,HALF,PI,-HALF])at(x,z,a,()=>{
   trim(0x0d1115,0,.865,.316,.348,.138,.036);
   for(let j=-2;j<=2;j++)trim(lead,j*.082,.417,.321-.011*j*j,.021,.497,.022);
  });
 }
 for(let q of [[-30.38,12.93],[-63.72,16.843],[-40.393,-8.851],[-49.467,-7.692],[26.394,-5.766],[8.816,6.61],[-87.451,-106.216],[-59.081,-115.14],[-104.5,89.714],[-74.886,117.316],[-16.619,22.222]])bin(...q);
 function flowers(x,z,a,len){
  at(x,z,a,()=>{
   solid(0,0,len,.759);shade(0,0,len*1.39,1.827);
   trim(0x403e39,0,.263,0,len,.521,.74);trim(0x776655,0,.539,0,len+.061,.072,.782);
   trim(0x342f29,0,.601,0,len-.117,.071,.642);
   for(let j=0;j<len*26;j++){
    const u=(random()-.5)*(len-.155),v=(random()-.5)*.584,h=.743+random()*.325;
    for(let t=0;t<3;t++){
     const dx=random()*.238-.119,dz=random()*.222-.111,leaf=[u+dx,h+random()*.083,v+dz];
     quad('stone',lighten(0x53753f,.592+random()),[u,.576,v],[u+dx*.6-.065,h-.129,v+dz*.5],leaf,[u+dx*.5+.074,h-.18,v+dz*.7+.054]);
    }
    if(j%3===1){
     const c=[0xd6be7d,0xd06642,0x941f29][j%7%3];
     const tip=[u,h+.112,v];
     quad('stone',c,[u-.055,h,v],[u,h-.012,v-.066],tip,[u,h-.021,v+.061]);
     quad('stone',c,[u+.063,h,v],[u,h-.014,v+.063],tip,[u,h-.023,v-.074]);
    }
   }
  });
 }
 flowers(-12.219,18.102,-.607,2.862);flowers(-27.203,9.411,-.604,2.675);flowers(-44.971,11.029,.141,3.152);
 flowers(-71.178,-15.077,.339,3.437);flowers(-81.676,-18.402,.378,4.527);flowers(28.232,-3.115,-.557,3.672);
 area='Western Concourse';
 flowers(-96.272,-87.6,HALF,3.871);flowers(-72.609,-115.714,HALF,3.196);flowers(-89.944,-64.593,-.642,3.662);
 area='King’s Cross Square';
 for(let i=0;i<8;i++)at(38.932,-31.348-i*1.227,.083,()=>{
  for(let s of [-1,1]){
   pole('iron',zinc,s*.414,0,0,.034,.034,.732,7);
   beam(zinc,[s*.414,.713,0],[s*.286,.853,0],.067);
  }
  trim(zinc,0,.856,0,.617,.062,.068);solid(0,0,.914,.11);
 });
 const trees=data.trees.map(([x,z,h,s])=>{
  if(x>-3&&x<20&&z>-8&&z<12)return [x+4.65,z+1.946,h*.576,s];
  return [x,z,x>-61&&x<-40&&z>-12&&z<18?h*.674:h,s];
 });
 for(let [x,z] of trees)if(x>-63&&x<26&&z>-11&&z<18){
  shade(x,z,3.457,3.233);
  at(x,z,x>0?-.569:0,()=>{
   const plate=corner(0,0,1.676,1.66).map(([x,z])=>[x,.024,z]);quad('iron',0x343839,...plate);
   for(let j=-9;j<=9;j++)line([-.825,j*.084],[.825,j*.084],.036,0x747169,.026);
   for(let j of [-1,0,1])line([j*.776,-.829],[j*.776,.829],.055,0x83786a,.027);
  });
 }
 // Complete the western pedestrian edge and the two street corner façades.
 area='Midland Grand';
 at(-92.04,59.22,-.448,()=>{
  for(let i of [0,3])at(0,0,i*HALF,()=>{
   const z=5.736;
   trim(lead,0,4.131,z+1.236,9.447,.224,2.875);
   for(let s of [-1,1]){
    const x=4.271*s;
    pole('iron',iron,x,0,z+2.265,.117,.104,4.121,8);stop(x,z+2.265,.158);
    for(let y of [.145,.791,3.691])pole('iron',gold,x,y,z+2.265,.167,.163,.113,8);
    beam(zinc,[x,3.289,z+2.265],[x,4.103,z+.333],.105);
    beam(iron,[x,3.289,z+2.265],[x-s*1.146,4.083,z+2.265],.116);
   }
   for(let k=-1;k<=1;k++){
    const x=k*2.698;
    panel('shop',x,2.247,z-.128,2.323,2.69,0xbc9a73);
    face('glass',0x6a7069,x,2.278,z-.013,2.49,3.516);
    trim(0x352725,x,1.876,z+.045,.079,3.714,.086);
    trim(0x352725,x,2.851,z+.048,2.681,.111,.116);
    for(let s of [-1,1])trim(gold,x+s*.148,1.267,z+.137,.046,.601,.113);
    light(0xffca89,x,3.974,z+1.523,1.498,.058,.26);
   }
   pool(0,z+1.633,12.287,7.983);
  });
 });
 flush();
 const setTime=timepieces();
 function update({clock,night=0,day=0,shower=0,wet=.77}){
  const now=clock??(night>.7?75600:day>.7?51480:67320);
  setTime(now);service(now);
  paint.lights.color.setScalar(2.77+1.43*night);paint.pool.opacity=(.038+night*.166)*(.807+.234*wet);
  paint.lettering.color.setScalar(1.12+night*.126);paint.rooms.color.setScalar(.574+night*.727);
  paint.iron.roughness=.512-.143*wet;paint.stocks.roughness=.91-.199*wet;
  paint.glass.opacity=.758-.062*shower;
 }
 update({});
 const views=[
  {name:'King’s Cross Square',x:-8.48,z:11.901,yaw:-.105,pitch:.212},
  {name:'The train sheds',x:-26.31,z:-34.91,yaw:.169,pitch:.194},
  {name:'Western Concourse',x:-78.53,z:-63.54,yaw:.34,pitch:.241},
  {name:'St Pancras clock',x:-52.81,z:18.707,yaw:-2.213,pitch:.431},
  {name:'Platform 9¾',x:-56.334,z:-141.828,yaw:1.501,pitch:-.031},
 ];
 // Both directions use the wide leaves of the south station and the two
 // separate entrances between the Western Range and the Great Northern.
 const route=[
  [-8.48,11.901],[-11.012,-3.408],[-25.94,-18.46],[-25.71,-29.22],[-26.31,-34.91],
  [-25.71,-29.22],[-25.94,-18.46],[-35.54,-16.008],[-56.56,-14.42],[-58.36,-27.637],
  [-61.14,-41.22],[-63.555,-51.814],[-78.53,-63.54],[-82.906,-70.381],[-82.816,-86.623],
  [-82.144,-104.673],[-75.644,-108.032],[-61.97,-119.052],[-59.547,-140.191],[-56.334,-141.828],
  [-60.298,-139.477],[-61.97,-119.052],[-75.644,-108.032],[-82.144,-104.673],[-85.001,-61.802],
  [-71.148,-57.607],[-66.891,-41.64],[-67.43,-35.603],[-66.18,-21.71],[-64.478,8.213],[-58.264,19.713],[-52.81,18.707],
 ];
 const omit=[260720558,971709486,416601715,46821177,4256246,15694166,234296717,303377742,96299681,107005662,137827419];
 // Desire lines separate the two streams at the hall doors and leave a clear
 // sightline from the square. Short stationary lines are queues and train-watchers.
 const path=(count,points,spread=.568)=>({count,points,spread});
 const wait=(count,a,b,yaw)=>({count,points:[a,b],still:true,yaw});
 const paths=[
  path(15,[[-25.763,-37.561],[-26.31,-23.643],[-21.789,-13.628],[-12.528,-2.644],[-5.868,8.634],[-6.671,21.62]],.67),
  path(19,[[-20.487,-35.614],[-20.344,-23.46],[-27.144,-14.176],[-36.773,-6.381],[-41.117,-1.561],[-53.127,-1.547],[-57.578,-2.791],[-58.482,-2.501],[-58.451,.587],[-61.74,.773],[-63.849,-8.662],[-68.019,-28.91],[-66.972,-40.92],[-70.493,-53.196],[-78.77,-57.914]],.624),
  path(11,[[-31.282,-36.414],[-31.602,-24.618],[-36.712,-19.839],[-41.818,-16.053],[-53.807,-16.64],[-56.214,-14.295]]),
  path(17,[[7.728,-32.462],[7.09,-22.366],[1.89,-13.693],[-6.336,-8.347],[-15.881,-7.182],[-27.436,-5.794],[-36.687,.769],[-38.771,11.674],[-39.912,22.933]],.675),
  path(14,[[38.914,-20.827],[25.618,-11.482],[12.031,-10.55],[-2.78,-11.467],[-20.054,-11.794],[-34.146,-10.044],[-43.576,-11.417],[-57.632,-12.44],[-70.185,-21.837]]),
  path(13,[[1.931,-31.425],[1.77,-21.38],[6.477,-11.721],[15.887,-5.865],[21.995,-8.514],[29.936,-16.627],[32.02,-27.656]]),
  path(9,[[-3.921,19.591],[-11.097,22.173],[-17.318,26.001],[-23.875,32.244],[-32.659,37.287],[-42.828,43.051]],.414),
  path(15,[[-50.215,26.153],[-52.615,12.559],[-52.861,1.961],[-54.348,-10.677],[-58.384,-26.532],[-60.727,-40.652],[-65.025,-52.369],[-81.176,-62.561],[-84.219,-90.624],[-82.806,-113.92]],.572),
  path(10,[[-99.169,-75.489],[-83.015,-78.967],[-73.409,-77.513],[-65.611,-75.92],[-65.153,-95.663],[-65.88,-120.856],[-74.53,-135.582]]),
  path(8,[[-81.13,-20.72],[-93.781,-26.813],[-103.811,-33.015],[-113.585,-41.252],[-121.616,-51.778],[-126.672,-60.44],[-132.382,-76.627],[-133.842,-96.366]]),
  path(8,[[-68.161,-17.13],[-66.176,-4.583],[-64.324,11.621],[-57.259,22.762],[-54.38,30.017]]),
  wait(4,[-22.003,-32.006],[-15.147,-31.241],0),
  wait(4,[-31.58,-16.505],[-25.571,-16.097],.3),
  wait(4,[-38.697,1.943],[-33.879,3.27],.343),
  wait(5,[-16.439,-14.23],[-8.126,-14.39],-.706),
  wait(6,[-70.3,-67.72],[-70.665,-77.161],HALF),
  wait(5,[-71.77,-108.328],[-64.664,-111.993],1.03),
  wait(4,[10.31,-2.093],[14.74,-4.004],.39),
  wait(4,[-53.319,-17.691],[-48.292,-17.9],.073),
  wait(3,[-78.363,-92.567],[-74.757,-92.584],-.07),
  wait(2,[-56.176,-127.827],[-56.351,-132.057],HALF),
 ];
 const traffic=[
  {points:[[-183,152.1],[-139,123.9],[-99.5,98.7],[-63.5,75.6],[-48.2,65.7],[-44.8,57.6],[-31.3,49],[-1.1,29.7],[23.7,14],[40.6,4.7],[56.8,-5.8],[69.1,-13.1],[77.3,-14.5]],count:13,speed:6.9,fleet:['bus','car','car','cab']},
  {points:[[94.9,11.2],[77.8,8.3],[65.2,8.4],[54.8,10.1],[40.4,14.5],[25.9,22.4],[.4,40.4],[-15.7,51.5],[-24.6,58],[-28.2,64],[-40.8,73],[-69.1,92.3],[-86.5,104.2],[-100.3,113.7],[-150.4,145.8],[-168.6,157.5]],count:14,speed:6.451,fleet:['car','bus','cab','car']},
  {points:[[-156.936,-109.03],[-141.693,-74.948],[-132.652,-53.598],[-124.417,-39.581],[-97.454,14.87],[-92.316,25.371],[-86.466,37.654],[-79.54,55.015],[-65.431,75.284]],count:9,speed:5.186,fleet:['cab','car','car','bike']},
  {points:[[-46.686,64.438],[-60.822,50.965],[-81.042,32.562],[-89.525,23.315],[-94.294,13.226],[-121.584,-41.122],[-129.362,-55.041],[-138.592,-76.093],[-155.103,-108.428]],count:10,speed:5.387,fleet:['bike','car','cab','van']},
 ];
 return {views,bounds:[-198,-146,116,136],route,postcard:{name:'Station clock',at:[-9.37,28.45,-25.59],range:118},omit,trees,blocks,blockers,paths,traffic,update};
}
