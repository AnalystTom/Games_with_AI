// London • The footlights. Patterns in bind-pose mm (+Z faces the audience).
// Keep the player's skin, hands, trouser topology and foot plant. Re-cut the
// complete upper silhouette; everything goes into the existing wardrobe draw.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const {abs,cos,sin,sign,PI,min,max,round,exp}=Math,TAU=2*PI, sides=[-1,1];
const smooth=T.MathUtils.smoothstep, mix=(a,b,t)=>a+(b-a)*t;
const bell=(x,w)=>exp(-(x*x)/(w*w)), power=(x,n)=>sign(x)*abs(x)**n;
const jet=0x151420, coal=0x242431, silk=0xfffcf1, gold=0xf6bf58, shine=0xffecaf;
const sun=0xffc306, saffron=0xdf7908, garnet=0x7c1636, wine=0x400f2a;
const spine=y=>smooth(y,975,1145)+smooth(y,1145,1300);
const torso=([,y])=>spine(y);
const arm=s=>s>0?7:13, leg=s=>s>0?4:10;

// Row profiles have height in column zero. The same interpolation drives
// the fabric, piping and applied embroidery, even through a waist bend.
function at(rows,y){
  let i=1;
  while(i<rows.length-1&&rows[i][0]<y)i++;
  const a=rows[i-1],b=rows[i],t=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);
  return a.map((v,k)=>mix(v,b[k],t));
}
function atelier(){
  const xyz=[],col=[],bones=[],weights=[],ix=[],paint=new T.Color();
  function vertex(p,c,b,light){
    const k=xyz.length/3;
    if(typeof b==='function')b=b(p);
    const i=Math.floor(b),w=round((b-i)*255);
    xyz.push(p[0]*.001,p[1]*.001,p[2]*.001);
    bones.push(i,w?i+1:0,0,0);weights.push(255-w,w,0,0);
    paint.set(c).multiplyScalar(255*light);
    col.push(min(255,round(paint.r)),min(255,round(paint.g)),min(255,round(paint.b)));
    return k;
  }
  function grid(b,c,n,m,sample,loop=false){
    // Collapse a converging row (button poles, curl tips, petals) into a
    // true triangle fan, with a single smooth normal at its apex.
    let row=[],last=[];
    for(let j=0;j<=m;j++){
      for(let i=0;i<(loop?n:n+1);i++){
        const [p,l=1,dye=c]=sample(i/n,j/m,j,i),k=3*row[0];
        const pole=i&&abs(xyz[k]*1000-p[0])+abs(xyz[k+1]*1000-p[1])+abs(xyz[k+2]*1000-p[2])<.0001;
        row[i]=pole?row[0]:vertex(p,dye,b,l);
      }
      if(loop)row[n]=row[0];
      if(j)for(let i=0;i<n;i++){
        if(last[i]!==last[i+1])ix.push(last[i],last[i+1],row[i]);
        if(row[i]!==row[i+1])ix.push(row[i],last[i+1],row[i+1]);
      }
      [last,row]=[row,last];
    }
  }
  // Sweep an elliptical or tapered section along a lock, cord or braid.
  // Carry the reference normal along the bend instead of flipping at a curl.
  function sweep(b,c,points,r,depth=r,n=points.length*2,m=6,ref=[0,0,1]){
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    const normal=new T.Vector3(...ref),side=new T.Vector3(),centre=new T.Vector3();
    grid(b,c,m,n,(u,t,j,i)=>{
      if(!i){
        path.getPoint(t,centre);
        const dir=path.getTangent(t);side.crossVectors(normal,dir);
        if(side.lengthSq()<.0001)side.crossVectors(new T.Vector3(1,0,0),dir);
        side.normalize();normal.crossVectors(dir,side).normalize();
      }
      const w=typeof r==='function'?r(t):r,d=typeof depth==='function'?depth(t):depth;
      if(w<.0001||d<.0001)return [centre.toArray()];
      const a=TAU*u,x=w*sin(a),z=d*cos(a);
      return [[centre.x+side.x*x+normal.x*z,centre.y+side.y*x+normal.y*z,centre.z+side.z*x+normal.z*z],.88+.12*cos(a)];
    },true);
  }
  function oval(b,c,x,y,z,w,h,d,n=10,m=6,tilt=0){
    grid(b,c,n,m,(u,v)=>{
      const t=(v-.5)*PI,a=u*TAU,r=cos(t),dx=w*r*sin(a),dy=h*sin(t);
      return [[x+dx*cos(tilt)-dy*sin(tilt),y+dx*sin(tilt)+dy*cos(tilt),z+d*r*cos(a)],.76+.36*v];
    },true);
  }
  // Section: height, half-width, half-depth, light, Z offset, optional dye.
  function roll(b,c,x,rows,n=16,shape=1){
    grid(b,c,n,rows.length-1,(u,v,j)=>{
      const [y,w,d,l=1,z=0,tint=c]=rows[j],a=TAU*u;
      return [[x+w*power(sin(a),shape),y,z+d*power(cos(a),shape)],l,tint];
    },true);
  }
  function finish(base){
    const g=new T.BufferGeometry(),uv=new Uint16Array(xyz.length/3*2);
    // The atlas's plain white swatch has a matching flat normal tile.
    for(let i=0;i<uv.length;i+=2){uv[i]=26624;uv[i+1]=2048}
    g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.computeVertexNormals();
    g.setAttribute('normal',new T.Int8BufferAttribute(g.attributes.normal.array.map(x=>round(x*127)),3,true));
    g.setAttribute('uv',new T.BufferAttribute(uv,2,true));g.setAttribute('color',new T.Uint8BufferAttribute(col,3,true));
    g.setAttribute('skinIndex',new T.Uint8BufferAttribute(bones,4));g.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true));
    return mergeGeometries([base,g]);
  }
  return {grid,sweep,oval,roll,finish};
}

// Model the head, eyes and all the new hair in *one* continuous field. It
// feathers to identity at the neck so the animated glance keeps its pivot.
function portrait(id){
  const fred=id==='freddie',will=id==='will';
  return ([x,y,z])=>{
    const a=abs(x),f=smooth(y,1530,1580),face=smooth(z,64,115);
    const eye=face*bell(a-31,22)*bell(y-1684,15);
    const nose=face*bell(x,15)*bell(y-1646,19);
    const jaw=bell(y-1594,35),cheek=bell(y-1651,21)*bell(a-46,22);
    const smile=face*bell(a-28,14)*bell(y-1615,14);
    const dx=fred?(.105*cheek-.065*jaw):will?(-.19*jaw-.035*cheek):(.126*cheek+.025*jaw+.2*nose);
    const scale=fred?1.265:will?1.235:1.31;
    const brow=(a-31)*(fred?.008:will?.006:.012)*eye;
    const lift=smile*(fred?8.5+x*.115:will?4.1-x*.105:5.6-x*.202);
    const dy=(y-1684)*eye*(fred?.49:will?.4:1.04)+lift+(will?-3:fred?0:4)*nose;
    const dz=nose*(fred?7:will?15:2)+eye*(will?.8:2)+cheek*(fred?6:will?3:7)+(fred?jaw*5:will?jaw*3:-jaw*9);
    const neck=(1-f)*smooth(y,1480,1546);
    return [x*(1+f*(scale-1+dx+brow)-(will?.09:fred?.035:.17)*neck),
      y+f*((y-1574)*(fred?.116:will?.176:.095)+dy+(will?-.128*jaw*(1620-y):fred?-2*jaw:7*jaw)),
      z+f*((z-30)*(fred?.119:will?.127:.102)+dz)];
  };
}

