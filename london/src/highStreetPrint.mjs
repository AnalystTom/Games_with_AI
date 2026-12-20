// Hand-printed ephemera. No photography, brand sheets or downloaded posters.
// Produce the complete type at atlas resolution so both sides of a board are
// readable from the pavement, including the little window-price flashes.
const {PI,sin,cos}=Math;
export function localPrinter(){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
 const g=canvas.getContext('2d'),uv={},cream='#ffeab8',paper='#fff8e3',ink='#131d29',verm='#e23821',lime='#ddf578',navy='#1b3976',pink='#ff5895',jade='#1c5449';
 const rect=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h)};
 const dot=(x,y,r,k)=>{g.fillStyle=k;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill()};
 const poly=(k,...p)=>{g.fillStyle=k;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()};
 const star=(x,y,r,n,k)=>{const p=[];for(let i=0;i<2*n;i++){const a=PI*i/n,v=i%2?r*.756:r;p.push(x+v*cos(a),y+v*sin(a))}poly(k,...p)};
 function label(s,x,y,w,h,k,f='bold',font='Arial'){
  g.save();g.font=f+' 100px '+font;const a=g.measureText(s);
  g.translate(x,y);g.scale(w/(a.actualBoundingBoxRight+a.actualBoundingBoxLeft||a.width),h/(a.actualBoundingBoxAscent+a.actualBoundingBoxDescent||100));
  g.fillStyle=k;g.fillText(s,a.actualBoundingBoxLeft,a.actualBoundingBoxAscent);g.restore();
 }
 let salt=1989;const rand=()=>((salt=Math.imul(1664525,salt)+1013904223|0)>>>0)/4294967296;
 function page(key,x,y,w,h,k,draw){
  g.save();g.translate(x,y);rect(-4,-4,w+8,h+8,k);g.beginPath();g.rect(0,0,w,h);g.clip();draw();
  // Patina: toner dropouts, strips of old sellotape and crease lines.
  for(let i=0;i<w*h/67;i++){
   const a=rand()*w,b=rand()*h;rect(a,b,.34+rand()*1.62,.74+rand()*1.04,i%2?'#fffae73a':'#1b15203a');
  }
  for(let j=0;j<8;j++)rect(rand()*w,rand()*h,.17+rand(),rand()*h*.66,'#1c121410');
  rect(0,h*.489,w,1.73,'#ffeece22');rect(0,h*.489+1.6,w,.84,'#280b0f36');
  const wash=g.createLinearGradient(0,0,w,h);wash.addColorStop(0,'#f8b9660d');wash.addColorStop(.21,'#fff8e400');wash.addColorStop(.87,'#0b092011');wash.addColorStop(1,'#020b1147');
  rect(0,0,w,h,wash);g.restore();uv[key]=[(x+.6)/2048,1-(y+h-.6)/1024,(x+w-.6)/2048,1-(y+.6)/1024];
 }
 const ad=(key,j,k,draw)=>page(key,j*256+5,6,246,374,k,draw);
 ad('ice',0,'#47a8d6',()=>{
  for(let j=-5;j<6;j++)poly('#63c7e0',119,207,120+780*cos(j*.668),207+780*sin(j*.668),120+780*cos(j*.668+.31),207+780*sin(j*.668+.31));
  rect(0,0,246,65,verm);label('ICES',20,10,206,43,cream,'italic 900');
  poly('#91402a',39,194,116,194,78,338);poly('#ffbb58',42,195,110,195,78,326);
  for(let j=0;j<6;j++){let u=6.6*j;poly('#b46b31',43+u,199+j*21,44+u,207+j*21,101-u*.55,220+j*18,103-u*.55,216+j*18)}
  for(let j=0;j<4;j++){dot(57+j*6,181-j*20,18,cream);dot(77+j*2,181-j*20,21,paper);dot(99-j*5,183-j*20,18,cream)}
  poly('#fff7d6',61,119,85,81,80,99,98,123);poly('#6b261d',103,136,131,73,143,77,114,140);
  star(176,219,76,18,'#ffda31');dot(176,219,50,verm);label('99',139,192,74,54,paper,'italic 900');
  rect(0,329,246,45,navy);label('A FLAKE TOO!',16,339,212,23,paper,'italic 900');
 });
 ad('tape',1,'#311e59',()=>{
  for(let i=-7;i<12;i++)poly(i%2?'#7343a4':'#603999',0,i*22,0,i*22+21,246,i*22+241,246,i*22+220);
  label('U K   G A R A G E',13,12,220,23,cream);label('REWIND',9,45,227,59,lime,'italic 900');
  g.save();g.translate(123,171);g.rotate(-.15);rect(-94,-55,188,110,ink);rect(-88,-47,176,72,cream);
  rect(-87,-25,174,12,pink);rect(-87,-13,174,10,verm);rect(-69,-14,138,32,ink);
  for(let x of [-48,48]){dot(x,2,15,paper);dot(x,2,10,ink);dot(x,2,5,paper)}
  rect(-23,-4,46,11,'#58412a');label('SIDE A    •    LONDON  ’99',-81,-44,161,10,ink);g.restore();
  label('12″   /   £2.99',12,254,222,46,paper,'900');rect(0,315,246,59,pink);label('NEEDLE DROP',11,332,224,25,ink);
 });
 ad('evening',2,paper,()=>{
  rect(0,0,246,63,navy);label('LONDON',23,7,201,19,paper,'bold','Georgia');label('EVENING NEWS',8,34,230,19,paper,'bold','Georgia');
  for(const [j,s] of ['LAST','TRAIN','HOME'].entries())label(s,14,82+j*76,218,64,ink,'900');
  rect(0,313,246,5,verm);label('FINAL EDITION',19,332,208,27,verm);
 });
 ad('eggs',3,'#15292a',()=>{
  for(let j=0;j<478;j++)rect(rand()*219,rand()*370,rand()*54,.7,'#fffff819');
  label('All day',19,18,209,38,cream,'italic bold','Georgia');label('BREAKFAST',12,63,222,37,'#ffe37b');
  dot(118,195,84,'#d7d5c1');dot(118,195,73,paper);dot(92,177,36,'#ece6c8');dot(92,177,21,'#fca316');
  for(let i=0;i<29;i++)dot(151+rand()*20,164+rand()*51,7,'#dc6a35');
  for(let j=0;j<2;j++){dot(87,218+16*j,7,'#9d4120');rect(87,211+j*16,52,14,'#b45527');dot(139,218+16*j,7,'#7d3820');rect(90,212+j*16,46,2,'#f38641')}
  label('TEA & TOAST',12,290,222,24,cream);label('£3.50',45,327,156,34,'#ffbd6e','italic bold','Georgia');
 });
 ad('gig',4,'#ef753e',()=>{
  rect(0,9,246,29,ink);label('SATURDAY  7 NOVEMBER',13,15,220,17,paper);
  for(let i=0;i<3;i++)label('STATIC',7,45+i*48,231,44,i===1?paper:ink,'900');
  for(let j=0;j<35;j++){const h=29+Math.pow(sin(j*.447),2)*75*rand();rect(j*7,244-h/2,5,h,ink)}
  label('THE CELLAR',12,309,222,24,ink);label('OLD ST   /   EC1   /   £4',15,343,216,18,ink);
 });
 ad('sun',5,ink,()=>{
  label('JUBILEE',10,16,226,36,cream,'900');label('SOCIAL CLUB',14,64,218,17,cream);
  for(let i=0;i<17;i++){const w=Math.sqrt(1-((i-8)/8.5)**2)*181;rect(123-w*.5,105+i*10,w,8,i<7?'#ffc34b':i<10?'#ed653f':'#b14a83')}
  poly(ink,10,249,80,198,95,204,126,151,171,213,190,179,235,263,242,277,0,277);
  label('NIGHT BUS',9,281,228,47,paper,'italic bold');label('N55   •   11 PM TIL LATE',12,343,222,16,'#f19055');
 });
 ad('return',6,'#ffdd4e',()=>{
  rect(0,0,246,65,ink);label('VIDEO',14,10,216,44,cream,'italic 900');
  label('BACK',9,85,228,60,ink,'900');label('BY 6',9,157,228,60,ink,'900');
  for(let j=0;j<2;j++)poly(verm,36+j*85,270,115+j*85,220,115+j*85,320);
  label('PLEASE REWIND',9,332,228,28,ink);
 });
 ad('local',7,'#e6d6af',()=>{
  label('LOST CAT',12,12,222,39,ink,'900');dot(123,137,80,jade);poly(ink,76,159,67,76,99,98,148,98,180,76,172,159,123,191);
  for(let x of [99,146]){dot(x,127,10,'#efcb4b');rect(x-2,118,4,18,ink)}poly(pink,115,144,131,144,123,151);label('SMUDGE',14,221,218,40,ink);
  label('PLEASE TELL THE CAFÉ',15,275,216,15,ink);
  for(let j=0;j<9;j++){rect(j*28,309,1,65,ink);if(j===2||j===5)rect(j*28,307,28,69,'#443733');else label('S',j*28+7,334,14,22,ink)}
 });
 const enamel=(key,j,k,txt,bottom,reverse=false)=>page(key,j*512+5,397,502,142,k,()=>{
  rect(0,0,502,7,cream);rect(0,135,502,7,cream);rect(0,0,7,142,cream);rect(495,0,7,142,cream);
  const x=reverse?115:26;label(txt,x,24,359,59,paper,'900');label(bottom,x+1,94,350,23,cream);
  g.save();if(reverse){g.translate(502,0);g.scale(-1,1)}poly(cream,396,61,442,61,425,43,441,28,483,71,441,114,426,100,442,82,396,82);g.restore();
 });
 enamel('jubilee',0,'#843b2a','JUBILEE SQ.','SHOPPING PRECINCT    •    EC1');enamel('grocer',1,jade,'OLD STREET','24 HOUR GROCER   /   BUS',true);
 enamel('station',2,navy,'STATION','WAY OUT    /    KING’S CROSS');enamel('vinyl',3,'#4d335a','RECORDS','SOUL   /   GARAGE   /   DUB');
 const plaque=(key,j,k,text,small)=>page(key,j*256+5,559,246,109,k,()=>{
  label(text,13,16,220,45,paper,'bold','Georgia');label(small,18,76,210,14,cream);
 });
 plaque('bin',0,'#142421','LITTER','KEEP LONDON TIDY');plaque('tokens',1,verm,'PHONECARDS','SOLD HERE');plaque('tea',2,jade,'TEA  45p','BY THE POT OR MUG');plaque('no',3,navy,'NO CYCLING','JUBILEE SQUARE');plaque('stamp',4,ink,'EC1','LONDON   /   1977');plaque('hifi',5,navy,'HI-FI','CASSETTES   •   90 MIN');plaque('bus',6,'#b41923','BUS PASS','WEEKLY TICKETS');plaque('refill',7,verm,'RETURN','VIDEOTAPES HERE');
 const board=(key,j,k,text,small)=>page(key,j*512+5,691,502,321,k,()=>{
  label(text,25,17,450,42,paper,'900');label(small,27,73,429,17,cream);
  for(let i=0;i<6;i++){
   g.save();g.translate(48+i*79,190+(i%2)*22);g.rotate((rand()-.5)*.22);rect(-34,-70,77,160,'#30161977');rect(-34,-72,72,155,i%2?paper:'#feec89');
   label(['BASS','CLEAN','LESSONS','WANTED','CLUB','GIG'][i],-28,-61,59,17,ink);
   for(let r=0;r<9;r++)rect(-29,-32+r*9,27+rand()*31,rand()*3+1,'#30302f');for(let r=0;r<7;r++)rect(-25+r*9,53,1,28,ink);dot(-2,-67,4,verm);g.restore();
  }
 });
 board('news',0,jade,'COMMUNITY NOTICES','OLD STREET   •   LOCAL SERVICES');board('club',1,'#891e29','LIVE THIS WEEK','LOCAL BANDS  /  ASK INSIDE');board('jobs',2,navy,'SMALL ADS','ROOMS  /  WORK  /  THINGS FOR SALE');board('cakes',3,'#8c532e','CAFÉ NOTICEBOARD','MEETINGS   /   SWAPS   /   REQUESTS');
 return {canvas,uv};
}

