// Just outside the plane of focus. Two independently blurred, parallax layers
// of foliage frame the view; both are regenerated from the seasonal palette.
let bower=null,edgeTime=0,bowerDelay,lookX=0,lookY=0,leafX=0,leafY=0;
function resizeBower(){
 if(garden&&bower&&(abs(bower.width/width-1)>.1||abs(bower.height/height-1)>.1)){
   clearTimeout(bowerDelay);bowerDelay=setTimeout(()=>paintBower(true),170);
 }
}
function paintBower(instant=false){
 const box=$('leaves');if(!box||!garden)return;
 const old=bower,previousSeed=seed;
 seed=54384+mode*529+season;
 const el=document.createElement('canvas');
 const scale=min(.8,1216/width,1024/height),w=round(width*scale),h=round(height*scale);
 el.width=w;el.height=h;
 const ctx=el.getContext('2d'),src=document.createElement('canvas');src.width=w;src.height=h;let b=src.getContext('2d');
 const autumnGarden=[[0x173b31,0x526b3c,0x9fb76a,0xf2bcbc,0xe4869d],[0x0d2c25,0x164927,0x397431,0x4c9235,0x89a752],[0x461f17,0x732d13,0xac4617,0xdd6a19,0xff9c2b],[0x122333,0x263b57,0x3f5372,0x7288a8,0xcbd9f6]][season];
 const native=[
   [0x2b1c1d,0x48291c,0x943e16,0xc5742f,0xe29c26],
   [0x0c2e23,0x174523,0x326333,0x938342,0xf34868],
   [0x142f31,0x244439,0x375f4b,0x63805b,0x9aad69],
   [0x0e1a28,0x16273d,0x30455a,0x745488,0xe16f9a],
   [0x192220,0x2e3321,0x414b27,0x778139,0xced065]
 ];
 const shade=garden.shore&&season===garden.season?native[mode]:autumnGarden;
 const factor=garden.shore?.97-garden.night*.26:mode===4?.71:1,unit=min(h/660,w/765)*1.12;
 const str=(c,a=1)=>{let v=rgb(c).map(k=>round(clamp(k*factor*a)*255));return `rgb(${v.join(',')})`};
 function leaf(x,y,r,turn,ink,light){
  b.save();b.translate(x,y);b.rotate(turn);b.beginPath();b.moveTo(0,0);
  const t=garden.shore?(mode===2||mode===4?.18:.32):mode===1?.14:.33;
  b.bezierCurveTo(.3*r,-.62*r*t,.72*r,-r*t,r,0);
  b.bezierCurveTo(.64*r,.32*r,.28*r,r*t,0,0);
  let g=b.createLinearGradient(0,0,.72*r,0);g.addColorStop(0,str(ink,.455*light));g.addColorStop(1,str(ink,1.08*light));b.fillStyle=g;b.fill();b.restore();
 }
 for(let j=0;j<2;j++){
  b.clearRect(0,0,w,h);
  for(let dir of [-1,1]){
   b.save();if(dir===1){b.translate(w,0);b.scale(-1,1)}
   const ratio=dir===-1?[.278,.21,.246,.276,.244][mode]:[.189,.292,.224,.213,.281][mode];
   const length=w*ratio*(j?.87:1),depth=h*(dir===-1?.234:.196)*(j?.57:1)*(garden.shore?.87:1);
   const contour=x=>h+unit*24-depth*pow(1-clamp(x/length),.89)+sin(x/length*8.44)*depth*.11;
   for(let k=0;k<31;k++){
    let f=R(-.06,1),x=f*length,y=contour(x)+R(-.1,.49)*depth;
    let l=R(14,26)*unit,o=R(-.122,.141)*depth;
    b.strokeStyle=str(shade[0]);b.lineWidth=R(6,15)*unit;b.beginPath();b.moveTo(x-l,h+unit*40);b.quadraticCurveTo(x-l*.9,y+o,x,y);b.stroke();
    for(let a=0;a<76;a++){
     let [u,v]=disk(),xx=x+u*l*1.66,yy=y+v*l*1.03+o;
     let p=R(0,2.7)+.57*(-v)+(a>51?.48:0);
     const c=shade[clamp(floor(p),0,4)];
     leaf(xx,yy,R(13,34)*unit,R(-2.93,.44),c,R(.76,1.29));
    }
    for(let a=0;a<8;a++){
      let [u,v]=disk();b.globalAlpha=R(.16,.34);b.fillStyle=str(pick(shade.slice(2)),1.42);b.beginPath();b.arc(x+l*u,y+v*l+o,unit*R(3,10),0,TAU);b.fill();b.globalAlpha=1;
    }
   }
   b.restore();
  }
  ctx.filter=`blur(${max(2,(j?6.882:4.596)*unit)}px)`;ctx.drawImage(src,0,0);
 }
 ctx.filter='none';
 el.style.opacity=instant?'1':'0';box.appendChild(el);bower={el,width,height,scale};
 if(!instant){requestAnimationFrame(()=>requestAnimationFrame(()=>el.style.opacity='1'))}
 if(old){if(instant)old.el.remove();else{old.el.style.opacity=0;setTimeout(()=>old.el.remove(),1660)}}
 seed=previousSeed;
}
function driftBower(){
 if(!bower||!garden)return;
 leafX+=(lookX-leafX)*.068;leafY+=(lookY-leafY)*.068;
 let dx=sin(angle-garden.yaw)*1.4+leafX*.44+.23*sin(clock*.532),dy=.47*cos(.65*clock)+leafY*.73;
 if(reduced)dx=dy=0;
 bower.el.style.transform=`translate(${dx.toFixed(3)}%,${(dy+.94).toFixed(3)}%) scale(1.056)`;
}