function expression(p,id,sculpt){
  const {sweep,grid,oval}=p,fred=id==='freddie',will=id==='will';
  const hair=will?0x652817:0x140f17,gloss=will?0xac5529:0x352933;
  const lock=(path,r,d,c=hair)=>sweep(3,c,path.map(sculpt),r,d,path.length<=3?5:11,path.length<=3?4:7);
  // Flash of a stage grin, kept just behind the upper lip.
  if(fred)grid(3,0xfff6df,24,4,(u,v,j)=>{
    const x=(u-.5)*48,t=abs(2*u-1),open=1-.998*t*t;
    return [sculpt([x,1613.6+(v-.44)*8.8*open,141.2-14.7*t*t-.45*cos(TAU*x/9)]),
      [.5,.83,1,.88,.54][j]*(1-.4*t),j===0||j===4?0x7c3633:0xfff2dd];
  });
  for(const s of sides){
    // Different arches and asymmetric expressions: command, curiosity, pathos.
    const lift=fred?(s>0?7:-1):will?(s<0?8:0):(s<0?10:1);
    const arc=fred?[[9,1697,136],[20,1701,137],[36,1705,134],[46,1704,128],[57,1697,113]]:
      will?[[10,1700,137],[23,1705,137],[37,1705,133],[47,1701,126],[57,1697,113]]:
      [[9,1705,136],[20,1707,137],[33,1706,135],[45,1701,129],[54,1694,116]];
    lock(arc.map(([x,y,z],i)=>[x*s,y+lift*(1-i*.21),z+.65]),t=>(fred?5.45:will?4.1:4.75)*sin(PI*t**.64)**.64*(1.17-.35*t),t=>3.65*sin(PI*t)**.5);
    // The white point and shadowed upper lid survive a thumbnail reduction.
    const light=sculpt([s*30-2,1685.6,126.5]);
    oval(3,0xfffcdf,...light,1.55,1.56,1.18,7,4);
    lock([[16*s,1682,126],[24*s,1687,127],[33*s,1688,126.5],[42*s,1685,122],[48*s,1683,118]],t=>1.1*sin(PI*t),1,will?0x74382b:0x412026);
    if(fred){
      if(s===1)oval(3,hair,...sculpt([0,1625,145]),7.6,8.1,6.9,9,5);
      // Heavy, almost square chevron, bevelled across the top lip.
      lock([[-1*s,1626,144],[9*s,1627,143],[20*s,1624,135],[29*s,1618,127],[35*s,1609,118],[37*s,1606,113]],
        t=>10.6*(.72+.38*sin(PI*t**.7))*(1-t**9),t=>8*(1-t**5));
      for(let i=0;i<8;i++){
        const x=1+i*4.1,y=1633-.014*x*x,z=152-.36*x-.0125*x*x;
        lock([[x*s,y,z-6],[(x+2)*s,y-6,z],[(x+5)*s,y-14,z-5]],t=>1.22*sin(PI*t),1,i%3?0x21161d:gloss);
      }
    }else if(will){
      lock([[-.5*s,1625,145],[12*s,1627,140],[23*s,1622,133],[32*s,1616,125],[40*s,1615,116],[44*s,1621,110]],
        t=>8.6*(.38+.72*sin(PI*t**.72))*(1-t*t*t),t=>6.6*(1-t*t));
      lock([[6*s,1630,145],[19*s,1625,139],[31*s,1619,130],[41*s,1616,118]],t=>1.25*sin(PI*t),1,gloss);
      lock([[s*30,1608,116],[s*18,1585,122],[s*13,1568,126],[s*8,1556,122],[s*4,1545,115]],
        t=>14*sin(PI*t)**.7,t=>10*sin(PI*t)**.59);
    }
  }
  if(will){
    oval(3,hair,...sculpt([0,1624,144]),5,5.4,4.2,8,5);
    oval(3,hair,...sculpt([0,1579,122]),28,22,17,12,7);
    lock([[0,1605,133],[0,1590,135],[0,1575,134],[0,1557,127],[4,1533,119]],t=>25*sin(PI*t**.7)**.73,t=>11*sin(PI*t)**.55);
    for(let k=-4;k<=4;k++)lock([[k*4.7,1596,135-.65*k*k],[k*5.4,1583,146-.73*k*k],[k*3.8,1567,140-.45*k*k],[k*1.7+3,1546,123]],
      t=>2.1*sin(PI*t),1.6,k%2?0x8c3c1f:gloss);
  }else if(!fred){
    // A clipped, bristling brush — not a reduced version of the chevron.
    grid(3,hair,18,5,(u,v)=>{
      const a=u*TAU,x=(14-3*v)*power(sin(a),.68);
      return [sculpt([x,1618+16*v+sin(7*a)-2*abs(x/14)*v,141-.029*x*x+(8-v)*power(cos(a),.65)]),.78+.22*v];
    },true);
    for(let k=-5;k<=5;k++)lock([[k*2,1633,144-.09*k*k],[k*2.3,1627,149-.16*k*k],[k*2.7,1617+sin(4*k),148-.2*k*k]],
      t=>1.35*sin(PI*t),1,k%3?0x17121b:0x29232a);
  }
}

// The slick back is lofted from the hairline, rather than putting a dark
// hemisphere on the skull. Locks flow up from the temples to the occiput.
function pompadour(p,sculpt){
  const {grid,sweep}=p;
  const profile=[[1580,27,34,-6],[1605,51,46,-7],[1650,70,72,11],[1690,78,102,30],[1725,79,115,32],
    [1750,77,119,34],[1778,73,109,31],[1802,59,84,23],[1815,35,49,10],[1820,1,1,9]];
  function scalp(a,t,extra=0){
    const k=abs(a),edge=at([[0,1741],[.28,1747],[.63,1742],[.92,1731],[1.07,1699],[1.19,1661],[1.29,1676],[1.51,1701],[1.78,1697],[2.04,1650],[2.38,1618],[PI,1601]],k)[1];
    const y=mix(edge,1816,t),[,w,d,z]=at(profile,y),r=extra+1.8*sin(15*a+5*t)*sin(PI*t);
    return sculpt([(w+r)*sin(a)-16*t*t,y-4*sin(a)*t,z+(d+r)*cos(a)-10*t]);
  }
  grid(3,jet,56,18,(u,t,j)=>{
    const a=TAU*(u-.5),pt=j===18?sculpt([-16,1821,0]):scalp(a,max(0,(j-1)/16),j?0:-24);
    return [pt,.63+.43*t+.13*sin(u*104+4*t)];
  },true);
  for(let k=-7;k<=7;k++){
    const a=k*.15,pts=[0,.14,.34,.59,.79,.98].map((t,i)=>scalp(a-.51*t+.09*sin(t*PI),t,i?1:-5));
    sweep(3,k%3?0x211d28:0x191924,pts,t=>(9+4*cos(a))*sin(PI*t)**.56,t=>7*sin(PI*t),10,6);
    if(k%2===0)sweep(3,0x39303a,pts.map(([x,y,z],i)=>[x-2,y+(i===3?2:0),z+(i>0&&i<4?6:-3)]),t=>1.6*sin(PI*t),1.1,8,4);
  }
  for(const s of sides){
    for(let k=0;k<6;k++){
      const pts=[0,.2,.4,.65,.8,1].map(t=>scalp(s*(1.01+2.04*t),.04+.113*k+.085*sin(t*PI),.5));
      sweep(3,k%2?0x24222f:0x19161f,pts,t=>6.2*sin(PI*t),t=>4*sin(PI*t),12,6,[s,0,0]);
    }
    sweep(3,jet,[[65*s,1722,80],[68*s,1692,67],[68*s,1660,57],[65*s,1648,52]].map(sculpt),t=>10-6*t,t=>7-5*t,9,7,[s,0,0]);
  }
}

