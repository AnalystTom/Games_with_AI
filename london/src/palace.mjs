import * as T from 'three';

// Palace of Westminster. Metric setting-out from the supplied OpenStreetMap
// extract (© OpenStreetMap contributors); drawn details after the restored
// north front, Barry's river elevation and Pugin's four Great Clock dials.
// No network, fonts or image files required. X right, Y height, +Z out of a facade.
const pi = Math.PI, tau = 2*pi, {sin, cos} = Math;
function canvas(w,h=w) {
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  return c.getContext('2d', {willReadFrequently:true});
}
function texture(g,repeat=false) {
  const t=new T.CanvasTexture(g.canvas); t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=4;
  if(repeat) t.wrapS=t.wrapT=T.RepeatWrapping;
  return t;
}
function gradient(g,x,y,X,Y,...cols) {
  const p=g.createLinearGradient(x,y,X,Y);
  cols.forEach((v,i)=>p.addColorStop(i/(cols.length-1),v)); return p;
}
function pencil(g) {
  const paint=(fill,ink,w)=>{
    if(fill){g.fillStyle=fill;g.fill()}
    if(ink){g.lineWidth=w;g.strokeStyle=ink;g.stroke()}
  };
  const line=(pts,ink,w,fill)=>{
    g.beginPath();g.moveTo(...pts[0]); for(let i=1;i<pts.length;i++) g.lineTo(...pts[i]);
    if(fill)g.closePath();paint(fill,ink,w);
  };
  const ring=(x,y,r,ink,w,fill)=>{g.beginPath();g.arc(x,y,r,0,tau);paint(fill,ink,w)};
  const rose=(x,y,r,n,ink,edge,base)=>{
    g.save(); g.translate(x,y); ring(0,0,r,edge,r*.12,base);
    for(let i=0;i<n;i++){
      g.rotate(tau/n);ring(0,-r*.54,r*.31,ink,r*.09,edge);
      line([[0,0],[-r*.18,-r*.48],[0,-r*.8],[r*.18,-r*.48]],null,0,ink);
    }
    ring(0,0,r*.25,edge,r*.075,ink);g.restore();
  };
  return {line,ring,rose,paint};
}

// Drawn as one enamelled assembly: spandrels, milk glass, gilded leading,
// raised blue castings. The outer two rings enclose the 60 minute divisions.
function greatClock() {
  const g=canvas(1536), {ring,line,rose}=pencil(g);
  g.scale(1.5,1.5);g.translate(512,512);
  const blue='#061d3b', lapis='#123966', shadow='#502c13',gold='#ffda70',
    gilt=gradient(g,-460,-450,460,430,'#ffe193','#c68623','#fff1a2','#ae661e','#f9db70');
  g.fillStyle=gilt;g.fillRect(-512,-512,1024,1024);
  for(let k=0;k<4;k++){
    g.rotate(pi/2);
    line([[-499,-499],[0,-499],[-148,-470],[-285,-418],[-414,-294],[-471,-153],[-499,0]],shadow,5,'#884619');
    for(let j of [1,-1]){
      g.save();if(j<0)g.transform(0,1,1,0,0,0);
      for(let d of [0,11]){
        g.beginPath();g.moveTo(-480,-358);g.bezierCurveTo(-525+d,-195,-301+d,-480,-190,-490);
        g.bezierCurveTo(-374,-506,-380,-463+d,-347,-444);g.strokeStyle=gold;g.lineWidth=5;g.stroke();
      }
      for(let i=0;i<3;i++) ring(-321+i*27,-469-i*6,14-i*3,gold,4,'#64350d');
      g.restore();
    }
    ring(-416,-416,77,gold,6,'#8f551a');
    rose(-416,-416,67,4,gold,'#7d4118','#125291');rose(-416,-416,43,8,gilt,shadow,'#ffc641');
    ring(-416,-425,11,'#ffde52',3,'#fff4af');
  }
  const glass=g.createRadialGradient(-80,-120,45,0,0,484);
  glass.addColorStop(0,'#fffef2');glass.addColorStop(.78,'#f8f4e7');glass.addColorStop(1,'#dedfd8');
  ring(0,0,489,shadow,16,gold);ring(0,0,479,'#a96a20',6,glass);
  const repeat=(n,fn)=>{g.save();for(let i=0;i<n;i++){fn(i);g.rotate(tau/n)}g.restore()};
  repeat(12,()=>{
    const point=(r,a)=>[r*sin(a),-r*cos(a)];
    for(const s of [-1,1]){
      const p=(r,d)=>point(r,s*pi*d/180);
      g.beginPath();g.moveTo(...p(0,0));g.bezierCurveTo(...p(70,-20),...p(105,15),...p(118,15));
      g.quadraticCurveTo(...p(141,5),...p(174,7.5));g.lineTo(...p(220,0));g.lineTo(...p(258,7.5));
      g.moveTo(...p(118,15));g.lineTo(...p(172,15));g.lineTo(...p(212,8));g.lineTo(...p(258,15));
      g.moveTo(...p(174,7.5));g.lineTo(...p(212,8));g.lineTo(...p(220,0));
      g.lineWidth=2.45;g.strokeStyle='#a37b39';g.stroke();
    }
    ring(0,-54,14,'#996d2b',2.7);line([[0,-67],[0,-257]],'#6c5c3a',1.7);
  });
  for(const [r,w] of [[259,10],[275,6],[371,11],[383,5],[410,7],[452,7],[477,7]]) ring(0,0,r,blue,w);
  repeat(60,i=>{
    line([[0,-281],[0,-371]],'rgba(41,50,69,.43)',1.55);
    line([[0,-404],[0,-458]],blue,7.5);
    for(const y of [-404,-458]) ring(0,y,4.6,null,0,lapis);
    if(i%5===0){
      for(let j=0;j<4;j++){
        g.save();g.translate(0,-431);g.rotate(j*pi/2);
        const r=j%2?20:42;
        line([[-6,0],[-5,-r+10],[-11,-r+9],[0,-r],[11,-r+9],[5,-r+10],[6,0]],null,0,blue);g.restore();
      }
      ring(0,-431,9,blue,3,lapis);
    }
  });
  // Denison dial, not a generic clock font: IV, tapered strokes, lozenge feet.
  const labels=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  repeat(12,i=>{
    const text=labels[i];let step=text.length===4?18:20;
    const sizes=Array.from(text,c=>c==='I'?step:37);
    let start=-sizes.reduce((a,b)=>a+b,0)/2;
    const stroke=(a,b,t)=>{
      const x=a*1.09,u=b*.91;
      line([[x,-363],[u,-284]],blue,t);
      for(const [y,xx] of [[-362,x],[-284,u]])
        line([[xx-9,y],[xx,y-9],[xx+9,y],[xx,y+9]],null,0,blue);
    };
    for(let j=0;j<text.length;j++){
      const x=start+sizes[j]/2;start+=sizes[j];
      if(text[j]==='I')stroke(x,x,10);
      else if(text[j]==='X'){stroke(x-12,x+12,10);stroke(x+12,x-12,5)}
      else {stroke(x-13,x,10);stroke(x+13,x,6)}
    }
  });
  function pointer(short) {
    const g=canvas(512),{line}=pencil(g);g.scale(.5,.5);g.translate(512,512);
    g.save();g.shadowColor='rgba(18,21,27,.56)';g.shadowOffsetX=3;g.shadowOffsetY=3;g.shadowBlur=2;
    const fill=gradient(g,-18,0,18,0,'#072247','#245885','#0c2f57','#02142c');
    const half=short?[[0,-331],[13,-290],[34,-256],[40,-220],[29,-207],[15,-206],[14,-120],[25,-96],[14,-98],[24,-69],[23,40],[40,83],[18,78],[0,101]]:
      [[0,-473],[9,-451],[12,-240],[16,-67],[22,-35],[22,19],[16,62],[39,96],[18,96],[0,117]];
    const points=half.concat(half.slice(1,-1).reverse().map(([x,y])=>[-x,y]));
    line(points,blue,4,fill);g.shadowColor='transparent';
    line([[-4,-22],[-3,short?-290:-453]],'#4a7794',2.2);g.restore();
    return texture(g);
  }
  ring(0,0,31,blue,6,lapis);ring(0,0,22,'#35638c',3,blue);ring(-5,-7,10,null,0,lapis);
  return {enamel:texture(g),hours:pointer(true),minutes:pointer(false)};
}

// Tiling Anston limestone and overlapping cast iron sheets. Multiple scales of
// seamless noise carry soot, rain runs and pitting across the individual beds.
function surface(random,metal=false) {
  const n=metal?512:1024, g=canvas(n);
  const tint=metal?['#687275','#424c50','#505b61']:['#f8efe2','#ece3d3','#e3d9c7'];
  g.fillStyle=tint[1];g.fillRect(0,0,n,n);
  const bh=metal?64:32,bw=metal?40:83;
  for(let y=0;y<n;y+=bh){
    for(let x=0;x<n;){
      const w=metal?n/12:Math.round(bw*(random()*.8+.6));
      g.globalAlpha=.82;g.fillStyle=tint[Math.floor(random()*3)];g.fillRect(x,y,w,bh);
      g.globalAlpha=metal?.32:.21;g.fillStyle='#342b24';g.fillRect(x,y,w,metal?3:1.2);g.fillRect(x,y,metal?2:1,bh);
      g.fillStyle='#fffae9';g.fillRect(x+1,y+1.3,w,.8);g.fillRect(x+1,y+1,1,bh-1);
      if(metal){g.fillStyle='#1c2429';g.fillRect(x+2,y+bh-7,w-4,4);g.fillRect(x+5,y+bh-13,2,2)}
      x+=w;
    }
  }
  g.globalAlpha=1;
  const data=g.getImageData(0,0,n,n),d=data.data;
  const noise=new Float32Array(n*n);
  for(const [nx,ny,amp] of [[5,4,19],[22,11,18],[100,10,12],[82,76,13],[245,220,14]]){
    const seeds=Float32Array.from({length:nx*ny},()=>random()-.5);
    for(let y=0;y<n;y++){
      const v=y*ny/n, a=Math.floor(v)*nx,b=(a+nx)%seeds.length,f=v%1;
      for(let x=0;x<n;x++){
        const u=x*nx/n,j=u|0,k=(j+1)%nx,t=u-j;
        noise[y*n+x]+=amp*((1-f)*(seeds[a+j]*(1-t)+seeds[a+k]*t)+f*(seeds[b+j]*(1-t)+seeds[b+k]*t));
      }
    }
  }
  for(let i=0;i<n*n;i++){
    let v=noise[i]+(random()-.5)*20;
    if(!metal)v-=Math.max(0,-noise[i]-9)*1.8+(random()<.025?random()*62:0);
    for(let j=0;j<3;j++)d[i*4+j]+=v;
  }
  g.putImageData(data,0,0);return texture(g,true);
}

// Small carvings that would otherwise cost thousands of triangles apiece.
// Save the glazing masks while drawing, so only glass lights up at dusk.
const pane4=0, pane2=1, pane3=2, tall=3, slit=4, blind=5, effigy=6, arcade=7,
  badge=8, shields=9, script=10, iron=11, portal=12, finery=13, louvre=14, flag=15;
