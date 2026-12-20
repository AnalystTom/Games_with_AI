import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Bind-pose millimetres. All the tailoring, set stones and drawn contours
// share the kit's indexed skin and the neutral swatch on its existing atlas.
const {sin,cos,abs,PI,sign,min,max,round,sqrt,exp}=Math,tau=2*PI;
const {smoothstep:smooth,lerp:mix}=T.MathUtils;
const sides=[-1,1],gold=0xffbd43,lemon=0xffed97,pearl=0xfff8ee,ink=0x120f1d;
const mint=0x0cd6ae,sea=0x008977,aqua=0x53ffcf,deep=0x00605e;
const cherry=0xda0636,rouge=0xfa2344,wine=0x710c2b;
const span=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
const bell=x=>exp(-x*x);

function atelier(){
  const xyz=[],rgb=[],bones=[],weights=[],faces=[],dye=new T.Color();
  // A joint number with a fraction is a blend into the next link. Skirts
  // can instead specify the pelvis and both legs at the same vertex.
  function vertex([x,y,z],joint,colour,light=1){
    const i=xyz.length/3;
    xyz.push(.001*x,.001*y,.001*z);
    if(Array.isArray(joint)){
      const [a,b,c,t,u]=joint,q=round(t*255),r=min(255-q,round(u*255));
      bones.push(a,b,c,0);weights.push(255-q-r,q,r,0);
    }else{
      const a=Math.floor(joint),q=round((joint-a)*255);
      bones.push(a,q?a+1:0,0,0);weights.push(255-q,q,0,0);
    }
    dye.setHex(colour);for(const c of [dye.r,dye.g,dye.b])rgb.push(min(255,round(255*c*light)));
    return i;
  }
  function grid(n,m,fn,loop=false){
    const w=loop?n:n+1;
    for(let j=0;j<=m;j++)for(let i=0;i<w;i++){
      const a=vertex(...fn(i/n,j/m,j,i));
      if(j&&i<n){const b=loop&&i===n-1?a-i:a+1;faces.push(a-w,b-w,a,a,b-w,b)}
    }
  }
  function bead(p,r,c,joint=3,n=8,m=5,tilt=0){
    const [x,y,z]=p,[w,h,d]=Array.isArray(r)?r:[r,r,r];
    grid(n,m,(u,v)=>{
      const a=tau*u,b=PI*(v-.5),l=cos(b),dx=w*sin(a)*l,dy=h*sin(b);
      return [[x+dx*cos(tilt)-dy*sin(tilt),y+dy*cos(tilt)+dx*sin(tilt),z+d*cos(a)*l],joint,c,.82+.24*sin(b)+.15*l*cos(a+.6)];
    },true);
  }
  // Parallel-transport a tapering section along a spline. A fluted profile
  // with baked lights and lowlights gives locks a combed, satiny finish.
  function sweep(pts,r,c,joint=3,n=5,steps=pts.length*2,flute=0){
    const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'catmullrom',.49);
    const b=new T.Vector3(),a=new T.Vector3(),pos=new T.Vector3(),dir=new T.Vector3();
    grid(n,steps,(u,t,j,i)=>{
      if(!i){
        curve.getPoint(t,pos);curve.getTangent(t,dir);
        if(!j)a.set(0,abs(dir.z)>.96?1:0,abs(dir.z)>.96?0:1);
        b.crossVectors(dir,a).normalize();a.crossVectors(b,dir).normalize();
      }
      const angle=tau*u+flute*t*1.45,groove=flute*cos(3*u*tau),k=(typeof r==='function'?r(t):r)*(1+.066*groove);
      const p=pos.clone().addScaledVector(a,k*cos(angle)).addScaledVector(b,k*sin(angle));
      return [p.toArray(),typeof joint==='function'?joint(t):joint,c,.94+.32*groove+.12*sin(angle-.4)];
    },true);
  }
  function finish(body){
    const g=new T.BufferGeometry(),uv=new Uint16Array(xyz.length/3*2);
    for(let i=0;i<uv.length;i+=2){uv[i]=26624;uv[i+1]=2048}
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(faces);g.computeVertexNormals();
    const normals=Int8Array.from(g.attributes.normal.array,x=>round(127*x));
    g.setAttribute('normal',new T.BufferAttribute(normals,3,true));
    g.setAttribute('uv',new T.BufferAttribute(uv,2,true));g.setAttribute('color',new T.Uint8BufferAttribute(rgb,3,true));
    g.setAttribute('skinIndex',new T.Uint8BufferAttribute(bones,4));g.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true));
    return mergeGeometries([body,g]);
  }
  return {grid,bead,sweep,finish};
}

