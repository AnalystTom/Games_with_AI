// Night Run • bespoke pieces for the existing MakeHuman skeleton. Work in
// bind-pose millimetres. The trims sample the white swatch of peopleWardrobe
// so a fully dressed character is still a single skinned draw, shadows too.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const {sin,cos,PI,abs,round,sign}=Math,TAU=2*PI;
const ink=0x101724,slate=0x303e52,edge=0x596479,gold=0xffae26,oxblood=0x8b2331;
const lime=0xeaff1c,tape=0xd9f4fb,blue=0x093679,white=0xffffff;

export function runner(base){
  return {...base,hair:null,gloves:0x596b87,
    palette:[0xffffff,0xbf2831,0x343d50,0xf5d1b8,0,0xeeeeee,ink]};
}
export function uniform(id){
  const face=[2,1,4][id];
  return {look:'look'+face%2,face:'face'+face,hands:'hands'+(face%4),hair:'short04',shoes:'shoes04',
    height:[1.025,.96,1.01][id],width:[1.05,.98,1.015][id],
    palette:[0xffffff,0x28354b,0x2b3549,[0xfff2ed,0xf2c6a7,0xdba579][id],0x715145]};
}

function pattern(){
  const xyz=[],rgb=[],bones=[],weights=[],faces=[],dye=new T.Color();
  // Fractional joint numbers feather a seam between adjacent spine joints.
  function stitch([x,y,z],joint,colour,light=1){
    const i=xyz.length/3,lo=Math.floor(joint),blend=round(255*(joint-lo));
    xyz.push(x*.001,y*.001,z*.001);bones.push(lo,blend?lo+1:0,0,0);weights.push(255-blend,blend,0,0);
    dye.set(colour);for(const c of [dye.r,dye.g,dye.b])rgb.push(Math.min(255,round(255*c*light)));
    return i;
  }
  function grid(cols,rows,sample,loop=false){
    const stride=loop?cols:cols+1;
    for(let j=0;j<=rows;j++)for(let i=0;i<stride;i++){
      const k=stitch(...sample(i/cols,j/rows,j,i));
      if(j&&i<cols){const next=loop&&i===cols-1?k-i:k+1;faces.push(k-stride,next-stride,k,k,next-stride,next)}
    }
  }
  function box(joint,c,x,y,z,w,h,d,angle=0){
    const pts=[];
    for(let i=0;i<8;i++){
      const u=(i&1?.5:-.5)*w,v=(i&2?.5:-.5)*h;
      pts.push([x+u*cos(angle)-v*sin(angle),y+v*cos(angle)+u*sin(angle),z+(i&4?.5:-.5)*d]);
    }
    for(const side of [[4,5,6,7],[1,0,3,2],[5,1,7,3],[0,4,2,6],[6,7,2,3],[0,1,4,5]])
      grid(1,1,(u,v)=>[pts[side[u+v*2]],joint,c]);
  }
  function cord(points,r,c,joint){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const g=new T.TubeGeometry(curve,points.length*2,r,5),a=g.attributes.position,start=xyz.length/3;
    for(let i=0;i<a.count;i++)stitch([a.getX(i),a.getY(i),a.getZ(i)],joint,c);
    for(const i of g.index.array)faces.push(i+start);
  }
  function finish(base){
    const g=new T.BufferGeometry(),uv=[],n=xyz.length/3;
    for(let i=0;i<n;i++)uv.push(26624,2048);
    g.setIndex(faces);g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.computeVertexNormals();
    g.setAttribute('normal',new T.Int8BufferAttribute(g.attributes.normal.array.map(x=>round(x*127)),3,true));
    g.setAttribute('uv',new T.Uint16BufferAttribute(uv,2,true));g.setAttribute('color',new T.Uint8BufferAttribute(rgb,3,true));
    g.setAttribute('skinIndex',new T.Uint8BufferAttribute(bones,4));g.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true));
    return mergeGeometries([base,g]);
  }
  return {grid,cord,box,finish};
}