function curls(p,sculpt,will){
  const {grid,sweep,oval}=p;
  const root=will?0x53211a:0x18141d,mid=will?0x853819:0x272230,light=will?0xb45b2b:0x383039;
  const hairline=will?[[1580,61,64,-8,1.72],[1600,82,89,-4,1.56],[1616,89,97,1,1.49],[1659,84,103,11,1.36],[1696,78,106,23,1.05],
    [1733,76,111,31,1.03],[1766,66,94,26,1.21],[1783,48,65,23,1.47],[1786,21,26,23,1.68]]:
    [[1608,46,66,6,2.17],[1640,66,88,17,1.91],[1683,75,100,20,1.24],[1714,79,113,26,.88],[1744,74,110,31,.56],[1765,65,95,28,.23]];
  grid(3,root,44,hairline.length-1,(u,v,j)=>{
    const [y,w,d,z,open]=hairline[j],a=mix(open,TAU-open,u);
    return [sculpt([w*sin(a),y+4*sin(7*a+j),z+d*cos(a)]),.67+.42*v];
  });
  // Unequal waves with a darker return and a burnished outer ridge. Keep
  // the ear lobes visible between the sideburn and the long rear locks.
  const n=will?20:16;
  for(let k=0;k<n;k++){
    const a=mix(will?1.02:.79,TAU-(will?1.02:.79),k/(n-1)),phase=k*2.51;
    const peak=(will?1781:1756)+6*cos(phase),bottom=(will?1576:1618)+14*sin(phase)+smooth(cos(a),-.33,.3)*(will?64:58);
    const points=Array.from({length:12},(_,i)=>{
      const t=i/11,y=mix(peak,bottom,t)+25*smooth(t,.81,1),[,w,d,z]=at(hairline,y);
      const angle=a+.086*sin(11*t+phase)+.15*sin(a)*(1-t)+.085*cos(phase)*smooth(t,.7,1);
      const r=(will?6:2)+6*sin(13*t+phase)-23*(1-smooth(t,0,.24))-24*smooth(t,.84,1);
      return sculpt([(w+r)*sin(angle),y,z+(d+r)*cos(angle)]);
    });
    const ref=[sin(a),0,cos(a)];
    sweep(3,k%3?mid:root,points,t=>(will?19:18)*sin(PI*t)**.33,t=>14*sin(PI*t)**.29,15,7,ref);
    if(will||k%2)sweep(3,k%3?light:mid,points.map(([x,y,z],i)=>{
      const d=13*sin(PI*i/11)**.45;return [x+d*ref[0],y,z+d*ref[2]];
    }),t=>2.3*sin(PI*t),t=>1.7*sin(PI*t),12,4,ref);
  }
  if(will){
    const [x,y,z]=sculpt([-78,1636,33]);
    oval(3,shine,x+1,y,z,4.3,4.5,4,8,4);
    grid(3,gold,16,5,(u,t)=>{
      const a=TAU*u,b=TAU*t,r=13+2.3*cos(b);
      return [[x+.84*r*sin(a),y-11+r*cos(a),z+.55*r*sin(a)+2.4*sin(b)],.84+.36*cos(a)];
    },true);
  }else{
    for(const s of sides)for(let i=0;i<4;i++){
      const [x,y,z]=sculpt([s*(49+i*6),1739-8*i,109-13*i]);
      oval(3,i%2?root:mid,x,y,z,14,18,21,10,7,.34*s);
    }
  }
}
function bowler({grid,oval}){
  // A dipped front, curled edges and one cheeky tilt. The grosgrain ribbon
  // has its own piping; the brim returns underneath, not a wafer-thin disc.
  const felt=0x22212c,band=0x111019;
  const rows=[[1712,65,87,band],[1714,87,114,felt],[1715,108,134,felt],[1716,126,154,felt],
    [1720,130,158,band],[1726,129,157,0x393643],[1729,125,153,0x494853],[1723,120,149,felt],
    [1720,101,128,felt],[1721,90,118,band],[1725,91,118,0x443d48],[1728,91,118,band],
    [1746,91,117,band],[1748,92,118,0x4a4350],[1750,90,116,felt],[1781,88,112,felt],
    [1807,80,101,0x282734],[1829,63,80,0x292936],[1841,40,53,0x282733],[1845,18,22,felt],[1846,0,0,felt]];
  grid(3,felt,48,rows.length-1,(u,v,j)=>{
    const [y,w,d,c]=rows[j],a=u*TAU,dx=w*sin(a),lift=smooth(w,93,131)*(23*sin(a)**2-8*cos(a));
    return [[dx*1.27-(y-1720)*.11,37+y+dx*.12+lift+4*min(d/95,1)*cos(a),33+d*1.115*cos(a)],.79+.24*v+.095*cos(3*a),c];
  },true);
  // The understated little side bow on the hatband is most visible from
  // the high chase camera, on the side opposite the tilt of the crown.
  for(const s of sides)grid(3,0x28242f,6,4,(u,v)=>{
    const z=15+s*(4+36*u),a=(v-.5)*(13+11*u);
    return [[118-(z-31)**2*.0034+3*sin(PI*u),1756+a+z*.04,z],.75+.27*sin(v*PI*3)];
  });
  oval(3,0x3f3a48,119,1757,15,5.3,9,7,9,4);
}

