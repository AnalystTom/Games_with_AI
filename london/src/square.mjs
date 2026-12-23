import * as T from 'three';
import {LitMatte,LitSurface} from './pbr.mjs';

// Westminster, Day One. Metres from the clock tower; outline/part dimensions,
// lawns and monument positions derived from work/w, © OpenStreetMap contributors.
// Elevation details, signs, glass, reliefs and sculptures are original interpretations.
const PI = Math.PI, TAU = 2*PI, {sin, cos, hypot} = Math;
const ph = [-24.08,-39.16,-.0086], abbey = [-182.65,184,.0365], margaret = [-142.1,127.92,-.068];
function project([x,z,a],u,v) {return [x+cos(a)*u-sin(a)*v,z+sin(a)*u+cos(a)*v];}
function rect(f,x,z,w,d) {return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>project(f,x+i*w/2,z+j*d/2));}
const arcadeSpan = 70.2/12;
// At street level the covered footway is open. Don't collide with the canopy
// of 256497249; the shop line, entrance recess, corners and piers are solid.
export const squareBlocks = [
  [[-62.95,-62.77],[-59.25,-66.47],[10.58,-67.02],[14.3,-63.54],[14.45,-45.56],[14.65,-15.23],[11.23,-11.97],[9.13,-12.64],[8.03,-15.85],[-19.39,-15.52],[-19.4,-20.12],[-21.39,-20.12],[-21.39,-20.42],[-26.49,-20.37],[-26.49,-20.07],[-28.39,-20.07],[-28.39,-15.42],[-55.86,-15.12],[-56.99,-12.18],[-58.84,-11.4],[-62.35,-14.56]],
  ...[-1,1].map(s=>rect(ph,s*2.62,21.06,.12,6.51)),
  ...Array.from({length:13},(_,i)=>i===6?null:rect(ph,(i-6)*arcadeSpan,26.95,1.16,1.33)).filter(Boolean),
  // 54486345, St Margaret's Church, including NW belfry and vestry
  [[-167.4,111.1],[-159.2,110.6],[-158.7,118.4],[-123.47,116],[-123.04,122.42],[-120.29,122.23],[-119.72,130.55],[-122.47,130.74],[-122,137.28],[-124.3,137.43],[-124,141.56],[-125.8,141.68],[-125.76,143.15],[-134.01,143.7],[-134.4,138.1],[-163.49,140.1],[-163.94,133.62],[-167.86,133.88],[-168.43,125.57],[-164.5,125.29],[-164.91,119.37],[-166.9,119.43]],
  // 364313092, Westminster Abbey. Simplified around the buttresses, not
  // a bounding box: the approaches either side of the transepts stay open.
  [[-267.6,187.6],[-267.35,174],[-264.8,173.8],[-264.5,164.49],[-251.7,164.8],[-251.8,168.4],[-247.9,165.3],[-198.6,167.2],[-198.2,151.5],[-195,148.32],[-167.3,149.3],[-164.5,153],[-164.8,165.9],[-156,163.65],[-150.8,168.5],[-146,168.26],[-140.8,174.5],[-119,174.9],[-113,175.9],[-108,181.7],[-107,186.8],[-109.5,192.5],[-115.6,197.4],[-122.1,198.4],[-141.4,197.3],[-147.9,202.8],[-157.4,206.9],[-165,203.6],[-169.45,203.5],[-169.8,216.6],[-178.9,219.9],[-190.9,219.3],[-200.7,215.3],[-200,205],[-237,203.8],[-237.4,199.3],[-252.9,198.6],[-265.7,197.3],[-265.4,187.6]],
];