// The opening rolls in around the cheekbones. The skirt stays on the
// shoulders when the head turns, and flares into a gathered storm collar.
function hood({grid,cord,box}){
  // height, radius, centre Z, depth, half opening, joint, light
  const sections=[
    [1449,125,2,129,.02,2,.47],[1478,145,3,152,.02,2,.79],
    [1499,142,1,158,.03,2,.98],[1508,133,3,150,.05,2,.52],
    [1526,138,10,153,.17,2.17,1],[1547,120,11,144,.31,2.37,.57],
    [1568,121,13,154,.39,2.59,.9],[1614,109,15,142,.55,2.91,.73],
    [1674,110,19,149,.64,3,1],[1706,108,20,153,.6,3,.95],
    [1725,104,21,155,.44,3,1],[1734,102,21,153,0,3,.89],
    [1776,96,10,146,0,3,.97],[1811,76,4,109,0,3,1.04],
    [1832,46,0,64,0,3,.96],[1840,1,0,1,0,3,.86]
  ];
  function shell(u,j){
    const [y,w,z,d,a]=sections[j],t=(u-.5)*(TAU-2*a),lower=j<7;
    if(j===sections.length-1)return [0,y,0];
    const fold=(lower?6:2)*sin(7*t+.012*y)+2*sin(5*t-.024*y);
    return [-(w+fold)*sin(t),y+(lower?9*sin(t*2+j*.72)+9*cos(t):0),z-(d+fold)*cos(t)];
  }
  grid(40,sections.length-1,(u,v,j)=>[shell(u,j),sections[j][5],0x333c4d,sections[j][6]*(.86+.17*cos(u*TAU*6)+.07*sin(j+u*72))]);
  // Rolled charcoal binding with a thin wine-coloured lining. A raised
  // centre seam and a loop of saffron webbing read from the chase camera.
  for(const s of [-1,1]){
    grid(4,11,(u,v,j,i)=>{
      const [x,y,z]=shell(s<0?1:0,j);
      return [[x+s*(u-.47)*15,y,z+[0,4,6,4,-5][i]],sections[j][5],[oxblood,oxblood,slate,ink,ink][i]];
    });
    cord([[s*59,1551,149],[s*65,1492,157],[s*49,1431,137],[s*56,1378,150]],3.1,ink,2);
    box(2,gold,s*56,1385,152,6,22,6,s*.15);
  }
  for(const s of [-1,1])grid(2,15,(u,v,j,i)=>{
    const [x,y,z]=shell(.5+s*.075,j);
    return [[x+9*u-4.5,y,z-(i===1?4:1)],sections[j][5],i===1?edge:ink];
  });
  box(3,ink,0,1664,-133,32,46,10);box(3,gold,0,1664,-139,13,36,4);
  // Ribbed inner edge frames the eyebrows inside the loose outer shell.
  grid(20,2,(u,v)=>{
    const a=(u-.5)*2.8;
    return [[90*sin(a),1709+51*v-5*sin(a)**2,35+112*cos(a)],3,v===0?slate:ink];
  });
  // A separate fitted face covering, dropping below the chin. Pinch the
  // top hem over the nose rather than wrapping a cylinder across the eyes.
  const folds=[[1511,83,25,104,.6],[1546,89,31,105,.88],[1566,88,37,110,.58],[1587,83,41,113,1],
    [1599,83,42,108,.76],[1618,86,42,115,.95],[1642,89,44,115,.7],[1655,90,44,110,.89],[1662,90,45,111,1]];
  grid(40,folds.length-1,(u,v,j)=>{
    const [y,w,z,d,l]=folds[j],a=u*TAU,peak=Math.pow(Math.max(0,cos(a)),24);
    return [[w*sin(a),y+v*(14*peak+5*sin(3*a))+3*sin(j*.95+a*2),z+d*cos(a)+peak*v*10],3,j===8?edge:0x222834,l];
  },true);
  for(const s of [-1,1]){
    const arm=s>0?7:13;
    // Turn the band back under the fabric so there's no floating edge
    // when seen from underneath a raised arm.
    sleeve(grid,arm,s,1293,50,73,82,ink,20);
    for(const [y,h] of [[1303,12],[1284,5]])sleeve(grid,arm,s,y,h,76,85,gold,20);
    sleeve(grid,arm+1,s,913,57,44,46,ink,14);
  }
}
function sleeve(grid,joint,s,y,h,w,d,c,n){
  const hem=c!==gold;
  grid(n,hem?3:1,(u,v,j)=>{
    const t=u*TAU,r=hem&&(j===0||j===3)?-21:0,k=hem?[.03,0,1,.97][j]:v;
    return [[s*198+(w+r+k*3)*sin(t),y+(k-.5)*h+3*sin(t*3),4+(d+r+k*4)*cos(t)],joint,c,r?.5:.86+k*.14];
  },true);
}