// A fitted block, the coat opening and all of its welts share one curved
// surface. Width, depth, centre and distance from the placket in mm.
function coat(p,id){
  const {grid,sweep}=p,fred=id==='freddie',will=id==='will';
  const colour=fred?sun:will?garnet:0x292939;
  const rows=[...(fred?[[1027,177,133,21,47],[1046,174,134,21,42]]:
    will?[[987,192,141,22,0],[1048,178,137,21,0]]:
    [[848,216,174,19,153],[900,215,164,19,106],[976,199,152,18,70],[1048,177,143,18,43]]),
    [1096,163,133,20,fred?40:will?0:33],[1132,157,130,18,fred?42:will?0:34],
    [1168,160,129,17,fred?44:will?0:38],[1216,168,133,15,fred?48:will?0:45],
    [1276,180,138,12,fred?54:will?0:54],[1336,192,144,8,fred?63:will?0:66],
    [1383,201,143,4,fred?71:will?0:73],[1435,212,132,0,fred?76:will?0:77],
    [1470,219,117,-3,fred?76:will?0:76],[1496,207,98,-2,fred?71:will?0:68],
    [1518,167,83,0,fred?68:will?0:61],[1539,99,66,5,fred?58:will?0:52],[1546,78,62,8,fred?52:will?0:45]];
  const hem=rows[0][0],curve=.85;
  function shell(a,y,pad=0){
    const [,w,d,z]=at(rows,y),sn=power(sin(a),curve),cs=power(cos(a),curve);
    const crease=sin(y*.075+4*sn)+.63*sin(y*.117-7*sn);
    const folds=(1.1+1.35*bell(y-1143,90))*crease*(.26+abs(sn))+(1.6*sin(11*a+.012*y)+.85*sin(17*a-.013*y))*smooth(y,1040,1300);
    return [w*sn,y,z+(d+pad+folds)*cs];
  }
  function surface(x,y,pad=0,side=1){
    const a=Math.asin(power(T.MathUtils.clamp(x/at(rows,y)[1],-.999,.999),1/curve));
    return shell(side>0?a:PI-a,y,pad);
  }
  const edge=y=>at(rows,y)[4];
  const point=(t,y,h=0)=>{
    const start=Math.asin((edge(y)/at(rows,y)[1])**(1/curve));
    return shell(mix(start,TAU-start,t),y,h);
  };
  const heights=rows.flatMap(([y],i)=>i?[(rows[i-1][0]+y)/2,y]:[y]);
  grid(torso,colour,48,heights.length-1,(u,v,j)=>{
    const y=heights[j],w=smooth(min(u,1-u),0,.1);
    const glow=.88+.13*cos(8*PI*u+v*3)+.08*sin(24*PI*u+v*7);
    const shade=1-.35*bell(y-1490,70)-.15*bell(y-1120,54);
    return [point(u,y),glow*shade*(will?.84+.2*cos(40*PI*u):.73+.27*w)*(1-.26*bell(y-hem,12))];
  },will);
  // Bound return across the hem; join the facing from armpit to collar.
  grid(torso,colour,48,3,(u,v,j)=>{
    const [x,y,z]=point(u,hem+[3,0,4,12][j],[0,3,4,3][j]);
    return [[j===0?.87*x:x,y,j===0?.81*z:z],[.28,.63,1,.9][j]];
  });
  if(!will)for(const s of sides){
    grid(torso,colour,5,heights.length-1,(u,v,j,i)=>{
      const y=heights[j],x=edge(y)+[24,10,3,-2,-4,-2][i];
      return [surface(s*x,y,[1,6,9,8,3,-24][i]),[.82,1,.96,.64,.47,.31][i]];
    });
    sweep(torso,fred?0xffeb73:0x4e4c58,heights.map(y=>surface(s*(edge(y)+3),y,10)),fred?2.2:1.6,2,32,5);
  }
  // Raised, shaped bands. Each bevel is lit by the same scene as the coat.
  function welt(c,from,to,h,pad=6,side=1,n=10){
    grid(torso,c,n,4,(u,v,j)=>{
      const x=mix(from[0],to[0],u),y=mix(from[1],to[1],u)+h*[-.5,-.4,.31,.47,.5][j];
      return [surface(x,y,pad+[-3,1,2,1,-3][j],side),[.32,.7,.95,1,.53][j]];
    });
  }
  return {surface,welt,edge,shell,hem,colour};
}

// Independent elbow and sleeve cap. Pinch the inside of the flexion folds,
// flare the outside and shade the seam under the arm in vertex colours.
function sleeves(p,id,colour){
  const {grid,roll}=p,fred=id==='freddie',will=id==='will';
  const rows=[[890,33,37,.46],[905,38,41,.76],[921,38,42,.92],[942,40,44,.9],[972,44,47,.82],
    [989,44,48,.7],[1001,47,51,1],[1035,50,54,.91],[1084,54,58,1],[1108,52,57,.76],
    [1127,55,59,1],[1145,54,57,.76],[1162,53,57,.93],[1185,52,58,.74],[1206,56,61,1],
    [1240,57,67,.9],[1285,60,73,.95],[1318,63,77,.9],[1360,65,82,1],[1400,67,88,.88],
    [1441,68,89,1],[1472,65,79,.94],[1497,53,65,.94],[1512,36,43,.9],[1519,9,15,.78],[1516,1,1,.55]];
  for(const s of sides){
    const b=arm(s),x=s*198;
    grid(([,y])=>b+1-smooth(y,1100,1222),colour,16,will?16:rows.length-1,(u,v,j)=>{
      const [y,w,d,l]=rows[j],a=u*TAU;
      const fold=2.2*sin(5*a-y*.034)+1.25*cos(7*a+y*.023),bend=bell(y-1142,110);
      return [[x+(w+fold)*sin(a)-s*9*smooth(y,1410,1517),y+(3+7*bend)*sin(2*a+j*.54),
        (d+fold)*cos(a)-bend*6],l*(.86+.15*sin(4*a+.9*j))*(1-.46*max(0,-s*sin(a)))];
    },true);
    const trim=fred?sun:will?wine:colour;
    if(!fred)roll(b+1,silk,x,[[868,18,22,.6],[869,34,35,.9],[873,35,36,1],[899,36,39,.74],[908,31,34,.45]]);
    roll(b+1,trim,x,[[884,26,32,.49],[887,43,45,.73],[892,43,46,1],[949,46,50,.96],[954,47,50,.7],[955,39,44,.3]]);
    if(fred||will){
      for(const y of [897,938])roll(b+1,will?gold:saffron,x,[[y,46,50,.62],[y+2,47,51,1],[y+7,47,51,1],[y+9,45,49,.55]]);
    }
    for(let i=0;i<(will?2:3);i++){
      const c=fred?0xd0d6e2:will?gold:0x5c5862;
      p.oval(b+1,c,s*(240+i*1.5),904+i*14,-14,5,5.3,5,7,4);
    }
  }
}