// Keep the hand articulation, ears, skin, nose and chin of the female kit.
// The new silhouette replaces its shirt, trousers, trainers and eye cards.
function sculpt(body,queen){
  const {position:p,uv,color,skinIndex,skinWeight}=body.attributes;
  const map=new Int32Array(p.count).fill(-1),attrs=Object.values(body.attributes);
  const scale=queen?1.315:1.36,planes=[];
  // Project pencil lines and jewellery onto the actual triangles. Even
  // across the temple the wing must sit flush in a side-on close-up.
  const f=body.index.array;
  for(let i=0;i<f.length;i+=3){
    const k=f[i];if(p.getY(k)<1.57||p.getZ(k)<.03||uv.getY(k)<.25||uv.getY(k)>=.5)continue;
    const [a,b,c]=[k,f[i+1],f[i+2]].map(j=>new T.Vector3().fromBufferAttribute(p,j).multiplyScalar(1000));
    b.sub(a);c.sub(a);const det=b.x*c.y-c.x*b.y;
    if(det>0)planes.push([a,b,c,det]);
  }
  face.surface=(x,y,d=0)=>{
    let z=0;
    for(const [a,b,c,det] of planes){
      const u=((x-a.x)*c.y-(y-a.y)*c.x)/det,v=(b.x*(y-a.y)-b.y*(x-a.x))/det;
      if(u>=0&&v>=0&&u+v<=1)z=max(z,a.z+u*b.z+v*c.z);
    }
    return face(x,y,z+d);
  };
  function face(x,y,z){
    const u=abs(x),jaw=bell((y-1613)/43),cheek=bell((u-44)/17)*bell((y-1645)/20);
    const smile=smooth(u,6,31)*bell((y-1618)/23)*smooth(z,65,99);
    const nose=bell((y-1651)/23)*bell(x/11)*smooth(z,114,140);
    const lift=queen?9.1+sign(x)*.68:4.2+sign(x)*1.75;
    return [x*scale*(1+(queen?.134:-.086)*jaw+.036*cheek),
      1573+(y-1573+smile*lift-nose*(queen?1:3))*(queen?1.16:1.245),
      22+(z-22)*(queen?1.225:1.265)+cheek*(queen?8:3)+nose*(queen?3:9)];
  }
  let count=0;
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    if(u<.25||u>=.5||v<.25||v>=.5)continue;
    const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000;
    if(y>1200){
      const k=smooth(y,1541,1581),[X,Y,Z]=face(x,y,z);
      const tuck=queen?1:mix(.78,1,smooth(y,1553,1580));
      p.setXYZ(i,mix(x*.75,X,k)*.001*tuck,mix(y,Y,k)*.001,mix(z*.78,Z,k)*.001*tuck);
      if(y>1569&&z>38){skinIndex.setXYZW(i,3,0,0,0);skinWeight.setXYZW(i,1,0,0,0)}
      // Warm apple of the cheek and a cool wash above the lash line.
      const blush=bell((abs(x)-46)/19)*bell((y-1650)/17)*smooth(z,50,90)*(queen?1.16:1);
      const shadow=bell((abs(x)-32)/21)*bell((y-1686)/12)*smooth(z,65,95)*(queen?.28:.74);
      color.setXYZ(i,min(1,color.getX(i)*(1+.19*blush-.69*shadow)),color.getY(i)*(1-.53*blush-shadow),color.getZ(i)*(1-.31*blush-.58*shadow));
    }else if(queen){
      uv.setXY(i,26624/65535,2048/65535);
    }
    map[i]=count;
    for(const {array,itemSize:s} of attrs)array.copyWithin(count*s,i*s,(i+1)*s);
    count++;
  }
  const indices=[];
  for(let i=0;i<f.length;i+=3)if(map[f[i]]>=0)indices.push(map[f[i]],map[f[i+1]],map[f[i+2]]);
  body.setIndex(indices);
  for(const [name,a] of Object.entries(body.attributes))body.setAttribute(name,new T.BufferAttribute(a.array.subarray(0,count*a.itemSize),a.itemSize,a.normalized));
  return face;
}

// The irises and cosmetics live in the same warped coordinates as the skin.
// Clip the coloured discs to the eyelids rather than placing spheres on top.
function portrait({grid,bead},queen,face){
  const black=0x100c18,shadow=queen?0x623837:black;
  for(const s of sides){
    function point(x,y,z){return face(s*x,y,z)}
    const lid=(x,top)=>{
      const u=(x-13.5)/34,l=max(0,sin(PI*u))**.72;
      return 1679.9+(queen?1.3:4.3)*u+l*(top?(queen?6.55:8.3):(queen?-3.48:-5.93));
    };
    function eye(x,y,pad=0){
      const z=(queen?111.6:117.5)-.324*(x-30)-.022*(x-30)**2-.041*(y-1682)**2+.15*(y-1682);
      return point(x,y,z+pad);
    }
    grid(20,5,(u,v)=>{
      const x=13.5+34*u;return [eye(x,mix(lid(x,false),lid(x,true),v)),3,0xfff8eb,1.02-.36*v**4];
    });
    for(const [r,c,d] of [[queen?7:8.25,black,.32],[queen?5.95:7.1,queen?0x4c8eb2:0x86412d,.59],[queen?3.35:4.9,black,.83]]){
      grid(14,4,(u,v)=>{
        const x=30.5+r*sin((u-.5)*PI),h=r*sin(u*PI),cy=1682.3;
        const y=mix(max(lid(x,false),cy-h),min(lid(x,true),cy+h),v);
        return [eye(x,y,d),3,c,1.34-.96*v];
      });
    }
    bead(eye(30.5-s*2.35,1684.1,1.27),[2.04,1.92,.92],0xffffff,3,7,4);
    bead(eye(30.5+s*3.62,1679.9,1.05),.94,pearl,3,6,3);
    for(const top of [false,true])grid(26,3,(u,v)=>{
      const x=13.5+34*u,y=lid(x,top),band=(top?1:-1)*(.75+sin(PI*u)**.57*(queen?(top?1.65:.42):(top?4.45:1.39)));
      const yy=y+band*(v-.21),p=eye(x,yy,1.1+v*(top?(queen?1.26:4.3):1.1));
      return [p,3,top?shadow:queen?0x8a524b:0x301724];
    });
    // Ink swept up past the corner of the eye; raised arched pencil brow.
    if(!queen){
      grid(24,4,(u,v)=>{
        const x=31.5+31*u,y=1689-6.7*sin(u*PI*.88)+12*u**3+(5.6+6.6*sin(u*PI*.82))*v*(1-u**3);
        const p=face.surface(s*x,y,2.03);
        if(x<48)p[2]=max(p[2],eye(x,y,1.53)[2]);
        return [p,3,black];
      });
    }else{
      // Laugh lines at the outer corners, tapering into rosy cheeks.
      for(const [x,y,w,h,weight,bend] of [[18,1672,29,-1,1,-3],[24,1667,19,-1,.68,-2],[46,1677,10,-3,1.06,-.4],[47,1679,11,1,.89,-.4],[18,1640,14,-28,1.2,-1],[19,1693,28,-3,1.1,3]]){
        grid(14,1,(u,v)=>[face.surface(s*(x+w*u+(h<-10?2:0)*sin(PI*u)),y+h*u+bend*sin(PI*u)+weight*(v-.5)*sin(u*PI),1.26),3,0xad6451]);
      }
    }
    grid(24,2,(u,v)=>{
      const x=13+44*u,y=1697.9+(queen?6.25:11.2)*sin(u*PI*.95)-(queen?5:3)*u+1.2*s+(v-.5)*(queen?4.15:6.65)*(1-u**2)*min(1,.55+7*u);
      return [face.surface(x*s,y,1.3+.5*sin(v*PI)),3,queen?0x75615a:0x24111b];
    });
  }
  // Cupid's bow, the dark inner edge and a lifted smile. The lip perimeter
  // is tucked into the cheek while the centre projects in profile.
  const lip=(u,v)=>{
    const x=u*(queen?28.5:26),k=1-abs(u)**1.78,y=1619.1+.63*bell((abs(x)-7)/4)+.64*cos(u*PI);
    return face(x,y+v*k,(queen?127.8:134.6)-.21*sqrt(16+x*x)-.016*x*x+1.28*bell(x/9));
  };
  for(const top of [true,false])grid(32,4,(a,v)=>{
    const u=a*2-1,dy=top?mix(queen?2.5:1.1,(queen?7.1:10)+2*bell((abs(u)-.35)/.2),v):mix(queen?-3.5:-1.22,queen?-9.1:-12,v);
    const p=lip(u,dy);p[2]+=(1-u*u)*(3.9*sin(PI*v)-4.2*v**3);
    return [p,3,top?queen?0xc22443:0x9e1333:queen?0xe84859:0xd7314b,1-.33*v+.26*sin(v*PI)];
  });
  grid(32,2,(a,v)=>[lip(2*a-1,(queen?6.92:2.44)*(v-.5)),3,0x481126]);
  if(queen)grid(24,1,(a,v)=>{const p=lip((2*a-1)*.81,4.5*v-1.98);p[2]+=.63;return [p,3,0xfff0d3]});
  else{
    bead(face.surface(-34,1620,.18),[3.17,3.07,2.16],0x331825);
    bead(face.surface(11.3,1648,.85),[2.4,2.4,2.7],pearl);
  }
}

