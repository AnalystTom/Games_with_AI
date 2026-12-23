// Town centre • the last six feet of the carriageway.
// X east, Z south. A road frame's u runs along the street, v to its right.
import * as T from 'three';
import {LitMatte} from './pbr.mjs';
import {localPrinter,printRound} from './highStreetPrint.mjs';
import {boxPhone,tills} from './metroPlan.mjs';

const {PI, sin, cos, abs, min, max, hypot, round} = Math;
const Q = PI/2, sides = [-1,1], xs = [-370,-240,-115,28], zs = [-429,-310,-198,-92];
const shops = [[-50,-310],[-288,-198],[-157,-429],[-162,-92]];
const black=0x161d23, slate=0x303e46, iron=0x465359, trim=0x91a09f,
  red=0xd80d22, ruby=0x930e1a, scarlet=0xff2934, gold=0xe3b45c, white=0xffffff,
  chalk=0xeeeade, yellow=0xffc536, ochre=0xf4b628, road=-.137, paint=road+.009;
const names = [
  ['EUSTON ROAD','NW1','LONDON BOROUGH OF CAMDEN'],
  ['MARYLEBONE ROAD','NW1'],['OLD STREET','EC1','LONDON BOROUGH OF ISLINGTON'],
  ['OXFORD STREET','W1'],['PICCADILLY','W1'],['TRAFALGAR SQUARE','WC2'],
  ['REGENT’S PARK ROAD','NW1','LONDON BOROUGH OF CAMDEN'],['REGENT STREET','W1'],
  ['CHARING CROSS ROAD','WC2'],['WHITEHALL','SW1'],
  ['CITY ROAD','EC1','LONDON BOROUGH OF ISLINGTON'],['VICTORIA EMBANKMENT','SW1']
];
// Axis (0 east, 1 south), grid line, chainage, side, flag, stop, destination, routes, poster.
const stops = [
  [0,0,-209,-1,'R','King’s Cross Stn','Old Street','30 73 205 390',0],
  [0,1,-312,1,'G','Regent’s Park','Marylebone','18 27 205 N18',1],
  [0,1,-163,-1,'B','Old Street','City Road','55 243 205 N55',2],
  [0,2,-316,-1,'M','Oxford Street','Oxford Circus','7 94 98 390',1],
  [0,2,-176,1,'OR','Oxford Circus','Marble Arch','7 94 139 N98',0],
  [0,3,-50,1,'S','Trafalgar Square','Piccadilly Circus','9 15 23 N9',2],
  [1,1,-256,-1,'L','Regent Street','Piccadilly Circus','12 88 159 453',1],
  [1,2,-351,1,'K','Charing Cross Rd','King’s Cross','24 29 73 N29',-1],
  [1,3,-148,-1,'V','Embankment','Westminster','11 15 26 N11',-1]
];
// The north-up map really is this grid; each totem gets a separate location dot.
const guides = [
  [0,0,-269,-1,'King’s Cross','Primrose Hill','City Road'],
  [0,1,-279,-1,'Regent’s Park','Primrose Hill','Old Street'],
  [0,1,-85,1,'Old Street','Regent Street','City Road'],
  [0,2,-214,-1,'Oxford Circus','Regent Street','Charing Cross Rd'],
  [0,3,-213,-1,'Piccadilly Circus','Regent Street','Trafalgar Square'],
  [0,3,-88,1,'Trafalgar Square','Whitehall','Embankment'],
  [1,2,-119,1,'Charing Cross','Oxford Street','Whitehall'],
  [1,3,-248,-1,'City Road','Old Street','Embankment']
];
function axes(axis,i,u=0){return axis ? frame(xs[i],u,Q) : frame(u,zs[i]);}
function frame(x,z,a=0){
  const c=cos(a),s=sin(a);
  const p=(u,y,v)=>[x+c*u-s*v,y,z+s*u+c*v];
  const at=(u,v=0,angle=0)=>frame(x+c*u-s*v,z+s*u+c*v,a+angle);
  return {x,z,a,p,at};
}

