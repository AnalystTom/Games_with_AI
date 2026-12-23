import * as T from 'three';
import {LitSurface} from './pbr.mjs';

// Bridge Street, street level. Locations selected from work/geo.json
// (© OpenStreetMap contributors, ODbL). Kerb offsets, street infill and all
// model details, transport graphics and travel posters are interpretations.
const PI = Math.PI, TAU = PI*2, {sin,cos,hypot,abs} = Math;
const sides = [-1,1];
const enamel = [.32,.24], brass = [.3,.56], iron = [.46,.39], paper = [.77,0],
  opal = [.27,.06,1.46], print = [.43,.05,.92], milk = [.22,.12,2.8];
const red = 0xd40d1c, vermilion = 0xe31d28, oxblood = 0x820f19,
  black = 0x191f23, coal = 0x0b1015, grey = 0x364049, gold = 0xe5b85f,
  alloy = 0xadb4b2, cream = 0xfff3d8, white = 0xffffff;

// One sRGB paint sheet for every solid. Leave gutters round the artwork.
const phone=[32,8,944,140], crest=[992,8,266,168], tariff=[1280,8,318,450],
  map=[1616,8,412,660], west=[8,192,608,950], east=[632,192,608,950],
  route=[1250,480,344,498], collection=[1376,1000,448,886], wait=[1840,1000,192,286],
  pull=[1850,1330,148,78], pane=[1616,687,409,295], wear=[8,1712,1112,320],
  stopDisc=i=>[[1096,1160,256,256],[1096,1434,256,256],[1139,1712,212,212]][i],
  flag=i=>[8+360*i,1160,344,526], led=[1840,1450,192,192];