function mercury(p,block){
  const {grid,sweep,roll,oval}=p,{surface,edge,welt,hem}=block;
  const pewter=0x778088,silver=0xe7eff2,ochre=0x9d4e13;
  // White singlet behind a cropped, open-front military jacket. A shallow
  // scoop frames the original textured chest and a fine silver chain.
  const vest=[[1040,62],[1120,68],[1230,72],[1320,82],[1387,91],[1443,93],[1490,88],[1520,77],[1540,71]];
  function bib(t,y,pad=0){
    const w=at(vest,y)[1],x=t*w;
    return surface(x,y,-8+pad-6*abs(t)-smooth(y,1415,1540)*8+3*bell(y-1425,55));
  }
  const scoop=t=>1403+85*t*t;
  grid(torso,silk,18,16,(u,v)=>{
    const t=2*u-1,y=mix(1040,scoop(t),v);
    return [bib(t,y,2*sin(7*t+v*7)),.97-.35*abs(t)**3+.04*sin(29*t+v*4)];
  });
  for(const s of sides){
    sweep(2,silver,[[0,1435,119],[s*30,1461,109],[s*55,1496,80],[s*63,1520,53],[s*65,1544,14]],1.85,1.8,14,5);
  }
  oval(2,silver,0,1435,119,4,5,3.8,8,4);
  grid(2,silk,24,3,(u,v,j)=>{
    const t=u*2-1;return [bib(t,scoop(t)-10+v*11,[2,4,5,-6][j]),[.84,1,.95,.61][j]];
  });
  // A turned high collar in two pieces, with a brass edge and shadowed lining.
  const collar=[[1498,138,104,1.02,.47],[1520,124,102,.78,.9],[1550,108,96,.69,1],[1571,102,91,.75,.97],
    [1576,101,91,.75,1],[1574,94,83,.78,.62],[1510,95,76,.74,.4]];
  grid(2,sun,36,collar.length-1,(u,v,j)=>{
    const [y,w,d,a,l]=collar[j],t=mix(a,TAU-a,u);
    return [[w*sin(t),y-16*cos(t),4+d*cos(t)],l,j===4?gold:sun];
  });
  for(const s of sides){
    grid(2,saffron,1,3,(u,v,j)=>{
      const [y,w,d,a]=collar[j+1],t=a+.032*u;
      return [[s*(w+2)*sin(t),y-16*cos(t),4+(d+3)*cos(t)],.87+.12*v];
    });
    oval(2,silver,s*80,1539,67,6,6.5,5,8,5);
  }
  // Five pairs of raised straps: dark leather backing, bright binding,
  // rounded rectangle frames, tongues and buttoned down pointed ends.
  for(const s of sides){
    for(let row=0;row<5;row++){
      const y=1106+row*73,x=edge(y)-14,span=102+row*2;
      const tab=(u,v,h)=>surface(s*(x+u*span),y+u*(12+row*1.8)-6*sin(PI*u)+v,h);
      grid(torso,saffron,8,6,(u,v,j)=>{
        const t=(v-.5)*33,k=u*(1-.12*(2*v-1)**2);
        return [tab(k,t,[8,13,15,16,15,13,8][j]),[.47,.66,.88,1,1,.91,.56][j],j===0?ochre:j===6?saffron:sun];
      });
      const cord=(path,r,c)=>sweep(torso,c,path.map(([u,v,h])=>tab(u,v,h)),r,r,path.length*2-1,5);
      for(const d of sides)cord([[0,13*d,14],[.32,13*d,14],[.68,13*d,14],[.917,12*d,14]],1.55,0xffed80);
      cord([[.025,-15,18],[.04,15,18],[.31,15,18],[.32,-15,18],[.025,-15,18]],5.4,pewter);
      cord([[.024,-15,21],[.025,14,21],[.29,14,21],[.30,-15,21],[.024,-15,21]],3.65,silver);
      cord([[.06,0,21],[.35,0,23]],2.3,0xffffff);
      const [a,b,c]=tab(.765,0,17);
      oval(spine(b),ochre,a,b,c,10,10,6,8,3);
      oval(spine(b),silver,a,b+1,c+3,8.2,8.2,5.7,8,4);
      oval(spine(b),pewter,a,b+1,c+8,2.9,3,1.9,6,3);
    }
    // A padded epaulette with a radiating series of folded braid loops.
    const b=arm(s),x=s*200;
    oval(b,saffron,x,1503,0,83,23,92,18,7,-s*.14);
    oval(b,sun,x,1511,-1,81,22,89,18,7,-s*.14);
    for(let k=0;k<8;k++){
      const a=(k-3.5)*.35,t=sin(a),c=cos(a);
      sweep(b,k%2?0xffdb39:0xffea6b,[[x+s*48*c,1531-7*c,57*t],[x+s*72*c,1520-9*c,82*t],[x+s*78*c,1498-7*c,89*t],[x+s*68*c,1485-8*c,78*t]],4.3,4.5,7,6);
    }
    oval(b,silver,x-36*s,1533,0,13,5,14,10,5);
    // Band around each upper arm, with a miniature fastening on the outside.
    roll(b,sun,s*198,[[1265,53,65,.47],[1268,68,79,.73],[1273,68,80,1],[1306,70,83,1],[1310,70,83,.7],[1311,58,72,.41]]);
    for(const y of [1272,1298])roll(b,saffron,s*198,[[y,70,83,.76],[y+5,71,84,1]]);
    oval(b,silver,s*269,1287,0,7,11,12,9,5);
    // Back yoke, bias seams and three chevrons on the curved rear panels.
    const piping=(path,dye,r,pad)=>sweep(torso,dye,path.map(([x,y])=>surface(s*x,y,pad,-1)),r,r,path.length*2,5);
    for(let i=0;i<3;i++){
      const y=1320+i*41;
      const path=[[0,y],[37,y+3],[84,y+21],[127,y+49],[155,y+62]];
      piping(path,saffron,6.1,4);piping(path,0xffe052,3.5,10);
      oval(2,silver,...surface(149*s,y+59,8,-1),7.2,7.2,5.5,8,4);
    }
    piping([[103,hem],[91,1135],[100,1204],[121,1282],[135,1363]],saffron,3,5);
    welt(saffron,[s*18,1075],[s*149,1096],33,6,-1);
    welt(sun,[s*18,1078],[s*149,1099],26,11,-1);
    oval(1,silver,...surface(s*72,1086,16,-1),10,10,6,9,5);
  }
  welt(ochre,[-46,1073],[46,1073],42,7,-1);welt(sun,[-42,1075],[42,1075],33,11,-1);
  sweep(torso,silver,[[-29,1057],[-29,1093],[29,1093],[29,1057],[-29,1057]].map(([x,y])=>surface(x,y,14,-1)),5,5,15,6);
  // Low white waistband, with a dark narrow belt and polished two-tone clasp.
  roll(torso,silk,0,[[980,165,118,.6,23],[990,178,132,.76,23],[1053,171,131,.96,21],[1064,157,122,.76,21]],36,.85);
  roll(torso,coal,0,[[996,180,136,.53,23],[1025,179,137,1,23]],36,.85);
  welt(pewter,[-33,1022],[33,1022],41,8);welt(silver,[-30,1025],[30,1025],33,12);welt(jet,[-19,1025],[19,1025],19,16);
}

// Two continuous corrugated flounces. The inner radius hugs the neck, the
// outer edge dips away from the beard and opens into rolled linen loops.
function ruff({grid,roll,oval}){
  roll(2,silk,0,[[1495,98,96,.5,14],[1537,94,90,.73,17],[1566,84,82,1,17],[1569,69,71,.7,17]],36);
  const count=24;
  function flounce(a,t,side,z=0){
    const phase=count*a+.35*t,wave=cos(phase),r=t*(1+.021*wave);
    a+=.4*sin(2*phase)/count;
    const width=81+116*r,depth=78+111*r;
    const height=1558+8*r-42*r*cos(a)-23*r*cos(a)**2;
    const dy=(6+14*r)*wave+side*(7+15*r)+z;
    return [width*sin(a),height+dy,16+depth*cos(a)];
  }
  for(const s of sides){
    grid(2,silk,count*10,4,(u,t)=>{
      const a=TAU*u,w=cos(count*a+.35*t);
      return [flounce(a,t,s),(.58+.42*t)*(.78+.22*w*s)];
    },true);
    grid(2,silk,count*10,3,(u,v,j)=>{
      const a=TAU*u;
      return [flounce(a,[.955,.992,1.01,1][j],s,s*[1,2,0,-3.7][j]),[.86,1,.95,.65][j]];
    },true);
  }
  // Dark recesses set the lace off against a bright sky, even from below.
  grid(2,0xc5bbac,count*10,1,(u,v)=>[flounce(TAU*u,.8,2*v-1),.39],true);
  oval(2,gold,0,1451,158,23,27,11,12,6);
  oval(2,0x106765,0,1452,165,15,18,9,10,5);oval(2,shine,-5,1459,173,3,4,2,6,4);
}