// Original enamel, vitreous tiles, printed paper and thermoplastic, all on a
// single mipmapped sheet. Only the name, timetable and map inks vary by site.
function graphics(){
  const canvas=document.createElement('canvas'), size=2048;
  canvas.width=canvas.height=size;
  const g=canvas.getContext('2d'), tiles=[], uv={};
  const bone='#fff8e6',snow='#fffefa',blue='#12284b',ink='#111923',rouge='#d51028',lemon='#ffce36',slateCSS='#475264';
  let seed=7431;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  function tile(key,w,h,bg,draw){tiles.push({key,w,h,bg,draw});}
  function rect(x,y,w,h,k){g.fillStyle=k;g.fillRect(x,y,w,h);}
  function circle(x,y,r,k){g.fillStyle=k;g.beginPath();g.arc(x,y,r,0,4*Q);g.fill();}
  function path(ps,k,w=0){
    g.beginPath();for(const [x,y] of ps)g.lineTo(x,y);
    if(w){g.strokeStyle=k;g.lineWidth=w;g.stroke();}else{g.fillStyle=k;g.fill();}
  }
  function text(t,x,y,h,k,width,font='bold',align='center'){
    g.fillStyle=k;g.textBaseline='middle';g.textAlign=align;
    g.font=`${font==='serif'?'normal':'bold'} ${h}px ${font==='serif'?'Georgia,serif':'Arial,sans-serif'}`;
    g.fillText(t,x,y,width);
  }
  function gradient(y,h,a,b){const f=g.createLinearGradient(0,y,0,y+h);f.addColorStop(0,a);f.addColorStop(1,b);return f;}
  function grain(w,h,n){for(let j=0;j<n;j++)rect(rand()*w,rand()*h,1+rand()*1.8,rand()*2.8,j%2?'#f5e9d724':'#2715121e');}
  function crown(x,y,r){
    g.save();g.translate(x,y);g.scale(r,r);
    path([[-43,-5],[-24,6],[-18,-7],[0,5],[18,-7],[24,6],[43,-5],[34,18],[-34,18]],'#ffcb69');
    for(const d of sides){path([[40*d,-1],[43*d,-13],[37*d,-21],[26*d,-23],[0,-15]],'#ffcb69',4);circle(d*25,-21,4,bone);}
    rect(-2,-37,4,46,lemon);rect(-9,-31,18,4,lemon);rect(-34,21,68,4,lemon);g.restore();
  }
  tile('plain',28,28,'#fff',()=>{});
  tile('line',384,48,'#fffdf7',(w,h)=>{
    for(let i=0;i<1350;i++)rect(rand()*w,rand()*h,rand()**4*8+1,rand()*3,'#705e5231');
    for(let i=0;i<350;i++)rect(rand()*w,i%2?0:h,rand()*7,(i%2?1:-1)*rand()**3*7,'#45382f55');
  });
  tile('tactile',320,80,'#c07a58',(w,h)=>{
    for(let i=0;i<8;i++)for(let j=0;j<2;j++){
      const x=i*40,y=j*40;rect(x,y,39,39,i%3?'#cc8164':'#c47b60');
      for(let a=4;a<40;a+=8)for(let b=4;b<40;b+=8){circle(x+a,y+b+1,2.6,'#895443');circle(x+a,y+b,2.35,'#dfa084');circle(x+a,y+b-.6,1.55,'#efa88b');}
    }grain(w,h,680);
  });
  tile('grate',124,84,'#242b2e',()=>{
    rect(4,4,116,76,'#5d605d');for(let i=0;i<9;i++)for(let j=0;j<2;j++){
      rect(9+12*i,8+36*j,8,32,'#89847a');rect(9+12*i,8+36*j,8,30,'#1a2023');
    }
  });
  tile('cover',180,180,null,()=>{
    for(const [r,k] of [[89,'#292825'],[85,'#776f64'],[82,'#272a29'],[76,'#55554f']])circle(90,90,r,k);
    g.save();g.translate(90,90);g.rotate(.76);
    for(let x=-70;x<=70;x+=10)for(let y=-70;y<=70;y+=10)if(hypot(x,y)<70){rect(x-3,y-3,6,6,'#282723');rect(x-3,y-3,6,4,'#878379');}
    g.restore();rect(44,78,92,24,'#403f3a');text('THAMES',90,91,16,'#afa797',78);
  });
  tile('look',360,48,null,()=>{
    text('L O O K   R I G H T',143,25,44,snow,278);path([[292,22],[333,22],[324,10],[356,25],[324,40],[333,28],[292,28]],snow);
  });
  for(const key of ['BUS','STOP','TAXIS'])tile(key,190,130,null,()=>text(key,95,69,158,snow,184));
  // Elongated road arrows with the characteristic open shoulders on the head.
  for(const key of ['straight','left','right','bothL','bothR'])tile(key,112,210,null,()=>{
    const left=key==='left'||key==='bothL';
    if(key!=='left'&&key!=='right'){
      rect(50,50,12,159,snow);path([[56,1],[91,71],[56,54],[21,71]],snow);
    }
    if(key!=='straight'){
      if(left){g.translate(112,0);g.scale(-1,1);}
      const y=key.startsWith('both')?114:54;
      path([[50,209],[50,y+33],[53,y+16],[60,y+2],[70,y-6],[81,y-6],[73,y-32],[111,y],[73,y+32],[81,y+7],[73,y+7],[66,y+14],[62,y+30],[62,209]],snow);
    }
  });
  tile('twenty',152,152,null,()=>{
    circle(76,76,75,snow);circle(76,76,72,'#d41018');circle(76,76,57,snow);text('20',76,80,84,'#080909',99);
  });
  names.forEach(([name,code,borough],i)=>tile('plate'+i,464,100,'#faf8ef',(w,h)=>{
    const trim=borough?blue:ink;rect(3,3,w-6,h-6,trim);rect(6,6,w-12,h-12,snow);
    text(name,197,42,60,trim,359);text(code,421,50,37,rouge,62);
    text(borough||'C I T Y   O F   W E S T M I N S T E R',w/2,82,16,borough?blue:rouge,349);
    for(const x of [12,452])for(const y of [12,88])circle(x,y,2.4,'#838887');
  }));
  stops.forEach(([, , , ,letter,place,towards,routes],i)=>{
    tile('flag'+i,166,234,snow,()=>{
      circle(83,53,46,rouge);circle(83,53,30,snow);rect(19,41,128,25,rouge);text('BUS STOP',83,54,21,snow,116);
      rect(0,104,166,44,rouge);text(place,83,126,22,snow,155);text('towards',83,158,11,ink,142);text(towards,83,176,17,blue,155);
      routes.split(' ').forEach((r,j)=>{rect(4+j*40,194,37,32,blue);text(r,22+j*40,211,20,snow,34);});
    });
    tile('letter'+i,68,68,null,()=>{circle(34,34,33,snow);circle(34,34,31,rouge);text(letter,34,36,43,snow,52);});
  });
  tile('times',154,235,'#f8f3e9',(w,h)=>{
    rect(0,0,w,28,rouge);text('Bus times',77,15,21,snow,137);
    for(let i=0;i<4;i++){
      const y=34+50*i;rect(6,y,142,10,blue);text(['Monday – Friday','Saturday','Sunday','Night buses'][i],77,y+5,9,snow,135);
      for(let j=0;j<5;j++){rect(7,y+13+7*j,17,5,rouge);for(let k=0;k<13;k++)rect(28+9*k,y+13+7*j,3+rand()*4,4,'#555865');}
    }
  });
  tile('routes',244,362,snow,(w,h)=>{
    rect(0,0,w,36,rouge);text('Buses from here',122,19,24,snow,219);
    path([[-10,97],[57,97],[107,188],[244,188]],'#98caea',19);
    for(let i=0;i<6;i++){
      const x=14+i*35,y=55+i*31;path([[x,265],[x,y+19],[x+19,y],[270,y]],['#384c95',rouge,'#3a9373','#df8835','#8c5291','#76634e'][i],4);
      for(let k=0;k<7-i;k++){circle(x,251-26*k,4,ink);circle(x,251-26*k,2,snow);}
    }
    for(let i=0;i<5;i++)for(let j=0;j<11;j++)rect(8+46*i,278+j*7,29+rand()*12,4,j?'#58606d':rouge);
  });
  tile('atlas',324,382,'#213452',(w,h)=>{
    const x=a=>26+(a+370)*.68,y=b=>29+(b+429)*.76;
    rect(36,39,67,69,'#568268');rect(121,39,58,32,'#405f76');rect(60,218,42,57,'#568268');
    path([[355,133],[310,177],[310,270],[262,346],[166,348],[113,392]],'#428bb0',26);
    for(let i=0;i<17;i++){
      rect(0,14+21*i,310,1.6,'#65778c');rect(5+18*i,0,1.6,322,'#65778c');
    }
    for(const a of xs)rect(x(a)-3,26,6,310,bone);
    for(const b of zs)rect(23,y(b)-3,277,6,bone);
    for(const [title,u,v] of [['KING’S CROSS',155,16],['Primrose',69,65],['Hill',69,79],['OLD STREET',226,110],['OXFORD STREET',154,192],['PICCADILLY',156,271],['Whitehall',205,302],['THAMES',224,347]])text(title,u,v,12,bone,115);
    for(const [i,j] of [[1,2],[1,3],[2,0],[2,2],[2,3],[3,1]]){
      circle(x(xs[i]),y(zs[j]),8,rouge);circle(x(xs[i]),y(zs[j]),5,snow);rect(x(xs[i])-9,y(zs[j])-2,18,4,blue);
    }
    text('N',299,39,16,lemon,16);path([[299,5],[291,26],[299,21],[307,26]],lemon);
    rect(13,362,67,2,bone);text('100 m',45,372,10,bone,54);
  });
  tile('dot',48,48,null,()=>{circle(24,24,23,blue);circle(24,24,19,lemon);circle(24,24,11,blue);circle(24,24,7,lemon);});
  // Directions swap on the opposite face; the map itself stays north-up.
  for(const back of [0,1])guides.forEach(([, , , ,title,left,right],i)=>tile('guide'+i+back,224,146,blue,()=>{
    g.scale(224/272,146/178);rect(0,0,272,12,lemon);text(title,136,39,32,snow,251);
    for(const [n,str] of (back?[right,left]:[left,right]).entries()){
      const y=87+n*55;rect(9,y-27,254,1,'#8293a1');text(str,138,y,22,snow,193);
      g.save();g.translate(n?249:23,y);if(n)g.scale(-1,1);
      path([[-12,0],[0,-12],[0,-4],[12,-4],[12,4],[0,4],[0,12]],lemon);g.restore();
    }
  }));
  // Three hand-set travel prints: dawn on the hill, a theatre marquee,
  // and the Embankment at blue hour. The hanging pennants share their palette.
  for(let i=0;i<3;i++){
    const pale=['#f6dc87','#ffb36c','#7ce4dc'][i],dark=['#123d46','#341632','#102844'][i],mid=['#e17951','#ad1e46','#16728b'][i];
    tile('poster'+i,252,402,dark,(w,h)=>{
      rect(0,0,w,303,gradient(0,270,mid,pale));circle(i===0?174:112,122,76,bone);
      if(i===0){
        for(let n=0;n<64;n++){const t=174+rand()*36;rect(n*4,t,5,240-t,'#ba6146');}
        path([[0,207],[73,201],[223,213],[252,208],[252,290],[0,290]],'#598167');
        path([[0,264],[126,231],[252,213],[252,322],[0,322]],dark);
        for(const [x,y,r] of [[52,137,41],[10,110,17],[216,176,18]]){
          path([[x-5,261],[x-2,y],[x+3,y],[x+7,260]],dark);
          for(let n=0;n<19;n++)circle(x+rand()*r*1.7-r*.85,y-rand()*r,r*(.37+rand()*.24),dark);
        }
        for(let n=0;n<4;n++)path([[106+n*21,84-n*9],[113+n*21,89-n*9],[121+n*21,81-n*9]],dark,2);
      }else if(i===1){
        for(let n=-5;n<6;n++)path([[126,275],[118+n*43,0],[136+n*43,0]],'#fff5e66b');
        for(const s of sides){g.save();if(s<0){g.translate(252,0);g.scale(-1,1);}
          path([[0,0],[103,0],[85,99],[34,177],[58,286],[0,286]],mid);
          for(let n=0;n<3;n++)path([[32*n,0],[9+n*14,136],[19+n*6,177]],dark);g.restore();}
        for(const [x,y,r] of [[126,125,46],[73,165,13],[181,177,20],[145,53,9]]){
          path(Array.from({length:10},(_,j)=>[x+sin(j*PI/5)*r*(j%2?.43:1),y-cos(j*PI/5)*r*(j%2?.43:1)]),dark);
        }
        rect(0,225,w,67,dark);text('TONIGHT',126,253,41,pale,222);for(let j=0;j<16;j++)for(const y of [228,279])circle(6+16*j,y,3,bone);
      }else{
        for(let j=0;j<50;j++)rect(j*5,155+rand()*31,6,66,'#3a6076');
        for(const x of [155,207]){
          rect(x-10,111,21,128,dark);path([[x-16,115],[x,62],[x+16,115]],dark);rect(x-1,45,2,35,dark);
        }
        rect(158,126,49,9,dark);rect(0,205,w,13,dark);
        path([[0,197],[68,181],[116,150],[155,113]],dark,3);rect(0,218,w,85,mid);
        for(let j=0;j<120;j++)rect(rand()*w,222+rand()*62,rand()*41,rand()*4,j%4?dark:pale);
      }
      rect(0,283,w,119,dark);text(['PRIMROSE','WEST END','RIVERSIDE'][i],126,315,41,bone,232,'serif');
      text(['T H E   H I L L   A T   D A W N','A   N I G H T   A T   T H E   S H O W','F O L L O W   T H E   T I D E'][i],126,351,12,pale,220);
      text('L   O   N   D   O   N',126,380,14,bone,187);grain(w,h,3100);
    });
    tile('banner'+i,120,276,mid,(w,h)=>{
      rect(0,0,w,h,gradient(0,h,dark,mid));circle(60,94,47,pale);
      for(let j=0;j<6;j++){
        const a=j*PI/3;g.save();g.translate(60,94);g.rotate(a);
        path([[0,-7],[-12,-27],[0,-58],[12,-27]],j%2?mid:dark);g.restore();
      }
      text(['PARK','WEST','CITY'][i],60,190,35,bone,107,'serif');text(['L I F E','E N D','L I G H T S'][i],60,223,22,pale,105);rect(11,251,98,3,bone);
    });
  }
  tile('phone',340,48,bone,()=>text('T E L E P H O N E',170,26,43,ink,331,'serif'));
  tile('crown',118,78,null,()=>crown(59,44,1.18));
  tile('pull',68,36,ink,()=>text('PULL',34,19,25,bone,63));
  tile('kiosk',278,520,'#1d2d3a',(w,h)=>{
    rect(0,0,w,h,gradient(0,h,'#948568','#3c4e57'));rect(170,0,108,h,'#24333e');
    rect(60,35,104,110,bone);rect(60,35,104,24,blue);text('Payphone',112,48,16,bone,99);
    for(let j=0;j<11;j++)rect(66,68+j*6,50+rand()*41,3,slateCSS);
    rect(43,190,120,141,'#354245');rect(54,195,102,115,'#b1ada5');rect(65,207,80,27,'#21303d');
    for(let i=0;i<3;i++)for(let j=0;j<4;j++)rect(87+i*18,242+j*15,12,10,'#363a3a');
    rect(44,217,23,64,'#14171b');for(const y of [211,281])rect(37,y,39,23,ink);
    path([[56,302],[41,413],[56,437],[77,414],[94,310]],ink,5);
    for(let j=0;j<2;j++)path([[0,83+j*75],[278,0+j*75],[278,51+j*75],[0,213+j*75]],'#b6def52d');
    rect(0,0,10,h,'#0d1d28a0');grain(w,h,1700);
  });
  tile('mail',144,255,null,()=>{
    rect(6,0,132,30,rouge);text('Royal Mail',72,16,23,lemon,122,'serif');rect(6,39,132,95,bone);
    text('Last collection',72,55,17,ink,121);text('Monday to Friday',72,76,12,ink,120);text('6.30 pm',72,97,18,blue,110);
    text('Saturday  12 noon',72,119,12,ink,120);crown(72,174,.71);text('E II R',72,226,47,'#ffc863',131,'serif');
  });
  for(let i=0;i<2;i++)tile('walk'+i,64,72,null,()=>{
    circle(i?38:32,11,8,snow);path(i?[[39,64],[31,43],[37,25],[17,31],[13,43]]:[[24,65],[26,27],[38,27],[40,65]],snow,8);
    path(i?[[13,63],[31,43],[36,24],[42,35],[55,38]]:[[16,42],[17,26],[32,22],[47,26],[48,42]],snow,7);
  });
  tile('wait',84,132,ink,()=>{
    text('PUSH BUTTON',42,18,11,bone,77);text('WAIT',42,48,25,lemon,73);circle(42,93,23,'#cfcdbe');circle(42,93,18,'#38434a');
  });
  tile('disc',96,96,null,()=>{circle(48,48,47,snow);for(let x=3;x<96;x+=6)for(let y=3;y<96;y+=6)if(hypot(x-48,y-48)<45)circle(x,y,1.5,'#d2cfcb');});
  tile('shade',128,128,null,()=>{
    const f=g.createRadialGradient(64,64,0,64,64,64);
    for(const [t,a] of [[0,1],[.35,.8],[.6,.35],[.85,.07],[1,0]])f.addColorStop(t,`rgba(255,255,255,${a})`);
    rect(0,0,128,128,f);
  });
  let x=0,y=0,row=0;
  for(const {key,w,h,bg,draw} of tiles.sort((a,b)=>b.h-a.h)){
    if(x+w+12>size){x=0;y+=row;row=0;}
    if(y+h+12>size)throw Error('Street art sheet overflow at '+key);
    g.save();g.translate(x+6,y+6);if(bg)rect(-6,-6,w+12,h+12,bg);
    g.beginPath();g.rect(0,0,w,h);g.clip();draw(w,h);g.restore();
    uv[key]=[(x+6.5)/size,1-(y+5.5+h)/size,(x+5.5+w)/size,1-(y+6.5)/size];
    x+=w+12;row=max(row,h+12);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.name='Grid • enamel & letterpress';
  return {map,uv};
}

// Indexed strips. Each piece occupies one contiguous index interval. The
// selection buffer is repacked on travel, never on a clock or camera pan.
function stream(art,reflectance=0){
  const p=[],uv=[],rgb=[],fx=[],indices=[],pieces=[],colour=new T.Color();
  let start=0;
  function end(f,r=160){
    if(start===indices.length)return;
    pieces.push([f.x,f.z,r*r,start,indices.length]);start=indices.length;
  }
  function quad(a,b,c,d,k,key='plain',light=reflectance){
    const i=p.length/3;indices.push(i,i+1,i+2,i,i+2,i+3);p.push(...a,...b,...c,...d);
    const [l,bottom,r,t]=art.uv[key];
    if(key==='plain')for(let j=0;j<4;j++)uv.push((l+r)*.5,(bottom+t)*.5);
    else uv.push(l,bottom,r,bottom,r,t,l,t);
    colour.setHex(k);for(let j=0;j<4;j++){rgb.push(colour.r,colour.g,colour.b);fx.push(light);}
  }
  function flat(f,u,y,v,w,d,k,key,light){
    const l=u-w/2,r=u+w/2,F=v+d/2,B=v-d/2;
    quad(f.p(l,y,F),f.p(r,y,F),f.p(r,y,B),f.p(l,y,B),k,key,light);
  }
  function panel(f,u,y,v,w,h,k,key,light){
    const l=u-w/2,r=u+w/2,t=y+h/2,b=y-h/2;
    quad(f.p(l,b,v),f.p(r,b,v),f.p(r,t,v),f.p(l,t,v),k,key,light);
  }
  function box(f,u,y,v,w,h,d,k,light=0){
    const l=u-w*.5,r=u+w*.5,F=v+d*.5,B=v-d*.5,t=y+h*.5,b=y-h*.5;
    const a=f.p(l,b,F),e=f.p(r,b,F),i=f.p(r,b,B),o=f.p(l,b,B),A=f.p(l,t,F),E=f.p(r,t,F),I=f.p(r,t,B),O=f.p(l,t,B);
    quad(a,e,E,A,k,undefined,light);quad(e,i,I,E,k,undefined,light);quad(i,o,O,I,k,undefined,light);quad(o,a,A,O,k,undefined,light);
    quad(A,E,I,O,k,undefined,light);quad(o,i,e,a,k,undefined,light);
  }
  // Turned sections include their own flares, shoulders and caps.
  function turn(f,rings,n=8){
    const at=(j,y,r)=>f.p(r*sin((j-.5)*4*Q/n),y,r*cos((j-.5)*4*Q/n));
    for(let i=1;i<rings.length;i++){
      const [y,r,k,light]=rings[i-1],[Y,R]=rings[i];
      for(let j=0;j<n;j++)quad(at(j,y,r),at(j+1,y,r),at(j+1,Y,R),at(j,Y,R),k,undefined,light);
    }
  }
  function bar(f,a,b,r,k){
    const A=new T.Vector3(...f.p(...a)),B=new T.Vector3(...f.p(...b)),axis=B.clone().sub(A).normalize();
    const U=new T.Vector3(-axis.z,0,axis.x).normalize(),V=new T.Vector3().crossVectors(axis,U);
    const ring=(base,j)=>base.clone().addScaledVector(U,r*cos(j*PI/3)).addScaledVector(V,r*sin(j*PI/3)).toArray();
    for(let j=0;j<6;j++)quad(ring(A,j),ring(A,j+1),ring(B,j+1),ring(B,j),k);
  }
  function geometry(){
    const g=new T.BufferGeometry();g.setIndex(indices);
    for(const [name,data,n] of [['position',p,3],['uv',uv,2],['color',rgb,3],['civicLight',fx,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
    g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
  return {quad,flat,panel,box,turn,bar,geometry,end,pieces};
}
function batch(root,select,label,m,mat,order=0){
  const g=m.geometry(),mesh=new T.Mesh(g,mat);mesh.name=label;mesh.renderOrder=order;
  mesh.receiveShadow=!order;root.add(mesh);
  const pieces=m.pieces,idx=g.index,source=idx.array.slice();idx.setUsage(T.DynamicDrawUsage);
  select.push((x,z)=>{
    let n=0;
    for(const [X,Z,r,a,b] of pieces){
      if((x-X)**2+(z-Z)**2>r)continue;
      idx.array.set(source.subarray(a,b),n);n+=b-a;
    }
    mesh.visible=n>0;g.setDrawRange(0,n);
    if(n){idx.clearUpdateRanges();idx.addUpdateRange(0,n);idx.needsUpdate=true;}
  });
  return mesh;
}
function instances(root,select,label,proto,items,mat,range){
  const mesh=new T.InstancedMesh(proto.geometry(),mat,items.length);
  const matrices=items.map(f=>new T.Matrix4().makeRotationY(-f.a).setPosition(f.x,0,f.z));
  matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();mesh.receiveShadow=true;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.name=label;root.add(mesh);
  select.push((x,z)=>{
    let n=0;
    for(let i=0;i<items.length;i++)if((x-items[i].x)**2+(z-items[i].z)**2<range*range)mesh.setMatrixAt(n++,matrices[i]);
    mesh.count=n;mesh.visible=!!n;if(n)mesh.instanceMatrix.needsUpdate=true;
  });
}
function finishes(art,uniforms){
  const body=new LitMatte({map:art.map,vertexColors:true,alphaTest:.32});
  body.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    // One UK red / red+amber / green / amber cycle per junction. Both
    // pedestrian aspects share the all-red interval. Evaluate per vertex.
    s.vertexShader='attribute float civicLight; varying float civicGain; uniform float civicTime, civicNight;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      civicGain=civicLight*(.055+civicNight);
      #ifdef USE_INSTANCING
        if(civicLight<-.5){
          vec2 p=instanceMatrix[3].xz;
          vec2 junction=floor((p+vec2(425.,480.))/vec2(125.,111.));
          float t=mod(civicTime+dot(junction,vec2(13.,7.)),48.);
          float a=t-(abs(instanceMatrix[2].x)>.5?0.:20.);
          bool go=a>=2. && a<17.;
          bool amber=a>=17. && a<20.;
          bool walk=t>=41. && t<47.;
          bool lit=civicLight> -1.5 ? !go&&!amber : civicLight> -2.5 ? amber||(a>=0.&&a<2.) : civicLight> -3.5 ? go : civicLight> -4.5 ? !walk : walk;
          civicGain=lit?3.45:-1.;
        }
      #endif`);
    s.fragmentShader='varying float civicGain;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
      if(civicGain<-.5)diffuseColor.rgb=diffuseColor.rgb*.037+vec3(.005);
      totalEmissiveRadiance=diffuseColor.rgb*max(0.,civicGain);`);
  };
  const shadow=new T.MeshBasicMaterial({map:art.map,vertexColors:true,transparent:true,opacity:.64,depthWrite:false});
  // A pool is clipped to each surface, not projected through the kerb. Small
  // broken glints run towards the eye in rain. One pass, no scene lights.
  const glow=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexColors:true,uniforms,
    vertexShader:`attribute float civicLight; varying vec2 local; varying vec3 tint,world; varying float power;
      void main(){
        local=uv;world=position;tint=color;power=civicLight;
        vec4 v=modelViewMatrix*vec4(position,1.);
        if(power<0.)v.xy+=local*(-power);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`uniform float civicNight,civicRain; varying vec2 local; varying vec3 tint,world; varying float power;
      void main(){
        float d=dot(local,local);
        float mask=max(0.,1.-d);
        float a=mask*mask;
        if(power<0.) a*=.11/(.055+d*2.);
        else {
          vec2 toEye=cameraPosition.xz-world.xz;
          vec2 eye=toEye/max(.01,length(toEye));
          vec2 grit=floor(world.xz*vec2(23.,34.));
          float noise=fract(52.982*fract(dot(grit,vec2(.06711,.00583))));
          float fleck=mix(noise,.47,smoothstep(.2,1.,length(fwidth(world.xz))));
          float streak=abs(dot(local,vec2(-eye.y,eye.x)));
          float shine=max(0.,1.-streak*5.);
          a*=power*(.87+.13*fleck+civicRain*(.23+shine*shine*(.48+fleck*1.61)));
        }
        gl_FragColor=vec4(tint,a*civicNight);
        #include <colorspace_fragment>
      }`});
  return {body,shadow,glow};
}
// A clipped unit disc for the asphalt and its neighbour on the footway.
// Store signed disc coordinates instead of atlas UVs for this pass only.
function lightPass(){
  const uv={},m=stream({uv});
  function light(f,y,w,d,k,level,lo=-1,hi=1){
    const centre=f.p(0,y,0);
    // Keep UV axes in world XZ so that the wet glint turns towards the
    // viewer on both north-south and east-west streets.
    if(level<0){
      uv.pool=[-1,-1,1,1];m.quad(centre,centre,centre,centre,k,'pool',level);
    }else{
      const a=f.p(-w,y,hi*d),b=f.p(w,y,lo*d),X=min(a[0],b[0]),Z=min(a[2],b[2]),U=max(a[0],b[0]),V=max(a[2],b[2]);
      const W=abs(sin(f.a))>.5?d:w,D=W===w?d:w;
      uv.pool=[(X-f.x)/W,(V-f.z)/D,(U-f.x)/W,(Z-f.z)/D];
      m.quad([X,y,V],[U,y,V],[U,y,Z],[X,y,Z],k,'pool',level);
    }
  }
  return {m,light};
}

function lamp(m){
  const f=frame(0,0),{turn,bar,box}=m;
  turn(f,[[0,.157,black],[.13,.157,iron],[.18,.129,slate],[.97,.124,black],[1.02,.133,iron],[1.09,.09,slate],[5.99,.06,iron],[6.03,.079,black],[6.21,.079,iron],[6.25,.06,slate],[6.39,.04,black],[6.42,0]]);
  // Swept bracket and diagonal stay, rain lip over the prismatic bowl.
  bar(f,[0,6.18,0],[0,6.68,.75],.063,slate);bar(f,[0,6.68,.75],[0,6.87,1.67],.059,slate);
  bar(f,[0,6.87,1.67],[0,6.87,2.3],.05,slate);bar(f,[0,5.82,0],[0,6.77,1.22],.029,iron);
  box(f,0,6.88,2.35,.43,.108,.83,slate);box(f,0,6.948,2.36,.35,.067,.68,iron);
  box(f,0,6.817,2.35,.453,.04,.848,black);box(f,0,6.741,2.35,.36,.116,.736,0xffd598,4.38);
  box(f,0,6.674,2.35,.291,.028,.56,0xffecbd,5.1);
  box(f,0,.613,.125,.087,.39,.015,black);box(f,0,.62,.135,.067,.34,.01,iron);
}
function trafficHead(m){
  const f=frame(0,0),g=f.at(0,0,-Q),{box,panel,turn}=m;
  turn(f,[[0,.098,black],[.19,.098,iron],[.23,.068,slate],[2.15,.065,black],[2.18,.064,slate],[3.56,.06,black],[3.6,0]],7);
  box(f,0,2.99,.09,.498,1.19,.065,black);panel(f,0,2.99,.126,.473,1.153,0xeeeada);
  box(f,0,2.99,.183,.405,1.081,.104,0x10191b);
  for(let i=0;i<3;i++){
    const y=3.34-i*.35;
    panel(f,0,y,.238,.294,.294,0x364143,'disc');panel(f,0,y,.241,.254,.254,[0xff1e0b,0xff9d00,0x00fb98][i],'disc',-1-i);
    // Rolled black lens hood. Kept shallow so the aspects read obliquely.
    for(let j=0;j<6;j++){
      const p=(l,z)=>f.p(.153*sin((l-3)*.47),y+.153*cos((l-3)*.47),z);
      const a=p(j,.232),b=p(j+1,.232),c=p(j+1,.385),d=p(j,.385);
      m.quad(a,d,c,b,black);m.quad(a,b,c,d,0x0d1216);
    }
  }
  box(g,0,2.097,.136,.286,.556,.175,black);
  for(let i=0;i<2;i++)panel(g,0,2.22-i*.25,.226,.213,.226,i?0x18ff98:0xff2812,'walk'+i,-4-i);
  box(g,0,1.111,.105,.194,.327,.149,0xffb71e);panel(g,0,1.111,.182,.165,.269,white,'wait',.29);
}
function belisha(m,f){
  const rings=[[0,.095,black],[.25,.095,iron]];
  for(let j=0;j<8;j++)rings.push([.29+j*.259,.064,j%2?black:chalk]);
  rings.push([2.365,.071,black],[2.425,.104,0xffac16,1.93],[2.51,.165,0xffad14,2.2],[2.62,.173,0xffb722,2.31],[2.722,.118,0xffb61b,2.21],[2.76,0]);
  m.turn(f,rings,10);
}
function pillar(m,f){
  m.turn(f,[[0,.28,black],[.185,.28,iron],[.211,.259,black],[.25,.255,ruby],[.265,.253,red],[1.182,.253,ruby],[1.2,.271,scarlet],[1.22,.27,ruby],[1.24,.31,red],[1.288,.31,scarlet],[1.306,.28,red],[1.354,.179,red],[1.369,0]],16);
  m.box(f,0,1.072,.252,.321,.082,.039,black);m.box(f,0,1.132,.258,.369,.039,.099,red);
  m.panel(f,0,.732,.256,.216,.484,white,'mail',.091);
}
function kiosk(m,f){
  const {box,panel,quad}=m;
  for(const [y,w,h,k] of [[.057,.976,.114,black],[.138,.939,.055,ruby],[.186,.921,.048,red],[2.037,.942,.067,ruby],[2.094,.973,.049,red],[2.194,.926,.16,red],[2.296,.985,.044,scarlet]])box(f,0,y,0,w,h,w,k);
  const dome=(q,x,z)=>q.p(.485*x,2.569-.124*(x*x+z*z),.485*z);
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){
    const x=i/3-1,z=j/3-1,X=x+1/3,Z=z+1/3;
    quad(dome(f,x,Z),dome(f,X,Z),dome(f,X,z),dome(f,x,z),red);
  }
  for(let i=0;i<4;i++){
    const q=f.at(0,0,i*Q);
    for(let j=0;j<6;j++){
      const x=j/3-1,X=x+1/3;
      quad(q.p(.485*x,2.315,.485),q.p(.485*X,2.315,.485),dome(q,X,1),dome(q,x,1),red);
    }
    panel(q,0,2.371,.487,.16,.102,white,'crown',.18);
    box(q,0,2.194,.465,.816,.162,.019,ruby);panel(q,0,2.194,.478,.777,.126,white,'phone',1.62);
    box(q,.41,1.106,.41,.113,1.811,.113,red);box(q,.453,1.106,.453,.041,1.812,.041,scarlet);
    box(q,.41,.273,.41,.132,.15,.132,ruby);
    if(i===2){box(q,0,1.108,.395,.739,1.813,.119,red);continue;}
    panel(q,0,1.107,.407,.743,1.804,white,'kiosk',.5);
    for(const s of sides){box(q,.176*s,1.107,.43,.026,1.82,.05,red);box(q,.336*s,1.107,.439,.061,1.82,.041,red);}
    for(let j=0;j<9;j++)box(q,0,.227+j*.219,.43,.732,j%8?.033:.059,.048,red);
    if(i===0){
      box(q,.312,1.083,.473,.077,.31,.028,ruby);box(q,.319,1.064,.506,.026,.188,.055,gold);
      panel(q,.312,1.205,.49,.074,.04,white,'pull');
    }
  }
}

function busStop(m,f,i){
  const {panel,turn,box}=m;
  turn(f,[[0,.092,black],[.14,.092,iron],[.2,.055,slate],[.849,.055,red],[1.799,.055,slate],[3.43,.051,black],[3.45,0]]);
  box(f,0,2.778,0,.598,.84,.118,iron);box(f,0,1.407,0,.331,.51,.123,ruby);
  for(const a of [0,PI]){
    const q=f.at(0,0,a);
    panel(q,0,2.778,.062,.576,.813,white,'flag'+i,.26);
    panel(q,0,3.393,.058,.366,.366,white,'letter'+i,.32);
    panel(q,0,1.407,.065,.305,.476,white,'times',.17);
  }
}
function canopy(m,f,i){
  const {box,panel}=m;
  // Narrow cantilever stop: vacant through-view behind the red perch.
  for(const s of sides){
    box(f,s*1.415,1.132,-.466,.084,2.264,.089,iron);
    box(f,s*1.415,.076,-.466,.139,.152,.135,black);
    box(f,s*1.415,2.212,0,.078,.098,1.15,slate);
    m.bar(f,[s*1.415,1.926,-.466],[s*1.415,2.226,-.075],.028,iron);
    box(f,s*1.439,.753,-.463,.104,.039,.112,red);
  }
  box(f,0,2.311,0,3.58,.092,1.253,slate);box(f,0,2.366,0,3.616,.067,1.266,red);
  box(f,0,2.418,0,3.493,.037,1.151,iron);
  box(f,0,2.237,.156,2.46,.053,.15,0xfff1ce,1.9);
  for(const x of [-.67,.79])box(f,x,.257,-.212,.066,.514,.079,slate);
  box(f,.06,.499,-.21,2.011,.104,.315,ruby);box(f,.06,.568,-.21,2.054,.058,.327,red);
  box(f,0,1.102,-.466,2.82,.053,.064,iron);box(f,0,1.841,-.466,2.82,.031,.05,trim);
  box(f,.739,1.465,-.462,.508,.765,.09,slate);panel(f,.739,1.465,-.413,.474,.725,white,'routes',.57);
  const ad=f.at(-1.455,.024,Q);
  box(ad,0,1.138,0,1.105,1.797,.112,black);
  for(const a of [0,PI])panel(ad.at(0,0,a),0,1.138,.061,1.014,1.673,white,'poster'+i,.91);
}
function wayfinder(m,f,i){
  const {box,panel}=m;
  box(f,0,.089,0,.717,.178,.245,black);box(f,0,1.16,0,.697,2.186,.154,0x172b46);
  box(f,0,2.272,0,.713,.071,.169,0xffcc0f,.32);
  for(const s of sides)box(f,s*.345,1.165,0,.019,2.18,.171,iron);
  const dx=((26+(f.x+370)*.68)/324-.5)*.646,dy=(.5-(29+(f.z+429)*.76)/382)*.81;
  for(const a of [0,PI]){
    const q=f.at(0,0,a);
    panel(q,0,1.376,.08,.646,.81,white,'atlas',.66);panel(q,dx,1.376+dy,.084,.041,.041,white,'dot',.75);
    panel(q,0,2.003,.08,.646,.426,white,'guide'+i+(a===0?0:1),.64);
    panel(q,0,.611,.08,.419,.623,white,'routes',.25);
  }
}
function dressLamp(m,f,id,banner,speed){
  const {box,panel}=m;
  if(id!=null){
    const w=names[id][0].length>15?2.025:1.804;
    box(f,0,2.733,0,w,.432,.177,slate);
    for(const a of [0,PI])panel(f.at(0,0,a),0,2.733,.092,w-.035,.405,white,'plate'+id,.245);
  }
  if(banner!=null){
    const q=f.at(0,0,Q);
    for(const y of [3.62,5.32])box(q,.439,y,0,.978,.049,.049,iron);
    for(const s of sides)panel(q.at(0,0,s===1?0:PI),s*.49,4.473,.012,.733,1.681,white,'banner'+banner,.21);
  }
  if(speed){
    const q=f.at(0,0,Q);
    panel(q,0,3.481,.095,.703,.703,white,'twenty',.135);panel(q.at(0,0,PI),0,3.481,-.083,.703,.703,trim,'disc');
  }
}

// Geometry rather than a road-sized transparent decal: only paint pixels
// cost fill, and the parent's tarmac, sky and puddles remain visible between.
function stripe(m,f,x1,z1,x2,z2,width,k=chalk){
  const dx=x2-x1,dz=z2-z1,L=hypot(dx,dz),u=-dz*width/(2*L),v=dx*width/(2*L);
  m.quad(f.p(x1+u,paint,z1+v),f.p(x2+u,paint,z2+v),f.p(x2-u,paint,z2-v),f.p(x1-u,paint,z1-v),k,'line');
}
function hatching(m,f){
  const d=6.305;
  for(const s of sides){
    for(let j=-3;j<=3;j++){
      const q=d*j*.5,a=max(-d,q-d),b=min(d,q+d);
      stripe(m,f,a,s*(a-q),b,s*(b-q),.142,yellow);
    }
    stripe(m,f,-d,s*d,d,s*d,.167,yellow);stripe(m,f,d*s,-d,d*s,d,.167,yellow);
  }
}
const edgeLines=[6.024,6.234];
function corner(m,f){
  // Tangency is at 6.45 + 4.0. Increase the radii by the paint offsets.
  for(const edge of edgeLines){
    const pt=(j,side)=>{
      const r=10.45-edge+.052*side;
      return f.p(10.45-r*sin(j*Q/10),paint,10.45-r*cos(j*Q/10));
    };
    for(let j=0;j<10;j++)m.quad(pt(j,1),pt(j+1,1),pt(j+1,-1),pt(j,-1),ochre,'line');
  }
}
function textureCrossing(m,f,zebra=false){
  for(const s of sides){
    const q=f.at(0,0,s===1?0:PI);
    m.flat(q,0,.012,7.032,3.25,.852,white,'tactile');
    m.flat(q,0,paint+.003,5.504,2.743,.432,chalk,'look');
    if(!zebra)for(let j=0;j<18;j++)m.flat(q,1.729,paint,-5.86+j*.69,.205,.192,chalk);
  }
}
function zebraPaint(m,f){
  textureCrossing(m,f,true);
  for(let j=-5;j<=5;j++)m.flat(f,0,paint,j*.952,3.36,.479,chalk,'line');
  for(const s of sides){
    const q=f.at(0,0,s===1?0:PI);
    stripe(m,q,2.515,.328,2.515,5.897,.209);
    for(const d of [-1,0,1]){
      const v=d*5.801;
      for(let j=0;j<8;j++){
        const a=j%2?-.235:.235;
        stripe(m,q,3.017+j*1.94,v+a,3.017+(j+1)*1.94,v-a,.113);
      }
    }
  }
}
function approach(m,f,through,left,right,controlled){
  // Each radial frame looks OUT of the junction: the arriving half is +v.
  if(controlled){
    textureCrossing(m,f.at(12.955));stripe(m,f,15.54,.073,15.54,5.883,.255);
  }
  const turn=through?[left?'bothL':'straight',right?'bothR':'straight']:[left?'left':'right',right?'right':'left'];
  for(let lane=0;lane<2;lane++){
    const q=f.at(22.31,lane===0?4.682:1.601,-Q);
    m.flat(q,0,paint,0,1.735,4.45,chalk,turn[lane]);
  }
}
function stand(m,f,taxi){
  // Local +u points along traffic, so the waiting lane is always -v.
  const d=taxi?13:10,k=yellow;
  stripe(m,f,-d,-6.147,d,-6.147,.276,k);
  for(const side of sides)for(let j=0;j<3;j++)stripe(m,f,side*d,-5.95+j*.916,side*d,-5.336+j*.916,.136,k);
  for(let x=-d;x<d;x+=2)stripe(m,f,x,-3.385,x+1.049,-3.385,.141,k);
  if(taxi){
    for(const t of [-6,6])m.flat(f.at(t,-4.747,Q),0,paint,0,2.106,2.819,k,'TAXIS');
  }else{
    for(const j of [-1,1])m.flat(f.at(1.41*j,-4.706,Q),0,paint,0,1.918,2.407,k,j===1?'BUS':'STOP');
  }
}
function omit(a,b,cuts,draw){
  let start=a;
  for(const [l,r] of cuts.sort((u,v)=>u[0]-v[0])){
    if(l>start&&start<b)draw(start,min(l,b));start=max(start,r);
  }
  if(start<b)draw(start,b);
}
function stretch(m,f,a,b,tail,bays,zebras){
  const A=a+10.45,B=tail?b:b-10.45;
  const exclude=zebras.map(u=>[u-18.63,u+18.63]);
  for(const s of sides){
    const cuts=bays.filter(q=>q.s===s).map(({u,d})=>[u-d-.16,u+d+.16]);
    omit(A,B,[...cuts,...exclude],(l,r)=>{
      for(const v of edgeLines)for(let x=l;x<r;x+=8)stripe(m,f,x,v*s,min(r,x+8),v*s,.104,ochre);
    });
    for(let u=A+8+(s+1)*4;u<B-2;u+=25.6){
      if(!bays.some(q=>q.s===s&&abs(u-q.u)<q.d+1))m.flat(f,u,road+.005,s*5.772,.524,.333,white,'grate');
    }
    const x=(a+b)*.5+s*9.7;
    if(!zebras.some(u=>abs(x-u)<18.8))m.flat(f,x,road+.005,s*2.275,.734,.734,white,'cover');
  }
  omit(a+15.64,tail?b:b-15.64,exclude,(l,r)=>{
    const n=max(1,round((r-l)/6)),spacing=(r-l)/n;
    for(let j=0;j<n;j++){
      const x=l+(j+.5)*spacing;
      const dash=min(spacing*.74,(j<2||j>=n-2)?4.035:2.088);
      stripe(m,f,x-dash/2,0,x+dash/2,0,.152);
      for(const s of sides)if(!bays.some(q=>q.s===s&&abs(x-q.u)<q.d+1.25)){
        stripe(m,f,x-spacing*.18,3.182*s,x+spacing*.18,3.182*s,.107);
      }
    }
  });
  m.end(f.at((a+b)*.5),199+(b-a)*.4);
}

const zebras=[[0,0,-181],[0,2,-44],[0,3,-295],[1,0,-368],[1,1,-367],[1,2,-151]];
const boxes=[[1,0],[2,1],[1,2],[2,2],[1,3],[2,3],[3,1]];
function streetName(axis,i,u){
  if(axis)return [6,7,u> -92?9:8,u> -217?11:10][i];
  return [0,u< -240?1:2,3,u< -115?4:5][i];
}
export function streetKit(scene,ctx){
  const root=new T.Group();root.name='London • on the kerb';scene.add(root);
  const art=graphics(),uniforms={civicNight:{value:ctx.u.night.value},civicTime:{value:0},civicRain:{value:0}};
  // A little light returned by retroreflective paint keeps crossings legible
  // at night in the gaps between the lamp pools.
  const mat=finishes(art,uniforms),paintwork=stream(art,.047),solid=stream(art),shade=stream(art),{m:glow,light}=lightPass();
  const blockers=[],lamps=[],signals=[],select=[],bays=[];
  function clear(f,r){
    return !shops.some(([x,z])=>abs(x-f.x)<6.1+r&&abs(z-f.z)<9.4)&&
      !blockers.some(([x,z,R])=>(f.x-x)**2+(f.z-z)**2<(r+R+.36)**2);
  }
  function base(f,r,w=.82,d=w){
    blockers.push([f.x,f.z,r]);
    shade.flat(f,0,.016,0,w,d,0x161514,'shade');shade.end(f,92);
  }
  function drawBay(axis,i,u,s,taxi=false){
    const d=taxi?13:10,f=axes(axis,i,u).at(0,0,s<0?0:PI);
    bays.push({axis,i,u,s,d});stand(paintwork,f,taxi);paintwork.end(f,183);
  }
  // A missing arm is not a continuation. This also handles the two blind
  // elbows at the north end without leaving a floating crosswalk or light.
  for(const [i,x] of xs.entries())for(const [j,z] of zs.entries()){
    const f=frame(x,z),arms=[i<3,true,i>0,j>0],controlled=arms.filter(Boolean).length>2;
    if(boxes.some(([a,b])=>a===i&&b===j))hatching(paintwork,f);
    for(let k=0;k<4;k++){
      const q=f.at(0,0,k*Q),left=arms[(k+1)%4],through=arms[(k+2)%4],right=arms[(k+3)%4];
      if(!arms[k]){
        if(left&&right)for(const edge of edgeLines)stripe(paintwork,q,edge,-10.45,edge,10.45,.104,ochre);
        continue;
      }
      if(left)corner(paintwork,q);
      approach(paintwork,q,through,left,right,controlled);
      if(!controlled)continue;
      for(const side of sides){
        const post=q.at(side===1?14.954:10.862,side*7.406,-side*Q);
        signals.push(post);base(post,.145,.654);
      }
    }
    paintwork.end(f,207);
  }
  for(const [axis,i,u] of zebras){
    const f=axes(axis,i,u);zebraPaint(paintwork,f);paintwork.end(f,189);
    for(const s of sides){
      const post=f.at(s*2.121,s*7.356);base(post,.133,.64);belisha(solid,post);solid.end(post,152);
      light(post,2.59,0,0,0xff9422,-.57);glow.end(post,123);
    }
  }
  drawBay(0,0,-297,-1,true);
  stops.forEach(([axis,i,u,s,,,,,poster],index)=>{
    const f=axes(axis,i,u).at(0,s*7.684,s<0?0:PI),flag=f.at(0,.153,Q);
    drawBay(axis,i,u+5*s,s);base(flag,.158,.67);busStop(solid,flag,index);solid.end(flag,155);
    if(poster<0)return;
    const shed=f.at(-3.035,-.022);
    canopy(solid,shed,poster);solid.end(shed,164);
    // Just the two uprights, perch and illuminated end panel are solid.
    for(const x of [-1.415,1.415])base(shed.at(x,-.466),.114,.59);
    for(const x of [-.75,-.21,.33,.87])base(shed.at(x,-.21),.284,.919,.713);
    for(const z of [-.31,.024,.358])base(shed.at(-1.455,z),.213,.727);
    light(shed,.024,2.58,1.148,0xffdba2,.186);glow.end(shed,116);
  });
  guides.forEach(([axis,i,u,s],j)=>{
    const f=axes(axis,i,u).at(0,s*7.745);
    base(f,.366,1.276,.746);wayfinder(solid,f,j);solid.end(f,129);
  });
  // K6s in pairs at the station and Piccadilly; single kiosks on the
  // shopping streets. Doors open to the footway, never to the carriageway.
  const kiosks=[[0,0,-258,-1],[0,0,-256.36,-1],[0,1,-141,1],[0,2,-267,1],[0,2,-86,-1],
    [0,3,-192,-1],[0,3,-190.36,-1],[0,3,-141,1],[1,1,-221,-1],[1,2,-59,1],[1,3,-336,-1]];
  for(const [axis,i,u,s] of kiosks){
    const f=axes(axis,i,u).at(0,7.754*s,s<0?PI:0);
    if(!clear(f,.596))continue;
    base(f,.596,2.16);kiosk(solid,f);solid.end(f,174);
    light(f,.021,1.735,1.283,0xffbd71,.172);glow.end(f,98);
  }
  // A working payphone in Jubilee Square. The id and physical location are
  // shared with its sound and interaction; it isn't a painted background.
  const booth=frame(boxPhone.x,boxPhone.z,-.38);
  base(booth,.625,2.71);kiosk(solid,booth);solid.end(booth,153);
  light(booth,.018,1.68,1.68,0xfe802e,.263);light(booth,2.32,0,0,0xffde98,-.432);glow.end(booth,119);
  const {canvas,uv}=localPrinter(),map=new T.CanvasTexture(canvas);map.name='Last bus • local notices';map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const job={uv,map},press=stream(job);
  printRound({frame,base,solid,press,light,glow,tills});
  batch(root,select,'Old Street • printed matter',press,finishes(job,uniforms).body);
  const mail=[[0,0,-337,1],[0,0,-137,-1],[0,1,-267,1],[0,1,-65,-1],[0,2,-341,1],[0,2,-197,-1],
    [0,3,-271,-1],[0,3,-151,1],[1,0,-336,-1],[1,1,-139,1],[1,2,-245,-1],[1,3,-56,1]];
  for(const [axis,i,u,s] of mail){
    const f=axes(axis,i,u).at(0,7.651*s,s<0?PI:0);
    if(!clear(f,.293))continue;
    base(f,.293,1.219);pillar(solid,f);solid.end(f,119);
  }
  // Each link owns its paint and standards. Stagger the bracket arms across
  // the road, then slide a standard along its own kerb to clear an entrance.
  for(const axis of [0,1])for(let i=0;i<4;i++){
    const f=axes(axis,i),nodes=axis?[...zs,-29]:xs;
    for(let j=1;j<nodes.length;j++){
      const a=nodes[j-1],b=nodes[j],tail=b===-29;
      const bs=bays.filter(q=>q.axis===axis&&q.i===i&&q.u>a&&q.u<b);
      const crossing=zebras.filter(([ax,n,u])=>ax===axis&&n===i&&u>a&&u<b).map(q=>q[2]);
      stretch(paintwork,f,a,b,tail,bs,crossing);
      const count=tail?2:round((b-a-40)/22)+1;
      for(let n=0;n<count;n++){
        const s=(n+i+j+axis)%2?1:-1,anchor=a+19+n*(b-a-(tail?28:38))/(count-1);
        for(const shift of [0,2,-2,4,-4,6,-6,8,-8,10,-10,12,-12]){
          const u=anchor+shift,q=f.at(u,s*7.489,s===1?PI:0);
          if(u<a+17.8||u>b-(tail?8.2:17.8)||crossing.some(t=>abs(t-u)<4.3)||!clear(q,1.06))continue;
          base(q,.174,.921);lamps.push(q);
          const id=n===0||(!tail&&n===count-1)?streetName(axis,i,u):null;
          const banner=n>0&&!tail&&n<count-1&&(i===1||i===2||(!axis&&i===3))&&n%2===1?(axis?j===1?0:1:i===1?2:1):null;
          const speed=banner===null&&n===1&&(i+j)%2===0;
          dressLamp(solid,q,id,banner,speed);solid.end(q,161);
          const head=q.at(0,2.35);
          light(head,6.733,0,0,0xffb65a,-1.162);
          light(head,road+.022,8.12,6.87,0xffb05c,.173,-1.311/6.87,1);
          light(head,.022,8.12,6.87,0xffb96a,.131,-1,-1.311/6.87);
          glow.end(head,182);break;
        }
      }
    }
  }
  const post=stream(art),head=stream(art);lamp(post);trafficHead(head);
  instances(root,select,'Swept iron standards',post,lamps,mat.body,201);
  instances(root,select,'Junctions • stop & go',head,signals,mat.body,196);
  batch(root,select,'Road paint • studs & blister paving',paintwork,mat.body);
  batch(root,select,'Letters • shelters & street furniture',solid,mat.body);
  batch(root,select,'Footing shade',shade,mat.shadow,1);
  const pools=batch(root,select,'Sodium • pools & coronas',glow,mat.glow,2);
  let lastX=Infinity,lastZ=Infinity;
  function update({time=0,night=ctx.u.night.value,wet=0,reduced=false,camera}){
    uniforms.civicTime.value=reduced?8:time;uniforms.civicNight.value=night;uniforms.civicRain.value=wet;
    if(camera){
      const {x,z}=camera.position;
      if((lastX-x)**2+(lastZ-z)**2>9){
        for(const cull of select)cull(x,z);
        lastX=x;lastZ=z;
      }
    }
    pools.visible=night>.006&&pools.geometry.drawRange.count>0;
  }
  return {blockers,update};
}
