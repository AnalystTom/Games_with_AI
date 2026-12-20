// Four London shopkeepers. Local metres, pavement at +Z. No dependencies on a
// particular street, sun rig, clock, asset pack or renderer beyond Three.
import * as T from 'three';
const {PI, sin, cos, abs, floor} = Math, TAU = PI*2, sides = [-1,1];
const milk=0xfff1ce, white=0xffffff, brass=0xd69145, coal=0x191822,
  iron=0x313038, oak=0xab6139, walnut=0x643424, silver=0xb9c1be, stone=0xe2cbb2;
const shops = [
  {name:'BOSSMAN’S', paint:0x086355, dark:0x053737, accent:0xf13435, type:0xffdf58, brick:0xb88253,
    height:14.85, strap:'EAST END  •  FAMILY GROCER  •  SINCE 1987',
    left:'SWEETS  •  SNACKS', right:'COLD DRINKS  •  ICE', back:'A LITTLE BIT OF EVERYTHING',
    depts:['PICK & MIX','COLD DRINKS','CRISPS','CHOCOLATE'], prices:['59p','£1','85p','2 / £1','£1.29','75p','99p','£1.50']},
  {name:'NEEDLE DROP', paint:0x462358, dark:0x21162f, accent:0xff5031, type:0xffb49b, brick:0x76504b,
    height:14.35, strap:'INDEPENDENT RECORDS    /    LONDON',
    left:'WE BUY VINYL', right:'NEW  +  USED', back:'VINYL   /   TAPES   /   TURNTABLES',
    depts:['SOUL  /  FUNK','DUB  /  GARAGE','NEW IN','STAFF PICKS'],prices:['£8','£12','£18','£5','£22','£15','£6','£9']},
  {name:'PLATFORM NEWS', paint:0x124686, dark:0x0c274b, accent:0xed3929, type:0xfff5dc, brick:0xbb593d,
    height:16.25, strap:'NEWSPAPERS    •    BOOKS    •    TRAVEL',
    left:'PAPERS & MAGS', right:'MAPS & CARDS', back:'THE CITY IN PRINT   •   FIRST EDITION  05:00',
    depts:['DAILY PAPERS','PERIODICALS','BESTSELLERS','POSTCARDS'],prices:['£2','£1.50','£4','£3','£6.99','90p','£5','£1']},
  {name:'NIGHT OWL', paint:0x155267, dark:0x102c40, accent:0xf98c78, type:0xffdd94, brick:0xe8be96,
    height:15.45, strap:'LATE CAFÉ    ✦    ARTISAN BAKERY',
    left:'FRESHLY BAKED', right:'COFFEE TILL LATE', back:'ESPRESSO   •   SOURDOUGH   •   PASTRIES',
    depts:['BREAD & BUNS','TEA & COFFEE','BAKED TODAY','HOUSE BLEND'],prices:['£2.80','£3','£4.50','£2.20','£2','£3.50','£4','£5']}
];
function dice(seed){ return ()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296; }
const css = n=>'#'+n.toString(16).padStart(6,'0');
const header=[0,0,1024,128], crest=[0,128,256,256], poster=i=>[256+192*i,128,192,256], board=[640,128,384,256],
  strip=i=>[512*(i%2),384+32*floor(i/2),512,32], dept=i=>[256*i,448,256,64],
  cover=i=>[128*(i%8),512+128*floor(i/8),128,i<16?128:192], ticket=i=>[128*(i%8),960,128,64];