function stratford(p,block){
  const {grid,roll,sweep,oval}=p,{shell,surface}=block;
  const russet=0xb66135,brocade=0xd59147,claret=0x9a2644;
  ruff(p);
  // Goldwork trellis wrapped around the whole velvet body. The alternating
  // rose and little lozenge are drawn on the curve rather than projected.
  function stitch(a,y,r){
    const [x,h,z]=shell(a,y,r);return [x+r*sin(a),h,z];
  }
  const cols=14,pitch=74;
  for(let k=0;k<cols;k++){
    for(const s of sides)grid(torso,russet,1,24,(u,v)=>{
      const a=TAU*(k+s*6*v+.05*(u-.5))/cols,y=1050+6*pitch*v;
      return [stitch(a,y,3.4),.95];
    });
    for(let i=0;i<10;i++){
      const a=TAU*(k+(i%2)*.5)/cols,y=1104+i*pitch*.5;
      if(abs(sin(a))<.16||abs(cos(a))<.33)continue;
      const rose=i%2===0;
      grid(torso,rose?brocade:russet,rose?12:4,1,(u,v)=>{
        const t=TAU*u,r=(rose?9+3*cos(4*t):6)*v;
        return [stitch(a+r*sin(t)/177,y+1.32*r*cos(t),v?4:6),v?.74:1.2];
      },true);
    }
  }
  // Wide centre facings with a piped edge, pearl buttons in gold bezels.
  for(const d of sides){
    grid(torso,wine,4,18,(u,v)=>[surface(54*u-27,1062+v*442,8,d),.85+.15*cos(TAU*u)]);
    for(const s of sides){
      const stripe=(x,c,r)=>sweep(torso,c,Array.from({length:13},(_,i)=>surface(s*x,1064+i*37,11,d)),r,r,16,4);
      stripe(27,brocade,3);stripe(20,gold,1.6);
    }
    for(let k=0;k<8;k++){
      const y=1089+45*k,[x,,z]=surface(0,y,12,d);
      oval(spine(y),gold,x,y,z,9.8,10.3,6,9,4);
      oval(spine(y),d>0?shine:0x2d575b,x,y,z+d*4,6.4,6.7,5,8,4);
    }
  }
  roll(torso,wine,0,[[1049,180,144,.74,21],[1051,181,145,1,21,gold],[1056,181,145,.78,21],[1073,178,145,1,21],
    [1076,178,145,1,21,gold],[1080,173,142,.76,21]],36,.85);
  // Deliberately echo the collar's scallop at the bottom of the basque.
  for(let k=0;k<16;k++){
    const a=k*TAU/16;
    grid(torso,k%2?garnet:wine,6,4,(u,v,j,i)=>{
      const angle=a+.382*(u-.5),d=4+v*18+4*sin(PI*u);
      const [x,,z]=stitch(angle,1065-v*77,d);
      return [[x,1065-v*(97+16*sin(PI*u)),z],.77+.23*sin(PI*v),i===0||i===6||j===4?russet:k%2?claret:wine];
    });
  }
  // Puffed, paned sleeves over cloth of gold. Their gathered undersleeves
  // and tiny matching wrist ruffs move with the forearm, not the torso.
  for(const s of sides){
    const b=arm(s),x=s*198;
    function puff(u,v,pad){
      const a=TAU*u+.28*v*s,r=sin(PI*v)**.62,pleat=3*cos(a*11+v);
      const w=56-8*v+45*r+pad+pleat;
      return [x+s*12*r+w*sin(a),1250+259*v+11*r*sin(a)*s,(w+16)*cos(a)];
    }
    grid(b,brocade,33,9,(u,v)=>[puff(u,v,0),.64+.29*sin(PI*v)],true);
    for(let i=0;i<11;i++)grid(b,i%2?garnet:wine,6,9,(u,v,j,k)=>{
      const t=(i+.87*(u-.5))/11;
      return [puff(t,v,4+6*sin(PI*u)),.7+.31*sin(PI*v),k===0||k===6?brocade:k===3?claret:i%2?garnet:wine];
    });
    roll(b,wine,x,[[1233,57,67,.52],[1236,70,77,1,0,gold],[1241,71,78,1],[1260,76,87,1],[1264,78,88,1,0,gold],[1269,74,81,.69]]);
    oval(b,wine,x,1491,0,91,40,102,18,7,-.17*s);
    oval(b,brocade,x,1499,0,91,36,103,18,6,-.17*s);
    oval(b,garnet,x,1509,0,88,34,99,18,7,-.17*s);
    // A row of tiny bullion beads follows the curved shoulder wings.
    for(let i=-5;i<=5;i++){
      const a=i*.29;
      oval(b,gold,x+s*87*cos(a),1496-14*cos(a),100*sin(a),5,5,5,6,3);
    }
    grid(b+1,silk,56,3,(u,v)=>{
      const a=u*TAU,r=34+(1-v)*(13+6*cos(a*14));
      return [[x+r*sin(a),851+38*v+4*sin(a*14),r*1.08*cos(a)],.8+.17*cos(a*14)-.21*v];
    },true);
    for(let k=0;k<3;k++){
      const y=994+49*k;
      roll(b+1,brocade,x,[[y,52+4*k,58+4*k,.65,-k],[y+6,53+4*k,59+4*k,.93,-k]]);
    }
  }
}

function breeches(p){
  const {grid,roll,oval}=p;
  for(const s of sides){
    const b=leg(s),x=s*106;
    // From the first band of the stocking to the turned-over calfskin boot.
    roll(b+1,0x33212a,x,[[57,42,48,.44,10],[91,48,53,.75],[120,46,49,.69],
      [138,48,51,.92],[148,45,48,.7],[181,48,52,.88,-6],[227,52,56,1,-9],[295,60,65,.94,-9],
      [329,62,66,.83,-12],[358,59,64,.75,-8],[373,52,54,.63,-6]],18);
    roll(b+1,0x643631,x,[[302,58,61,.36,-12],[307,72,73,.67,-12],[311,73,74,1,-12,gold],
      [316,71,73,.91,-12],[365,67,74,1,-10],[371,66,73,.84,-10],[374,51,54,.44,-9]],18);
    const hose=[[350,51,58,-8],[379,53,61,-9],[429,51,54,-9],[477,46,53,1],
      [510,48,56,5],[535,52,55,8],[560,53,56,7],[604,64,66,10],[668,72,81,15]];
    grid(([,y])=>b+1-smooth(y,459,600),0xdfc9ad,18,hose.length-1,(u,v,j)=>{
      const [y,w,d,z]=hose[j],a=TAU*u;
      return [[x+w*sin(a),y,z+d*cos(a)],.78+.16*sin(PI*v)+.065*cos(a*8)];
    },true);
    roll(b,wine,x,[[581,48,54,.71,8],[585,70,72,1,8,gold],[591,69,73,.78,8],[622,73,83,1,8],[627,74,84,.88,8,gold],[632,67,76,.73,8]]);
    const puff=(u,v,pad=0)=>{
      const a=u*TAU+v*s*.24,r=sin(PI*v)**.58,w=60+16*v+36*r+pad;
      return [x-s*(27*v+8*r)+w*sin(a),621+394*v,8+14*v+(w+24*r)*cos(a)];
    };
    grid(b,0x4e253e,32,10,(u,v)=>[puff(u,v),.56+.4*sin(PI*v)],true);
    for(let i=0;i<10;i++)grid(b,wine,5,9,(u,v,j,k)=>{
      const t=(i+.92*(u-.5))/10;
      return [puff(t,v,4+4*sin(PI*u)),.59+.37*sin(PI*v),k===0||k===5?0x945132:0x50203a];
    });
    oval(b,gold,s*175,606,2,7,10,11,8,5);
    // Small brass shoe buckles, pitched forward on the instep.
    grid(b+2,gold,4,1,(u,v,j,i)=>{
      const a=(i+.5)*PI*.5,r=1-.36*v;
      return [[x+41*r*cos(a),83+10*r*sin(a),99-20*r*sin(a)],1-.36*v];
    });
  }
}