function paintSheet(){
  const c=document.createElement('canvas');c.width=c.height=2048;
  const g=c.getContext('2d'), ink='#112643', ivory='#fff3d9', ruby='#cd1023', snow='#fffef3';
  let seed=57293;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
  function circle(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
  function path(points,col,w=0){
    g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
    if(w){g.strokeStyle=col;g.lineWidth=w;g.stroke()}else{g.fillStyle=col;g.fill()}
  }
  function text(s,x,y,size,col,max=2000,font='bold Arial'){
    g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';
    const [weight,...family]=font.split(' ');g.font=`${weight} ${size}px ${family.join(' ')}`;
    g.fillText(s,x,y,max);
  }
  function tile([x,y,w,h],bg,draw){
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
    if(bg)rect(0,0,w,h,bg);draw(w,h);g.restore();
  }
  function crown(x,y,s,col){
    g.save();g.translate(x,y);g.scale(s,s);
    rect(-86,50,172,10,col);rect(-82,65,164,7,col);
    path([[-84,44],[-105,-7],[-63,15],[-48,-15],[-22,14],[0,-22],[22,14],[48,-15],[63,15],[105,-7],[84,44]],col);
    for(const d of sides){
      path([[102*d,1],[109*d,-16],[105*d,-31],[92*d,-42],[70*d,-44],[0,-28]],col,9);
      path([[54*d,4],[56*d,-18],[47*d,-34],[31*d,-43],[0,-34]],col,7);
      for(let i=0;i<7;i++)circle(d*(17+i*12),-38-i*2,3.3,col);
    }
    rect(-5,-74,10,66,col);rect(-16,-66,32,8,col);circle(0,-39,11,col);
    g.restore();
  }
  rect(0,0,24,24,snow);rect(0,0,23,23,'#ffffff');
  tile(phone,ivory,()=>{
    for(let i=0;i<9;i++)text('TELEPHONE'[i],70+i*101,77,119,'#191519',99,'normal Times New Roman');
  });
  tile(crest,null,()=>{crown(134,86,1.04,'#601412');crown(133,82,1.02,'#ffcf66')});
  tile(tariff,ivory,(w,h)=>{
    rect(0,0,w,80,'#174376');text('Payphone',w/2,44,53,snow,w-20);
    text('Lift handset and dial',w/2,117,27,ink,w-21);
    for(let i=0;i<11;i++){rect(22,159+i*13,242+rand()*41,4,'#687083')}
    rect(0,h-106,w,106,ruby);text('999   /   112',w/2,h-70,42,snow);text('EMERGENCY CALLS FREE',w/2,h-26,21,snow,w-20);
  });
  tile(pull,ink,()=>text('PULL',74,43,47,snow,135));
  // Two original screen-print style travel adverts, backlit at dusk.
  for(const right of [false,true])tile(right?east:west,right?'#146677':'#273854',(w,h)=>{
    const primary=right?'#fa8658':'#ffd18c', dark=right?'#102d42':'#161f36';
    const sky=g.createLinearGradient(0,160,0,730);
    sky.addColorStop(0,right?'#146677':'#273854');sky.addColorStop(1,right?'#8cc5b1':'#e37662');rect(0,158,w,590,sky);
    circle(right?257:380,430,180,primary);
    for(let j=0;j<15;j++)rect(rand()*w,193+rand()*315,140*rand(),1+rand()*5,'#fff8e04a');
    for(let j=0;j<92;j++){
      const y=566+rand()*90;rect(j*7,y,12,690-y,'#294459');
      if(j%4===0)rect(j*7,y-18,3,20,'#294459');
    }
    if(right){
      const X=322,Y=419,R=212;
      for(let i=0;i<32;i++){
        const a=i*TAU/32,dx=cos(a),dy=sin(a);
        path([[X,Y],[X+dx*R,Y+dy*R]],ivory,1.5);
        circle(X+dx*(R+9),Y+dy*(R+9),8,ivory);
      }
      g.beginPath();g.arc(X,Y,R,0,TAU);g.lineWidth=9;g.strokeStyle=ivory;g.stroke();
      path([[206,689],[X,Y],[374,689]],dark,16);circle(X,Y,15,ivory);
    }else{
      rect(132,381,126,310,dark);rect(122,358,146,151,dark);
      path([[116,351],[156,282],[173,240],[195,155],[217,240],[234,282],[274,351]],dark);
      rect(192,131,6,50,dark);rect(126,288,6,90,dark);rect(257,288,6,90,dark);
      for(let i=0;i<6;i++)rect(140+20*i,523,9,126,'#ee9867');
      rect(118,352,154,6,primary);circle(195,431,58,primary);circle(195,431,49,ivory);
      for(let i=0;i<12;i++){const a=i*TAU/12;circle(195+cos(a)*44,431+sin(a)*44,3,dark)}
      path([[174,411],[195,431],[225,415]],dark,7);
      for(let i=0;i<4;i++)path([[354+50*i,292-13*i],[366+50*i,300-13*i],[380+50*i,289-13*i]],dark,3);
    }
    rect(0,653,w,310,dark);
    for(let j=0;j<160;j++)rect(rand()*w,684+rand()*102,rand()*91,rand()*4,j%3?'#507289':primary);
    rect(0,638,w,32,dark);for(let j=0;j<5;j++){circle(64+j*129,707,51,dark);rect(46+j*129,676,44,70,dark)}
    text('L  O  N  D  O  N     •     S  E  1',w/2,66,25,ivory,w-94);
    text(right?'SOUTH BANK':'WESTMINSTER',w/2,846,78,ivory,w-48,'bold Georgia');
    text(right?'A  T U R N  A B O V E  T H E  T H A M E S':'T H E   C I T Y   K E E P S   T I M E',w/2,908,20,primary,w-56);
    for(let j=0;j<8000;j++)rect(rand()*w,rand()*h,rand()*3,rand()*3,'#fff3cb13');
    for(const x of [10,w-13])rect(x,10,3,h-20,ivory);for(const y of [10,h-13])rect(10,y,w-20,3,ivory);
  });
  tile(map,'#f2f1e9',(w,h)=>{
    rect(0,0,w,72,ruby);text('Buses from here',206,40,42,snow,380);
    path([[0,280],[125,280],[175,330],[175,443],[317,443],[412,397]],'#9ecfe4',36);
    for(let i=0;i<6;i++){
      const x=38+i*63,y=135+52*i;
      path([[x,508],[x,y],[x+43,y-43],[410,y-43]],['#467463',ruby,ink,'#d26431','#91628a','#1b6baa'][i],7);
      for(let j=0;j<6-i;j++){circle(x,y+60*j,7,ink);circle(x,y+60*j,4,snow)}
    }
    for(let j=0;j<6;j++)for(let i=0;i<9;i++)rect(21+j*65,536+i*12,55,4,i?'#7c8692':ruby);
  });
  tile(route,snow,(w,h)=>{
    rect(0,0,w,72,ruby);text('Timetable',w/2,40,46,snow);
    for(let i=0;i<4;i++){
      const y=98+i*101;rect(14,y,69,44,ink);text(['12','148','159','453'][i],49,y+23,31,snow);
      for(let j=0;j<6;j++)rect(97,y+13*j,197+rand()*38,5,j?'#818893':ink);
    }
  });
  ['Westminster Station','Westminster Bridge','County Hall'].forEach((title,i)=>tile(flag(i),snow,(w,h)=>{
    circle(172,121,102,ruby);circle(172,121,68,snow);rect(32,96,280,55,ruby);text('BUS STOP',172,126,43,snow,248);
    rect(0,244,w,90,ruby);text(title,172,276,37,snow,321);text(['Parliament Square','County Hall','Lambeth'][i],172,315,23,snow);
    text('towards',172,359,22,ink);text(i===1?'Central London':'Waterloo',172,392,28,ink,310);
    ['12','148','159','453'].forEach((n,k)=>{rect(9+k*82,434,77,61,ink);text(n,47+k*82,468,36,snow,67)});
  }));
  ['A','D','F'].forEach((letter,i)=>tile(stopDisc(i),null,w=>{
    circle(w/2,w/2,w*.49,snow);circle(w/2,w/2,w*.465,ruby);text(letter,w/2,w*.53,w*.69,snow);
  }));
  tile(pane,'#968678',(w,h)=>{
    // Diffuse glow of the mantle through the old frosted panels. A dark
    // feather along each edge reads as grime trapped in the glazing bead.
    for(let r=233;r>0;r-=3)circle(w*.5,h*.53,r,'#fff0cf09');
    for(let i=0;i<16;i++){
      const tint='#3928190b';
      rect(0,0,w,i*1.9,tint);rect(0,h-i*1.9,w,i*1.9,tint);
      rect(0,0,i*1.8,h,tint);rect(w-i*1.8,0,i*1.8,h,tint);
    }
    for(let i=0;i<1450;i++)rect(rand()*w,rand()*h,rand()*3,rand()*3,'#271f211a');
  });
  tile(collection,null,(w,h)=>{
    rect(29,9,390,89,'#a21120');text('ROYAL MAIL',224,56,56,'#ffe593',362,'bold Georgia');
    rect(30,144,388,349,'#3c2521');rect(42,156,364,325,snow);
    text('Last collection',224,199,42,ink,336);text('Monday to Friday',224,259,29,ink);text('6.30 pm',224,304,40,ink);
    rect(58,341,330,3,ink);text('Saturday    12 noon',224,386,30,ink,326);text('WESTMINSTER      SW1',224,447,23,ink,318);
    crown(224,615,1.16,'#ffcf78');text('E  II  R',224,792,116,'#ffcd75',405,'bold Georgia');
  });
  tile(wait,'#161a1b',()=>{
    text('PUSH BUTTON',96,28,22,snow,164);text('WAIT',96,100,55,'#ffca62',166);circle(96,201,52,'#e9e1ca');circle(96,201,44,'#343d41');
  });
  tile(led,'#e2e2e2',()=>{for(let i=0;i<19;i++)for(let j=0;j<19;j++)circle(i*11,j*11,4,'#ffffff')});
  tile(wear,'#fcfbf9',(w,h)=>{
    for(let j=0;j<5600;j++)rect(rand()*w,rand()*h,1+rand()*2,rand()**6*73+1,j%3?'#4e332207':'#fff8df18');
    for(let j=0;j<6800;j++)rect(rand()*w,h-rand()**3*h,rand()**3*6+1,rand()*4,'#39282018');
  });
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

// Model in metres, looking out along +Z. Bake all trims and accessories
// into one indexed prototype per object, with a second stream for glass.
function model(build){
  const stream=()=>({p:[],n:[],uv:[],c:[],finish:[],idx:[]});
  const body=stream(), windows=stream(), color=new T.Color();
  let C=1,S=0;
  const face=a=>{C=cos(a);S=sin(a)};
  function quad(a,b,c,d,tint,finish=enamel,tile,normal){
    const m=finish===null?windows:body;
    // Zero derivatives at the plain paint sample. Only upright glazing
    // gets a full raindrop sheet (not each strip of the curved canopy).
    const plain=m===windows&&d[1]-a[1]>1?[0,0,2048,2048]:[11,11,0,0];
    const k=m.p.length/3, [x,y,w,h]=tile||plain;
    const [i,j,l]=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], [u,v,f]=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
    const X=j*f-l*v,Y=l*u-i*f,Z=i*v-j*u,r=hypot(X,Y,Z)||1;
    color.setHex(tint);
    for(const [o,p] of [a,b,c,d].entries()){
      const [nx,ny,nz]=normal?normal[o]:[X/r,Y/r,Z/r];
      m.p.push(C*p[0]+S*p[2],p[1],C*p[2]-S*p[0]);m.n.push(C*nx+S*nz,ny,C*nz-S*nx);
      const shade=p[3]??1;m.c.push(color.r*shade,color.g*shade,color.b*shade);
      if(m===body)m.finish.push(finish[0],finish[1],finish[2]||0,finish[3]||0);
    }
    m.uv.push(x/2048,1-(y+h)/2048,(x+w)/2048,1-(y+h)/2048,(x+w)/2048,1-y/2048,x/2048,1-y/2048);
    m.idx.push(k,k+1,k+2,k,k+2,k+3);
  }
  function panel(x,y,z,w,h,tint,finish,tile){
    quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],tint,finish,tile);
  }
  function box(x,y,z,w,h,d,tint,finish,tile){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,B=z-d/2,F=z+d/2;
    const f=[l,b,F,.86],g=[r,b,F,.86],j=[r,t,F],k=[l,t,F],a=[l,b,B,.86],e=[r,b,B,.86],q=[r,t,B],p=[l,t,B];
    quad(f,g,j,k,tint,finish,tile);quad(e,a,p,q,tint,finish,tile);
    quad(a,f,k,p,tint,finish,tile);quad(g,e,q,j,tint,finish,tile);
    quad(k,j,q,p,tint,finish);quad(a,e,g,f,tint,finish);
  }
  // Profile entries: y, radius, optional colour/finish of following band.
  function turn(x,z,rings,tint,finish=iron,n=12,faceted=false,art){
    for(let j=1;j<rings.length;j++){
      const [y,r,col=tint,mat=finish]=rings[j-1], [Y,R]=rings[j],dy=Y-y,dr=r-R,L=hypot(dy,dr);
      const norm=a=>[sin(a)*dy/L,dr/L,cos(a)*dy/L];
      const p=(a,y,r)=>[x+sin(a)*r,y,z+cos(a)*r];
      for(let k=0;k<n;k++){
        const a=(k-.5)*TAU/n,b=(k+.5)*TAU/n;
        quad(p(a,y,r),p(b,y,r),p(b,Y,R),p(a,Y,R),col,mat,art,faceted?undefined:[norm(a),norm(b),norm(b),norm(a)]);
      }
    }
  }
  // Thin tubular ironwork. Cross section in the local XY plane's normal
  // and the binormal, also works for tilted brackets and curved handles.
  function bar(a,b,r,tint,finish=iron,n=6){
    const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
    const U=new T.Vector3().crossVectors(axis,abs(axis.z)<.95?new T.Vector3(0,0,1):new T.Vector3(0,1,0)).normalize();
    const V=new T.Vector3().crossVectors(axis,U);
    const N=i=>U.clone().multiplyScalar(cos(i*TAU/n)).addScaledVector(V,sin(i*TAU/n)).toArray();
    const p=(a,u)=>a.map((x,k)=>x+r*u[k]);
    for(let i=0;i<n;i++){
      const u=N(i),v=N(i+1);quad(p(a,u),p(a,v),p(b,v),p(b,u),tint,finish,undefined,[u,v,v,u]);
    }
  }
  // Carry the section continuously round the bend rather than leaving
  // little open wedges between adjacent lengths of cast or bent metal.
  function strip(points,r,tint,finish=iron,n=6){
    const path=points.map(p=>new T.Vector3(...p));
    let last,up;
    for(let i=0;i<path.length;i++){
      const axis=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize();
      if(!up)up=abs(axis.z)<.95?new T.Vector3(0,0,1):new T.Vector3(0,1,0);
      const side=new T.Vector3().crossVectors(up,axis).normalize();
      up=new T.Vector3().crossVectors(axis,side);
      const ring=Array.from({length:n},(_,j)=>{
        const dir=side.clone().multiplyScalar(cos(TAU*j/n)).addScaledVector(up,sin(TAU*j/n));
        return {p:path[i].clone().addScaledVector(dir,r).toArray(),normal:dir.toArray()};
      });
      if(last)for(let j=0;j<n;j++){
        const k=(j+1)%n,span=[last[j],last[k],ring[k],ring[j]];
        quad(...span.map(v=>v.p),tint,finish,undefined,span.map(v=>v.normal));
      }
      last=ring;
    }
  }
  build({quad,panel,box,face,turn,bar,strip});
  return [body,windows].map(m=>{
    if(!m.idx.length)return null;
    const g=new T.BufferGeometry();g.setIndex(m.idx);
    for(const [key,data,size] of [['position',m.p,3],['normal',m.n,3],['color',m.c,3],['uv',m.uv,2],['finish',m.finish,4]])
      if(data.length)g.setAttribute(key,new T.Float32BufferAttribute(data,size));
    g.computeBoundingSphere();return g;
  });
}