// One atlas per shop. Vector artwork at authoring size; only keep the final,
// mipmapped print. The same sleeve can turn up in the bins and in the window.
function printworks(id,compact){
  const S=shops[id], {paint,dark,accent,type}=S, rand=dice(812+id),
    canvas=document.createElement('canvas'), size=compact?768:1024;
  canvas.width=canvas.height=size;
  const g=canvas.getContext('2d',{alpha:false});g.scale(size/1024,size/1024);
  const rect=(x,y,w,h,c)=>{g.fillStyle=css(c);g.fillRect(x,y,w,h)},
    circ=(x,y,r,c)=>{g.fillStyle=css(c);g.beginPath();g.arc(x,y,r,0,TAU);g.fill()},
    ring=(x,y,r,w,c)=>{g.strokeStyle=css(c);g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke()},
    path=(c,...pts)=>{g.fillStyle=css(c);g.beginPath();for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fill()},
    line=(x,y,X,Y,w,c)=>{g.lineWidth=w;g.strokeStyle=css(c);g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()},
    frame=(x,y,w,h,d,c)=>{g.strokeStyle=css(c);g.lineWidth=d;g.strokeRect(x,y,w,h)},
    local=(x,y,fn,a=0)=>{g.save();g.translate(x,y);g.rotate(a);fn();g.restore()},
    cell=([x,y,w,h],c,fn)=>local(x,y,()=>{g.beginPath();g.rect(0,0,w,h);g.clip();rect(0,0,w,h,c);fn(w,h)});
  const bold='900', serif='bold serif', italic='italic 900', heavy='900 "Arial Black",Arial,sans-serif';
  // Stretch to real ink bounds. No late webfont load or dependence on metrics
  // of one particular system's sans/serif fallback.
  function typefit(text,x,y,w,h,c,f=bold,stroke=0){
    g.save();g.font=f.includes('serif')||f.includes('Arial')||f.includes('mono')?f.replace(' ', ' 96px '):f+' 96px Arial,sans-serif';
    g.textAlign='left';g.textBaseline='alphabetic';const a=g.measureText(text);
    g.translate(x,y);g.scale(w/(a.actualBoundingBoxLeft+a.actualBoundingBoxRight||a.width),h/(a.actualBoundingBoxAscent+a.actualBoundingBoxDescent||72));
    if(stroke){g.lineWidth=stroke;g.strokeStyle=css(c);g.lineJoin='round';g.strokeText(text,a.actualBoundingBoxLeft,a.actualBoundingBoxAscent)}
    g.fillStyle=css(c);g.fillText(text,a.actualBoundingBoxLeft,a.actualBoundingBoxAscent);g.restore();
  }
  function star(x,y,r,n,c,q=.54){const p=[];for(let i=0;i<2*n;i++){const a=PI*i/n,s=i%2?r*q:r;p.push(x+cos(a)*s,y+sin(a)*s)}path(c,...p)}
  function disc(x,y,r){
    circ(x,y,r,0x100e1a);for(let i=4;i<11;i++)ring(x,y,r*i/11,1,0x41354b);
    local(x,y,()=>{for(let a of [0,PI])local(0,0,()=>{path(0x645978,0,0,r*.56,-r*.76,r*.76,-r*.56);line(0,0,r*.83,-r*.48,1,milk)},a)});
    circ(x,y,r*.345,accent);ring(x,y,r*.265,1,milk);circ(x,y,r*.07,milk);
  }
  function owl(x,y,r){local(x,y,()=>{
    g.scale(r/100,r/100);circ(0,-3,92,type);circ(25,-31,78,dark);
    for(let [a,b,s] of [[49,-63,12],[16,-80,5],[75,-20,6],[-10,-54,8]])star(a,b,s,4,milk,.27);
    path(accent,-59,-49,0,-15,59,-49,47,44,0,77,-47,44);circ(0,33,45,accent);
    for(let k of sides){circ(26*k,0,29,milk);circ(27*k,0,18,dark);circ(21*k,-6,5,white);
      path(dark,k*42,20,k*62,15,k*43,64,k*26,70)}
    path(type,-10,20,10,20,0,35);for(let i=-1;i<=1;i++)path(type,i*15-6,45,i*15+6,45,i*15,54);
    rect(-69,75,138,4,type);
  })}
  function transport(x,y,r){local(x,y,()=>{
    g.scale(r/100,r/100);circ(0,0,98,milk);circ(0,0,91,accent);
    path(white,-70,-34,3,-34,-24,-57,7,-57,49,-22,7,13,-24,13,3,-10,-70,-10);
    path(white,70,34,-3,34,24,57,-7,57,-49,22,-7,-13,24,-13,-3,10,70,10);
  })}
  function grocer(x,y,r){star(x,y,r,18,type,.86);circ(x,y,.76*r,accent);ring(x,y,.7*r,r*.026,milk);
    typefit('24h',x-r*.596,y-r*.31,r*1.19,r*.58,white,italic,3);typefit('OPEN',x-r*.32,y+r*.35,r*.64,r*.14,type)}
  function logo(x,y,r){[grocer,disc,transport,owl][id](x,y,r)}
  cell(header,id===0?paint:dark,()=>{
    if(id===0){
      for(let k of [7,114]){rect(0,k,1024,7,type);rect(0,k+2,1024,3,accent)}
      for(let k of [82,942])grocer(k,64,61);
      typefit(S.name,169,29,698,80,dark,italic,11);typefit(S.name,166,25,698,80,accent,italic,8);typefit(S.name,162,21,698,80,milk,italic,4);
    }else if(id===1){
      for(let i=0;i<7;i++){const c=[accent,0xff8550,type,0xfa5595,0x994ba2,paint,0x341d45][i];
        path(c,0,7+i*16,100,7+i*16,144,21+i*16,0,21+i*16);path(c,858+i*21,121,920+i*21,7,937+i*21,7,875+i*21,121)}
      disc(110,64,61);typefit(S.name,194,32,644,79,accent,heavy,5);typefit(S.name,190,25,644,79,milk,heavy,5);
    }else if(id===2){
      rect(0,0,1024,114,paint);rect(0,110,1024,4,white);rect(0,114,1024,14,accent);
      transport(70,55,47);typefit(S.name,147,23,748,68,white,bold,1);
      path(white,918,48,967,48,949,30,961,18,999,56,961,94,949,82,967,64,918,64);
    }else{
      frame(8,7,1008,114,2,brass);frame(13,12,998,104,1,type);
      for(let k of sides)for(let i=0;i<4;i++){const x=512+k*(324+i*41);star(x,64,i%2?11:19,4,type,.2);line(x,31,x+k*20,31,2,brass);line(x,97,x+k*20,97,2,brass)}
      typefit('NIGHT',212,32,240,66,type,serif);typefit('OWL',580,32,214,66,type,serif);owl(516,64,55);
    }
  });
  cell(crest,id===1?accent:dark,()=>{logo(128,128,120);if(id===1)typefit('ND',101,117,54,22,milk,heavy)});
  for(let i=0;i<4;i++)cell(strip(i),id===2?paint:dark,()=>{
    let s=[S.strap,S.back,S.left,S.right][i];
    if(i<2)typefit(s,28,5,456,22,id===3?type:milk,id===3?serif:bold);
    else{
      for(let j of [26,486])star(j,16,11,id===3?4:6,id===1?accent:type);
      typefit(s,64,5,384,22,id===3?type:milk,id===3?serif:bold);
    }
  });
  for(let i=0;i<4;i++)cell(dept(i),id===1?accent:paint,()=>{
    rect(0,54,256,6,id===2?accent:type);typefit(S.depts[i],16,12,224,32,milk,id===3?serif:bold);
  });
  for(let i=0;i<8;i++)cell(ticket(i),id===0?type:milk,()=>{
    frame(5,5,118,54,3,id===0?accent:paint);typefit(S.prices[i],19,14,90,36,id===0?accent:dark);
  });
  const colours=[0xef473a,0xffb322,0x54c2b1,0x3e68b5,0xe96e9e,0x652a9a,0x9ec547,0xf16c27];
  function panorama(y,w,h,sky,building){
    rect(0,y,w,h,sky);circ(w*.72,y+h*.36,h*.29,type);
    for(let x=0;x<w;x+=8){let a=(.13+rand()*.31)*h;rect(x,y+h-a,9,a,building);rect(x+3,y+h-a+3,2,3,milk)}
    for(let x of [.24*w,.6*w]){rect(x-6,y+.31*h,12,h*.69,building);path(building,x-7,y+.31*h,x,y+.08*h,x+7,y+.31*h);circ(x,y+.42*h,4,milk)}
    rect(.18*w,y+.53*h,.48*w,4,building);rect(0,y+h-7,w,7,paint);rect(w*.67,y+h-17,w*.27,12,accent);
    for(let j=0;j<4;j++)rect(w*.69+j*7,y+h-15,4,3,white);
  }
  function sleeve(i,w,h){
    const a=colours[i%8],b=colours[(i+3)%8],c=i%3?milk:coal;
    rect(0,0,w,h,i%3===2?coal:a);
    if(i%6===0){for(let j=0;j<9;j++)circ(37+i*2,83,92-j*10,[a,milk,b,coal][j%4])}
    if(i%6===1){for(let j=0;j<15;j++){let x=4+j*9;line(x,65-29*sin(j*.48),x,96+27*cos(j*.48),7,j%3?b:c)}}
    if(i%6===2){circ(64,61,44,a);for(let j=0;j<12;j++){let y=62+j*6;rect(0,y,w,2+j*.23,coal)}path(b,0,83,30,55,78,104,129,58,128,h,0,h)}
    if(i%6===3){for(let j=0;j<3;j++){const x=25+j*39;circ(x,60,14,c);path(c,x-15,h,x,70,x+17,h);rect(x-14,56,28,5,a)}}
    if(i%6===4){for(let j=0;j<20;j++)local(64,69,()=>rect(-3,-64,6,56,j%2?b:c),j*PI/10);circ(64,69,26,coal);star(64,69,19,5,milk)}
    if(i%6===5){for(let j=0;j<6;j++)path(j%2?a:b,0,j*18+19,128,10+j*12,128,j*21+36,0,44+j*18);circ(76,75,35,coal);circ(76,75,12,milk)}
    let s=['ORBIT','HEAVY AIR','SUNSET 99','THE TRIO','LUMEN','ECHO','SIDE B','SOUTH','NOVA','RUSH','FADE OUT','STEREO','PLANETS','LUSH','MILE END','BLUE CUT'][i%16];
    typefit(s,9,10,109,18,coal,heavy);typefit(s,8,8,109,18,milk,heavy);rect(6,h-16,72,12,coal);typefit('LONDON STEREO',9,h-14,66,7,milk);
  }
  function paper(i,w,h){
    if(i<6){
      rect(0,0,w,h,0xf5f0db);rect(4,5,120,23,i%2?accent:dark);
      typefit(['The Post','DAILY SUN','City News','SPORT','Gazette','METRO'][i],8,8,112,16,white,i%2?heavy:serif);
      typefit(['LONDON CALLING','CUP GLORY!','ON THE MOVE','FINAL WHISTLE','BIG FREEZE','LATE EXTRA'][i],7,34,114,17,coal,heavy);
      panorama(55,83,50,colours[i],dark);for(let k=0;k<19;k++)rect(86,55+3.4*k,35-rand()*5,1.7,iron);
      for(let k=0;k<4;k++)rect(5,108+k*4,75,2,iron);return;
    }
    if(i<16){panorama(0,w,h,colours[i%8],dark);typefit(['LONDON','SOHO','POST CARD','Paddington','THAMES'][i%5],7,10,114,19,milk,serif);return}
    const c=colours[i%8];rect(0,0,w,h,c);circ(64,90,58,milk);
    if(i%2){panorama(44,w,98,milk,dark)}else{circ(65,80,28,paint);path(dark,11,159,55,92,75,92,113,159);rect(41,75,48,7,accent)}
    typefit(['STUDIO','FASHION','MATCH','Time Off','Music','TRAVEL','FOCUS','Rail'][i%8],7,9,114,29,white,i%2?serif:heavy);
    rect(0,148,w,44,coal);typefit('THE CITY ISSUE',6,153,104,13,milk);for(let j=0;j<3;j++)rect(8,172+j*4,62-j*6,2,milk);
    rect(96,168,24,18,white);for(let j=0;j<9;j++)rect(98+j*2,170,1,14,dark);
  }
  for(let i=0;i<24;i++){
    if(id===3&&i>0&&i<16)continue;
    cell(id===3&&i===0?[0,512,512,256]:cover(i),colours[i%8],(w,h)=>{
    if(id===1){if(i>=16){sleeve(i,w,128);rect(0,128,128,64,coal);typefit('LIVE',10,140,108,37,milk,heavy)}else sleeve(i,w,h);return}
    if(id===2){paper(i,w,h);return}
    const a=colours[i%8],b=colours[(i+3)%8];
    if(id===3){
      // Eight square tiles form one panoramic wall painting in the
      // seating nook. Late moon, Thames, neon signs and riverside rooftops.
      if(i===0){
        g.save();g.beginPath();g.rect(0,0,512,256);g.clip();
        const sky=g.createLinearGradient(0,0,0,256);sky.addColorStop(0,'#101632');sky.addColorStop(.56,'#90425f');sky.addColorStop(1,'#ec7d50');
        g.fillStyle=sky;g.fillRect(0,0,512,256);
        for(let j=0;j<85;j++)star(rand()*512,rand()*116,1+rand()*3,4,type,.2);
        circ(351,78,47,type);circ(365,65,41,0x874059);
        for(let l=0;l<2;l++){
          let c=l?dark:0x52375b;
          for(let x=0;x<512;){
            const w=8+floor(rand()*28),y=82+rand()*65+26*l;
            rect(x,y,w,186-y,c);rect(x+4,y-8,4,11,c);
            for(let u=4;u<w-4;u+=5)for(let v=y+5;v<170;v+=8)if(rand()>.53)rect(x+u,v,2,4,type);
            x+=w;
          }
        }
        ring(137,108,61,3,accent);ring(137,108,57,1,type);
        for(let j=0;j<24;j++){
          const x=137+61*cos(j*PI/12),y=108+61*sin(j*PI/12);line(137,108,x,y,1,dark);circ(x,y,3.2,milk);
        }
        for(let k of sides)line(137,108,137+k*27,183,6,dark);
        rect(239,61,31,123,coal);path(coal,233,62,254,10,276,62);circ(254,78,13,type);line(254,78,254,69,2,dark);line(254,78,261,82,2,dark);
        rect(0,181,512,75,paint);
        for(let j=0;j<300;j++){const x=rand()*512,y=rand()*67;rect(x,184+y,rand()*31,1+rand()*1.6,abs(x-246)<21||abs(x-338)<19?0xf9b964:j%3?0x314364:accent)}
        rect(0,166,512,9,dark);for(let j=0;j<8;j++)rect(j*77-6,167,10,33,dark);
        for(let j=0;j<31;j++)circ(j*17,165,1.4,type);
        rect(389,149,42,17,0xd2363a);for(let j=0;j<6;j++)for(let v of [152,158])rect(393+j*6,v,4,3,type);
        g.restore();return;
      }
      rect(0,0,w,h,[dark,0xb55b40,0xe3b36f,paint][i%4]);frame(9,10,110,h-20,2,type);owl(64,h*.36,34);
      typefit(['EARL GREY','CHAI','MATCHA','CACAO','JAVA','DECAF','ASSAM','HOUSE'][i%8],15,h*.64,98,16,milk,serif);
      typefit('NIGHT OWL',30,h*.81,68,8,type);return;
    }
    rect(0,0,w,h,a);path(b,0,h*.27,128,h*.1,128,h*.56,0,h*.7);star(64,h*.413,67,9,milk,.6);
    local(64,h*.4,()=>{let label=['POP!','FIZZ','MINTS','COLA','BERRY','ZING','LIME','CHIPS'][i%8];typefit(label,-55,-19,110,41,coal,italic,4);typefit(label,-56,-22,110,41,a,italic,3)},-.16);
    for(let j=0;j<7;j++){let x=17+rand()*95,y=h*(.65+rand()*.22);circ(x,y,9+j,b);circ(x-3,y-4,4,type)}
    rect(10,h-20,108,13,dark);typefit(i<8?'FRUIT CHEWS':i<16?'SPARKLING':'FAMILY BAG',18,h-18,92,8,milk);
    });
  }
  for(let i=0;i<2;i++)cell(poster(i),i?accent:paint,()=>{
    if(id===0){
      rect(0,0,192,256,i?0x32b5c3:accent);star(96,123,116,16,type,.78);
      typefit(i?'ICE COLD':'MIX & MATCH',14,13,164,26,white,italic,3);
      circ(96,122,73,i?paint:accent);typefit(i?'99p':'2 for',41,76,110,42,milk,heavy);typefit(i?'ONLY':'£1',51,129,90,43,type,heavy);
      typefit(i?'DRINKS':'SWEETS',19,211,154,32,white,italic,4);
    }else if(id===1){
      if(i){disc(82,100,117);typefit('VINYL',12,22,168,50,milk,heavy);typefit('FAIR',13,151,166,56,milk,heavy);typefit('EVERY SUNDAY',15,222,161,20,coal)}
      else {for(let j=0;j<10;j++)ring(147,141,12+j*12,7,j%2?accent:type);rect(0,0,192,75,dark);typefit('IN STORE',9,11,174,24,milk);typefit('SESSIONS',9,41,174,24,accent);rect(0,201,192,55,dark);typefit('FRI   19:00',11,213,170,31,milk)}
    }else if(id===2){
      if(i){panorama(0,192,256,0x48aece,dark);rect(0,0,192,52,dark);typefit('LONDON',11,11,170,33,milk,serif);typefit('BY RAIL',44,61,102,15,dark)}
      else{rect(0,0,192,256,milk);rect(6,6,180,42,accent);typefit('EVENING POST',12,12,168,30,white,serif);
        ['CITY','WAKES','TO SNOW'].forEach((a,j)=>typefit(a,13,61+53*j,166,45,coal,heavy));typefit('FINAL EDITION',19,224,154,18,coal)}
    }else{
      rect(0,0,192,256,i?0xb55040:dark);frame(7,7,178,242,2,type);owl(96,114,66);
      typefit(i?'BAKED':'OPEN',24,19,144,28,type,serif);typefit(i?'AT DAWN':'TILL 2 AM',21,192,150,29,milk,serif);typefit('N I G H T   O W L',44,231,104,9,type);
    }
  });
  cell(board,id===0?paint:id===3?0x243033:coal,()=>{
    frame(5,5,374,246,3,id===2?silver:type);
    let title=['TODAY’S OFFERS','ON THE DECKS','Departures','Café menu'][id];
    typefit(title,24,18,id===2?195:265,35,id===2?white:type,id===3?serif:heavy);
    if(id===2)typefit('Plat',297,26,56,23,white);else logo(334,38,27);
    const rows=[['Fruit chews     2 for £1','Crisps         85p','Cola          99p','Milk          £1.50','Chocolate       £1.20'],['01   Orbit        4:18','02   The Trio     3:40','03   Sunset 99    6:55','04   Rush         3:05','05   Nova         4:12'],['17:18   York         3','17:23   Brighton     6','17:31   Cambridge    2','17:36   Edinburgh    1','17:42   Leeds        4'],['Flat white       £3.20','Espresso         £2.40','Hot chocolate    £3.80','Cinnamon bun     £3.00','Almond twist     £3.50']][id];
    rows.forEach((r,j)=>{let y=74+j*35;rect(18,y-8,348,1,id===2?iron:brass);typefit(r,23,y,334,19,id===2?0xffb229:milk,'bold monospace')});
  });
  const tex=new T.CanvasTexture(canvas);tex.name=S.name+' • signwriting';tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=compact?1:4;
  return tex;
}