function tracery(random) {
  const g=canvas(2048), glow=canvas(2048),{line,rose,ring,paint}=pencil(g);
  glow.fillStyle='black';glow.fillRect(0,0,2048,2048);
  const umber='#412f24', pitch='#19191c', stone='#ae926b',lip='#ead3a6',ochre='#c19e6b';
  const shade=(x0,x1)=>gradient(g,x0,0,x1,0,'#443327','#947451','#e0c398','#957955','#5b4230');
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  function cell(i,fn){
    for(const c of [g,glow]){c.save();c.translate((i%4)*512+4,Math.floor(i/4)*512+4);c.scale(504/512,504/512);c.beginPath();c.rect(0,0,512,512);c.clip()}
    fn();g.restore();glow.restore();
  }
  function arch(c,x,y,w,h,rise,close=true){
    c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y+rise);
    c.bezierCurveTo(x,y+rise*.45,x+w*.19,y+rise*.4,x+w*.5,y);
    c.bezierCurveTo(x+w*.81,y+rise*.4,x+w,y+rise*.45,x+w,y+rise);c.lineTo(x+w,y+h);
    if(close)c.closePath();
  }
  function archRim(x,y,w,h,rise,b){
    arch(g,x,y,w,h,rise);
    for(const [m,col] of [[1.24,umber],[1,lip],[.86,stone],[.58,'#705538'],[.45,lip],[.31,'#957251'],[.2,'#3f3027']]) paint(null,col,b*m);
  }
  function mullion(x,y,w,h){
    rect(x-w/2,y,w,h,shade(x-w/2,x+w/2));rect(x-w*.25,y,w*.07,h,lip);
  }
  function cusp(x,y,w,rise,b){
    for(const sign of [-1,1]){
      g.save();g.translate(x+w/2,y);g.scale(sign*w,rise);
      g.beginPath();g.moveTo(.47,1);g.quadraticCurveTo(.4,.64,.21,.67);g.quadraticCurveTo(.39,.48,.19,.38);
      g.quadraticCurveTo(.03,.33,0,.1);g.lineTo(0,0);g.quadraticCurveTo(.53,.36,.47,1);
      paint(stone,umber,.022);g.restore();
      line([[x+w/2,y+rise*.17],[x+w*(.5+.21*sign),y+rise*.42]],lip,b);
    }
  }
  function light(x,y,w,h,rise,columns,rows,lit,dark=false){
    const cold=dark?['#0c0d12','#24303a','#101414']:['#12171e','#5a6c78','#293337','#3f4e54','#191d1d'];
    g.save();glow.save();
    for(const c of [g,glow]){arch(c,x,y,w,h,rise);c.clip()}
    rect(x,y,w,h,gradient(g,x,y,x+w*.16,y+h,...cold));
    if(!dark){
      glow.fillStyle=lit||'#000';glow.fillRect(x,y,w,h);
      glow.globalCompositeOperation='lighter';glow.fillStyle='#0000ff';glow.fillRect(x,y,w,h);
      glow.globalCompositeOperation='source-over';
    }
    const bw=w/columns,bh=h/rows;
    for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
      rect(x+i*bw,y+j*bh,bw,bh,`rgba(${random()>.5?'228,215,206':'0,0,0'},${random()*(dark?.04:.13)})`);
      rect(x+i*bw,y+j*bh,bw,1,'#92a1a333');
    }
    for(const c of [g,glow]){
      c.fillStyle='#121315';
      for(let i=1;i<columns;i++)c.fillRect(x+i*bw-1,y+rise,2,h);
      for(let j=1;j<rows;j++)c.fillRect(x,y+j*bh,w,2);
    }
    if(!dark){
      let pts=[[x+w*.5,y+rise*.55],[x+w*.86,y+rise*.91],[x+w*.5,y+rise*1.38],[x+w*.14,y+rise*.91],[x+w*.5,y+rise*.55]];
      line(pts,'#1d1816',3);line([[x+w*.5,y+rise*.55],[x+w*.5,y]],pitch,2);
    }
    rect(x,y,w,h,gradient(g,x,y,x+w,y,'#0606049c','#06060400','#06060412','#06060424','#0606049e'));
    rect(x,y,w,h,gradient(g,x,y,x,y+h,'#000a','#0000','#0000','#21190e2e'));
    g.restore();glow.restore();
    archRim(x,y,w,h,rise,Math.min(14,w*.14));cusp(x,y,w,rise,2);
  }
  const glazing=['#000','#a07846','#000','#12100e','#ffdfa8','#000','#181616','#000'];
  for(const [id,count,rows] of [[pane4,4,2],[pane2,2,2],[pane3,3,1]])cell(id,()=>{
    rect(0,0,512,512,umber);const a=492/count;
    for(let j=0;j<rows;j++){
      const h=501/rows;
      for(let i=0;i<count;i++){
        const x=10+i*a,y=7+j*h;
        light(x+5,y+4,a-10,h-10,rows===1?98:56,2,rows===1?9:6,glazing[(i+(j?3:0)+id)%8]);
        if(i)mullion(x,y+4,16,h-5);
        for(const d of [-1,1]) rose(x+a/2+d*a*.36,y+h*.056,9,4,stone,umber,'#845f44');
      }
      rect(0,j*h,512,7,'#6e523c');rect(0,j*h+2,512,2,lip);
    }
    rect(0,0,512,512,gradient(g,0,0,0,512,'#140c0466','#0000','#0000','#0000'));
  });
  cell(tall,()=>{
    // Three-light pointed window, with a traceried head above a transom.
    arch(g,256-234,12,468,492,130);paint(umber);
    g.save();arch(g,34,18,444,479,116);g.clip();
    for(let i=0;i<3;i++){
      const x=53+i*137;light(x,i===1?46:86,129,i===1?221:181,68,3,8,i===2?'#715339':null);
      light(x,272,129,219,43,3,8,null);
    }
    rect(27,259,454,14,shade(10,480));rect(27,260,454,3,lip);
    rose(256,36,26,4,stone,umber,pitch);g.restore();archRim(24,13,464,491,122,34);
  });
  for(const id of [slit,blind])cell(id,()=>{
    rect(0,0,512,512,gradient(g,0,0,512,0,'#624633','#997755','#dbc29b','#997755','#624633'));
    for(let j=0;j<24;j++)rect(0,j*24,512,.65,'#3c291c55');
    for(const x of [52,460])mullion(x,0,57,512);
    arch(g,88,9,336,503,45);paint('#836548',lip,4);
    if(id===slit){
      light(172,104,168,405,22,2,14,null,true);
      for(const y of [244,370])rect(148,y,216,3,stone);
    }
    for(const x of [167,345]){
      archRim(x-77,8,154,47,15,10);cusp(x-77,8,154,22,1);
    }
    rose(256,65,62,4,lip,umber,stone);
    for(const x of [87,425])line([[x,34],[x+50,65],[x,96],[x-50,65],[x,34]],'#553c28',8);
    rect(0,0,512,512,gradient(g,0,0,0,512,'#190d06ac','#180f041c','#19120511','#0000'));
  });
  cell(effigy,()=>{
    rect(0,0,512,512,shade(0,512));arch(g,51,16,410,463,87);paint('#423528');
    for(const x of [51,461])mullion(x,0,65,512);
    for(let j=0;j<2;j++){
      const y=j*249;
      archRim(72,11+y,368,189,55,19);cusp(72,y+14,368,58,3);
      rose(256,y+21,50,4,lip,umber,ochre);
      ring(256,y+66,32,umber,6,ochre);
      line([[187,y+105],[248,y+88],[321,y+103],[349,y+144],[321,y+141],[347,y+202],[296,y+193],[261,y+211],[160,y+198],[188,y+140],[151,y+146]],umber,5,shade(154,356));
      for(let i=0;i<4;i++)line([[171+40*i,y+195],[223+i*23,y+110]],'#543a27',6);
      rect(123,y+209,266,14,ochre);rect(146,y+223,214,10,stone);
    }
  });
  cell(arcade,()=>{
    for(let i=0;i<6;i++){
      const x=2+i*85;
      arch(g,x,6,82,504,118);paint('#46372b');archRim(x,6,82,504,118,11);
      light(x+12,30,58,422,134,1,10,null,true);mullion(x,23,9,480);
      rose(x+41,472,22,4,lip,umber,stone);
    }
  });
  cell(badge,()=>{
    rect(0,0,512,512,umber);
    for(let i=0;i<4;i++){
      g.save();g.translate(i*128,0);g.scale(1,2.5);
      archRim(5,4,118,195,59,14);cusp(5,4,118,74,2);
      const rim=[[20,73],[109,73],[104,122],[91,147],[64,164],[36,147],[20,122]];
      line(rim,'#e6c28d',4,'#967149');rose(64,106,29,4+i,lip,umber,stone);
      line([[20,64],[16,35],[38,52],[63,22],[87,52],[109,32],[106,64]],umber,3,ochre);
      for(let j=0;j<9;j++)ring(24+10*j,62,3,umber,1,lip);
      line([[18,166],[55,178],[112,166]],lip,7);g.restore();
    }
  });
  cell(shields,()=>{
    // One shield per card; the six on a dial are surmounted by a diaper of
    // engraved foliage. Square texels keep the crosses crisp at oblique views.
    rect(0,0,512,512,'#633f28');
    for(const x of [45,467]){
      rose(x,268,96,6,'#ffd068',umber,'#523e29');
      rose(x,268,54,5,'#e7c064',umber,'#b08945');
    }
    for(const y of [33,411])rect(0,y,512,18,lip);
    for(const y of [65,389])rect(0,y,512,14,'#c7852b');
    g.save();g.translate(256,0);g.scale(5.33,6.27);
    line([[-27,1],[27,1],[26,52],[20,62],[0,78],[-18,64],[-26,52]],'#ffe294',2,'#fff6e7');
    rect(-5,1,10,74,'#c22221');rect(-26,29,52,12,'#c22221');g.restore();
  });
  cell(script,()=>{
    rect(0,0,512,512,'#3d2519');g.font='bold 91px serif';g.fillStyle='#ffe28a';g.textAlign='center';
    ['✥ DOMINE · SALVAM','· FAC · REGINAM','· NOSTRAM ·','VICTORIAM · PRIMAM ✥'].forEach((s,i)=>g.fillText(s,256,95+128*i,499));
  });
  cell(iron,()=>{
    // Open repeating iron ridge crest and fleurs-de-lis, clipped in the gaps.
    g.scale(1,4);rect(0,101,512,12,'#786238');rect(0,118,512,8,pitch);
    for(let i=0;i<=8;i++){
      const x=i*64;
      line([[x-32,103],[x,35],[x+32,103]],'#5d5035',7);
      line([[x,7],[x-9,28],[x,61],[x+10,27]],'#6d5537',3,lip);
      rose(x,56,15,4,ochre,'#574627',stone);
      line([[x,48],[x,114]],'#554935',6);
    }
  });
  cell(portal,()=>{
    arch(g,18,19,476,494,218);paint('#100f11');
    g.save();arch(g,26,25,460,488,218);g.clip();
    for(let i=0;i<23;i++){
      rect(i*23,0,4,512,'#514335');rect(i*23,0,1,512,'#a88d67');rect(0,28*i,512,5,'#403a30');
      for(let j=0;j<20;j++)ring(i*23+2,28*j+2,2.4,null,0,'#a28249');
    }
    for(const x of [65,256,447])rect(x-6,0,12,512,'#382e26');g.restore();
    archRim(21,21,470,493,226,32);
  });
  cell(finery,()=>{
    // Pierced bell-chamber tracery. Leave real transparent sky between the cusps.
    rect(0,0,512,18,stone);
    for(const s of [-1,1]){
      g.save();g.translate(256,0);g.scale(s,1);
      line([[0,0],[256,0],[256,335],[204,158],[75,59]],umber,3,stone);
      archRim(36,14,223,139,79,22);rose(175,75,47,4,lip,umber,stone);g.restore();
    }
    archRim(14,27,484,503,262,31);cusp(21,35,470,295,5);
    for(const s of [-1,1]){
      g.save();g.translate(256,0);g.scale(s,1);
      line([[12,46],[45,126],[110,174],[159,244],[202,391]],'#725035',20);
      line([[12,46],[45,126],[110,174],[159,244],[202,391]],lip,9);g.restore();
    }
  });
  cell(louvre,()=>{
    rect(0,0,512,512,'#0e1114');for(let y=0;y<512;y+=10)rect(0,y,512,3,'#36342c');
    for(let x=0;x<512;x+=79)rect(x,0,6,512,'#13100f');
  });
  cell(flag,()=>{
    rect(0,0,512,512,'#102f5e');
    for(const i of [0,1])line([[0,i*512],[512,(1-i)*512]],'#f3eee5',87);
    for(const s of [1,-1])for(const t of [1,-1])line([[256+s*256,256+t*256-t*22],[256,256-s*22]],'#b62830',31);
    for(const [colour,w] of [['#f4f0e9',166],['#b7172d',99]]){
      rect(0,256-w/2,512,w,colour);rect(256-w/4,0,w/2,512,colour);
    }
  });
  const data=g.getImageData(0,0,2048,2048), b=data.data;
  for(let i=0;i<b.length;i+=4)if(b[i+3]){
    const k=(random()-.5)*20;b[i]+=k;b[i+1]+=k;b[i+2]+=k;
  }
  g.putImageData(data,0,0);
  return [texture(g),texture(glow)];
}