// Custom block lettering laid on the curved patches. Reversing the patch's
// local X as well as Z keeps the back lettering readable, not mirrored.
function patch(grid,side,y,width,height){
  const back=side<0;
  function rect(x0,y0,x1,y1,c,depth,steps=1){
    grid(steps,1,(u,v)=>{
      const x=(x0+u*(x1-x0)-.5)*width,h=(y0+v*(y1-y0)-.5)*height;
      return [[side*x,y+h,side*((back?171:182)+depth-.00089*x*x-h*(back?.071:.23))],2,c];
    });
  }
  rect(-.012,-.045,1.012,1.045,white,0,10);rect(0,0,1,1,blue,2,10);
  // P O L I C E • condensed, open counters and generous stroke weight.
  const glyphs=['tlrm','tlrub','lb','l','tlb','tlmb'];
  const bars={t:[0,.78,1,1],m:[0,.395,.96,.59],b:[0,0,1,.22],l:[0,0,.31,1],r:[.69,.48,1,1],u:[.69,0,1,.52]};
  let x=.055;
  for(let i=0;i<glyphs.length;i++){
    for(const bar of glyphs[i]){
      const [a,b,c,d]=bars[bar];rect(x+a*.14,.147+b*.706,x+c*.14,.147+d*.706,white,5);
    }
    x+=i===3?.077:.168;
  }
}
function cap({grid,box},level){
  const n=[32,20,12][level];
  const rows=[[1709,89,119,ink],[1718,95,124,ink],[1755,97,124,slate],[1763,107,135,ink],
    [1774,113,144,slate],[1804,110,137,0x202d41],[1816,95,123,0x344054],[1822,2,2,ink]];
  grid(n,rows.length-1,(u,v,j)=>{
    const [y,w,d,c]=rows[j],a=u*TAU;
    if(j===rows.length-1)return [[0,y,27],3,c];
    return [[w*sin(a),y+(j>2?12:5)*cos(a),27+d*cos(a)],3,c];
  },true);
  // Curved lacquered peak, diced band and silver cap star.
  grid(n/2,3,(u,v,j)=>{
    const a=(u-.5)*2.9,k=[0,.58,1,1][j];
    return [[(90+14*k)*sin(a),1719-19*k+8*cos(a)-(j===3?6:0),38+(109+61*k)*cos(a)],3,j===2?edge:ink];
  });
  if(level===2)return;
  for(let k=0;k<32;k++)grid(1,1,(u,v)=>{
    const a=(k+u)*TAU/32;return [[98*sin(a),1721+15*(v+k%2)+5*cos(a),27+127*cos(a)],3,tape];
  });
  for(let i=0;i<4;i++)box(3,tape,0,1778,168,12,45,6,i*PI/4);
  box(3,blue,0,1778,173,17,20,4);
}
function vest(p,level){
  const {grid,box,cord}=p,n=[24,16,10][level];
  // A fitted tabard over a dark long-sleeved shirt. Flexible from waist
  // to ribs, but rigid across the chest so the lettering never stretches.
  const rows=[[1013,175,140,22,.48,ink],[1027,189,151,22,.62,ink],[1043,190,154,22,.71,lime],
    [1108,188,155,18,1,lime],[1132,182,157,17,1.17,lime],[1176,181,159,16,1.4,lime],
    [1298,193,165,8,2,lime],[1364,192,166,2,2,lime],[1430,177,145,-3,2,lime],
    [1509,152,108,-8,2,lime],[1535,100,80,-6,2,ink]];
  const curve=a=>sign(a)*abs(a)**.68;
  function row(i,u,pad=0){
    const [y,w,d,z]=rows[i],a=u*TAU;
    const ripple=2.2*sin(8*a+i)+1.7*sin(4*a-2*i);
    return [(w+pad+ripple)*curve(sin(a)),y+(i>7?12*cos(a)**2:0)+3*sin(a*3),(d+pad+ripple)*curve(cos(a))+z];
  }
  grid(n,rows.length-1,(u,v,j)=>[row(j,u),rows[j][4],rows[j][5],.89+.12*cos(4*PI*u)+.11*sin(31*u+j)] ,true);
  grid(n,1,(u,v)=>[row(4+v,u,4),rows[4+v][4],tape],true);
  if(level===2)return;
  for(let k=0;k<24;k++)grid(1,1,(u,v)=>{
    const a=(u+k)/24,[x,y,z]=row(3,a,6);
    return [[x,y-14+24*v,z],1,k%2?blue:white];
  });
  for(const s of [-1,1]){
    sleeve(grid,s>0?7:13,s,1295,42,66,78,tape,level?10:14);
    sleeve(grid,s>0?8:14,s,894,50,40,40,ink,level?8:12);
    // Retroreflective braces wrap right over the shoulders.
    const strap=[[1374,172,105],[1424,151,113],[1470,127,123],[1515,87,130],[1541,25,131],[1542,-28,131],[1518,-98,130],[1485,-125,122],[1439,-152,112]];
    grid(1,strap.length-1,(u,v,j)=>{
      const [y,z,x]=strap[j];return [[s*(x+(u-.5)*42),y,z-Math.sign(z)*(u-.5)*10],2,tape];
    });
    box(2,ink,144*s,1542,1,80,13,46,-s*.08);
  }
  patch(grid,1,1326,301,92);patch(grid,-1,1393,327,100);
  grid(1,4,(u,v,j)=>{
    const [x,y,z]=row(j+5,0,6);return [[x+12*u-6,y,z],rows[j+5][4],ink];
  });
  box(2,slate,0,1470,141,15,32,9);box(2,edge,0,1469,146,6,18,3);
  // Radio at the lapel, moulded top, grille, coiled lead and amber key.
  box(2,ink,108,1431,164,61,98,34,-.09);box(2,slate,108,1430,181,52,80,8,-.09);
  box(2,ink,126,1504,150,9,81,12,-.09);box(2,gold,88,1483,165,13,10,12);
  if(level===0){
    for(let j=0;j<5;j++)box(2,ink,109,1455-7*j,186,41,4,3,-.09);
    box(2,0x67dada,106,1409,186,31,10,2,-.09);
    cord([[118,1473,151],[141,1507,136],[157,1549,84],[158,1556,14],[136,1513,-92]],4,ink,2);
    for(const s of [-1,1]){
      box(2,ink,105*s,1231,165,84,57,23);box(2,slate,105*s,1248,177,88,21,6);
      box(2,edge,105*s,1244,181,9,9,3);
    }
  }
}
export function dress(base,style,level){
  const p=pattern(),{position,skinIndex,skinWeight,color}=base.attributes;
  const smooth=T.MathUtils.smoothstep;
  if(style.gloves){
    hood(p);
    // Colour-block the yoke and cuffs on the original fabric, retaining
    // its seams, occlusion and normal map even in the overhead pose.
    const dye=new T.Color(),trim=new T.Color(0x252d3b);
    for(let i=0;i<position.count;i++){
      const y=position.getY(i),x=abs(position.getX(i));dye.fromBufferAttribute(color,i);
      if(dye.r<.12||dye.g>.045||y>1.6)continue;
      const f=Math.max(smooth(y,1.42-.13*x,1.45-.13*x),1-smooth(y,.93,.955));
      dye.lerp(trim,f);color.setXYZ(i,dye.r,dye.g,dye.b);
      // The walking shirt has a hard break at the underarm. Share the
      // inner gusset between sleeve and chest for the overhead reach.
      const z=abs(position.getZ(i)),joint=position.getX(i)>0?7:13;
      const ease=smooth(y,1.245,1.332)*(1-smooth(y,1.347,1.44))
        *smooth(x,.108,.137)*(1-smooth(x,.157,.206))*(1-smooth(z,.045,.121));
      if(ease>0){
        let arm=0;
        for(let j=0;j<4;j++)if(skinIndex.getComponent(i,j)===joint)arm+=skinWeight.getComponent(i,j);
        arm+=(.42-arm)*ease*.62;
        skinIndex.setXYZW(i,joint,2,0,0);skinWeight.setXYZW(i,arm,1-arm,0,0);
      }
    }
  }else{
    vest(p,level);cap(p,level);
    // Pull the shirt in under the vest, but never shrink the sleeves.
    for(let i=0;i<position.count;i++){
      const y=position.getY(i);
      if(skinIndex.getX(i)>2||y<1||y>1.51)continue;
      const f=1-.2*smooth(y,1,1.07)*(1-smooth(y,1.38,1.51));
      position.setXYZ(i,position.getX(i)*f,y,position.getZ(i)*f);
    }
  }
  return p.finish(base);
}

