import * as T from 'three';

// Jubilee Square, EC1. All the transfers share one locally painted sheet.
export function afterHours(scene,ctx){
  let seed=9761;
  const R=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),
    pi=Math.PI,S=Math.sin,C=Math.cos,V=(...p)=>new T.Vector3(...p),sides=[-1,1];
  const sheet=document.createElement('canvas'); sheet.width=2048; sheet.height=1024;
  const g=sheet.getContext('2d');
  function rect(c,x=0,y=0,w=256,h=256){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function tile(i,c){g.restore();g.save();g.translate(i%8*256,(i>>3)*256);g.beginPath();g.rect(0,0,256,256);g.clip();if(c)rect(c)}
  function text(t,x,y,n,c='#fff',w=240){g.fillStyle=c;g.font=`bold ${n}px Arial`;g.textAlign='center';g.fillText(t,x,y,w)}
  function dot(c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,pi*2);g.fill()}
  function fade(x,y,r,...stops){let a=g.createRadialGradient(x,y,0,x,y,r);stops.forEach((c,i)=>a.addColorStop(i/(stops.length-1),c));return a}
  function wear(n=700,l=4){for(let i=0;i<n;i++)rect(R()<.42?'#fff2':'#16070932',R()*256,R()*256,R()*l+1,R()*3+1)}
  function rot(x,y,a,f){g.save();g.translate(x,y);g.rotate(a);f();g.restore()}
  tile(0,'white');tile(1,'#e6e6df');wear(550,9);
  tile(2,'#e2e6f2');let paint=g.createLinearGradient(0,0,0,256);
  paint.addColorStop(0,'#ffffff3d');paint.addColorStop(.18,'#647aa82b');paint.addColorStop(.62,'#38416838');paint.addColorStop(1,'#2417227a');rect(paint);
  wear(530,3);for(let j=0;j<14;j++)rect('#fff3',R()*192,R()*256,R()*65,1);
  function rust(n){for(let j=0;j<n;j++){
    let x=R()*256,y=R()*256,r=2+R()*12;
    for(let k=0;k<30;k++)dot(['#411e17a0','#b15933a8','#652a17cc'][k%3],x+(R()-.5)*2*r,y+(R()-.5)*r,R()*r*.37)
  }}
  tile(3,'#315376');rust(49);wear(830);
  for(let i of [4,5]){tile(i,'#19181a');rect(i===4?'#ffc630':'#fff7da',6,11,244,234);
    g.save();g.scale(1,3.6);text('L738 HJV',128,56,49,'#0b0a0c',224);g.restore();text('CRESCENT  •  EC1',128,231,16,'#553c28');wear(220)}
  for(let i of [6,7]){
    tile(i,'#121e33ae');rect('#42527058',0,0,256,120);
    for(let x=0;x<256;x+=12){let h=30+R()*65;rect('#0e192948',x,134-h,12,h);if(R()<.4)rect('#ffcba980',x+4,139-h,4,5)}
    rot(158,0,.46,()=>{rect('#afc3d82d',0,-90,64,450);rect('#b8d9f32a',71,-90,10,450)});
    for(let j=0;j<600;j++)rect('#b1d8ef52',R()*256,R()*256,1,R()*4);
    if(i===7){for(let y=23;y<252;y+=19)rect('#ae6947bb',0,y,256,1.5);rect('#eedfb5',59,25,138,22);text('C R E S C E N T   M O T O R S',128,42,16,'#233045',127)}
  }
  for(let i of [8,9]){tile(i,i===8?'#bc2119':'#dfdabe');if(i===8){rect('#ff972e',0,0,256,93);rect('#fff2c6',0,101,96,64)}
    for(let j=1;j<256;j+=8){rect('#310b1844',j,0,3,256);rect('#fff4',0,j,256,3)}rect('#fff7',0,22,256,9);rect('#0a080f69',0,211,256,45);wear(300)}
  tile(10);dot('#1b2025',128,128,126);dot('#efe9d9',128,128,120);dot('#1452b2',128,128,110);text('P',127,198,198);g.clip();wear(400);
  tile(11,'#17232a');rect('#1561a1',5,5,246,50);text('PAY & DISPLAY',128,41,35,'#fffcde',226);
  text('JUBILEE SQUARE   /   EC1',128,76,16);rect('#d8d1ac',12,86,232,95);
  text('Mon – Sat     8 am – 6 pm',128,111,17,'#17232a');text('40p per hour',128,143,33,'#17232a');text('MAXIMUM STAY   2 HOURS',128,170,15,'#17232a');
  text('NO CHANGE GIVEN',128,213,21,'#fbd367');text('Display ticket on windscreen',128,239,15);wear(380);
  function sticker(x,y,a,c,t){rot(x,y,a,()=>{rect('#e5dabe',-31,-16,62,32);rect(c,-29,-14,58,24);text(t,0,5,18,'#fff',54);rect('#887d68',-31,9,12,7)})}
  for(let i of [12,13]){
    tile(i,i===12?'#34504e':'#243f44');for(let k=0;k<45;k++)rect('#09162126',R()*256,0,2+R()*4,256*R());
    rust(9);sticker(49,47,-.2,'#a3262d','ECHO');sticker(196,142,.21,'#252433','N° 9');sticker(200,42,-.06,'#cf7826','VOID');
    // Original looping paint pen marks, overspray and drips
    rot(18,151,-.31,()=>{let p=new Path2D('M 5 38 Q 41 -105 42 7 L 5 21 L 75 -31 L 59 37 Q 147 -63 96 22 Q 51 59 82 -5 L 116 -12 L 126 30 L 174 -28 L 147 27 Q 212 -29 190 17 M 24 62 Q 102 23 214 47 M 137 -45 l 10 16 18 -18 6 5 10 -13');
      g.lineJoin='round';g.lineCap='round';for(let w of [16,8]){g.lineWidth=w;g.strokeStyle=w===16?'#101421b8':i===12?'#c1c6bd':'#d0ac6c';g.stroke(p)}});
    rect('#b4b9aa',75,168,3,39);rect('#a6a4a4',108,157,2,23);wear(1500,4)
  }
  tile(14,'#c6bd9f');rect('#942622',8,9,178,42);text('City Evening',97,41,32,'#f6eddb',166);text('24p',220,38,22,'#372e2c');text('LAST TRAIN HOME',127,83,30,'#241d20');
  for(let i=0;i<4;i++)for(let y=93;y<248;y+=5)rect('#3a3632a0',9+i*61,y,38+R()*19,2);
  rect('#646460',9,93,116,78);dot('#aca594',63,121,19);dot('#363638',41,139,16);rect('#282934',9,149,116,22);wear(1250);
  tile(15,'#e6d699');text('OUT OF',128,98,55,'#211719');text('ORDER',128,192,67,'#211719');wear(700);
  tile(16);rect(fade(128,128,125,'#05040cf2','#080711cd','#09061263','#07061100'));
  tile(17);rect(fade(128,128,125,'#ffd685d9','#ff913c86','#fd540e42','#f6380711','#fd2c0000'));
  tile(18);for(let i=0;i<32;i++){let f=i/32;dot(fade(128+24*S(f*6),198-162*f,49*(1-f)+6,f<.4?'#ffffb6cf':'#ff9d34a0','#ff600e48','#ff370000'),128+24*S(f*6),198-162*f,49*(1-f)+6)}
  tile(19);for(let j=0;j<65;j++){let x=128+S(j)*R()*62,y=128+C(j)*R()*63,r=26+R()*34;dot(fade(x,y,r,'#bdac9a22','#60596900'),x,y,r)}
  tile(20);for(let j=0;j<1800;j++){let y=R()*236+10,x=(R()-.5)*124;rect(`rgba(255,124,40,${R()*(1-Math.abs(x)/62)*.48*S(pi*y/256)})`,128+x-R()*10,y,R()*21,1+R()*2)}
  tile(21,'#a62c24');rot(125,125,-.43,()=>{rect('#fbdfa0',-180,-33,360,69);text('FIZZ',0,27,74,'#972319')});wear();
  tile(22,'#713927');for(let j=0;j<122;j++)rect('#281a1a38',R()*256,0,R()*16,R()*256);rust(152);wear(2800);
  tile(23,'#313038');for(let j=0;j<256;j+=15)rect('#110d19',j,0,4,256);wear();
  tile(24,'#eee6cc');dot('#88aaa7',128,128,116);text('31  08  97',128,146,54,'#251923');
  tile(25,'#7c2019');text('EX',128,187,164,'#ecbb7a');
  tile(26);for(let j=0;j<85;j++){
    let x=R()*228,y=229-R()**2*(66+53*S(x*.056));
    for(let i=0;i<35;i++)dot(['#461e1b','#9b5334','#c87342'][i%3],x+R()*24,y+R()*26,R()*6)
  }
  tile(27,'#2b393b');rect('#0d1716',8,4,240,246);text(' 0.00',124,190,158,'#bac779',212);
  tile(28,'#234240');rust(10);wear(1800,6);sticker(79,89,-.2,'#253154','NITE');sticker(124,135,.16,'#a23517','RAIL');
  tile(29,'#916f3c');rust(40);wear(1700,6);rect('#211b18',28,59,200,124);text('MIND',128,109,48,'#ecd497');text('STEP',128,166,48,'#ecd497');
  g.restore();const atlas=new T.CanvasTexture(sheet);atlas.colorSpace=T.SRGBColorSpace;atlas.magFilter=T.NearestFilter;atlas.anisotropy=4;

  const blockers=[],root=new T.Group(),night=ctx.u.night,heat={value:1},fx=V(-12.18,.69,-344.4);
  root.name='Jubilee Square • last collection';scene.add(root);
  // One shared palette of transfers for solids, glass, contact washes and effects.
  const batch=()=>({p:[],c:[],uv:[],a:[],i:[]});
  const solid=batch(),glass=batch(),shade=batch(),light=batch(),flame=batch(),smoke=batch();
  let b=solid,origin=V(),q=new T.Quaternion();
  function place(x,z,yaw=0,y=0,tilt=0,roll=0){origin.set(x,y,z);q.setFromEuler(new T.Euler(tilt,yaw,roll,'YXZ'))}
  const world=p=>V(...p).applyQuaternion(q).add(origin);
  function block(x,z,r){let p=world([x,0,z]);blockers.push([p.x,p.z,r])}
  function face(A,B,D,E,c,m=0,k=1,u=0,v=0,U=1,W=1){
    const ps=[world(A),world(B),world(D),world(E)],j=b.p.length/3,
      n=ps[1].clone().sub(ps[0]).cross(ps[2].clone().sub(ps[0])).normalize(),col=new T.Color(c);
    if(b===solid)col.multiplyScalar(.69+.43*Math.abs(n.y)+.14*n.x*n.z);
    for(let i=0;i<4;i++){
      let p=ps[i],d=fx.clone().sub(p),f=b===solid?Math.max(0,1-d.length()/3.85)**2*(.1+.9*Math.abs(d.normalize().dot(n))):0;
      b.p.push(p.x,p.y,p.z);b.c.push(col.r*k,col.g*k,col.b*k);b.a.push(f);
      let pad=m===16||m===17||m===19||m===20?.065:.009;
      b.uv.push((m%8+pad+(1-2*pad)*(i===1||i===2?U:u))/8,1-((m>>3)+1-pad-(1-2*pad)*(i>=2?W:v))/4)
    }
    b.i.push(j,j+1,j+2,j,j+2,j+3)
  }
  const white=0xffffff,ink=0x16161e,iron=0x86878a,edge=0xb9b9b3;
  function label(x,y,z,w,h,m,c=white,k=1){face([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],c,m,k)}
  function flat(x,y,z,w,l,m,c=white,k=1){face([x-w/2,y,z+l/2],[x+w/2,y,z+l/2],[x+w/2,y,z-l/2],[x-w/2,y,z-l/2],c,m,k)}
  function shadow(x,z,w,l,k=1){b=shade;flat(x,.025,z,w,l,16,white,k);b=solid}
  function box(x,y,z,w,h,l,c,m=0){let X=x+w/2,Y=y+h/2,Z=z+l/2;x-=w/2;y-=h/2;z-=l/2;
    face([x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z],c,m);face([X,y,z],[x,y,z],[x,Y,z],[X,Y,z],c,m);
    for(let a of [x,X])face([a,y,z],[a,y,Z],[a,Y,Z],[a,Y,z],c,m);
    flat((X+x)/2,Y,(Z+z)/2,w,l,m,c);flat((X+x)/2,y,(Z+z)/2,w,l,m,c,.53)
  }
  function rod(a,d,r,c,n=7,t=r,m=0,caps=true){
    let A=V(...a),B=V(...d),j=B.clone().sub(A).normalize(),h=j.clone().cross(Math.abs(j.y)>.9?V(0,0,1):V(0,1,0)).normalize(),v=j.clone().cross(h);
    let at=(p,r,u)=>p.clone().addScaledVector(h,r*C(u)).addScaledVector(v,r*S(u)).toArray();
    for(let i=0;i<n;i++){let u=2*pi*i/n,w=2*pi*(i+1)/n,F=at(A,r,u),G=at(A,r,w),H=at(B,t,w),I=at(B,t,u);
      face(F,G,H,I,c,m,.91+.09*C(u),i/n,0,(i+1)/n);
      if(caps){face(a,G,F,a,c);face(d,I,H,d,c)}
    }
  }
  function cyl(x,y,z,r,h,c,n=10,t=r,m=0,caps=true){rod([x,y,z],[x,y+h,z],r,c,n,t,m,caps)}
  const wire=(a,d,r=.011,c=iron)=>rod(a,d,r,c,5,r,0,false);

  // A short-wheelbase three-door. Front is local -Z, driver's seat on the right.
  place(-7.37,-353.1,.28);
  for(let z of [-1.18,0,1.14])block(0,z,.91);
  shadow(0,0,3.5,6);shadow(0,0,2.65,5.3);
  const blue=0x294e86,faded=0x40649a,deep=0x19335a,seal=0x20212b;
  box(0,.41,0,1.29,.29,3.45,ink);box(0,.691,0,1.51,.108,3.23,deep);
  // Shoulder and bonnet cross sections: z, height, half width, sill.
  const belt=[[-1.79,.722,.711,.33],[-1.6,.78,.799,.26],[-1.54,.79,.81,.32],[-1.5,.79,.81,.49],[-1.38,.8,.81,.61],[-1.18,.81,.81,.65],[-1,.82,.81,.61],[-.88,.83,.81,.48],[-.83,.83,.81,.28],[-.76,.835,.81,.22],[.73,.87,.81,.22],[.8,.87,.81,.32],[.85,.87,.81,.5],[.97,.88,.81,.61],[1.15,.88,.81,.65],[1.34,.88,.81,.61],[1.47,.89,.81,.47],[1.51,.89,.81,.28],[1.69,.89,.78,.31],[1.76,.87,.72,.32]];
  for(let s of sides){
    for(let i=1;i<belt.length;i++){
      let [z,y,x,a]=belt[i-1],[Z,Y,X,A]=belt[i],p=[x*s,a,z],r=[X*s,A,Z];
      face(p,r,[X*s,Y-.066,Z],[x*s,y-.066,z],blue,2);
      face([x*s,y-.066,z],[X*s,Y-.066,Z],[(X-.044)*s,Y,Z],[(x-.044)*s,y,z],faded,2);
      if(i<=8||i>=18)face([0,y+.035,z],[(x-.044)*s,y,z],[(X-.044)*s,Y,Z],[0,Y+.035,Z],faded,2,1,0,(z+1.8)*1.05%1,1,(Z+1.8)*1.05%1);
      if(i>=3&&i<=8||i>=12&&i<=17){wire(p,r,.021,deep);face(p,r,[s*.62,A,Z],[s*.62,a,z],ink)}
    }
    box(s*.803,.28,-.015,.034,.105,1.57,0xe0cabb,3);
    if(s<0)face([s*.812,.315,.22],[s*.812,.315,.746],[s*.812,.473,.746],[s*.812,.473,.22],white,26);
    face([s*.813,.647,1.292],[s*.813,.647,1.004],[s*.813,.761,1.004],[s*.813,.761,1.292],0xe3c8b5,26,1,.2,0,.96,.83);
    wire([s*.692,.794,-1.557],[s*.699,.837,-.983],.006,deep);
    box(s*.816,.489,0,.031,.077,1.64,seal);box(s*.827,.517,-.02,.015,.009,1.53,iron);
    for(let z of [-.73,.46])wire([s*.814,.31,z],[s*.814,.78,z],.006,ink);
    box(s*.82,.708,.317,.034,.059,.158,ink);box(s*.84,.72,.317,.012,.012,.132,iron);
    box(s*.815,.693,-.99,.014,.055,.103,0xef922e);
    for(let z of [-1.18,1.15]){
      shadow(s*.71,z,.77,1.12);
      const wheel=(x,w,r,c,t=r,m=0,cap=false)=>rod([s*x,.299,z],[s*(x+w),.299,z],r,c,18,t,m,cap);
      wheel(.622,.007,.298,ink,.298,0,true);wheel(.598,.155,.298,white,.298,23);wheel(.753,.047,.298,0x22222b,.262,0,true);
      wheel(.799,.008,.197,0x090c14,.199,0,true);wheel(.809,.016,.179,0x969699,.166,1,true);
      wheel(.826,.016,.082,0x6b6970,.064,0,true);
      for(let i=0;i<10;i++){let u=i*pi/5;
        rod([s*.825,.299+.132*S(u),z+.132*C(u)],[s*.829,.299+.132*S(u),z+.132*C(u)],.026,ink,5,.026,0,true)}
    }
  }
  // Weather seals around inset panes. Narrow, slightly bowed roof with gutters.
  function pane(P,m=6,r=.023){b=glass;face(...P,white,m);b=solid;
    for(let i=0;i<4;i++)wire(P[i],P[(i+1)%4],r,seal)}
  for(let s of sides){let x=s*.756,X=s*.626;
    pane([[x,.843,-.89],[x,.86,.378],[X,1.347,.378],[X,1.323,-.31]]);
    pane([[x,.867,.463],[x,.893,1.423],[X,1.302,1.075],[X,1.347,.463]]);
    face([x,.85,.37],[x,.858,.473],[X,1.36,.47],[X,1.36,.37],seal);
    face([x,.88,1.42],[s*.726,.884,1.69],[X,1.31,1.22],[X,1.31,1.064],blue,2);
    wire([x,.835,-.94],[X,1.344,-.33],.047,faded);
    wire([x,.84,-.88],[x,.895,1.52],.018,ink);
    wire([s*.637,1.36,-.33],[s*.637,1.368,1.2],.019,blue);
    box(.833*s,.916,-.688,.211,.102,.129,seal);box(.876*s,.921,-.619,.115,.067,.011,0x778898);
    face([0,1.429,-.29],[s*.63,1.356,-.34],[s*.63,1.362,1.235],[0,1.421,1.24],faded,2);
    face([0,1.429,-.29],[s*.63,1.356,-.34],[s*.63,1.312,-.35],[0,1.319,-.35],blue);
    face([0,1.421,1.24],[s*.63,1.362,1.235],[s*.63,1.3,1.23],[0,1.3,1.23],blue);
    wire([s*.63,1.307,1.216],[s*.725,.89,1.703],.047,blue)
  }
  pane([[-.727,.83,-.98],[.727,.83,-.98],[.609,1.314,-.35],[-.609,1.314,-.35]]);
  pane([[-.705,.913,1.695],[.705,.913,1.695],[.609,1.299,1.248],[-.609,1.299,1.248]],7,.032);
  wire([-.11,.938,1.698],[.435,.969,1.652],.014,ink);wire([.39,1.4,1],[.42,1.815,1.39],.008,ink);
  for(let x of [-.45,.12])wire([x-.08,.863,-.97],[x+.4,.867,-.965],.012,ink);
  face([-.476,.849,-.964],[-.6,.849,-.964],[-.6,.939,-.845],[-.476,.939,-.845],white,24);
  // A folded ticket under the passenger wiper.
  face([-.286,.842,-.97],[-.34,.844,-.969],[-.363,.912,-.885],[-.303,.907,-.886],0xffebbd,14);
  box(0,.756,-.692,1.45,.22,.4,seal);box(0,.689,1.138,1.36,.353,.9,ink);
  for(let x of [-.361,.361]){
    box(x,.533,-.03,.536,.174,.55,seal,1);box(x,.794,.193,.51,.532,.155,0x39384a,1);
    box(x,1.123,.199,.318,.16,.133,0x514f5a,1);box(x,.92,.9,.555,.215,.18,seal);
    if(x>0)wire([x,.825,-.539],[x,.89,-.323],.037,ink)
  }
  for(let j=0;j<12;j++){let p=a=>[.361+.17*C(a),.89+.15*S(a),-.332-.07*S(a)];wire(p(j*pi/6),p((j+1)*pi/6),.018,ink)}
  wire([.2,.89,-.332],[.523,.89,-.332],.024,ink);
  for(let s of sides){
    let rear=s>0,z=rear?1.738:-1.77;
    box(0,rear?.644:.567,z,1.455,rear?.468:.31,.102,blue,2);
    box(0,.377,z+s*.02,1.576,.18,.205,seal,1);box(0,.425,z+s*.126,1.49,.012,.01,iron);
    box(0,.273,z,1.493,.066,.146,deep);box(0,.566,z+s*.059,.822,.195,.018,ink);
    label(0,rear?.564:.377,z+s*(rear?.071:.132),s*.547,.129,rear?4:5,white,1.87);
    for(let t of sides){
      box(t*.765,.406,z-s*.131,.077,.144,.371,seal);
      box(t*.554,.594,z+s*.053,.353,.21,.046,ink);
      label(t*.554,.598,z+s*.078,t*.325,rear?.189:.158,rear?8:9,white,1.37);
      if(!rear)box(t*.722,.59,z+s*.058,.086,.157,.047,0xeaa035);
      else box(t*.616,.367,z+.128,.128,.042,.008,0xb12619)
    }
    if(!rear)for(let j=0;j<4;j++)box(0,.505+j*.043,-1.843,.733,.009,.012,0x474751)
  }
  box(0,.766,1.802,.486,.05,.044,ink);box(-.518,.797,1.795,.157,.021,.014,edge);
  label(.539,.794,1.796,.073,.047,25);rod([-.484,.235,1.58],[-.484,.235,1.905],.042,0x312e2a);
  // Short-stay machines; folded sheet metal, vault hinge, tariff, coin throat and ticket hood.
  function meter(x,z,a,broken){
    place(x,z,a);block(0,0,.43);shadow(0,0,1.51,1.28);shadow(0,0,.91,.78);
    const green=0x305658;
    box(0,.063,0,.607,.126,.483,0x545659,1);box(0,.151,0,.541,.095,.418,ink);
    box(0,.95,0,.467,1.54,.337,green,1);box(0,.546,0,.475,.677,.346,white,broken?13:12);
    box(0,.925,.026,.502,.091,.406,seal);box(0,1.317,.009,.51,.725,.385,green,1);
    box(0,1.697,.018,.551,.075,.453,ink);box(0,1.751,.012,.523,.04,.422,0x51817b,1);
    for(let s of sides){
      box(.217*s,.544,.176,.016,.671,.014,iron);
      box(.205*s,1.321,.214,.022,.604,.026,0x243336);
      face([s*.256,1.01,-.17],[s*.256,1.01,.189],[s*.256,1.639,.189],[s*.256,1.639,-.17],white,broken?28:13)
    }
    label(0,1.453,.204,.378,.376,11,white,1.39);
    box(0,1.184,.214,.373,.127,.026,seal);label(-.068,1.192,.229,.18,.063,broken?0:27,broken?0x44504b:white,1.7);
    box(.114,1.19,.23,.059,.088,.019,iron);box(.115,1.19,.241,.009,.064,.012,ink);
    for(let s of sides)rod([.046*s-.067,1.061,.201],[.046*s-.067,1.061,.238],.026,s<0?0xa23420:0x5ea649,9);
    box(0,.86,.2,.335,.126,.068,seal);box(0,.858,.237,.283,.06,.016,0x07081a);box(0,.806,.246,.3,.017,.086,iron);
    for(let y of [.27,.69])box(-.221,y,.196,.025,.101,.027,0x575154);
    rod([.169,.635,.17],[.169,.635,.202],.028,iron,9);
    if(broken){label(.017,1.13,.25,.185,.121,15);for(let s of sides)box(s*.097,1.136,.255,.027,.06,.007,0xc1ad82)}
    cyl(0,1.77,0,.032,.335,iron);rod([0,2.137,-.04],[0,2.137,.034],.258,seal,24);
    for(let s of sides)label(0,2.137,.043*s,s*.532,.532,10,white,1.64)
  }
  meter(-11.4,-335.85,-.45,false);meter(-12.54,-351.28,-.67,true);

  // Folded-over lip, blackened hoops and punched lower air holes.
  place(fx.x,fx.z);block(0,0,.376);shadow(0,0,1.5,1.34);shadow(0,0,1,1);
  cyl(0,.026,0,.291,.73,white,22,.296,22,false);
  for(let y of [.027,.243,.512,.732])cyl(0,y,0,.305,.029,0x493237,22,.304,1,false);
  cyl(0,.759,0,.298,.008,0x322027,22,.265);cyl(0,.769,0,.246,.006,0xff681b,22);
  for(let i=0;i<24;i++){
    let a=pi*i/12,y=i%2?.144:.628;
    rod([.287*S(a),y,.287*C(a)],[.301*S(a),y,.301*C(a)],.03,0x221921,7);
    rod([.301*S(a),y,.301*C(a)],[.302*S(a),y,.302*C(a)],.019,i%2?0xff6f17:0xffc64b,7)
  }
  for(let j=0;j<9;j++)wire([R()*.25-.26,.785,-.17+R()*.29],[R()*.21,.803,R()*.319-.16],.025,j%2?0x722617:0x351b14);
  b=light;flat(0,.028,0,6.12,5.82,17,0xff963c,.83);flat(0,.029,0,2.93,2.66,17,0xffae58,.54);b=solid;

  // Wire basket, lower rack, castors, scarlet handle and folding child seat.
  place(-10.68,-344.09,-.18);shadow(0,0,1.5,2.18);block(0,0,.465);
  const chrome=0xadb6c1,red=0xa92723;
  for(let s of sides){
    for(let z of [-.337,.351]){
      let x=s*(z>0?.24:.197);
      rod([x-.027,.069,z],[x+.027,.069,z],.069,seal,10);
      rod([x-.032,.069,z],[x+.032,.069,z],.036,iron,8);
      wire([x,.072,z],[x,.189,z-.035],.018,chrome)
    }
    wire([s*.199,.18,-.42],[s*.246,.18,.399],.021,chrome);
    wire([s*.25,.18,.38],[s*.22,.936,.385],.022,chrome);
    wire([s*.23,.272,.389],[s*.185,.454,-.38],.017,chrome);
    wire([s*.269,.874,.408],[s*.27,1.01,.574],.024,iron);
    for(let i=0;i<=4;i++){
      let t=i/4;wire([s*(.179+.053*t),.461+.294*t,-.34-.116*t],[s*(.227+.05*t),.433+.441*t,.39],i===4?.015:.007,chrome)
    }
    for(let j=0;j<=15;j++){
      let t=j/15;wire([s*(.179+.048*t),.461-.028*t,-.34+.73*t],[s*(.232+.045*t),.755+.119*t,-.456+.846*t],.006,edge)
    }
  }
  for(let j=0;j<=9;j++){
    let t=j/9;wire([-.179-t*.048,.461-t*.028,-.34+t*.73],[.179+t*.048,.461-t*.028,-.34+t*.73],.008,chrome);
    wire([-.18+t*.36,.461,-.34],[-.232+t*.464,.755,-.456],.007,chrome);
    wire([-.22+t*.44,.435,.39],[-.27+t*.54,.874,.39],.007,chrome)
  }
  for(let j=0;j<=4;j++){let t=j/4;wire([-.179-t*.053,.461+.294*t,-.34-.116*t],[.179+t*.053,.461+.294*t,-.34-.116*t],.009,chrome)}
  wire([-.21,.183,-.404],[.21,.183,-.404],.018);wire([-.277,.864,.39],[.277,.864,.39],.014);
  box(0,.664,.303,.392,.023,.176,red,1);box(0,.741,.211,.374,.156,.018,red,1);
  rod([-.298,1.01,.574],[.298,1.01,.574],.028,red,8);box(.218,.997,.574,.083,.065,.084,ink);
  flat(-.02,.489,-.13,.29,.327,14);

  // Empty bottle trays, some still stacked; vented sides and carrying slots.
  function crate(x,z,a,c,y=0,fallen=false){
    place(x,z,a);if(!y){shadow(0,0,.946,.926);block(0,0,.278)}
    place(x,z,a,fallen?.196:y,fallen?pi/2:0);
    box(0,.022,0,.492,.042,.373,c,1);
    for(let s of sides){
      for(let h of [.078,.188,.298]){
        box(0,h,s*.184,.488,.031,.021,c,1);box(s*.234,h,0,.023,.031,.36,c,1)
      }
      for(let j=-3;j<=3;j++)box(.075*j,.159,s*.18,.022,Math.abs(j)<2?.1:.26,.026,c);
      for(let j=-2;j<=2;j++)box(s*.228,.159,.083*j,.027,.264,.027,c)
    }
    for(let x of [-.12,0,.12])box(x,.09,0,.013,.14,.34,c)
  }
  const plum=0x832e31,teal=0x1b6962,sun=0xbf842f;
  crate(-11.94,-345.91,.38,teal);crate(-11.94,-345.91,.34,plum,.313);
  for(let [x,z] of [[-.173,.09],[.064,-.082]]){
    cyl(x,.121,z,.048,.166,0x9aada8,8);cyl(x,.287,z,.048,.036,0xbcc4ba,8,.026);
    cyl(x,.323,z,.026,.052,0x849c9d,8);cyl(x,.375,z,.03,.01,edge,8)
  }
  crate(-12.67,-345.46,-.45,sun,0,true);
  crate(-36.72,-349.43,-.23,plum);crate(-36.72,-349.43,-.16,teal,.313);crate(-36.17,-349.18,.35,teal,0,true);
  crate(.48,-360.7,-.8,sun);crate(.7,-361.35,-.42,plum);
  function cone(x,z,a){place(x,z,a);shadow(0,0,.89,.86);block(0,0,.219);
    box(0,.038,0,.396,.076,.397,seal,1);cyl(0,.075,0,.173,.24,0xce4822,12,.122,1);
    cyl(0,.315,0,.122,.205,0xdad3be,12,.077,1);cyl(0,.52,0,.077,.184,0xb3421c,12,.041,1);
    cyl(0,.704,0,.024,.002,ink);box(.114,.081,-.132,.102,.017,.055,0x646052)
  }
  cone(-9.57,-351.25,.3);cone(-35.44,-349.69,-.31);
  place(.48,-359.29,-.82);shadow(0,0,1.31,2.22);block(0,-.29,.44);block(0,.29,.46);
  for(let s of sides){
    for(let t of sides){
      wire([s*.355,.045,t*.677],[s*.226,1.891,t*.032],.04,t<0?0x797976:0xb3a783);
      box(s*.355,.044,t*.677,.104,.088,.123,seal,1)
    }
    wire([s*.31,.69,-.452],[s*.31,.69,.452],.016,0x684138);
    rod([s*.196,1.86,0],[s*.284,1.86,0],.072,0x8f4329,7);
    wire([s*.313,.557,-.489],[-s*.278,1.279,-.246],.015,iron)
  }
  for(let j=1;j<7;j++){
    box(.007*S(j),j*.268,.68-j*.093,.681-.034*j,.044,.155,0xb3aba0,1);
    box(0,j*.268+.024,.714-j*.093,.56-.034*j,.01,.051,seal,1)
  }
  box(0,1.9,0,.571,.084,.352,0x946939,1);label(0,1.9,.179,.204,.078,29);box(-.105,1.945,.018,.174,.015,.19,0xb5b7b2,1);

  function sack(x,z,h){
    place(x,z,6*R());shadow(0,0,1.51*h,1.64*h);if(h>.59)block(0,0,.365*h);
    let folds=Array.from({length:11},()=>.9+R()*.19),ring=(r,y)=>folds.map((f,i)=>[h*(r*f*S(i*2*pi/11)+.104*y),h*y,h*r*f*C(i*2*pi/11)]);
    let row=ring(.25,0);
    for(let [r,y] of [[.39,.18],[.401,.47],[.31,.694],[.054,.863],[.121,1]]){
      let n=ring(r,y);for(let i=0;i<11;i++){let j=(i+1)%11;face(row[i],row[j],n[j],n[i],i%3===1?0x30303e:0x1b1b26,1,.55+R()*.82)}row=n
    }
    cyl(h*.09,h*.849,0,.066*h,h*.031,0x65615e,7)
  }
  for(let a of [[-37.42,-349.5,.75],[-37.1,-349,.53],[-36.66,-350.03,.57],[.85,-357.81,.72],[.36,-358.02,.63],[.3,-357.53,.43],[-11.96,-351.69,.56],[-11.49,-351.47,.685],[-.56,-336.87,.77],[-1.07,-337.04,.64]])sack(...a);
  // A curled broadsheet catches the fire; smaller torn corners lead off towards the kerb.
  function news(x,z,a,w){
    place(x,z,a);shadow(0,0,w*1.38,w*1.68);
    for(let i=0;i<4;i++){
      let edge=(j,s)=>[(j/4-.5)*w,.036+w*(j===2?.077:j===4&&s>0?.19:.008),s*w*.616];
      face(edge(i,1),edge(i+1,1),edge(i+1,-1),edge(i,-1),white,14,1,i/4,0,(i+1)/4,1)
    }
  }
  news(-12.96,-343.57,.67,.409);news(-11.97,-336.73,-.3,.313);news(-8.94,-353.34,-.19,.482);news(-35.98,-348.42,2.65,.319);
  for(let [x,z] of [[-11.13,-343.32],[-6.97,-351.08],[-35.05,-349.33],[-.58,-358.77],[-12.02,-336.8]]){
    for(let j=0;j<8;j++){
      place(x+(R()-.5)*2.82,z+(R()-.5)*1.74,R()*6);let w=.016+R()*.058;
      flat(0,.032+R()*.007,0,w,w*1.71,j%3?1:14,j%3===1?0x89613a:0xccc3a7)
    }
  }
  for(let [x,z,a] of [[-11.74,-343.67,-.72],[-12.19,-350.67,1.11],[-36.03,-349.62,.97]]){
    place(x,z,a);shadow(0,0,.229,.357);rod([0,.041,-.067],[0,.041,.067],.04,white,10,.04,21,false);
    for(let s of sides)rod([0,.041,s*.067],[0,.041,s*.076],.041,edge,10,.034);
    rod([0,.052,.076],[0,.052,.078],.012,ink,6)
  }
  // Vertex-baked fire falloff. Only the tint and intensity change at runtime;
  // no lights, shadows, render targets or external shaders in the host scene.
  function mesh(data,order,add=false){
    const geo=new T.BufferGeometry(),attr=(name,arr,n)=>geo.setAttribute(name,new T.Float32BufferAttribute(arr,n));
    attr('position',data.p,3);attr('uv',data.uv,2);attr('color',data.c,3);geo.setIndex(data.i);
    const mat=new T.MeshBasicMaterial({map:atlas,side:T.DoubleSide,vertexColors:true,toneMapped:false,
      transparent:!!order,alphaTest:order?0:.45,depthWrite:!order,fog:!add,blending:add?T.AdditiveBlending:T.NormalBlending});
    mat.forceSinglePass=true;
    if(!order){
      attr('spill',data.a,1);
      mat.onBeforeCompile=p=>{
        p.uniforms.ahNight=night;p.uniforms.ahHeat=heat;
        p.vertexShader='attribute float spill; varying float warmth;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n warmth=spill;');
        p.fragmentShader='uniform float ahNight,ahHeat; varying float warmth;\n'+p.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          diffuseColor.rgb*=mix(vec3(.98,.96,.96),vec3(.40,.46,.62),ahNight);
          diffuseColor.rgb+=vec3(1.,.248,.045)*warmth*ahHeat*(.163+1.9*diffuseColor.r);`)
      };
      mat.customProgramCacheKey=()=> 'jubilee-after-hours-1'
    }
    const obj=new T.Mesh(geo,mat);obj.renderOrder=order;root.add(obj);return obj
  }
  mesh(solid,0);mesh(shade,1);mesh(glass,2);const pool=mesh(light,3,true);
  // Discard the staging arrays now that the renderer owns typed copies.
  for(let data of [solid,shade,glass,light])for(let key in data)data[key]=null;
  // Upright cards share two dynamic buffers. Movement runs on the precinct clock.
  place(fx.x,fx.z);b=flame;
  label(0,1,0,1,1,17);flat(0,.03,0,1,1,20);
  for(let j=0;j<7;j++)label(0,1,0,1,1,18);
  for(let j=0;j<14;j++)label(0,1,0,1,1,0,0xffac43);
  b=smoke;for(let j=0;j<6;j++)label(0,1,0,1,1,19);
  const glow=mesh(flame,5,true),haze=mesh(smoke,4);haze.material.opacity=.38;
  for(let o of [glow,haze]){
    o.geometry.boundingSphere=new T.Sphere(fx,4);o.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  }
  function cards(o){
    let p=o.geometry.attributes.position;
    return (i,x,y,z,w,h,lean=0,floor=false)=>{
      for(let j=0;j<4;j++){
        let hi=j>1,dx=x+(j===0||j===3?-.5:.5)*w+(hi?lean:0),dy=h*(hi?.5:-.5),dz=z-(floor?dy:0);
        p.setXYZ(i*4+j,fx.x+dx*cos+dz*sin,floor?y:y+dy,fx.z+dz*cos-dx*sin)
      }
      p.needsUpdate=true
    }
  }
  let sin=0,cos=1,last=-1,lastWet=-1;
  const fire=cards(glow),mist=cards(haze);
  function update({camera,time=0,wet=0,reduced=false}){
    const p=camera?.position||fx,dx=p.x-fx.x,dz=p.z-fx.z,d=Math.hypot(dx,dz);
    root.visible=Math.hypot(Math.max(0,Math.abs(p.x+18)-20),Math.max(0,Math.abs(p.z+348)-14))<54;
    glow.visible=haze.visible=pool.visible=d<54;if(!root.visible||!glow.visible)return;
    const tick=reduced?-2:Math.floor(time*30),a=Math.atan2(dx,dz);
    if(last===tick&&lastWet===wet&&Math.abs(sin-S(a))+Math.abs(cos-C(a))<.003)return;
    last=tick;lastWet=wet;sin=S(a);cos=C(a);
    let t=reduced?1.84:time;
    heat.value=.99+.055*S(5*t)+.052*C(8*t+.7);
    pool.material.opacity=.55*heat.value;glow.material.opacity=.92*heat.value;
    fire(0,0,1.034,.354,2.48,1.99);
    fire(1,0,.031,1.29,.54+.86*wet,wet*2.59,0,true);
    for(let j=0;j<7;j++){
      let u=t*(3.53+j*.17)+j*2.51,h=.424+.191*S(u)+.107*S(2.2*u)+.16*(1-Math.abs(j-3)/3);
      fire(2+j,(j-3)*.054,.746+h*.46,.09*C(j),.254+.061*C(u),h,.072*S(u)+.05)
    }
    for(let j=0;j<14;j++){
      let u=(j*.617+t*(.45+j*.017))%1,r=.013*S(pi*u)*(reduced?0:1);
      fire(9+j,.14*C(j)+.089*S(7*u+j)+.17*u,.838+u*(.52+j*.05),.12*S(j),r,2.3*r,.007*S(j))
    }
    for(let j=0;j<6;j++){
      let u=(j/6+.21*t)%1,w=(.33+.75*u)*S(pi*u)**.5;
      mist(j,.09*S(6*u+t)+u*u*.67,1.003+1.892*u,-.06,w,w*1.51,.15*u)
    }
  }
  update({});return {blockers,update}
}