// Folded silk rosettes. Each petal rolls towards the outside and has a
// contrasting reverse at its root. Turns around the temple, not a billboard.
function flower({grid,bead},centre,r,yaw,pink){
  const [x,y,z]=centre;
  const at=(u,v,d)=>[x+u*cos(yaw)+d*sin(yaw),y+v,z+d*cos(yaw)-u*sin(yaw)];
  for(let k=0;k<3;k++){
    const n=[7,6,4][k];
    for(let i=0;i<n;i++)grid(5,3,(u,v)=>{
      const a=(i+.42*k+(u-.5)*1.56)*tau/n,h=sin(PI*u);
      const w=r*(.59+.47*h)*mix(.18,1-.24*k,v),d=r*(.1*k+v*(.52+.08*sin(i*17))-.29*h*v**3);
      const c=pink?[wine,0xd50639,0xfc1847,0xff5a6f]:[0xdca153,0xffc778,0xffedbd,pearl];
      return [at(sin(a)*w,cos(a)*w,d),3,c[round(3*v)],.71+.29*h];
    });
  }
  bead(at(0,0,.49*r),r*.198,gold);
  for(let i=0;i<6;i++)bead(at(.207*r*cos(i*tau/6),.207*r*sin(i*tau/6),.56*r),r*.068,lemon,3,5,3);
}