function kiosk({face,box,quad,panel,bar,strip}){
  const band=(y,w,h,c)=>box(0,y,0,w,h,w,c,enamel,wear);
  band(.043,.946,.094,coal);band(.101,.925,.052,oxblood);band(.15,.91,.06,red);
  band(2.045,.926,.073,oxblood);band(2.085,.967,.042,vermilion);
  band(2.173,.916,.143,red);band(2.257,.96,.045,red);band(2.286,.98,.022,vermilion);
  box(0,2.001,0,.755,.035,.755,0xe2d8bd,paper);
  box(0,1.973,0,.43,.037,.188,cream,milk);
  // Shallow double curvature carried across the four arched fasciae.
  const dome=(u,v)=>[u*.48,2.557-.131*(u*u+v*v),v*.48];
  const normal=(u,v)=>new T.Vector3(.546*u,1,.546*v).normalize().toArray();
  for(let i=0;i<12;i++)for(let j=0;j<12;j++){
    const a=i/6-1,b=j/6-1,A=a+1/6,B=b+1/6;
    quad(dome(a,B),dome(A,B),dome(A,b),dome(a,b),red,enamel,undefined,[normal(a,B),normal(A,B),normal(A,b),normal(a,b)]);
  }
  for(let i=0;i<4;i++){
    face(i*PI/2);
    for(let j=0;j<12;j++){
      const a=j/6-1,b=a+1/6;
      quad([a*.48,2.295,.48,.7],[b*.48,2.295,.48,.7],dome(b,1),dome(a,1),red,enamel);
      bar(dome(a,1),dome(b,1),.009,vermilion,enamel,5);
    }
    panel(0,2.36,.482,.202,.121,white,[.28,.32,.19],crest);
    box(0,2.172,.46,.805,.147,.008,oxblood);
    panel(0,2.172,.466,.763,.115,white,opal,phone);
    for(const s of sides){
      box(0,2.172+s*.068,.471,.807,.016,.02,vermilion);
      box(s*.397,2.172,.471,.016,.14,.02,red);
    }
    box(.408,1.093,.408,.108,1.862,.108,red,enamel,wear);
    box(.449,1.094,.449,.036,1.856,.036,vermilion);
    box(.409,.225,.409,.119,.129,.119,oxblood);
    box(.409,.303,.409,.122,.028,.122,red);
    if(i===2){
      box(0,1.085,.406,.714,1.878,.086,red,enamel,wear);
      for(const d of sides)box(d*.315,1.084,.456,.018,1.739,.017,vermilion);
      for(const y of [.227,1.945])box(0,y,.456,.65,.02,.017,vermilion);
      for(let k=-5;k<=5;k++)box(k*.046,1.873,.455,.029,.064,.007,oxblood);
      continue;
    }
    const outside=i===0?.454:.435;
    // K6 lights: eight rows, broad centre and narrow margins, not a K2 grid.
    panel(0,1.134,outside-.024,.675,1.64,0xabc8d1,null);
    box(0,.245,outside-.024,.71,.176,.055,red,enamel,wear);
    for(const s of sides){
      box(s*.329,1.1,outside-.018,.052,1.85,.054,red,enamel,wear);
      box(s*.216,1.134,outside-.018,.021,1.65,.039,red);
      box(s*.301,1.134,outside+.005,.009,1.65,.009,vermilion);
    }
    for(let k=0;k<=8;k++){
      const y=.328+k*.2015;
      box(0,y,outside-.017,.634,k%8?.022:.049,.046,red);
      box(0,y+.011,outside+.005,.618,.005,.006,vermilion);
    }
    box(0,1.982,outside-.02,.714,.065,.059,red,enamel,wear);
    box(0,.177,outside+.006,.717,.026,.024,vermilion);
    if(!i){
      for(const y of [.45,1.08,1.75])box(-.355,y,.469,.018,.083,.025,0x9d5a32,brass);
      panel(.329,1.262,.466,.055,.03,white,paper,pull);
      box(.329,1.067,.466,.046,.254,.01,gold,brass);
      strip([[.329,.972,.47],[.329,.989,.52],[.329,1.149,.52],[.329,1.166,.47]],.014,0xffdf91,brass,9);
    }
  }
  // Actual interior, visible through both the side windows and the door.
  face(0);box(0,1.101,-.358,.693,1.77,.022,0x734234,paper,wear);
  box(0,.899,-.212,.69,.045,.314,0x382622,iron);box(0,.9,-.052,.69,.018,.013,gold,brass);
  box(.049,1.322,-.269,.359,.473,.164,black);box(.05,1.32,-.18,.312,.408,.024,alloy,iron);
  box(.049,1.439,-.162,.225,.09,.017,coal);box(.044,1.451,-.152,.152,.032,.004,0x9aba98,print);
  for(let i=0;i<3;i++)for(let j=0;j<4;j++)box(.028+(i-1)*.044,1.325-j*.045,-.153,.033,.032,.027,grey);
  box(.166,1.287,-.159,.027,.126,.018,black);box(.166,1.305,-.143,.008,.076,.017,gold,brass);
  const receiver=[[-.156,1.196,-.164],[-.207,1.208,-.134],[-.225,1.278,-.132],[-.225,1.421,-.132],[-.197,1.483,-.132],[-.15,1.497,-.164]];
  strip(receiver,.032,coal,enamel,9);
  for(const j of [0,5])bar(receiver[j],[-.155,receiver[j][1],-.219],.049,black,enamel,10);
  const cord=Array.from({length:26},(_,j)=>[-.21+.29*j/25,1.19-.065*j/25-.18*sin(j*PI/25),-.159+.006*(j%2)]);
  strip(cord,.006,coal,iron,4);
  panel(.039,1.768,-.343,.246,.353,white,[.65,0,.24],tariff);
}

