// Seven Motors • walnut, Smiths-style instruments and a drilled rally wheel.
// The fascia is printed once. Only the two pointers and the steering column
// move; no texture uploads, DOM instruments or second camera per frame.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';
const {PI,cos,sin,abs,min}=Math;
const ink=0x17171b,ivory=0xffedc9,chrome=0xe3e2dc,brass=0xd7a045;
const metal=[.24,.78,0],polish=[.17,.23,0],leather=[.48,.05,0],lit=[.5,0,4];
export const tailoring={coat:0x263243,skin:0x935840,hair:0x1e1717,glove:0x45221c,welt:0xb58252,cuff:0x554431};
const liveries={
 local:[0xd69825,0x995c42,0x201617,0x512918,0xd1975d,0x392b22],
 queen:[0x14d8b4,0xeebba0,0xdfd9cf,0x13121b,0x615a68,0xf7eeee],
 freddie:[0xffcc08,0xc88f6c,0x20181a,0x27191b,0xcba24e,0xc62d23],
 amy:[0x211b2b,0xd99770,0x16111b,0x281a24,0xb9404a,0xcc2141],
 will:[0x8e1835,0xd9a481,0x4b2b1e,0x552d1f,0xd5aa62,0xfff3db],
 charlie:[0x373642,0xf3c8ac,0x211d22,0x3a3233,0x99877c,0xfaf6eb]
};
// Dye the occupied seat and the close-up gloves together only on cast swaps.
function tailor(meshes){
 const keys=Object.values(tailoring),swatches=meshes.map(o=>{
  const attr=o.geometry.attributes.color,c=new T.Color(),ids=keys.map(()=>[]);
  for(let i=0;i<attr.count;i++){
   const id=keys.indexOf(c.fromBufferAttribute(attr,i).getHex());if(id>=0)ids[id].push(i);
  }
  return {attr,ids};
 });
 let current;
 return hero=>{
  const colours=liveries[hero]||liveries.local;if(colours===current)return;current=colours;
  const palette=colours.map(v=>new T.Color(v));
  for(const {attr,ids} of swatches){
   ids.forEach((indices,j)=>{const c=palette[j];for(const i of indices)attr.setXYZ(i,c.r,c.g,c.b)});attr.needsUpdate=true;
  }
 };
}
const sweep=4.62;
function printFascia(kind){
 const canvas=document.createElement('canvas');canvas.width=2560;canvas.height=400;
 const c=canvas.getContext('2d');c.scale(2,2);c.translate(640,100);
 c.textAlign='center';c.textBaseline='middle';
 function gradient(y,h,...stops){const g=c.createLinearGradient(0,y,0,y+h);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g}
 function box(x,y,w,h,col,r=0){c.fillStyle=col;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fill()}
 function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
 function text(s,x,y,font,col){c.fillStyle=col;c.font=font;c.fillText(s,x,y)}
 const bright='#fff2cc',black='#100e0d',steel=gradient(-80,160,'#16161d','#fff0cc','#766851','#171719','#b6a797','#f8e7bf');
 // Book-matched grain under the padded top rail.
 box(0,0,1280,200,gradient(-100,200,'#210f08','#754125','#984822','#6b3117','#33150d'));
 for(let j=0;j<385;j++){
  c.beginPath();c.strokeStyle=j%3?'rgba(38,6,4,.26)':'rgba(255,169,78,.145)';c.lineWidth=.35+.28*(1+sin(91*j));
  for(let x=-650;x<=650;x+=5){
   const a=abs(x),y=j*.62-120;
   c.lineTo(x,y+5*sin(a*.025+y*.17)+2*sin(a*.076+y*.47)+sin(a*.2+y)+8*sin(a*.012+y*.06)+sin(j*35));
  }c.stroke();
 }
 box(0,0,1280,200,gradient(-100,200,'#120b08e6','#130a0733','#ffd89b0f','#160b0866','#0e0704bd'));
 for(const y of [-92,91])box(0,y,1280,2,'#daa366');
 if(kind){
  const hot=kind==='hatch',cab=kind==='cab';
  box(0,0,1280,200,gradient(-100,200,'#0b1019',cab?'#3f4144':hot?'#2a2932':'#505b67','#141c22'));
  for(let j=-90;j<=90;j+=3)box(0,j,1280,1,'#080c134a');
  const accent=cab?'#ffb427':hot?'#ff392e':'#f7ede0';
  for(const y of [-88,88])box(0,y,1280,3,accent);
  text(cab?'CARRIAGE  •  482':hot?'G T I   /   1 6 V':'W E S T   E N D',-289,70,'bold 12px monospace',accent);
 }
 function dial(x,y,r,max,step,title,fixed){
  c.save();c.translate(x,y);
  dot(0,3,r+4,'#241107');dot(0,0,r+2,black);dot(0,0,r,gradient(-r,r*2,'#edeadd','#5e5044','#1f2029','#fffbdd','#64564a'));
  dot(0,0,r-3,'#161211');dot(0,0,r-5,gradient(-r,r*2,'#2c3036','#928671','#f2deae','#1a100a'));
  dot(0,0,r-7,gradient(-r,r*2,'#04070a','#1c2121','#080a0b'));
  c.save();c.rotate(-sweep/2);
  const ticks=max/step*5;
  for(let j=0;j<=ticks;j++){
   const warn=title==='RPM'&&j>=30||title==='FUEL'&&j<3;
   box(0,13-r,j%5?1.15:2.6,j%5?5:9,warn?'#ff4925':bright);c.rotate(sweep/ticks);
  }c.restore();
  for(let j=0;j<=max;j+=step){
   const a=sweep*(j/max-.5),v=r*.638;
   text(title==='FUEL'?['E','½','F'][j]:j,v*sin(a),-v*cos(a)+1,`bold ${r>60?13:9}px Arial`,bright);
  }
  text(title,0,title==='M P H'?-21:r*.43,`bold ${r>60?10:7}px Arial`,bright);
  if(title==='M P H'){
   box(0,18,48,11,'#070606',1);
   for(const [i,n] of [...'001967'].entries()){
    box(i*8-20,18,7,10,i===5?bright:'#2e2a26');text(n,i*8-20,18.5,'bold 9px monospace',i===5?black:bright);
   }
  }else if(title==='RPM')text('× 1000',0,-16,'8px Arial',bright);
  if(fixed!=null){c.rotate(fixed);box(0,-r*.27,2,r*.84,'#ff783d');dot(0,0,4,steel)}
  c.restore();
 }
 dial(329,-9,85,80,10,'M P H');dial(69,-4,71,7,1,'RPM');dial(-70,-4,46,2,1,'FUEL',.95);
 // Horizontal period wireless, pinstriped speaker, ivory piano keys.
 box(-286,0,246,109,black,11);box(-286,0,240,103,steel,10);box(-286,0,234,95,black,8);
 box(-286,-13,166,42,'#cb9357',3);box(-286,-13,162,38,'#231b18',2);
 for(let j=0;j<51;j++)box(-361+3*j,-16,1,j%5?5:11,bright);
 text('88     90     92     94     96     98     100     102     104',-286,-5,'bold 7px Arial',bright);
 box(-278,-13,2,36,'#ff452b');for(let j=-2;j<=2;j++)box(-286+j*28,26,24,15,j?'#eed6ad':'#bd361d',2);
 for(const s of [-1,1]){dot(-286+s*99,0,14,steel);dot(-286+s*99,0,10,'#141417')}
 for(let j=0;j<15;j++)box(-595+j*10,0,4,69-abs(7-j)*6,black,2);
 const badge=({hatch:'GTi',van:'SWIFT',cab:'TAXI'})[kind]||'Seven';
 text(badge,552,-3,'italic bold 38px Georgia','#27140d');text(badge,551,-5,'italic bold 38px Georgia',bright);
 text('M O T O R S    •    L O N D O N',551,21,'bold 7px Arial',bright);
 for(const x of [196,457])for(let j=-1;j<=1;j++){
  dot(x,30*j,10,steel);dot(x,30*j,8,black);dot(x,30*j,6,['#de391f','#218b66','#efab37'][j+1]);dot(x-1,30*j-2,2,'#ffedaf');
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map;
}
function column(b){
 // Slim mahogany rim, fluted chrome inlay, three drilled aluminium spokes.
 const r=.164;
 b.hoop(0,0,0,r,.014,0x722a12,polish,false,92);b.hoop(0,0,.013,r,.00125,brass,metal,false,92);
 for(let j=0;j<16;j++){
  const a=j*PI/8;b.ball(r*cos(a),r*sin(a),.013,.0036,.0036,.0018,ivory,metal,10);
 }
 for(const a of [0,PI,-PI/2]){
  const x=cos(a),y=sin(a);
  b.box(x*.09,y*.09,.001,.139,.028,.008,chrome,metal,.003,0,0,a);
  for(let j=0;j<4;j++){
   const d=.061+j*.025,s=.008-j*.0009;
   b.ball(x*d,y*d,.005,s,s,.0013,ink,leather,14);b.hoop(x*d,y*d,.005,s,.0009,0x82736a,metal,false,14);
  }
 }
 b.ball(0,0,.006,.043,.043,.022,chrome,metal,32);b.hoop(0,0,.022,.034,.003,ink,leather,false,48);
 b.ball(0,0,.023,.032,.032,.012,0x07362d,polish,32);b.hoop(0,0,.028,.03,.0015,brass,metal,false,42);
 for(const s of [-1,1])for(let j=0;j<3;j++)b.box(s*.021,.006-j*.004,.033,.013-j*.002,.002,.002,ivory,metal,0,0,0,s*.21);
 b.box(0,.012,.036,.019,.0045,.002,ivory,lit);b.box(.001,-.002,.036,.0045,.027,.002,ivory,lit,0,0,0,-.487);
}
function grip(b,s){
 const {glove,welt}=tailoring,hide=[.45,.08,5];
 // Each gauntlet wraps around the wood. Fingers hook onto the far side;
 // the thumb, padded back, stitched ribs and wrist strap face the driver.
 b.ball(.009*s,.001,.021,.034,.049,.027,glove,hide,26);
 for(let j=0;j<4;j++){
  const y=.037-j*.023,r=.0119-j*.00043;
  b.pipe([[s*.016,y,.029],[s*.035,y,.016],[s*.028,y,-.011],[s*.011,y,-.024],[-s*.009,y,-.019]],r,glove,hide,false,10);
  b.ball(.025*s,y,.031,.018,r,.012,glove,hide);
  b.ball(.026*s,y,.043,.004,.004,.0017,ink,leather,10);
 }
 for(let j=-1;j<=1;j++)b.pipe([[s*(j*.008+.008),-.029,.044],[s*(j*.009+.008),0,.049],[s*(j*.008+.007),.03,.043]],.00073,welt,leather);
 b.pipe([[s*.008,-.03,.026],[-s*.018,-.005,.026],[-s*.03,.022,.019],[-s*.023,.05,.013]],.0138,glove,hide,false,12);
 b.ball(-s*.023,.05,.013,.0139,.014,.014,glove,hide);
 b.pipe([[-s*.029,.006,.034],[-s*.035,.024,.031],[-s*.03,.046,.026]],.00074,welt,leather);
}
function sleeve(b,s){
 const {coat,glove,welt,cuff}=tailoring;
 // Closed rolled edges on the sleeve and the shirt under it. Let the
 // forearms pivot separately, so the hands stay planted on the rim.
 function band(rows,col){
  b.grid(rows.map(([d,r])=>Array.from({length:24},(_,i)=>{
   const a=i*PI/12;return [r*cos(a)+s*.24*d,r*sin(a)*.66-d*.75,r*sin(a)*.75+d*.66];
  })),col,leather,true);
 }
 band([[-.012,.028],[.011,.036],[.064,.037]],glove);
 band([[.023,.036],[.024,.038],[.036,.038],[.037,.036]],welt);
 b.ball(-s*.008,.002,.049,.007,.007,.005,brass,metal);
 band([[.05,.036],[.05,.042],[.053,.044],[.078,.046]],cuff);
 band([[.066,.044],[.066,.051],[.071,.055],[.08,.056],[.084,.054],[.12,.059],[.139,.063],[.147,.061],[.265,.077]],coat);
 for(const d of [.085,.108])b.ball(-s*.007,.04-d*.75,.041+d*.66,.007,.006,.005,brass,metal);
}
// Distinctive dashboard furniture on the street fleet. Start the counter
// when the player gets in, not when the world starts. No per-frame textures.
function streetCabin(body,Shell,coat){
 const plaque=new T.Group();body.add(plaque);plaque.position.set(-.032,.966,-.458);plaque.rotation.x=-.12;
 const bezel=new Shell();bezel.box(0,0,-.006,.221,.088,.049,ink,leather,.012);
 bezel.box(0,-.053,-.022,.09,.032,.033,ink,leather,.006);
 for(const x of [-.093,.093])bezel.ball(x,.013,.018,.004,.004,.004,chrome,metal);
 bezel.mesh(plaque,coat,'Street fleet • cab plate',false);
 const canvas=document.createElement('canvas');canvas.width=480;canvas.height=170;
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const screen=new T.Mesh(new T.PlaneGeometry(.174,.062),new T.MeshBasicMaterial({map}));screen.position.z=.019;plaque.add(screen);
 let previous;
 return (m,seated)=>{
  plaque.visible=!!m.kind&&seated&&m.kind!=='hatch';if(!plaque.visible)return;
  const cab=m.kind==='cab',count=cab?Math.floor(m.age*2.4)+380:m.id;
  if(previous===m.kind+count)return;previous=m.kind+count;
  c.fillStyle=cab?'#100e0d':'#f9f6ea';c.fillRect(0,0,480,170);
  c.fillStyle=cab?'#ffc145':'#233145';c.fillRect(0,0,480,44);
  c.fillStyle=cab?'#141921':'white';c.font='bold 28px Arial';c.fillText(cab?'LONDON   •   METER':'SWIFT   /   DISPATCH',18,32);
  c.fillStyle=cab?'#ed683d':'#182332';c.font='bold 86px monospace';c.fillText(cab?'£'+(count/100).toFixed(2):'EC1 / '+count,13,143);
  if(cab){c.font='bold 29px monospace';c.fillStyle='#ffbd5d';c.fillText('TARIFF',338,95);c.fillText('  2',338,137)}
  map.needsUpdate=true;
 };
}
export function dashboard(body,Shell,coat,driver){
 const face=new T.Group();face.position.set(0,.787,-.424);face.rotation.x=-.35;body.add(face);
 const map=printFascia(),panel=new T.Mesh(new T.PlaneGeometry(1.28,.2),new LitSurface({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.46,roughness:.52}));
 panel.name='Seven • book-matched walnut';face.add(panel);
 const rail=new Shell();rail.box(0,.1,-.023,1.29,.021,.066,ink,leather,.01);
 for(const s of [-1,1])rail.pipe([[-.632,s*.098,.003],[.632,s*.098,.003]],.003,chrome,metal);
 for(const [x,y,r] of [[.329,.009,.085],[.069,.004,.071],[-.07,.004,.046]])rail.hoop(x,y,.001,r,.002,chrome,metal,false,56);
 rail.mesh(face,coat,'Seven • instrument bezels',false);
 function needle(x,y,r,name){
  const b=new Shell();b.box(0,r*.32,.004,.0037,r,.002,0xff4318,[.51,0,1]);
  b.ball(0,0,.005,.008,.008,.004,brass,metal);b.ball(0,0,.008,.006,.006,.003,ink,leather);
  const pointer=b.mesh(face,coat,name,false);pointer.position.set(x,y,0);return pointer;
 }
 const speed=needle(.329,.009,.081,'Seven • mph'),rev=needle(.069,.004,.065,'Seven • revs');
 const mount=new T.Group();mount.position.set(.329,.796,-.299);mount.rotation.x=-.31;body.add(mount);
 const wheel=new Shell();column(wheel);const rim=wheel.mesh(mount,coat,'Seven • steering wheel',false);
 const hands=[-1,1].map(s=>{
  const b=new Shell(),a=new Shell();grip(b,s);sleeve(a,s);
  const hand=b.mesh(mount,coat,s<0?'Left gauntlet':'Right gauntlet',false);
  const arm=a.mesh(hand,coat,'Tailored cuff',false);arm.position.set(s*.009,-.019,.029);
  return {hand,arm,s};
 });
 const dye=tailor([driver,...hands.flatMap(({hand,arm})=>[hand,arm])]);
 let cabin,kind;
 return (m,hero,seated,portrait)=>{
  if(seated&&kind!==m.kind){
   if(kind)panel.material.map.dispose();kind=m.kind;
   panel.material.map=panel.material.emissiveMap=kind?printFascia(kind):map;
  }
  if(seated&&m.kind&&!cabin)cabin=streetCabin(body,Shell,coat);
  cabin?.(m,seated);
  dye(hero);speed.rotation.z=sweep*(.5-min(1,abs(m.speed)*2.23694/80));rev.rotation.z=sweep*(.5-m.rpm/7000);
  rim.rotation.z=-m.lock*2.37;
  hands.forEach(({hand,arm,s})=>{
   hand.visible=seated;if(!seated)return;
   const a=.35+s*rim.rotation.z*.54;
   hand.position.set(s*.164*cos(a),.164*sin(a),0);hand.rotation.z=s*a*.62;
   arm.rotation.z=s*(.08-.77*portrait)-hand.rotation.z*.68;
  });
 };
}