function coronet(p){
  const {grid,bead,sweep}=p;
  const lilac=0xa8a6bc,silver=0xe7e6ed,ice=0xfbf6f3;
  // Domed nape with a scalloped hairline and two tiers of brushed rolls.
  const hair=[[1556,42,58,1.83],[1571,84,101,1.65],[1599,102,124,1.44],[1645,109,138,1.29],
    [1696,108,145,1.01],[1744,111,145,.78],[1770,104,141,.08],[1812,92,116,0],[1837,7,10,0]];
  grid(44,hair.length-1,(u,v,j)=>{
    const [y,w,d,gap]=hair[j],a=gap+u*(tau-2*gap),q=cos(12*a+.013*y);
    return [[(w+5*q)*sin(a),y+7*q,22+(d+5*q)*cos(a)],3,lilac,.8+.14*q];
  });
  // Brush the curls towards the nape in overlapping, offset waves. The
  // bottom row is tucked behind the ear lobes to show the pearl drops.
  for(let row=0;row<3;row++)for(let i=0;i<9;i++){
    const a=1.55+3.18*(i+.38*sin(4*i+row*2.4))/8,k=cos(i*3.71+row),turn=a<PI?1:-1;
    const curl=span(11,t=>{
      const b=(4.64+1.36*k)*t+1.41*k,o=(1.38-.86*t)*31,h=a+turn*o*sin(b)/119,rr=(17+5*k)*sin(PI*t);
      return [(105+rr)*sin(h),1621+row*50+14*cos(a)+o*cos(b)+12*k,13+(127+rr)*cos(h)];
    });
    sweep(curl,t=>(24+4*k)*(.14+.91*sin(PI*t)**.41),i%3?silver:0xcfd1df,3,9,13,1);
  }
  for(const s of sides){
    const wings=[
      [[3,1797,130],[39,1777,137],[81,1770,115],[104,1741,74],[95,1726,95],[82,1731,123]],
      [[77,1770,108],[103,1745,96],[95,1715,89],[114,1702,61],[119,1715,38],[110,1737,57]],
      [[101,1721,55],[102,1697,78],[119,1674,53],[111,1667,24],[96,1680,21]]
    ];
    wings.forEach((row,i)=>{
      const path=row.map(([x,y,z])=>[s*x,y+4*s,z]);
      sweep(path,t=>[24,22,19][i]*(.26+.8*sin(PI*t)**.46),i===1?0xe0dfe8:ice,3,12,16,1);
    });
    sweep([[s*5,1799,136],[s*31,1779,150],[s*66,1764,132],[s*87,1751,113],[s*92,1746,92]],t=>8+11*sin(PI*t),silver,3,12,13,1);
    bead([s*108,1636,50],12,gold);bead([s*109,1637,54],10,pearl,3,10,7);
    bead([s*108,1618,54],[13,15,13],pearl,3,10,7);
    bead([s*105-3,1622,65],3,0xffffff);
  }
  sweep([[-58,1770,137],[-14,1775,155],[13,1766,156],[39,1775,145],[48,1794,131]],t=>13.6*sin(PI*t),ice,3,10,12,1);
  // A blocked hat rather than a disc: shallow dish underneath, rolled welt,
  // angled crown, bias-cut grosgrain ribbon and an asymmetric upturn.
  const brim=[[82,110,-6,deep],[129,153,-9,sea],[175,199,-6,mint],[208,226,3,mint],
    [215,231,12,sea],[215,231,18,aqua],[210,227,22,aqua],[204,222,23,mint],
    [172,192,13,mint],[125,145,9,mint]];
  const hat=(a,w,d,h,flip=0)=>{
    const x=w*sin(a),z=d*cos(a);
    return [x-.088*h,1785+h+.071*x+.042*z+flip*(18*sin(a*2-.62)+27*sin(a)**4),20+z-.082*h];
  };
  grid(64,brim.length-1,(u,v,j)=>{
    const [w,d,h,c]=brim[j];return [hat(tau*u,w,d,h,smooth(w,128,225)),3,c,j<4?.76:1];
  },true);
  const crown=[[135,159,0],[140,161,18],[140,158,34],[129,148,108],[127,146,122],[121,139,132],[109,126,138],[88,103,139],[45,54,136],[0,0,134]];
  grid(48,crown.length-1,(u,v,j)=>[hat(u*tau,...crown[j]),3,mint,.96+.06*sin(tau*u*9)],true);
  const band=[[139,163,12,deep],[145,165,19,aqua],[145,165,22,sea],[145,164,37,deep],[143,163,47,sea],[140,160,58,sea],[139,159,62,aqua],[136,157,65,mint]];
  grid(48,band.length-1,(u,v,j)=>{
    const [w,d,h,c]=band[j],a=tau*u;return [hat(a,w,d,h+8*sin(a+.54)+4*cos(3*a)),3,c];
  },true);
  // Pinched bow above the nape. Two loops, dark lining, a jewelled keeper.
  for(const s of sides)grid(18,5,(u,v)=>{
    const t=tau*u,w=14+80*sin(t*.5),rise=13*sin(t*.5)+(v-.5)*(26+42*sin(t*.5));
    return [[s*w,1814+rise+s*9,-155+.002*w*w+23*sin(t)-8*sin(PI*v)],3,v===0||v===1?aqua:sea,.9+.34*cos(2*t)];
  },true);
  bead([0,1816,-163],[20,24,13],mint);bead([0,1817,-175],[11,11,6],pearl);
  for(let i=0;i<6;i++){
    const a=-.85+i*.37;
    grid(3,7,(u,v)=>{
      const w=16*(u-.5)*sin(PI*v),r=v*(87+35*sin(i*5));
      return [[-96-sin(a)*r+w*cos(a),1828+r*cos(a)+w*sin(a),150-33*v+7*sin(PI*u)],3,i%2?sea:aqua];
    });
  }
  sweep([[-110,1830,148],[-165,1883,115],[-176,1930,63],[-164,1969,4]],t=>9*(1-t)+.5,sea,3,8,14);
  flower(p,[-139,1839,91],34,-1.24,true);
  flower(p,[-58,1844,161],33,-.37,true);
  flower(p,[-105,1834,144],53,-.71,false);
}