function pillarBox({turn,box,quad}){
  turn(0,0,[[0,.247],[.042,.247],[.064,.23],[.212,.23],[.237,.238],[.26,.238],[.274,.221]],black,enamel,24);
  turn(0,0,[[.274,.221],[1.12,.221,oxblood],[1.14,.234],[1.166,.234],[1.172,.268],[1.19,.281,vermilion],[1.222,.281],[1.245,.253],[1.255,.178],[1.273,.09],[1.275,0]],red,enamel,24);
  const edge=(t,y,r)=>[sin(t)*r,y,cos(t)*r];
  function wrap(a,b,y,Y,r,tint,art){
    for(let i=0;i<10;i++){
      const p=a+(b-a)*i/10,q=p+(b-a)/10;
      quad(edge(p,y,r),edge(q,y,r),edge(q,Y,r),edge(p,Y,r),tint,enamel,art&&[art[0]+i*art[2]/10,art[1],art[2]/10,art[3]]);
    }
  }
  wrap(-.885,.885,.31,1.077,.224,oxblood);wrap(-.851,.851,.324,1.067,.228,red);
  wrap(-.66,.66,.356,.934,.231,white,collection);
  // Recessed aperture, with the lip following the cylinder rather than a
  // square shelf projecting past the sides. Fold the rim under the hood.
  wrap(-.675,.675,.949,1.051,.231,oxblood);
  wrap(-.636,.636,.96,1.027,.233,coal);
  wrap(-.704,.704,1.017,1.042,.254,vermilion);
  for(let j=0;j<12;j++){
    const a=(j-6)*.704/6,b=a+.704/6;
    quad(edge(a,1.042,.254),edge(b,1.042,.254),edge(b,1.057,.225),edge(a,1.057,.225),red);
    quad(edge(b,1.017,.254),edge(a,1.017,.254),edge(a,1.021,.226),edge(b,1.021,.226),oxblood);
  }
  for(const y of [.418,.864])turn(-.177,.136,[[y-.049,.018],[y+.049,.018],[y+.05,0]],oxblood,iron,8);
  box(.159,.642,.169,.023,.052,.021,gold,brass);box(.159,.641,.181,.006,.024,.006,coal);
}