// Uncurl the gloves only while surrendering. Reuse the baked knuckles
// rather than adding a second hand mesh or a second skeleton. Upload just
// this range on the half-second transition; a held pose costs nothing.
export function palms(geometry){
  const {position:p,skinIndex}=geometry.attributes,smooth=T.MathUtils.smoothstep;
  let first=p.count,last=0;
  for(let i=0;i<p.count;i++){
    const bone=skinIndex.getX(i);
    if((bone===9||bone===15)&&p.getY(i)<.86){first=Math.min(first,i);last=i}
  }
  const start=3*first,rest=p.array.slice(start,3*last+3),delta=new Float32Array(rest.length);
  for(let i=0;i<rest.length;i+=3){
    const x=rest[i],y=rest[i+1],z=rest[i+2],s=sign(x),thumb=smooth(z,.037,.049);
    const f=smooth(.86-y,0,.067)*thumb,k=smooth(.813-y,0,.067)*(1-thumb);
    const a=.84*k,dx=abs(x)-.191,dy=y-.795;
    delta[i]=s*(dx*(cos(a)-1)-dy*sin(a)+.018*f);
    delta[i+1]=dy*(cos(a)-1)+dx*sin(a);
    delta[i+2]=z*.68*k+.029*f;
  }
  let previous=0;
  return amount=>{
    if(amount===previous)return;
    previous=amount;
    for(let i=0;i<rest.length;i++)p.array[start+i]=rest[i]+amount*delta[i];
    p.clearUpdateRanges();p.addUpdateRange(start,rest.length);p.needsUpdate=true;
  };
}