// The Tramp: a snug, very dark cutaway over a noticeably lighter, striped
// waistcoat. A pair of broad satin lapels folds back over the opening.
function tramp(p,block){
  const {grid,sweep,roll,oval}=p,{surface,welt}=block;
  const lining=0x15151f,lapel=0x413f4c,waist=0x696670,edge=0x817e89;
  // Ivory bib, stiff turned-down collar and a loosely knotted silk tie.
  grid(2,silk,14,14,(u,v)=>{
    const y=mix(1204,1546,v),x=(u-.5)*(213-77*smooth(y,1490,1546));
    return [surface(x,y,-15),.83+.13*cos(x*.063)];
  });
  roll(2,silk,0,[[1495,101,80,.58,1],[1522,101,84,.88,7],[1552,93,80,.97,9],[1555,82,77,.68,7]],32);
  const tie=[[1254,1,-3],[1281,29,-3],[1383,17,1],[1440,13,0],[1483,9,0],[1498,14,0]];
  grid(2,lining,6,tie.length-1,(u,v,j)=>{
    const [y,w,x]=tie[j],t=(u-.5)*2;
    return [surface(x+t*w,y,-5+3.5*cos(t*PI)),.9+.21*sin(3*PI*u)];
  });
  grid(2,0x302834,12,3,(u,v,j)=>{
    const a=TAU*u,y=1474+44*v,w=[9,17,25,22][j];
    return [surface(w*power(sin(a),.7),y,5+14*cos(a)),.72+.33*v];
  },true);
  for(const s of sides){
    grid(2,silk,5,4,(u,v)=>{
      const x=s*mix(12+39*u,19+55*u,v),y=mix(1504-55*u,1541-14*u,v);
      return [surface(x,y,11+5*sin(PI*u)),(.96-.25*u)*(.84+.16*v)];
    });
    grid(torso,waist,10,17,(u,v,j,i)=>{
      const a=mix(0,84,smooth(v,.49,1)),x=s*mix(a,109,u);
      const y=mix(1008-46*sin(PI*u),1435,v);
      return [surface(x,y,-3-8*u+.82*sin(x*.23)),.83+.17*cos(x*.31),i===0?edge:waist];
    });
    for(let i=1;i<8;i++){
      const a=i*12;
      grid(torso,0x959199,1,15,(u,v)=>{
        const x=s*(a+u*1.6),y=mix(1000,1216+2.12*a,v);
        return [surface(x,y,-2.8-6*a/100+2),.78];
      });
    }
    const rows=[[1081,35,36],[1140,35,56],[1238,47,81],[1334,62,116],[1418,73,150],
      [1437,74,132],[1448,73,110],[1452,72,147],[1487,68,131],[1520,62,91],[1541,50,62]];
    const facing=(u,j,h=0)=>{
      const [y,a,b]=rows[j],x=mix(a,b,u);
      return surface(s*x,y,12+7*sin(PI*u)+h);
    };
    grid(torso,lapel,5,rows.length-1,(u,v,j,i)=>[facing(u,j),.75+.23*sin(PI*u),i===0?edge:i===5?lining:lapel]);
    for(const u of [0,1])sweep(torso,u?0x555260:0x797986,rows.map((_,j)=>facing(u,j,2)),u?2.3:1.5,2,28,5);
    // Slant pockets, back darts and a lightly worn vent edge.
    welt(lining,[s*74,1071],[s*158,1117],27,7);welt(lapel,[s*76,1078],[s*155,1123],18,11);
    sweep(torso,0x53505d,[[137,1469],[126,1370],[101,1222],[95,1132],[116,1024],[148,869]].map(([x,y])=>surface(s*x,y,6,-1)),2.8,2.5,25,5);
    welt(lining,[s*15,1118],[s*118,1130],37,8,-1);welt(lapel,[s*10,1121],[s*119,1133],30,12,-1);
    oval(1,0x939195,...surface(s*88,1130,15,-1),8,8,4,8,4);
  }
  for(let i=0;i<5;i++){
    const y=1043+47*i,[x,,z]=surface(1,y,1);
    oval(spine(y),lining,x,y,z,8,8,4,9,4);oval(spine(y),0xc3bcb0,x,y+1,z+3,5.1,5.1,2.3,8,4);
  }
  // Watch chain, folded handkerchief, boutonniere buttonhole, back collar.
  const chain=[[0,1141],[18,1113],[43,1097],[67,1103],[87,1118],[109,1144]].map(([x,y])=>surface(-x,y,15));
  oval(1,0xc4a877,...surface(-109,1144,14),6,6,4,7,4);
  sweep(torso,0xe2be82,chain,2.8,2.2,16,5);
  grid(2,silk,6,1,(u,v,j,i)=>[surface(91+61*u,1323+11*u+v*[9,30,22,38,18,31,4][i],6),.77+.18*(i%2)]);
  welt(lining,[79,1322],[156,1335],16,11);welt(0x565462,[79,1327],[155,1340],7,13);
  sweep(2,lining,[[101,1405],[122,1420]].map(([x,y])=>surface(x,y,21)),2.5,2,4,5);
  grid(2,lapel,28,4,(u,v,j)=>{
    const a=mix(.83,TAU-.83,u),r=[1.05,1.1,1.16,1.12,1][j];
    return [[109*r*sin(a),1487+v*59-6*cos(a),r*95*cos(a)],.78+.21*v];
  });
  grid(torso,lining,2,14,(u,v)=>[surface((u-.5)*6,858+v*630,5,-1)]);
  // Raised back vent and a silk-lined box pleat below the adjuster.
  for(const s of sides)grid(torso,lapel,3,8,(u,v)=>{
    const w=7+26*(1-v)**2;
    return [surface(s*(u*w+1),850+v*250,5+5*u,-1),.38+.4*u];
  });
  welt(lapel,[-37,1122],[37,1122],31,15,-1);
  for(const x of [-21,21])oval(1,edge,...surface(x,1122,19,-1),7,7,3,7,4);
}