function beehive(p){
  const {grid,bead,sweep}=p;
  const raven=0x1b1623,blue=0x2e293d,gloss=0x544357;
  // Lean the whole pile back from the forehead, and comb the channels in
  // a spiral so the highlights keep travelling round to the chase view.
  const sections=[ // height, width, centre, depth, offset, opening
    [1433,58,-104,43,0,1.51],[1482,122,-58,99,0,1.6],[1552,136,-29,130,-3,1.48],
    [1642,128,0,153,0,1.33],[1710,118,19,151,0,1.06],[1756,118,24,151,0,.85],
    [1785,130,16,156,0,.21],[1812,139,1,158,2,0],[1843,146,-9,159,4,0],
    [1878,155,-17,163,6,0],[1922,158,-25,163,5,0],[1962,146,-35,152,1,0],
    [1998,125,-46,132,-4,0],[2026,93,-52,104,-8,0],[2045,56,-59,64,-14,0],
    [2052,24,-64,30,-18,0],[2054,0,-68,0,-20,0]
  ];
  // Twist the rings, not just the pigment. The glints then lie on the
  // surface right out to the silhouette, even in a backlit profile.
  grid(112,sections.length-1,(u,v,j,i)=>{
    const [y,w,z,d,x,gap]=sections[j],l=gap+u*(tau-2*gap),a=l-.0056*max(0,y-1812);
    const k=1-smooth(y,1990,2054),wave=k*(4*cos(7*l)+1.8*sin(14*l+.2)+2*cos(3*l+1.73));
    const point=[x+(w+wave)*sin(a),y+k*(5*sin(3*l)+8*sin(a)),z+(d+wave)*cos(a)];
    const shine=bell((y-1940+19*sin(l*3))/81)*(.64+.21*sin(l*3));
    const light=.32+.15*cos(l*7)+.06*sin(l*14)+.06*cos(l*28);
    return [point,j===0?2.47:j===1?2.59:j===2?2.82:3,i%8===1&&j>7?gloss:blue,i%8===1&&j>7?.16+shine:light];
  });
  // Loose curls fall behind the shoulders. Feather their ends onto the
  // thorax so a glance doesn't swing them right through the collar.
  for(let i=0;i<11;i++){
    const k=(i-5)/5,h=1389+42*cos(i*4.52)+46*abs(k),d=57*k*k,f=cos(i*1.48);
    const tail=[[k*104,1802,-112+d],[k*128-5,1665,-143+d],[k*119+16,1582+30*f,-149+d],
      [k*126-13*f,1508+23*f,-177+d],[k*129+14*f,h+44,-169+d],[k*145-18*f,h,-149+d]];
    sweep(tail,t=>(34+5*cos(5*i))*(1-.12*t-.87*t**5),i%2?raven:0x282136,t=>3-.91*smooth(t,.32,.91),10,18,1);
  }
  for(const s of sides){
    sweep([[s*115,1821,36],[s*134,1741,-13],[s*128,1654,-38],[s*138,1560,-39],[s*143,1498,-12],[s*154,1464,14],[s*145,1437,12]],t=>30*(1-.99*t**4),raven,t=>3-.85*smooth(t,.36,.93),12,21,1);
    // Large gilt hoops and lacquered cherry studs.
    const loop=span(28,t=>[s*(110+19*sin(t*tau)),1597+39*cos(t*tau),35+29*sin(t*tau)]);
    sweep(loop,3.8,gold,3,6,32);
    bead([s*106,1638,33],10,gold);bead([s*106,1639,39],8,rouge);
    bead([s*121,1567,55],5.4,lemon);
  }
  // Side parting, one large swoop and several escaping points. Distinct
  // from the crown so both the brow arch and the sideburn are in silhouette.
  const fringe=[
    [[57,1816,113],[13,1799,156],[-50,1785,148],[-89,1764,112],[-106,1717,66],[-100,1676,64]],
    [[43,1819,111],[-14,1824,142],[-82,1797,121],[-111,1767,87],[-127,1713,21]],
    [[56,1808,123],[88,1784,106],[108,1747,75],[110,1688,56],[99,1652,66]],
    [[21,1791,162],[-26,1762,157],[-62,1755,133],[-86,1756,101]],
    [[-96,1743,76],[-99,1682,67],[-93,1632,74],[-102,1588,71],[-96,1559,80]],
    [[96,1754,93],[99,1711,69],[97,1667,73],[90,1624,68]]
  ];
  fringe.forEach((path,i)=>{
    sweep(path,t=>[24,26,23,8.2,8,6][i]*(.7+.49*sin(t*PI))*(1-.98*t**4),i===1?blue:raven,3,12,19,1);
  });
  for(let i=0;i<3;i++)sweep([[52,1815+4*i,132],[8,1797+i*6,181],[-43,1784+6*i,173],[-81,1761+9*i,142],[-112,1726+5*i,91]],t=>.1+2.1*sin(PI*t),i===1?gloss:blue,3,5,16);
  // A rolled scarlet silk scarf encircles the hair, knotted to one side.
  const scarf=(a,v,w)=>[(156+w)*sin(a),1796+40*v+20*cos(a)+7*sin(3*a),2+(182+w)*cos(a)];
  grid(56,7,(u,v,j)=>[scarf(tau*u,[.12,0,.15,.31,.61,.88,1,.82][j],[-18,1,4,6,7,5,2,-27][j]),3,[wine,wine,cherry,rouge,cherry,rouge,wine,wine][j]],true);
  for(let i=0;i<28;i++)bead(scarf(tau*i/28,i%2?.67:.32,7),4.2,pearl,3,6,4);
  flower(p,[130,1798,105],58,.94,true);flower(p,[155,1813,54],31,1.3,true);
}

// Interpolate a run of pattern sections at any height; the decorative work
// goes through exactly the same projection and weighting as the foundation.
function section(rows,y){
  let i=1;while(i<rows.length-1&&y>rows[i][0])i++;
  const a=rows[i-1],b=rows[i],t=(y-a[0])/(b[0]-a[0]);
  return a.map((x,j)=>mix(x,b[j],t));
}
function spine(y){return smooth(y,954,1100)+smooth(y,1110,1300)}
function skirt(a,y){
  if(y>=970)return spine(y);
  // Blend through the centre gusset, but let the outsides of the hem
  // travel with their own thighs on the long running stride.
  const k=smooth(970-y,0,191)*(.88-.07*cos(a)),side=smooth(sin(a),-.44,.44);
  return [0,4,10,k*side,k*(1-side)];
}
function tailoring(p,queen){
  const {grid}=p;
  const cloth=queen?mint:0x201831,hem=queen?603:749;
  // height, half width, depth, Z. Shape the lower third into godets.
  const shape=queen?[
    [603,232,181,-4],[618,230,179,-4],[671,223,171,-6],[776,213,160,-5],[870,209,153,-4],
    [947,204,148,0],[1000,193,138,2],[1085,177,124,4],[1130,174,118,6],
    [1210,178,122,13],[1281,186,125,13],[1336,189,129,14],[1372,194,128,8],
    [1424,201,108,3],[1466,207,97,1],[1490,196,90,0],[1506,168,83,0],
    [1523,113,70,-3],[1530,70,61,-3]
  ]:[
    [749,238,161,1],[765,235,162,2],[804,226,159,2],[843,216,155,2],[878,206,149,2],[912,196,143,1],[940,189,137,0],[975,180,129,1],
    [1030,164,113,4],[1109,143,96,5],[1140,140,93,5],[1195,145,100,7],
    [1248,154,108,10],[1307,165,120,15],[1340,171,124,15],[1372,175,119,12],
    [1413,179,109,6],[1445,186,93,3],[1474,193,79,1],[1486,182,72,0],
    [1504,131,67,1],[1513,88,62,0],[1530,60,55,-2],[1558,51,53,-3],[1588,49,53,-5]
  ];
  function form(a,y,d=0){
    const [,rx,rz,z]=section(shape,y),sx=sin(a),sz=cos(a),k=1-smooth(y,hem,queen?1040:1115);
    const fold=(queen?4:5.2)*cos(14*a+.004*y)+2.8*sin(8*a-.005*y)+1.2*sin(22*a+.007*y);
    const w=d+fold*k+1.65*sin(7*a+.027*y)*bell((y-1142)/173);
    const ease=1+(queen?.11:.064)*sin(2*a)**2;
    const bustle=(queen?3:7)*bell((y-1340)/53)*sin(4*a)**2*max(0,sz);
    return [(rx*ease+w)*sx,y+k*(5*sin(3*a)+3*sin(5*a)+(queen?2:7)*sin(9*a)),(rz*ease+w+bustle)*sz+z];
  }
  const neckline=a=>queen?1530:1377+33*sin(2*a)**2*max(0,cos(a))-17*max(0,cos(a))**24-8*sin(a)**2;
  function piece(a,y,c,d=0,l=1){return [form(a,y,d),skirt(a,y),c,l]}
  const n=64;
  const rows=shape.map(r=>r[0]).filter(y=>y<=(queen?1523:1340));
  grid(n,rows.length,(u,v,j)=>{
    const a=tau*u,y=rows[j]??neckline(a);
    const flounce=(1-smooth(y,hem,1050))*(.12*cos(14*a+.004*y)+.06*sin(8*a-.005*y));
    const dart=bell((abs(sin(a))-.59)*18)*bell((y-1200)/266);
    return piece(a,y,cloth,0,.9+flounce-.15*dart+.031*cos(6*a+.02*y)-.16*abs(sin(a))**8);
  },true);
  // Turn the hem back on itself, with a contrasting underskirt.
  grid(n,4,(u,v,j)=>piece(tau*u,hem+[87,-11,-14,-6,3][j],[ink,queen?deep:wine,queen?sea:cherry,cloth,cloth][j],[-31,-17,-9,0,0][j]),true);
  for(const [y,h,c] of queen?[[10,4,sea],[16,3,aqua]]:[[5,17,cherry],[26,4,pearl],[35,3,rouge]])
    grid(n,1,(u,v)=>piece(tau*u,hem+y+v*h,c,3.5),true);
  // Inset lining closes the skirt even when the chase lens is low and
  // a leading knee has lifted the front clear of the opposite thigh.
  grid(32,1,(u,v)=>[[172*v*sin(u*tau),hem+115,128*v*cos(u*tau)],skirt(u*tau,hem+115),ink],true);
  if(queen)regalia(p,form,piece);else roses(p,piece,neckline);
}