// Surface codes travel with the vertices, so shelves, lamps, paper, chrome
// and the shop floor can share a single indexed draw. Normals and pigment
// are packed bytes, atlas UVs are normalised shorts.
const ENAMEL=0, WOOD=1, SHINY=2, PRINT=3, BULB=4, SIGN=5, BRICK=6, TRIM=7,
  WINDOW=8, FLOOR=9, GLASS=10, CEILING=11, CLOTH=12, LIT=13, RAIL=14, PLASTER=15;
const vertexShader=`
attribute vec4 pigment;
varying vec3 P,N,V,C;
varying vec2 st;
flat varying int kind;
void main(){
  P=position;N=normal;st=uv;kind=int(pigment.w*255.+.5);C=pigment.rgb*pigment.rgb;
  vec4 w=modelMatrix*vec4(position,1.);
  V=(cameraPosition-w.xyz)*mat3(modelMatrix);
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const fragmentShader=`
uniform sampler2D sheet;
uniform float night,heat,style;
uniform vec3 paint,accent;
varying vec3 P,N,V,C;
varying vec2 st;
flat varying int kind;
float sat(float a){return clamp(a,0.,1.);}
float hash(vec2 p){vec3 f=fract(p.xyx*vec3(.1031,.103,.0973));f+=dot(f,f.yzx+33.33);return fract((f.x+f.y)*f.z);}
float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
float pool(vec2 d){return exp(-dot(d,d));}
float band(float d,float w){return 1.-smoothstep(w*.18,w,abs(d));}
float lamps(vec2 p,float blur){
  vec2 q=abs(vec2(abs(p.x)-2.76,mod(p.y+8.4,2.6)-1.3));
  vec2 span=(style==0.||style==2.)?vec2(.071,.69):vec2(.112,.112);
  return pool(max(q-span,0.)/blur)*float(abs(p.y+4.5)<3.86);
}
void main(){
  vec3 n=gl_FrontFacing?N:-N,v=normalize(V),r=reflect(-v,n);
  float edge=pow(1.-sat(dot(v,n)),4.);
  vec3 c=C;float alpha=1.;
  vec2 wall=vec2(abs(n.z)>.5?P.x:P.z,P.y);
  float ax=abs(P.x);
  vec3 warm=vec3(1.,.665,.342),strip=style==2.?vec3(.87,.94,1.):style==0.?vec3(1.,.89,.68):warm;
  vec3 outside=mix(vec3(1.,.944,.88),vec3(.119,.156,.255),night);
  float wash=heat*pool((P.xz-vec2(0,-7.72))*vec2(.286,.29));
  #ifdef PANE
    vec2 q=vec2(abs(n.x)>.7?r.z:r.x,r.y)/max(.38,abs(dot(r,n)));
    vec2 street=q+.14*wall;
    float lintel=band(street.y-.3,.042)+band(street.y-.65,.024);
    float bar=band(fract(street.x*3.4)-.5,.081)*band(street.y-.48,.26);
    float glare=smoothstep(.4,1.,r.y)+.42*band(street.x+street.y*.32-.5,.16);
    float barLight=lamps(P.xz+r.xz*((3.13-P.y)/max(.08,r.y)),.14)*smoothstep(.05,.5,r.y);
    c=vec3(.077,.17,.22)+vec3(.45,.59,.81)*glare*(1.-.74*night)+strip*barLight+warm*(bar+lintel)*.41;
    alpha=.072+.36*edge+.12*glare+.16*barLight+.082*(bar+lintel);
  #else
  if(kind==3||kind==5)c*=texture2D(sheet,st).rgb;
  if(kind==6||kind==15){
    vec2 u=wall*vec2(4.24,12.55);u.x+=.5*mod(floor(u.y),2.);
    float grit=hash(floor(wall*187.));
    vec2 q=(.5-abs(fract(u)-.5))*vec2(3.,1.);
    float mortar=smoothstep(.003,.089,min(q.x,q.y)+.049*grit);
    vec3 stock=mix(vec3(.45,.356,.273),c*(.64+.68*hash(floor(u))),mortar);
    if(kind==6)c=mix(stock,c,smoothstep(9.,44.,length(V)));
    c*=.55+.16*noise(wall*2.)+.16*noise(wall*vec2(7.,1.3))+.17*grit;
    c*=outside*(.57+.23*n.z-.14*n.x+.18*n.y);
    c+=warm*.13*exp(-abs(P.y-5.)*3.)*max(0.,n.z);
  }else if(kind==7||kind==12){
    float grime=noise((wall+P.xz*.282)*vec2(28.,7.));
    c*=(.84+grime*.23)*outside*(.64+.25*n.z-.14*n.x+.34*n.y);
    float shop=band(P.y-3.33,2.26)*smoothstep(-.41,.12,P.z);
    c+=shop*(.36*c+.042)*warm*(.57+.4*night);
    if(kind==12)c+=.27*C;
  }else if(kind==8||kind==13){
    vec2 q=r.xy/max(abs(r.z),.35)+wall*.069;
    float reflection=smoothstep(.13,.73,q.y+.7)+.28*band(fract(q.x*3.)-.5,.07);
    float blind=band(fract(P.y*12.)-.5,.4);
    c=mix(c,vec3(.12,.236,.35),.51*reflection)*outside;
    if(kind==13)c+=C*warm*(.091+night*.91)*(.63+.26*blind+.13*cos(P.x*17.));
    c*=.66+.34*smoothstep(.0,.13,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
  }else if(kind==9){
    // Broken virtual images of the pendants, checkout and doorway on the polish.
    vec2 p=P.xz;float grain=noise(p*49.);vec2 u=p/.61;
    if(style==1.){u=p*vec2(3.9,.64);u.y+=hash(vec2(floor(u.x),1.));grain=noise(p*vec2(94.,3.));}
    if(style==3.)u=vec2(p.x+p.y,p.x-p.y)*2.51;
    vec2 f=.5-abs(fract(u)-.5);
    float seam=smoothstep(.002,.022,min(f.x,f.y));
    float check=mod(floor(u.x)+floor(u.y),2.);
    if(style==0.)c=mix(c,paint*1.6,.26*check);
    if(style==2.)c=mix(c,vec3(.057,.089,.115),.61*check);
    if(style==3.)c=mix(c,paint,.83*check);
    c*=.61+.15*hash(floor(u))+.29*grain;
    c*=mix(vec3(.83,.78,.73),strip,style==1.?.66:.36);
    c*=.36+.68*lamps(p,1.52)+.29*pool((p+vec2(0.,7.))*vec2(.44,.83));
    c+=C*pool(p*vec2(.42,.62))*(1.-night)*.37;
    vec2 image=p+r.xz*(3.02/max(.06,r.y))+.10*(grain-.5);
    float glint=lamps(image,.24)+.28*lamps(image,.6);
    float t=(-6.47-p.y)/min(-.01,r.z),y=t*r.y+.076*(grain-.5);
    float counter=float(t>0.&&r.z<0.)*smoothstep(-5.8,-5.4,-abs(p.x+t*r.x))*(1.-smoothstep(.91,1.21,y));
    float polish=.29+.33*edge;
    c=mix(c,paint+vec3(.013,.009,.004),counter*polish);
    c+=strip*polish*(glint*(1.-counter)+counter*.68*band(y-.87,.18));
    // Reflect the actual fascia over the counter. Distort the print along
    // the grout and blur it into vertical streaks, not a second readable sign.
    float back=(-9.5-p.y)/min(-.01,r.z);
    vec2 signHit=vec2(p.x+back*r.x,back*r.y-2.89);
    signHit+=(grain-.5)*vec2(.19,.39);
    float mask=band(signHit.x,3.32)*band(signHit.y,.87)*(1.-counter)*float(r.z<0.&&back>0.);
    if(mask>.001){
      vec2 uv=clamp(signHit/vec2(5.32,.98),vec2(-.47),vec2(.47));
      vec3 ink=textureLod(sheet,vec2(.5+uv.x,.9375+.125*uv.y),4.8).rgb;
      c+=polish*.87*mask*ink;
    }
    float rack=(2.59-sign(r.x)*p.x)/max(.01,abs(r.x));
    float aisle=smoothstep(-.1,.35,rack)*band(p.y+r.z*rack+3.94,1.92);
    c+=aisle*polish*band(rack*r.y-.59+grain*.11,.29)*(.41*accent+.137);
    c+=vec3(1.,.022,.008)*heat*(.48*counter*band(y-.82,.3)+.24*pool((p+vec2(0.,5.7))*vec2(.38,.55)));
    float side=smoothstep(2.14,2.92,ax)*smoothstep(-.41,.3,min(p.y+5.72,-2.14-p.y));
    if(style==3.&&p.x>0.)side*=.22+.78*pool(vec2((p.x-3.81)*1.6,mod(p.y+4.35,.95)*1.7-.81));
    c*=(.53+.47*seam)*(.25+.75*smoothstep(-.09,.72,abs(p.y+7.)-.52))*(1.-.56*side);
  }else if(kind==4||kind==5||kind==14){
    c*=kind==4?2.35:kind==5?1.13:.88;
    if(kind==14)c=mix(c,vec3(3.3,.032,.009),heat);
    if(kind==5)c*=.94+.13*sin(st.x*18.);
  }else if(kind==11){
    vec2 f=abs(fract(P.xz*1.63)-.5);
    c*=.13+.08*step(max(f.x,f.y),.484)+lamps(P.xz,.59)*1.21;
    c*=strip;c+=.12*accent*band(ax-5.3,.86);
  }else{
    float key=.492+.19*n.z+.331*n.y+.118*abs(n.x)+.172*cos(P.z*2.42-1.6);
    key*=.57+.43*smoothstep(.0,1.25,P.y);
    key+=.58*lamps(P.xz,.94)+.24*pool((P.xz+vec2(0,7.))*vec2(.33,.87));
    key+=.42*smoothstep(4.3,5.76,ax)*band(P.y-1.74,1.72);
    key+=.29*band(P.z+9.4,.74);
    vec3 light=mix(vec3(1.08,.86,.66),strip,.34)*key+vec3(.071,.072,.083);
    light+=mix(vec3(.555,.617,.71),vec3(.22,.12,.08),night)*smoothstep(-1.6,.11,P.z);
    if(style==1.)light+=vec3(.27,.054,.43)*smoothstep(1.88,3.46,P.y);
    if(style==0.&&P.x>3.85)light=mix(light,vec3(.62,.99,1.22),band(P.z+4.,2.75)*.78);
    if(kind==1){
      vec2 w=vec2(P.x+P.z,P.y+P.z*.49);
      float grain=noise(w*vec2(4.,68.)+noise(w*6.)*2.);
      c*=.67+.42*grain+.092*hash(floor(w*353.));
    }
    // Narrow bands of contact shade beneath counter lips and wall joinery.
    light*=1.-.46*band(P.z+6.533,.099)*band(P.y-.891,.097);
    light*=1.-.31*smoothstep(5.44,5.81,ax)*smoothstep(2.62,3.26,P.y);
    light*=1.-.23*band(P.z+9.712,.316)*band(P.y-2.01,.36);
    c*=light;
    if(kind==2||kind==3){
      float spec=pow(max(0.,dot(r,normalize(vec3(-.37,.71,.59)))),34.);
      float glint=lamps(P.xz+r.xz*((3.09-P.y)/max(.08,r.y)),.13)*smoothstep(.07,.46,r.y);
      c+=(kind==3?.36:1.)*strip*(.19*spec+.067*edge+.26*glint);
    }
  }
  if(wash>.0001){c.gb*=1.-wash*.57;c+=vec3(1.,.038,.007)*wash*(.122+.76*c.r+.33*band(P.y-2.92,.7));}
  #endif
  gl_FragColor=vec4(c,alpha);
  #include <colorspace_fragment>
}`;

class Batch {
  constructor(){this.p=[];this.n=[];this.c=[];this.uv=[];this.i=[]}
  quad(a,b,c,d,col,k=ENAMEL,cell){
    const j=this.p.length/3;
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
    const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u,s=127/(Math.hypot(X,Y,Z)||1);
    const [l,t,W,H]=cell||[0,0,1024,1024],edge=cell?1.65:0;
    const left=(l+edge)*63.999,right=(l+W-edge)*63.999,top=(1024-t-edge)*63.999,bot=(1024-t-H+edge)*63.999;
    this.p.push(...a,...b,...c);this.uv.push(left,bot,right,bot,right,top);this.i.push(j,j+1,j+2);
    if(d){this.p.push(...d);this.uv.push(left,top);this.i.push(j,j+2,j+3)}
    for(let i=0;i<(d?4:3);i++){
      this.n.push(Math.round(X*s),Math.round(Y*s),Math.round(Z*s));this.c.push(col>>16,(col>>8)&255,col&255,k);
    }
  }
  build(root,material,name){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));geo.setAttribute('normal',new T.Int8BufferAttribute(this.n,3,true));
    geo.setAttribute('pigment',new T.Uint8BufferAttribute(this.c,4,true));geo.setAttribute('uv',new T.Uint16BufferAttribute(this.uv,2,true));
    geo.setIndex(this.i);geo.computeBoundingSphere();const mesh=new T.Mesh(geo,material);mesh.name=name;root.add(mesh);return mesh;
  }
}
// Fit-out bench: reorient an assembly to face the street, an aisle or a wall.
function bench(m,x=0,z=0,a=0){
  const c=cos(a),s=sin(a),p=(u,y,v)=>[x+c*u+s*v,y,z-s*u+c*v];
  function at(u,v,turn=0){return bench(m,x+c*u+s*v,z-s*u+c*v,a+turn)}
  function face(u,y,v,w,h,col,k,cell,lean=0){
    const l=u-w/2,r=u+w/2,b=y-h/2,t=y+h/2;
    m.quad(p(l,b,v),p(r,b,v),p(r,t,v-lean),p(l,t,v-lean),col,k,cell);
  }
  function flat(u,y,v,w,d,col,k,cell){
    const l=u-w/2,r=u+w/2,b=v-d/2,t=v+d/2;
    m.quad(p(l,y,t),p(r,y,t),p(r,y,b),p(l,y,b),col,k,cell);
  }
  function box(u,y,v,w,h,d,col,k){
    const l=u-w/2,r=u+w/2,b=y-h/2,t=y+h/2,f=v+d/2,j=v-d/2;
    const A=p(l,b,f),B=p(r,b,f),C=p(r,b,j),D=p(l,b,j),E=p(l,t,f),F=p(r,t,f),G=p(r,t,j),H=p(l,t,j);
    m.quad(A,B,F,E,col,k);m.quad(B,C,G,F,col,k);m.quad(C,D,H,G,col,k);m.quad(D,A,E,H,col,k);
    m.quad(E,F,G,H,col,k);m.quad(D,C,B,A,col,k);
  }
  function print(u,y,v,w,h,cell,lit=false,lean=0){face(u,y,v,w,h,white,lit?SIGN:PRINT,cell,lean)}
  function disc(u,y,v,r,col,k,n=20){
    const pt=i=>p(u+r*cos(TAU*i/n),y+r*sin(TAU*i/n),v),o=p(u,y,v);
    for(let i=0;i<n;i++)m.quad(o,pt(i),pt(i+1),null,col,k);
  }
  // A turned section, radii bottom and top. No hidden bases on stock.
  function turn(u,y,v,h,r,R,col,k=SHINY,n=10,cap=true){
    const b=i=>p(u+r*cos(TAU*i/n),y,v-r*sin(TAU*i/n)),t=i=>p(u+R*cos(TAU*i/n),y+h,v-R*sin(TAU*i/n));
    const centre=p(u,y+h,v);
    for(let i=0;i<n;i++){
      m.quad(b(i),b(i+1),t(i+1),t(i),col,k);if(cap)m.quad(centre,t(i),t(i+1),null,col,k);
    }
  }
  function beam(x1,y1,x2,y2,v,w,col,k){
    const f=.5*w/Math.hypot(x2-x1,y2-y1),dx=(y2-y1)*f,dy=(x1-x2)*f;
    m.quad(p(x1+dx,y1+dy,v),p(x2+dx,y2+dy,v),p(x2-dx,y2-dy,v),p(x1-dx,y1-dy,v),col,k);
  }
  return {m,p,at,box,face,flat,print,disc,turn,beam};
}

// The rooms above the shop: stock-brick timber sashes, a former warehouse,
// red terracotta with arched heads, and an iron-balconied stucco terrace.
function terrace(b,S,id,rand){
  const {box,face,turn,beam,disc}=b,{height:H,brick}=S, base=3.61;
  const sill=[stone,0xb79887,0xf0d4ad,0xffe4be][id], sash=[milk,iron,0x432421,0x395057][id];
  box(0,(base+H)/2,-5,11.996,H-base,9.996,brick,id===3?PLASTER:BRICK);
  box(0,H+.04,-5,11.98,.08,9.99,iron,TRIM);
  const floors=id===1?2:3, count=[3,3,4,4][id], span=11.44/count, pitch=(H-5.35)/floors;
  for(let f=0;f<floors;f++){
    const y=5.22+pitch*(f+.5),w=span*[.49,.79,.6,.55][id],h=pitch*(id===1?.68:.655)*(f===2?.91:1);
    if(id===2||id===3||id===1&&f===1){
      box(0,y-pitch*.5+.06,.07,11.98,.13,.19,sill,TRIM);
      face(0,y-pitch*.5-.04,.014,11.98,.07,walnut,TRIM);
    }
    for(let j=0;j<count;j++){
      const x=span*(.5+j-count/2),top=y+h/2,foot=y-h/2,lit=rand()>.63;
      face(x,y,.006,w+.24,h+.27,0x422e2b,TRIM);
      face(x,y,.026,w,h,lit?0xf5b866:rand()>.5?0x20334c:0x132132,lit?LIT:WINDOW);
      if(id!==1){
        const drop=rand()*.59+.038;
        face(x,top-h*drop/2,.04,w,h*drop,lit?0xefa454:0x846652,TRIM);
        for(let k of sides)face(x+k*w*.41,y,.044,w*.14,h,lit?0xcc8747:0x594744,TRIM);
      }
      for(let k of sides){
        box(x+k*(w*.5+.036),y,.072,.094,h+.09,.108,sash,TRIM);
        box(x,y+k*h*.5,.083,w+.11,.094,.108,sash,TRIM);
        if(id>=2)box(x+k*(w*.5+.127),y,.061,.09,h+.22,.128,sill,TRIM);
      }
      let columns=id===1?6:id===0?3:2,rows=id===1?4:2;
      for(let l=1;l<columns;l++)face(x-w/2+w*l/columns,y,.069,id===1?.04:.033,h,sash,TRIM);
      for(let l=1;l<rows;l++)box(x,foot+h*l/rows,.085,w,.065,.052,sash,TRIM);
      box(x,foot-.112,.116,w+.43,.142,.296,sill,TRIM);
      face(x,foot-.225,.01,w+.44,.091,0x583429,TRIM);
      if(id===2){
        // Segmental voussoirs and a projecting keystone.
        for(let l=0;l<13;l++){
          const t=(l-6)/6,X=x+t*(w/2+.13),Y=top+.2+.234*(1-t*t);
          beam(X-.026*t,Y-.114,X+.026*t,Y+.111,.121,(w+.25)/13,l===6?sill:l%2?0xa3492c:0xd87547,TRIM);
          beam(X-.036*t,Y-.162,X-.026*t,Y-.118,.124,(w+.31)/13,sill,TRIM);
        }
        box(x,top+.45,.109,.225,.343,.18,sill,TRIM);disc(x,top+.45,.208,.069,brick,TRIM,10);
      }else{
        box(x,top+.139,.068,w+.33,.178,.156,id===0?0x8e4834:sill,TRIM);
        if(id===0)for(let l=-4;l<=4;l++)beam(x+l*.23,top+.052,x+l*.24,top+.227,.15,.017,stone,TRIM);
        if(id===3){
          box(x,top+.25,.14,w+.47,.082,.31,sill,TRIM);
          for(let k of sides)box(x+k*(w*.5+.031),top+.096,.14,.159,.26,.182,sill,TRIM);
        }
      }
      if((id===3&&f===0)||(id===0&&f===0&&j===1)){
        const width=w+.55;box(x,foot-.13,.39,width,.14,.81,id===3?sill:iron,TRIM);
        for(let v of [.05,.61,.76])box(x,foot+v,.762,width,.047,.048,iron,TRIM);
        for(let l=-6;l<=6;l++)box(x+width*l/12,foot+.35,.762,.026,.85,.026,iron,TRIM);
        for(let k of sides){box(x+k*width*.5,foot+.76,.38,.05,.052,.75,iron,TRIM);
          for(let l=0;l<3;l++)box(x+k*width*.5,foot+.35,.22+.18*l,.03,.85,.03,iron,TRIM)}
        box(x+.18,foot+.063,.43,.72,.243,.29,0xa0482e,TRIM);
        for(let i=0;i<10;i++)disc(x+rand()*.77-.2,foot+rand()*.24+.21,.49+i*.004,.093,i%2?0x406637:0x214837,TRIM,6);
      }
    }
  }
  for(let k of sides){
    const x=k*5.75;
    if(id===3)for(let i=0;i<20;i++)box(x,5.4+i*.5,.035,i%2?.48:.32,.44,.098,sill,TRIM);
    if(id===1||id===2){
      box(x,(5+H)/2,.11,.42,H-5,.24,brick,BRICK);
      if(id===1)box(x*.33,(5+H)/2,.106,.38,H-5,.236,brick,BRICK);
      for(let y of [5.38,H-.69])box(x,y,.15,.5,.24,.28,sill,TRIM);
    }
  }
  const dx=(id%2?1:-1)*5.35;
  turn(dx,5.14,.209,H-5.14,.062,.062,iron,TRIM,8);
  for(let y=5.56;y<H;y+=2.15)turn(dx,y,.209,.102,.085,.085,iron,TRIM,8);
  for(let [y,w,d,c] of [[-.44,.17,.18,sill],[-.23,.24,.31,brick],[-.07,.145,.48,sill],[.13,.25,.19,brick],[.297,.089,.32,sill]])box(0,H+y,.022,11.996,w,d,c,TRIM);
  if(id===3||id===2)for(let i=-14;i<=14;i++)box(i*.396,H-.28,.165,.18,.222,.18,sill,TRIM);
  for(let side of sides){
    box(side*5.84,H+.16,-5,.303,.31,9.96,brick,BRICK);
    let x=side*5.31,z=side>0?-3.29:-6.8;
    box(x,H+.638,z,1.12,1.26,1.78,brick,BRICK);box(x,H+1.25,z,1.21,.16,1.93,sill,TRIM);
    for(let i=-1;i<=1;i++){
      turn(x,H+1.33,z+i*.56,.48,.209,.146,0x9c462b,TRIM,9);
      turn(x,H+1.81,z+i*.56,.095,.178,.185,0x683627,TRIM,9);
    }
  }
}
function clock(b,x,y,z,r){
  b.disc(x,y,z,r,coal,SHINY,36);b.disc(x,y,z+.009,r*.93,milk,SHINY,36);
  for(let i=0;i<60;i++){
    const a=i*PI/30,t=i%5?.825:.69;
    b.beam(x+t*r*sin(a),y+t*r*cos(a),x+.88*r*sin(a),y+.88*r*cos(a),z+.017,(i%5?.015:.065)*r,coal);
  }
  for(let [a,t,w,c] of [[-1.04,.52,.1,coal],[1.57,.8,.056,coal],[3.63,.82,.028,0xc11220]])b.beam(x,y,x+r*t*sin(a),y+r*t*cos(a),z+.023,w*r,c);
  b.disc(x,y,z+.027,.086*r,0xd92b17,ENAMEL,12);
}
function frontage(b,glass,S,id){
  const {box,face,print}=b,{dark,paint,type,accent}=S, metal=id===2?silver:id===1?accent:brass;
  // Outer return walls sit wholly inside the plot. The fascia bridges a
  // 3.6 m opening, with nothing swinging or set down in front of it.
  for(let k of sides)box(k*5.913,1.812,-5,.17,3.624,9.99,S.brick,BRICK);
  box(0,1.81,-9.902,11.67,3.62,.19,S.brick,BRICK);
  box(0,4.245,.085,11.986,1.52,.38,dark,TRIM);
  for(let [y,h,z,d,c] of [[3.465,.093,.144,.53,paint],[3.53,.04,.328,.164,metal],[4.906,.042,.34,.144,metal],[5.005,.135,.179,.6,paint],[5.109,.078,.18,.71,dark]])box(0,y,z,11.98,h,d,c,TRIM);
  print(0,4.219,.291,10.82,1.3,header,true);
  for(let k of sides){
    const x=k*3.9;
    for(let u of [k*1.916,k*5.789]){
      const w=abs(u)>5?.416:.232;
      box(u,1.74,.071,w,3.48,.142,paint,TRIM);
      box(u,.189,.112,w,.378,.224,dark,TRIM);
      for(let y of [.37,3.257,3.316])box(u,y,.118,w,.039,.236,metal,SHINY);
      for(let s of sides)box(u+s*w*.282,1.824,.146,.022,2.806,.03,id===1?accent:dark,TRIM);
      box(u,3.375,.063,w,.097,.42,paint,TRIM);
    }
    box(k*5.695,4.192,.227,.515,1.341,.227,paint,TRIM);
    for(let s of sides)box(k*5.695+s*.18,4.177,.359,.028,1.18,.041,metal,TRIM);
    for(let i=-1;i<=1;i++)b.disc(k*5.695,4.192+i*.319,.362,.061,type,BULB,12);
    box(x,.255,.0275,3.742,.51,.055,paint,TRIM);
    for(let s of sides){
      let u=x+s*.859;face(u,.254,.063,1.64,.382,dark,TRIM);face(u,.254,.069,1.568,.309,paint,TRIM);
    }
    for(let [y,h,d,c] of [[.496,.069,.153,metal],[.559,.079,.128,dark],[2.928,.079,.112,paint],[3.38,.12,.126,dark]])box(x,y,d/2,3.744,h,d,c,TRIM);
    const post=x+k*.348;
    box(post,1.744,.056,.041,2.318,.112,paint,SHINY);
    glass.face(k*3.81,1.751,.014,3.571,2.335,white,GLASS);
    box(x,3.155,.008,3.739,.386,.016,paint);
    // Lit fanlights and reverse lettering, readable on the way out too.
    print(x,3.153,.02,3.19,.331,strip(k<0?2:3),true);
    b.at(x,-.005,PI).print(0,3.153,0,3.1,.343,strip(0),true);
    if(id===0||id===3){
      const n=15,w=3.68/n,d=id===3?1.23:1.04;
      for(let i=0;i<n;i++){
        const u=x-1.84+(i+.5)*w,c=i%2?(id?0xffc38c:milk):paint;
        face(u,3.253,d,w,.45,c,CLOTH,null,d-.078);
        face(u,2.978,d,w,.102,c,CLOTH);
        if(id===3)b.disc(u,2.93,d+.002,w/2,c,CLOTH,14);
        else face(u,2.91,d,w,.036,accent,CLOTH);
        if(id===3)face(u,2.9,d+.007,w,.022,type,CLOTH);
      }
      for(let s of sides)b.at(x+s*1.76,0,PI/2).beam(-.1,2.683,-d,3.03,0,.048,iron,TRIM);
    }else{
      for(let j=0;j<7;j++)box(x+(j-3)*.498,3.367,.14,.049,.061,.47,metal,TRIM);
      box(x,3.323,.37,3.59,.037,.041,id===1?accent:milk,BULB);
    }
  }
  box(0,3.402,-.045,3.603,.166,.342,dark,TRIM);print(0,3.402,.132,3.48,.152,strip(0),true);
  // Double-sided projecting pictogram. Entire ironwork clears head height.
  const x=(id===0||id===2?1:-1)*5.55,z=1.19;
  box(x,4.89,1.019,.095,.09,1.57,iron,TRIM);
  for(let k of sides)box(x,4.701,z+k*.343,.037,.34,.037,metal,TRIM);
  if(id!==2)box(x,3.954,z,.174,1.218,1.218,dark,TRIM);
  for(let k of sides){
    const blade=b.at(x,z,k*PI/2);
    if(id===2)clock(blade,0,3.951,.098,.67);
    else {
      blade.face(0,3.954,.092,1.188,1.188,metal,SHINY);blade.print(0,3.954,.103,1.14,1.14,crest,true);
    }
  }
  // Roll of the lintel and a continuous pool of under-canopy light.
  box(0,3.301,-.091,3.55,.031,.065,milk,BULB);
}

function room(b,S,id){
  const {box,face,flat,print,turn}=b,{paint,dark,type,accent}=S;
  const trim=id===2?silver:id===1?accent:brass;
  flat(0,.009,-4.929,11.69,9.848,[0xe4cfb4,0xb77853,0xa3b4bf,0xe2c19e][id],FLOOR);
  flat(0,3.596,-4.929,11.69,9.848,[milk,0x4c3852,0xc6cbd7,0x996442][id],CEILING);
  face(0,1.801,-9.79,11.692,3.602,dark);
  for(let k of sides){
    const w=b.at(k*5.81,-4.94,-k*PI/2);
    w.face(0,1.8,0,9.78,3.6,id===1?0x4d3149:id===3?0xc78d67:milk);
    w.box(0,.11,.031,9.76,.22,.059,dark,WOOD);
    w.box(0,3.24,.108,9.77,.36,.214,paint,WOOD);w.box(0,3.072,.214,9.74,.045,.046,id===1?accent:milk,BULB);
    box(k*5.39,3.53,-4.96,.16,.131,9.783,trim,SHINY);
    for(let i=0;i<3;i++){
      const x=k*2.76,z=-1.9-2.6*i;
      if(id===0||id===2){
        box(x,3.438,z,.312,.303,1.74,id===2?dark:silver,SHINY);
        for(let v of sides)box(x+v*.077,3.273,z,.077,.052,1.59,id===2?white:milk,BULB);
      }else{
        const h=id===3?2.722:2.814;
        turn(x,h+.21,z,3.59-h-.21,.016,.016,coal,ENAMEL,6);
        turn(x,h+.22,z,.116,.082,.062,brass);turn(x,h,z,.24,.324,.091,id===1?paint:dark,SHINY,18);
        turn(x,h-.014,z,.024,.326,.323,trim,SHINY,18);
        turn(x,h-.057,z,.037,.17,.274,type,BULB,16);
        b.flat(x,h-.061,z,.221,.221,milk,BULB);
      }
    }
  }
  if(id===1||id===3)for(let j=0;j<6;j++)box(0,3.507,-.548-j*1.686,11.64,.166,.185,id===1?iron:walnut,WOOD);
  // A continuous counter. Its front edge is exactly -6.48; leave the entire
  // central worktop and the 1.48 m deep space behind for the other artist.
  box(0,.104,-7,11.44,.208,.832,coal);
  box(0,.528,-7,11.58,.802,.928,id===3?walnut:paint,WOOD);
  box(0,.949,-7,11.64,.102,1.04,id===0?0xe4d5b8:id===1?oak:id===2?silver:0xe8b984,id===1?WOOD:SHINY);
  for(let y of [.154,.802,.874])box(0,y,-6.513,11.57,.029,.039,y===.874?(id===1?accent:type):trim,y===.874?RAIL:SHINY);
  if(id===3){
    for(let j=-51;j<=51;j++)box(j*.111,.47,-6.519,.073,.592,.031,oak,WOOD);
  }else if(id===1){
    for(let k of sides)for(let i=0;i<21;i++){
      const x=k*(1.1+i*.211),d=.08+.21*(.5+.5*sin(i*1.572)*cos(i*.519));
      face(x,.475,-6.529,.115,d*2,i%3?accent:type,SHINY);
    }
  }else{
    for(let j=-3;j<=3;j++){
      face(j*1.624,.472,-6.53,1.542,.547,dark);face(j*1.624,.472,-6.52,1.487,.49,paint);
      if(j%2)print(j*1.624,.469,-6.51,1.32,.243,dept(j+3>>1),true);
    }
  }
  box(0,.472,-6.512,.673,.658,.038,dark);print(0,.472,-6.486,.63,.616,crest,true);
  // The backboard sits above the heads, not across them. A pair of bright
  // pilasters draws the eye in from outside the open door.
  box(0,2.767,-9.654,5.66,1.371,.221,paint,WOOD);
  for(let k of sides){
    box(k*2.796,1.886,-9.465,.167,3.292,.475,trim,SHINY);
    box(k*2.796,2.026,-9.215,.047,2.945,.039,type,RAIL);
    box(0,2.758+k*.659,-9.478,5.572,.047,.099,trim,SHINY);
  }
  print(0,2.895,-9.499,5.35,.792,header,true);print(0,2.272,-9.499,4.83,.268,strip(1),true);
  for(let j=-12;j<=12;j++)box(j*.213,1.046,-9.735,.129,2.075,.104,id===3?oak:paint,WOOD);
  for(let y of [1.117,2.032])box(0,y,-9.529,5.48,.069,.39,id===3?oak:trim,SHINY);
  for(let k of sides){
    const x=k*4.257;
    box(x,2.419,-9.651,2.586,1.854,.238,trim,WOOD);
    if(k<0)print(x,2.419,-9.509,2.478,1.741,board,true);
    else for(let u of sides)print(x+u*.623,2.419,-9.509,1.2,1.741,poster(u<0?0:1),true);
    box(x,1.413,-9.525,2.681,.084,.499,paint,WOOD);
    box(x,1.371,-9.272,2.559,.027,.036,type,BULB);
    for(let v of [1.034,.58])box(x,v,-9.512,2.662,.053,.551,oak,WOOD);
  }
}

const flavours=[0xec3d38,0xffae28,0x34b3aa,0x2e5596,0xec6c98,0x642b9a,0x8db43c,0xf36b32];
// Goods are grouped independently from the furniture; thin printed faces have
// a real return, and larger items present a silhouette above their shelf.
function packet(b,x,y,z,w,h,i,d=.102){
  b.box(x,y+h/2,z-d*.5,w,h,d,flavours[i%8]);b.print(x,y+h/2,z+.003,w,h,cover(i));
}
function pop(b,x,y,z,i,h=.299){
  const r=h*.242,c=flavours[i%8];
  b.turn(x,y,z,h*.81,r,r,c,SHINY,8,false);b.turn(x,y+.81*h,z,h*.111,r,r*.52,c,SHINY,8,false);
  b.turn(x,y+h*.921,z,h*.079,r*.54,r*.54,milk,SHINY,8);
  b.print(x,y+h*.449,z+r+.003,1.76*r,h*.536,cover(i%8+8));
}
function sweets(b,x,y,z,i){
  const r=.139,c=flavours[i%8];
  b.turn(x,y,z,.294,r*.894,r,milk,SHINY,9,false);b.turn(x,y+.294,z,.041,r,.105,silver,SHINY,9,false);
  b.turn(x,y+.335,z,.049,.113,.113,c,SHINY,9);
  b.print(x,y+.154,z+r,.197,.213,cover(i%8));
}
function record(b,x,y,z,r,i){
  b.disc(x,y,z,r,0x11101c,SHINY,26);b.disc(x,y,z+.004,r*.33,flavours[i%8],SHINY,16);b.disc(x,y,z+.009,r*.055,milk,ENAMEL,8);
  for(let k of sides)for(let j of [0,.067,.103]){
    const a=k*.85+j;b.beam(x+r*.42*a,y+r*.111*a,x+r*a,y+r*.284*a,z+.002,r*.038,0x51485a,SHINY);
  }
}
function speaker(b,x,y,v,w){
  b.box(x,y+.82*w,v,w,1.64*w,w*.748,walnut,WOOD);const z=v+w*.377;
  b.face(x,y+.82*w,z,w*.911,1.535*w,coal);
  for(let [dy,r] of [[.568,.39],[1.26,.191]])for(let [rr,c,d] of [[1,iron,.003],[.89,0x080813,.007],[.76,0x392e3e,.012],[.38,coal,.019],[.22,silver,.024]])b.disc(x,y+dy*w,z+d,r*rr*w,c,SHINY,18);
}
function deck(b,x,y,v){
  b.box(x,y+.061,v,.811,.122,.65,coal);b.box(x,y+.133,v,.798,.029,.64,silver,SHINY);
  b.turn(x-.057,y+.15,v,.051,.28,.28,coal,SHINY,24);b.turn(x-.057,y+.201,v,.008,.094,.094,0xe94736,SHINY,15);
  b.turn(x-.057,y+.209,v,.03,.016,.016,silver);b.turn(x+.289,y+.15,v-.181,.103,.061,.061,iron);
  b.box(x+.284,y+.26,v,.028,.026,.38,silver,SHINY);b.box(x+.233,y+.26,v+.192,.124,.027,.029,silver,SHINY);
  b.box(x+.163,y+.245,v+.191,.068,.054,.049,coal);b.box(x-.332,y+.165,v+.25,.055,.027,.05,0xff4922,BULB);
}
function coffee(b,x,y,v){
  b.box(x,y+.073,v,1.307,.146,.639,iron,SHINY);b.box(x,y+.404,v-.167,1.29,.57,.271,0x954621,SHINY);
  b.box(x,y+.671,v,1.382,.23,.68,0xc25d35,SHINY);b.box(x,y+.79,v,1.39,.044,.69,silver,SHINY);
  for(let k of sides){
    b.box(x+.618*k,y+.372,v,.084,.496,.452,silver,SHINY);
    b.turn(x+.268*k,y+.482,v+.12,.095,.116,.13,coal);b.box(x+.357*k,y+.496,v+.202,.296,.036,.046,coal);
    b.disc(x+.455*k,y+.671,v+.353,.086,silver,SHINY);b.disc(x+.455*k,y+.671,v+.357,.071,milk,SHINY);
    b.beam(x+.455*k,y+.671,x+.455*k+.04,y+.718,v+.361,.011,coal);
    cup(b,x+.268*k,y+.146,v+.112,.18);
  }
  for(let i=-2;i<=2;i++)cup(b,x+i*.234,y+.812,v,.162);
}
function cup(b,x,y,z,h){
  b.turn(x,y,z,h,.33*h,.49*h,milk,SHINY,10);b.turn(x,y+.24*h,z,.47*h,.401*h,.469*h,0xb56335,ENAMEL,10);
  b.turn(x,y+h,z,h*.084,h*.52,h*.496,white,SHINY,10);b.turn(x,y+1.085*h,z,.002,h*.39,h*.39,walnut,SHINY,10);
}
function loaf(b,x,y,z,i,r=.132){
  // Faceted domed rolls, scored loaves and iced buns.
  const h=r*.94,crust=[0xe99a42,0xbe622c,0xf2b450,0xab5126][i%4];
  b.turn(x,y,z,h*.52,r*.817,r,crust,WOOD,8,false);
  b.turn(x,y+h*.52,z,h*.423,r,.65*r,i%2?crust:0xf4ac54,WOOD,8);
  if(i%2){b.turn(x,y+h*.943,z,h*.12,r*.66,r*.49,i%4===3?0xedb798:milk,SHINY,8)}
  else for(let k=-1;k<=1;k++)b.flat(x+k*r*.35,y+h*.95,z,.12*r,.82*r,milk);
}
function table(b,x,z){
  b.turn(x,.02,z,.071,.357,.25,iron);b.turn(x,.091,z,.68,.078,.056,brass);
  b.turn(x,.772,z,.096,.652,.652,oak,WOOD,22);b.turn(x,.865,z,.022,.65,.653,0xe5ab6a,WOOD,22);
  cup(b,x-.233,.888,z,.202);b.turn(x+.226,.889,z,.032,.224,.237,milk,SHINY,14);loaf(b,x+.233,.922,z,3,.163);
  for(let k of sides){
    let u=x+k*.949;b.turn(u,.034,z,.061,.306,.253,iron);b.turn(u,.095,z,.422,.061,.061,brass);
    b.turn(u,.517,z,.151,.34,.352,0xb35438,SHINY,16);
    for(let l of sides)b.box(u+k*.244,.87,z+l*.2,.048,.54,.052,walnut,WOOD);
    b.box(u+k*.247,1.102,z,.098,.324,.657,0xb35438,WOOD);
  }
}

// Side walls: bright refrigerated bank, record library, tiered newsstand,
// and the bakery's timber racks. Each has dimensional stock & edge tickets.
function shelves(b,g,glass,S,id,k,rand){
  const {dark,paint,accent,type}=S;
  const width=4.784,wood=id===1||id===3,metal=wood?oak:silver;
  const fridge=id===0&&k===1;
  b.box(0,1.361,-.034,width,2.72,.141,fridge?0xb8d8e2:dark,WOOD);
  b.box(0,.206,.236,width,.412,.614,wood?walnut:paint,WOOD);
  b.box(0,2.687,.244,width,.438,.601,paint,WOOD);
  b.box(0,2.46,.514,width,.038,.056,fridge?white:type,BULB);
  for(let s of sides){
    b.print(s*1.19,2.698,.555,2.22,.344,dept((k<0?0:1)+(s>0?2:0)),true);
    b.box(s*width/2,1.393,.227,.069,2.804,.624,metal,SHINY);
  }
  if(fridge)for(let j=-2;j<=2;j++){
    b.box(j*width/4,1.411,.562,.064,2.099,.113,silver,SHINY);
    if(j<2){glass.face((j+.5)*width/4,1.416,.57,1.131,2.049,white,GLASS);
      b.box(j*width/4+.104,1.476,.628,.046,.54,.073,coal,SHINY);
      b.box(j*width/4+.056,1.406,.432,.026,1.97,.047,white,BULB)}
  }
  if(id===3&&k>0){
    b.box(0,1.462,.08,4.566,1.958,.113,brass,SHINY);
    b.print(0,1.462,.146,4.466,1.853,[0,512,512,256]);
    b.box(0,.473,.24,width,.116,.556,oak,WOOD);
    for(let s of sides){
      const x=s*1.98;g.turn(x,.538,.361,.268,.122,.172,0xaa5336,WOOD);
      g.turn(x,.771,.361,.058,.185,.185,0xd0754e,WOOD);
      for(let i=0;i<13;i++){
        const t=sin(i*3.883),u=x+t*.258,y=.897+rand()*.427,z=.327+.12*cos(i*3.883);
        g.beam(x,.819,u,y,z,.021,0x245940);
        g.m.quad(g.p(x,.852,z),g.p(u-.077,y,z+.073),g.p(u,y+.162,z+.067),g.p(u+.081,y,z+.058),i%2?0x2f6847:0x6a9c49);
      }
    }
    return;
  }
  const rows=id===0?5:4,step=2.027/rows;
  for(let row=0;row<rows;row++){
    let y=.432+step*row,v=id===2?.546-.079*row:.503;
    b.box(0,y-.036,v/2,width,.063,v,metal,wood?WOOD:SHINY);
    b.box(0,y-.026,v,.039+width,.073,.039,wood?walnut:paint);
    if(id===3)b.box(0,y-.065,v-.025,width,.013,.043,milk,BULB);
    let count=id===1?10:id===2?(row<2?11:14):id===3?12:fridge?19:16;
    let dx=(width-.081)/count;
    for(let j=0;j<count;j++){
      const x=(j-(count-1)/2)*dx,i=floor(j/2)+row*3;
      if(id===0){
        if(fridge)pop(g,x,y,v-.176,i,.326+rand()*.038);
        else if(row===2)sweets(g,x,y,v-.166,i);
        else packet(g,x,y,v-.051,dx*.913,.286+.063*rand(),(row%2?16:0)+i%8,.23);
      }else if(id===1){
        if((j+3*row)%7===0)record(g,x,y+.226,v-.15,.211,i);
        else packet(g,x,y,v-.154,.425,.425,(j+row*7+(k+1)*2)%16,.048);
      }else if(id===2){
        const h=row<2?.423:.471;
        g.print(x,y+h*.5,v-.028,dx*.949,h,cover(row<2?(j+row)%6:16+(row*2+j)%8),false,.081);
      }else if(row<2)loaf(g,x,y,v-.218,i,.169);
      else packet(g,x,y,v-.101,dx*.796,.395,16+(i%8),.269);
    }
    if(id===2)b.box(0,y+.088,v-.002,width,.031,.026,silver,SHINY);
    for(let i=0;i<6;i++)g.print((i-2.5)*width/6,y-.027,v+.024,.168,.077,ticket((row+i)%8));
  }
}
function island(b,g,glass,S,id,k,rand){
  const {dark,paint,accent,type}=S,w=3.258;
  // Facing the centreline. Even the outermost price lips stop at |x|=2.57.
  b.box(0,.089,0,w-.16,.177,.842,coal);b.box(0,.47,0,w,.779,1.014,id===1||id===3?oak:paint,WOOD);
  for(let s of sides){
    const end=b.at(s*w/2,0,s*PI/2);
    end.face(0,.465,.008,.956,.68,dark);end.print(0,.471,.015,.561,.566,crest,true);
    const f=b.at(0,s*.514,s===1?0:PI);
    f.face(0,.529,0,w-.118,.592,dark,WOOD);f.print(0,.536,.013,2.08,.39,dept(k<0?2:3),true);
    f.box(0,.184,0,w,.03,.038,id===2?silver:brass,SHINY);
  }
  b.box(0,.846,0,w+.028,.068,1.106,id===1?walnut:id===3?brass:silver,SHINY);
  if(id===0){
    b.box(0,1.173,0,w,.601,.064,paint);b.box(0,1.474,0,w,.055,.137,accent,SHINY);
    for(let s of sides){
      const f=g.at(0,0,s===1?0:PI);
      for(let l=0;l<2;l++){
        if(l)b.box(0,1.217,s*.229,w,.056,.451,silver,SHINY);
        for(let i=0;i<12;i++){
          let x=(i-5.5)*.264,y=l?1.246:.881,j=(floor(i/2)+l*5+(k+1))%8;
          packet(f,x,y,l?.409:.487,.237,.253+.054*rand(),l?j:j+16,.185);
          if(i%3===0)f.print(x,y-.029,l?.459:.561,.127,.067,ticket(j));
        }
      }
    }
  }else if(id===1){
    for(let i=0;i<=7;i++)b.box((i-3.5)*.457,1.002,0,.031,.28,1.055,walnut,WOOD);
    for(let s of sides)b.box(0,.968,s*.532,w,.195,.035,oak,WOOD);
    for(let j=0;j<7;j++){
      const x=(j-3)*.457;
      for(let i=0;i<12;i++){
        let v=.487-i*.078,h=.405+.054*rand(),idx=(j*3+i+(k+1)*4)%16;
        g.print(x,.908+h*.5,v,.403,h,cover(idx),false,.063);
        g.flat(x,.91+h,v-.077,.406,.031,flavours[idx%8]);
      }
      g.print(x,.982,.555,.155,.081,ticket(j));
    }
  }else if(id===2){
    for(let l=0;l<3;l++){
      const z=.528-l*.318,y=.884+l*.217;
      b.box(0,y-.043,z-.165,w,.074,.324,silver,SHINY);b.box(0,y+.072,z-.301,w,.273,.056,paint);
      b.box(0,y+.078,z,w,.033,.03,iron,SHINY);
      for(let i=0;i<9;i++){
        const idx=k>0?16+(i+l*3)%8:l===0?i%6:6+(i+l)%10,x=(i-4)*.357;
        g.print(x,y+.207,z-.029,.332,.414,cover(idx),false,.17);
        if(i%2)g.print(x,y+.07,z+.017,.15,.076,ticket(i));
      }
    }
  }else{
    for(let s of sides){
      b.box(s*1.578,1.223,0,.042,.717,1.063,brass,SHINY);
      glass.face(0,1.218,s*.494,3.119,.674,white,GLASS);
      b.box(0,1.52,s*.469,w,.022,.045,type,BULB);
    }
    b.box(0,1.558,0,w,.056,1.068,brass,SHINY);b.box(0,1.213,0,w,.035,.99,oak,WOOD);
    for(let l=0;l<2;l++)for(let i=0;i<9;i++){
      const x=(i-4)*.338,y=l?1.234:.882;
      for(let s of sides)loaf(g,x,y,s*.227,i%3+l,.146);
      if(i%2)g.print(x,y-.022,.557,.149,.077,ticket(i));
    }
  }
}
function windowStock(b,g,S,id,k){
  const {paint,dark,accent,type}=S;
  b.box(0,.329,0,3.148,.659,.927,dark,WOOD);b.box(0,.673,0,3.233,.075,.975,oak,WOOD);
  const rear=b.at(0,-.472,PI);rear.print(0,.379,.012,2.96,.324,strip(0),true);
  const x=k*1.061;
  for(let s of sides)b.box(x+s*.355,2.731,.278,.017,1.473,.017,iron);
  b.box(x,1.977,.273,1.02,1.442,.067,brass,SHINY);
  b.print(x,1.977,.313,.969,1.373,poster(k<0?0:1),true);
  b.at(x,.231,PI).print(0,1.977,.001,.969,1.373,poster(k<0?1:0));
  const u=-k*.535;
  if(id===0){
    for(let j=0;j<3;j++){
      const z=.332-j*.326,y=.713+j*.258;
      if(j)b.box(u,y-.129*j,z-.01,1.982,j*.258,.323,paint);
      for(let i=0;i<8;i++){
        let x=u+(i-3.5)*.242;
        if(k<0)packet(g,x,y,z+.093,.217,.315,16+(j+i)%8,.189);
        else pop(g,x,y,z,(floor(i*.5)+j*2)%8,.428);
      }
    }
    for(let s of sides)sweets(g,x+s*.183,.713,.183,2+s);
    b.box(u,2.222,-.177,1.583,.477,.065,dark,WOOD);b.print(u,2.222,-.137,1.531,.416,dept(k<0?0:1),true);
    for(let s of sides)b.box(u+s*.532,2.941,-.172,.012,.993,.012,iron);
  }else if(id===1){
    speaker(g,x,.711,-.126,.643);
    for(let i=0;i<3;i++){
      const X=u+(i-1)*.651;
      g.box(X,1.034,.273,.622,.641,.09,coal);g.print(X,1.034,.327,.621,.623,cover((i+5+(k+1)*4)%16));
      let h=2.178-abs(i-1)*.236;record(g,X,h,-.057,.333,i+4);
      b.box(X,(3.525+h)/2,-.061,.011,3.525-h,.011,silver);
    }
  }else if(id===2){
    for(let l=0;l<3;l++){
      const z=.413-.264*l,y=.713+l*.412;
      b.box(u,y+.147,z-.231,1.958,.341,.08,dark);
      b.box(u,y+.017,z-.091,1.976,.052,.246,silver,SHINY);
      b.box(u,y+.101,z+.04,1.99,.026,.037,paint);
      for(let i=0;i<4;i++)g.print(u+(i-1.5)*.489,y+.32,z,.47,.599,cover(k<0?(l*4+i)%6:16+(i+l*3)%8),false,.174);
    }
    for(let j=0;j<7;j++)g.box(x,.742+j*.062,.062,.675,.057,.492,j%2?stone:milk);
    g.flat(x,1.151,.062,.676,.479,white,PRINT,cover(1));
  }else{
    b.box(u,1.396,0,1.974,.039,.771,brass,SHINY);
    for(let s of sides)b.box(u+s*.958,1.081,0,.037,.756,.745,brass,SHINY);
    for(let j=0;j<2;j++){
      let y=j?1.422:.713;
      for(let i=0;i<5;i++){
        let X=u+(i-2)*.369;
        g.turn(X,y,0,.084,.15,.174,milk,SHINY,10);loaf(g,X,y+.084,0,i+j,.167);
        g.print(X,y+.038,.285,.15,.079,ticket(j*2+i));
      }
    }
    for(let i=-1;i<=1;i++)packet(g,x+i*.316,.713,.138,.279,.413,19+i,.213);
    b.box(u,2.322,0,.843,.843,.084,dark);b.print(u,2.322,.052,.78,.78,crest,true);
    b.box(u,3.126,0,.027,.891,.027,brass);
  }
}
function fitout(b,g,glass,S,id,rand){
  room(b,S,id);
  for(let k of sides){
    const angle=-k*PI/2;
    const wall=q=>q.at(k*5.737,-3.871,angle),bin=q=>q.at(k*3.158,-3.938,angle);
    shelves(wall(b),wall(g),wall(glass),S,id,k,rand);
    if(k===1&&id===3)table(g.at(3.808,-3.877,angle),0,0);
    else island(bin(b),bin(g),bin(glass),S,id,k,rand);
    windowStock(b.at(k*4.01,-.784),g.at(k*4.01,-.784),S,id,k);
    for(let l=0;l<2;l++)for(let j=-4;j<=4;j++){
      const x=k*4.257+j*.276,y=l?1.064:.61,i=(j+4+l*3)%8;
      if(id===0)packet(g,x,y,-9.28,.255,.304,16+i,.184);
      if(id===1)packet(g,x,y,-9.28,.254,.26,(i+l*7)%16,.046);
      if(id===2)packet(g,x,y,-9.28,.25,.309,16+i,.057);
      if(id===3)packet(g,x,y,-9.28,.219,.293,16+i,.166);
    }
    if(id===0){
      // Sweets by weight, in the old glass jars behind the till. Leave a
      // calm patch of wall behind the cashier, rather than a wall of copy.
      for(let j=0;j<5;j++){
        const x=k*(1.135+j*.318),p=j+(k+1)*2;
        sweets(g,x,1.155,-9.474,p);
        if(j!==3)packet(g,x,1.579,-9.411,.255,.304,16+p%8,.156);
        g.print(x,1.543,-9.269,.198,.086,ticket(p%8));
      }
      g.box(1.78*k,1.532,-9.478,1.667,.058,.398,brass,SHINY);
      for(let j=0;j<4;j++)sweets(g,k*(2.27+j*.348),1,-6.795,j+(k+1)*2);
      b.box(4.59*k,1.23,-7.067,1.241,.46,.472,S.paint,WOOD);
      for(let j=0;j<5;j++)packet(g,4.59*k+(j-2)*.228,1.46,-6.939,.213,.278,j,.148);
      b.print(4.59*k,1.207,-6.815,1.169,.31,dept(3),true);
    }else if(id===1){
      speaker(g,k*4.484,1,-7.082,.886);deck(g,k*2.725,1,-7);
      record(g,k*1.997,1.574,-9.411,.39,k+3);
      for(let j=0;j<2;j++)packet(g,k*1.29,1.189+.392*j,-9.384,.369,.369,7+j+2*k,.064);
    }else if(id===2){
      for(let j=0;j<2;j++){
        let x=k*(2.601+j*.817),n=j?6:9;
        for(let l=0;l<n;l++)g.box(x,1.021+l*.043,-6.95,.641,.041,.755,l%2?stone:milk);
        g.flat(x,1+n*.043,-6.95,.642,.756,white,PRINT,cover(j+1));
      }
      b.box(k*4.745,1.643,-7.265,1.292,1.286,.136,S.dark);
      for(let j=0;j<3;j++)for(let l=0;l<3;l++)g.print(4.745*k+(j-1)*.403,1.219+l*.387,-7.15,.375,.385,cover(6+j+l*3));
    }else if(k>0){
      for(const side of sides){
        for(const y of [1.155,1.555])for(let j=0;j<5;j++){
          const x=side*(1.047+j*.325);
          if(y>1.4)packet(g,x,y,-9.371,.26,.374,16+(j+2+side)%8,.127);
          else cup(g,x,y,-9.444,.208);
        }
        g.box(1.78*side,1.522,-9.478,1.669,.063,.398,oak,WOOD);
      }
      coffee(g,3.094,1,-7);for(let j=0;j<4;j++)packet(g,4.186+j*.291,1,-6.933,.277,.408,16+j,.208);
    }else{
      b.box(-3.35,1.046,-7,2.307,.092,.863,brass,SHINY);
      for(let j=0;j<2;j++)for(let i=0;i<6;i++)loaf(g,-3.35+(i-2.5)*.366,1.092,-6.79-j*.401,i,.173);
      for(let s of sides)b.box(-3.35+s*1.136,1.267,-7,.038,.475,.816,brass,SHINY);
      glass.face(-3.35,1.267,-6.587,2.24,.45,white,GLASS);glass.flat(-3.35,1.499,-7,2.25,.817,white,GLASS);
    }
  }
  // Keep the centre behind the shopkeeper quiet: place the station clock
  // off-axis, with a travel print on the opposite side.
  if(id===2){
    clock(g,-2.131,1.573,-9.411,.397);
    g.print(2.117,1.551,-9.504,.551,.758,poster(1));
  }
}

export function shopfront(root,ctx,index){
  const S=shops[index],rand=dice(9543+index),compact=!!ctx?.compact;
  const uniforms={sheet:{value:printworks(index,compact)},night:{value:0},heat:{value:0},style:{value:index},
    paint:{value:new T.Color(S.paint)},accent:{value:new T.Color(S.accent)}};
  const options={uniforms,vertexShader,fragmentShader,side:T.DoubleSide};
  const solid=new T.ShaderMaterial(options),pane=new T.ShaderMaterial({...options,defines:{PANE:1},transparent:true,depthWrite:false});
  pane.forceSinglePass=true;
  const building=bench(new Batch()),roomBatch=bench(new Batch()),goods=bench(new Batch()),glass=bench(new Batch());
  terrace(building,S,index,rand);frontage(building,glass,S,index);fitout(roomBatch,goods,glass,S,index,rand);
  const shell=building.m.build(root,solid,S.name+' • street');
  const roomMesh=roomBatch.m.build(root,solid,S.name+' • fixtures');
  const stock=goods.m.build(root,solid,S.name+' • stock');
  const glazing=glass.m.build(root,pane,S.name+' • glass');
  const eye=new T.Vector3();
  return function update(state,store){
    uniforms.night.value=Number(state.night||0);
    uniforms.heat.value=store?.alarm?(state.reduced?.82:.73+.25*cos((state.time||0)*5.4)):0;
    // Transform the eye, not the scene. Also works on a rotated/parented street.
    // Never change visibility of the host or any of the other artist's meshes.
    if(!state.camera){shell.visible=roomMesh.visible=stock.visible=glazing.visible=true;return}
    if(state.camera.getWorldPosition)state.camera.getWorldPosition(eye);
    else eye.copy(state.camera.position);
    root.worldToLocal(eye);
    const d=eye.lengthSq(),front=eye.z>-.34,visible=front||(abs(eye.x)<6.05&&eye.y<3.7&&eye.z>-10.1);
    shell.visible=d<440*440;
    roomMesh.visible=visible&&d<128*128;glazing.visible=visible&&d<68*68;
    stock.visible=visible&&d<(compact?30*30:52*52);
  };
}