function randomStream(seed) {
  return () => ((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
function canvas(w,h=w) {
  const el=document.createElement('canvas'); el.width=w; el.height=h;
  return el.getContext('2d');
}
function texture(g,tile=false) {
  const tex=new T.CanvasTexture(g.canvas);
  tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=4;
  if(tile) tex.wrapS=tex.wrapT=T.RepeatWrapping;
  return tex;
}
function gradient(g,x,y,u,v,...colours) {
  const gg=g.createLinearGradient(x,y,u,v);
  colours.forEach((c,i)=>gg.addColorStop(i/(colours.length-1),c)); return gg;
}
function paint(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}
function circle(g,x,y,r,fill,edge,width=1) {
  g.beginPath();g.arc(x,y,r,0,TAU);
  if(fill){g.fillStyle=fill;g.fill();}
  if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke();}
}
function text(g,str,x,y,size,col,max=1000,font='bold',family='Arial') {
  g.font=`${font} ${size}px ${family}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=col;g.fillText(str,x,y,max);
}
function stroke(g,pts,col,width=1) {
  g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=col;g.lineWidth=width;g.stroke();
}
// A few bands of limestone grain beneath clean, bevelled bed joints.
function masonry(rand,flags=false) {
  const g=canvas(1024);paint(g,'#c6c3bc',0,0,1024,1024);
  const H=flags?128:64;
  for(let y=0;y<1024;y+=H){
    let x=-(y/H%2?100:0), unit=flags?256:128;
    while(x<1024){
      const w=flags?unit:unit+(rand()<.4?64:0), b=207+rand()*33;
      paint(g,`rgb(${b},${b-1},${b-4})`,x,y,w,H);
      paint(g,'rgba(38,32,21,.40)',x,y,w,1.35);paint(g,'rgba(44,39,29,.37)',x,y,1.4,H);
      paint(g,'rgba(255,255,255,.7)',x+2,y+2,w-2,1.5);paint(g,'rgba(255,255,255,.52)',x+2,y+2,1,H-2);
      for(let j=0;j<12;j++)paint(g,'rgba(61,48,35,.075)',x+rand()*w,y+rand()*4,rand()*9,rand()*4);
      x+=w;
    }
  }
  for(const [w,h,a] of [[32,24,.18],[128,48,.11],[128,256,.10],[512,512,.16],[1024,1024,.23]]){
    const n=canvas(w,h), im=n.createImageData(w,h);
    for(let i=0;i<im.data.length;i+=4){const v=rand()*250;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;}
    n.putImageData(im,0,0);g.globalAlpha=a;g.globalCompositeOperation='soft-light';g.drawImage(n.canvas,0,0,1024,1024);
  }
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
  // Fine soot wash leaking off a few joints; leave the majority clean.
  if(!flags)for(let j=0;j<54;j++){
    const x=rand()*1024,y=64*Math.floor(rand()*15),extent=32+rand()*134;
    const wash=gradient(g,0,y,0,y+extent,'#44332221','#392b2300');
    for(let k=0;k<12;k++)paint(g,wash,x+rand()*22,y,1+rand()*4,extent);
  }
  for(let j=0;j<9000;j++)paint(g,`rgba(37,30,24,${rand()*.26})`,rand()*1024,rand()*1024,rand()*3,rand()*1.9);
  return texture(g,true);
}
// One atlas per craft. Rects use pixel coords, with a small gutter for mipmaps.
function atlas(size) {
  const ctx=canvas(size);const regions={};
  function draw(key,x,y,w,h,fn) {
    ctx.save();ctx.translate(x+3,y+3);ctx.beginPath();ctx.rect(0,0,w-6,h-6);ctx.clip();
    fn(ctx,w-6,h-6);ctx.restore();regions[key]=[(x+4)/size,1-(y+h-4)/size,(x+w-4)/size,1-(y+4)/size];
  }
  return {draw,regions,map:texture(ctx)};
}

// Soften the casts only. Keeping the folds partially faceted preserves the
// ridged silhouette without giving faces the hard normals of the masonry.
function patinate(batch){
  const {p,c,n}=batch,groups=new Map();
  for(let i=0;i<p.length;i+=3){
    const key=`${Math.round(p[i]*1000)},${Math.round(p[i+1]*1000)},${Math.round(p[i+2]*1000)}`;
    let list=groups.get(key);if(!list){list=[];groups.set(key,list);}
    list.push(i);
  }
  for(const list of groups.values()){
    let x=0,y=0,z=0;
    for(const i of list){x+=n[i];y+=n[i+1];z+=n[i+2];}
    const d=hypot(x,y,z)||1;
    for(const i of list){
      const a=n[i]*.35+x/d,b=n[i+1]*.35+y/d,e=n[i+2]*.35+z/d,l=hypot(a,b,e)||1;
      n[i]=a/l;n[i+1]=b/l;n[i+2]=e/l;
      const patina=.06+.073*cos(p[i+2]*33+p[i]*15)*sin(p[i+1]*21);
      const sun=Math.max(0,n[i+1]);
      c[i]*=1.06+sun*.4-patina;c[i+1]*=1.08+patina+sun*.27;c[i+2]*=1.11+patina+sun*.19;
    }
  }
}

// Indexed flat-shaded batches, one per finish per landmark, with metric UVs.
// All forms are emitted in local coordinates (+Z is the public face).
function workshop(scene,materials) {
  let ox=0,oz=0,angle=0,cs=1,sn=0, batches=new Map();
  const colours=new Map();
  function at(x,z,a,fn) {
    const oldX=ox,oldZ=oz,oldA=angle,oldC=cs,oldS=sn;
    ox+=x*cs-z*sn;oz+=z*cs+x*sn;angle+=a;cs=cos(angle);sn=sin(angle);
    fn();ox=oldX;oz=oldZ;angle=oldA;cs=oldC;sn=oldS;
  }
  function face(m,c,vs,uv) {
    let b=batches.get(m);
    if(!b){b={p:[],c:[],n:[],uv:[],i:[]};batches.set(m,b);}
    const a=vs[0], u=vs[1], v=vs[2], ax=u[0]-a[0],ay=u[1]-a[1],az=u[2]-a[2],bx=v[0]-a[0],by=v[1]-a[1],bz=v[2]-a[2];
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,L=hypot(nx,ny,nz);
    if(L<1e-9)return;
    let colour=colours.get(c);if(!colour){colour=new T.Color(c);colours.set(c,colour);}
    const i=b.p.length/3;
    const horiz=Math.abs(ny)>.7*L, end=Math.abs(nx)>Math.abs(nz), grain=m==='pave'?5.6:6.4;
    for(let j=0;j<vs.length;j++){
      const [x,y,z]=vs[j];b.p.push(ox+x*cs-z*sn,y,oz+z*cs+x*sn);b.c.push(colour.r,colour.g,colour.b);
      b.n.push((nx*cs-nz*sn)/L,ny/L,(nz*cs+nx*sn)/L);
      if(uv)b.uv.push(uv[j===1||j===2?2:0],uv[j>1?3:1]);
      else b.uv.push((horiz||!end?x:z)/grain,(horiz?z:y)/grain);
    }
    b.i.push(i,i+1,i+2);if(vs.length===4)b.i.push(i,i+2,i+3);
  }
  function panel(m,c,x,y,z,w,h,uv) {
    const dx=w/2,dy=h/2;
    face(m,c,[[x-dx,y-dy,z],[x+dx,y-dy,z],[x+dx,y+dy,z],[x-dx,y+dy,z]],uv);
  }
  function box(x,y,z,w,h,d,c,m='matte',back=true) {
    const l=x-w/2,r=x+w/2,f=z+d/2,k=z-d/2,t=y+h/2,b=y-h/2;
    const A=[l,b,f],B=[r,b,f],C=[r,t,f],D=[l,t,f],E=[l,b,k],F=[r,b,k],G=[r,t,k],H=[l,t,k];
    face(m,c,[A,B,C,D]);face(m,c,[B,F,G,C]);face(m,c,[E,A,D,H]);face(m,c,[D,C,G,H]);face(m,c,[A,E,F,B]);
    if(back)face(m,c,[F,E,H,G]);
  }
  const stone=(x,y,z,w,h,d,c=0xd5c7af)=>box(x,y,z,w,h,d,c,'stone');
  // A radial profile [elevation, radius, optional material colour].
  function turn(x,z,profile,c,n=8,m='matte',phase=0,caps=true) {
    let last;
    for(let k=0;k<profile.length;k++){
      const [h,r,col]=profile[k], ring=[];
      for(let j=0;j<n;j++){let a=phase+TAU*j/n;ring.push([x+sin(a)*r,h,z+cos(a)*r]);}
      for(let j=0;j<n;j++){
        const j1=(j+1)%n;
        if(k)face(m,col??c,[last[j],last[j1],ring[j1],ring[j]]);
        if(caps&&k===profile.length-1)face(m,col??c,[ring[j],ring[j1],[x,h,z]]);
        if(caps&&!k)face(m,c,[ring[j],[x,h,z],ring[j1]]);
      }
      last=ring;
    }
  }
  // Beams between arbitrary points (handrails, seams, carved work).
  function beam(a,b,w,c,m='matte',d=w) {
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],l=hypot(x,y,z),h=hypot(x,z);
    if(l<1e-5)return;
    if(h<1e-5){box(a[0],(a[1]+b[1])/2,a[2],w,l,d,c,m);return;}
    const offset=(v,s,t)=>[v[0]+(s*w*z/h-t*d*x*y/(h*l))/2,v[1]+t*d*h/l/2,v[2]+(-s*w*x/h-t*d*z*y/(h*l))/2];
    const ring=v=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([s,t])=>offset(v,s,t));
    const A=ring(a),B=ring(b);face(m,c,[...A].reverse());face(m,c,B);
    for(let i=0;i<4;i++)face(m,c,[A[i],A[(i+1)%4],B[(i+1)%4],B[i]]);
  }
  // Horizontal paving and the two real lawn polygons.
  function ground(pts,y,m,c,scale=1) {
    const triangles=T.ShapeUtils.triangulateShape(pts.map(([x,z])=>new T.Vector2(x,-z)),[]);
    for(const tri of triangles){
      const p=tri.map(i=>[pts[i][0],y,pts[i][1]]);
      face(m,c,p);
      if(m==='grass'){
        const uv=batches.get(m).uv;
        for(let i=0;i<3;i++){uv[uv.length-6+i*2]=p[i][0]/scale;uv[uv.length-5+i*2]=p[i][2]/scale;}
      }
    }
  }
  function shadow(x,z,w,d,y=.012) {
    face('shade',0xffffff,[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]],[0,0,1,1]);
  }
  function flush(label) {
    const group=new T.Group();group.name=label;
    for(const [key,b] of batches){
      if(key==='cast')patinate(b);
      const g=new T.BufferGeometry();g.setIndex(b.i);
      g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
      // Pack the two three-component streams. Keep enough levels for the very
      // dark linear-space colours on the cast iron and office mullions.
      const normals=new Int16Array(b.n.length),colours=new Uint16Array(b.c.length);
      for(let i=0;i<normals.length;i++){
        normals[i]=Math.round(b.n[i]*32767);colours[i]=Math.round(Math.min(1,b.c[i])*65535);
      }
      g.setAttribute('normal',new T.BufferAttribute(normals,3,true));
      g.setAttribute('color',new T.BufferAttribute(colours,3,true));
      g.computeBoundingSphere();
      const mesh=new T.Mesh(g,materials[key]);mesh.name=`${label} · ${key}`;
      mesh.castShadow=['stone','matte','lead','bronze','cast'].includes(key);mesh.receiveShadow=key!=='shade'&&key!=='pool';
      group.add(mesh);
    }
    scene.add(group);batches=new Map();
  }
  return {at,face,panel,box,stone,turn,beam,shadow,ground,flush};
}

function offices(rand){
  const a=atlas(1024);
  for(let k=0;k<16;k++)a.draw(k,(k%4)*256,(k>>2)*256,256,256,(g,w,h)=>{
    const lit=k>11;
    paint(g,gradient(g,0,0,0,h,...(lit?['#3d3d40','#c3a883','#dbc9ae','#50433e']:['#384650','#6a8391','#94a3a6','#4f5a60','#2d393d'])),0,0,w,h);
    // Reflected cornices and paired sash windows across Bridge St.
    for(let i=-15;i<w;i+=25){
      const top=118+Math.sin((i+k*5)*.04)*4+(k%4)*14+rand()*12;
      paint(g,'#222b3459',i,top,25,h-top);paint(g,'#ddd5b22d',i,top,25,4);
      for(let j=top+12;j<h;j+=28)paint(g,'#101a234d',i+3,j,15,20);
    }
    for(let i=0;i<4;i++){
      let x=w*i/4;
      paint(g,`rgba(30,28,28,${rand()*.23})`,x,0,w/4,h);
      if(lit||rand()<.57){
        let l=18+rand()*162;paint(g,lit?'#e9c89866':'#9d979241',x,0,w/4,l);
        for(let j=0;j<l;j+=3)paint(g,'#2b2c305f',x,j,w/4,1);
      }
      if(lit)paint(g,'#ffebbe',x+11,40+rand()*24,42,4);
      paint(g,'#151e23',x,0,3,h);paint(g,'#817869',x+3,0,1,h);
      paint(g,'#17202b',x,65,66,4);
    }
    paint(g,gradient(g,0,0,0,58,'#090d15cd','#11171d00'),0,0,w,58);
    paint(g,gradient(g,0,0,26,0,'#11121890','#11121800'),0,0,26,h);
    for(let i=0;i<1600;i++)paint(g,'#fff1c722',rand()*w,rand()*h,1,rand()*2);
  });return a;
}
function streetArt(rand) {
  const a=atlas(2048), {draw}=a, white='#fdfaf1',blue='#0a2865',red='#d62229';
  draw('roundel',0,0,512,448,(g,w,h)=>{
    circle(g,w/2,h/2,179,null,'#c50d19',74);circle(g,w/2,h/2,210,null,'#fa4341',4);
    paint(g,'#071f5b',2,h/2-43,w-4,86);text(g,'UNDERGROUND',w/2,h/2+3,57,'#fff',w-30);
  });
  draw('station',512,0,1024,128,(g,w,h)=>{
    paint(g,blue,0,0,w,h);text(g,'Westminster',w*.50,h*.52,99,white,w*.75);
    for(let i=0;i<2;i++){
      const x=i?w-57:57;circle(g,x,60,36,null,white,10);paint(g,blue,x-46,50,92,20);paint(g,white,x-48,54,96,12);
    }
  });
  draw('lines',512,128,1024,112,(g,w,h)=>{
    paint(g,'#f5f6f4',0,0,w,h);
    for(const [i,[name,col]] of [['Circle','#f1c617'],['District','#13814a'],['Jubilee','#91979c']].entries()){
      paint(g,col,w*i/3+12,12,w/3-24,17);text(g,name+' line',w*(i+.5)/3,66,42,blue,300);
    }
  });
  draw('way',512,240,1024,104,(g,w,h)=>{
    paint(g,blue,0,0,w,h);text(g,'↓   Tickets and trains',w*.31,h*.52,67,white,570);paint(g,'#ffc829',650,6,w-656,h-12);text(g,'Way out  →',825,h*.52,56,'#172336',315);
  });
  draw('port',512,344,1024,104,(g,w,h)=>{
    paint(g,'#243330',0,0,w,h);text(g,'P O R T C U L L I S    H O U S E',w/2,h*.55,58,'#e1c990',w-60,'normal','Georgia');
  });
  for(let k=0;k<2;k++)draw('ad'+k,1536+256*k,0,256,448,(g,w,h)=>{
    paint(g,k?'#33637c':'#96392d',0,0,w,h);text(g,k?'London':'FRESHLY',w/2,58,47,white,w*.89,'bold','Georgia');text(g,k?'by Tube':'BAKED',w/2,105,48,white,w*.92,'bold','Georgia');
    if(k){circle(g,w*.45,240,96,'#ffc46c');for(let j=0;j<16;j++)paint(g,'#203858',j*17,224+rand()*90,18,170);paint(g,'#192b44',160,188,24,172);circle(g,172,206,9,white);paint(g,'#73b6bc',0,340,w,42);}
    else for(let i=0;i<3;i++){circle(g,117+30*cos(2*i),251+60*sin(2*i),68,'#c57828','#f4cd89',8);for(let j=0;j<34;j++)circle(g,117+30*cos(2*i)+rand()*74-37,251+60*sin(2*i)+rand()*74-37,rand()*6,'#65351b');}
    text(g,k?'Transport for London':'GOOD MORNING',w/2,410,18,white,w*.85);
  });
  const shops=[['TESCO','#f3f2ea','#d6252f'],['★  PRET  ★','#60212b',white],['CAFFÈ NERO','#121b20','#96cce0'],['Treats','#364c43','#f6d997']];
  shops.forEach(([name,bg,fg],i)=>{
    draw('shop'+i,i*512,448,512,104,(g,w,h)=>{
      paint(g,bg,0,0,w,h);
      if(!i){text(g,name,155,40,68,fg,273);for(let j=0;j<5;j++)stroke(g,[[28+53*j,84],[66+53*j,84]],'#174c8b',8);text(g,'express',391,55,48,'#205799',204,'italic bold');}
      else if(i===1){
        text(g,'PRET',w/2,h*.54,71,white,278,'bold','Georgia');
        for(const x of [79,w-79]){
          g.beginPath();
          for(let j=0;j<10;j++){
            const r=j%2?13:29,t=j*PI/5;
            g.lineTo(x+r*sin(t),h*.52-r*cos(t));
          }
          g.closePath();g.fillStyle=white;g.fill();
        }
      }else text(g,name,w/2,h*.54,67,fg,w*.89,i===3?'italic bold':'bold',i===3?'Georgia':'Arial');
    });
    draw('room'+i,i%2*1024,552+(i>>1)*512,1024,512,(g,w,h)=>{
      // Shop interiors: distant counter and merchandise behind reflective glass.
      paint(g,gradient(g,0,0,0,h,'#282624','#9f8871','#c79e70','#49392d'),0,0,w,h);
      for(let j=0;j<6;j++){
        const x=70+166*j;paint(g,'#262323',x-3,0,6,76);circle(g,x,87,19,'#ffde98');paint(g,'#28262a',x-30,64,60,23);
        const l=g.createRadialGradient(x,93,1,x,93,80);l.addColorStop(0,'#ffefaaab');l.addColorStop(1,'#ffc06300');paint(g,l,x-80,13,160,160);
      }
      const stocks=['#e1ab51','#eadfa0','#965146','#cdcfc1','#8c9c5d','#98997c','#483524','#394f51'];
      for(let j=0;j<4;j++){
        const x=j*254+8;paint(g,'#302d2a',x,134,245,273);
        if(i&&j%2===0){
          paint(g,'#21312b',x+8,141,227,134);text(g,j===0?'ESPRESSO':'FROM OUR OVEN',x+118,161,18,white,201);
          for(let k=0;k<6;k++){paint(g,'#e2d2b1ad',x+21,183+k*14,65+rand()*78,3);paint(g,white,x+192,183+k*14,17,4);}
        }
        for(let s=(i&&j%2===0)?3:0;s<6;s++){
          let y=s*43+175;paint(g,'#c3a584',x,y,243,6);
          for(let t=0;t<15;t++){
            const u=x+6+t*15.6,r=10+rand()*24;paint(g,stocks[(rand()*8)|0],u,y-r,13,r);paint(g,'#f3e0c597',u,y-r*.7,12,r*.25);paint(g,'#321e1a9c',u,y-r,3,r);
          }
        }
      }
      if(i){paint(g,'#432921',0,358,w,94);for(let x=2;x<w;x+=14)paint(g,'#9f7b59',x,359,4,88);paint(g,'#d4b08a',0,350,w,10);}
      paint(g,gradient(g,0,0,w,120,'#2240599c','#809da232','#c1cfd561','#576d745c','#172632ad'),0,0,w,h);
      for(let t=0;t<12;t++)paint(g,'#b2c6cd15',t*92,0,22,470);
      paint(g,gradient(g,0,0,0,h,'#071018b6','#07101800','#07101812','#07101891'),0,0,w,h);
    });
  });
  draw('map',0,1576,512,472,(g,w,h)=>{
    // Original local stylisation, with the Thames bend and the actual three
    // interchange lines picked out, rather than an imported network plan.
    paint(g,'#fbfaf3',0,0,w,h);paint(g,blue,0,0,w,48);
    text(g,'Central London',121,25,24,white);text(g,'Tube map',414,25,16,white);
    g.lineJoin='round';g.lineCap='round';
    stroke(g,[[0,401],[145,401],[182,364],[182,278],[199,261],[323,261],[366,218],[505,218]],'#95c6dd',15);
    const j=[157,306],emb=[219,235],wat=[254,355],gre=[111,209],pic=[178,164],char=[219,202];
    const stops=[
      [[20,365],'Sloane Square',27,16],[[90,306],'Victoria',0,-17],[[118,306],'St James’s Park',-13,22],
      [j,'Westminster',-24,-22],[emb,'Embankment',-2,13],[[295,235],'Temple',0,-13],[[343,187],'Blackfriars',18,15],
      [[406,187],'Mansion House',0,-15],[[469,187],'Cannon Street',-9,14],[wat,'Waterloo',-7,17],
      [[362,355],'Southwark',0,15],[[455,299],'London Bridge',0,19],[gre,'Green Park',-35,-8],
      [[61,72],'Baker Street',0,-11],[[61,114],'Bond Street',0,12],[[121,114],'Oxford Circus',2,-14],
      [pic,'Piccadilly Circus',-23,14],[char,'Charing Cross',42,0],[[243,164],'Leicester Square',30,14],
      [[243,114],'Tottenham Court Road',-11,-16],[[315,114],'Holborn',0,-14],[[315,395],'Lambeth North',0,13],
      [[455,81],'Bank',20,-6],[[387,114],'St Paul’s',2,13]
    ];
    const route=(colour,...pts)=>stroke(g,pts,colour,5.4);
    route('#0481b3',[39,419],[89,369],[90,306],[90,230],gre,[121,199],[121,61]);
    route('#b46222',[30,72],[79,72],[121,114],[128,114],pic,[181,164],char,emb,[219,320],wat,[275,355],[337,417]);
    route('#142684',[0,250],[70,250],gre,[133,209],pic,[266,164],[315,115],[315,55]);
    route('#e64730',[0,114],[413,114],[446,81],[505,81]);
    route('#212234',[210,62],[243,95],[243,178],char,emb,[253,269],[253,379],[284,410]);
    route('#148448',[0,385],[79,306],[174,306],[190,290],[190,250],[205,235],[295,235],[343,187],[505,187]);
    route('#f4c51b',[0,393],[82,313],[176,313],[197,292],[197,253],[208,242],[298,242],[346,194],[505,194]);
    route('#888e94',[61,52],[61,159],gre,[157,255],j,[205,355],[399,355],[455,299],[505,299]);
    for(const [[x,y],label,dx,dy] of stops){
      circle(g,x,y,4.8,'#fff','#13223a',1.6);
      text(g,label,x+dx,y+dy,8.4,blue,87,'bold');
    }
    circle(g,157,306,10,null,'#d31a20',2.8);
    paint(g,'#e7edf0',0,421,w,45);
    for(let i=0;i<3;i++){
      const x=18+164*i;
      stroke(g,[[x,441],[x+34,441]],['#eab91d','#008047','#858993'][i],6);
      text(g,['Circle','District','Jubilee'][i],x+76,442,12,blue,83);
    }
  });
  draw('tickets',512,1576,320,472,(g,w,h)=>{
    paint(g,'#acb2b1',0,0,w,h);paint(g,blue,0,0,w,65);text(g,'Tickets',w/2,33,43,white);
    paint(g,'#162027',12,93,198,144);paint(g,'#8dcee8',22,102,178,126);
    text(g,'Touch to start',111,135,21,blue);paint(g,'#154687',61,162,107,35);
    circle(g,260,143,37,'#fec514','#38424e',6);paint(g,'#141b1e',216,220,83,9);paint(g,'#20252b',111,273,134,33);paint(g,'#253136',42,353,232,41);
  });
  draw('banner',832,1576,512,192,(g,w,h)=>{
    paint(g,'#2e483e',0,0,w,h);text(g,'COURAGE CALLS',w/2,53,50,'#bcb498',w-25);text(g,'TO COURAGE',w/2,120,55,'#bcb498',w-29);
  });
  draw('street',832,1768,512,176,(g,w,h)=>{
    paint(g,'#f1eddd',0,0,w,h);text(g,'BRIDGE STREET',w/2,53,60,'#1d2225',w-25);text(g,'CITY OF WESTMINSTER   SW1',w/2,128,27,'#9a1d25',w-21);
  });
  draw('portcullis',832,1944,512,104,(g,w,h)=>{paint(g,'#192d28',0,0,w,h);text(g,'Houses of Parliament',w/2,h*.51,50,'#e3d5b8',w-24,'normal','Georgia');});
  monuments.forEach((entry,i)=>draw('name'+i,1344+352*(i%2),1576+92*(i>>1),352,92,(g,w,h)=>{
    paint(g,'#383b36',0,0,w,h);text(g,entry[2],w/2,h*.54,34,'#d3bb82',w-22,'normal','Georgia');
  }));
  return a;
}

function portcullis(w,signs,windows,rand) {
  const {at,face,box,beam,turn,stone,panel,flush,shadow}=w;
  const buff=0xe2cdb0, chalk=0xf0debf, base=0x564e45, dark=0x292b2c, seam=0x55534d,black=0x142027, brass=0x978262,
    bronze=0x55493c, satin=0xa5a396, glass=0x49606b, lights=0xffe9c2;
  function sign(key,x,y,z,width,height,lit=true){panel(lit?'sign':'print',0xffffff,x,y,z,width,height,signs[key]);}
  function panelCase(key,x,y,z,width,height,lit=true){
    box(x,y,z,width+.09,height+.09,.115,dark,'bronze');sign(key,x,y,z+.061,width,height,lit);
  }
  function roundel(x,y,z,r){
    // Double-sided projecting blade. Red return edge stays visible from the front.
    for(let j=0;j<24;j++){
      const a=j*TAU/24,b=(j+1)*TAU/24;
      for(let R of [.955,.64]){
        const p=t=>[x+R*r*cos(t),y+R*r*sin(t)];const [u,v]=p(a),[s,t]=p(b);
        const vs=[[u,v,.046+z],[u,v,z-.046],[s,t,z-.046],[s,t,z+.046]];
        face('matte',0x991724,R>.9?vs:vs.reverse());
      }
    }
    box(x,y,z,r*2.25,.373*r,.098,0x10234c);
    sign('roundel',x,y,z+.052,r*2.29,2*r);
    at(x,z,PI,()=>sign('roundel',0,y,.052,r*2.29,2*r));
  }
  // Segmental, load-bearing arcade. The intrados is a mesh, not a black decal.
  function arch(x,width,main){
    const radius=width*.5-.49,spring=main?3.52:3.23,rise=main?1.12:1.38,steps=main?20:14;
    const coord=(i,out=0)=>{
      const t=(i/steps-.5)*PI;
      return [x+sin(t)*(radius+out),spring+cos(t)*(rise+out)];
    };
    for(let i=0;i<steps;i++){
      const [l,yl]=coord(i),[r,yr]=coord(i+1),[L,YL]=coord(i,.36),[R,YR]=coord(i+1,.36);
      face('stone',buff,[[l,yl,.05],[r,yr,.05],[r,5.36,.05],[l,5.36,.05]]);
      face('stone',0xaf9879,[[r,yr,-1.32],[l,yl,-1.32],[l,5.36,-1.32],[r,5.36,-1.32]]);
      face('stone',0xa5947e,[[l,yl,-1.32],[r,yr,-1.32],[r,yr,.152],[l,yl,.152]]);
      face('stone',[chalk,0xe9d2b4,buff,0xe5d0ad][i%4],[[l,yl,.15],[r,yr,.15],[R,YR,.15],[L,YL,.15]]);
      face('matte',base,[[L,YL,.15],[R,YR,.15],[R,YR,.05],[L,YL,.05]]);
      if(i>0)face('matte',0x816c55,[[l,yl,.154],[l+.019,yl,.154],[L+.02,YL,.154],[L,YL,.154]]);
    }
  }
  function pillar(x){
    stone(x,2.69,-.62,.99,5.38,1.38,buff);
    stone(x,.38,-.64,1.18,.76,1.51,0x74695c);stone(x,.83,-.64,1.12,.14,1.43,0xb69779);
    stone(x,3.22,-.62,1.2,.18,1.55,chalk);
    box(x,3.05,-.62,1.11,.08,1.49,base);
    for(const s of [-1,1])box(x+s*.43,1.99,.098,.058,2.15,.112,0xdbc4a4);
    panel('matte',0x9d8d77,x,1.98,.074,.23,1.85);
    shadow(x,-.5,3,3.7);
  }
  function upper(n,width,short){
    const pitch=width/n;
    stone(0,14.65,-1.75,width,18.8,1.44,buff);
    box(0,5.34,-.28,width+.18,.29,1.21,bronze,'bronze');
    stone(0,5.7,-.55,width+.17,.44,1.54,chalk);
    box(0,5.98,-.4,width,.12,1.62,base);
    for(let i=0;i<=n;i++){
      const x=pitch*(i-n/2);
      stone(x,15,-.59,.92,17.95,1.19,i%2?buff:0xecd6b7);
      box(x,15,.02,.55,17.95,.08,0xbeae95,'stone');
      for(const s of [-1,1])box(x+s*.445,15,.03,.08,17.98,.12,0xffebc7,'stone');
      stone(x,23.84,-.58,1.32,.51,1.37,buff);
      if(i===n)continue;
      const u=x+pitch/2,span=pitch-.88;
      // Bronze-clad, hooded oriels. Stone piers continue between floors.
      for(let j=0;j<5;j++){
        const y=6.02+j*3.51,k=rand()<(short?.11:.18)?12+(rand()*4|0):rand()*12|0;
        panel(k>=12?'litOffice':'office',0xffffff,u,y+1.83,-.47,span,2.65,windows[k]);
        box(u,y+.26,-.55,span,.69,1.12,bronze,'bronze',false);
        box(u,y+.615,-.163,span+.16,.115,.85,seam,'bronze',false);
        box(u,y+3.235,-.34,span+.13,.23,1.08,dark,'bronze',false);
        box(u,y+3.44,-.34,span+.16,.16,1.25,0x776652,'bronze',false);
        box(u,y+1.91,-.365,.115,2.54,.35,0x504538,'bronze',false);
        for(const s of [-1,1])box(u+s*(span*.5-.103),y+1.96,-.26,.135,2.69,.59,bronze,'bronze',false);
        panel('matte',0x9d8972,u,y+.12,.015,span-.19,.045);
        panel('matte',0x302d2c,u,y+.45,.015,span-.19,.052);
      }
    }
    box(0,23.64,-.16,width+.4,.28,1.36,dark,'bronze');
    box(0,23.9,-.14,width+.57,.21,1.41,bronze,'bronze');
    box(0,24.16,-.15,width+.4,.34,1.26,0x292929,'bronze');
    // Standing seams and glazed dormers on the steep mansard.
    for(let j=0;j<n;j++){
      const x=pitch*(j+.5-n/2);
      if(j>0&&j<n-1){
        const l=x-1.82,r=x+1.82;
        face('office',0xbcc7cc,[[l,24.65,-1.03],[r,24.65,-1.03],[r,27.49,-2.46],[l,27.49,-2.46]],windows[(j+1)%12]);
        for(let dx of [-1.82,0,1.82])beam([x+dx,24.63,-1.01],[x+dx,27.52,-2.43],.16,dark,'lead');
        box(x,27.58,-2.9,3.98,.26,1.32,seam,'lead');
        box(x,24.66,-1.14,3.93,.17,.77,0x393937,'lead');
        for(const t of [l,r]){
          const ps=[[t,24.65,-1.03],[t,27.49,-2.46],[t,27.49,-3.99],[t,24.65,-1.53]];
          face('lead',dark,t===l?ps.reverse():ps);
        }
      }
      const sub=3;
      for(let k=0;k<sub;k++){
        const u=pitch*(j+k/sub-n/2);beam([u,24.26,-.79],[u*.925,30.09,-5.57],.091,0x53504a,'lead');
      }
    }
  }
  function shop(x,n,k) {
    const span=n*arcadeSpan;
    at(x,-3.97,0,()=>{
      box(0,2,-.18,span,4.4,.3,black);
      for(let i=0;i<n;i++){
        const u=arcadeSpan*(i+.5-n/2);
        sign('room'+k,u,1.63,.008,arcadeSpan-.12,2.87);
        for(let j=-2;j<=2;j++){
          const dx=j*arcadeSpan/4;
          box(u+dx,1.67,.108,.084,3.15,.21,0x302d29,'bronze');
          box(u+dx+.03,1.67,.217,.018,3.1,.02,satin,'bronze');
        }
        // Pull handle, manifestation discs, entrance mat, projecting menu boxes.
        for(const s of [-1,1]){
          box(u+s*.122,1.09,.25,.034,.74,.073,0xbeb5a0,'bronze');
          for(const h of [.76,1.43])box(u+s*.122,h,.172,.034,.042,.18,0xbeb5a0,'bronze');
        }
        for(let j=-13;j<=13;j++)panel('matte',0xe6dcca,u+j*.21,1.27,.022,.046,.046);
        box(u,.012,.62,2.68,.024,1.04,0x282827);
        if(i===0)panelCase('ad'+(k===0?1:0),u-2,1.61,.15,.8,1.32);
        box(u,2.8,.16,arcadeSpan,.074,.26,bronze);
      }
      box(0,.134,.15,span,.22,.24,0x3c3732);
      box(0,3.62,.08,span,.99,.36,dark,'bronze');
      sign('shop'+k,0,3.62,.27,Math.min(span-.41,5.17),.88);
      box(0,4.58,0,span,.88,.58,0x4a433c,'bronze');
      for(let s=0;s<6;s++)box(0,4.21+s*.13,.36,span,.05,.23,0x282524,'bronze');
    });
  }
  function entrance() {
    // The centre pair of bays is Westminster station (node 10671686470).
    const W=arcadeSpan*2;
    // Ticket hall. A narrow ribbed well continues behind the gateline so that
    // the view between barriers has depth even when seen obliquely from the kerb.
    box(0,2.61,-15.49,W,5.24,.39,0x192226);
    box(0,2.23,-15.26,4.84,3.23,.05,0x364448,'bronze');
    panelCase('lines',0,2.31,-14.92,3.84,.42);
    for(const s of [-1,1]){
      box(s*2.69,2.23,-12.58,.37,4.44,5.52,0x8b877b,'bronze');
      box(s*4.12,2.24,-10.91,3.27,4.48,.28,0x454b48,'bronze');
      panelCase('ad'+(s>0?1:0),s*3.85,1.79,-10.73,1.12,1.93);
      for(let i=0;i<5;i++){
        const z=-10.17-i*1.005;
        box(s*2.43,2.13,z,.22,4.21,.13,0x5f6766,'bronze');
        box(s*2.375,2.18,z+.08,.05,3.83,.044,0xb4b0a3,'bronze');
      }
      for(let x of [.15,2.04]){
        beam([s*x,1.08,-9.64],[s*x,.28,-14.34],.11,0x181b1b,'bronze');
        beam([s*x,.972,-9.64],[s*x,.172,-14.34],.112,satin,'bronze');
      }
    }
    box(0,4.53,-12.33,6,.35,6.21,0x253134);
    for(let i=0;i<7;i++){
      const z=-9.26-i*.857;
      box(0,4.13,z,5.46,.13,.34,0x627072,'bronze');
      box(0,4.055,z,2.96,.073,.165,0xffedcf,'lamp');
    }
    panelCase('station',0,3.17,-12.39,3.91,.56);
    box(0,.008,-12.64,5.76,.061,5.82,0x323637,'bronze');
    for(let i=0;i<20;i++)box(0,.049,-10.4-i*.219,4.52,.022,.053,0x5a6567,'bronze');
    for(let i=0;i<2;i++){
      const s=2*i-1;
      box(s*5.73,2.4,-7.41,.31,4.8,7.11,0x817a6d,'stone');
      box(s*5.09,2.17,-4.25,1.32,4.34,.72,dark,'bronze');
      panelCase(i?'map':'ad1',s*5.09,1.78,-3.83,1.12,i?1.13:1.94);
      for(let j=0;j<4;j++){
        box(s*5.49,2.4,-5-j*1.73,.18,4.8,.12,satin,'bronze');
        box(s*4,4.56,-4.78-j*1.81,1.71,.1,.22,lights,'lamp');
      }
      at(s*5.43,-7.2,s*PI/2,()=>panelCase('map',0,1.86,.1,2.43,2.16));
      for(let j=0;j<2;j++){
        const x=s*(3.15+1.17*j);
        box(x,1.09,-9.18,1.11,2.18,1,0x515756,'bronze');panelCase('tickets',x,1.13,-8.62,1.03,1.93);
      }
      for(let h of [.24,.69,1.02])beam([s*2.62,h,-3.14],[s*2.62,h,-9.62],.056,satin,'bronze');
      for(let z=-3.18;z>-10;z-=1.62)box(s*2.62,.51,z,.066,1.02,.066,satin,'bronze');
    }
    for(let j=-2;j<=2;j++){
      box(j*1.01,.48,-9.48,.32,.96,1.37,0x83817b,'bronze');box(j*1.01,.928,-8.79,.27,.19,.12,black);
      panel('lamp',0x60de91,j*1.01,.93,-8.717,.12,.071);
    }
    for(let j=0;j<5;j++)box(0,4.29,-3.4-j*1.59,6.61,.105,.14,lights,'lamp');
    box(0,4.76,-5,W,.27,12.28,0x343535,'bronze');
    box(0,.024,-6.65,W,.048,8.62,0x777979,'pave');
    for(let j=-10;j<=10;j++)box(j*.26,.06,-3.08,.193,.027,.46,0xc6ae62);
    panelCase('way',0,3.22,-5.46,6.24,.68);
    panelCase('lines',0,3.91,-3.71,7.44,.72);
    // Fascia and canopy project to the measured -9.75 m entrance node.
    box(0,4.995,.29,12.12,.21,3.65,0x383938,'bronze');
    for(let j=-6;j<=6;j++)box(j*.96,4.842,.21,.064,.125,3.7,satin,'bronze');
    box(0,4.91,2.09,12.15,.31,.18,0x696862,'bronze');
    for(const s of [-1,1]){
      beam([s*5.68,4.85,1.99],[s*5.68,5.88,.06],.078,satin,'bronze');
      box(s*4.64,4.8,.76,1.72,.066,.24,lights,'lamp');
      for(let h of [3.23,4.27])box(s*5.86,h,1.36,.093,.087,2.82,dark,'bronze');
      at(s*5.86,1.89,PI/2,()=>roundel(0,3.76,0,.85));
    }
    for(let x of [-3.36,3.36])box(x,4.55,1.49,.062,.81,.062,dark);
    panelCase('station',0,4.13,1.49,8.06,1.06);
    for(let x of [-1.35,1.35])box(x,4.66,-5.46,.057,2.7,.06,dark);
    shadow(0,-3.91,13,9,.079);
  }
  function frontage() {
    for(let i=0;i<=12;i++){
      const x=arcadeSpan*(i-6);
      if(i!==6)pillar(x);
      if(i===5)arch(0,2*arcadeSpan,true);
      if(i!==5&&i!==6&&i!==12){
        const u=x+arcadeSpan/2;arch(u,arcadeSpan,false);
        box(u,5,-2.74,arcadeSpan,.5,3.62,0x8c8272,'stone');
        box(u,4.7,-2.42,2.93,.13,.53,0x504c47,'bronze');
        box(u,4.612,-2.42,2.69,.057,.21,lights,'lamp');
        shadow(u,-2.75,8,6.26,.036);
      }
    }
    shop(-5*arcadeSpan,2,0);shop(-3*arcadeSpan,2,1);
    shop(3*arcadeSpan,2,2);shop(5*arcadeSpan,2,3);
    for(const s of [-1,1]){
      const u=s*1.5*arcadeSpan;
      stone(u,2.5,-4.15,arcadeSpan,5,.58,0xb4a28d);
      box(u,.23,-3.65,arcadeSpan,.46,.28,base,'stone');
      panelCase('map',u-.55*s,1.91,-3.73,2.52,2.24);
      panelCase('ad'+(s>0?0:1),u+s*1.54,1.91,-3.73,1.17,2.22);
      panelCase('station',u,3.63,-3.76,4.85,.58);
      at(s*4*arcadeSpan,-1.9,PI/2,()=>{
        box(0,4.29,0,.085,1,.085,0x1f2322);
        box(0,3.47,0,1.12,.42,.111,black);
        sign('shop'+(s>0?2:1),0,3.47,.065,1.06,.32);at(0,0,PI,()=>sign('shop'+(s>0?2:1),0,3.47,.065,1.06,.32));
      });
    }
    entrance();
    function pool(x,z,width,depth,y){
      const a=x-width/2,b=x+width/2,c=z-depth/2,d=z+depth/2;
      face('pool',0xffffff,[[a,y,d],[b,y,d],[b,y,c],[a,y,c]],[0,0,1,1]);
    }
    pool(0,-2.24,15,10.53,.092);pool(0,-6.11,11,6,.087);
    for(let i=-6;i<=5;i++){
      if(i===-1||i===0)continue;
      const u=(i+.5)*arcadeSpan;
      pool(u,-2.44,7.12,6.79,.073);
      // Dark recessed cove, ribbed ceiling and radial caps over each bay.
      for(let j=-2;j<=2;j++)box(u+.87*j,4.739,-2.71,.077,.082,2.58,0x605949,'bronze');
      box(u,4.712,-3.79,4.82,.051,.031,0xffe8b1,'lamp');
      // Brass shopfront corners and a shallow granite threshold.
      for(const s of [-1,1]){
        box(u+2.74*s,2.12,-3.59,.111,4.24,.13,0x65513e,'bronze');
        box(u+2.74*s,.333,-3.55,.197,.666,.27,0x706359,'stone');
      }
      box(u,.017,-3.64,5.32,.031,.49,0x7c7970,'stone');
    }
    for(const s of [-1,1])panelCase('street',s*35.08,3.79,.235,1.37,.45,false);
  }
  function side(n,width,east){
    const pitch=width/n;
    for(let i=0;i<=n;i++){
      const x=width/2-i*pitch;
      if(i&&i!==n&&!(east&&i===n/2))pillar(x);
      if(!i)continue;
      const u=x+pitch/2;
      if(east&&(i===n/2||i===n/2+1))continue;
      arch(u,pitch,false);
      box(u,2.2,-1.01,pitch,4.4,.3,black);
      panel('office',0x849699,u,2.1,-.84,pitch-.81,3.6,windows[i%12]);
      for(let j=-2;j<=2;j++)box(u+j*.89,2.12,-.63,.073,3.8,.25,bronze,'bronze');
      stone(u,.26,-.68,pitch-.9,.52,.65,base);
    }
    if(east){
      arch(0,pitch*2,true);box(0,4.92,0,12.1,.21,4.02,dark,'bronze');
      panelCase('port',0,4.27,1.42,8.04,.76,false);
      box(0,2.24,-1.19,12.13,4.47,.54,0x182622);
      for(let j=-5;j<=5;j++)box(j,2.18,-.8,.092,4.32,.28,brass,'bronze');
      for(let j=-1;j<=1;j++)box(j*1.2,1.15,-.62,.073,.72,.14,satin,'bronze');
      panelCase('portcullis',3.7,2,-.6,2.55,.47,false);
    }
  }
  function chimney(x,z){
    // The 14 extract cowls follow the OSM 30 / 33.5 / 34 / 37 m roof tiers.
    turn(x,z,[[29.72,2.8],[31.4,2.8],[31.66,2.96,0x4c4a45],[32.18,2.8],[33.45,1.72],[33.8,1.79],[34.14,1.09],[36.26,.96],[36.58,1.19],[36.83,1.23],[37,1.16]],0x272726,16,'lead');
    for(let j=0;j<12;j++){
      let a=j*TAU/12;const p=(r,h)=>[x+cos(a)*r,h,z+sin(a)*r];
      beam(p(2.8,32.1),p(1.73,33.5),.062,0x5d574f,'lead');
    }
    turn(x,z,[[36.99,.97],[37.068,1.06]],0x111417,16,'matte');
    turn(x,z,[[33.5,1.78],[33.62,1.81]],seam,16,'lead',0,false);
    turn(x,z,[[35.8,1.023],[35.93,1.03]],0x47413b,16,'lead',0,false);
  }
  at(...ph,()=>{
    box(0,3,-6.4,73.66,6,36.26,0x252324);
    for(const s of [-1,1])box(s*20.56,2.6,17.28,29.36,5.2,11.46,0x26282a);
    box(0,14.74,0,73.38,18.55,51.13,0xb9a98f,'stone');
    const W=70.2,D=48.7;
    for(const [a,x,z,n,width] of [[0,0,27.45,12,W],[-PI/2,38.43,0,8,D],[PI,0,-27.45,12,W],[PI/2,-38.43,0,8,D]]){
      at(x,z,a,()=>{
        upper(n,width,n===8);
        if(!a)frontage();else side(n,width,a===-PI/2);
        face('lead',0x333434,[[-width/2,24.25,-.81],[width/2,24.25,-.81],[width/2-2.4,30,-5.58],[-width/2+2.4,30,-5.58]]);
      });
    }
    for(let i of [-1,1])for(let j of [-1,1]){
      const x=i*35.07,z=j*24.36;
      turn(x,z,[[0,3.29],[.64,3.31],[.8,3.2],[5.41,3.23],[5.79,3.34],[6,3.25],[23.72,3.25],[24.31,3.39]],buff,16,'stone');
      for(let y of [5.28,9.33,12.84,16.35,19.86,23.51])turn(x,z,[[y,3.29],[y+.25,3.4],[y+.4,3.34]],bronze,16,'bronze',0,false);
      at(x,z,Math.atan2(-i,j),()=>{
        for(let k=0;k<5;k++){
          panel('office',0xffffff,0,7.87+k*3.51,3.26,1.86,2.54,windows[k+1]);
          box(0,7.87+k*3.51,3.33,.09,2.57,.17,bronze,'bronze');
        }
        panelCase('street',0,3.21,3.28,1.73,.57,false);
      });
      const v=[[i*35.1,24.25,j*26.64],[i*37.62,24.25,j*24.35],[i*32.85,30,j*21.95],[i*32.7,30,j*21.87]];
      face('lead',dark,i*j>0?v:v.reverse());
      turn(x,z,[[24.25,3.3],[29.85,.75]],dark,12,'lead');
    }
    box(0,26.96,0,65.6,6.06,43.84,dark,'lead');
    // Glazed courtyard and bronze perimeter rail, mainly visible from the bridge approach.
    box(0,30.09,0,42,.29,20.4,glass,'lead');
    for(let i=-10;i<=10;i++)box(2.05*i,30.27,0,.11,.15,20.66,seam,'lead');
    for(let i=-4;i<=4;i++)box(0,30.26,2.39*i,42,.14,.11,seam,'lead');
    for(const s of [-1,1]){
      for(let x of [-30.3,-14.4,0,14.4,30.3])chimney(x,s*19.47);
      for(let z of [-7.18,7.18])chimney(s*30.3,z);
    }
  });
  flush('Portcullis House • Westminster station');
}

// Carved tracery is layered: small lead cames and tracery are painted at high
// resolution, the reveals, hood moulds, piers, major lights and sills are 3D.
function ecclesiasticalArt(rand) {
  const a=atlas(2048),{draw}=a, deep='#29282a',bone='#dbceb4',gold='#dcb468',slate='#3d4849';
  function ogee(g,x,y,w,h,dh){
    const r=w*.5;g.beginPath();g.moveTo(x-r,y+h);g.lineTo(x-r,y+dh);
    g.quadraticCurveTo(x-r,y+dh*.47,x,y);g.quadraticCurveTo(x+r,y+dh*.47,x+r,y+dh);g.lineTo(x+r,y+h);g.closePath();
  }
  function relief(g,width){
    for(const [weight,color] of [[1,'#373330'],[.82,'#716556'],[.65,'#e7dac3'],[.37,'#b4a78f'],[.13,'#f7eed4']]){
      g.lineWidth=width*weight;g.strokeStyle=color;g.stroke();
    }
  }
  function foil(g,x,y,r,n){
    circle(g,x,y,r,'#354349',deep,2);g.beginPath();
    for(let i=0;i<=36;i++){
      const t=i*TAU/36,R=r*(.70+.18*cos(n*t));const u=x+R*cos(t),v=y+R*sin(t);
      if(i===0)g.moveTo(u,v);else g.lineTo(u,v);
    }
    relief(g,r*.24);circle(g,x,y,r*.19,'#816d43',bone,r*.068);
  }
  function light(g,w,h,num,kind){
    const rise=.325*h,x=w/2;
    ogee(g,x,11,w-26,h-24,rise);g.fillStyle='#222326';g.fill();
    g.save();g.clip();
    paint(g,gradient(g,0,0,0,h,'#141921','#435361','#304451','#665c51','#252427'),0,0,w,h);
    const glass=['#9fa89f','#a27a57','#796443','#264363','#626e72','#3b486d','#314340','#5b3837','#30444a','#2f3b43'];
    for(let j=0;j<h;j+=13)for(let i=0;i<w;i+=11){
      g.globalAlpha=.26+rand()*.52;
      paint(g,glass[Math.floor(rand()*glass.length)],i,j,10,12);
    }
    g.globalAlpha=1;
    if(kind==='bell'){
      for(let j=0;j<h;j+=13){paint(g,'#242527',0,j,w,12);paint(g,'#7b7261',0,j,w,2);}
    }
    if(kind==='blind')paint(g,gradient(g,0,0,w,h,'#85796c','#bba789','#786d60'),0,0,w,h);
    const pitch=(w-54)/num;
    for(let i=0;i<num;i++){
      const t=27+pitch*(i+.5),tall=kind==='perp',y=tall?rise*(.26+1.54*Math.pow(Math.abs(t-w/2)/w,1.28))+12:rise*.82+22;
      if(kind!=='bell'){
        for(let j=y+pitch*.91;j<h;j+=48)stroke(g,[[t-pitch/2,j],[t+pitch/2,j]],'#191c1e',3);
        if(kind!=='blind')for(let k=0;k<3;k++){
          const v=y+(h-y)*(.32+k*.245);circle(g,t,v,pitch*.245,null,'#bfb38a6b',2.5);circle(g,t,v,pitch*.1,'#d2af625c');
        }
      }
      ogee(g,t,y,pitch,h-y,pitch*.89);relief(g,Math.max(7,pitch*.163));
      if(tall) {ogee(g,t,y-pitch*.85,pitch*.94,pitch*.96,pitch*.7);relief(g,9);}
    }
    if(kind!=='perp'){
      if(num>=4){
        for(const s of [-1,1]){
          ogee(g,x+s*pitch*num/4,rise*.5,pitch*num*.5,h-rise*.5,pitch*num*.33);relief(g,15);
          foil(g,x+s*pitch*num/4,rise*.81,pitch*.54,4);
        }
      }
      foil(g,x,rise*.46+14,Math.min(rise*.31,w*.175),5);
      for(const s of [-1,1])foil(g,x+s*w*.254,rise*.84,Math.min(pitch*.38,w*.11),3);
    }
    for(let j of [.57,.796]){
      paint(g,'#2c3030',0,h*j,w,6);
      if(kind==='perp'){paint(g,bone,0,h*j-4,w,6);paint(g,deep,0,h*j+3,w,4);}
    }
    g.restore();ogee(g,x,12,w-26,h-25,rise);relief(g,25);
  }
  for(let i=0;i<4;i++)draw('light'+i,384*i,0,384,768,(g,w,h)=>light(g,w,h,[2,4,5,3][i],['lancet','tracer','perp','bell'][i]));
  draw('great',1536,0,512,768,(g,w,h)=>light(g,w,h,7,'perp'));
  draw('rose',0,768,768,768,(g,w,h)=>{
    const r=w*.49;g.translate(w/2,h/2);
    circle(g,0,0,r,'#28262a');circle(g,0,0,r*.945,slate,bone,10);
    for(let k=0;k<16;k++){
      g.save();g.rotate(TAU*k/16);
      const colours=['#1d3854','#78413b','#34486e','#486575','#3a373e','#8c7959'];
      for(let j=0;j<14;j++)for(let i=-2;i<=2;i++){
        const d=85+j*17,ang=i*.058;
        circle(g,d*sin(ang),d*cos(ang),Math.max(d*.035,5),colours[Math.floor(rand()*6)],'#1a2027',1);
      }
      g.beginPath();g.moveTo(0,64);g.bezierCurveTo(-32,105,-46,202,-44,244);g.quadraticCurveTo(0,310,44,244);g.bezierCurveTo(46,202,32,105,0,64);relief(g,16);
      foil(g,0,231,31,3);g.rotate(TAU/32);foil(g,0,304,46,4);
      stroke(g,[[0,109],[0,267]],'#dbcbb0',6);g.restore();
    }
    foil(g,0,0,90,8);for(let R of [r*.927,r*.97]){g.beginPath();g.arc(0,0,R,0,TAU);relief(g,14);}
    for(let i=0;i<120;i++){const t=TAU*i/120;circle(g,r*.95*sin(t),r*.95*cos(t),3.4,'#665646');}
  });
  draw('door',768,768,512,768,(g,w,h)=>{
    ogee(g,w/2,14,w-38,h-16,267);g.fillStyle='#281e1b';g.fill();g.save();g.clip();
    for(let i=0;i<21;i++){
      const x=i*24;paint(g,gradient(g,x,0,x+24,0,'#221917','#584032','#3d2b25','#2a211f'),x,240,24,h);
      for(let j=308;j<h;j+=89)circle(g,x+11,j,3,'#88704d');
    }
    paint(g,'#241f1b',w/2-7,246,14,520);paint(g,'#3f3730',0,0,w,262);
    for(let j=0;j<3;j++)for(let i=-4;i<=4;i++){
      const x=w/2+i*54,y=220-j*73;
      circle(g,x,y-23,13,'#ac9879','#5c5346',5);
      stroke(g,[[x-19,y+24],[x-9,y-12],[x+8,y-12],[x+18,y+24]],'#b8a486',8);
    }
    for(const s of [-1,1]){
      for(let y of [365,636]){
        stroke(g,[[w/2+s*217,y],[w/2+s*69,y]],'#171c1d',9);
        for(let j of [-1,1]){g.beginPath();g.arc(w/2+s*105,y+j*36,35,0,TAU);g.strokeStyle='#171b1b';g.lineWidth=6;g.stroke();}
      }
      circle(g,w/2+s*48,519,18,null,gold,5);
    }
    g.restore();ogee(g,w/2,18,w-37,h-22,267);relief(g,36);paint(g,bone,16,259,w-32,14);paint(g,deep,16,272,w-32,8);
  });
  draw('blind',1280,768,256,768,(g,w,h)=>light(g,w,h,2,'blind'));
  draw('clock',1536,768,512,512,(g,w,h)=>{
    const r=w/2-6;g.translate(w/2,h/2);circle(g,0,0,r,'#182127',gold,10);circle(g,0,0,r*.75,null,gold,5);
    const roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    for(let k=0;k<60;k++){
      stroke(g,[[0,-174],[0,-163]],gold,k%5?2:5);if(k%5===0)text(g,roman[k/5],0,-208,44,'#f6d386',85,'normal','Georgia');g.rotate(TAU/60);
    }
    stroke(g,[[0,0],[-116,-63]],gold,16);stroke(g,[[0,0],[141,-106]],gold,10);circle(g,0,0,18,gold);
  });
  draw('crest',1536,1280,512,256,(g,w,h)=>{
    for(let i=0;i<6;i++){
      const x=(i+.5)*w/6;ogee(g,x,64,w/6-9,h-65,81);relief(g,12);foil(g,x,61,31,4);
      stroke(g,[[x-39,6],[x-39,h]],bone,11);
    }
    for(let j of [8,22,h-8])stroke(g,[[0,j],[w,j]],bone,13);
  });
  // Shallow sculpted niches, used between the major three-dimensional figures.
  for(let k=0;k<4;k++)draw('saint'+k,k*160,1536,160,512,(g,w,h)=>{
    ogee(g,w/2,6,w-16,h-14,127);g.fillStyle='#4d483f';g.fill();relief(g,16);
    const x=w/2;
    for(let j=0;j<5;j++){
      stroke(g,[[x+(j-2)*17,439],[x+(j-2)*15,347],[x+(j-2)*10,210]],j%2?'#c1af91':'#a18e74',18);
      stroke(g,[[x+(j-2)*17,439],[x+(j-2)*15,347],[x+(j-2)*10,210]],'#dfcdac',4);
    }
    circle(g,x,168,28,'#c5b698','#786d57',8);circle(g,x-5,157,20,'#e0d2b8');
    stroke(g,[[x-35,224],[x-30,292],[x+18,248]],'#cfbea6',19);
    stroke(g,[[x+22,220],[x+38,265],[x+(k-2)*13,293]],'#ae9a7c',18);
    if(k%2)stroke(g,[[x+41,120],[x+41,443]],'#cdba93',6);
    paint(g,bone,14,437,w-28,19);paint(g,'#998b72',22,456,w-44,17);
  });
  draw('abbey',640,1536,608,256,(g,w,h)=>{
    paint(g,'#203c38',0,0,w,h);text(g,'WESTMINSTER',w/2,67,64,'#f4ecda',w-30,'normal','Georgia');text(g,'A B B E Y',w/2,135,61,'#e2c188',w-47,'normal','Georgia');
    text(g,'NORTH DOOR    •    VISITOR ENTRANCE',w/2,218,21,'#f6f1e9',w-28);
  });
  draw('margaret',640,1792,608,256,(g,w,h)=>{
    paint(g,'#243548',0,0,w,h);text(g,'St Margaret’s',w/2,83,75,'#f4e6ce',w-40,'normal','Georgia');text(g,'W E S T M I N S T E R',w/2,166,34,gold,w-34);text(g,'SERVICES   •   VISITING   •   MUSIC',w/2,221,21,'#fffaf0',w-34);
  });
  draw('union',1248,1536,800,512,(g,w,h)=>{
    paint(g,'#172e58',0,0,w,h);
    for(const [weight,col] of [[102,'#f6efe3'],[40,'#ba3034']])for(let y of [0,h])stroke(g,[[0,y],[w,h-y]],col,weight);
    for(const [weight,col] of [[158,'#f6efe3'],[99,'#bb2635']]){stroke(g,[[0,h/2],[w,h/2]],col,weight);stroke(g,[[w/2,0],[w/2,h]],col,weight);}
  });
  return a;
}

function stonecraft(w,art){
  const {at,face,panel,box,beam,turn,stone,shadow}=w;
  const lime=0xdbcdb5,bright=0xf0e2ca,weathered=0xbeae99,soot=0x776f61,slate=0x686d70,gilt=0xc7a666;
  const pane=(key,x,y,z,width,height,c=0xffffff)=>panel('tracery',c,x,y,z,width,height,art[key]);
  function belt(x,y,z,width,depth,size=.28,c=bright){
    box(x,y-size*.75,z,width,size*.58,depth,soot,'stone');
    stone(x,y,z,width+.16,size,depth+.27,c);
  }
  function crest(x,y,z,width,h=1.28){
    const count=Math.max(1,Math.round(width/5.4));
    for(let i=0;i<count;i++)pane('crest',x+width*((i+.5)/count-.5),y+h/2,z,width/count+.02,h);
    box(x,y+h,z,width+.09,.125,.34,bright,'stone');
  }
  function hood(x,y,z,span,h,thick,d,colour=bright,steps=5){
    // An offset pointed arch with a deep shaded inner reveal and sloping weathering.
    const curve=(s,t,off,depth)=>[x+s*(span/2+off)*(1-t*t),y+h*(.675+.325*(.94*t+.06*t*t))+off*t,z+depth];
    const line=(off,depth)=>{
      const pts=[[x-span/2-off,y,z+depth]];
      for(let j=0;j<=steps;j++)pts.push(curve(-1,j/steps,off,depth));
      for(let j=steps-1;j>=0;j--)pts.push(curve(1,j/steps,off,depth));
      pts.push([x+span/2+off,y,z+depth]);return pts;
    };
    const a=line(0,0),b=line(thick*.32,d),c=line(thick,d*.85),e=line(thick*1.12,0);
    for(let i=1;i<a.length;i++){
      face('stone',weathered,[a[i-1],a[i],b[i],b[i-1]]);
      face('stone',colour,[b[i-1],b[i],c[i],c[i-1]]);
      face('stone',soot,[c[i-1],c[i],e[i],e[i-1]]);
    }
  }
  function window(x,y,z,width,h,key='light1',tier=1){
    pane(key,x,y+h/2,z+.036,width,h);
    if(tier){
      hood(x,y,z+.012,width*.942,h*.985,width*.063,width*.083,bright,tier===1?4:7);
      box(x,y-.046,z+.13,width*1.13,.21,.5,weathered,'stone');
      if(tier>1){
        hood(x,y,z+.012,width*1.087,h*1.038,.136,.21,weathered,7);
        box(x,y+h*.32,z+.097,.147,h*.645,.17,bright,'stone');
      }
    }
  }
  function pin(x,y,z,r,h,rich=false){
    const a=PI/4;
    turn(x,z,[[y,r*.99],[y+.13*h,r*.88],[y+.29*h,r*.86],[y+.34*h,r*1.08,bright],[y+.39*h,r*.97],[y+.9*h,r*.11],[y+.945*h,r*.232,bright],[y+h,.016]],lime,4,'stone',a,false);
    if(rich){
      for(let dx of [-1,1])for(let dz of [-1,1]){
        const X=x+dx*r*.60,Z=z+dz*r*.60;
        turn(X,Z,[[y,r*.214],[y+.29*h,r*.216],[y+.49*h,.025]],bright,4,'stone',a,false);
      }
      for(let i=0;i<4;i++){
        const Y=y+h*(.435+.096*i),R=r*(.99-i*.14);
        turn(x,z,[[Y,R],[Y+h*.025,R+.09],[Y+h*.064,R*.76]],bright,4,'stone',a,false);
      }
    }
  }
  function ridge(x0,x1,half,y,rise,details=true){
    const a=[x0,y,half],b=[x1,y,half],c=[x1,y+rise,0],d=[x0,y+rise,0],e=[x0,y,-half],f=[x1,y,-half];
    face('lead',slate,[a,b,c,d]);face('lead',0x73777a,[f,e,d,c]);
    face('stone',lime,[e,a,d]);face('stone',lime,[b,f,c]);
    box((x0+x1)/2,y+rise,0,x1-x0+.13,.26,.26,0x494d4f,'lead');
    if(details)for(let s of [-1,1]){
      for(let x=x0+.41;x<x1;x+=2.4)beam([x,y,s*half],[x,y+rise,0],.073,0x9a9e9b,'lead');
    }
  }
  function gable(x,y,z,width,rise,details=true){
    const l=[x-width/2,y,z],r=[x+width/2,y,z],t=[x,y+rise,z];
    face('stone',lime,[l,r,t]);
    for(let s of [-1,1]){
      const u=x+s*width/2;
      beam([u,y,z],[x,y+rise,z],.43,bright,'stone',.28);
      beam([u,y-.34,z-.08],[x,y+rise-.34,z-.08],.47,soot,'stone',.12);
      if(details)for(let i=1;i<=8;i++){
        const end=i/9;box(x+s*end*width/2,y+rise*(1-end)+.18,z,.23,.43,.35,bright,'stone');
      }
    }
    if(details){
      box(x,y+rise+.62,z,.19,1.63,.23,bright);box(x,y+rise+.87,z,.86,.16,.24,bright);
      pane('rose',x,y+rise*.37,z+.018,width*.284,width*.284);
    }
  }
  function portal(x,y,z,span,h,hero=true){
    window(x,y,z,span,h,'door',2);
    for(let i=1;i<=2;i++){
      const step=i*span*.058,depth=.33*i;
      hood(x,y,z+depth,span+2*step,h+step*1.42,span*.059,.36,hero?bright:lime,9);
      for(let s of [-1,1]){
        const u=x+s*(span*.5+step);
        turn(u,z+depth+.12,[[y,.218],[y+.49,.244],[y+.61,.145],[y+.642*h,.145],[y+.663*h,.24],[y+.69*h,.243]],i===1?soot:bright,8,'stone',0,false);
      }
    }
    for(let j=0;j<3;j++)stone(x,y-.03-j*.093,z+1.23+j*.38,span*1.39,.14,.89,weathered);
    if(hero)for(let s of [-1,1])for(let k=0;k<4;k++){
      const t=(k+.66)/5;
      const xx=x+s*span*.641*(1-t*t), yy=y+(h+span*.17)*(.675+.325*t);
      turn(xx,z+.99,[[yy-.14,.113],[yy+.15,.183],[yy+.36,.036]],bright,5,'stone',0,false);
    }
    shadow(x,z+1,span*1.65,4.4);
  }
  function rosette(x,y,z,r){
    pane('rose',x,y,z+.073,r*2,r*2);
    for(let j=0;j<48;j++){
      const v=(i,R,d)=>[x+R*cos(i*TAU/48),y+R*sin(i*TAU/48),z+d];
      const profile=[[.958,.06],[.977,.38],[1.018,.53],[1.056,.38],[1.113,.33],[1.132,.12],[1.148,0]];
      for(let t=1;t<profile.length;t++){
        const [u,b]=profile[t-1],[v1,c]=profile[t];
        face('stone',[lime,weathered,bright,soot,lime,bright,weathered][t],[v(j,u*r,b),v(j,v1*r,c),v(j+1,v1*r,c),v(j+1,u*r,b)]);
      }
    }
    for(let k=0;k<16;k++){
      const a=(k+.5)*TAU/16;
      beam([x+r*.226*sin(a),y+r*.226*cos(a),z+.122],[x+r*.72*sin(a),y+r*.72*cos(a),z+.122],.098,bright,'stone',.099);
    }
  }
  function shrine(x,y,z,r,h){
    pane('saint'+(Math.abs(Math.round(x))%4),x,y+h*.5,z+.026,r,h);
    stone(x,y-.08,z+.17,r+.14,.22,.65,bright);
    for(let s of [-1,1])stone(x+s*(r*.5+.04),y+.39*h,z+.11,.132,h*.8,.27,bright);
    pin(x,y+.78*h,z+.31,r*.51,h*.53);
  }
  function flag(x,y,z,width){
    const h=width*.55;
    turn(x,z,[[y,.062],[y+width*2.45,.048],[y+width*2.47,.10],[y+width*2.51,.01]],0xb1a28b,6,'bronze');
    const [u,v,U,V]=art.union,N=12;
    for(let i=0;i<N;i++){
      const p=(j,k)=>[x+j/N*width,y+width*2.39-h*(1-k)-.31*j/N+.09*sin(9*j/N),z+sin(9*j/N)*.21];
      const uv=[u+(U-u)*i/N,v,u+(U-u)*(i+1)/N,V],vs=[p(i,0),p(i+1,0),p(i+1,1),p(i,1)];
      face('tracery',0xffffff,vs,uv);face('tracery',0xd4cbc3,[vs[1],vs[0],vs[3],vs[2]],uv);
    }
  }
  function notice(x,z,key){
    box(x,1.23,z,2.2,1.02,.16,0x211d1c,'bronze');pane(key,x,1.231,z+.085,2.08,.91);
    for(let s of [-1,1])box(x+s*.91,.52,z,.066,1.04,.074,0x373631,'bronze');shadow(x,z,3,.89);
  }
  return {pane,belt,crest,hood,window,pin,ridge,gable,portal,rosette,shrine,flag,notice};
}

function westminster(w,art){
  const {at,face,box,beam,turn,stone,shadow,flush}=w;
  const {pane,belt,crest,window,pin,ridge,gable,portal,rosette,shrine,flag,notice}=stonecraft(w,art);
  const cream=0xe3d6bf,limestone=0xd9cdb7,white=0xf3e5ce,shadowStone=0xa39987,base=0x988874,slate=0x5d6464;
  // Repeating nave bays. Flying arches leave actual air under the swept soffit.
  function flyer(x){
    stone(x,10,1.11,1.31,20,2.89,limestone);
    stone(x,3,2.41,1.34,6,1.24,shadowStone);
    for(let k=0;k<4;k++){
      const v=6+4.34*k;
      box(x,v,1.7-k*.255,1.49,.29,2.64-k*.13,white,'stone');
    }
    stone(x,21.83,.45,1.44,6.04,2.18,cream);
    stone(x,27,.12,1.31,4.66,1.32,cream);
    belt(x,29.26,.12,1.39,1.36);pin(x,29.35,.12,.95,6.71);
    const pt=(i,hi,side)=>{
      const t=i/7;return[x+side*.49,hi?26.67+6.39*t:23.27+7.8*Math.sqrt(t),.21-7.04*t];
    };
    for(let i=0;i<7;i++){
      const lo=pt(i,false,1),hi=pt(i,true,1),end=pt(i+1,false,1),top=pt(i+1,true,1);
      const L=pt(i,false,-1),H=pt(i,true,-1),E=pt(i+1,false,-1),T=pt(i+1,true,-1);
      face('stone',cream,[lo,end,top,hi]);face('stone',limestone,[E,L,H,T]);
      face('stone',shadowStone,[L,E,end,lo]);face('stone',white,[hi,top,T,H]);
    }
    beam([x,26.75,.2],[x,33.13,-6.83],1.25,white,'stone',.31);
    stone(x,29.48,-6.44,.94,9.35,.81,cream);pin(x,34.05,-6.49,.56,2.96);
  }
  function arm(start,end,count){
    const length=end-start,xm=(start+end)/2,half=13.45,pitch=length/count;
    stone(xm,11.33,0,length,22.66,half*2,limestone);
    stone(xm,28.14,0,length,12.11,13.28,cream);ridge(start,end,6.91,34.12,8.88);
    for(let s of [-1,1])at(xm,half*s,s<0?PI:0,()=>{
      for(const [y,d,h] of [[.5,.57,.98],[2,.31,.2],[15,.3,.28],[21,.4,.19],[22.6,.63,.38]])belt(0,y,0,length,d,h,y<1?base:cream);
      belt(0,34,-6.8,length,.7,.32);crest(0,22.67,.08,length,1.36);
      for(let j=0;j<count;j++){
        const x=pitch*(j+.5)-length/2;
        window(x,3.37,0,pitch*.704,10.82,'light1');
        window(x,23.38,-6.81,pitch*.686,9.84,'light0');
        for(let k=-1;k<=1;k++)pane('blind',x+k*pitch*.245,18.09,.046,pitch*.239,4.64,0xd7cfc1);
        flyer(x-pitch/2);
      }
    });
  }
  function westTower(z,north){
    at(-76.08,z,0,()=>{
      stone(0,16.93,0,11.97,33.86,11.84,limestone);
      stone(0,46.19,0,10.35,25.04,10.35,cream);
      for(let y of [1.23,8.22,23.69,32.49,34.02,39.4,55,57.6]){
        const width=y<=34.02?12:10.36;
        belt(0,y,0,width+.24,width+.24,y===34.02?.59:.36);
      }
      for(let s of [-1,1])for(let t of [-1,1]){
        const x=4.14*s,b=4.15*t;
        stone(x,17,b,4.38,34.01,4.32,cream);
        for(let k=0;k<3;k++){
          let span=3.72-.38*k;stone(x,38.5+k*8.3,b,span,8.74,span,cream);belt(x,42.71+k*8.3,b,span,span,.22);
        }
        for(let y of [4.74,11.45,24.6,32.69,33.75])belt(x,y,b,4.42,4.42,.245);
        stone(x,60.21,b,2.62,4.12,2.62,cream);pin(x,61.28,b,1.47,7.84,true);
      }
      for(let k=0;k<4;k++)at(0,0,k*PI/2,()=>{
        const bigClock=north&&k!==0;
        window(0,4.98,5.92,3.78,16.48,'light2',1);
        if(bigClock||k===1){
          pane(bigClock?'clock':'rose',0,28.89,6.51,6.39,6.39);
          for(let i=0;i<4;i++){
            const a=i*PI/2+PI/4;
            pane('rose',3.5*cos(a),28.89+3.5*sin(a),6.36,.98,.98);
          }
        }else window(0,24.96,5.92,3.64,6.76,'blind',1);
        for(let s of [-1,1]){
          for(let j=0;j<2;j++){
            const x=s*(3.33+1.47*j);
            for(let [y,h] of [[2.21,8.62],[12.14,10.8],[25.63,6.37]])pane('blind',x,y+h*.5,6.353,1.29,h);
          }
          const x=s*4.13;pane('blind',x,38.51,6.024,2.19,6.83);pane('blind',x,46.84,5.855,1.97,7.14);
          pane('blind',x,55.12,5.67,1.89,7.12);
          for(let v of [-1,1])box(x+v*1.48,46.12,5.78,.19,22.96,.32,white,'stone');
        }
        window(0,40.16,5.19,4.82,13.71,'light3',2);
        for(let j=-1;j<=1;j++)pane('blind',j*1.39,36.72,5.204,1.22,4.04);
        crest(0,58.4,5.23,6.28,1.86);
      });
      turn(0,0,[[58.5,5.72],[61,.09]],slate,4,'lead',PI/4,false);
      if(north)flag(0,60.5,0,6.53);
    });
  }
  function westFront(){
    westTower(-10.14,true);westTower(10.14,false);
    at(-82.14,0,PI/2,()=>{
      stone(0,17.33,-1.42,10.52,34.66,3.22,cream);
      stone(0,6.46,.91,12.33,12.92,3.47,limestone);
      portal(0,.31,2.66,7.28,11.38);belt(0,13.15,1.4,12.4,3.1,.36);
      window(0,15.86,.24,8.65,16.73,'great',2);gable(0,34,.32,13.15,9.3);
      for(let j=-4;j<=4;j++)pane('saint'+((j+4)%4),j*1.21,14.49,2.95,1.06,2.11);
      for(let s of [-1,1])pin(s*5.18,13.23,2.56,.6,4.23,true);
    });
  }
  function front(north){
    // Projecting three-door porch, narrow flanking bays and the great rose.
    const sign=north?-1:1;
    at(0,sign*(north?30:29.65),north?PI:0,()=>{
      stone(0,10.43,1.69,27.28,20.86,4.29,cream);
      stone(0,26.81,.51,13.32,14.59,1.58,cream);
      for(const s of [-1,1]){
        stone(s*10.08,25.54,.38,6.84,11.98,1.76,limestone);
        for(let k=0;k<3;k++)window(s*10.08+(k-1)*1.53,22.25,1.28,1.34,7.28,'blind',0);
        belt(s*10.08,31.68,.48,6.89,2.05);crest(s*10.08,31.89,1.26,6.82);
        beam([s*6.66,35.19,.97],[s*13.3,31.99,.97],1.16,white,'stone',.52);
      }
      // Pier offsets taken from the four entrance buttresses in the source outline.
      for(let s of [-1,1])for(let outer of [false,true]){
        const x=s*(outer?12.99:5.91),h=outer?30.37:35.63;
        stone(x,h*.5,2.39,1.78,h,4.47,cream);
        stone(x,9.69,4.42,1.58,19.38,1.03,cream);
        for(let y of [1.31,7.41,12.11,17.06,20.58,28.22,h])belt(x,y,y<=20.58?3.95:2.57,1.97,y<=20.58?2.24:3.99,.206);
        for(let y of [1.63,7.85,12.63,17.36])shrine(x,y,5.02,1.07,y<2?4.69:3.45);
        for(let k=0;k<2;k++)pane('blind',x,24.55+k*5.87,4.649,1.41,5.59);
        for(let t of [-1,1])stone(x+t*.762,18,4.78,.163,29,.26,white);
        turn(x,2.66,[[h-1,1.57],[h+.56,1.57],[h+1.02,1.93],[h+1.46,1.59]],limestone,8,'stone');
        pin(x,h+1.42,2.66,1.79,outer?8.2:10.01,true);
        pin(x,h-2.1,4.6,.74,5.18,true);
      }
      for(let i=-1;i<=1;i++){
        const x=9.39*i,main=i===0;
        const z=3.88,span=main?7.04:4.02,h=main?10.14:6.96;
        portal(x,.32,z,span,h);
        gable(x,main?8.41:5.94,z+1.28,main?10.18:5.66,main?5.66:3.75,false);
        for(let j=-2;j<=2;j++){
          const p=main?1.11:.76;
          pane('saint'+((2+j)%4),x+j*p,(main?10.47:7.28)-Math.abs(j)*.31,z+1.322,p*.92,main?2.56:1.58);
        }
        if(main){
          for(let j=-4;j<=4;j++)shrine(j*1.109,15.05,z,.78,3.07);
        }else window(x,10.91,z,4.24,8.38,'light0',2);
      }
      belt(0,20.72,2.77,27.26,2.91,.46);belt(0,14.52,3.81,10.9,.85,.33);
      crest(0,20.86,3.96,24.11,1.21);
      rosette(0,27.65,1.37,5.36);
      belt(0,34.18,.68,13.52,1.5,.42);
      gable(0,34.28,1.48,13.49,9.58);
      for(let i=-3;i<=3;i++)pane('blind',i*1.35,35.21,1.53,1.19,1.48);
      if(north){notice(-11.66,5.85,'abbey');notice(11.41,5.85,'abbey');}
    });
  }
  function eastEnd(){
    // Choir and ambulatory; the projecting apsidal chapels sit below the clerestory.
    stone(19.4,11.42,0,13.18,22.84,26.8,limestone);
    stone(19.06,28.45,0,12.89,11.28,13.31,cream);ridge(13.42,24.9,6.78,34.01,9.04);
    turn(24.09,0,[[0,16.83],[21.84,16.83],[22.51,17.04],[22.94,16.85]],limestone,12,'stone',PI/12);
    turn(23.66,0,[[22.88,6.97],[34,6.97],[43,.018,slate]],cream,12,'stone',PI/12,false);
    for(let s of [-1,1]){
      at(18.68,s*6.69,s===1?0:PI,()=>{
        window(-2.61,23.75,0,3.68,9.27,'light0');window(2.61,23.75,0,3.68,9.27,'light0');
        belt(0,34,0,11.2,.43);
      });
      for(let [x,z] of [[25.45,14.24],[35.14,10.3]]){
        turn(x,z*s,[[0,6.38],[1.29,6.38],[1.48,6.21],[20.53,6.21],[21,6.43],[21.32,6.21],[22.46,6.15]],limestone,8,'stone',PI/8);
        for(let j=-1;j<2;j++){
          const a=j*PI/4+(s>0?0:PI);
          at(x-sin(a)*5.75,z*s+cos(a)*5.75,a,()=>{
            window(0,3.23,0,3.63,15.07,'light2');
            crest(0,21.5,0,4.88,1.36);
            stone(-2.36,10.33,.08,.88,20.66,1,cream);
            pin(-2.36,20.72,.12,.73,5.31);
          });
        }
      }
      at(17.86,s*13.46,s===1?0:PI,()=>{window(0,4.22,0,4.13,14.37,'light2');flyer(0);});
    }
    for(let i=-2;i<=2;i++){
      const a=i*PI/6;
      at(23.66+6.74*cos(a),6.74*sin(a),a-PI/2,()=>{
        window(0,23.72,0,2.85,9.74,'light0');belt(0,34,0,3.56,.41);
        beam([-1.61,33.23,.03],[-1.61,23.25,9.15],.87,cream,'stone',1.56);
        pin(-1.61,23.22,8.84,.73,6.25);
      });
    }
    // Henry VII's Lady Chapel: two tiers of large Perpendicular lights, a
    // filigree parapet, octagonal perimeter turrets and a polygonal east end.
    const start=42.52,end=62.51,R=11.45,r=6.29;
    stone(40.97,7.31,0,5.45,14.62,10.24,limestone);
    stone((start+end)/2,6.19,0,end-start,12.38,R*2,cream);
    stone((start+end)/2,17.54,0,end-start,10.52,r*2,cream);
    ridge(start,end,r+.19,22.72,4.34);
    const delta=PI/6;
    turn(end,0,[[0,R/cos(delta/2)],[12.48,R/cos(delta/2)]],cream,12,'stone',delta/2);
    turn(end,0,[[12.4,r/cos(delta/2)],[22.83,r/cos(delta/2)],[27.06,.02,slate]],cream,12,'stone',delta/2,false);
    function chapelBay(width,upper){
      const bottom=upper?12.57:0,top=upper?22.91:12.43,
        radius=upper?.39:.98;
      window(0,bottom+(upper?.59:2.31),.01,width*.77,upper?8.96:9.26,'light2');
      belt(0,top-.21,.06,width,.51,.28,white);
      crest(0,top+.07,.21,width,upper?1.72:1.39);
      const x=-width/2;
      if(upper){
        stone(x,18.55,.27,.47,11.9,.74,cream);pin(x,23.45,.34,.49,4.62);
      }else{
        belt(0,.64,.08,width,.56,.81,base);
        turn(x,.23,[[0,1.14],[1.45,1.14],[1.71,1],[10.91,radius],[11.18,1.11],[11.5,1.04],[16.34,.92],[16.71,1.09]],white,8,'stone',PI/8);
        pin(x,16.72,.23,1.21,3.81,true);
        pane('blind',x,7.08,1.163,.75,7.1);pane('saint1',x,14.09,1.176,.79,3.42);
        beam([x,15.98,.14],[x*.72,20.59,-5.19],.75,limestone,'stone',.99);
        beam([x,16.44,.14],[x*.72,21.03,-5.19],.92,white,'stone',.21);
      }
    }
    for(let upper of [false,true]){
      const radius=upper?r:R;
      for(let s of [-1,1]){
        const pitch=(end-start)/5;
        for(let j=0;j<5;j++)at(start+(j+.5)*pitch,s*radius,s===1?0:PI,()=>chapelBay(pitch,upper));
      }
      for(let i=-2;i<=2;i++){
        const t=delta*i;
        at(end+radius*cos(t),radius*sin(t),t-PI/2,()=>chapelBay(radius*2*Math.tan(delta/2),upper));
      }
    }
    for(const s of [-1,1]){
      turn(start,s*r,[[0,1.48],[20,1.48],[20.39,1.6],[21,1.42],[27,1.32]],cream,8,'stone',PI/8);
      pin(start,27,s*r,1.53,5.06,true);
    }
  }
  at(...abbey,()=>{
    arm(-70.05,-13.42,10);
    at(0,0,PI/2,()=>{arm(-30.27,-13.42,3);arm(13.42,29.82,3);});
    stone(0,11.33,0,26.92,22.66,26.93,limestone);
    stone(0,27.38,0,13.44,14.68,27.87,cream);stone(0,27.38,0,27.3,14.71,13.39,cream);
    ridge(-13.76,13.76,6.79,34,9);at(0,0,PI/2,()=>ridge(-13.47,13.47,6.81,34,9));
    // The crossing has a low hipped crown, not a great central spire.
    stone(0,40,0,13.34,12,13.34,limestone);
    belt(0,45.87,0,13.5,13.5);turn(0,0,[[46,9.53],[51,.02]],slate,4,'lead',PI/4,false);
    for(let s of [-1,1])for(let t of [-1,1]){
      const x=s*6.22,z=t*6.22;
      stone(x,30.29,z,1.4,10,1.4,cream);
      beam([x,35,z],[s*13.54,25.32,t*12.98],1.04,cream,'stone',1.8);
      beam([s*13.48,25.32,t*12.98],[x,35,z],1.45,white,'stone',.37);
      stone(s*13.38,12.99,t*13.4,1.54,25.98,1.54,limestone);pin(s*13.38,25.92,t*13.4,.89,6.5);
    }
    westFront();front(true);front(false);eastEnd();
  });
  flush('Westminster Abbey');
}

function stMargaret(w,art){
  const {at,box,stone,turn,beam,flush,shadow}=w;
  const {pane,belt,window,pin,ridge,portal,notice}=stonecraft(w,art);
  const white=0xf2eee2,ivory=0xeee8dc,edge=0xd0cabb,base=0x9b9080;
  function battlements(x,y,z,width,n){
    const p=width/n;
    belt(x,y,z,width,.37,.184,white);
    for(let i=0;i<n;i++){
      const u=x+width*((i+.5)/n-.5);
      stone(u,y+.351,z,p*.56,.63,.43,ivory);stone(u,y+.69,z,p*.61,.12,.54,white);
    }
  }
  function aisle(){
    for(let y of [.36,1.19,2.39,9.21])belt(0,y,.05,41.64,.41,y<1?.64:.18,y<1?base:white);
    battlements(0,10.11,.02,41.65,24);
    for(let j=0;j<=8;j++){
      const x=-20.69+j*5.17;
      stone(x,4.37,.33,.68,8.74,1.13,ivory);
      for(let i=0;i<3;i++)stone(x,1.16+2.76*i,.4,.79,.22,1.21,white);
      stone(x,1,.83,.81,2,.62,edge);pin(x,8.43,.35,.54,3.67);
      if(j!==8){
        window(x+2.585,2.6,0,3.77,6.42,'light2');
        window(x+2.585,10.93,-6.39,3.36,3.34,'light1',0);
      }
    }
    battlements(0,14.95,-6.3,41.48,27);
  }
  function campanile(){
    // Square tower at the north-west, blue dial and four octagonal turrets.
    stone(0,15.9,0,7.78,31.8,7.78,white);
    for(let y of [.74,3.03,10.14,16.6,17.22,24.76,30.78,31.92])belt(0,y,0,8.04,8.04,y<1?.62:.29,y<1?base:white);
    for(let k=0;k<4;k++)at(0,0,k*PI/2,()=>{
      if(k===2){portal(0,.33,3.91,2.97,5.21,false);pane('margaret',0,7.81,3.96,2.4,1.06);}
      else window(0,3.61,3.89,3.11,5.54,'light2');
      window(0,11.16,3.89,2.71,4.74,'light0');
      pane('clock',0,21.1,3.97,3.79,3.79);
      for(let s of [-1,1]){
        stone(s*2.35,21.02,3.96,.17,4.67,.26,edge);
        window(s*1.36,25.65,3.93,2.25,4.57,'light3');
      }
      battlements(0,32,3.88,7.56,5);
    });
    for(const s of [-1,1])for(const t of [-1,1]){
      const x=s*3.83,z=t*3.83;
      turn(x,z,[[0,.85],[1.69,.85],[1.94,.74],[16.45,.69],[16.88,.83],[17.39,.76],[31.1,.63],[31.6,.88],[32.65,.74]],ivory,8,'stone',PI/8);
      pin(x,32.22,z,.83,4.03,true);
    }
    turn(0,0,[[31.68,1.91],[33.03,1.99],[33.32,1.61],[35.32,1.48],[35.52,1.73],[36.44,1.18],[36.96,.56],[37.6,.082],[37.88,.19],[38.3,.03]],0x626961,8,'lead',PI/8);
    for(let j=0;j<8;j++)at(0,0,j*PI/4,()=>pane('light3',0,34.31,1.47,.69,1.73));
    box(0,39,0,.049,2.01,.046,0x545445,'bronze');beam([-.77,39.62,0],[.77,39.62,0],.087,0xaa8950,'bronze');
  }
  at(...margaret,()=>{
    stone(-1.2,5.1,0,41.54,10.2,21.1,ivory);
    stone(.03,12.54,0,44.62,4.92,8.32,white);
    stone(20.52,5.11,0,3.35,10.22,8.32,white);
    ridge(-22.29,22.32,4.22,14.99,1.13);
    for(let s of [-1,1]){
      at(-1.2,s*10.55,s===1?0:PI,aisle);
      at(s===1?19.57:-21.97,0,s===1?-PI/2:PI/2,()=>{
        for(let t of [-1,1]){
          window(t*7.37,2.51,0,4.17,6.72,'light2');
          battlements(7.32*t,10.11,0,6.81,4);
        }
        if(s===1){
          window(0,2.42,2.64,6.4,11.42,'great',2);
          battlements(0,15.11,2.63,8.25,6);
          for(let t of [-1,1]){
            stone(t*3.96,6.73,2.68,.56,13.46,.95,ivory);
            pin(t*3.96,13.47,2.68,.69,4.02,true);
          }
        }else{
          stone(0,2.61,1.92,8.39,5.22,3.92,edge);
          portal(0,.28,3.92,3.17,4.31,false);battlements(0,5.24,3.91,8.43,6);
          stone(0,10.12,.15,8.27,8.34,.42,ivory);
          window(0,6.11,.37,5.29,8.16,'great',2);
          notice(-4.95,3.08,'margaret');
        }
      });
    }
    stone(11.86,2.49,13.23,8.39,4.98,5.79,edge);
    belt(11.86,5.07,13.23,8.6,5.95);
    for(let j=0;j<3;j++)window(9.25+2.61*j,1.4,16.13,1.91,3,'light0');
    at(-20.06,-14.12,0,campanile);
    at(3.45,-10.58,PI,()=>notice(0,1.52,'margaret'));
    for(let j=-3;j<=3;j++)shadow(j*5.34,-10.43,8.19,3.74);
  });
  flush('St Margaret’s Church');
}

// OSM statue nodes, in the two walks around the grass. Angles face the Square.
const monuments=[
  [-129.66,20.55,'CHURCHILL',-1.04,2.55,3.62],[-145.47,20.09,'LLOYD GEORGE',-.21,2.48,2.94],
  [-161.24,19.60,'JAN SMUTS',.14,2.34,2.77],[-174.75,15.88,'PALMERSTON',-.6,3.28,2.89],
  [-189.79,29.89,'DERBY',-1.42,3.7,2.78],[-182.06,42.91,'FAWCETT',-1.57,1.72,2.36],
  [-188.69,46.56,'BEACONSFIELD',-1.53,3.45,2.95],[-187.98,54.66,'GANDHI',-1.58,.78,2.74],
  [-187.16,63.17,'PEEL',-1.41,3.21,2.96],[-183.56,70.35,'MANDELA',-1.94,.81,2.78]
];

// The square is not one rectangular grass decal. 59683578 and 59683579 are
// separate lawns. The raised border (166758982) sits *between* two walks.
const northGrass=[[-171.51,10.56],[-171.72,18.02],[-135.3,19.02],[-135.09,11.56]];
const southGrass=[[-172.72,28.91],[-174.22,77.1],[-127.89,78.78],[-125.07,78.76],[-122.76,77.28],[-121.62,75.97],[-121.34,74.85],[-121.21,71.77],[-119.88,30.35],[-120.76,30.32],[-130.13,29.99]];
const border=[[-172.72,28.91],[-130.13,29.99],[-130.08,27.19],[-172.53,26.07]];
const seats=[[-169.12,24.85,PI+.026],[-162.35,25.03,PI+.026],[-154.65,25.2,PI+.026],[-146.07,25.43,PI+.026],[-138.91,25.6,PI+.026],[-132.77,25.76,PI+.026],
  [-175.71,34.09,-1.54],[-175.98,46.11,-1.54],[-176.34,53.44,-1.54],[-176.54,65.06,-1.54],[-176.69,72.25,-1.54],
  [-185.68,26.1,-1.51],[-185.26,37.46,-1.51],[-185.71,51.83,-1.51],[-184.24,61.89,-1.51]];
const plinthWidth=i=>i===0?2.38:(i===7||i===9?1.49:i===5?1.68:1.91);
squareBlocks.push(border,...seats.map(f=>rect(f,0,0,2.1,.6)),...monuments.map(([x,z,,a],i)=>rect([x,z,a],0,0,plinthWidth(i),plinthWidth(i)*.89)));

// Low-poly cast bronze, built as individual lofts, rather than billboard
// figures. Each sculpture is posed in its own unit-height coordinate system.
function monument(w,signs,rand,index){
  const {at,face,box,stone,turn,beam,panel,shadow}=w;
  const [X,Z,,angle,height,H]=monuments[index],W=plinthWidth(index),D=W*.89;
  const churchill=index===0,fawcett=index===5,gandhi=index===7,mandela=index===9;
  const heavy=churchill?1.19:gandhi?.79:1;
  const pale=index===4||index===6||index===8,stoneColour=pale?0xd5cab4:churchill?0xb7a892:0x88857c;
  const top=height+.128;
  const bronze=[0x3f4c47,0x3d4742,0x414c46,0x343c39,0x394643,0x51594d,0x3e514b,0x464b40,0x3b4d45,0x594e41][index];
  const light=0x657065,rust=0x5a5b4a,deep=0x222d2a;
  function form(rows,c=bronze,n=9,fold=0){
    // y, radii, centre. Elliptical slices give bent limbs and hanging drapery.
    let last;
    for(let j=0;j<rows.length;j++){
      const [y,xr,zr,x=0,z=0]=rows[j];
      const ring=Array.from({length:n},(_,i)=>{
        const a=TAU*i/n,r=1+(i%2?fold:-fold)*(.85+.15*cos(j*.55));
        return [(x+sin(a)*xr*r)*H,top+y*H,(z+cos(a)*zr*r)*H];
      });
      if(last)for(let i=0;i<n;i++){
        const k=(i+1)%n;
        face('cast',fold&&i%2===0&&rand()<.31?0x34403a:c,[last[i],last[k],ring[k],ring[i]]);
      }
      last=ring;
    }
  }
  function oval(x,y,z,rx,ry,rz,c,n=7){
    form([[-1,.04],[-.65,.73],[.03,1],[.67,.81],[1,.02]].map(([u,r])=>[y+u*ry,r*rx,r*rz,x,z]),c,n);
  }
  const P=([x,y,z])=>[x*H,top+y*H,z*H];
  function rod(a,b,width,c){beam(P(a),P(b),width*H,c,'bronze');}
  function head(){
    const x=churchill?-.019:index===1?.014:0,z=churchill?.079:gandhi?.048:.023,r=churchill?1.14:gandhi?.91:1;
    const rows=[[.808,.042,.045,0,-.018],[.859,.042,.046,0,-.013],[.868,.036,.048,0,.006],[.885,.049,.057,0,.011],[.927,.056,.068,0,0],[.965,.052,.064,0,-.004],[.988,.039,.044,0,-.006],[.999,.009,.012,0,-.006]];
    form(rows.map(([y,u,v,h,k])=>[y,u*r,v*r,x+h,z+k]),bronze,12);
    for(let s of [-1,1]){
      oval(x+.055*r*s,.916,z,.009,.019,.012,rust,6);
      rod([x+.008*s,.938,z+.065*r],[x+.043*s,.935,z+.05*r],.011,light);
      rod([x+.008*s,.924,z+.064*r],[x+.036*s,.922,z+.054*r],.008,deep);
      if(gandhi){
        for(let j=0;j<8;j++){
          const pt=a=>[x+.025*s+.022*sin(a),.922+.018*cos(a),z+.062];
          rod(pt(TAU*j/8),pt(TAU*(j+1)/8),.0031,rust);
        }
      }
    }
    form([[.9,.005,.008,x,z+.069*r],[.91,.014,.018,x,z+.07*r],[.937,.006,.007,x,z+.057*r]],rust,6);
    rod([x-.016,.891,z+.068*r],[x+.015,.892,z+.068*r],.0058,deep);
    if(index===1||index===2||index===4){
      oval(x,.898,z+.063,.038,.009,.012,deep);
      if(index===2)form([[.834,.009,.013,x,z+.04],[.874,.042,.033,x,z+.035],[.894,.047,.03,x,z+.034]],rust,9,.1);
    }
    if(!gandhi&&!churchill){
      form([[.936,.057,.055,x,z-.016],[.969,.06,.069,x,z-.007],[.999,.041,.045,x,z-.012],[1.007,.003,.004,x,z-.019]],deep,10,.055);
      if(fawcett)oval(0,.946,z-.067,.045,.043,.05,deep);
      if(index===1||index===6)for(let s of [-1,1])oval(s*.054,.956,z-.027,.025,.047,.056,0x42514b,7);
    }
  }
  function arm(s,elbow,hand){
    const shoulder=[s*.115*heavy,.779,churchill?.026:0];
    const segment=(a,b,r,t)=>{
      const u=new T.Vector3(...P(a)),v=new T.Vector3(...P(b)),axis=v.clone().sub(u).normalize();
      const R=new T.Vector3(0,0,1);if(Math.abs(R.dot(axis))>.95)R.set(1,0,0);
      R.cross(axis).normalize();const S=axis.clone().cross(R);
      const ring=(p,d)=>Array.from({length:8},(_,j)=>p.clone().addScaledVector(R,H*d*cos(TAU*j/8)).addScaledVector(S,H*d*sin(TAU*j/8)).toArray());
      const A=ring(u,r),B=ring(v,t);
      for(let i=0;i<8;i++)face('bronze',i===0?rust:bronze,[A[i],A[(i+1)%8],B[(i+1)%8],B[i]]);
    };
    const r=churchill?.052:gandhi?.03:.041;
    segment(shoulder,elbow,r*1.16,r);segment(elbow,hand,r,r*.65);
    oval(...shoulder,r*1.03,r*1.16,r*1.07,bronze);
    oval(...elbow,r,r,r,bronze);oval(...hand,.028,mandela?.048:.034,.03,rust);
    oval(hand[0]-.018*s,hand[1]+.009,hand[2]+.013,.011,.017,.019,light,5);
  }
  at(X,Z,angle,()=>{
    shadow(0,0,W*2.46,D*2.73,.059);
    const low=height<1.2;
    stone(0,.129,0,W*1.26,.205,D*1.24,0x867e6e);
    stone(0,.264,0,W*1.12,.129,D*1.11,stoneColour);
    stone(0,(height+.26)/2,0,W*.84,height-.26,D*.84,stoneColour);
    if(!low){
      stone(0,.475,0,W,.32,D,stoneColour);
      stone(0,.75,0,W*.92,.15,D*.92,stoneColour);
      stone(0,height-.26,0,W*.94,.145,D*.94,stoneColour);
    }
    stone(0,height-.09,0,W,.185,D,stoneColour);
    box(0,height+.065,0,W*.792,.135,D*.78,bronze,'bronze');
    const labelY=low?height*.61:height*.635;
    box(0,labelY,D*.425,W*.712,.302,.055,deep,'bronze');
    panel('print',0xffffff,0,labelY,D*.425+.033,W*.69,.266,signs['name'+index]);
    if(pale)for(let s of [-1,1])at(s*W*.426,0,-s*PI/2,()=>{
      box(0,height*.55,0,D*.715,.812,.096,deep,'bronze');
      for(let j=0;j<6;j++){
        const y=height*.49+.021*j,x=(j-2.5)*D*.1;
        box(x,y,.061,.103,.23+j*.012,.053,bronze,'bronze');turn(x,.069,[[y+.14,.06],[y+.25,.042]],light,5,'bronze',0,false);
      }
    });
    for(const s of [-1,1]){
      const stride=churchill?.103:index===1?.145:index%2?.056:.069;
      const sx=(churchill?.098:gandhi?.048:.07)*s,sz=stride*s;
      form([[.006,.041,.086,sx,sz+.029],[.025,.043,.089,sx,sz+.029],[.047,.032,.055,sx,sz],[.084,.03,.031,sx,sz]],deep,8);
      form([[.053,.038,.039,sx,sz],[.16,.043,.047,sx*.96,sz*.82],[.263,.051,.056,sx*.92,sz*.66+.026],[.381,.056,.062,s*.064,sz*.35],[.539,.062,.077,s*.052,0]],bronze,8,.043);
    }
    const bottom=fawcett?.056:gandhi?.18:churchill?.194:index===1?.291:.38;
    if(churchill){
      // The greatcoat hangs from a raised collar; broad, stooped and leaning
      // forward over the walking stick, rather than an upright suit silhouette.
      form([[bottom,.19,.153,0,-.019],[.231,.187,.166,0,-.014],[.397,.16,.132,0,-.008],[.535,.149,.119,0,.002],[.693,.166,.127,0,.018],[.766,.179,.126,0,.023],[.808,.153,.108,0,.034],[.845,.112,.089,0,.042],[.881,.087,.065,0,.046]],bronze,24,.051);
      for(let side of [-1,1]){
        rod([side*.113,.83,.099],[side*.06,.796,.141],.031,rust);
        rod([side*.06,.796,.141],[0,.701,.149],.021,light);
        rod([side*.142,.532,.065],[side*.082,.496,.113],.015,rust);
        for(let i=0;i<3;i++){
          const u=side*(i*.035+.018);
          rod([u,.62,.131-.002*i],[u*1.33,.213,.146-.014*i],.008,0x485449);
        }
      }
      for(let j=0;j<4;j++)oval(.011,.49+j*.063,.129+.004*j,.009,.009,.008,rust,6);
    }else form([[bottom,.141,.107,0,-.018],[bottom+.039,.142,.112,0,-.021],[.441,.13,.1,0,-.018],[.538,.123,.092,0,-.005],[.626,.117,.086],[.738,.147,.096,0,.008],[.801,.134,.086,0,.017],[.842,.066,.061,0,.025]],bronze,18,.056);
    if(gandhi){
      form([[.46,.138,.09],[.608,.15,.102],[.706,.172,.106],[.779,.164,.082],[.824,.068,.074]],0x526459,14,.08);
      for(let i=0;i<3;i++)rod([-.109,.657+i*.025,.077],[.098,.78+i*.018,.071],.012,light);
    }else{
      for(let s of [-1,1]){
        face('bronze',rust,[P([0,.607,.1]),P([s*.093,.775,.091]),P([s*.055,.837,.063]),P([0,.794,.109])]);
        rod([s*.052,.836,.073],[s*.091,.774,.089],.012,light);
        rod([s*.091,.774,.089],[0,.631,.104],.013,rust);
      }
      for(let j=0;j<4;j++)oval(0,.451+j*.054,.099,.009,.008,.006,light,5);
    }
    if(churchill){
      arm(-1,[-.183,.62,.018],[-.129,.549,.1]);arm(1,[.19,.641,.116],[.178,.58,.246]);
      rod([.173,.006,.255],[.178,.593,.245],.014,deep);rod([.157,.59,.233],[.207,.59,.247],.022,bronze);
      for(let j=-1;j<=1;j++)rod([j*.038,.725,.118],[j*.06,.24,.116],.009,0x4a5950);
    }else if(fawcett){
      for(let s of [-1,1])arm(s,[.16*s,.662,.074],[.181*s,.771,.15]);
      box(0,top+.708*H,.168*H,.406*H,.151*H,.018*H,bronze,'bronze');
      panel('print',0xffffff,0,top+.708*H,.179*H,.404*H,.15*H,signs.banner);
    }else if(gandhi){
      arm(1,[.136,.608,.021],[-.041,.661,.118]);arm(-1,[-.143,.605,.042],[.074,.719,.112]);
    }else if(mandela){
      for(let s of [-1,1])arm(s,[.202*s,.673,.103],[.271*s,.756,.185]);
    }else{
      arm(-1,[-.168,.628,.016],[-.111,.479,.079]);
      if(index===1)arm(1,[.208,.797,.102],[.279,.925,.157]);
      else if(index===2||index===8)arm(1,[.156,.623,.072],[.121,.48,.114]);
      else arm(1,[.159,.608,.081],[.021,.666,.126]);
    }
    head();
  });
}

function gardenArt(rand){
  const a=atlas(1024),{draw}=a;
  // Small hand-painted bedding plants, viewed through the stems rather than
  // an opaque hedge texture. The last swatch is a top view of an entire drift.
  const petals=['#c73c40','#ea6454','#efbb5a','#eee1bf','#855b95','#a7374b','#df796d'];
  function bud(g,x,y,r,col){
    circle(g,x,y+r*.22,r*.87,'#452e35ad');
    for(let i=0;i<5;i++){
      const t=i*TAU/5;circle(g,x+.52*r*sin(t),y+.52*r*cos(t),r*.55,col);
      circle(g,x+.68*r*sin(t),y+.64*r*cos(t)-r*.17,r*.19,'#fff7d546');
    }
    circle(g,x,y,r*.32,'#fdc459');
  }
  for(let k=0;k<6;k++)draw(k,k%2*512,Math.floor(k/2)*256,512,256,(g,w,h)=>{
    for(let j=0;j<90;j++){
      const x=rand()*w,dx=rand()*40-20,y=(k===5?50:23)+rand()*160;
      stroke(g,[[x,h],[x+dx*.43,y+38],[x+dx,y]],'#4a642b',2.15);
      for(let i=0;i<6;i++){
        const Y=y+(h-y)*i/6;
        g.save();g.translate(x+dx*(1-i/6),Y);g.rotate(rand()*2.44-1.2);
        g.beginPath();g.ellipse(3,0,6+rand()*16,3+rand()*5,0,0,TAU);
        g.fillStyle=['#3d5b26','#68803b','#314d28','#859649','#477133','#a3a351'][rand()*6|0];g.fill();g.restore();
      }
    }
    if(k!==5)for(let j=0;j<42;j++)bud(g,14+rand()*(w-28),21+rand()*167,6+rand()*12,petals[k+(rand()>.61?1:0)]);
  });
  draw('drift',0,768,512,256,(g,w,h)=>{
    paint(g,'#384b25',0,0,w,h);
    for(let i=0;i<1300;i++)circle(g,rand()*w,rand()*h,1+rand()*10,['#677934','#5e722b','#263e1b','#739049'][i%4]);
    for(let i=0;i<136;i++)bud(g,rand()*w,rand()*h,3+rand()*8,petals[i%7]);
  });
  draw('hedge',512,768,512,256,(g,w,h)=>{
    paint(g,'#22371e',0,0,w,h);
    for(let i=0;i<3600;i++){
      const x=w*rand(),y=h*rand(),r=2.4+rand()*5;
      g.beginPath();g.ellipse(x,y,r*1.3,r*.65,rand()*PI,0,TAU);
      g.fillStyle=['#51652d','#425627','#2c4624','#34451f','#718b3f','#84964e'][i%6];g.fill();
      stroke(g,[[x-r*.65,y-.5],[x+r*.65,y+.5]],'#b8c6854b',.7);
    }
    paint(g,gradient(g,0,0,0,h,'#1e281100','#1a210931','#162109b9'),0,0,w,h);
  });
  return a;
}
function gardens(w,signs,plants,rand){
  const {at,box,beam,face,panel,stone,ground,turn,shadow,flush}=w;
  // Kerb outline from 256427111, clipped just inside the allocation. The path
  // surface sits above the director's existing paving and below the lawns.
  const edge=[[-184.37,80.23],[-187.1,79.5],[-189.61,78.23],[-190.82,77.57],[-193.49,75.17],[-194.94,71.35],[-194.98,19.62],[-194.33,15.24],[-189.5,11.3],[-188.2,10.19],[-184.21,10.03],[-127.37,11.05],[-125.43,11.48],[-123.78,12.22],[-121.93,13.43],[-120.03,15.21],[-117.51,18.57],[-116.59,20.64],[-116.06,22.46],[-116.04,27.63],[-116.09,35.02],[-117.26,73.02],[-117.49,76.17],[-118.49,78.32],[-120.5,80.58],[-122,80.97],[-158,80.95]];
  ground(edge,.028,'pave',0xb6ae9f);
  for(let pts of [northGrass,southGrass])ground(pts,.063,'grass',0xffffff,3.94);
  function trim(points,d,y,col,closed=true,m='stone'){
    for(let j=1;j<points.length+(closed?1:0);j++){
      const p=points[j-1],q=points[j%points.length];
      beam([p[0],y,p[1]],[q[0],y,q[1]],d,col,m,.028);
    }
  }
  for(let pts of [northGrass,southGrass]){
    trim(pts,.287,.043,0xdfd1b8);trim(pts,.093,.06,0x8a856f);
  }
  // Broad York stone bands on either side of the north walk and western terrace.
  for(const line of [
    [[-190.58,17],[-190.49,68.57],[-187.5,72.3],[-182.51,74.21]],
    [[-193.28,17],[-193.11,68.93],[-190.36,73.38],[-185.03,76.02]],
    [[-182.67,76.55],[-180.41,28.73]],
    [[-179.33,20.08],[-123.31,21.61]],
    [[-178.41,25.33],[-123.57,26.69]],
    [[-184.69,12.66],[-176.17,22.33]],
    [[-175.16,28.54],[-176.68,76.72]],
    [[-118.44,30.57],[-119.64,74.28],[-120.62,77.24],[-123.61,79.65],[-126.28,80.25],[-174.4,78.6]]
  ]){
    trim(line,.413,.035,0xb2a38b,false);trim(line,.086,.047,0x827868,false);
  }
  const gratings=[[-162.38,20.51],[-150.24,20.94],[-186.45,73.53],[-186.21,62.99],[-187.01,48.45],[-179.45,38.31],[-191.95,32.52],[-177.51,29.3],[-188.69,17.76],[-179.58,16.14],[-181.36,49.58],[-180.92,58.74],[-177.43,69.19],[-176.61,60.78],[-176.56,40.36],[-183.61,19.24],[-188.1,35.24]];
  for(let [x,z] of gratings){
    shadow(x,z,3.52,3.52,.078);
    turn(x,z,[[.028,.89],[.067,.89],[.071,.81]],0x484940,14,'bronze',0,false);
    turn(x,z,[[.026,.807],[.066,.808]],0x45392d,14,'matte');
    for(let j=0;j<12;j++){
      const a=TAU*j/12;
      beam([x+.39*cos(a),.071,z+.39*sin(a)],[x+.86*cos(a),.071,z+.86*sin(a)],.047,0x696760,'bronze',.019);
    }
  }
  // Wind-blown London plane leaves stay on the walks; the director supplies
  // the actual trees. Curl one edge off the ground to catch the low sun.
  for(const [x,z] of gratings)for(let i=0;i<19;i++){
    const a=rand()*TAU,r=.85+2.13*rand(),u=x+r*sin(a),v=z+r*cos(a);
    if(u< -193.7||v<12.4||v>76.3)continue;
    const len=.054+.091*rand(),y=.049+rand()*.005;
    const c=[0x887138,0xa08340,0x8f5c2f,0xbaa04a,0x715e39,0x6d682b][i%6];
    const tip=[u+len*cos(a),y+.014,v+len*sin(a)],stem=[u-len*.46*cos(a),y,v-len*.46*sin(a)];
    for(const side of [-1,1]){
      const p=[u-len*.57*side*sin(a),y+.009,v+len*.57*side*cos(a)];
      const q=[p[0]+len*.34*cos(a),y+.019,p[2]+len*.34*sin(a)];
      face('petal',c,[stem,p,q,tip]);
    }
  }
  // A thin broken fringe at the kerbstones, not a second carpet covering
  // ctx.grass. Both surveyed polygons wind clockwise in the drawing plane.
  for(const pts of [northGrass,southGrass])for(let i=0;i<pts.length;i++){
    const [x,z]=pts[i],q=pts[(i+1)%pts.length],dx=q[0]-x,dz=q[1]-z,L=hypot(dx,dz);
    for(let j=0;j<L*3.9;j++){
      const t=rand(),inset=.17+rand()**2*.55,u=x+dx*t+dz/L*inset,v=z+dz*t-dx/L*inset;
      for(let k=0;k<3;k++){
        const a=k*2.09+t*5,r=.008+rand()*.013;
        face('petal',[0x6d833a,0x50652f,0x8d9e55][k],[[u-sin(a)*r,.061,v-cos(a)*r],[u+sin(a)*r,.061,v+cos(a)*r],[u+cos(a)*.038,.077+rand()*.051,v-sin(a)*.038]]);
      }
    }
  }
  function bench(){
    const iron=0x25302e,oak=[0x905739,0xa86944,0x975c39,0xaa7046,0x915734];
    shadow(0,0,3.19,1.75,.081);
    for(let i=0;i<5;i++){
      box(0,.486-.016*sin(i*.85),.231-i*.104,2.19,.062,.094,oak[i]);
      if(i<4)box(0,.616+i*.109,-.25-i*.028,2.19,.092,.051,oak[3-i]);
    }
    for(let s of [-1,1]){
      const x=.84*s;
      for(let t of [-1,1]){
        beam([x,.03,.241*t],[x,.452,.14*t],.082,iron,'bronze');
        box(x,.068,.238*t,.139,.066,.158,iron,'bronze');
      }
      beam([x,.42,-.174],[x,1.029,-.406],.071,iron,'bronze');
      box(x,.415,.021,.072,.066,.593,iron,'bronze');
      beam([x,.43,.196],[x,.668,.217],.055,iron,'bronze');
      beam([x,.687,.22],[x,.706,-.289],.061,iron,'bronze');
      for(let y of [.61,.932])box(x,y,-.212-(y-.61)*.258,.033,.033,.021,0xc6ae85,'bronze');
    }
  }
  seats.forEach(f=>at(...f,bench));
  for(let i=0;i<monuments.length;i++)monument(w,signs,rand,i);
  at(-151.37,28.04,.0259,()=>{
    stone(0,.226,0,42.61,.39,2.82,0xb4a386);
    box(0,.442,0,42.64,.108,2.87,0xd9cdaf,'stone');
    box(0,.513,0,42.11,.072,2.39,0x524f36);
    for(let s of [-1,1]){
      box(0,.325,s*1.411,42.53,.031,.033,0x6c644e);
      for(let j=0;j<11;j++)shadow(-19+j*3.78,s*1.43,6.83,1.33,.066);
    }
    for(let j=0;j<14;j++){
      let x=-21+j*3;
      face('flora',0xe9ece0,[[x,.643,1.17],[x+3,.643,1.17],[x+3,.643,-1.17],[x,.643,-1.17]],plants.drift);
    }
    // Low clipped box behind the flowers, then individual, crossing drifts.
    box(0,.736,0,42.01,.5,.86,0x47542b);
    for(let j=0;j<28;j++){
      const x=-21+j*1.5;
      for(let s of [-1,1])panel('flora',0xffffff,x+.75,.756,.436*s,1.506,.494,plants.hedge);
      face('flora',0xffffff,[[x,.993,.44],[x+1.5,.993,.44],[x+1.5,.993,-.44],[x,.993,-.44]],plants.hedge);
    }
    for(let s of [-1,1])at(s*21.01,0,-s*PI/2,()=>panel('flora',0xffffff,0,.756,.012,.868,.495,plants.hedge));
    for(let i=0;i<72;i++)for(let j=-2;j<=2;j++){
      const x=-20.73+i*.584+rand()*.13,z=j*.433+rand()*.12,h=.38+.16*rand()+(!j?.25:0);
      const k=!j?5:(i%12<4?0:i%12<8?2:4)+(rand()>.78?1:0);
      at(x,z,rand()*.62-.31,()=>{
        panel('flora',0xffffff,0,.51+h/2,0,1.08,h,plants[k]);
        at(0,0,PI/2,()=>panel('flora',0xffffff,0,.51+h/2,0,.86,h*.99,plants[k]));
      });
    }
    for(let j=0;j<420;j++){
      const x=rand()*41.48-20.74,z=(rand()>.5?-1:1)*(.51+.61*rand());
      const y=.729+rand()*.184,r=.031+rand()*.042;
      turn(x,z,[[y-r*1.17,r*.49],[y,r],[y+r*.63,r*.69]], [0x941f32,0xd97a42,0xecc061,0xf0dca3,0xa14d71][rand()*5|0],4,'petal',0,false);
    }
  });
  flush('Parliament Square Garden');
}

export function buildSquare(scene,ctx) {
  const rand=randomStream(76019),signs=streetArt(rand),windows=offices(rand);
  const standard=options=>new LitSurface({vertexColors:true,...options});
  const paper=(map,glow=0)=>standard({map,alphaTest:.46,roughness:.59,emissive:0xffffff,emissiveMap:map,emissiveIntensity:glow});
  const g=canvas(128);const falloff=g.createRadialGradient(64,64,1,64,64,64);
  falloff.addColorStop(0,'#161119be');falloff.addColorStop(.5,'#1a191e63');falloff.addColorStop(1,'#1a191e00');paint(g,falloff,0,0,128,128);
  const glow=canvas(128),radial=glow.createRadialGradient(64,64,1,64,64,64);
  radial.addColorStop(0,'#ffe8b096');radial.addColorStop(.48,'#ffc88a4d');radial.addColorStop(1,'#edb57900');
  paint(glow,radial,0,0,128,128);
  const mats={
    stone:standard({map:masonry(rand),roughness:.82}),matte:standard({roughness:.71}),
    bronze:standard({roughness:.42,metalness:.26}),lead:standard({roughness:.53,metalness:.19}),
    cast:standard({roughness:.49,metalness:.35}),
    pool:new T.MeshBasicMaterial({map:texture(glow),transparent:true,depthWrite:false,opacity:0,blending:T.AdditiveBlending}),
    print:paper(signs.map),sign:paper(signs.map,.39),office:paper(windows.map,.09),litOffice:paper(windows.map,.17),
    lamp:standard({emissive:0xffdb91,emissiveIntensity:1.25}),
    grass:ctx.grass,pave:standard({map:masonry(rand,true),roughness:.67}),
    shade:new T.MeshBasicMaterial({map:texture(g),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  };
  const build=workshop(scene,mats);
  portcullis(build,signs.regions,windows.regions,rand);
  const church=ecclesiasticalArt(rand);
  mats.tracery=paper(church.map,.038);
  mats.office.roughness=.32;mats.litOffice.roughness=.37;
  // Keep architectural uplighting separate from the piers, paving & monuments.
  const streetStone=mats.stone,abbeyStone=streetStone.clone();
  abbeyStone.emissiveMap=abbeyStone.map;abbeyStone.emissive.setHex(0xffb97a);
  abbeyStone.emissiveIntensity=0;mats.stone=abbeyStone;
  westminster(build,church.regions);
  stMargaret(build,church.regions);
  mats.stone=streetStone;
  const plants=gardenArt(rand);
  mats.flora=new LitMatte({map:plants.map,alphaTest:.52,side:T.DoubleSide,vertexColors:true});
  mats.petal=new LitMatte({vertexColors:true,side:T.DoubleSide});
  gardens(build,signs.regions,plants.regions,rand);
  return function update({night=0}) {
    mats.sign.emissiveIntensity=.28+.51*night;
    mats.litOffice.emissiveIntensity=.15+.48*night;
    mats.office.emissiveIntensity=.09-.072*night;
    mats.lamp.emissiveIntensity=1.15+1.15*night;
    mats.pool.opacity=.054+.218*night;
    mats.tracery.emissiveIntensity=.038+.103*night;
    abbeyStone.emissiveIntensity=.124*night;
  };
}