function stopSign(index){return ({turn,box,face,panel})=>{
  turn(0,0,[[0,.084],[.045,.084],[.083,.065],[.265,.065],[.304,.049,alloy],[2.185,.046],[2.227,.046,red],[3.332,.042],[3.362,0]],black,iron);
  box(0,2.704,0,.614,.925,.096,grey,iron);
  box(0,1.48,0,.348,.518,.125,black);
  for(const a of [0,PI]){
    face(a);panel(0,2.705,.05,.598,.908,white,[.5,.04,.17],flag(index));
    panel(0,1.48,.064,.316,.482,white,paper,route);
    panel(0,3.381,.053,.389,.389,white,enamel,stopDisc(index));
  }
};}
function shelter({face,box,panel,bar,quad,turn}){
  // Bent laminated rain canopy. Glass panels are deliberately open at foot
  // level with a small stainless bottom rail and two rows of visibility dots.
  const tint=0x90b3be, arch=z=>2.405-.178*z*z;
  for(let j=0;j<10;j++){
    const z=-.8+j*.16,Z=z+.16;
    quad([-2.04,arch(Z),Z],[2.04,arch(Z),Z],[2.04,arch(z),z],[-2.04,arch(z),z],tint,null);
    for(const x of [-2.01,-.68,.68,2.01]){
      bar([x,arch(z),z],[x,arch(Z),Z],.028,alloy,iron,5);
      if(abs(x)>2)bar([x,arch(z)+.017,z],[x,arch(Z)+.017,Z],.038,red,enamel,6);
    }
  }
  for(const z of [-.8,.8]){
    box(0,2.275,z,4.17,.128,.097,red);box(0,2.213,z,4.18,.022,.102,oxblood);
    box(0,2.334,z,4.18,.018,.108,vermilion);
  }
  for(const x of [-1.93,-.64,.64,1.93]){
    box(x,1.142,-.58,.078,2.285,.093,alloy,iron);box(x,.085,-.58,.115,.17,.125,grey,iron);
    box(x,2.231,0,.061,.068,1.53,alloy,iron);
    bar([x,1.891,-.58],[x,2.239,.182],.024,grey);
  }
  for(const x of [-1.282,0,1.282]){
    panel(x,1.216,-.57,1.225,2.044,tint,null);
    for(const y of [1.032,1.482])for(let i=-6;i<=6;i++)box(x+i*.09,y,-.57,.034,.022,.01,cream);
  }
  for(const y of [.184,2.226])box(0,y,-.57,3.92,.048,.055,grey,iron);
  box(0,2.265,.115,3.29,.088,.136,grey,iron);box(0,2.212,.115,3.23,.029,.112,cream,milk);
  box(1.281,1.454,-.516,.654,1.047,.062,grey,iron);panel(1.281,1.454,-.482,.605,.97,white,print,map);
  // Seat, folded front edge and two brushed metal cantilevers.
  box(-.477,.517,-.305,2.202,.064,.361,red);box(-.477,.485,-.136,2.21,.082,.05,vermilion);
  for(const x of [-1.329,.351]){
    box(x,.257,-.341,.086,.514,.086,grey);box(x,.027,-.341,.164,.054,.166,black);
    bar([x,.269,-.345],[x,.504,-.16],.034,alloy);
  }
  // Advertising lightbox, different prints inside and out.
  face(PI/2);box(0,1.228,1.91,1.261,1.942,.137,black,enamel);
  panel(0,1.23,1.981,1.145,1.795,white,print,west);
  face(-PI/2);panel(0,1.23,-1.839,1.145,1.795,white,print,east);
  face(0);
  for(const z of [-.574,.574])turn(1.911,z,[[0,.065],[.058,.065],[.075,.043],[2.229,.043]],alloy,iron,8);
}