// Skin above the neckline, shaped sleeves (or bare arms), cuff trims and
// jewellery. Joint blends leave the elbow free to fold at a full sprint.
function sleeves({grid,bead},queen){
  const rows=queen?[[875,40,44],[889,47,49],[951,45,48],[1021,50,55],[1096,55,58],[1138,53,57],
    [1156,57,64],[1175,54,61],[1192,59,67],[1225,57,64],[1281,59,69],[1394,68,80],[1445,69,83],
    [1472,62,72],[1492,47,57],[1506,18,27],[1511,0,0]]:
    [[906,24,25],[960,29,32],[1010,32,36],[1085,41,44],[1124,40,42],[1162,35,42],
      [1200,38,41],[1274,44,48],[1331,46,54],[1370,44,57],[1424,52,62],[1456,51,60],[1479,38,48],[1495,19,27],[1500,0,0]];
  for(const s of sides){
    const arm=s===1?7:13,lower=arm+1;
    function point(a,y,pad=0){
      const [,rx,rz]=section(rows,y),dx=sin(a),dz=cos(a),k=smooth(y,1415,1512);
      const fold=queen?2.3*sin(6*a+y*.03)+3.6*cos(a*3+.077*y)*bell((y-1162)/82):0;
      return [s*(198-26*k+(rx+pad+fold)*dx),y,(rz+pad+fold)*dz-7*bell((y-1156)/71)];
    }
    grid(24,rows.length-1,(u,v,j)=>{
      const a=u*tau,[y]=rows[j],blend=smooth(y,1408,1508)*smooth(-sin(a),-.47,.94);
      const joint=blend?[2,arm,0,1-blend,0]:arm+1-smooth(y,1106,1220);
      const l=.91+.11*sin(a)-.13*bell((y-1162)/27)+.046*cos(4*a+.024*y);
      return [point(a,y),joint,queen?mint:y<960?0xbd8462:0xdc996f,l];
    },true);
    function band(y,h,d,c,bone){
      grid(20,3,(u,v,j)=>[point(u*tau,y+h*[.06,0,1,.92][j],d-[9,0,0,9][j]),bone,c,j===0?.5:1],true);
    }
    if(queen){
      band(854,58,1,0x1e1a29,lower);band(888,63,6,sea,lower);band(895,48,8,mint,lower);
      band(939,4,10,aqua,lower);
      for(const y of [903,926])bead(point(1.28,y,11),[5,7,7],lemon,lower);
    }else{
      for(const [y,h,c] of s<0?[[912,14,gold],[929,4,lemon],[943,9,cherry]]:[[914,8,gold],[930,23,ink],[954,5,lemon]])band(y,h,5,c,lower);
      if(s===1){bead(point(1.54,941,7),[8,20,20],gold,lower);bead(point(1.54,941,13),[6,15,15],pearl,lower)}
      // Old-school heart flash and stars wrap onto the moving deltoids.
      const print=(x,y,c,pad=2.6)=>[point(1.16+x/51,y,pad),arm,c];
      if(s<0){
        for(const [w,h,c,d] of [[1,1,ink,2.5],[.83,.78,cherry,3.4]])grid(24,3,(u,v)=>{
          const a=tau*u,x=29*sin(a)**3,z=13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a);
          return print(v*w*x,1372+2*h*v*z,c,d);
        },true);
        grid(12,1,(u,v)=>print(73*(u-.5),1363+17*v+5*sin(6*u),0xffdda1,4.8));
        for(let j=0;j<3;j++)grid(10,1,(u,v)=>print((u-.5)*(42-10*j),1314-11*j+5*v+5*cos(5*u),ink));
      }else{
        for(let j=0;j<2;j++)grid(10,2,(u,v)=>{
          const a=u*tau,r=(round(u*10)%2?.42:1)*(j?13:23)*v;
          return print(sin(a)*r+j*19-12,1363+cos(a)*r-j*39,ink);
        },true);
      }
    }
  }
}