// One indexed buffer per material per precinct, rather than an Object3D for
// each moulding. Sector boundaries give the renderer coarse frustum culling.
export function buildPalace(scene,ctx) {
  let seed=19111859;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const ashlar=surface(random), lead=surface(random,true), {enamel,hours,minutes}=greatClock();
  const dials={value:new T.Vector4()};
  const [details,lamps]=tracery(random);
  const mats=[
    new T.MeshLambertMaterial({vertexColors:true,map:ashlar}),
    new T.MeshStandardMaterial({vertexColors:true,map:lead,roughness:.67,metalness:.21}),
    new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.35}),
    new T.MeshLambertMaterial({vertexColors:true,map:details,emissiveMap:lamps,alphaTest:.3,side:T.DoubleSide}),
    new T.MeshStandardMaterial({map:enamel,emissiveMap:enamel,roughness:.61})
  ];
  // Night flood lamps add indirect light, rather than replacing the material:
  // retain the cool roofs, the occlusion in each reveal and the cut stone colour.
  // Two passes of light on the glass: a faint reflected blue sky and, on a
  // deterministic subset of rooms, amber interiors. The blue atlas channel
  // identifies glass; red/green encode the value of the light and shape of
  // each leaded panel. Room ids are per card, not screen-space noise.
  const wash={value:0};
  for(let i of [0,2,3]){
    mats[i].customProgramCacheKey=()=>`palace-wash-${i}`;
    mats[i].onBeforeCompile=shader=>{
      shader.uniforms.palaceWash=wash;
      const glazing=i===3;
      const decl='varying vec3 palacePos;\n'+(glazing?'varying float roomId;\n':'');
      shader.vertexShader=decl+(glazing?'attribute float room;\n':'')+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\npalacePos=position;'+(glazing?'roomId=room;':''));
      const light=glazing?`
        vec3 paneMask=texture2D(emissiveMap,vEmissiveMapUv).rgb;
        float skyValue=clamp(paneMask.b,0.,1.);
        float glint=smoothstep(0.025,.36,abs(normalize(vViewPosition).y));
        float reflection=(.006+.034*glint)*(.46+roomId);
        totalEmissiveRadiance+=skyValue*reflection*(1.-palaceWash)*vec3(.44,.74,1.1);
        float occupied=smoothstep(.61,.68,roomId);
        float warm=occupied*(.23+paneMask.r*.67)+step(roomId,.086)*(.14+paneMask.g*.65);
        totalEmissiveRadiance+=skyValue*warm*emissive;
      ` : '';
      shader.fragmentShader=decl+'uniform float palaceWash;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        ${glazing?'totalEmissiveRadiance=vec3(0.);':'#include <emissivemap_fragment>'}
        ${light}
        float level=palacePos.y;
        float flank=palacePos.x+.069*palacePos.z;
        float along=palacePos.z-.069*palacePos.x;
        float bayMark=abs(fract(along*.1833+.12)-.5);
        float bayLight=1.21-.56*smoothstep(.02,.47,bayMark);
        float terrace=smoothstep(46.,54.,flank)*smoothstep(73.,83.,along)*(1.-smoothstep(273.,286.,along));
        float apron=(1.-.67*smoothstep(1.,23.,level))*(1.17+.8*bayLight);
        float tower=1.-smoothstep(8.,11.,length(palacePos.xz-vec2(0.,29.)));
        float other=1.-smoothstep(12.,18.,length(palacePos.xz-vec2(-40.,296.)));
        float prominence=.38+tower*.53+other*.62;
        float variation=.81+.19*cos(.64*level+.16*along+.34*flank);
        float lamp=variation*mix(prominence,bayLight*apron,terrace);
        totalEmissiveRadiance+=palaceWash*lamp*diffuseColor.rgb*vec3(.94,.406,.107);
        ${glazing?`
          // The traditionally green-lit belfry, and the smaller Ayrton lantern.
          vec2 gap=abs(palacePos.xz-vec2(0.,29.));
          float r=max(gap.x,gap.y);
          if(r<4.12 && level>60.7 && level<65.06)
            totalEmissiveRadiance+=vec3(.028,.334,.171)*palaceWash*(.4+level-60.7)*.36;
          if(r<1.74 && level>72.5 && level<77.41)
            totalEmissiveRadiance+=vec3(.726,.49,.18)*palaceWash*.63;
        `:''}
      `);
    };
  }
  // Preserve the Prussian-blue castings when a whole numeral has shrunk to
  // only a few pixels. Standard linear mip averaging makes them disappear.
  mats[4].onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{hourArm:{value:hours},minuteArm:{value:minutes},dials});
    shader.fragmentShader='uniform sampler2D hourArm, minuteArm; uniform vec4 dials;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 radial=vMapUv-.5;
      vec4 hr=texture2D(hourArm,mat2(dials.x,dials.y,-dials.y,dials.x)*radial+.5);
      vec4 mn=texture2D(minuteArm,mat2(dials.z,dials.w,-dials.w,dials.z)*radial+.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,hr.rgb,min(1.,1.12*hr.a));
      diffuseColor.rgb=mix(diffuseColor.rgb,mn.rgb,min(1.,1.12*mn.a));
      float dialDistance=smoothstep(.002,.018,length(fwidth(vMapUv)));
      float dialRadius=length(vMapUv-.5);
      float stroke=dialDistance*smoothstep(.194,.265,dialRadius)*(1.-smoothstep(.464,.477,dialRadius));
      vec3 glass=mix(diffuseColor.rgb,diffuseColor.rgb*diffuseColor.rgb*diffuseColor.rgb,stroke*.94);
      diffuseColor.rgb=glass;
    `).replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=glass;');
  };
  const update=({night=0,clock=67320}={})=>{
    // All four faces share a pair of transforms, including the moving minute
    // hand as the last ferry heads for its 21:00 departure.
    const h=clock*tau/43200,m=clock*tau/3600;
    dials.value.set(cos(h),sin(h),cos(m),sin(m));
    wash.value=night;
    mats[3].emissive.setRGB(1,.586,.238).multiplyScalar(night*.814);
    mats[4].emissive.setRGB(1,.88,.68).multiplyScalar(.286+night*1.35);
  };
  update();
  const palace=new T.Group();palace.name='Palace of Westminster';scene.add(palace);
  const base=0xd7b98e, pale=0xf0d6a6, stone=0xcaac83, weather=0xb69a74, stain=0x8f7456, groove=0x624e39,
    umber=0x44372a, gold=0xffc447, lightGold=0xffe48d, bronze=0xc79540, roof=0xacbec3, shadow=0x202123,
    slate=0x819497, white=0xffffff, ironwork=0x4c5553;
  const cache=new Map(),axes={x:0,z:0,a:0,c:1,s:0};
  let bundles,sector;
  function precinct(name){
    if(bundles)bundles.forEach(({p,col,uv,index},i)=>{
      if(!p.length)return;
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
      geo.setAttribute('color',new T.Uint8BufferAttribute(col,3,true));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      if(i===3){
        const room=new Uint8Array(p.length/3);
        for(let j=0;j<room.length;j+=4){
          const id=Math.imul((p[j*3]*521)|0,1713353)^Math.imul((p[j*3+1]*671)|0,9000991)^Math.imul((p[j*3+2]*331)|0,50903);
          room.fill((id^(id>>>13))&255,j,j+4);
        }
        geo.setAttribute('room',new T.Uint8BufferAttribute(room,1,true));
      }
      geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,mats[i]);mesh.name=sector+' · '+['limestone','cast iron','gilt','carving','Great Clock'][i];
      mesh.castShadow=i!==4; mesh.receiveShadow=i!==4;
      mesh.matrixAutoUpdate=false;palace.add(mesh);
    });
    sector=name;bundles=mats.map(()=>({p:[],col:[],uv:[],index:[]}));
  }
  function at(x,z,a,fn){
    const {x:X,z:Z,a:A,c,s}=axes;
    axes.x=X+x*c-z*s;axes.z=Z+x*s+z*c;axes.a=A+a;axes.c=cos(A+a);axes.s=sin(A+a);
    fn();axes.x=X;axes.z=Z;axes.a=A;axes.c=c;axes.s=s;
  }
  const around=(fn,n=4)=>{for(let i=0;i<n;i++)at(0,0,i*tau/n,()=>fn(i))};
  const row=(n,pitch,fn)=>{for(let i=0;i<n;i++)fn((i-(n-1)/2)*pitch,i)};
  const both=fn=>{fn(-1);fn(1)};
  function face(a,b,c,d,color,mat=0,uv=null,ambient=1){
    const batch=bundles[mat], p=batch.p, col=batch.col, N=p.length/3;
    let tint=cache.get(color);if(!tint){tint=new T.Color(color);cache.set(color,tint)}
    const l=tint.r*255,m=tint.g*255,n=tint.b*255;
    const v=[a,b,c,d],count=d?4:3;
    const side=Math.abs(b[2]-a[2])>Math.abs(b[0]-a[0]),flat=c[1]===a[1]&&b[1]===a[1];
    for(let j=0;j<count;j++){
      const [x,y,z]=v[j],X=axes.x+x*axes.c-z*axes.s,Z=axes.z+x*axes.s+z*axes.c;
      p.push(X,y,Z);
      const value=(typeof ambient==='number'?ambient:ambient[j])*(mat===0&&y<2.6?(.51+Math.max(0,y)*.188):1);
      col.push(Math.min(255,l*value+.5),Math.min(255,m*value+.5),Math.min(255,n*value+.5));
      if(!uv){
        const scale=mat===1?4:9.6;
        batch.uv.push(((side?z:x)+axes.x*.7+axes.z*.27)/scale,(flat?(side?x:z):y)/(mat===1?4:9.6));
      }else batch.uv.push(uv[2*j],uv[2*j+1]);
    }
    batch.index.push(N,N+1,N+2);if(d)batch.index.push(N,N+2,N+3);
  }
  // Blocks can taper and lean. The backs of engaged ribs are inside the wall.
  function block(x,z,y,Y,w,d,color=base,mat=0,W=w,D=d,dx=0,dz=0,engaged=false){
    const a=[x-w/2,y,z+d/2], b=[x+w/2,y,z+d/2], c=[x+w/2,y,z-d/2], e=[x-w/2,y,z-d/2];
    const A=[x+dx-W/2,Y,z+dz+D/2], B=[x+dx+W/2,Y,z+dz+D/2], C=[x+dx+W/2,Y,z+dz-D/2], E=[x+dx-W/2,Y,z+dz-D/2];
    const k=mat===0?.79:.94;
    face(a,b,B,A,color,mat);face(b,c,C,B,color,mat,null,k);face(e,a,A,E,color,mat,null,k);
    if(!engaged)face(c,e,E,C,color,mat);
    if(W>.001&&D>.001)face(A,B,C,E,color,mat);
    if(!engaged||Y-y<=.45)face(e,c,b,a,color,mat,null,.51);
  }
  const rib=(x,z,y,Y,w,d,col=base,mat=0)=>block(x,z,y,Y,w,d,col,mat,w,d,0,0,true);
  const band=(y,h,w,col=base,mat=0)=>block(0,0,y,y+h,w,w,col,mat);
  const skirt=(y,Y,w,W,col=base,mat=0)=>block(0,0,y,Y,w,w,col,mat,W,W);
  // Regular polygons use apothems, so a planar panel at z=r is flush.
  function shaft(x,z,y,Y,r,R,col=base,n=8,mat=0,dx=0,dz=0){
    const k=1/cos(pi/n);
    let a,b;
    for(let j=0;j<=n;j++){
      const rad=(2*j-1)*pi/n,u=sin(rad)*k,v=cos(rad)*k;
      const A=[x+r*u,y,z+r*v],B=[x+dx+R*u,Y,z+dz+R*v];
      if(j)face(a,A,R>0?B:b,R>0?b:null,col,mat,null,j%2?.86:1);
      a=A;b=B;
    }
  }
  function mould(x,z,y,r,col=gold,mat=2){
    shaft(x,z,y-r,y,r*.28,r,col,5,mat);shaft(x,z,y,y+r,r,r*.27,col,5,mat);
  }
  // Flat-sided bars between arbitrary points (roof welts, braces and liernes).
  function bar(a,b,w,col=base,mat=0,slim=false){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),dir=B.clone().sub(A).normalize();
    const u=new T.Vector3(0,Math.abs(dir.y)>.96?0:1,Math.abs(dir.y)>.96?1:0).cross(dir).setLength(w*.5);
    const v=dir.clone().cross(u),q=[u.clone().add(v),v.clone().sub(u),u.clone().add(v).negate(),u.clone().sub(v)];
    const lo=q.map(t=>A.clone().add(t).toArray()),hi=q.map(t=>B.clone().add(t).toArray());
    for(let j=0;j<4;j++){
      if(slim&&j===2)continue;
      const k=(j+1)%4;face(lo[j],lo[k],hi[k],hi[j],col,mat);
    }
  }
  function card(id,x,z,y,Y,w,tint=white,ambient=1){
    const u=(id%4)/4+.002,v=1-Math.floor(id/4)*.25-.002,s=.246;
    face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,Y,z],[x-w/2,Y,z],tint,3,[u,v-s,u+s,v-s,u+s,v,u,v],ambient);
  }
  function strip(id,y,h,w,z,n,col=white,x=0){row(n,w/n,u=>card(id,x+u,z,y,y+h,w/n,col))}
  // Recessed light: atlas sits well behind a splayed stone reveal. Side returns
  // are dark towards the glazing, soffits much darker than projecting sills.
  function reveal(id,x,z,y,Y,w,d=.24,tint=white){
    const l=x-w/2,r=x+w/2, s=Math.min(.11,w*.07),f=z+d;
    card(id,x,z+.015,y,Y,w,tint);
    const a=[l,y,z],b=[r,y,z],c=[r,Y,z],e=[l,Y,z], A=[l-s,y-s,f],B=[r+s,y-s,f],C=[r+s,Y+s,f],E=[l-s,Y+s,f];
    face(a,e,E,A,weather,0,null,[.36,.16,.66,1]);face(b,B,C,c,weather,0,null,[.4,1,.68,.25]);
    face(a,A,B,b,pale,0,null,[.61,1,1,.61]);face(e,c,C,E,groove);
  }
  function gable(x,z,y,w,h,t,col=base,mat=0){
    face([x-w/2,y,z],[x+w/2,y,z],[x,y+h,z],null,stain);
    both(s=>bar([x+s*w/2,y,z+.02],[x,y+h,z+.02],t,col,mat));
  }
  function finial(x,z,y,h,r=.1,col=pale,mat=0){
    shaft(x,z,y,y+h*.45,r,r*.8,col,5,mat);shaft(x,z,y+h*.45,y+h,r*1.28,0,col,5,mat);
    mould(x,z,y+h*.54,r*1.18,col,mat);
  }
  // Elizabeth Tower -------------------------------------------------------
  function elizabethShaft(){
    block(0,0,-1,46.1,10.92,10.92,weather);
    band(-.7,1.5,12.32,stain);skirt(.8,1.23,12.4,11.75,weather);
    const levels=[[1.2,6.45],[6.54,13.33],[16.55,24.4],[26.33,34.18],[36.1,45.7]];
    const edges=[1.23,6.45,8.49,13.36,16.55,24.44,26.32,34.2,36.04,45.7];
    around(i=>{
      const z=5.46;
      // Seven tall recessed panels with four staircase lights per floor.
      row(7,1.09,(x,j)=>{
        const lit=[1,2,4,5].includes(j);
        for(let [y,Y] of levels){
          const opening=(j>=2&&j<=4&&y<2&&i===1);
          if(!opening)card(lit?slit:blind,x,z+.025,y,Y,1.095,lit?0xfff3dc:0xe0cfb6);
          const k=Y-.36;
          block(x,5.76,k-.34,k,.18,.17,base,0,.41,.51,0,.135);
          rib(x,5.97,k,k+.18,.44,.44,pale);
          if(y>16) {
            card(finery,x,5.92,Y-1.52,Y,.94,0xedd4b0);
            shaft(x,6.05,k-.31,k,.03,.15,base,4);
          }
        }
        for(const [y,Y] of [[13.36,16.55],[24.48,26.3],[34.21,36.03]]){
          card(blind,x,z+.027,y,Y,1.089,0xebd2b0);
          card(finery,x,5.84,y+.2,Y-.07,.99,0xf1d6a8);
        }
      });
      row(8,1.09,x=>{
        rib(x,5.67,1.13,45.99,.31,.46,base);rib(x,5.98,1.13,45.99,.157,.27,pale);
        for(const h of edges)rib(x,5.9,h-.035,h+.105,.39,.61,base);
        for(const h of [12.35,15.68,23.63,25.49,33.3,35.46,44.68]){
          shaft(x,6.14,h-.38,h,.012,.11,stone,4);mould(x,6.14,h,.109,pale,0);
        }
      });
      both(s=>{
        rib(s*4.86,5.67,.65,46,2.04,.64,base);
        rib(s*5.26,6.09,.8,46,.76,.54,base);
        for(let j=0;j<4;j++){
          const x=s*(4.05+.498*j),d=j===2?6.37:6.007;
          rib(x,d,1,45.92,.117,.18,pale);
          for(const h of [5.53,8.46,12.64,16.3,20.45,24.41,30.29,34.22,38.7,42.15]){
            rib(x,d+.06,h-.08,h+.095,.168,.17,base);
            shaft(x,d+.095,h-.24,h-.04,.009,.083,stone,4);
          }
        }
        for(const y of edges){
          rib(s*4.97,5.97,y-.035,y+.092,2.04,.49,stone);
          rib(s*5.26,6.18,y-.07,y+.095,.96,.69,pale);
        }
        rib(s*5.15,6.19,.62,12.74,1.09,.77,base);
        gable(s*5.15,6.59,12.55,1.12,1.06,.124,pale);
        for(const d of [-.38,0,.38])rib(s*5.15+d,6.6,1.1,12.6,.112,.21,pale);
        finial(s*5.15,6.57,13.5,1.11,.106);
      });
      for(const y of edges)rib(0,5.73,y-.056,y+.077,8.19,.63,base);
      if(i===1) {
        card(portal,0,5.61,.64,6.41,3.26);rib(0,5.94,.1,.56,3.75,1.01,weather);
      }
      // Paired cusps under each string and a second fillet of pale stone
      // catch the low sun along the seven flutes of the tower.
      for(const y of [6.45,13.36,16.55,24.44,26.32,34.2,36.04,45.7]){
        rib(0,5.78,y-.197,y-.059,7.96,.61,stain);
        row(7,1.09,x=>{
          card(finery,x,6.101,y-1.058,y-.097,.851,0xffdfab);
          for(let s of [-1,1])shaft(x+.346*s,6.085,y-.636,y-.19,.018,.069,base,4);
        });
      }
      both(s=>{
        for(let y of [1.13,6.52,13.46,16.61,24.52,26.39,34.29,36.1]){
          const top=edges.find(v=>v>y+.32)||45.71;
          for(const [x,z] of [[4.291,6.014],[4.782,6.014],[5.248,6.371],[5.795,6.014]]){
            card(blind,x*s,z+.017,y,top,.405,0xfff0db);
            card(finery,x*s,z+.119,top-.605,top,.48,0xf6e9d6);
          }
        }
        rib(s*4.044,6.097,1,45.88,.082,.175,pale);
        shaft(s*5.892,5.892,1.11,45.94,.213,.206,base,6);
        for(const h of edges){
          shaft(s*5.89,5.89,h-.274,h,.206,.349,stone,6);
          shaft(s*5.89,5.89,h,h+.13,.349,.298,pale,6);
        }
      });
      row(9,1.25,x=>{
        block(x,5.95,44.92,45.9,.18,.25,weather,0,.65,1.17,0,.14);
        rib(x,6.45,45.78,46.05,.63,.58,base);
      });
    });
    for(const [y,Y,w,W,c] of [[45.7,45.94,12.4,13.04,weather],[45.94,46.07,13.12,13.41,pale],[46.07,46.38,13.12,13.12,stain],[46.38,46.57,13.12,13.65,pale],[46.57,46.8,13.12,13.24,weather]])skirt(y,Y,w,W,c);
  }
  function clockCase(){
    band(46.65,13.48,12.57,weather);
    for(const [y,h,w,col] of [[46.8,.17,13.19,base],[47,.085,13.4,pale],[49.63,.21,13.18,stone],[49.93,.12,13.48,pale],[50.58,.14,13.32,pale],[59.16,.14,13.34,pale],[59.97,.16,13.45,base],[60.23,.28,13.58,pale]])band(y,h,w,col);
    around(()=>{
      const r=3.96,y=54.9,z=6.846;
      rib(0,6.426,50.68,59.09,8.38,.548,base);
      face([-r,y-r,z],[r,y-r,z],[r,y+r,z],[-r,y+r,z],white,4,[0,0,1,0,1,1,0,1]);
      // Turned circular bezel projects in front of the dial and the spandrels.
      for(let j=0;j<88;j++){
        const point=(a,r,d)=>[r*cos(a),y+r*sin(a),z+d],a=j*tau/88,b=(j+1)*tau/88;
        for(const [r1,r2,d,D,col] of [[3.706,3.745,.003,.09,bronze],[3.745,3.8,.09,.127,lightGold],[3.8,3.87,.127,.025,gold]])
          face(point(a,r1,d),point(a,r2,D),point(b,r2,D),point(b,r1,d),col,2);
      }
      both(s=>{
        for(const [k,w,j,col,mat] of [[3.98,.09,6.91,gold,2],[4.09,.142,6.866,pale,0],[4.21,.089,6.83,bronze,2]]){
          rib(s*k,j,y-4.22,y+4.22,w,.154,col,mat);
          rib(0,j,y+s*k-w/2,y+s*k+w/2,2*k,.152,col,mat);
        }
        // Rising crocketed jambs, flanked by blind panels on the heavier piers.
        rib(s*5.43,6.37,46.76,60.39,2.09,.36,base);
        for(let j=0;j<3;j++){
          const x=s*(4.94+j*.58);
          card(blind,x,6.57,50.69,59.7,.58,0xd9c3a0);
          rib(x-s*.28,6.598,46.83,60.02,.108,.205,base);
          for(const h of [47.12,52.53,55.04,57.92]){
            const u=6.715;
            for(let k of [-1,1])for(let l of [-1,1])bar([x,h+k*.39,u],[x+l*.28,h,u],.048,pale);
            mould(x,u,h,.119,pale,0);
          }
        }
        const x=s*4.4;
        shaft(x,6.74,49.8,60.47,.184,.175,base);
        for(let i=0;i<19;i++){
          const h=50.11+i*.55;
          shaft(x,6.74,h,h+.083,.192,.192,gold,6,2);mould(x,6.936,h+.25,.09,gold);
        }
        for(const h of [49.79,50.64,53.59,56.98,59.27,60.36]){
          shaft(x,6.74,h-.1,h,.201,.268,pale);shaft(x,6.74,h,h+.1,.27,.19,gold,8,2);
        }
        shaft(x,6.74,60.23,61.47,.28,.16,pale);
        mould(x,6.74,61.47,.316,gold);finial(x,6.74,61.61,1.05,.155,gold,2);
        row(3,.47,dx=>card(finery,s*5.5+dx,6.65,60.32,61.06,.47));
        rib(s*5.5,6.57,61,61.14,1.97,.43,stone);
        bar([s*5.7,61.08,6.6],[s*5.41,62.64,5.44],.139,stone);
      });
      strip(badge,46.083,.3,12.93,6.59,5,0xe6cba6);
      row(7,1.16,x=>{
        card(louvre,x,6.31,47.28,49.7,.957);
        card(finery,x,6.65,47.41,49.72,1.085,0xf2dfba);
        rib(x,6.42,47,47.62,.95,.53,stone);card(badge,x,6.707,47.18,47.64,.85);
      });
      row(8,1.16,x=>{
        rib(x,6.51,47.09,49.89,.222,.61,base);rib(x,6.794,47.1,49.89,.12,.22,pale);
        shaft(x,6.82,49.18,49.55,.069,.2,base,5);
      });
      rib(0,6.545,50.04,50.58,8.51,.46,groove);
      let left=-4.19;
      for(const [j,width] of [2.19,1.97,1.528,2.692].entries()){
        const v=1-Math.floor(script/4)*.25-.002-j*.0615,u=(script%4)*.25+.002;
        face([left,50.07,6.79],[left+width,50.07,6.79],[left+width,50.57,6.79],[left,50.57,6.79],white,3,
          [u,v-.0615,u+.246,v-.0615,u+.246,v,u,v]);
        left+=width;
      }
      rib(0,6.562,59.22,60.02,8.56,.47,weather);strip(shields,59.24,.735,8.29,6.81,6);
      row(6,1.38,x=>{
        const Y=60.41;
        for(let s of [-1,1]){
          bar([x+s*.677,Y+.36,6.692],[x,Y+.97,6.692],.12,pale);
          bar([x+s*.42,Y+.71,6.705],[x,Y,6.705],.078,gold,2);
          bar([x+s*.42,Y+.71,6.705],[x,Y+.92,6.705],.075,gold,2);
          rib(x+s*.475,6.64,Y,Y+.61,.061,.091,pale);
        }
        mould(x,6.687,Y+.51,.137,gold);
        finial(x,6.68,Y+.92,.61,.071,gold,2);
      });
      // Hooked corner gargoyles and pinnacles, one per corner.
      const x=6.295;
      bar([x,59.71,x],[x+.77,60.43,x+.77],.26,stone);
      block(x+.71,x+.71,60.26,60.57,.42,.39,base);
      shaft(x,x,60.4,62.28,.187,.13,base,6);finial(x,x,62.21,1.42,.187,stone);
    });
  }
  function dormer(x,z,y,w,h,depth){
    const Y=y+h*.73;
    block(x,z-depth/2,y,Y,w,depth,slate,1);rib(x,z+.013,y,Y,w*.77,.053,shadow);
    for(const s of [-1,1]){
      rib(x+s*w*.45,z+.055,y-.03,Y,w*.1,.109,bronze,2);
      face([x,y+h,z+.16],[x+s*w*.64,Y,z+.129],[x+s*w*.64,Y,z-depth],[x,y+h,z-depth],roof,1);
    }
    gable(x,z+.109,Y,w*1.25,h*.29,w*.118,gold,2);
    mould(x,z+.1,y+h+.05,.094,gold);
    bar([x,y+h,z+.11],[x,y+h+.38,z+.1],.045,gold,2);
  }
  function bellRoof(y,Y,r,R,panels,crocks,style){
    skirt(y,Y,r*2,R*2,roof,1);
    const depth=t=>r+(R-r)*t;
    around(()=>{
      row(panels+1,2/panels,(v,i)=>{
        const edge=i===0||i===panels;
        bar([v*r,y,r+.02],[v*R,Y,R+.018],edge?.094:.044,edge?bronze:ironwork,edge?2:0);
      });
      for(let i=1;i<crocks;i++){
        const t=i/crocks,d=depth(t),b=y+(Y-y)*t;
        rib(0,d+.014,b,b+.044,d*2,.056,ironwork);
        const h=style===0?.21:.154;
        bar([d,b-.05,d],[d+h,b+.19,d+h],h*.6,gold,2);
        mould(d+h,d+h,b+.2,h*.68,lightGold);
      }
      if(style===0) {
        row(4,2.28,x=>dormer(x,depth(.087)+.11,y+.59,.805,1.56,1.01));
        row(3,2.18,x=>dormer(x,depth(.45)+.109,y+2.97,.77,1.53,.96));
      }else if(style===1){
        row(3,1.4,x=>dormer(x,depth(.16)+.07,y+.93,.49,.91,.71));
        row(2,1.45,x=>dormer(x,depth(.687)+.065,y+3.86,.454,.763,.6));
      }else row(1,0,x=>dormer(x,depth(.21)+.04,y+1.32,.41,.65,.51));
    });
  }
  function belfry(){
    // Open arcades surrounding a recessed louvred heart. Each gallery has
    // its own overhanging teeth, pierced railing, verde enamel and gilt trim.
    for(const [y,Y,r,N] of [[60.35,65.14,5.38,7],[72.32,77.43,2.94,6]]){
      const upper=y>70, f=upper?.69:1,w=2*r/N, core=r*(upper?.52:.69);
      // A generous recess behind the louvres keeps them stable even on the
      // distant bank with the game's decimetre near plane.
      band(y,Y-y,2*core-.42,shadow);band(y,.21,2*r+.52,weather);
      around(()=>{
        card(louvre,0,core+.017,y,Y,core*2,upper?0x7d8a89:0x98abaf);
        row(N,w,(x,j)=>{
          card(finery,x,r+.035,Y-2.13*f,Y,w,upper?0xffdc7d:0xf1d7ab);
          const u=x-w/2;
          block(u,r-.159,y,Y,f*.322,.49,upper?bronze:base);
          shaft(u,r+.05,y,Y,f*.122,f*.115,upper?gold:pale,6,upper?2:0);
          for(const h of [y+.23,Y-f*1.56])shaft(u,r+.046,h-.22*f,h,.124*f,.223*f,base,6);
          if(upper)mould(u,r+.079,Y-1.61*f,.129,gold);
          if(j===0){
            block(-r,r,y,Y,.51*f,.51*f,base);
            shaft(-r-.154,r+.147,y,Y,.096,.094,gold,5,2);
          }
        });
        strip(badge,Y+.051,.5*f,r*2+.36,r+.36,upper?2:3,0xf2cf79);
        strip(iron,Y+.56*f,.685*f,r*2+.57,r+.35,upper?2:3,0xffdc8d);
        if(upper)strip(iron,y+.28,.779,r*2+.32,r+.16,2,0x937545);
        row(N*2,2*r/(N*2),(x,j)=>{
          block(x,r+.185,Y-.205*f,Y+.047*f,.32*f,.31,.5>random()?bronze:stone,0,.509*f,.623);
          mould(x,r+.371,Y+.287*f,.204*f,j%2?gold:0x3a827b);
        });
        const k=r+.31;
        shaft(k,k,Y-.12,Y+1.89*f,.073,.054,bronze,5,2);
        bar([k-.335*f,Y+1.59*f,k],[k+.335*f,Y+1.59*f,k],.065,lightGold,2);
        mould(k,k,Y+1.63*f,.136,gold);finial(k,k,Y+1.72*f,1.17*f,.078,gold,2);
      });
      band(Y-.142,.181,r*2+.49,ironwork);
      band(Y,.56*f,r*2+.642,0x265956);band(Y+.534*f,.089,r*2+.854,gold,2);
    }
    bellRoof(65.72,72.34,5.68,3.11,12,8,0);
    skirt(71.94,72.31,6.54,6.93,bronze,2);
    bellRoof(77.88,83.53,3.11,1.42,8,7,1);
    bellRoof(83.5,90.42,1.435,.28,5,9,2);
    skirt(90.19,90.73,.62,1.31,bronze,2);band(90.73,.152,1.43,lightGold,2);
    shaft(0,0,90.87,95.74,.137,.061,gold,8,2);
    for(const h of [91.38,92.12,93.66,94.68,95.51])mould(0,0,h,.227,gold);
    around(()=>{
      bar([0,93.2,0],[0,93.2,.81],.095,gold,2);
      mould(0,.812,93.2,.126,lightGold);
      bar([0,92.39,0],[0,93.2,.73],.085,gold,2);
      bar([0,93.98,0],[0,93.2,.73],.085,gold,2);
      bar([0,94.98,0],[0,94.98,.367],.067,gold,2);
    });
    finial(0,0,95.35,.65,.101,lightGold,2);
  }
  precinct('Elizabeth Tower');
  at(0,29,.055,()=>{elizabethShaft();clockCase();belfry()});
  // Long ranges -----------------------------------------------------------
  // Alternate projecting oriels with straight bays along the Thames. Each
  // bay has an inset double transom, stone mullions and a heraldic frieze.
  function pinnacle(x,z,y,h,r,fancy=false){
    const a=y+h*.18,b=y+h*.57;
    shaft(x,z,y,a,r*1.06,r,stone,6);
    shaft(x,z,a,b,r*.86,r*.63,weather,6);
    shaft(x,z,b,b+h*.034,r*.8,r*.872,stain,6);
    shaft(x,z,b+h*.034,y+h,r*.794,0,stone,6);
    if(fancy){
      // Fluted tabernacle, little projecting shafts beneath a crocketed cap.
      // Silhouette matters here: four separate leaf buds, not stepped disks.
      card(blind,x,z+r*.889,a,b,r*.892,0xcbb491);
      for(const k of [-1,1]){
        shaft(x+k*r*.656,z+r*.56,a,b,r*.152,r*.12,pale,4);
        shaft(x+k*r*.656,z+r*.56,b,b+h*.132,r*.188,0,weather,4);
        for(let j=0;j<4;j++){
          const t=.655+j*.086,R=r*(.641-j*.157),H=y+h*t;
          shaft(x+k*R,z+r*.165,H,H+r*.31,r*.142,r*.083,base,4,0,k*r*.196,-r*.063);
        }
      }
      shaft(x,z,y+h-.37*r,y+h+.388*r,r*.135,r*.043,stain,5);
      mould(x,z,y+h+.144*r,r*.167,bronze);
    }
  }
  function rangePier(x,h,heavy,spire=true){
    rib(x,.174,-.55,h+.46,.791,.96,weather);
    rib(x,.651,.53,h+.41,.49,.216,base);
    both(s=>rib(x+s*.33,.622,1,h+.36,.119,.213,base));
    for(let y of [.07,5.06,6.54,11.76,13.23,18.74,h]){
      if(y>h)continue;
      rib(x,.421,y,y+.187,.9,.919,y===h?weather:base);
      if(heavy&&y>1&&y!==h){
        card(finery,x,.801,y-1.11,y,.59,0xdbc69e);
        block(x,.686,y-.35,y,.42,.105,stone,0,.59,.31);
      }
    }
    if(heavy){
      for(const y of [5.25,11.96])card(blind,x,.785,y,y+1.235,.479);
      for(const y of [2.47,8.96,15.36]){
        rib(x,.763,y,y+.077,.57,.12,pale);
        shaft(x,.771,y-.21,y,.17,.26,stain,5);
      }
    }
    if(spire){
      rib(x,.28,h-.21,h+1.09,.902,1.113,stone);
      card(finery,x,.85,h-.09,h+.96,.69);
      pinnacle(x,.25,h+.8,4.77,.482,heavy);
    }
  }
  function bay(x,w,h,i,heavy,oriel=false){
    const W=w-.92,d=oriel?.79:0,z=d+.051;
    const variation=random();
    const tint=variation<.23?0xb3a492:variation<.47?0xc2bbad:variation<.8?0xe9e2d4:0xfff4e6;
    if(oriel)rib(x,.16,.26,h-.93,W+.08,.904,weather);
    if(heavy){
      reveal(pane2,x,d-.16,-2.65,-.44,W*.553,.24,0xada59b);
      rib(x,d+.02,-.42,.24,w-.66,.531,stain);
    }
    const levels=[[.7,4.99],[6.92,11.57],[13.62,18.55]];
    if(h>=23)levels.push([19.37,h-1.19]);
    for(let j=0;j<levels.length;j++){
      const [y,Y]=levels[j],id=j===3?pane3:pane4;
      if(Y>h)continue;
      const panelWidth=W*(oriel?.94:.848);
      const shade=j===0&&variation<.7?0xc8bfac:tint;
      reveal(id,x,d-.152,y,Y,panelWidth,.312,shade);
      both(s=>{
        rib(x+s*(panelWidth*.5+.129),z,y-.03,Y+.08,.228,.42,base);
        if(heavy){
          rib(x+s*(panelWidth*.5+.233),z+.08,y-.074,Y+.047,.096,.45,pale);
          card(effigy,x+s*(W*.5-.072),z+.222,y,Y,.375,0xd3c0a5);
        }
      });
      if(j!==3){
        rib(x,d+.005,y,Y,.138,.327,base);
        rib(x,d+.015,(y+Y)/2-.076,(y+Y)/2+.05,panelWidth,.254,base);
        if(heavy)both(s=>rib(x+s*panelWidth*.249,d-.013,y,Y,.089,.287,stone));
      }
      rib(x,z-.029,y-.219,y-.035,W,.659,base);
      rib(x,z-.02,Y+.035,Y+.196,W,.662,weather);
    }
    for(const y of [5.31,11.98]){
      card(badge,x,d+.037,y,y+1.132,W-.46,0xe4ccac);
      if(heavy)row(5,(W-.46)/4,u=>rib(x+u,z+.064,y,y+1.14,.094,.325,stone));
    }
    const top=h-.93;
    card(arcade,x,z,top,top+1.15,W+.11,0xe9d7ba);
    if(heavy){
      card(finery,x,z+.302,h-.76,h+.67,.876);
      pinnacle(x,z+.074,h-.179,2.49,.209);
    }
  }
  function pitched(w,d,y,h,rich=false,hip=0){
    // A ridge running along local X. A narrow raised seam breaks each roof light.
    const W=w-2*hip;
    block(0,0,y,y+h,w,d,roof,1,W,.27);
    block(0,0,y+h-.1,y+h+.14,W+.082,.414,ironwork);
    if(!rich)return;
    const n=Math.max(1,Math.floor(W/2.35));
    for(const side of [1,-1]){
      row(n,W/n,x=>bar([x,y,d*.5*side],[x,y+h+.09,.13*side],.067,ironwork));
      for(let i=1;i<4;i++){
        const t=i/4;rib(0,side*((1-t)*d*.5+t*.14),y+t*h-.03,y+t*h+.047,w-t*2*hip,.104,slate);
      }
    }
    strip(iron,y+h+.06,.59,W,0,Math.ceil(W/4.33),0xab9e83);
  }
  function facade(w,h,N,rich,oriels=false){
    const pitch=w/N;
    for(const [y,H,z,d,c] of [[-.22,.63,.024,.697,weather],[.31,.258,.061,.774,base],[5.07,.23,.08,.851,base],[6.58,.225,.07,.834,stone],[11.7,.253,.08,.859,base],[13.31,.247,.087,.736,base],[18.7,.28,.04,.84,base],[h-1.08,.182,.056,.784,weather],[h,.231,.091,.928,base]])
      rib(0,z,y,y+H,w,d,c);
    row(N,pitch,(x,i)=>bay(x,pitch,h,i,rich,oriels&&i%2===0));
    row(N+1,pitch,x=>rangePier(x,h,rich));
  }
  // Centred on the front elevation; all volume extends back from the line.
  function range(x,z,a,w,d,h,N,rich=true,oriels=false){
    at(x,z,a,()=>{
      block(0,-d/2-.12,-4.7,h-.41,w,d-.24,weather);
      block(0,-d/2,-4.7,-3.24,w+.27,d+.28,stain);
      at(0,-d/2,0,()=>pitched(w,d,h-1.08,5,rich,.35));
      facade(w,h,N,rich,oriels);
      at(0,-d,pi,()=>{
        strip(pane4,1,4,w-.87,.027,N,0xc6bdac);
        for(const y of [6.79,13.19])row(N,w/N,u=>card(pane4,u,.027,y,y+4.73,w/N*.69,0xccbdab));
        for(const y of [5.4,12.28,h-.35])rib(0,.034,y,y+.206,w,.477,base);
      });
    });
  }
  // Four corner turrets rise through the parapet on every square river tower.
  function pavilion(x,z,w,d,h,rich=true){
    at(x,z,0,()=>{
      block(0,0,-4.45,h-.77,w-.464,d-.464,weather);
      for(const [y,H,th,col] of [[-.41,.82,.39,stain],[.43,.32,.668,base],[5.28,.28,.36,stone],[6.64,.26,.44,base],[11.94,.3,.51,stone],[13.33,.25,.39,base],[19.5,.35,.57,base],[h-8.5,.42,.47,weather],[h-7.97,.19,.71,pale],[h-2.12,.22,.42,stain],[h-.17,.36,.67,pale]])
        block(0,0,y,y+H,w+th,d+th,col);
      block(0,0,h-1.23,h+3.15,w-.85,d-.98,roof,1,w*.32,d*.31);
      block(0,0,h+3.08,h+3.72,w*.34,d*.347,ironwork);
      block(0,0,h+3.66,h+4.88,w*.36,d*.363,roof,1,.19,.18);
      finial(0,0,h+4.85,2.125,.151,bronze,2);
      around(i=>{
        const W=i%2?d:w,D=i%2?w:d;
        at(0,D/2,0,()=>{
          const width=W-2.23;
          const projection=i===3&&(h>=30);
          if(projection)rib(0,.246,.11,h-8.11,width*.78,1.291,weather);
          let f=projection?1.049:0;
          for(const [y,Y] of [[.78,5.18],[6.98,11.8],[13.72,19.32],[20.02,h-8.68],[h-7.59,h-2.41]]){
            if(Y-y<1)continue;
            const high=y>=h-7.6;
            if(high)f=0;
            const width1=width*(high?.55:f?.69:.806);
            reveal(high?tall:pane4,0,f-.135,y,Y,width1,.29,0xe9d9c0);
            row(high?4:5,width1/(high?3:4),(xp,j)=>rib(xp,f+.015,y,Y,.136,.41,base));
            rib(0,f+.041,y-.21,y,width1+.31,.549,base);
            rib(0,f+.04,Y,Y+.114,width1+.23,.49,base);
            if(!high)rib(0,f-.019,(y+Y)/2-.1,(y+Y)/2+.046,width1,.346,base);
            if(rich)both(s=>card(effigy,s*(width1/2+.337),f+.053,y,Y,.503));
          }
          for(const Y of [5.64,12.25])card(badge,0,f+.17,Y,Y+1.01,width*.817);
          strip(arcade,h-2,1.85,width+.58,.118,2,0xdbccaf);
          strip(iron,h+.173,.905,W,.031,2,0xd3c2a8);
          both(s=>{
            const a=s*width*.446;
            rib(a,.058,h-8,h+1.28,.45,.671,base);
            pinnacle(a,.118,h+.15,3.65,.337);
          });
          pinnacle(0,.13,h-.06,5.97,.437,true);
          if(rich)row(3,W*.178,u=>{
            rib(u,-1.56,h+.72,h+1.91,.638,.674,stain);
            card(louvre,u,-1.2,h+.77,h+1.86,.477);gable(u,-1.19,h+1.85,.727,.53,.097,bronze,2);
          });
        });
        const u=W/2-.26,v=D/2-.21;
        shaft(u,v,-4.54,h+1.37,.914,.778,stone,8);
        for(let y of [.43,5.3,6.7,12,13.43,19.5,h-8.4,h-2,h+.24])shaft(u,v,y,y+.37,1.033,.977,base,8);
        for(const t of [-.47,0,.47])shaft(u+t,v+.748,.23,h+.35,.117,.108,pale,4);
        pinnacle(u,v,h,8.09,.93,true);
        if(rich)both(s=>pinnacle(u+.64*s,v+.33,h-.29,4.97,.22));
      });
    });
  }
  function vent(x,z,w,y,h,spike){
    at(x,z,0,()=>{
      band(y,h-y,w,weather);band(h-.67,.55,w+.31,base);
      band(h-3.93,.241,w+.14,stone);
      around(()=>{
        card(arcade,0,w/2+.015,h-3.63,h-.71,w*.823);
        card(pane3,0,w/2+.017,Math.max(h-11,y+.1),h-4.19,w*.698,0xbcb6b0);
        rib(w*.411,w*.483,y,h+.09,w*.123,w*.183,base);
        pinnacle(w*.403,w*.412,h-.16,spike*.53,w*.091);
      });
      skirt(h-.46,h+spike*.47,w-.326,w*.32,roof,1);
      band(h+spike*.452,spike*.173,w*.368,ironwork);
      skirt(h+spike*.62,h+spike*.91,w*.452,.18,roof,1);
      finial(0,0,h+spike*.861,spike*.139,.13,gold,2);
    });
  }
  // Elizabeth's west stair and the covered colonnade on New Palace Yard.
  function yard(){
    range(-2.56,61.98,pi/2,52.4,13.68,20.07,11);
    range(-14.7,88.43,pi,23.7,7,19.92,5,false);
    // Keep clear of the site's continuous enclosure at world z=17.936.
    at(-3.27,55.814,pi/2,()=>{
      block(0,3.84,5.31,6.26,71.71,7.81,stone);
      block(0,3.84,6.26,6.52,71.79,8.06,base);
      row(15,4.72,x=>{
        card(finery,x,7.63,2.14,5.83,4.48);
        card(badge,x,7.79,5.51,6.26,4.22);
      });
      row(16,4.72,x=>{
        rib(x,7.38,-.59,6.41,.81,1.31,base);
        rib(x,7.98,-.46,6.49,.471,.66,stone);
        block(x,7.38,3.91,5.49,.86,1.124,base,0,1.441,1.554);
        rib(x,7.39,.1,.661,1.09,1.716,weather);
        pinnacle(x,7.72,6.38,1.495,.225);
      });
      block(-32.26,3.61,-.31,5.53,7.34,7.73,weather);
      card(portal,-32.26,7.5,-.01,5.4,4);
      at(-35.957,3.762,pi/2,()=>{
        card(arcade,0,.056,1.23,4.786,5.61,0xc2b096);
        row(4,1.863,x=>{
          rib(x,.179,.42,5.42,.343,.476,base);
          card(effigy,x,.467,1.514,4.904,.411);
          shaft(x,.324,4.91,5.39,.153,.312,pale,5);
        });
        for(let y of [.17,.883,4.928,5.366])rib(0,.14,y,y+.21,7.195,.54,base);
        strip(badge,5.538,.699,7.37,.037,2);
        both(s=>pinnacle(s*3.384,.081,6.453,1.783,.244,true));
      });
    });
    // Short exposed return from Elizabeth Tower to the Speaker's elevation.
    at(11.172,39.61,-pi/2,()=>{
      for(const y of [.641,6.94,13.54]) {
        rib(0,.159,y-.297,y-.069,6.864,.555,base);
        row(2,2.883,x=>reveal(pane2,x,.082,y,y+4.821,2.41,.275,0xe7d8c5));
      }
      row(3,2.88,x=>{
        rib(x,.23,-.43,20.17,.45,.763,base);rib(x,.58,.46,20.52,.197,.312,pale);
        pinnacle(x,.337,19.96,4.04,.35,true);
      });
      for(const y of [5.74,12.082])strip(badge,y,1.067,5.64,.314,2);
      card(arcade,0,.312,18.732,20.098,6.42);
      rib(0,.24,20.09,20.344,6.915,.748,pale);
    });
    vent(-3.42,89.26,4.5,13.54,25.7,6.78);
    vent(7.68,42.92,2.7,16,25.6,5.3);
  }
  // Set out all Barry ranges in the river-front grid. Local +X points ENE
  // across the terrace, +Z runs south along the long facade.
  at(0,0,.069,()=>{
    precinct('New Palace Yard & Speaker’s House');
    yard();
    range(28.93,42.63,pi,44.7,9.21,20,8);
    range(56.06,60.03,-pi/2,15.59,13.61,20.12,3,false);
    pavilion(51.18,46.7,10.41,8.63,28.39);
    pavilion(51.39,67.26,10.44,8.53,28.24);
    vent(44.34,68.32,4.59,15.3,26.97,10.9);
    precinct('Commons & Lords river front');
    range(56.19,103.54,-pi/2,64.51,10.61,20,12,true,true);
    range(56.19,175.46,-pi/2,62.86,10.72,24.02,11,true,true);
    range(56.19,247.58,-pi/2,65.11,10.68,20.08,12,true,true);
    pavilion(51.53,140.03,10.96,8.89,31.12);
    pavilion(51.56,210.98,10.92,8.92,31.04);
    vent(44.35,175.59,5.41,19,33.94,13.24);
    precinct('Black Rod & southern elevation');
    // The surveyed OSM building outlines and the playable quay disagree by
    // about a metre here. Set only the two end pavilions and their link back
    // 2.25m so that the base mouldings stay on the terrace, not over water.
    at(-2.25,0,0,()=>{
      range(67.14,294.04,-pi/2,12.97,11.34,21.44,3,false);
      pavilion(61.93,284.2,11.47,8.66,28.02);
      pavilion(61.82,304.15,11.63,8.87,28.27);
    });
    range(29.01,307.57,0,55.86,9.65,20.025,10);
    range(-4.94,307.44,0,13.89,14.89,20.08,3,false);
    vent(44.32,281.92,4.8,15,27.1,10.36);
    vent(17.03,294.11,4.12,11,28.51,5.93);
    precinct('Peers’ Entrance & Abingdon Street');
    range(-28.61,205.86,pi/2,49.45,9.01,19.98,10,true,true);
    range(-28.65,263.02,pi/2,49.72,9.16,20,10,true,true);
    pavilion(-24.12,234.45,9.94,8.84,25.52);
    at(-29.46,234.36,pi/2,()=>{
      block(0,1.94,-.67,5.35,8.34,4.31,weather);
      card(portal,0,4.132,-.13,5.19,4.267);
      card(badge,0,4.141,5.336,6.139,7.22);
      block(0,2.003,5.31,5.63,8.39,4.535,base);
      both(s=>pinnacle(3.84*s,3.969,5.33,2.56,.374));
    });
    precinct('Courts, chambers & lanterns');
    // The intervening roofs are independent volumes, not a solid podium:
    // keep Speaker’s, Commons’, Peers’, Star Chamber and Royal Courts open.
    function wing(x1,x2,z1,z2,h,roofHeight,chimneys=0){
      const depth=z2-z1,width=x2-x1,w=Math.max(depth,width),d=Math.min(depth,width);
      at((x1+x2)/2,(z1+z2)/2,width>depth?0:pi/2,()=>{
        block(0,0,-1,h,w,d,weather);
        block(0,0,h-.36,h,w+.343,d+.376,base);
        pitched(w,d,h-.21,roofHeight,false,Math.min(3,w/4));
        around(i=>{
          const A=i%2?d:w,B=i%2?w:d,N=Math.max(1,Math.floor(A/4.38));
          for(let y=1.68;y<h-2;y+=5.747){
            row(N,A/N,u=>card(pane4,u,B/2+.043,y,Math.min(h-.81,y+3.893),A/N*.69,0xc3b7a4));
          }
          if(i%2)return;
          row(N+1,A/N,u=>rib(u,B/2,1,h+.352,.401,.428,base));
          if(chimneys)row(chimneys,w/chimneys,u=>{
            const Y=h+roofHeight+.23+random()*2.09;
            block(u,B*.305,h-.24,Y,1.403,1.08,stain);block(u,B*.305,Y-.241,Y+.157,1.697,1.433,stone);
            for(const s of [1,-1])shaft(u+s*.371,B*.305,Y,Y+.381,.243,.272,groove,5);
          });
        });
      });
    }
    for(const a of [
      [42,46.39,49.8,87.22,17.63,4.2],[33.47,46,71.76,135.91,20.06,4.17,4],
      [10.41,42.88,85.53,96.27,18.13,4.04,4],[-25.58,-15.9,93,132.9,15.12,3.82],
      [-9,20.15,130.3,146.56,22.41,5.51,2],[.89,18.21,86,134.3,23.79,4.27,4],
      [20.01,46.52,135.89,146.14,21.89,5.26,2],[36.28,45.92,141.27,211.17,18.68,3.84,5],
      [19.69,36.58,169.99,181.57,21.72,5.98],[4.5,14.73,145.06,167.16,21.4,5.32],
      [4.72,14.31,185.29,216.91,22.41,4.95],[15.87,46.63,205.67,216.88,21.14,5.67,3],
      [32.78,46.55,214.78,280.33,20.51,3.84,5],[41.93,56.66,280.04,301.16,19.8,4.96],
      [1.9,17.81,214.47,294.75,20.74,3.84,6],[-21.5,2.3,205.28,217.07,19.69,4.53,2],
      [-20.22,-13.38,186.52,284.29,14.71,3.64,7],[-15.44,2.27,245.16,258.36,12.61,2.89],
      [-11.1,15.85,292.42,299.43,19.73,4.39],[-21.4,3.14,280.01,292.92,14.62,2.59],
      [17.21,34.72,254.1,262.84,14.42,3.77],[-4.77,2.4,205.06,292.34,11.27,2.36],
      [-24.45,1.74,124.51,136.8,14.64,3.32],[-11.2,-4.2,136.12,168.43,12.07,3.11],
      [-25.54,-10.61,158.1,166.92,11.71,2.59],[-24.34,-4.41,192.17,200.11,13.47,3.92]
    ])wing(...a);
    vent(9.91,90.11,4.48,21.67,37.46,10.52);
    vent(.9,139.74,4.14,21.82,32.62,5.71);
    vent(1.67,210.67,6.91,15.39,34.23,16.17);
  });
  // Victoria Tower --------------------------------------------------------
  function royalStandard(){
    // A gently billowed Union Flag. The finial at 120m includes the flagstaff;
    // the eight-sided masonry lanterns end at 96m.
    shaft(0,0,85,119.41,.191,.079,ironwork,8);
    mould(0,0,119.58,.353,gold);finial(0,0,119.63,.37,.067,gold,2);
    around(()=>bar([0,111,0],[0,84.1,5.15],.042,ironwork));
    const part=(i,t)=>[i*.398,118-4.91*t-.994*i/16+sin(i*.633)*.251*(i/16),i*-.607+sin(.821*i+.69*t)*.644*Math.min(1,i*.33)];
    const u=i=>(flag%4)/4+.002+i/16*.246;
    for(let i=0;i<16;i++)for(let j=0;j<3;j++){
      const y=j/3,Y=(j+1)/3,v=.248-.246*Y,V=.248-.246*y;
      face(part(i,Y),part(i+1,Y),part(i+1,y),part(i,y),white,3,[u(i),v,u(i+1),v,u(i+1),V,u(i),V]);
    }
  }
  function victoriaLantern(){
    const r=2.024;
    shaft(0,0,-2,76.85,2.24,r,stone,8);
    for(let y of [.24,5.47,14.12,20.51,22.64,38.92,40.08,45.86,47.31,62.22,63.91,69.7,74.25,76.6]){
      shaft(0,0,y-.4,y,2.15,2.424,weather);shaft(0,0,y,y+.238,2.425,2.301,base);
    }
    around(()=>{
      const a=r*Math.tan(pi/8);
      // Continuous cluster shafts interrupt the strings, then stand free.
      shaft(a,r,-.5,77.53,.21,.167,base,5);
      for(let y of [4,10,16,24,30,36,42,49,55,61,66,71]){
        shaft(a,r,y-.4,y,.167,.327,weather,5);
        shaft(a,r,y,y+.151,.324,.296,pale,5);
      }
      for(let y of [14.5,20.87,40.26,64.25,70.1])card(finery,0,2.28,y,y+(y===20.87?1.59:3.146),1.49,0xddc6a4);
      for(let y of [22.87,47.57]){
        const z=y>40?2.117:2.176;
        card(blind,0,z,y,y+14.19,1.247,0xd4c9ba);
        rib(0,z+.05,y,y+14.134,.137,.119,base);
        for(let h of [4,9])card(finery,0,z+.149,y+h,y+h+2,1.019);
      }
      for(const [y,Y] of [[76.68,82.09],[82.49,87.34]]){
        shaft(a,1.933,y,Y,.248,.213,base,5);
        card(finery,0,2.039,Y-2.365,Y,1.664,0xe8d8bf);
        rib(a,2.187,y-.032,Y+.15,.109,.162,pale);
      }
      pinnacle(a,1.97,86.69,3.75,.258);
      bar([a,87.45,2.025],[.041,94.92,.118],.134,bronze,2);
    },8);
    for(const y of [76.73,82.03,87.16]){
      shaft(0,0,y-.27,y,2.017,2.329,base);
      shaft(0,0,y,y+.38,2.326,2.19,weather);
    }
    shaft(0,0,87.46,94.79,2.084,.14,weather);
    for(let j=0;j<7;j++){
      let y=88.28+j*.937,r=2.111-j*.241;
      shaft(0,0,y,y+.29,r,r*.895,base);
    }
    mould(0,0,95,.371,gold);finial(0,0,95.14,.86,.168,lightGold,2);
  }
  function victoria(){
    band(-2,76,19.02,weather);
    for(const [y,h,r,c] of [[.27,.73,19.84,stain],[14.44,.62,19.88,stone],[20.61,.54,20.06,base],[21.46,.86,19.73,weather],[22.42,.31,20.1,pale],[38.91,.382,19.91,pale],[39.63,.54,20.099,base],[45.91,.416,19.89,base],[47.01,.43,20.134,pale],[62.12,.579,20.16,base],[63.69,.328,19.99,weather],[69.62,.495,20.012,base],[72.21,.48,19.984,pale]])band(y,h,r,c);
    skirt(72.76,83.85,18.97,11.91,roof,1);
    band(83.37,1.02,12.39,ironwork);band(84.31,.34,12.67,gold,2);
    band(84.49,3.01,5.45,weather);skirt(87.51,92.73,5.88,.34,roof,1);
    around(i=>{
      // Four great portal arches, with the sovereign's entrance to Abingdon St.
      card(portal,0,9.568,-.3,14.17,10.92,0x9d8b73);
      for(let k=0;k<3;k++){
        const z=9.68+k*.21,w=5.39+k*.348;
        both(s=>{
          rib(s*w,z,.1,8.762,.384,.44,base);
          for(let j=0;j<7;j++){
            const p=t=>[s*w*(1-t*t),8.58+t*5.615+k*.139,z];
            bar(p(j/7),p((j+1)/7),.382,k%2?weather:base);
          }
        });
      }
      for(let [y,Y] of [[15.34,20.49],[40.5,45.76],[64.46,69.48]]){
        strip(arcade,y,Y-y,14.49,9.571,2,0xf6debc);
        row(13,1.187,x=>{
          rib(x,9.712,y,Y,.181,.459,base);
          if(y<20)card(effigy,x,9.973,y,Y,.552);
          else card(finery,x+.57,9.945,Y-1.64,Y,1.024);
        });
      }
      for(let y of [21.04,39.39,46.29,62.81,70.22])strip(badge,y,.798,14.35,10.046,4);
      for(const [y,Y] of [[23.01,38.89],[47.68,62.18]]){
        row(3,4.227,x=>{
          card(tall,x,9.55,y,Y,4.25,0xdccfc3);
          for(let s of [-1,1]){
            rib(x+s*.54,9.709,y+.626,Y-3.264,.15,.354,weather);
            rib(x+s*1.907,9.767,y,Y-2.97,.341,.642,base);
            for(let j=0;j<5;j++){
              const p=t=>[x+s*1.899*(1-t*t),Y-3.518+t*3.797,9.987];
              bar(p(j/5),p((j+1)/5),.248,pale);
            }
          }
          rib(x,9.799,y+(Y-y)*.46,y+(Y-y)*.46+.338,3.464,.397,base);
          card(finery,x,9.979,Y-3.816,Y+.141,3.708);
          pinnacle(x,9.992,Y+.012,1.957,.212);
        });
        row(4,4.227,x=>{
          rib(x,9.889,y-.196,Y,.288,.618,stone);
          card(effigy,x,10.225,Y-4.71,Y+.355,.697);
          pinnacle(x,10.068,Y-1.36,2.99,.35);
        });
      }
      row(3,4.218,x=>{
        rib(x,9.344,72,75.58,3.959,1.068,base);
        card(arcade,x,9.896,72.66,75.42,3.823);
        gable(x,9.928,75.44,4.24,1.851,.274,pale);
        card(finery,x,9.986,74.1,76.58,1.841);
        pinnacle(x,9.792,76.19,3.09,.257,true);
        dormer(x,7.765,78.81,1.093,2.19,1.51);
      });
      row(4,4.23,x=>pinnacle(x,9.616,72.11,5.67,.42));
      strip(iron,84.54,1.46,12.39,6.22,3,0xffdb64);
      row(4,3.69,x=>pinnacle(x,5.71,83.83,4.03,.36));
      card(arcade,0,2.74,84.57,87.48,5.36);
      bar([2.924,87.54,2.924],[.145,92.81,.155],.19,gold,2);
      at(9.47,9.47,0,victoriaLantern);
    });
    royalStandard();
  }
  // Central Tower: octagonal glazed drum, flying buttresses, open lantern
  // and Pugin's tall pierced stone needle above the Central Lobby.
  function centre(){
    shaft(0,0,-1.3,25.31,10.63,10.63,weather);
    shaft(0,0,24.1,45.03,6.129,6.129,weather);
    for(let y of [23.82,24.78,43.68,44.79])shaft(0,0,y,y+.445,6.651,6.811,base);
    shaft(0,0,45.21,51.633,6.747,3.12,stain);
    for(let i=1;i<9;i++){
      const y=45.21+i*.702,r=6.861-.391*i;
      shaft(0,0,y,y+.34,r,r-.155,stone);
    }
    shaft(0,0,51.17,52,3.314,3.5,base);
    shaft(0,0,60.8,62.33,3.28,3.39,weather);
    shaft(0,0,62.34,64.11,3.49,2.29,stone);
    shaft(0,0,64.04,77.55,2.371,.28,stain);
    around(()=>{
      strip(pane3,6,15.33,8.47,10.659,2);
      const a=6.14*Math.tan(pi/8);
      both(s=>{
        const x=s*1.118;
        card(tall,x,6.16,25.3,43.57,2.239,0xc6c9be);
        card(finery,x,6.335,40.37,43.67,2.182);
        for(const y of [30.15,35.21])rib(x,6.217,y,y+.214,2.247,.29,base);
      });
      rib(0,6.31,25.16,44,.271,.39,pale);
      shaft(a,6.139,22.09,46.1,.581,.539,base,6);
      pinnacle(a,6.139,44.99,7.09,.502,true);
      rib(0,5.46,45.29,48.91,1.83,1.622,stone);
      card(pane2,0,6.289,45.61,48.956,1.4,0x897863);
      gable(0,6.296,48.86,2.06,1.512,.221,pale);
      for(const [y,Y,r,R,h] of [[23.74,39.23,6.31,8.23,7.23],[48.42,58.2,3.31,4.76,5.23]]){
        const x=R*Math.tan(pi/8),X=r*Math.tan(pi/8),w=y<30?.392:.19;
        shaft(x,R,y,Y,w,w*.864,base,6);
        for(let b of [Y-.74,y+2.27])bar([X,b+2.091,r],[x,b,R],w*1.36,stone);
        shaft(x,R,Y-.45,Y,w*1.24,w*1.34,weather,6);
        pinnacle(x,R,Y,h,w*.913);
      }
      shaft(1.284,3.091,51.61,62.98,.229,.23,base,6);
      rib(0,3.006,51.8,60.84,.171,.26,stone);
      card(finery,0,3.145,58.04,60.94,2.481);
      rib(0,3.058,55.36,55.65,2.581,.331,base);
      pinnacle(1.284,3.09,61.74,4.824,.241,true);
      bar([.976,64,2.38],[.113,77.61,.284],.123,weather);
      for(let i=0;i<13;i++){
        const y=64.32+i*.969,r=2.416-i*.15;
        shaft(r*.4142,r,y,y+.347,.183,.045,base,4);
      }
    },8);
    mould(0,0,77.62,.418,gold);finial(0,0,77.85,1.96,.145,gold,2);
  }
  precinct('Victoria Tower');at(-40.11,296,.069,victoria);
  precinct('Central Lobby');at(-2.5,175.65,.069,centre);
  // Westminster Hall predates the rest of the Palace. The older grid is
  // skewed a further three degrees and the masonry here is cooler and paler.
  function hallPier(x,z){
    block(x,z,-1,10.2,2.318,3.29,0xc8af91,0,1.634,2.021,0,-.265);
    block(x,z-.146,9.98,10.32,1.939,2.63,weather);
    block(x,z-.146,10.32,13.68,1.581,1.992,0xd9c3a4);
    block(x,z-.146,13.68,17.357,1.841,2.11,0xb5a083,0,.079,.067);
    for(const s of [1,-1])bar([x+s*1.017,13.124,z+.876],[x,14.941,z+.876],.196,pale);
    for(let i=0;i<4;i++){
      const w=1.819-.373*i, y=14.027+i*.756;
      block(x,z-.128,y,y+.174,w,w+.179,base);
    }
    finial(x,z-.146,17.051,1.13,.217,stone);
    bar([x,9.076,z-.91],[x,13.96,z-7.94],1.32,weather);
    bar([x,9.753,z-.91],[x,14.64,z-7.94],.463,pale);
    for(let h of [1.59,4.23,6.81,8.755])block(x,z-.092,h,h+.162,2.46-h*.059,3.439-h*.102,stone);
  }
  function cupola(x,z,h,r){
    shaft(x,z,h-2,h+1.231,r,r,ironwork);
    shaft(x,z,h+1.249,h+1.66,r*1.13,r*1.17,stain);
    at(x,z,0,()=>around(()=>{
      shaft(.41*r,r,h+1.35,h+4.5,r*.116,r*.11,ironwork,4);
      card(finery,0,r,h+3.05,h+4.38,r*.81,0x6e7776);
      pinnacle(.407*r,r,h+4.15,1.23,r*.095);
    },8));
    shaft(x,z,h+4.308,h+4.59,r*1.082,r*1.171,ironwork);
    shaft(x,z,h+4.59,h+8.72,r*1.139,.082,slate,8,1);
    finial(x,z,h+8.592,1.284,.11,bronze,2);
  }
  function keep(x,z,y,w){
    at(x,z,0,()=>{
      band(-2,y+1.9,w,0xd4bb9b);band(y-.52,.412,w+.41,0xd4b890);band(y-2.91,.252,w+.19,base);
      around(()=>{
        card(tall,0,w*.5+.025,6.63,y-4,w*.423,0xf3e5d1);
        row(5,w/5,u=>rib(u,w*.5,y-.354,y+.609,w/9,.59,base));
        shaft(w*.446,w*.446,.1,y+1.83,.994,1.13,0xdfc9a6);
        shaft(w*.446,w*.446,y+1.72,y+2.279,1.197,1.19,base);
        for(let i=0;i<8;i++){
          const t=tau*i/8;
          block(w*.446+sin(t)*.93,w*.446+cos(t)*.93,y+2.234,y+2.658,.571,.554,0xd7c5a4);
        }
      });
    });
  }
  precinct('Westminster Hall & St Stephen’s Porch');
  at(0,0,.119,()=>{
    at(-35.58,130.84,pi/2,()=>{
      block(0,0,-.42,14.29,75.43,23.11,0xcdb295);
      pitched(75.63,23.29,14.05,14.13,true,0);
      around(()=>{
        for(const y of [9.583,13.89,15.61])rib(0,11.54,y,y+.315,75.396,.765,base);
        row(23,3.312,x=>rib(x,11.34,14.146,15.676,2.375,.758,0xdbc49f));
        row(12,5.746,x=>{
          card(tall,x,11.587,6.476,13.54,3.783);
          rib(x,11.587,12.029,13.39,.117,.262,base);
        });
      },2);
      block(3.43,14.207,-.89,9.731,64.121,6.58,0xd6bf9d);
      for(const y of [1.278,8.314,9.668])rib(3.43,17.469,y,y+.303,64.358,.607,base);
      row(12,5.749,x=>{
        // Two windows between each pair of flying buttresses. Align the
        // smaller intermediate pier with the masonry, not the glazing.
        const X=x+2.51;
        if(X< -27.4||X>35.13)return;
        reveal(tall,X,17.568,3.58,7.83,2.741,.272,0xf3e3c7);
        rib(X,17.594,3.231,3.552,2.955,.664,base);
        card(portal,X,17.62,-.66,2.713,2.53,0x807c76);
      });
      row(6,11.497,x=>hallPier(x+2.51,18.844));
      row(5,11.497,x=>{
        rib(x+2.51,17.764,-.38,5.262,.71,.927,0xd8be97);
        gable(x+2.51,18.158,5.17,.934,.798,.152,base);
      });
    });
    // Richard II's north portal with the great traceried window above it.
    at(-35.546,93.23,pi,()=>{
      face([-11.548,13.056,.09],[11.548,13.056,.09],[0,28.16,.09],null,0xd7bf9f);
      block(0,1.36,-.41,18.268,14.45,3.662,0xd6be99);
      face([-7.22,18.19,3.232],[7.22,18.19,3.232],[0,28.09,3.232],null,0xd6be99);
      gable(0,3.305,18.131,14.263,10.012,.472,pale);
      card(tall,0,3.407,7.916,24.127,10.63);
      // The head is pointed, so a rectangular return here would cross the
      // sloping roofline and show a black horizontal stroke against the sky.
      both(s=>{
        rib(5.239*s,3.548,7.81,19.65,.349,.652,base);
        for(let j=0;j<9;j++){
          const p=t=>[s*5.238*(1-t*t),19.56+t*4.626,3.729];
          bar(p(j/9),p((j+1)/9),.366,pale);
        }
      });
      row(7,1.391,x=>rib(x,3.63,8.124,22.338-Math.abs(x)*1.013,.209,.47,base));
      for(const y of [7.262,7.676,15.219])rib(0,3.51,y,y+.367,13.65,.632,pale);
      card(portal,0,3.344,-.16,7.113,7.43);
      both(s=>{
        rib(5.867*s,3.63,-.411,17.506,1.134,1.446,base);
        rib(s*4.02,3.599,.26,7.051,.558,.981,base);
        pinnacle(s*5.894,3.602,17.293,5.211,.62,true);
      });
    });
    keep(-46.794,90.976,21.792,7.658);keep(-24.63,90.933,21.789,7.343);
    cupola(-35.621,147.054,26.67,1.39);
    pinnacle(-35.58,93.36,26.818,8.41,.542,true);
    block(-59.34,98.912,-1.16,9.505,18.66,12.61,0xd5c09e);
    at(-59.34,98.91,0,()=>pitched(18.814,13.214,9.103,5.847,true));
    at(-59.34,92.456,pi,()=>{
      row(4,4.526,x=>reveal(tall,x,0,1.57,8.253,3.429,.421));
      for(let y of [.83,8.59,9.441])rib(0,.023,y,y+.383,18.786,.703,base);
    });
    at(-68.77,98.92,pi/2,()=>{
      row(3,3.91,x=>reveal(tall,x,0,1.59,8.196,2.799));
      gable(0,.09,9.163,13.29,5.852,.391,pale);
      card(arcade,0,.154,9.337,11.883,5.933);
    });
    // St Stephen's: twin octagonal stair turrets bookend a deep western porch.
    range(-23.17,180.78,0,56.53,11.675,20.08,10,false);
    at(-23.18,175.092,0,()=>pitched(56.732,11.86,19.331,8.764,true));
    at(-51.33,174.467,pi/2,()=>{
      card(portal,0,.197,-.037,7.814,6.278);
      card(tall,0,.239,8.044,20.114,6.929);
      gable(0,.18,19.26,11.82,8.911,.427,pale);
      row(5,1.133,x=>rib(x,.371,8.118,18.11,.111,.392,base));
      for(let y of [7.61,19.585])rib(0,.347,y,y+.344,9.21,.821,base);
      pinnacle(0,.21,26.773,6.342,.565,true);
    });
    for(const [x,z] of [[-51.49,168.15],[-51.52,180.993],[-19.628,181.619]]){
      at(x,z,0,()=>{
        shaft(0,0,-.53,28.77,2.49,2.43,weather);
        for(let y of [.57,6.7,12.994,18.79,22.86,28.7])shaft(0,0,y,y+.355,2.595,2.789,base);
        around(()=>{
          const u=1.006;
          for(let [y,Y] of [[.929,6.669],[7.09,12.944],[13.511,18.768],[19.249,22.76],[23.51,28.57]]){
            card(tall,0,2.515,y,Y,1.887);rib(u,2.493,y,Y,.19,.273,base);
          }
          pinnacle(u,2.47,28.41,3.539,.219);
        },8);
        shaft(0,0,28.905,34.6,2.496,.135,stone);
        finial(0,0,34.22,1.756,.172,bronze,2);
      });
    }
    for(const z of [169.34,180.788])pinnacle(-35.62,z,25.18,10.81,.652,true);
  });
  precinct(null);
  return update;
}