function lantern({turn,bar,face,strip}){
  // Fluted cast standard, moulded plinth, scrolls, six-sided lantern.
  turn(0,0,[[0,.185],[.084,.185],[.12,.16],[.19,.16],[.22,.14],[.73,.114],[.769,.143],[.81,.143],[.831,.127,gold,brass],[.849,.127],[.857,.14],[.89,.14],[.96,.095],[1.04,.079],[1.147,.088],[1.178,.076],[3.48,.059],[3.498,.09],[3.548,.09,gold,brass],[3.572,.09],[3.59,.072],[3.79,.052],[3.845,.1],[3.892,.16],[3.917,.16]],black,iron,12);
  for(let j=0;j<10;j++){
    face(j*TAU/10);bar([0,.224,.136],[0,.736,.112],.011,grey,iron,4);
    bar([0,1.175,.074],[0,3.48,.057],.0055,grey,iron,4);
  }
  for(let j=0;j<4;j++){
    face(j*PI/2);
    strip([[0,3.59,.061],[0,3.651,.12],[0,3.684,.172],[0,3.753,.194],[0,3.796,.17],[0,3.803,.126],[0,3.77,.116]],.015,black,iron,4);
    bar([0,3.697,.172],[0,3.947,.092],.011,black,iron,4);
  }
  face(0);
  turn(0,0,[[3.913,.149],[3.947,.201],[3.986,.201,gold,brass],[3.999,.187],[4.572,.302,coal,iron],[4.62,.315],[4.652,.334],[4.676,.327],[4.691,.281],[4.76,.16],[4.858,.057]],black,iron,6,true);
  // Warm opaline panes set just outside the dark backing.
  turn(0,0,[[4.003,.191],[4.572,.306]],0xfff4df,[.23,.13,2.73],6,true,pane);
  for(let j=0;j<6;j++){
    face((j+.5)*TAU/6);
    bar([0,3.99,.192],[0,4.604,.312],.018,black,iron,6);
    bar([0,4.671,.33],[0,4.858,.061],.012,grey,iron,5);
    bar([0,4.409,.274],[.048,4.58,.281],.009,black,iron,4);
    bar([0,4.409,.274],[-.048,4.58,.281],.009,black,iron,4);
  }
  turn(0,0,[[4.84,.065],[4.88,.076],[4.918,.038,gold,brass],[4.965,.064,gold,brass],[5.012,.033],[5.127,.002]],black,iron,9);
}
function bollard({turn}){
  turn(0,0,[[0,.108],[.035,.108],[.052,.093],[.129,.093],[.162,.074],[.596,.068],[.62,.082],[.643,.082],[.655,.073,gold,brass],[.688,.073],[.696,.086],[.713,.086],[.748,.06],[.783,.093],[.825,.102],[.875,.088],[.908,.061],[.925,0]],black,iron,10);
}
function seat({box,strip,bar}){
  const wood=[0x985f36,0x885234,0xa66e43,0x9d643d,0x834e30,0x8f5734];
  for(let i=0;i<5;i++)box(0,.453+.007*abs(i-2),.198-.103*i,1.824,.045,.09,wood[i],paper,wear);
  for(let i=0;i<5;i++)box(0,.571+.096*i,-.232-.019*i,1.824,.083,.039,wood[i+1],paper,wear);
  for(const x of [-.71,.71]){
    for(const s of sides){
      box(x,.023,s*.219,.114,.046,.132,black);
      strip([[x,0,s*.223],[x,.163,s*.135],[x,.321,s*.118],[x,.413,s*.222]],.033,black,iron,7);
      bar([x,.17,s*.135],[x,.409,-s*.155],.018,grey);
    }
    box(x,.405,0,.065,.061,.528,black);
    strip([[x,.426,.16],[x,.629,.205],[x,.677,.174],[x,.689,-.125],[x,.633,-.184],[x,.421,-.207]],.023,black);
    bar([x,.401,-.22],[x,1.025,-.345],.031,black);
    for(let i=0;i<5;i++)box(x,.572+i*.096,-.21-.019*i,.016,.016,.008,alloy,brass);
  }
}

function signal({turn,box,quad,face,panel}){
  turn(0,0,[[0,.095],[.092,.095],[.117,.072],[.198,.072],[.216,.055],[3.496,.055],[3.521,.064],[3.545,.064],[3.57,0]],black,iron,10);
  box(0,2.916,.143,.309,1.011,.225,coal,iron);
  // White border and clipped corners on UK backing board.
  function board(w,h,t,z){
    const e=.065,Y=2.92;
    panel(0,Y,z,w*2,2*(h-e),t,iron);
    for(const s of sides){
      const y=Y+s*(h-e), yy=Y+s*h;
      quad([-s*w,y,z],[s*w,y,z],[s*(w-e),yy,z],[-s*(w-e),yy,z],t,iron);
    }
  }
  board(.262,.608,0xeeeedd,.177);board(.234,.579,black,.181);
  // The pavement view often sees the back of a signal: pressed rear plate,
  // cable trunking and the two mounting clamps around the standard.
  face(PI);board(.262,.608,grey,-.169);
  box(0,2.92,-.118,.312,1.026,.14,black,iron);
  box(.113,2.918,-.049,.032,.959,.026,grey,iron);
  for(const y of [2.52,3.312]){
    box(0,y,-.031,.202,.062,.134,grey,iron);
    for(const s of sides)box(s*.076,y,.042,.017,.022,.019,alloy,iron);
  }
  face(0);
  for(let j=0;j<3;j++){
    const y=3.238-j*.318, p=(a,r,z)=>[r*cos(a),y+r*sin(a),z];
    const tint=[0xff2212,0xff9802,0x14ed64][j];
    for(let k=0;k<20;k++){
      const a=k*TAU/20,b=a+TAU/20;
      quad(p(a,.131,.264),p(b,.131,.264),p(b,.105,.27),p(a,.105,.27),grey,iron);
      quad(p(a,.105,.27),p(b,.105,.27),[0,y,.285],[0,y,.285],tint,[.26,.06,0,j+1],led);
      if(k<12){
        const u=a-.314,v=b-.314, lip=t=>.354+sin(t)*.089;
        const A=p(u,.132,.251),B=p(v,.132,.251),D=p(u,.132,lip(u)),E=p(v,.132,lip(v));
        quad(A,B,E,D,black,iron);quad(B,A,D,E,coal,iron);
      }
    }
  }
  face(-PI/2);box(0,1.152,.107,.169,.257,.139,0xf0af14,enamel);panel(0,1.152,.179,.149,.224,white,[.48,.03,.13],wait);
}