function stockings({grid,bead},queen){
  const tint=queen?0xae795f:0x352537,shoe=queen?0x201d2b:cherry;
  const calf=[[62,26,27,2],[105,31,34,0],[151,33,36,-6],[231,40,46,-11],[338,56,60,-9],
    [390,58,59,-6],[470,48,52,-2],[516,48,54,3],[549,50,55,5],[601,54,57,3],
    [713,60,68,5],[793,68,72,4],[905,64,71,0],[962,40,36,0]];
  for(const s of sides){
    const hip=s===1?4:10,foot=hip+2;
    grid(18,calf.length-1,(u,v,j)=>{
      const [y,rx,rz,z]=calf[j],a=tau*u;
      return [[106*s+rx*sin(a),y,z+rz*cos(a)],hip+1-smooth(y,474,581)+.76*(1-smooth(y,61,144)),tint,.86+.095*cos(a)-.18*smooth(y,513,791)];
    },true);
    // Shoe welt, rounded toe box and an instep that rocks with the foot.
    const shoeRows=[[0,39,59,94,ink],[4,46,67,119,ink],[10,48,68,131,ink],[16,48,68,136,0x403040],[19,48,68,136,shoe],
      [37,47,68,134,shoe],[51,45,65,121,shoe],[59,41,52,102,shoe],[65,40,38,84,shoe],[70,39,28,71,tint],
      [81,35,18,56,tint],[98,32,6,39,tint],[117,27,0,32,tint]];
    grid(22,shoeRows.length-1,(u,v,j)=>{
      const a=tau*u,[y,w,z,d,c]=shoeRows[j];
      return [[s*106+w*sin(a)*(1+.146*cos(a)),y+(j>5&&j<10?8:0)*(-cos(a)),z+d*cos(a)],foot,c,.83+.18*sin(a*3)];
    },true);
    grid(22,1,(u,v)=>[[s*106+v*39*sin(tau*u),0,59+v*94*cos(tau*u)],foot,ink],true);
    if(queen){
      bead([s*106,60,122],[33,10,12],gold,foot);
      bead([s*106,65,120],[21,7,9],ink,foot);
    }else{
      grid(18,1,(u,v)=>[[s*106+35*sin(tau*u),119+13*v,-1+39*cos(tau*u)],hip+1.22,cherry],true);
      bead([s*141,125,1],9,gold,hip+1.22);
    }
  }
}

function regalia({grid,bead,sweep},form,piece){
  // Princess seams on the back, inset kick pleat, front placket. Work
  // from the silhouette so the piping still follows a travelling hem.
  for(const s of sides){
    for(const [w,c] of [[.037,sea],[.012,aqua]])grid(1,32,(u,v)=>{
      const y=623+814*v,a=PI+s*(.54+.14*bell((y-1080)/185)+.12*v+(u-.5)*w);
      return piece(a,y,c,c===sea?4:5);
    });
    grid(2,12,(u,v)=>piece(PI+s*(.025+.24*(1-v)**2)*u,601+396*v,u===1?mint:sea,5),false);
    // Welt pockets with a little standing lip and a light edge.
    grid(12,4,(u,v,j)=>piece(s*(.47+u*.63),964+72*u+v*39,[deep,sea,mint,mint,aqua][j],[5,12,12,15,13][j]));
    grid(8,3,(u,v)=>piece(s*(.22+.9*u),1302+105*u+6*v,sea,3.4));
  }
  for(const [a,w,c,d] of [[-.161,.039,sea,5],[-.137,.017,aqua,6],[.136,.012,sea,4]])
    grid(1,38,(u,v)=>piece(a+w*u,605+782*v,c,d));
  for(let i=0;i<8;i++){
    const y=735+94*i,[x,h,z]=form(0,y,6),joint=skirt(0,y);
    bead([x,h,z],[15,15,6],deep,joint,10,5);bead([x,h,z+4],[13,13,6],lemon,joint,10,5);
    bead([x,h,z+7],[10,10,6],aqua,joint,9,5);
  }
  // A fan of darker silk behind three strings of graduated pearls.
  grid(28,7,(u,v)=>piece((u-.5)*1.64*v,1381+147*v,deep,5));
  for(const s of sides){
    const roll=[[1373,0,.032,5],[1409,.18,.196,6],[1443,.35,.26,6],[1472,.45,.36,6],
      [1489,.54,1.01,7],[1507,.65,1.44,9],[1517,.88,1.68,10],[1522,1.04,1.26,8],[1529,1.28,.43,6]];
    grid(9,roll.length-1,(u,v,j)=>{
      const [y,a,w,d]=roll[j],c=u===0||u===1?aqua:mint;
      return piece(s*(a+w*u),y,c,d+4*sin(PI*u),.94+.12*cos(u*PI));
    });
    // Turn the contrasting lining over the collar behind the head.
    grid(18,3,(u,v,j)=>{
      const a=s*(1.24+u*1.91),w=[90,104,114,107][j],d=[72,93,106,101][j];
      return [[w*sin(a),[1513,1522,1549,1554][j]-12*cos(a),d*cos(a)],2,[sea,deep,mint,aqua][j]];
    });
  }
  for(let k=0;k<3;k++){
    const m=11+2*k;
    const string=span(m*2,u=>{
      const t=2*u-1,a=1.59*t,c=max(0,cos(a));
      const point=[(68+k*11)*sin(a),1542-(69+24*k)*c**1.46,(111+13*k)*c**.78+21*sin(a)**2-20*t**8];
      bead(point,7.05+.88*c,pearl,2,8,5);return point;
    });
    sweep([[-34,1544,-63],...string,[34,1544,-63]],1.7,lemon,2,4,m*2+2);
  }
  // Sapphire and diamond cluster pinned opposite the cross-body strap.
  const [x,y,z]=form(-.57,1385,17),jewel=(a,b,d)=>[x+a-.35*d,y+b,z+d+.35*a-.22*b];
  for(let i=0;i<9;i++){
    const a=i*tau/9;
    bead(jewel(26*sin(a),27*cos(a),2),[8.1,14,7],gold,2,7,4,-a);
    bead(jewel(26*sin(a),27*cos(a),7),[6,11,5],pearl,2,7,4,-a);
  }
  bead(jewel(0,0,6),[19,22,8],lemon,2,10,5);
  bead(jewel(0,0,10),[15,18,10],0x174ca1,2,9,5);
  bead(jewel(-6,6,18),4,0xbffffe,2);
  bead(jewel(0,-48,5),[9,13,9],pearl,2);
}

