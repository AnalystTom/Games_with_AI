import * as T from 'three';
import {LitSurface} from './pbr.mjs';
import {dice,choose,PI,TAU} from './lostMesh.mjs';
import {paintBoards} from './lostSigns.mjs';

// Tileable value noise. Generating the low octaves on their own grids keeps
// broad tide marks independent of the pixel scale and of any UV seams.
function field(n,r,layers) {
  const a=new Float32Array(n*n);
  for(const [u,v,gain] of layers) {
    const src=Float32Array.from({length:u*v},()=>r(-gain,gain));
    for(let y=0,i=0;y<n;y++) {
      const yy=y*v/n,row=Math.floor(yy),p=row*u,q=(row+1)%v*u,b=yy-row;
      for(let x=0;x<n;x++,i++) {
        const xx=x*u/n,j=Math.floor(xx),k=(j+1)%u,t=xx-j;
        a[i]+=((1-t)*src[p+j]+t*src[p+k])*(1-b)+((1-t)*src[q+j]+t*src[q+k])*b;
      }
    }
  }
  return a;
}
function paper(n,h=n) {
  const c=document.createElement('canvas'); c.width=n; c.height=h;
  return c.getContext('2d',{willReadFrequently:true});
}
function map(g,raw=false,aniso=4) {
  const m=new T.CanvasTexture(g.canvas);
  if(!raw)m.colorSpace=T.SRGBColorSpace;
  m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=aniso;return m;
}
function stamp(g,r,scale=1,scrub=false) {
  const n=g.canvas.width,D=g.getImageData(0,0,n,n),d=D.data;
  const f=field(n,r,[[4,4,14],[10,10,14],[25,25,13],[66,66,11],[140,140,9]]);
  for(let i=0,p=0;i<f.length;i++,p+=4) {
    const a=(f[i]+r(-14,14))*scale;
    const k=scrub&&a<-34? .5:1;
    d[p]=d[p]*k+a;d[p+1]=d[p+1]*k+a;d[p+2]=d[p+2]*k+a*.89;
  }
  g.putImageData(D,0,0);return g;
}
function timber(r) {
  const n=512,g=paper(n),D=g.createImageData(n,n),d=D.data;
  const grain=field(n,r,[[3,12,23],[9,105,20],[8,345,22],[33,220,20],[6,24,10]]);
  const warp=field(n,r,[[3,6,3.5],[9,14,2.1],[35,40,.75]]);
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++) {
    const h=y+warp[i],v=grain[((Math.floor(h)+n)%n)*n+x];
    const w=v-Math.pow(.5+.5*Math.cos(h*TAU/8),6)*38+r(-15,15);
    d.set([208+w,192+w,171+w,255],4*i);
  }
  g.putImageData(D,0,0);
  for(let j=0;j<1100;j++) {
    const x=r(0,n),y=r(0,n);g.fillStyle=choose(r,['#fff4e352','#27100549','#1d160f73']);g.fillRect(x,y,r(2,60),r(.4,1.6));
  }
  for(let j=0;j<10;j++) {
    const x=r(25,n-25),y=r(10,n-10);g.strokeStyle='#32190776';
    for(let i=0;i<4;i++){g.beginPath();g.ellipse(x,y,i*6+4,i*1.2+1,0,0,TAU);g.stroke();}
  }
  return g;
}
function plaster(r) {
  const g=paper(512);g.fillStyle='#e5dfd4';g.fillRect(0,0,512,512);
  function crack(x,y,dx,n) {
    g.beginPath();g.moveTo(x,y);for(let i=0;i<n;i++){x+=dx+r(-3,3);y+=r(-2,6);g.lineTo(x,y);}
    g.strokeStyle='#48312957';g.lineWidth=r(.4,1.2);g.stroke();
    if(n>8){crack(x,y,dx*.2-1,n*.64);crack(x,y,2,n*.55);}
  }
  for(let i=0;i<6;i++)crack(r(0,450),r(0,400),r(-2,2),18);
  return stamp(g,r,1.07);
}
function coursing(r,kind) {
  const road=kind==='street',brick=kind==='brick',tile=kind==='roof';
  const n=road?1024:512, g=paper(n),h=paper(n),rough=road?paper(n):null;
  const rows=road?24:tile?13:brick?16:9,dh=n/rows;
  g.fillStyle=tile?'#291d17':road?'#473e38':brick?'#9b8a71':'#766d5e';g.fillRect(0,0,n,n);
  h.fillStyle='#484848';h.fillRect(0,0,n,n);
  for(let j=0;j<rows;j++) {
    const cols=road?Math.floor(r(12,18)):brick?6:tile?12:Math.floor(r(4,7));
    const y=j*dh;let x=(road?-r(.076,.91):j%2===0?0:-.5)*n/cols;
    const stop=x+n;
    for(let k=0;k<cols;k++) {
      const w=k===cols-1?stop-x:road?(stop-x)/(cols-k)*r(.694,1.307):n/cols*(tile||brick?1:r(.79,1.21));
      const v=Math.floor(road?r(130,215):tile?r(145,228):brick?r(132,215):r(167,222));
      const warm=r(-9,14),edge=road?2.7:tile?1:1.65,dark=r(124,185)|0;
      const P=new Path2D();
      if(!tile) {
        const rough=road?5.2:brick?1:2.4,c=road?r(6,15):r(2,6),b=x+edge,e=x+w-edge,t=y+edge,u=y+dh-edge;
        P.moveTo(b+c,t);P.lineTo(e-c,t+r(-rough,rough));P.quadraticCurveTo(e,t,e,t+c);
        P.lineTo(e+r(-rough,rough),u-c);P.quadraticCurveTo(e,u,e-c,u);
        P.lineTo(b+c,u+r(-rough,rough));P.quadraticCurveTo(b,u,b,u-c);P.lineTo(b+r(-rough,rough),t+c);P.quadraticCurveTo(b,t,b+c,t);P.closePath();
      } else P.roundRect(x+edge,y-1,w-edge*2,dh-r(.1,3),[0,0,3,3]);
      for(const off of [0,n]) {
        if(off && x>0)continue;
        for(const a of [g,h]) {
          a.save();a.translate(off,0);
          const gradient=a.createLinearGradient(0,y,0,y+dh);
          const tone=b=>a===h?`rgb(${b+dark},${b+dark},${b+dark})`:`rgb(${v+b+warm},${v+b-6},${v+b-warm-15})`;
          gradient.addColorStop(0,tone(tile?-71:25));gradient.addColorStop(.19,tone(tile?-25:4));gradient.addColorStop(.82,tone(tile?18:0));gradient.addColorStop(1,tone(tile?5:-45));
          a.fillStyle=gradient;a.fill(P);a.lineWidth=road?4:2;a.strokeStyle=a===h?'#68686890':'#2f201629';a.stroke(P);a.restore();
        }
      }
      x+=w;
    }
  }
  stamp(g,r,road?1.45:tile?.78:1.04);stamp(h,r,.48);
  if(rough) {
    const stains=field(n,r,[[3,4,64],[8,9,51],[17,20,35],[49,41,18],[140,123,12]]);
    const D=g.getImageData(0,0,n,n),R=h.getImageData(0,0,n,n);
    for(let i=0,p=0;i<stains.length;i++,p+=4) {
      const moist=Math.max(0,Math.min(1,(stains[i]-19)/43)),wet=1-moist*.32;
      D.data[p]*=wet;D.data[p+1]*=wet;D.data[p+2]*=wet;
      R.data[p+1]=Math.min(255,248-173*moist+r(-16,10));
    }
    rough.putImageData(R,0,0);g.putImageData(D,0,0);
  }
  return {map:map(g,false,8),bumpMap:map(h,true),bumpScale:road?.032:tile?.017:.028,...(rough?{roughnessMap:map(rough,true)}:{})};
}
function panes(r) {
  const g=paper(512);g.fillStyle='#0c1014';g.fillRect(0,0,512,512);
  for(let j=-1;j<14;j++)for(let k=-1;k<7;k++) {
    const x=(k+(j%2)*.5)*512/6,y=j*512/12;
    const a=r(.915,1.085),tint=r(-5,5);
    g.beginPath();g.moveTo(x,y-39.8);g.lineTo(x+39.8,y);g.lineTo(x,y+39.8);g.lineTo(x-39.8,y);g.closePath();
    g.fillStyle=`rgb(${81*a+tint},${95*a},${94*a-tint})`;g.fill();
  }
  return stamp(g,r,.58);
}
function silk(r) {
  const g=paper(256);g.fillStyle='#d4c9b5';g.fillRect(0,0,256,256);
  for(let i=0;i<256;i+=4){g.fillStyle='#4c281426';g.fillRect(i,0,2,256);g.fillRect(0,i,256,1);}
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    g.save();g.translate(i*128+64,j*128+64);
    for(let k=0;k<8;k++) {
      g.rotate(PI/4);g.beginPath();g.moveTo(0,-56);g.quadraticCurveTo(24,-39,0,-4);g.quadraticCurveTo(-24,-39,0,-56);g.fillStyle='#70553899';g.fill();g.strokeStyle='#fff2b7ca';g.lineWidth=3;g.stroke();
    }
    g.restore();
  }
  return stamp(g,r,.57);
}
export function makeMaterials() {
  const r=dice(1354),M={};
  function add(id,unit,opts={}) {
    const m=new LitSurface({roughness:.91,side:T.DoubleSide,vertexColors:true,...opts});
    m.userData.unit=unit;M[id]=m;return m;
  }
  const wood=map(timber(r)),lime=map(plaster(r));
  add('wood',[2.75,1.4],{map:wood,bumpMap:wood,bumpScale:.009});
  add('lime',[3,3],{map:lime,bumpMap:lime,bumpScale:.01});
  add('stone',[4,3],coursing(r,'stone'));
  add('roof',[2.32,2.32],coursing(r,'roof'));
  add('brick',[1.54,1.45],coursing(r,'brick'));
  add('street',[3.64,3.64],{...coursing(r,'street'),roughness:.93});
  add('silk',[.65,.65],{map:map(silk(r))});
  add('metal',null,{roughness:.44,metalness:.34});
  const glass=map(panes(r));
  add('glass',[1.04,1.43],{map:glass,roughness:.139,metalness:.12});
  add('lit',[1.04,1.43],{map:glass,emissiveMap:glass,emissive:0xff9939,emissiveIntensity:.23,roughness:.36});
  const board=paper(2048);paintBoards(board);stamp(board,r,.74,true);
  add('paint',null,{map:map(board,false,8),roughness:.67});
  add('wick',null,{emissive:0xff9f33,emissiveIntensity:1.45});
  const blur=paper(128),halo=blur.createRadialGradient(64,64,0,64,64,64);
  for(const [p,a] of [[0,1],[.09,.89],[.25,.51],[.52,.23],[.76,.07],[1,0]])halo.addColorStop(p,`rgba(255,255,255,${a})`);
  blur.fillStyle=halo;blur.fillRect(0,0,128,128);
  const soft=map(blur);
  for(const id of ['shade','glow']) {
    const m=new T.MeshBasicMaterial({map:soft,transparent:true,side:T.DoubleSide,vertexColors:true,depthWrite:false,blending:id==='glow'?T.AdditiveBlending:T.NormalBlending,opacity:id==='glow'?.11:.77});
    m.userData.decal=true;m.forceSinglePass=true;M[id]=m;
  }
  return M;
}