// Printed objects occupy the same index stream as other street furniture and
// use the same depth, rain, culling and character collision survey.
export function printRound({frame,base,solid:m,press:a,light,glow,tills}){
 const dark=0x1d2c2a,iron=0x374243,lime=0xcedbb8,wood=0x8d4f30,oak=0xaf6743,cream=0xfff0c1,brass=0xc69747,white=0xffffff;
 const fix=(f,r=86)=>{m.end(f,r);a.end(f,r);glow.end(f,r)};
 const stop=(f,r,w,d)=>base(f,r,w||r*3,d||w||r*3);
 function bin(f){
  stop(f,.355,1.36);m.turn(f,[[.011,.325,dark],[.116,.345,iron],[.151,.338,dark],[.682,.338,dark],[.711,.352,brass],[.75,.348,dark],[.816,.331,0x121b1a],[.84,.23,0x0c0b0c],[.84,0]],14);
  for(const t of [0,Math.PI]){
   const w=f.at(0,0,t);m.box(w,0,.571,.328,.266,.128,.036,brass);a.panel(w,0,.571,.35,.259,.117,white,'bin',.115);
   m.box(w,-.274,.928,0,.043,.268,.051,dark);
  }
  m.turn(f,[[1.01,.349,iron],[1.055,.352,dark],[1.139,.225,dark],[1.172,.128,dark],[1.19,0]],16);fix(f,76);
 }
 function bench(f){
  for(const s of [-.85,-.28,.28,.85])stop(f.at(s,0),.315,1.23,.882);
  for(const s of [-.881,.881]){
   for(let v of [-.205,.203])m.box(f,s,.228,v,.069,.446,.077,dark);
   m.box(f,s,.401,0,.087,.065,.56,iron);m.bar(f,[s,.2,-.175],[s,.902,-.312],.045,iron);
   m.box(f,s,.617,.036,.062,.053,.48,iron);m.box(f,s,.521,.236,.055,.227,.055,dark);
  }
  for(let j=0;j<5;j++)m.box(f,0,.457,j*.105-.206,2.069,.049,.094,j%2?wood:oak);
  for(let j=0;j<3;j++){
   const y=.581+j*.123,z=-.198-j*.028;m.box(f,0,y,z,2.06,.104,.047,j===0?oak:wood);
   for(const u of [-.88,.88])m.box(f,u,y,z+.029,.02,.02,.01,brass);
  }fix(f);
 }
 function lightTree(f){
  stop(f,.192,.966);
  m.turn(f,[[0,.177,dark],[.12,.181,iron],[.184,.142,iron],[.89,.124,iron],[.952,.099,brass],[.988,.077,iron],[4.13,.066,iron],[4.17,.12,brass],[4.212,0]],10);
  for(let j=0;j<4;j++){
   const s=f.at(0,0,j*Math.PI/2),head=s.at(.514),h=j===1?4.65:4.339;
   m.bar(s,[0,3.666,0],[.514,h-.36,0],.036,iron);
   m.turn(head,[[h-.37,.102,dark],[h-.22,.105,iron],[h-.197,.215,0xf9b258,2.6],[h-.08,.232,0xffdd96,4.3],[h+.166,.218,0xf4b975,1.42],[h+.19,.25,dark],[h+.25,.25,iron],[h+.312,.034,dark],[h+.315,0]],10);
   light(head,h-.045,0,0,0xffa041,-.805);
  }
  light(f,.017,6.1,6.1,0xffa867,.097);fix(f,155);
 }
 for(const [x,z] of [[-27.2,-334.6],[-28.5,-357.4],[-7.23,-366.3],[-35.02,-366.24]])lightTree(frame(x,z));
 for(const [x,z,d] of [[-32.63,-354.97,-1.571],[-32.63,-361.15,-1.571],[-29.8,-333.28,-.04],[-21.67,-365.41,.03]])bench(frame(x,z,d));
 for(const [x,z] of [[-32.63,-357],[-28.08,-333.19],[-23.35,-365.42],[-298.7,-209.89],[-228.18,-214.3]])bin(frame(x,z));
 // Tin pocket signs on the entrance handrails. Leave the central sight-line
 // and every doorway untouched. Rear plates face pedestrians leaving the mall.
 function finger(x,z,ang,key,other){
  const f=frame(x,z,ang);stop(f,.119,.55);
  m.turn(f,[[0,.111,dark],[.14,.115,iron],[.21,.071,dark],[2.763,.052,dark],[2.808,.095,brass],[2.85,.069,brass],[2.907,0]]);
  m.box(f,0,2.449,0,2.247,.696,.098,iron);
  for(const [j,s] of [key,other].entries())a.panel(f.at(0,0,j*Math.PI),0,2.451,.055,2.182,.631,white,s,.379);
  fix(f,116);
 }
 finger(-45.165,-321.451,-.178,'jubilee','grocer');finger(-25.2,-325.2,.132,'jubilee','grocer');
 finger(-268.31,-209.71,.125,'vinyl','station');finger(-146.19,-417.17,3.09,'station','grocer');
 // A cluster, not another mission marker. Trace the old shopping habits by
 // the very different printed board outside each door.
 for(const [i,s] of tills.entries()){
  const f=frame(s.x,s.z,s.dir===1?0:Math.PI),side=i%2?1:-1;
  const ab=f.at(2.382*side,1.312,side*.279);stop(ab,.42,1.62,1.19);
  const sign=['ice','tape','evening','eggs'][i];
  for(let j=0;j<2;j++){
   const b=ab.at(0,0,PI*j);
   for(const k of [-1,1]){
    m.bar(b,[.343*k,.044,.33],[.343*k,1.239,0],.036,wood);
    m.box(b,k*.339,.752,.159,.045,.024,.34,brass);
   }
   m.quad(b.p(-.351,.142,.311),b.p(.351,.142,.311),b.p(.351,1.239,.015),b.p(-.351,1.239,.015),wood);
   a.quad(b.p(-.315,.193,.307),b.p(.315,.193,.307),b.p(.315,1.187,.043),b.p(-.315,1.187,.043),white,sign,.328);
  }
  m.box(ab,0,1.239,0,.772,.056,.088,iron);fix(ab);
  // A local noticeboard with individual tear-off tabs and drawing pins.
  const b=f.at(-side*5.046,.636,side*.047);
  for(let u of [-.69,.69]){stop(b.at(u),.083,.35);m.box(b,u,1.117,0,.049,2.234,.053,iron)}
  m.box(b,0,1.579,0,1.58,1.066,.079,wood);m.box(b,0,2.154,0,1.72,.131,.24,dark);
  a.panel(b,0,1.579,.044,1.483,.954,white,['news','club','jobs','cakes'][i],.322);
  m.box(b,0,2.079,.075,1.45,.021,.084,cream,2.1);stop(b,.584,.9,.372);fix(b,58);
  const signpost=f.at(side*5.612,.337);a.panel(signpost,0,2.296,.022,.668,.298,white,['tokens','hifi','bus','tea'][i],.31);a.end(signpost,58);
 }
 function hoarding(f,idx){
  const colours=['gig','local','sun','return','tape','gig','ice','evening'];
  for(let i=0;i<3;i++){
   const b=f.at((i-1)*1.45,0);stop(b,.201,.687);m.box(b,0,1.26,0,.086,2.52,.124,iron);
  }
  for(const h of [.83,2.407])m.box(f,0,h,0,3.71,.089,.142,dark);
  m.box(f,0,1.61,0,3.672,1.587,.104,0x44332e);
  for(let i=0;i<8;i++){
   const b=f.at(.4282*(i%8-3.5)),Y=i%2?1.451:1.711;
   for(let j=0;j<2;j++)a.panel(b,0,Y+(j?-.307:.272),.068+.0019*i,.432,.677,white,colours[(i+idx+j*3)%8],.134);
   if((i+idx)%3===0)a.panel(b,0,Y-.098,.093,.355,.549,white,colours[(i+idx+6)%8],.166);
  }
  for(let i=-2;i<=2;i++)stop(f.at(i*.67),.293,.734,.523);fix(f,75);
 }
 hoarding(frame(-32.66,-347.05,-PI/2),0);hoarding(frame(-302.21,-209.88,0),3);
}
