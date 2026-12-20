// One lettering book, two atlases. Fit the ink, not the font's line box:
// ascenders, italic overhang and fallback fonts must all clear the frame.
const white='#fffdf4',blue='#064d9c',pink='#ff268d';
export function letter(c,s,x,y,w,h,k=white,font='bold 80px Arial',stroke=0){
 c.save();c.font=font;c.textAlign='left';c.textBaseline='alphabetic';
 const {actualBoundingBoxLeft:l,actualBoundingBoxRight:r,actualBoundingBoxAscent:a,actualBoundingBoxDescent:d}=c.measureText(s);
 c.translate(x-w/2,y-h/2);c.scale(w/(r+l),h/(a+d));c.fillStyle=c.strokeStyle=k;
 if(stroke){c.lineWidth=stroke;c.lineJoin='round';c.strokeText(s,l,a)}c.fillText(s,l,a);c.restore();
}
// Survey peg inside each unit, stock room, joinery, shopwriting. Deliberately
// not part of the random trade pool: one address per chain on this walk.
export const addresses=[
 [-60,-323,2,'#0066af','GREGGS'],[-41,-323,9,'#092f79','Boots'],[-66,-323,15,'#63193d','Sainsbury’s'],
 [-297,-211,7,'#132022','M&S'],[-278,-211,0,'#182228','Waterstones'],
 [-147,-416,6,'#861433','COSTA'],[-167,-416,0,'#064187','WHSmith'],
 [-173,-105,15,'#144481','TESCO'],[-152,-105,8,'#171419','hmv']
];
export function fascia(c,name,k){
 const word=(...v)=>letter(c,...v),bar=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const bg=name==='TESCO'?'#f5f6ed':k;
 bar(0,0,400,84,bg);
 const g=c.createLinearGradient(0,0,0,84);
 for(const [t,col] of [[0,'#0d132940'],[.45,'#edefff08'],[1,'#0c09192e']])g.addColorStop(t,col);
 bar(0,0,400,84,g);c.shadowColor='#07031377';c.shadowOffsetY=1.2;
 if(name==='GREGGS'){
  for(let j=0;j<4;j++)bar(153+18*(j%2),16+27*(j>>1),15,24,'#ffbd20');
  word(name,286,42,172,39,white,undefined,2);
 }else if(name==='Boots'){
  // Sloping copperplate: looped B, paired counters, long crossed t & return swash.
  c.transform(1.2,-.06,-.35,1,103,13);c.fillStyle=c.strokeStyle=white;
  c.lineWidth=4.5;c.lineCap='round';c.lineJoin='round';
  c.stroke(new Path2D('M14 31 C-17 7 68 -5 57 18 Q53 26 33 29 C90 24 12 79 5 49 Q4 42 17 41 M15 55 Q28 38 33 15 M59 45 C52 71 84 48 80 34 C76 21 61 33 59 45 M74 30 Q78 42 94 32 M89 45 C82 71 114 48 110 34 C106 21 91 33 89 45 M105 30 Q115 48 132 24 L121 49 C115 67 141 47 152 31 C145 37 173 57 142 55 Q137 54 142 49 M120 23 L188 18 M39 61 Q78 56 162 64'));
  c.lineWidth=7;c.stroke(new Path2D('M19 52 L32 18 M61 49 Q61 38 68 33 M91 49 Q91 38 98 33 M125 45 L138 15 M153 37 L156 47'));
 }else if(name==='Sainsbury’s'){
  word(name,147,44,226,51,'#ff831e','bold 80px Georgia');word('Local',320,41,95,37);
 }else if(name==='M&S')word(name,200,42,143,51,white,'500 80px Arial',3);
 else if(name==='Waterstones'){
  word(name.toUpperCase(),200,42,314,36,'#ffedbf','80px Times New Roman',1);
  for(let y of [9,74])bar(7,y,386,1,'#d3b17d');
 }else if(name==='COSTA'){
  word(name,199,42,215,46,white,undefined,3);
  for(let i=-1;i<=1;i++){
   c.save();c.translate(337+i*12,42-Math.abs(i)*5);c.rotate(i*.59);c.fillStyle='#efb178';c.beginPath();c.ellipse(0,0,5,11,0,0,7);c.fill();bar(-.7,-9,1.4,18,k);c.restore();
  }
 }else if(name==='WHSmith'){
  word(name,199,41,235,49,white,'bold 80px Times New Roman');
 }else if(name==='TESCO'){
  word(name,121,34,151,38,'#db1630','bold 80px Georgia',1.5);
  for(let j=0;j<5;j++){const x=41+32*j;c.fillStyle=blue;c.fill(new Path2D(`M${x} 68 l8 -9 h24 l-8 9Z`))}
  word('express',277,48,138,36,blue,'italic bold 80px Arial');
 }else if(name==='hmv'){
  c.lineWidth=12;c.lineJoin=c.lineCap='round';c.strokeStyle=pink;
  c.stroke(new Path2D('M134 18 V66 M134 45 C134 22 163 23 163 43 V66 M184 33 V66 M184 45 C184 23 212 23 212 44 V66 M212 44 C212 23 240 23 240 44 V66 M259 33 L274 66 L289 33'));
 }
}