function materials(night,clock){
  const paint=new LitSurface({map:paintSheet(),vertexColors:true,alphaTest:.37});
  paint.onBeforeCompile=s=>{
    s.uniforms.furnitureNight=night;s.uniforms.furnitureTime=clock;
    s.vertexShader='attribute vec4 finish; varying vec4 vFinish;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vFinish=finish;
      #ifdef USE_INSTANCING
        if (finish.w>0.) {
          float x=instanceMatrix[3].x;
          vFinish.z=x < -150. ? 10. : x < -90. ? 26. : x < 0. ? 2. : x < 100. ? 29. : x < 370. ? 17. : x < 440. ? 0. : 24.;
        }
      #endif`);
    s.fragmentShader='uniform float furnitureNight, furnitureTime; varying vec4 vFinish;\n'+s.fragmentShader
      .replace('#include <roughnessmap_fragment>','float roughnessFactor = vFinish.x;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor = vFinish.y;')
      .replace('#include <emissivemap_fragment>',`
        if(vFinish.w>.5){
          float t=mod(furnitureTime+vFinish.z,39.);
          bool lit=vFinish.w<1.5 ? t>=27. : vFinish.w<2.5 ? ((t>=24. && t<27.) || t>=37.) : t<24.;
          if(lit) totalEmissiveRadiance=diffuseColor.rgb*(2.9-.88*furnitureNight);
          else diffuseColor.rgb=diffuseColor.rgb*.032+vec3(.006);
        }else{
          totalEmissiveRadiance=diffuseColor.rgb*vFinish.z*(.095+furnitureNight);
        }`);
  };
  // Height and roughness share a little linear greyscale field. A few
  // runs of rain break up the sky reflection without frosting the view in.
  const drops=document.createElement('canvas');drops.width=384;drops.height=768;
  const g=drops.getContext('2d');let seed=229;
  const random=()=>((seed=Math.imul(16807,seed)>>>0)/4294967296);
  g.fillStyle='#585858';g.fillRect(0,0,384,768);
  for(let j=0;j<950;j++){
    const x=random()*384,y=random()*768,r=.42+random()**4*1.84;
    if(r>1.82){g.fillStyle='#dddddd24';g.fillRect(x-.54,y-42,1.08,42)}
    g.fillStyle='#ababab';g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
    g.fillStyle='#eeeeee';g.beginPath();g.arc(x,y+r*.17,r*.55,0,TAU);g.fill();
  }
  const wet=new T.CanvasTexture(drops);
  const glass=new LitSurface({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,
    roughness:.36,metalness:.32,opacity:.21,roughnessMap:wet,bumpMap:wet,bumpScale:.00095});
  glass.forceSinglePass=true;
  glass.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
      diffuseColor.a+=.47*rim*rim;
      #include <opaque_fragment>`);
  };
  return [paint,glass];
}

// A single feathered contact pass keeps the small objects grounded when
// the sun's shadow map is focused on the far side of the street.
function groundLayer(group,items,glow){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  const grad=g.createRadialGradient(64,64,0,64,64,64);
  for(const [t,a] of [[0,1],[.32,.77],[.53,.39],[.78,.09],[1,0]])grad.addColorStop(t,`rgba(255,255,255,${a})`);
  g.fillStyle=grad;g.fillRect(0,0,128,128);
  const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,
    blending:glow?T.AdditiveBlending:T.NormalBlending,color:glow?0xffbc6d:0x16100c,opacity:glow?0:.61,fog:!glow});
  const mesh=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-PI/2),material,items.length);
  const m=new T.Matrix4();
  items.forEach(([x,z,w,d,a,height],i)=>mesh.setMatrixAt(i,m.makeRotationY(a).scale(new T.Vector3(w,1,d)).setPosition(x,height+.008,z)));
  mesh.name=glow?'Pools of lamplight':'Footing shade';mesh.renderOrder=glow?2:1;group.add(mesh);
  return material;
}

