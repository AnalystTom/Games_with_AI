// Painted boards, not addresses. The devices and spellings are a designed
// collection for this street, not a proposed directory of historical tenants.
import {PI,TAU} from './lostMesh.mjs';
export const shops=[
  ['The Swanne','#203f46'],['Rose & Crowne','#772819'],['The Golden Fleece','#263442'],['The Shippe','#2c5459'],
  ['The Sunne','#76251c'],['The White Hart','#274739'],['Three Tunnes','#502321'],['The Blue Glove','#873922'],
  ['The Starre','#1e3843'],['The Grapes','#28534a'],['The Red Lyon','#242e35'],['The Golden Key','#4e2727'],
  ['The Hare','#263c45'],['The Anchor','#713427'],['TIME AND TIDE','#314444'],['','#472117']
];
export function signUV(id) {
  const u=(id%4)/4,v=1-((id>>2)+1)/4, d=.0009, w=.25-d;
  return [u+d,v+d,u+w,v+d,u+w,v+w,u+d,v+w];
}
export function paintBoards(g) {
  const gold='#e0ad53',pale='#ffdf94',cream='#eee2bc',red='#b72d1d',blue='#46747c',ink='#261b14',green='#749268';
  function draw(p,c,s=ink,w=3) {
    const path=new Path2D(p);
    if(c) {g.fillStyle=c;g.fill(path);}
    if(s) {g.strokeStyle=s;g.lineWidth=w;g.stroke(path);}
  }
  function dot(x,y,r,c,s=ink,w=3) {
    g.beginPath();g.arc(x,y,r,0,TAU);
    if(c){g.fillStyle=c;g.fill();} if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke();}
  }
  function at(x,y,k,cb) {g.save();g.translate(x,y);g.scale(k,k);cb();g.restore();}
  function spokes(n,cb) {g.save();for(let j=0;j<n;j++){cb(j);g.rotate(TAU/n);}g.restore();}
  function words(s,x,y,size,c,w,italic=false){
    g.textAlign='center';g.font=`${italic?'italic ':''}bold ${size}px Georgia, 'Times New Roman', serif`;
    g.fillStyle=ink;g.fillText(s,x+1,y+3,w);g.fillStyle=c;g.fillText(s,x,y,w);
  }
  const crown=()=>{
    draw('M-76 -48 L-37 -22 -31 -61 0 -30 31 -61 37 -22 76 -48 58 1 Q0 13 -58 1Z',gold);
    for(let i=-2;i<=2;i++)dot(i*35,i===0?-32:Math.abs(i)===2?-48:-61,6,pale);
    draw('M-60 -9 Q0 0 60 -9',null,ink,5);for(let i=-2;i<=2;i++)dot(i*21,-14-i*i,4.8,i%2?red:blue);
  };
  const branch='M-161 102 Q-204 56 -183 3 Q-172 -14 -171 6 C-171 24 -190 5 -183 8 M-178 72 C-220 61 -201 28 -198 37 Q-201 58 -178 72 M-181 57 Q-181 15 -153 21 Q-169 29 -181 57 M-174 85 Q-170 53 -146 50 Q-162 68 -174 85';
  g.lineJoin=g.lineCap='round';
  for(let i=0;i<16;i++) {
    const [name,bg]=shops[i];
    g.save();g.translate(256+512*(i%4),256+512*(i>>2));
    g.fillStyle=ink;g.fillRect(-256,-256,512,512);
    g.fillStyle=bg;g.fillRect(-245,-245,490,490);
    g.strokeStyle=gold;g.lineWidth=6;g.strokeRect(-231,-232,462,464);g.lineWidth=2;g.strokeRect(-220,-220,440,440);
    for(const x of [-1,1]) for(const y of [-1,1]) {
      g.save();g.scale(x,y);dot(231,231,6,cream);
      draw('M140 211 Q170 182 184 190 Q180 172 211 140 L210 210Z',gold);
      draw('M207 207 Q170 155 149 145 C201 151 196 172 180 166',null,pale,3);g.restore();
    }
    if(i!==14) {
      dot(0,-24,168,'#20160e58',ink,6);dot(0,-24,167,null,gold,4);dot(0,-24,159,null,gold,1.5);
      for(const s of [-1,1]){g.save();g.scale(s,1);draw(branch,pale,gold,2);g.restore();}
      draw('M-43 -202 Q-10 -190 0 -215 Q10 -190 43 -202 Q14 -202 0 -186 Q-14 -202 -43 -202',gold);
      words(name,0,192,49,pale,350,true);
    }
    g.translate(0,-25);
    switch(i) {
      case 0: // a swan and the river
        for(let y=68;y<=110;y+=13)at(0,y,1,()=>draw('M-114 0 q16 -8 32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0',null,y===81?gold:blue,6));
        draw('M-116 -10 C-42 28 44 -26 52 19 C81 -23 34 -59 49 -101 C64 -140 114 -114 106 -85 L86 -83 Q65 -110 69 -79 C75 -58 123 21 71 57 C40 76 -71 69 -88 29Z',cream);
        draw('M-107 -51 C-80 34 -4 68 52 20 C25 -27 -56 -5 -107 -51Z',pale);
        for(let j=0;j<4;j++)at(-87+15*j,-34+10*j,1,()=>draw('M0 0 Q41 48 83 37',null,'#936335',3));
        draw('M94 -94 L128 -65 L91 -79Z',red);dot(87,-100,4,ink);at(60,-114,.36,crown);break;
      case 1:
        at(0,35,1,()=>{
          spokes(5,()=>draw('M0 0 L-68 -98 -37 -23Z',green));
          for(let j=0;j<2;j++){spokes(5,()=>draw('M0 0 C-90 -68 -42 -123 0 -98 C42 -123 90 -68 0 0Z',j?cream:red,gold,4));g.scale(.6,.6);g.rotate(PI/5);}dot(0,0,65,gold);
        });at(0,-83,1,crown);break;
      case 2:
        draw('M-28 3 L-14 -137 L17 -137 L34 3',null,red,13);
        draw('M-99 -25 Q-120 -88 -85 -77 Q-105 -31 -72 -36 L88 -43 L67 54 L106 95 L58 85 L34 36 L-62 36 L-98 96 L-120 96 L-86 32Z',gold);
        for(let j=0;j<4;j++)for(let l=0;l<7;l++)dot(-79+l*23+Math.sin(l*7+j*3)*5,-41+j*24+Math.sin(l*3+j*5)*6,22,gold,'#926029',2);
        draw('M-9 -63 L-3 67 L22 63 L18 -64Z',red,gold,4);
        draw('M61 -31 Q119 -64 126 17 Q115 39 80 17L57 -16Z',pale);dot(86,-28,32,gold);draw('M110 -31 C99 -57 58 -42 71 -21 C83 -1 104 -21 87 -25',null,ink,5);dot(107,-7,3,ink);break;
      case 3:
        draw('M-118 36 L-90 49 114 37 89 84 -64 91Z',gold);
        draw('M-123 68 L-58 61 123 53 M0 49 V-136 M-71 56 V-95 M72 44 V-94 M-138 5 L-88 49',null,ink,6);
        for(const k of [-1,0,1]) at(k*73,k? -79:-125,k?.62:1,()=>{
          draw('M0 0 l49 6 -49 9Z',red);draw('M-43 26 H42 Q65 60 42 99 Q8 81 -49 97 Q-21 70 -43 26Z',cream);
          draw('M-42 104 H40 L50 158 Q-8 145 -43 162 Q-24 131 -42 104Z',pale);
          draw('M0 28 L0 87 M-37 57 H47',null,red,9);
        });
        for(let j=0;j<2;j++)at(0,86+17*j,1,()=>draw('M-122 0 q14 -12 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0',null,cream,6));break;
      case 4:
        spokes(16,()=>{draw('M-11 -57 Q-25 -100 0 -149 Q8 -114 11 -57',gold);draw('M-4 -61 L0 -138',null,pale,3);});dot(0,0,75,gold);dot(0,0,68,null,pale,3);
        for(const s of [-1,1]){g.save();g.scale(s,1);draw('M9 -16 Q28 -40 48 -16 M13 -8 Q27 -20 40 -9 Q25 1 13 -8 M4 -13 L11 14 Q3 22 0 19 M0 33 Q10 28 19 30 Q10 39 0 40',null,ink,3);dot(25,-9,5,ink);g.restore();}break;
      case 5:
        draw('M-111 -33 L-83 -5 Q-19 -27 36 -6 L58 -72 86 -84 110 -53 79 -49 Q90 3 48 23 L75 99 54 107 27 33 -41 32 -83 61 -83 112 -97 112 -104 49 -86 21Z',cream);
        draw('M-37 21 L-50 79 -69 114 -83 110 -66 60 -67 12 M29 17 L84 19 112 64 101 68 77 37 44 44Z',pale);
        draw('M69 -72 C-35 -93 -9 -131 -8 -142 M40 -87 L25 -132 M12 -95 L-31 -100 M78 -75 Q46 -130 55 -145 M56 -116 L87 -140 M59 -100 L101 -109',null,gold,8);dot(82,-68,3,ink);draw('M53 -47 L80 -39',null,red,11);break;
      case 6:
        for(const x of [-1,1,0]) at(x*63,x?52:-66,1,()=>{
          draw('M-43 -51 Q-66 -3 -43 59 L43 59 Q66 -3 43 -51Z',gold);
          for(const j of [-1,0,1])draw(`M${j*24} -48 q${j*14} 54 0 107`,null,ink,2);
          for(const y of [-37,-20,27,44])at(0,y,1,()=>draw('M-49 0 H49',null,ink,9));
        });break;
      case 7:
        draw('M-54 66 Q-46 43 -83 -35 Q-81 -54 -64 -41 L-44 -12 -62 -91 Q-61 -118 -45 -106 L-23 -21 -35 -121 Q-27 -146 -12 -122 L0 -29 3 -119 Q13 -136 23 -119 L24 -22 40 -90 Q56 -109 59 -84 L49 2 Q98 -62 105 -32 Q52 45 46 65Z',blue,pale,6);
        draw('M-54 52 L46 54 67 109 -81 109Z',gold);at(-6,81,.35,()=>spokes(6,()=>draw('M0 0 L-20 -42 0 -72 20 -42Z',red)));break;
      case 8:
        dot(0,0,106,null,gold,4);spokes(8,j=>{draw(`M-28 -44 L0 ${j%2?-105:-149} 28 -44 0 0Z`,gold);draw(`M0 0 V${j%2?-105:-149} L-28 -44Z`,cream,null);});dot(0,0,22,red);break;
      case 9:
        draw('M0 -40 Q-10 -119 86 -135',null,gold,11);
        for(const s of [-1,1]){g.save();g.scale(s,1);draw('M0 -65 L64 -117 78 -91 120 -90 99 -62 139 -25 77 -28 65 0Z',green,pale);g.restore();}
        for(let y=0;y<5;y++)for(let x=0;x<5-y;x++){const u=(x-(4-y)*.5)*39,v=y*36-38;dot(u,v,23,'#524371',gold,3);dot(u-6,v-8,5,cream,null);}break;
      case 10:
        draw('M-65 -39 Q-125 -104 -54 -125 Q-27 -76 -66 -93 C-140 -78 48 -36 -55 22',null,gold,12);
        draw('M-68 29 L31 -62 12 -87 59 -121 99 -99 88 -83 123 -71 97 -49 59 -43 124 5 119 17 37 -10 104 53 91 62 20 29 -23 52 15 86 5 109 -38 72 -52 102 -114 86 -107 72 -76 76Z',red,pale,6);
        draw('M36 -94 L-7 -62 20 -60 -21 -21 24 -41 9 -15 61 -42',gold);dot(77,-90,4,pale);at(53,-105,.46,crown);break;
      case 11:
        g.rotate(.6);for(const x of [-1,1])for(const y of [-1,1])dot(24*x,-76+24*y,31,null,gold,14);
        draw('M0 -28 V140 M1 78 H51 V124 H0 M-11 -27 H12 M-13 -12 H12',null,gold,16);draw('M-4 -23 V133 M25 114 V130',null,cream,3);break;
      case 12:
        draw('M-114 43 Q-91 -47 20 -13 L60 -59 Q-16 -133 -12 -140 Q40 -129 68 -79 Q27 -143 52 -138 Q79 -121 87 -65 L128 -35 Q127 -18 76 -19 L57 32 117 60 115 71 30 62 -16 27 -84 49 -127 89 -136 78Z',cream);
        draw('M-105 31 Q-63 -26 -25 7 Q-6 29 -63 84 L-7 86 -3 99 -93 103 -81 44',pale);dot(-107,9,18,cream);dot(91,-42,6,ink);break;
      case 13:
        dot(0,-99,32,null,pale,13);draw('M0 -66 V118 M-74 -48 H74 M-108 18 Q-106 85 0 112 Q102 82 108 18',null,gold,19);
        for(const s of [-1,1]){g.save();g.scale(s,1);draw('M73 35 L119 -7 132 52 100 31Z',gold);g.restore();}break;
      case 14:
        dot(0,5,198,gold);dot(0,5,177,bg);dot(0,5,123,null,gold,4);
        at(0,5,1,()=>spokes(24,j=>{draw('M0 -122 V-97',null,pale,j%2?3:7);if(!(j%2))words(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][j/2],0,-134,34,pale,70);}));
        draw('M-6 0 L88 79 -4 12Z',ink);dot(0,5,17,gold);words('TIME & TIDE',0,238,31,cream,337);break;
      case 15:
        draw('M-100 -99 Q0 -79 100 -99 V0 Q100 95 0 138 Q-100 95 -100 0Z',cream,gold,8);
        draw('M-16 -87 H16 V128 L0 134 -16 128Z M-98 -27 H98 V4 H-98Z',red,null);at(0,-93,.86,crown);break;
    }
    g.restore();
  }
}