function roses({grid,bead,sweep},piece,neckline){
  // Open shoulders and a piped sweetheart neckline, with twin velvet
  // straps passing over the shoulders and meeting again at the back.
  const rows=[1362,1377,1392,1413,1445,1474,1486,1504,1513,1530,1558,1588];
  grid(48,rows.length-1,(u,v,j)=>{
    const a=u*tau,y=rows[j],l=.96-.26*smooth(y,1495,1580)-.14*bell((y-1480)/12)*sin(3*a)**2;
    return piece(a,y,y>=1558?0xcc8057:0xdc996f,-4,l);
  },true);
  grid(64,5,(u,v,j)=>{
    const a=u*tau;
    return piece(a,neckline(a)-17+v*23,[wine,cherry,rouge,pearl,pearl,ink][j],4+2*sin(v*PI));
  },true);
  for(const s of sides){
    const strap=[[1390,114,111],[1420,116,99],[1460,125,82],[1493,126,56],[1507,128,26],
      [1510,126,-22],[1498,124,-49],[1469,119,-74],[1419,111,-87],[1362,94,-105]];
    grid(4,strap.length-1,(u,v,j,i)=>{
      const [y,x,z]=strap[j];return [[s*(x+28*u-14),y-6*u,z-(u-.5)*sign(z)*13],2,[pearl,cherry,rouge,cherry,ink][i]];
    });
  }
  const chain=span(24,t=>{
    const a=(t-.5)*5.3;return [59*sin(a),1542-104*max(0,1-abs(2*t-1)*1.68)**1.2,105*cos(a*.88)+10];
  });
  sweep(chain,2.4,gold,2,5,28);
  for(const s of sides)bead([s*6,1426,118],[8.5,15,5],gold,2,8,5,-s*.67);
  bead([-7,1432,123],3,lemon,2);
  // Scatter graphic hand-cut roses on midnight satin. The petals are
  // projected into the curved cloth, including darts and skirt fluting.
  function bloom(a,y,r,rotation,alt){
    const radius=section([[789,235],[952,191],[1090,144],[1190,150],[1370,172]],y)[1];
    const at=(x,h,c,d)=>{
      const theta=a+(x*cos(rotation)-h*sin(rotation))*r/radius;
      const height=min(neckline(theta)-18,y+(x*sin(rotation)+h*cos(rotation))*r);
      return piece(theta,height,c,d);
    };
    for(const s of sides){
      grid(2,5,(u,v)=>{
        const x=s*(.29+v*1.27),h=.25+.65*v+(u-.5)*.73*sin(PI*v);
        return at(x,h,u===0?0x0e7169:u===1?0x49d190:0x77d787,4.5);
      });
    }
    const dark=alt?0xb20d3a:0x950a37,mid=alt?0xfb5260:cherry,light=alt?0xffb486:0xff5863;
    grid(18,3,(u,v,j)=>{
      const t=tau*u,w=v*(.93+.147*cos(6*t)+.08*sin(3*t+1));
      return at(sin(t)*w,cos(t)*w,[dark,mid,mid,dark][j],5.6);
    },true);
    for(let i=0;i<3;i++)grid(7,1,(u,v)=>{
      const t=i*tau/3+u*2.35,w=.35+.43*sin(u*PI)+(.15+.2*sin(u*PI))*(v-.52);
      return at(w*sin(t),w*cos(t),v?light:mid,8);
    });
    grid(12,1,(u,v)=>{
      const t=7.6*u,w=.29*(1-u)+v*.135;
      return at(w*sin(t),w*cos(t),alt?pearl:0xffba6d,9);
    });
  }
  for(const [y,n,r,offset] of [[863,10,47,.07],[1007,9,41,.4],[1215,8,36,.08],[1322,9,39,.37]]){
    for(let i=0;i<n;i++){
      const a=(i+offset)*tau/n;
      bloom(a,y+12*sin(8*i),r*(.97+.14*sin(i*4+y)),.94*sin(i*7+y),i%3===1);
    }
  }
  // A scatter of cream pin-dots between motifs, not over the flowers.
  for(const [y,n] of [[808,28],[938,24],[1064,21],[1164,21],[1271,22]])for(let i=0;i<n;i++){
    grid(7,1,(u,v)=>piece(tau*(i+.13)/n+.033*v*sin(tau*u),y+6*v*cos(tau*u),pearl,5.3),true);
  }
  // Cinched cherry-red belt with raised edges and an enamel clasp.
  grid(48,6,(u,v,j)=>piece(tau*u,1074+72*v,[wine,rouge,cherry,0xa40027,cherry,rouge,wine][j],[1,9,10,10,10,9,1][j]),true);
  for(const [a,y,w,h,c,d] of [[-.34,1072,.68,74,lemon,13],[-.27,1081,.54,56,wine,16],[-.07,1107,.37,8,gold,19]])
    grid(9,2,(u,v)=>piece(a+w*u,y+h*v,c,d));
}

export function iconA(id,lib){
  const queen=id==='queen';
  const style={look:'look1',face:queen?'face7':'face1',hands:'hands1',shoes:'shoes04',height:queen?.915:.93,width:queen?1.04:.94,
    gloves:queen?0x302c3e:null,palette:[0xffffff,queen?0x09edbd:0xb92145,0x332b37,queen?0xfff7eb:0xffd5b9,0,0xeeeeee]};
  const base=lib.assemble(style,0),p=atelier(),face=sculpt(base,queen);
  portrait(p,queen,face);
  if(queen)coronet(p);else beehive(p);
  tailoring(p,queen);sleeves(p,queen);stockings(p,queen);
  return {geometry:p.finish(base),style};
}