// Inlay the two trouser stripes by cutting the *actual* side triangles.
// Every new corner interpolates the original cloth normals and the four
// bone influences. No loose ribbon that lifts off over a bent knee.
function tailor(base,remove,stripe){
  const {position,skinIndex,skinWeight}=base.attributes,tri=base.index.array;
  const remap=new Int32Array(position.count).fill(-1),source=[],extra=[],ix=[];
  const paints=[0xd82e36,0xfff4cf,0xffb505].map(c=>new T.Color(c).toArray().map(x=>round(x*255)));
  function keep(i){
    if(remap[i]<0){remap[i]=source.length;source.push(i)}
    return remap[i];
  }
  // Store the barycentric weights through each half-plane clip. The side
  // panels retain the denim UV on the two uncoloured sides of the cut.
  function clip(poly,value,s){
    const out=[];
    let a=poly.at(-1);
    for(const b of poly){
      if((a[0]<value)!==(b[0]<value)){
        const t=(value-a[0])/(b[0]-a[0]);out.push([value,...[1,2,3].map(i=>mix(a[i],b[i],t))]);
      }
      if((b[0]-value)*s>=0)out.push(b);
      a=b;
    }
    return out;
  }
  const cuts=[-Infinity,-19,-3,1,18,Infinity];
  for(let k=0;k<tri.length;k+=3){
    const a=tri[k],b=tri[k+1],c=tri[k+2];
    if(remove[a]||remove[b]||remove[c])continue;
    if(!stripe||stripe[a]===Infinity||min(abs(position.getX(a)),abs(position.getX(b)),abs(position.getX(c)))<.116||
      min(stripe[a],stripe[b],stripe[c])>=18||max(stripe[a],stripe[b],stripe[c])<=-19){
      ix.push(keep(a),keep(b),keep(c));continue;
    }
    const corners=[[stripe[a],1,0,0],[stripe[b],0,1,0],[stripe[c],0,0,1]];
    for(let j=0;j<5;j++){
      const poly=clip(clip(corners,cuts[j],1),cuts[j+1],-1);
      if(poly.length<3)continue;
      const start=extra.length;
      for(const [,x,y,z] of poly)extra.push({corners:[a,b,c],w:[x,y,z],dye:paints[j-1]});
      for(let i=2;i<poly.length;i++)ix.push(~start,~(start+i-1),~(start+i));
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,attr] of Object.entries(base.attributes)){
    const a=attr.array,m=attr.itemSize,data=new a.constructor((source.length+extra.length)*m);
    let k=0;
    for(const i of source)for(let j=0;j<m;j++)data[k++]=a[i*m+j];
    if(!name.startsWith('skin'))for(const {corners:[i,h,l],w,dye} of extra){
      if(dye&&name==='color'){data.set(dye,k);k+=3;continue}
      if(dye&&name==='uv'){data.set([26624,2048],k);k+=2;continue}
      for(let j=0;j<m;j++){
        const x=w[0]*a[i*m+j]+w[1]*a[h*m+j]+w[2]*a[l*m+j];data[k++]=name==='position'?x:round(x);
      }
    }
    g.setAttribute(name,new T.BufferAttribute(data,m,attr.normalized));
  }
  let k=source.length*4;
  for(const {corners,w} of extra){
    const blend=new Map();
    for(let h=0;h<3;h++)for(let j=0;j<4;j++){
      const i=corners[h]*4+j,b=skinIndex.array[i];
      blend.set(b,(blend.get(b)||0)+w[h]*skinWeight.array[i]);
    }
    const list=[...blend].sort((a,b)=>b[1]-a[1]).slice(0,4);
    let rest=255;
    for(let j=list.length-1;j>=0;j--){
      const [b,n]=list[j];g.attributes.skinIndex.array[k+j]=b;
      const a=j?round(n):rest;g.attributes.skinWeight.array[k+j]=a;rest-=a;
    }
    k+=4;
  }
  g.setIndex(ix.map(i=>i<0?source.length+(~i):i));return g;
}
function cut(base,id,sculpt){
  const {position:p,color:c,uv}=base.attributes,remove=new Uint8Array(p.count);
  const fred=id==='freddie',will=id==='will',stripe=fred?new Float32Array(p.count).fill(Infinity):null;
  const outseam=[[100,0],[185,-8],[320,-23],[422,-22],[540,-9],[661,20],[799,31],[963,26],[1050,31]];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,u=uv.getX(i),v=uv.getY(i);
    // The work jacket and the trousers share an atlas tile. The temporary
    // green dye is an unambiguous garment tag, independent of vertex order.
    if((v>.5&&u<.5&&c.getX(i)===0)||(v<.125&&u>.4375&&u<.5)){remove[i]=1;continue}
    if(v>.5&&u<.5){
      if(fred)stripe[i]=z-at(outseam,y)[1];
      else if(will){
        if(y<660)remove[i]=1;
        const tuck=1-.24*(1-smooth(y,781,970));p.setXYZ(i,x*tuck*.001,y*.001,z*tuck*.001);
      }else{
        // Full, high-waisted trousers falling over outsized shoes.
        const w=(1-smooth(y,610,924))*(.36+.15*bell(y-212,103))-.09*bell(y-874,60);
        p.setXYZ(i,.001*(x+(x-sign(x)*106)*w),.001*(y-13*bell(y-133,84)),.001*(z+(z+9)*w));
      }
    }else if(y<210&&!fred){
      const widen=will?1.04:1.26;
      p.setXYZ(i,.001*(sign(x)*106+(x-sign(x)*106)*widen),y*.001,z*.001*(will?1:1.16));
      c.setXYZ(i,.52,.46,.54);
    }else if(y>1240){
      const [a,b,d]=sculpt([x,y,z]);p.setXYZ(i,a*.001,b*.001,d*.001);
      if(fred&&y<1540&&z>0){
        // Bring the tucked-in neck mesh forward to meet the singlet,
        // removing the dark dye of the original high-neck base layer.
        const h=smooth(y,1350,1400)*(1-smooth(y,1453,1540))*smooth(z,4,49);
        p.setZ(i,.001*(d+h*(50-.003*x*x)));
        const tone=.83-.23*abs(x/100)-.09*bell(x,17);
        c.setXYZ(i,tone,.62*tone,.42*tone);
      }else if(v>.125){
        const cheek=bell(abs(x)-39,23)*bell(y-1645,24)*smooth(z,75,110);
        const lip=bell(x,24)*bell(y-1614,9)*smooth(z,121,135);
        const l=(1+.53*bell(y-1607,37)*smooth(z,50,108))*(1-.17*bell(y-1687,12)*bell(abs(x)-30,20));
        c.setXYZ(i,min(1,c.getX(i)*l),min(1,c.getY(i)*l*(1-.21*cheek-.4*lip)),min(1,c.getZ(i)*l*(1-.2*cheek-.21*lip)));
      }
    }
  }
  return tailor(base,remove,stripe);
}

export function iconB(id,lib){
  const fred=id==='freddie',will=id==='will';
  const style={look:'hero',face:'heroFace',hands:'heroHands',shoes:fred?'shoes05':'shoes04',
    height:fred?.993:will?1.012:.933,width:fred?.97:will?1.015:.98,
    palette:[0xffffff,0x00ff00,fred?0xffffff:will?wine:0x777585,fred?0xf8cdad:will?0xffe1cf:0xfff1e6]};
  const p=atelier(),sculpt=portrait(id),base=cut(lib.assemble(style,0),id,sculpt);
  expression(p,id,sculpt);
  if(fred)pompadour(p,sculpt);
  else {curls(p,sculpt,will);if(!will)bowler(p)}
  const block=coat(p,id);style.palette[1]=block.colour;
  sleeves(p,id,block.colour);
  if(fred)mercury(p,block);
  else if(will){stratford(p,block);breeches(p)}
  else tramp(p,block);
  return {geometry:p.finish(base),style};
}