export function buildFurniture(scene,ctx,props){
  const root=new T.Group();root.name='London • kerbside';scene.add(root);
  const night={value:0},clock={value:0}, surfaces=materials(night,clock);
  const blocks=[],contact=[],pools=[],batches=[];
  const points=kind=>props.filter(p=>p[0]===kind);
  const kiosks=[],posts=[],stops=[[],[],[]],sheds=[],lamps=[],seats=[],lights=[],postsIron=[];
  function put(list,x,z,a,r,width,depth=width,height=0){
    list.push({x,z,m:new T.Matrix4().makeRotationY(a).setPosition(x,0,z)});
    if(r)blocks.push([x,z,r]);
    contact.push([x,z,width,depth,a,height]);
  }
  // Keep through routes clear. The north footway is pinched against Portcullis
  // House: only the flag sits in front of the arcade, never a shelter.
  for(const [,x,z] of points('bus_stop')){
    if((x<340&&abs(x+48.4)>.5)||x>470||abs(z)>13)continue;
    const s=Math.sign(z),station=x<0,index=station?0:s>0?1:2;
    put(stops[index],x,s*(station?10.02:10.9),s*PI/2,.105,.61);
    if(station||(x>390&&s>0))continue;
    const X=x+s*2.97,Z=s*11.37,a=s>0?PI:0;
    put(sheds,X,Z,a,0,5.72,2.56);
    // Block the back stay, seat and advertising case, not the open bay.
    for(let j=-3;j<=3;j++)blocks.push([X+j*.555,Z+s*.55,.29]);
    for(let j=-1;j<=1;j++)blocks.push([X-s*1.91,Z+j*.46,.254]);
    for(let j=0;j<4;j++)blocks.push([X+s*(1.32-.52*j),Z+s*.24,.275]);
    pools.push([X,Z-s*.49,5.61,3.87,a,0]);
  }
  const booth=(x,z,a)=>{put(kiosks,x,z,a,.586,2.35);pools.push([x,z,3.3,3.3,a,0])};
  booth(-55,13,PI-.085);
  for(const [,x,z] of points('telephone')){
    if(x>-218&&x< -145&&z< -12&&z> -23)booth(x,z,.075);
    if((x> -140&&x< -125&&z< -27&&z> -34)||(x> -130&&x< -126&&abs(z+99)<1))booth(x,z,PI/2);
    // Pull the pair forward from the SE corner of County Hall. Their raw
    // survey points are within a metre of one another and of the stonework.
    if(x>408&&x<412&&z< -14&&z> -17)booth(x<410?408.97:410.47,-13.62,-.124);
  }
  // Retain surveyed pillar boxes on the outer approaches. There are none
  // on the central walk itself: the three below are deliberate infill.
  for(const [,x,z] of points('post_box')){
    if(x> -380&&x<550&&abs(z)<240&&abs(z)>10&&(x< -300||x>500))put(posts,x,z,z>0?PI:0,.272,1.33);
  }
  for(const [x,z,a] of [[-62.4,15.34,PI-.48],[-167.1,-10.1,.28],[379.7,-10.38,-.48]])put(posts,x,z,a,.272,1.33);
  for(const [,x,z] of points('bench'))if(x>340&&x<372&&z>22&&z<26){
    const a=PI-.075;put(seats,x,z,a,0,2.94,1.25,.019);
    for(const i of [-1,0,1])blocks.push([x+i*.622,z+i*.047,.335]);
  }
  function lamp(x,z){put(lamps,x,z,0,.173,.955);pools.push([x,z,9,9,0,0])}
  for(const [,x,z] of points('street_lamp'))if(x> -108&&x< -94&&z< -23&&z> -215)lamp(x,z);
  // Decorative kerb standards away from bridge lanterns and crossings.
  for(const x of [-182,-151,-121,-69,-38,-7,26,335,367,390,431,466,495])lamp(x,9.68);
  for(const x of [-172,-143,-91,-59,-12,8,333,373,388,434,465,495])lamp(x,-9.68);
  for(const [,x,z] of points('traffic_signals')){
    if(abs(z)>12||x< -210||x>485||(x>=34&&x<=322))continue;
    const s=Math.sign(z);
    if(abs(z)<4){
      if(abs(x-10.82)<.2||abs(x+82.79)<.2)put(lights,x,-9.63,-PI/2,.109,.66);
      continue;
    }
    if(x< -200&&z>0||x< -207||x> -140&&x< -130&&z>0)continue;
    const X=abs(x+196.85)<.2?-189.8:x;
    put(lights,X,s*Math.max(9.63,abs(z)),s*PI/2,.115,.689);
  }
  // Secondaries alongside the marked crossings at the two bridge approaches.
  for(const [x,s] of [[-100,-1],[-96,1],[19.8,1],[342.2,-1],[347.8,1],[397.2,-1],[402.8,1]])put(lights,x,s*9.6,s*PI/2,.115,.689);
  for(const [x,z,n] of [[-185.8,9.45,4],[-74,9.51,5],[-47,9.51,4],[-18,9.51,4],[-7,-9.51,4],[328,9.48,3],[371,-9.49,5],[384,9.49,3],[425,9.49,3]]){
    for(let j=0;j<n;j++){
      const X=x+j*2.32;
      if(!blocks.some(([u,v])=>hypot(X-u,z-v)<1.5))put(postsIron,X,z,0,.104,.564);
    }
  }

  function batch(name,build,items,range){
    if(!items.length)return;
    const meshes=[];
    model(build).forEach((geometry,i)=>{
      if(!geometry)return;
      const mesh=new T.InstancedMesh(geometry,surfaces[i],items.length);
      mesh.name=name+(i?' • plate glass':'');mesh.castShadow=!i;mesh.receiveShadow=true;
      items.forEach(({m},k)=>mesh.setMatrixAt(k,m));mesh.computeBoundingSphere();
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);meshes.push(mesh);
    });
    batches.push({items,meshes,range});
  }
  batch('K6 • Giles Gilbert Scott',kiosk,kiosks,184);
  batch('Royal Mail • pillar box',pillarBox,posts,115);
  stops.forEach((p,i)=>batch('London buses • stop '+(i+1),stopSign(i),p,214));
  batch('London buses • shelter',shelter,sheds,236);
  batch('Cast standards',lantern,lamps,238);batch('Iron bollards',bollard,postsIron,91);
  batch('Slatted benches',seat,seats,121);batch('Crossing signals',signal,lights,217);
  groundLayer(root,contact,false);const pool=groundLayer(root,pools,true);
  const last=new T.Vector3(Infinity,0,0),eye=new T.Vector3();
  function update({night:level=0,time,dt=0,camera}){
    night.value=level;clock.value=time??(clock.value+dt);pool.opacity=.28*level;
    if(!camera)return;
    camera.getWorldPosition(eye);
    if(last.distanceToSquared(eye)<9)return;
    last.copy(eye);
    // Compact only on travel. Full bounds remain conservative for shadow and
    // reflection cameras; there are no per-prop scene nodes or update loops.
    for(const {items,meshes,range} of batches){
      let count=0;
      for(const {x,z,m} of items){
        if((x-eye.x)**2+(z-eye.z)**2>range*range)continue;
        for(const mesh of meshes)mesh.setMatrixAt(count,m);
        count++;
      }
      for(const mesh of meshes){mesh.count=count;mesh.visible=count>0;mesh.instanceMatrix.needsUpdate=true}
    }
  }
  return {blocks,update};
}
