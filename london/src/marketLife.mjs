// The bridge at market time, c. 1630. All patterns, tailored parts and the
// walking rig use millimetres here; the public scene and animation use metres.
// Local +Z is the front of the pattern. One skinned draw per complete costume.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';

const {sin,cos,PI,sqrt,abs,min,max}=Math, tau=2*PI, sides=[-1,1];
const clamp=(x,a=0,b=1)=>max(a,min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const blend=(a,b,t)=>a+(b-a)*t;
const wrap=(a,n)=>a-Math.floor(a/n)*n;
const leather=0x5c3723, ink=0x30211d, brass=0xe0ae60, sole=0x291e19, bone=0xfff0d4;
const complexions=[0xd99c75,0xefb692,0xbc7956,0xcc8760,0xdf9d70,0xe6ac83,0x94583b,0xb67654];
// Portrait, wool, petticoat / breeches, sleeve, binding, hair, headwear,
// handwork. A travelling stationer is seen from behind in the follow camera.
const cast=[
  ['Stationer',0,0x375966,0x433a33,0x466d78,0xb5753b,0x47291a,'felt','letters'],
  ['Fruit seller',1,0x993c2c,0x394e58,0xb65436,0xcb8c48,0x824429,'coif','apples'],
  ['Mercer',2,0x53353b,0x403034,0x704045,0xcba060,0x635041,'sugarloaf','roll'],
  ['Laundress',3,0x47675d,0x874732,0xe3c390,0x996e3c,0x412a1c,'kerchief','linen'],
  ['Apprentice',4,0x956035,0x455457,0x754631,0xcc9047,0x9d4b24,'cap',''],
  ['Widow',5,0x464443,0x5f5148,0x554b45,0x8a714e,0x90877a,'bonnet','purse'],
  ['Bookbinder',6,0x744535,0x403732,0xa27042,0xdcaa5f,0x241b16,'wool','apron'],
  ['Silkwoman',7,0x345461,0x6a3540,0x526d78,0xecb86e,0x352217,'hat','purse'],
  ['Baker',2,0x765636,0x584236,0xdebe93,0x99673b,0x483324,'cap','apron'],
  ['Countrywoman',3,0x805729,0x425546,0x674128,0xb9874d,0x513724,'hat','apples'],
  ['Porter',0,0x5b6249,0x574333,0x79664c,0xaf8651,0x35241c,'wool','roll'],
  ['Seamstress',1,0x455a49,0x805341,0x6b7453,0xba854e,0x633620,'coif',''],
  ['Clothier',4,0x743d2e,0x443a36,0x94503b,0xdfac62,0x79371a,'felt','purse'],
  ['Market wife',5,0x754446,0x484e58,0xc59f77,0xb98d56,0x765243,'kerchief','linen'],
  ['Compositor',6,0x415b50,0x46403d,0x567965,0xbc8645,0x221a15,'cap','letters'],
  ['Ribbon seller',7,0x935035,0x51405a,0x955034,0xcd9b59,0x302019,'coif','apples']
];

// Joint names also index the skin palette. Each coordinate is an absolute
// point in the rest pattern. Legs are two equal links for the foot solve.
const joints=[[-1,0,896,0],[0,0,1005,0],[1,0,1460,15]];
for(const s of sides){
  const i=joints.length;
  joints.push([1,s*196,1360,0],[i,s*225,1062,0],[i+1,s*235,812,0],
    [0,s*94,896,0],[i+3,s*94,494,0],[i+4,s*94,92,0]);
}
const hip=0, body=1, head=2, arm=s=>s<0?3:9, leg=s=>arm(s)+3;
const lids=joints.length;
joints.push([head,0,1599,115]);
function mannequin(geometry,material){
  const mesh=new T.SkinnedMesh(geometry,material),bones=[];
  for(const [parent,x,y,z] of joints){
    const b=new T.Bone(), [,X,Y,Z]=joints[parent]||[0,0,0,0];
    b.position.set((x-X)*.001,(y-Y)*.001,(z-Z)*.001);
    (bones[parent]||mesh).add(b); bones.push(b);
  }
  mesh.bind(new T.Skeleton(bones));
  mesh.receiveShadow=true;
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.91,0),1.15);
  return mesh;
}

// Indexed strips for garment patterns, ellipsoids, hair locks and narrow
// piping. A point may be tied to one joint or to [first,second,secondWeight].
// Atlas coords in pixels, from the upper left (see tools/marketLifePaint.py).
function tailor(lod){
  const pos=[],uv=[],tint=[],tri=[],weights=[],indices=[],seams=[],rgb=new T.Color();
  const near=lod===2, mid=lod>0, detail=(a,b,c)=>lod===0?a:lod===1?b:c;
  function vertex([x,y,z],j,c,k=1,u=800,v=900){
    const i=pos.length/3;
    // The margin beside each painted temple is a skin swatch. Use that for
    // the ears, neck and hands instead of stretching a textile across them.
    const skin=complexions.indexOf(c);
    if(skin>=0){u=13+(skin%4)*256+sin(x*.03)*6;v=110+(skin>>2)*288+cos(y*.035)*33;c=0xffffff;}
    pos.push(x*.001,y*.001,z*.001); uv.push(u/1024,1-v/1024);
    rgb.setHex(c).multiplyScalar(k); tint.push(rgb.r,rgb.g,rgb.b);
    if(typeof j==='number') {indices.push(j,0,0,0);weights.push(1,0,0,0);}
    else {indices.push(j[0],j[1],0,0);weights.push(1-j[2],j[2],0,0);}
    return i;
  }
  function quad(a,b,c,d){tri.push(a,b,c);if(d!=null)tri.push(c,d,a);}
  function patch(j,c,points,k=1,swatch=[32,850,180,995]){
    const [l,t,r,b]=swatch, corners=[[l,b],[r,b],[r,t],[l,t]];
    const ids=points.map((p,i)=>vertex(p,p[3]??j,c,p[4]??k,...corners[i]));
    quad(...ids);
  }
  // Each row [height,half width,half depth,centre Z,centre X,occlusion,skin].
  // Modifiers can sculpt the surface, change skinning and paint in UV space.
  function cut(j,c,rows,n,shape,start=0,end=tau,swatch=[16,848,1008,1008]){
    const [l,t,r,b]=swatch;
    for(let h=0;h<rows.length;h++){
      const [y,w,d=w,z=0,x=0,k=1,binding=j]=rows[h];
      const f=h/(rows.length-1);
      for(let i=0;i<=n;i++){
        const a=blend(start,end,i/n),s=sin(a),q=cos(a);
        const p={x:x+s*w,y,z:z+q*d,k,j:binding,c,u:blend(l,r,i/n),v:blend(b,t,f)};
        if(shape)shape(p,s,q,a,h,i,f);
        const id=vertex([p.x,p.y,p.z],p.j,p.c,p.k,p.u,p.v);
        if(h&&i)quad(id-n-2,id-n-1,id,id-1);
        if(i===n&&end-start===tau)seams.push(id-n,id);
      }
    }
  }
  function oval(j,c,x,y,z,w,h,d,n=detail(4,6,9),m=detail(2,3,5),shade=1){
    const rows=[];
    for(let i=0;i<=m;i++){
      const a=PI*(i/m-.5),u=max(.003,cos(a));
      rows.push([y+h*sin(a),w*u,d*u,z,x,shade*(.87+.13*sin(a))]);
    }
    cut(j,c,rows,n);
  }
  // Sweep a variable-width lock or cord along a path. A transported frame
  // keeps the highlight on the same side as the path curls around the neck.
  function cord(j,c,path,n=detail(3,4,5)){
    let across=new T.Vector3(0,0,1);
    for(let h=0;h<path.length;h++){
      const [x,y,z,r,k=1]=path[h];
      const dir=new T.Vector3().fromArray(path[min(path.length-1,h+1)])
        .sub(new T.Vector3().fromArray(path[max(h-1,0)])).normalize();
      if(abs(across.dot(dir))>.98)across.set(1,0,0);
      const side=new T.Vector3().crossVectors(dir,across).normalize();
      across.crossVectors(side,dir);
      for(let i=0;i<n;i++){
        const a=tau*i/n,u=sin(a)*r,v=cos(a)*r;
        const id=vertex([x+u*side.x+v*across.x,y+u*side.y+v*across.y,z+u*side.z+v*across.z],j,c,k*(.93+.07*cos(a)));
        if(h){const prev=i?id-1:id+n-1;quad(prev-n,id-n,id,prev);}
      }
    }
  }
  function finish(){
    const g=new T.BufferGeometry();g.setIndex(tri);
    for(const [name,arr,n] of [['position',pos,3],['uv',uv,2],['color',tint,3],['skinWeight',weights,4]])
      g.setAttribute(name,new T.Float32BufferAttribute(arr,n));
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
    g.computeVertexNormals();
    // Closed strips have two UVs at the join, but share a lighting normal.
    const normal=g.attributes.normal,v=new T.Vector3(),w=new T.Vector3();
    for(let i=0;i<seams.length;i+=2){
      const a=seams[i],b=seams[i+1];
      v.fromBufferAttribute(normal,a).add(w.fromBufferAttribute(normal,b)).normalize();
      normal.setXYZ(a,v.x,v.y,v.z);normal.setXYZ(b,v.x,v.y,v.z);
    }
    return g;
  }
  return {cut,patch,oval,cord,detail,mid,near,finish};
}

// Anatomical rings: chin, mental crease, mouth, nose wings, zygoma, sockets,
// brow ridge, temples, cranium. The portrait follows the sculpt, not a card.
function portrait(f,l){
  const {cut,oval,cord,mid,near,detail}=f;
  const {face,skin,hair,woman,hat,id}=l;
  const width=[1,.96,1.07,.99,.95,1.02,1.04,.97][face];
  const nose=[1,.78,1.05,.9,.95,.98,.8,.8][face];
  const profile=near?[
    [2,1,2,54,.56],[0,17,22,77,.75],[4,30,38,65,.9],[15,47,59,49,1],[29,60,72,38,.94],
    [39,65,81,34,1],[46,68,83,33,1],[53,71,85,29,1],[64,74,87,24,1],
    [69,76,88,23,1],[74,77,90,21,1],[81,80,93,19,1],[96,84,96,15,1],
    [107,85,98,10,1],[116,85,98,9,.98],[124,86,100,9,1],[134,86,103,10,1],
    [143,86,104,9,1],[159,86,104,6,.93],[180,84,99,3,.84],[201,72,84,0,.78],
    [222,44,55,-4,.7],[230,1,1,-4,.6]
  ]:mid?[[0,28,27,77,.7],[22,55,65,45,1],[47,69,82,33,1],[69,76,89,23,1],[78,78,90,22,1],[99,84,97,14,1],[116,85,99,9,1],[137,86,104,8,1],[169,86,104,4,.85],[206,67,77,0,.8],[229,1,1,0,.68]]:
    [[0,42,50,50,.68],[54,72,88,22,1],[130,87,103,9,1],[181,85,104,0,.8],[226,12,17,0,.7]];
  cut(head,0xffffff,profile.map(([y,w,d,z,k])=>[1475+y,w*width,d,z+13,0,k]),detail(8,20,48),(p,s,q,a,h)=>{
    const y=profile[h][0],x=abs(p.x)/width;
    if(q>0){
      const wing=sin(PI*clamp((y-63)/20));
      const bridge=y<78?smooth((y-63)/15):1-smooth((y-78)/56);
      const radius=(11+6*wing)*(face===6||face===7?1.22:1);
      p.z+=nose*(bridge*29*Math.exp(-((x/radius)**2))+wing*6*Math.exp(-(((x-14)/6)**2)));
      p.z+=q*(6*smooth(x/37)-5*Math.exp(-(((x-33)/19)**2+((y-116)/10)**2)));
      p.y+=smooth(x/64)*max(0,28-y*.7);
      p.u=128+(face%4)*256+p.x/width;
    }else p.u=128+(face%4)*256+sin(a)*101+(s<0?-1:1)*(1-abs(s))*99;
    // Gradual transition into the jaw and throat; slightly different jaws
    // and cheekbones as well as the different painted features.
    const jaw=clamp(1-y/72);
    p.y+=jaw*(11*(x/61)**2+max(0,-q)*14);
    p.x*=1+jaw*[.06,-.024,.13,.015,.03,.085,.11,-.02][face];
    if(y<16)p.z-=jaw*max(0,-q)*16;
    p.v=264+288*(face>>2)-y;
    p.k*=(q>0?1.09:.78)*(1-.22*jaw*jaw)*(1-.12*smooth((y-139)/21));
  });
  if(mid)for(const s of sides){
    oval(head,skin,86*s*width,1572,21,14,29,17,7,4);
    if(near){
      // Small curved lids slide over the two painted irises. At rest they
      // lie just inside the face; no animated textures or extra render pass.
      const lid=(p,u,v,a,row,i,t)=>{
        const x=15+36*i/10,q=sqrt(1-(x/85)**2),arch=sin(PI*i/10);
        p.x=x*s*width;p.y=1592+(t-.5)*14*arch;
        p.z=121+98*(q-1)+q*(6*smooth(x/37)-3*arch)+2*t;
        p.k=.61+.22*sin(PI*t);
      };
      cut(lids,skin,[[0,0],[0,0],[0,0]],10,lid);
      cut(lids,ink,[[0,0],[0,0]],10,(p,u,v,a,h,i,t)=>{
        lid(p,u,v,a,h,i,.14*t);p.z+=.35;
      });
      oval(head,0x9c563f,96*s*width,1574,24,5,17,9,6,4);
      cord(head,skin,[[95*s*width,1559,23,3],[100*s*width,1580,14,4],[98*s*width,1592,22,4],[94*s*width,1583,33,3]]);
    }
  }
  // The back hair is a shaped, scalloped shell. Leave the cheeks clear.
  const long=!woman&&(hat==='felt'||hat==='sugarloaf'),short=hat==='wool';
  const bottom=long?1450:short?1514:woman?1519:1487;
  cut(head,hair,[[bottom,83,78,-17,0,.48],[bottom+40,104,92,-14,0,.7],[1578,105,110,-6],[1643,102,118,1],[1692,83,93,0],[1713,1,1]],detail(8,18,36),(p,s,q,a,h)=>{
    const side=smooth((q+.13)/.82);
    p.y+=side*max(0,1653-p.y)+(h<2?sin(11*a+.56)*12:0);
    p.k*=.91+.22*sin(a*14+h*.64);
    p.z+=max(0,q)*(short?2:12);
  });
  if(mid)for(const s of sides){
    const n=near?(long?9:woman?3:5):2;
    for(let i=0;i<n;i++){
      const a=(i+.16)*1.7/n+.95,u=s*sin(a),v=cos(a),phase=i*2.38+s;
      const y=bottom+sin(i*4+s)*13+(woman?23:0)+(i===0?43:0);
      const wave=long?14:7,points=[];
      for(let k=0;k<=8;k++){
        const t=k/8,w=wave*sin(phase+t*8.7)*sin(t*2.7),c=sin(phase+t*6);
        const r=blend(82,107,smooth(t*3))+(long?11:6)*t*c;
        const width=near?[9,15,16,17,17,16,13,9,1][k]:16;
        points.push([r*u+w*v,blend(short?1640:1654,y,t),1.065*r*v-w*u-13*t,width,1+.36*c]);
      }
      cord(head,hair,near?points:[points[0],points[2],points[6],points[8]],near?6:4);
      if(near&&!woman&&i%2===0)cord(head,hair,points.slice(2).map(([x,y,z,r],k)=>[x+u*r,y,z+v*r,k===6?.5:2.3,1.51]),4);
    }
    if(near&&!short){
      const b=woman?0:-8;
      cord(head,hair,[[1*s,1666+b,105,9],[27*s,1658+b,115,16,1.25],[51*s,1647+b,105,18],[70*s,1628+b,88,16,.85],[79*s,1614+b,74,9],[75*s,1597+b,62,1]],8);
      if(woman)for(let i=0;i<3;i++)cord(head,hair,[[s*(1+i),1661-i*3,114,2,1.22],[s*31,1664-4*i,129,3,1.57],[s*57,1647-4*i,121,3,1.34],[s*76,1624-4*i,97,1]],4);
    }
  }
  if(!woman&&id!==4&&id!==8){
    const beard=id===2||id===10||id===6, point=id===0||id===12;
    if(beard||point){
      const end=beard?1424:1458;
      cut(head,hair,[[end,6,7,103,0,.57],[end+13,beard?36:18,23,99],[1484,beard?55:29,38,90],[1498,beard?63:25,34,92],[1508,beard?61:15,26,96]],detail(5,10,20),(p,s,q,a,h)=>{
        p.y+=abs(s)*h*(beard?5:0);p.k*=.95+.19*sin(8*a+.4*h);
      });
      if(mid&&beard)for(const s of sides)cord(head,hair,[[81*s,1564,56,9],[70*s,1521,76,18],[48*s,1491,93,23],[26*s,1461,93,17,.76]]);
    }
    if(mid)for(const s of sides)cord(head,hair,[[2*s,1536,127,3],[14*s,1534,129,7],[28*s,1528,124,7],[44*s,1521,116,5],[53*s,1524,107,1]],near?7:4);
  }
}

const braid=[16,582,1008,633], lace=[16,644,1008,698], willow=[8,710,1016,826];
function millinery(f,l){
  const {cut,oval,cord,patch,detail,mid,near}=f;
  const {id,hat,woman,trim,coat,shirt}=l;
  const n=detail(8,16,32);
  if(woman){
    // Linen coif, gathered at the nape over a caul; the front seam sweeps
    // up from behind the ears to a shallow point over the widow's peak.
    const dark=hat==='bonnet',c=dark?0x38302a:shirt;
    const edge=(p,s,q,a,h)=>{
      const r=clamp((q+.32)/1.32),rise=197*smooth(r)+44*sin(r*PI)-19*smooth((q-.89)*10);
      p.y+=rise*clamp((1722-p.y)/238);
      p.z+=r*35-10;
      const pleat=cos(a*17-h*.4);
      p.k*=.93+.09*pleat;
      if(q<.2)p.z+=pleat*3;
    };
    cut(head,c,[[1484,85,90,-18,0,.61],[1506,117,119,-20],[1584,122,143,-23],[1662,118,136,-12],[1710,78,93,-9],[1727,1,1]],n,edge);
    if(mid)cut(head,bone,[[1482,90,98,-15],[1505,120,125,-15],[1528,125,139,-17]],n,edge,0,tau,lace);
    oval(head,c,0,1567,-137,77,67,67,detail(5,8,14));
    if(mid){
      for(const s of sides){
        oval(head,c,s*29,1506,-164,35,20,18);
        patch(head,c,[[s*6,1503,-166],[s*34,1505,-167],[s*57,hat==='kerchief'?1345:1444,-173],[s*19,hat==='kerchief'?1362:1440,-181]]);
      }
      oval(head,c,0,1510,-177,18,16,15);
    }
    if(hat!=='hat')return;
  }
  const felt=id===0?0x352e2c:id===12?0x4b3630:id===9?0x795330:0x373031;
  if(hat==='wool'||hat==='cap'){
    const flat=hat==='cap',c=flat?id===4?0x66352a:0x453933:coat;
    const tilt=(p,s,q,a,h)=>{p.y+=8*s+4*q;p.k*=.95+.08*cos(9*a);p.x+=flat?9:0;};
    cut(head,c,flat?[[1624,102,121],[1640,118,139],[1641,153,158,15],[1663,168,172,18],[1702,141,139,6],[1723,82,87,-9],[1731,1,1,-7]]:
      [[1612,105,122],[1648,117,129],[1702,100,116,-7],[1736,63,73,-21],[1749,1,1,-31]],n,tilt);
    if(mid){
      cut(head,flat?ink:c,[[1618,114,126],[1624,118,131],[1645,117,135],[1651,106,121]],n,tilt);
      if(!flat)oval(head,c,0,1751,-32,15,13,14);
    }
    return;
  }
  // Turned felt with a wired, slightly rolled edge; tall, tapering crown for
  // the mercer, lower and broader for the stationer. A ribbon with a cockade.
  const tall=hat==='sugarloaf',w=tall?189:woman?228:218,top=tall?1840:woman?1830:1789;
  const base=woman?1680:1642,cap=tall?73:woman?93:111,bw=woman?136:124;
  const tilt=(p,s,q)=>{p.y+=.078*p.x-.044*p.z+(id===12?-11:0);};
  const rim=(p,s,q,a,h)=>{tilt(p);const roll=clamp((Math.hypot(p.x,p.z)-116)/96);
    p.y+=roll*(15*sin(2*a+.35)+13+max(0,s)*22);};
  cut(head,felt,[[base-5,91,111],[base-7,w-4,w+9],[base+2,w,w+12],[base+8,w-4,w+10],[base+8,bw-6,bw]],n,rim);
  cut(head,felt,[[base-3,bw,bw+12,0,0,.62],[base+35,bw-4,bw+5],[top-18,cap,cap+7,-6],[top-4,cap-6,cap,-6],[top,cap-15,cap-8,-7],[top-1,1,1,-7]],n,tilt);
  if(mid){
    cut(head,id===0?0xa04c31:trim,[[base+11,bw+4,bw+16],[base+43,bw-1,bw+7]],n,tilt);
    if(near){
      cut(head,brass,[[base+12,bw+5,bw+17],[base+18,bw+4,bw+16]],n,tilt,0,tau,braid);
      const x=-(bw+2),y=base+13;
      for(let j=0;j<7;j++){
        const u=cos(j*tau/7),v=sin(j*tau/7);
        cord(head,id===0?0xaf5937:trim,[[x-2,y,-4,7],[x-7,y+22*u,22*v,12],[x-6,y+28*u,28*v,7]],5);
      }
      oval(head,brass,x-16,y,0,8,11,11);
      for(const s of sides)patch(head,id===0?0xa04c31:trim,[[x,y,-8],[x-2,y+9,5],[x+12,y+20*s,-86],[x+21,y+20*s-18,-87]]);
    }
  }
}

function collar(f,l){
  const {cut,cord,oval,patch,detail,mid,near}=f;
  const {id,shirt,woman}=l;
  const neck=detail(8,14,24);
  const neckWidth=woman?54:61;
  cut(body,l.skin,[[1368,72,74,4,0,.33],[1445,neckWidth,64,8,0,.57],[1495,neckWidth-1,67,9,0,.54,[body,head,.6]],[1527,neckWidth+3,66,12,0,.5,head]],neck);
  cut(body,shirt,[[1395,105,98],[1448,80,86],[1463,73,78],[1463,neckWidth-1,62,4,0,.65]],neck);
  if(id===2||id===5){
    // An old-fashioned set ruff retained by two older inhabitants.
    const gather=(p,s,q,a,h)=>{const r=cos(a*27);p.y-=q*17;
      p.y+=r*(h===0||h===3?1:9);p.k*=.93+.22*r;};
    cut(body,shirt,[[1408,86,89],[1419,175,168],[1446,172,164],[1455,86,87]],detail(12,32,108),gather);
    if(near)cut(body,bone,[[1419,176,169],[1447,173,165]],108,(p,s,q,a,h)=>{p.y-=q*17;p.y+=9*cos(a*27);p.k*=.91+.19*cos(a*27);},0,tau,lace);
    return;
  }
  // Falling band or folded kerchief. The shoulder points and the centre
  // corners hang independently, separated at the throat by two band strings.
  const long=woman||id===0||id===12;
  const shape=(p,s,q,a,h,i,t)=>{
    const edge=1-t,front=max(q,0),form=front**3;
    p.y-=edge*(form*(long?96:45)+max(-q,0)*19+19*abs(s));
    p.y+=edge*front*smooth((q-.89)*11)*(woman?-40:20);
    p.z+=edge*form*31;
    p.x+=Math.sign(s)*edge*front*(long?13:6);
    p.k*=.93+.09*cos(8*a+1.3*t);
  };
  for(const s of sides){
    const start=s===1?.018:-PI,end=s===1?PI:-.018;
    cut(body,shirt,[[1362,208,151],[1381,178,138],[1426,107,113],[1453,80,87,6]],detail(5,10,18),shape,start,end);
    if(near){
      cut(body,bone,[[1360,210,153],[1369,201,149]],18,(p,u,q,a,h,i)=>shape(p,u,q,a,h,i,h*.11),start,end,lace);
      if(!woman){
        const y=1310+s*11;
        cord(body,shirt,[[0,1436,101,2],[s*12,1380,136,2],[s*21,y,175,2]],4);
        oval(body,shirt,s*21,y,175,5,10,5,5,3);
      }
    }
  }
  if(mid)oval(body,woman?brass:shirt,0,1415,118,12,11,8);
}

function doublet(f,l){
  const {cut,oval,cord,patch,detail,near,mid}=f;
  const {id,woman,coat,trim,shirt,prop}=l;
  const w=woman?145:157, n=detail(8,14,28);
  const pattern=woman?[[938,180,142,0,0,.74,hip],[1015,w,115],[1080,149,115],[1206,170,133,10],[1260,181,152,13],[1305,184,140,8],[1364,193,106,0,0,.9],[1415,98,87,0,0,.58]]:
    [[926,194,142,0,0,.72,hip],[1008,w,123],[1074,163,128],[1164,182,136,4],[1268,203,143,1],[1336,212,123],[1380,189,99,0,0,.84],[1418,97,85,0,0,.52]];
  cut(body,coat,pattern,n,(p,s,q,a,h)=>{
    p.k*=.96+.068*cos(10*a+.72*h)-.16*s**4;
    if(h===0)p.y-=max(0,q)**7*36;
    if(h===3||h===2)p.z+=q*4*sin(a*8+h);
  });
  if(mid){
    // Centre-front closure and back seam follow the shape, including the
    // waist reduction. Contrasting eyelets and lacing on the fitted bodice.
    for(const s of sides){
      const path=pattern.slice(1,7).map(([y,w,d,z=0])=>[s*(woman?36:14),y,d+z+(woman?1:2),3]);
      if(near){
        cord(body,trim,path,4);
        cord(body,coat,pattern.slice(1,7).map(([y,w,d,z=0],i)=>[s*(56+13*i),y,z-d*sqrt(1-((56+13*i)/w)**2)-1,4,1.38]),4);
      }
    }
    const depth=y=>{
      for(let j=1;j<pattern.length;j++){
        const [Y,,D,Z=0]=pattern[j], [b,,d,z=0]=pattern[j-1];
        if(y<=Y)return blend(d+z,D+Z,(y-b)/(Y-b));
      }
      return 100;
    };
    if(woman){
      for(let j=0;j<6;j++){
        const y=1040+j*32;
        for(const s of sides){
          if(near)oval(body,brass,s*26,y,depth(y)+2,5,5,4,5,3);
          cord(body,shirt,[[s*26,y,depth(y)+3,2],[0,y+16,depth(y+16)+6,2],[-s*26,y+32,depth(y+32)+3,2]],3);
        }
      }
    }else{
      for(let j=0;j<10;j++){
        const y=1042+j*28;
        oval(body,id===8?bone:brass,0,y,depth(y)+5,7,7,6,near?7:4,near?4:2);
      }
    }
    // Skirt of individual overlapping doublet tabs, with an opening over
    // each hip. The hip drives their lower edges, the spine drives the seam.
    const count=woman?10:12;
    for(let i=0;i<count;i++){
      const a=tau*(i+.03)/count,b=tau*(i+.968)/count;
      const shape=(p,s,q,a,h)=>{p.y-=q>0?34*q**6:0;p.k*=.97+.12*sin(4*a);};
      const bottom=woman?914:880;
      const W=woman?235:226,D=woman?203:185;
      cut(body,coat,[[bottom,W,D,0,0,.89,hip],[957,203,178,0,0,.92,hip],[1013,w+18,w*.94,0,0,.8]],near?4:2,shape,a,b);
      if(near)cut(hip,trim,[[bottom,W+2,D+2],[bottom+9,W-1,D+1]],4,shape,a,b,[16,582,128,630]);
    }
  }
  const belt=woman?shirt:leather;
  cut(body,belt,[[985,w+28,148,0,0,.56],[992,w+28,147],[1023,w+14,136],[1028,w+9,131,0,0,.75]],n);
  if(mid&&!woman){
    patch(body,brass,[[-25,991,151],[25,991,151],[25,1024,139],[-25,1024,139]]);
    patch(body,leather,[[-19,997,150],[19,997,150],[19,1018,143],[-19,1018,143]]);
    if(near)cord(body,brass,[[-22,1006,148,2],[8,1005,149,3]],4);
  }
  if(prop==='letters'){
    // Buff shoulder strap and an ox-hide document pouch, toward the back of
    // the hip. Doubled edges and line of stitching read from follow distance.
    for(const side of sides){
      const route=side<0?[[-139,1394,-55],[-113,1350,-112],[-60,1270,-151],[10,1188,-154],[76,1105,-131],[129,1014,-104],[160,949,-93]]:
        [[-139,1394,-55],[-141,1396,4],[-138,1379,62],[-100,1305,118],[-37,1236,155],[64,1142,148],[123,1073,102],[156,1007,66],[182,952,29]];
      for(let i=1;i<route.length;i++){
        const [x,y,z]=route[i-1],[X,Y,Z]=route[i];
        patch(body,0x935534,[[x-22,y,z],[x+22,y,z],[X+22,Y,Z],[X-22,Y,Z]]);
      }
      if(near)for(const k of sides)cord(body,0xbe8350,route.map(([x,y,z])=>[x+k*18,y,z+side*1.7,1.6]),3);
    }
    const turn=(p)=>{const x=p.x,z=p.z;p.x=130+x*.78-z*.63;p.z=-130+x*.63+z*.78;};
    cut(hip,0x653722,[[720,83,23],[730,120,46],[756,132,53],[921,131,49],[954,117,39],[955,1,1]],n,turn);
    cut(hip,0x995432,[[814,80,56],[836,129,58],[942,133,56],[968,120,20],[968,1,1]],n,turn,PI*.5,PI*1.5);
    if(mid){
      const tab=(x,y,z,r)=>{const p={x,z};turn(p);return [p.x,y,p.z,r];};
      for(const s of sides){
        cord(hip,leather,[tab(68*s,934,-51,10),tab(68*s,822,-52,10),tab(68*s,768,-49,8)],5);
        oval(hip,brass,...tab(68*s,819,-64,12),13,9,6,3);
      }
      if(near)cord(hip,0xc88a54,[tab(-118,852,-28,2),tab(-68,820,-52,2),tab(0,812,-58,2),tab(68,820,-52,2),tab(118,852,-28,2)],4);
    }
  }else if(prop==='purse'||(id===4&&mid)){
    cut(hip,leather,[[795,11,9,129,-154],[815,64,45,125,-154],[854,70,55,123,-154],[926,31,26,123,-154],[952,43,29,119,-154]],n,(p,s,q,a)=>{p.k*=.9+.18*cos(a*7);});
    if(mid){
      cord(hip,trim,[[-119,995,98,5],[-146,913,153,5],[-171,918,144,6],[-172,993,47,5]]);
      oval(hip,brass,-145,922,158,11,12,7);
    }
  }
}

function sleeves(f,l,s){
  const {cut,oval,cord,detail,near,mid}=f;
  const {woman,sleeve,coat,shirt,skin,prop,trim}=l;
  const upper=arm(s),fore=upper+1,hand=upper+2,n=detail(6,9,16),cx=s*235;
  const elbow=[upper,fore,.5],gather=woman||prop==='apron';
  const fold=(p,u,v,a,h)=>{
    const k=sin(7*a+.56*h)+cos(4*a-.9*h);
    p.k*=.95+.095*k+.085*u*s;p.z+=v*k*3.3;p.x+=u*k*3.3;
    if(gather)p.y+=5*cos(5*a+h);
    // Tuck the sleeve head into the separate shoulder wing.
    if(mid&&p.y>1290){
      const tuck=.25*smooth((p.y-1290)/47);
      p.x=blend(p.x,s*198,tuck);p.z*=1-tuck;p.y-=max(0,p.y-1330)*.28;
    }
  };
  cut(upper,sleeve,mid?[[1018,53,56,0,228*s,.63,fore],[1058,66,71,0,225*s,.75,elbow],[1091,72,76,0,221*s],[1115,66,72,0,219*s,.67],[1166,gather?94:77,gather?98:82,0,216*s],[1260,gather?103:83,gather?105:91,0,208*s],[1327,88,93,0,204*s],[1371,69,73,0,197*s],[1398,36,42,0,183*s],[1402,1,1,0,173*s]]:
    [[1024,60,64,0,225*s,.84,elbow],[1250,gather?97:82,94,0,206*s],[1351,79,83,0,201*s],[1398,10,10,0,182*s]],n,fold);
  cut(fore,sleeve,mid?[[811,41,43,0,cx],[885,54,58,0,cx],[972,67,68,0,230*s],[1010,62,64,0,228*s,.75],[1034,72,69,0,227*s],[1063,60,64,0,225*s,.71,elbow],[1093,36,42,0,224*s,.61,upper]]:
    [[811,43,47,0,cx],[989,66,70,0,228*s],[1073,59,65,0,225*s,.8,elbow]],n,fold);
  if(mid){
    // Welt at the armscye, turned-back cuffs, puffed shirt at the wrist.
    const cap=(p,u,v,a,h)=>{
      p.y-=(s*u*19+v*6)*clamp((1410-p.y)/52);
      p.k*=1+.09*cos(9*a);
    };
    const w=gather?113:94;
    cut(upper,coat,[[1306,w,w+4,0,206*s],[1324,w,w+2,0,204*s],[1371,85,90,0,192*s],[1403,43,54,0,176*s],[1409,1,1,0,161*s]],n,cap);
    if(near)cut(upper,trim,[[1306,w+2,w+6,0,206*s],[1317,w+2,w+6,0,205*s]],n,cap,0,tau,braid);
  }
  cut(fore,shirt,[[793,42,48,0,cx,.7],[810,52,53,0,cx],[862,62,61,0,cx],[867,49,53,0,cx]],n);
  if(near){
    cut(fore,bone,[[846,62,64,0,cx],[865,66,66,0,cx]],n,null,0,tau,lace);
    oval(fore,brass,cx+s*54,823,8,5,6,6,5,3);
  }
  const closed=(s===1&&(prop==='apples'||prop==='linen'||prop==='roll'))||(s===-1&&prop==='apples');
  cut(hand,skin,[[near?708:665,14,28,0,cx-s*8],[725,25,43,2,cx],[759,26,44,4,cx],[798,26,32,2,cx],[827,28,33,2,cx]],detail(5,7,10));
  if(mid){
    cord(hand,skin,[[cx-s*8,782,25,14],[cx-s*16,754,45,14],[cx-s*27,734,47,11],[cx-s*28,725,41,6]]);
    if(near)for(let i=0;i<4;i++){
      const z=31-20*i,y=654+[10,0,4,20][i];
      const k=closed?36:13+i*3;
      cord(hand,skin,[[cx,731,z,11],[cx-3*s,closed?703:694,z,10],[cx-s*k,closed?701:y+6,z-2,8],[cx-s*(k+7),closed?717:y+3,z-3,5],[cx-s*(k+9),closed?720:y+5,z-3,2]],6);
    }
  }
}

function hose(f,l,s){
  const {cut,cord,oval,detail,mid,near}=f;
  const {woman,id,lower,trim}=l;
  const thigh=leg(s),shin=thigh+1,foot=thigh+2,x=94*s,n=detail(6,10,18);
  const cloth=id===0||id===10?0x85755e:id===4||id===14?0xb7ae91:0x81796b;
  const knee=[thigh,shin,.5];
  // Under a full skirt only the shoe, ankle and lower stocking can show.
  // Ending the hidden hose early prevents a bent knee poking through linen.
  if(woman)cut(shin,cloth,[[65,35,42,0,x,.65,foot],[143,38,42,0,x],[262,44,52,-4,x,.64]],n);
  else cut(shin,cloth,mid?[[63,34,42,0,x,.56,foot],[113,35,39,0,x],[139,38,42,-1,x],[193,35,41,-1,x],[305,51,64,-10,x],[355,56,67,-11,x],[403,54,58,-5,x],[455,49,54,2,x,.76],[495,57,64,6,x,.74,knee],[547,67,72,0,x,.55,thigh]]:
    [[66,36,38,0,x],[346,55,64,-10,x],[495,55,61,3,x,.75,knee],[554,68,72,0,x,.58,thigh]],n);
  if(!woman){
    const tuck=(p,u,v,a,h)=>{const fold=cos(a*8+.48*h);p.x+=u*fold*4;p.z+=v*fold*4;p.k*=.89+.14*fold+.14*u*s;};
    cut(thigh,lower,mid?[[479,61,75,5,x,.63,knee],[508,72,82,2,x],[532,88,99,4,x],[551,106,119,3,x],[604,111,129,0,x],[722,117,142,-3,x],[834,116,151,-7,x],[920,107,139,-5,x*.87,.68,[hip,thigh,.36]],[979,86,119,0,x*.84,.54,hip]]:
      [[480,64,75,0,x,.86,knee],[575,108,123,0,x],[820,114,145,-4,x],[965,96,122,0,x*.8,.67,hip]],n,tuck);
    if(mid){
      cut(thigh,lower,[[473,68,78,6,x,.68,knee],[490,78,83,6,x,1.14,knee],[516,81,86,4,x],[531,74,81,4,x]],n);
      cut(thigh,trim,[[493,80,85,6,x,1,knee],[506,83,88,6,x]],n,null,0,tau,braid);
      if(near){
        cord(thigh,trim,[[s*201,880,1,3],[s*215,749,2,4],[s*211,617,6,4],[s*201,552,4,3],[s*175,511,7,3]]);
        for(const k of sides){
          cord(thigh,trim,[[s*172,508,15,6],[s*188,516,15+25*k,9],[s*190,498,15+34*k,8],[s*176,499,15,6]]);
          cord(thigh,trim,[[s*176,502,15,6],[s*182,477,12+9*k,7],[s*181,439+k*7,17+14*k,5]]);
        }
      }
    }
  }
  // Low quarters with a stacked heel, rounded square toe, latchets and ties.
  const shoe=id===0||id===2||id===5?0x3a2b24:0x563623;
  const square=(p,u,v)=>{p.x+=9*u*abs(v)+s*(p.z*.073);p.z+=v*abs(u)*11;};
  cut(foot,sole,[[0,57,131,61,x,.55],[13,61,136,61,x],[22,60,134,61,x]],n,square);
  cut(foot,shoe,mid?[[17,60,134,61,x,.72],[38,61,133,61,x],[53,59,124,55,x],[66,55,86,26,x],[96,49,57,1,x],[108,46,50,0,x],[107,35,40,0,x,.5]]:
    [[18,60,134,61,x],[55,59,123,55,x],[105,43,49,0,x]],n,square);
  if(mid){
    for(const k of sides)cord(foot,leather,[[x+k*50,64,25,10],[x+k*29,86,61,9],[x,89,79,9]]);
    if(near)for(const k of sides)cord(foot,shoe,[[x,92,75,6],[x+k*32,103,66,7],[x+k*33,95,89,6],[x,92,76,5],[x+k*21,68,111,5]]);
  }
}

function skirts(f,l){
  const {cut,detail,mid,near}=f;
  const {woman,prop,lower,trim,shirt,id}=l;
  const apron=prop==='apron';
  if(!woman&&!apron)return;
  // The two legs each carry a fan of pleats. A shallow weight near the hem
  // keeps fabric trailing the knee rather than stuck to the swinging shoe.
  function pleat(p,s,q,a,h,i,t){
    const u=cos((apron?8:14)*a+.64*sin(a*6)+t*1.2),r=(12+5*t)*smooth((995-p.y)/148);
    const groove=(1-u)**2*.25;
    p.x+=s*u*r;p.z+=q*u*r;p.k*=1.08-.34*groove;
    p.y+=cos(7*a+1.7)*6*(1-t);
    const j=leg(s<0?-1:1),k=clamp((965-p.y)/495);
    // Fall to zero on the centreline so adjacent pleats never split there.
    p.j=[hip,j,k*min(1,abs(s)*3)*(.21+.21*abs(s))*(q<0?.82:1)];
  }
  if(woman){
    const n=detail(12,28,56);
    cut(hip,lower,[[96,350,320,-24,0,.57],[116,353,323,-23],[223,336,310,-19],[465,298,274,-15],[735,247,223,-9],[886,204,175],[988,169,139,0,0,.78]],n,pleat);
    if(mid){
      cut(hip,trim,[[134,355,325,-23],[159,351,322,-22]],n,(p,s,q,a,h,i)=>pleat(p,s,q,a,h,i,.2),0,tau,braid);
      if(near)cut(hip,lower,[[100,343,316,-24],[136,332,307,-23],[173,325,295,-21]],n,(p,s,q,a,h,i)=>{pleat(p,s,q,a,h,i,.13);p.k*=.52;});
    }
  }
  if(woman&&prop==='purse')return;
  const n=detail(5,12,24),side=apron?.9:.79;
  const rows=apron?[[381,262,201,14,0,.71],[420,261,206,13],[648,244,185,12],[855,242,207,13],[949,208,180,10],[1008,182,158,7]]:
    [[248,352,325,-1,0,.81],[295,343,317,-1],[468,310,282,1],[737,258,237,4],[875,246,224,7],[953,216,189,6],[1004,176,154,8]];
  const c=id===6?0x895331:shirt;
  cut(hip,c,rows,n,pleat,-side,side);
  if(mid){
    const hem=rows.slice(0,2).map(([y,w,d,z])=>[y+5,w,d+4,z]);
    cut(hip,id===6?leather:bone,hem,n,(p,s,q,a,h,i)=>pleat(p,s,q,a,h,i,h/(rows.length-1)),-side,side,lace);
  }
}

function handwork(f,l){
  const {cut,cord,oval,patch,near,mid,detail}=f;
  const {prop,id}=l;
  const j=arm(1)+2;
  if(prop==='apples'){
    // A sample offered in the free hand. The fingers curl inwards around it.
    const offer=arm(-1)+2;
    oval(offer,id===9?0xd69d31:0xbf421e,-189,730,5,36,34,36,detail(5,7,12),detail(3,4,7));
    if(near){
      cord(offer,leather,[[-163,730,5,2],[-144,731,2,2]],4);
      patch(offer,0x728345,[[-151,731,1],[-145,716,5],[-153,696,4],[-159,719,1]]);
    }
    // Wicker creel. The sprung handle passes through the fingers; the wrist
    // counters the elbow's movement to keep the load hanging under gravity.
    const n=detail(8,14,24),x=232;
    cut(j,0xc28b4f,[[378,1,1,0,x,.53],[380,98,131,0,x,.72],[405,114,153,0,x],[531,138,196,0,x],[548,133,192,0,x],[526,1,1,0,x,.48]],n,null,0,tau,willow);
    for(const r of mid?[408,519,540]:[537]){
      const w=r===408?118:142,d=r===408?157:199;
      cut(j,0x996031,[[r-7,w-2,d-2,0,x],[r,w,d,0,x],[r+7,w-3,d-3,0,x]],n);
    }
    const bow=[];
    for(let i=0;i<=12;i++)bow.push([x-17,529+191*sin(PI*i/12),191*cos(PI*i/12),9]);
    cord(j,0xaa743b,bow,detail(3,5,7));
    if(near)for(let i=0;i<16;i++){
      const a=i*tau/16;
      cord(j,0xd4a268,[[x+115*sin(a),404,154*cos(a),3],[x+139*sin(a),533,197*cos(a),3]],4);
    }
    for(let i=0;i<(mid?12:5);i++){
      const a=i*2.4,u=x+sin(a)*sqrt(i)*31,v=cos(a)*sqrt(i)*44,y=574-i*3.3;
      oval(j,[0xb64120,0xa2a33d,0xe3a537,0x9e2c1e][(i+id)%4],u,y,v,35,32,35,detail(4,6,9),detail(2,3,5));
      if(near&&i<7){
        cord(j,leather,[[u,y+28,v,2],[u+5,y+42,v+3,2]],3);
        patch(j,0x67713d,[[u+4,y+38,v+2],[u+22,y+36,v-9],[u+40,y+30,v],[u+15,y+30,v+9]]);
      }
    }
  }
  if(prop==='roll'||prop==='linen'){
    // A corded pack of folded linens, or a bolt of dyed broadcloth.
    const x=221,roll=prop==='roll',dy=roll?118:86;
    for(let i=0;i<(roll?1:3);i++){
      const y=688-dy*(i+.5),c=roll?id===2?0x425b60:0x9b4d32:[0xffefcd,0xd8b78b,0xffe6bb][i];
      cut(j,c,[[y-dy*.5,2,2,0,x],[y-dy*.46,101,164,0,x],[y-dy*.31,112,184,0,x],[y+dy*.28,112,184,0,x],[y+dy*.46,102,170,0,x],[y+dy*.5,2,2,0,x]],detail(6,10,18),
        (p,s,q)=>{p.x+=s*abs(q)*39;p.z+=q*abs(s)*59;});
    }
    const bottom=roll?565:421;
    for(const k of sides){
      const z=k*83;
      cord(j,0xc29256,[[x-120,678,z,5],[x-120,bottom+7,z,5],[x,bottom,z,5],[x+120,bottom+7,z,5],[x+120,678,z,5],[x+68,690,z,5],[x,723,0,6],[x-70,690,z,5],[x-120,678,z,5]]);
    }
  }
}

// A short cloak pinned over one shoulder. The side nearest the elbow rides
// on the sleeve while the pleats at the back follow the turning spine.
function mantle(f,l){
  const {cut,oval,cord,near,mid,detail}=f;
  const {id}=l;
  if(id!==0&&id!==12&&id!==5)return;
  const black=id===5,c=black?0x383334:id===0?0x833c2a:0x46443c;
  const left=arm(-1),n=detail(8,20,48),lo=black?1.73:2.84,hi=5.49;
  const shape=(p,s,q,a,h,i,t)=>{
    const u=i/n,lower=1-t,wave=cos(32*u-.85*t+sin(11*u)*.68);
    const pleat=(3+12*lower)*wave;
    const shoulder=smooth((-s-.36)/.57);
    const span=sin(PI*u)**.7;
    const reach=black?358:520;
    p.y=1406+22*shoulder-lower*(154+reach*span)+6*lower*wave;
    const drop=clamp((1412-p.y)/140),over=smooth((1427-p.y)/89);
    const w=blend(186,336,over)+lower*37;
    const depth=blend(74,188,drop)+lower*56;
    // Ease over the outer deltoid rather than letting the sleeve pierce a
    // circular cape on its backswing. End the cloth beneath the collar.
    p.x=(w+pleat)*s;
    p.z=(depth+pleat)*q-37*lower;
    p.z+=q*shoulder*(75+30*lower);
    if(q<0&&s>-.42)p.z+=30*(1-drop);
    p.k*=.84+.28*wave+.08*t;
    p.j=[body,left,shoulder*(.89-.18*lower)];
  };
  const rows=Array.from({length:detail(5,8,12)},()=>[0,0,0]);
  cut(body,c,rows,n,shape,lo,hi);
  if(mid){
    // Wide woven galloon and its narrower guard, let into the lower edge.
    for(const [start,width] of [[.018,.021],[.055,.008]]){
      cut(body,black?0x877562:0xe5b571,[[0,0,0],[0,0,0]],n,(p,s,q,a,h,i)=>{
        shape(p,s,q,a,h,i,start+h*width);p.x+=s*2;p.z+=q*2;
      },lo,hi,braid);
    }
    if(!black){
      cord(body,leather,[[-237,1378,71,8],[-196,1364,111,7],[-152,1380,127,6],[-98,1397,110,6]]);
      oval(body,brass,-185,1369,125,23,22,9,10,5);
      if(near){
        oval(body,0x793221,-185,1369,133,16,16,6,10,4);
        for(let i=0;i<6;i++)oval(body,brass,-185+11*cos(tau*i/6),1369+11*sin(tau*i/6),138,4,4,3,5,3);
        oval(body,bone,-185,1369,141,5,5,3,6,4);
      }
    }
  }
}

// The passenger sits within arm's reach. Reuse the market's sculpt and atlas,
// but put the waterman on his own seat rig, not in the standing crowd pool.
function livery(ctx){return ctx.marketWeave??=ctx.tex('marketLifeLivery')}
export function wherryCostume(ctx,torso){
  const f=tailor(2),l={id:10,face:2,skin:complexions[2],hair:0x3b2820,coat:0x9f4429,trim:0xd49042,hat:'felt',shirt:0xf1d7ae,sleeve:0x883823,prop:'',woman:false};
  doublet(f,l);collar(f,l);portrait(f,l);millinery(f,l);
  const cloth=new LitSurface({map:livery(ctx),vertexColors:true,roughness:.83,side:T.DoubleSide});
  const mesh=mannequin(f.finish(),cloth),bones=mesh.skeleton.bones;
  mesh.name='Waterman · river livery';mesh.castShadow=true;mesh.rotation.y=-PI/2;mesh.position.y=-.887;torso.add(mesh);
  return ({t,sweep,rapid})=>{
    const blink=1-smooth(abs(wrap(t+.31,3.67)-.12)/.086);
    bones[lids].scale.y=.02+.98*blink;bones[lids].position.z=.1-.011*(1-smooth(blink*3));
    const glance=smooth((sin(t*1.38-2.41)-.65)*3);
    bones[head].rotation.set(-.103-.23*sin(sweep)+.041*cos(2.83*t),.137+.151*sin(.773*t)-.85*glance,.041*cos(t)+rapid*.06);
  };
}

function costume(id,lod){
  const [name,face,coat,lower,sleeve,trim,hair,hat,prop]=cast[id];
  const l={id,name,face,coat,lower,sleeve,trim,hair,hat,prop,woman:!!(face%2),skin:complexions[face],shirt:[0xfff0d6,0xf5e5ca,0xe8d9c2,0xe8d1aa][id%4]};
  const f=tailor(lod);
  for(const s of sides){hose(f,l,s);sleeves(f,l,s);}
  skirts(f,l);doublet(f,l);mantle(f,l);collar(f,l);portrait(f,l);millinery(f,l);handwork(f,l);
  // Alter build independently of height. The ankle solve stays unchanged;
  // broaden the older tradespeople and narrow the youngest apprentices.
  const g=f.finish(),p=g.attributes.position;
  const build=[1,.922,1.104,.97,.904,1.072,1.06,.926,1.11,1.034,1.087,.914,1.013,1.069,.941,.952][id];
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),w=(build-1)*smooth((y-.52)/.47)*(1-smooth((y-1.32)/.18));
    p.setX(i,p.getX(i)*(1+w));p.setZ(i,p.getZ(i)*(1+1.28*w));
  }
  return g;
}

// One cycle covers two steps. During stance the foot travels backwards at
// precisely walking speed. For swing the heel lifts first, then the toe rolls
// up for landing. Inverse kinematics, rather than independent knee sinusoids,
// keeps the sole on the cobbles even as the pelvis bobs.
function pose(a,t){
  const bones=a.mesh.skeleton.bones,phase=a.phase,motion=a.motion;
  const beats=phase*tau,stride=a.stride*motion,beat=cos(beats)*motion;
  const clock=t+a.seed,breath=sin(1.72*clock),idle=1-motion;
  const prop=cast[a.id][8],loaded=prop==='apples'||prop==='roll'||prop==='linen';
  const drop=.004+.006*motion+(.046+max(0,a.stride-.256)*.39)*beat*beat;
  const blink=1-smooth(abs(wrap(clock+.11,4.24+.91*sin(a.seed))-.11)/.106);
  bones[lids].scale.y=.02+.98*blink;
  bones[lids].position.z=.1-.011*(1-smooth(blink*3));
  const sway=.014*sin(beats)*motion+.007*sin(clock*.85)*idle;
  bones[hip].position.set(0,.896-drop,0);
  bones[body].rotation.set(.025+.056*motion+.011*breath+a.bend,.096*beat+.041*sin(clock*.69)*idle,sway);
  bones[head].rotation.set(-.038+.023*sin(2.3*clock)+a.nod,a.look-.08*beat+.06*sin(clock*1.37),-.018*sin(clock*.92));
  for(const s of sides){
    const j=leg(s),u=wrap(phase+(s<0?.5:0),1),k=clamp((u-.5)*2),lift=sin(PI*k)**2;
    const forward=stride*(u<=.5?1-4*u:2*smooth(k)-1-.12*sin(tau*k));
    const z=forward+idle*s*.036,h=motion*.098*lift;
    const dy=.804-drop-h,r=Math.hypot(z,dy),knee=Math.acos(clamp(r/.804,0,1)),angle=-Math.atan2(z,dy);
    bones[j].rotation.x=angle-knee;
    bones[j+1].rotation.x=2*knee;
    bones[j+2].rotation.set(-angle-knee+.218*sin(tau*k)*sin(PI*k)*motion,s*(idle*.12+.045),0);
    const i=arm(s),carry=s>0&&loaded;
    if(s<0&&prop==='apples'){
      const offer=idle*(.38+.62*smooth((sin(.95*clock)+.28)/1.24));
      bones[i].rotation.set(-.02-.3*offer-.1*beat,.23+.15*offer,-.09);
      bones[i+1].rotation.set(-1.21-.45*offer+.04*breath,0,.13);
      bones[i+2].rotation.set(.02+.21*offer,-1.31,.02);
      continue;
    }
    const talk=!carry&&a.gestures&&s===a.hand?idle*smooth((sin(clock*1.014)-.12)/.82):0;
    const swing=s*beat*.38,weight=carry?.16:1;
    const inspect=a.job==='browse'&&s===a.hand?talk:0;
    const shoulder=(swing+.106+.037*sin(clock*.93))*weight-.16*talk-.29*inspect;
    const elbow=(-.235-.13*motion+.076*s*beat-.036*breath)*weight-.99*talk+.34*inspect-(carry?.16:0);
    const out=s*(carry?.225:.069+.028*idle+.035*talk);
    bones[i].rotation.set(shoulder,-s*(.09+talk*.36),out);
    bones[i+1].rotation.set(elbow,0,s*(.03-talk*.16));
    bones[i+2].rotation.set(carry?-shoulder-elbow-.03:.095+.13*talk,s*(.74*talk-.83*inspect),carry?-out-.025:-s*.05);
  }
}

// Shopfront tableaux, from north to south. Angles are from local +Z. Leave
// the middle of the open draw and the approaches to the arches clear.
// [pattern, x, z, angle, height multiplier, activity]
const neighbours=[
  [6,1.19,-152,-1.05,1.044,'call'],[9,-1.23,-139,1.92,.945,'browse'],
  [11,1.22,-124,2.75,.96,'talk'],[8,1.2,-125.27,.24,1.03,'talk'],
  [14,-1.24,-111,1.17,.93,'call'],[5,1.27,-96.3,1.85,.944,'browse'],
  [4,-1.26,-84.7,-1.29,.906,'browse'],[13,-1.15,-76,1.14,.975,'call'],
  [2,1.23,-68,-.89,1.022,'talk'],[7,1.21,-66.8,-2.84,.984,'talk'],
  [12,-1.24,-54.6,1.84,1.047,'call'],[3,1.21,-45.9,1.24,.936,'browse'],
  [4,-1.19,-36.2,1.08,.916,'call'],[15,1.23,-27.9,1.19,.967,'browse'],
  [5,1.23,-16.1,1.36,.937,'browse'],[10,-1.26,-7.4,1.12,1.02,'call'],
  [11,1.28,1.3,1.7,.945,'browse'],[2,-1.24,9.43,1.06,1.034,'call'],
  [1,1.21,13.32,-.66,.967,'call'],[4,1.26,23.2,1.49,.926,'browse'],
  [6,-1.2,31.03,1.26,1.016,'call'],[5,1.16,35.63,1.85,.946,'browse'],
  [12,-1.17,47.86,1.96,1.018,'talk'],[13,-1.25,46.57,.41,.947,'talk'],
  [7,1.24,54.18,-.86,.979,'call'],[15,-1.19,67.44,.84,.964,'call'],
  [11,1.29,76.42,-1.11,.961,'call'],[9,-1.23,89.5,-1.3,.95,'browse'],
  [2,1.22,96.46,-2.25,1.013,'call'],[3,-1.22,105.9,-1.26,.958,'browse'],
  [6,1.23,121.72,-2.31,1.042,'call'],[15,-1.23,133,-1.84,.938,'browse'],
  [5,1.18,143.4,-.36,.964,'talk'],[14,1.25,144.75,-2.85,.975,'talk'],
  [4,-1.23,156.6,1.5,.922,'call']
];

// The two footways meet in a semicircle within the playable ends. A single
// speed keeps the progression spaced out even after a very long visit.
const turn=.49*PI,run=328,loop=2*(run+turn);
function route(a){
  const s=a.travel>=run+turn?-1:1,u=wrap(a.travel,run+turn),phi=max(0,u-run)/.49;
  a.baseX=s*(.49*cos(phi)+.057*sin(u*.37+a.seed)*sin(PI*min(1,u/run)));
  a.baseZ=s*(min(u,run)-164+.49*sin(phi));
  a.angle=(s<0?PI:0)-phi;
}

const ease=(v,target,k,dt)=>blend(v,target,1-Math.exp(-k*dt));
const turnTo=(v,target,k,dt)=>v+ease(0,wrap(target-v+PI,tau)-PI,k,dt);
function steer(a,player,others,walk,dt,first){
  let x=a.baseX,z=a.baseZ;
  const oldX=a.x,oldZ=a.z;
  const dz=z-player.z,dx=x-player.x;
  const width=a.load?.94:.84,edge=Math.sign(a.baseX);
  // Shopfront residents have one clear escape route: inward. Start moving
  // when the approaching player's projected path will use that side. Do
  // not pull a merchant out across someone already passing on the inside.
  const eta=clamp(-dz*player.vz/(player.vz*player.vz+.4),-.68,0);
  const projected=clamp(player.x-eta*player.vx,-1.36,1.36);
  const approach=abs(z-player.z+eta*player.vz);
  if(abs(dz)>3.3||abs(dx)>1.64)a.pass=0;
  if(!a.traveller){
    if(!a.pass&&abs(dz)<3.05&&approach<2.1&&edge*projected>.59&&
      (abs(dz)>.65||edge*player.x>.89)){
      a.pass=-edge;a.yieldZ=Math.sign(dz||1);
    }
    if(a.pass){
      const strength=smooth((3.28-abs(dz))/2.41);
      const target=clamp(min(edge*player.x,edge*projected)-width,-.34,.52);
      x=blend(x,edge*target,strength);
      z+=a.yieldZ*.22*strength;
    }
  }else{
    // Pick a passing side before entering personal space and hold it until
    // clear. Otherwise two walkers directly ahead could dance left/right.
    if(!a.pass&&abs(dz)<3.2&&abs(dx)<width+.12){
      a.pass=abs(projected)>.46?-Math.sign(projected):Math.sign(dx||x||1);
    }
    if(a.pass){
      const strength=smooth((3.22-abs(dz))/2.47);
      x+=a.pass*strength*max(0,width-dx*a.pass);
    }
  }
  // The shopkeeper has priority. Allow for a basket, avoid both the player
  // and a neighbour when squeezing past, and bias towards the usual lane.
  if(a.traveller&&abs(z)<163){
    let score=Infinity,best=x;
    for(let i=-13;i<=13;i++){
      const u=i*.1;
      let cost=(u-x)**2+.28*(u-oldX)**2;
      if(abs(dz)<2.5)cost+=29*smooth((2.5-abs(dz))/1.95)*max(0,width-abs(u-player.x))**2;
      for(const b of others){
        if(b===a||abs(z-b.z)>1.94)continue;
        const gap=b.load||a.load?.86:.73,sep=abs(u-b.x);
        if(sep<gap)cost+=19*smooth((1.94-abs(z-b.z))/1.48)*(gap-sep)**2;
      }
      if(cost<score){score=cost;best=u;}
    }
    // The lane grid is for scoring only; don't quantise a natural meander
    // into successive 10 cm hops on otherwise empty stretches of the road.
    if(abs(best-x)>.055)x=first?best:ease(oldX,best,9,dt);
  }
  const pace=first?3:dt*(a.pass?1.78:1.16);
  let X=oldX+clamp(x-oldX,-pace,pace),Z=a.traveller?z:oldZ+clamp(z-oldZ,-pace,pace);
  // Resolve conflicts in a *reachable* disc, never by teleporting across the
  // player's centreline. Include the previous position (wait a beat) and a
  // fan of possible steps if two people need to pass a third at a shop door.
  const radius=a.load?.79:.73,ox=X-player.x,oz=Z-player.z;
  const risky=b=>b!==a&&b.job!=='player'&&abs(b.z-Z)<.91&&abs(b.x-X)<.91;
  if(!first&&dt>0&&(ox*ox+oz*oz<radius*radius||others.some(risky))){
    const limit=dt*2.25;
    let best=Infinity;
    function consider(u,v){
      u=clamp(u,-1.36,1.36);v=clamp(v,-165,165);
      const dist=Math.hypot(u-player.x,v-player.z);
      let cost=(u-x)**2+(v-z)**2+180*max(0,radius-dist)**2;
      if(dist<1.12){
        const d=Math.hypot(u-player.x-player.vx*.16,v-player.z-player.vz*.16);
        cost+=8*max(0,radius-d)**2;
      }
      for(const b of others)if(risky(b)){
        const d=Math.hypot(u-b.x,v-b.z);
        cost+=88*max(0,(a.load||b.load?.77:.685)-d)**2;
      }
      if(cost<best){best=cost;X=u;Z=v;}
    }
    const moveLength=Math.hypot(X-oldX,Z-oldZ),k=min(1,limit/max(.00001,moveLength));
    consider(oldX+(X-oldX)*k,oldZ+(Z-oldZ)*k);
    consider(oldX,oldZ);
    for(let i=0;i<24;i++)consider(oldX+limit*sin(tau*i/24),oldZ+limit*cos(tau*i/24));
  }else if(!first){
    // Rejoin the lane gently after slowing to pass a shopper.
    Z=oldZ+clamp(Z-oldZ,-dt*1.58,dt*1.58);
  }
  X=clamp(X,-1.36,1.36);Z=clamp(Z,-165,165);
  if(!walk(X,Z))return;
  a.x=X;a.z=Z;
  const distance=first?0:Math.hypot(X-oldX,Z-oldZ);
  const speed=dt>0?distance/dt:0;
  a.motion=ease(a.motion,first&&a.traveller?1:clamp(speed/(a.traveller?.9:1.05)),13,dt);
  a.phase=wrap(a.phase+distance/(4*a.stride*a.scale),1);
  let target=a.angle;
  if(a.traveller&&abs(z)<163.9&&distance>.001){
    target+=clamp(wrap(Math.atan2(X-oldX,Z-oldZ)-target+PI,tau)-PI,-.58,.58);
  }else if(!a.traveller&&a.pass)target+=a.pass*.26*smooth((2.5-abs(dz))/2);
  a.yaw=first?target:turnTo(a.yaw,target,5.6,dt);
}

// One instanced pass for broad contact and the two smaller footprints. These
// matter under the cross houses, where the sky never casts a hard shadow.
function contact(root,count){
  const size=64,data=new Uint8Array(size*size*4);
  for(let i=0;i<size*size;i++){
    const u=(i%size+.5)/32-1,v=(Math.floor(i/size)+.5)/32-1;
    data[4*i+3]=Math.round(187*max(0,1-u*u-v*v)**2.8);
  }
  const tex=new T.DataTexture(data,size,size);tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const g=new T.PlaneGeometry(1,1).rotateX(-PI/2),batch=new T.InstancedMesh(g,mat,count*3);
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);batch.frustumCulled=false;
  batch.name='Falling shade';root.add(batch);
  const m=new T.Matrix4(),scale=new T.Vector3();
  function mark(x,z,yaw,w,h,y){
    m.makeRotationY(yaw).scale(scale.set(w,1,h)).setPosition(x,y,z);
    batch.setMatrixAt(batch.count++,m);
  }
  return actors=>{
    batch.count=0;
    for(const a of actors){
      const {x,z,yaw,scale:k,y}=a;
      if(y>.18)continue;
      mark(x,z,yaw,(a.id%2?1.26:1.03)*k,.89*k,.011);
      if(a.dist>19)continue;
      for(const s of sides){
        const u=wrap(a.phase+(s<0?.5:0),1),v=clamp(2*u-1),lift=a.motion*sin(PI*v)**2;
        const foot=a.mesh.skeleton.bones[leg(s)+2];
        const z0=k*(.059+(1-a.motion)*s*.036+a.motion*a.stride*(u<=.5?1-4*u:2*smooth(v)-1-.12*sin(tau*v)));
        const x0=k*.094*s;
        mark(x+cos(yaw)*x0+sin(yaw)*z0,z+cos(yaw)*z0-sin(yaw)*x0,yaw+foot.rotation.y,(.29-lift*.15)*k,(.54-lift*.28)*k,.012);
      }
    }
    batch.instanceMatrix.needsUpdate=true;
  };
}

export function buildMarketLife(scene,ctx,lost){
  const root=new T.Group();root.name='Bridge Row · market life';scene.add(root);
  const cloth=new LitSurface({map:livery(ctx),vertexColors:true,roughness:.91,side:T.DoubleSide});
  // Small warm bounce from the stalls. No scene lights, fog or global shader
  // changes. The street's skylight and shadows still do the modelling.
  const fill={value:0};
  cloth.customProgramCacheKey=()=> 'market-life-bounce-1';
  cloth.onBeforeCompile=shader=>{
    shader.uniforms.marketBounce=fill;
    shader.fragmentShader='uniform float marketBounce;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=marketBounce*diffuseColor.rgb*vec3(1.,.72,.48);
      #include <opaque_fragment>`);
  };
  const patterns=cast.map(()=>[]),all=[],active=[];
  const get=(id,level)=>patterns[id][level]??=costume(id,level);
  function spawn(id,x,z,yaw,scale,job){
    const mesh=mannequin(get(id,0),cloth);mesh.visible=false;
    mesh.scale.setScalar(scale);mesh.name=cast[id][0];root.add(mesh);
    const index=all.length,seed=1.39+index*2.411,traveller=job==='walk';
    const a={mesh,id,x,z,y:0,yaw,angle:yaw,baseX:x,baseZ:z,scale,job,seed,traveller,pass:0,
      phase:wrap(index*.387,1),motion:traveller?1:0,stride:id%2?.236:.256,look:0,nod:0,bend:0,
      gestures:!traveller&&job!=='player',hand:index%3?-1:1,load:['apples','linen','roll'].includes(cast[id][8])};
    all.push(a);return a;
  }
  const hero=spawn(0,0,0,0,1.026,'player');
  const neighboursHere=neighbours.filter(([,x,z])=>lost.walk(x,z)).map(row=>spawn(...row));
  const traffic=[12,3,6,7,4,9,10,5,14,11,8,1,12,13,4,7].map((id,i)=>{
    const a=spawn(id,0,0,0,.932+.09*(.5+.5*sin(i*76)), 'walk');
    a.travel=wrap(169.13+(i-4)*loop/16+3.21*sin((i-4)*17),loop);route(a);
    a.x=a.baseX;a.z=a.baseZ;a.yaw=a.angle;return a;
  });
  const shade=contact(root,all.length),visible=[],nearby=[];
  const visitor={x:0,z:0,vx:0,vz:0};
  let start=true;
  return function update({time=0,dt=0,camera,night=0,player}){
    const step=clamp(dt,0,.1),eye=camera?.position??player??lost.spawn;
    const p=player??eye;
    const moved=Math.hypot(visitor.x-p.x,visitor.z-p.z);
    const jump=start||moved>2.6;
    for(const axis of ['x','z']){
      const velocity=step?clamp((p[axis]-visitor[axis])/step,-4,4):0;
      visitor['v'+axis]=jump?0:ease(visitor['v'+axis],velocity,11,step);
      visitor[axis]=p[axis];
    }
    fill.value=.125-.067*clamp(night);
    if(player){
      const d=Math.hypot(hero.x-p.x,hero.z-p.z);
      const speed=abs(p.speed??(step?d/step:0));
      hero.x=p.x;hero.y=p.y||0;hero.z=p.z;hero.yaw=PI-(p.yaw||0);
      hero.motion=ease(hero.motion,clamp(speed/.94),14,step);
      hero.stride=ease(hero.stride,.254+.064*smooth((speed-1.1)/1.2),9,step);
      if(!jump&&d<1.1){
        const advance=min(d||step*speed,step*2.32);
        hero.phase=wrap(hero.phase+advance/(4*hero.stride*hero.scale),1);
      }
    }
    for(const a of neighboursHere)steer(a,visitor,all,lost.walk,step,jump);
    for(const a of traffic){
      a.travel=wrap(a.travel+step*1.047,loop);route(a);
      nearby.length=0;
      for(const b of all)if(b!==hero&&b!==a&&abs(a.baseZ-b.z)<2.6)nearby.push(b);
      steer(a,visitor,nearby,lost.walk,step,jump);
    }
    active.length=0;visible.length=0;
    for(const a of all){
      a.mesh.visible=false;
      if(a===hero&&!player?.visible)continue;
      a.dist=Math.hypot(a.x-eye.x,a.z-eye.z,(eye.y??1.6)-.97);
      if(a.dist>68&&a!==hero)continue;
      if(a!==hero&&Math.hypot(a.x-eye.x,a.z-eye.z)<.38&&(eye.y??1.6)<1.98)continue;
      active.push(a);
    }
    active.sort((a,b)=>(a===hero?-1:a.dist)-(b===hero?-1:b.dist));
    // Reserve every background silhouette first, then spend the remaining
    // allowance from the viewer out. Include two near casters in the budget
    // even if the parent enables a directional shadow map.
    let cost=all.length*6,casters=0;
    for(const a of active){
      if(visible.length===24)break;
      cost+=get(a.id,0).index.count/3;visible.push(a);
    }
    for(const a of visible){
      const {mesh,id,dist,seed}=a;
      let g=get(id,0);
      for(let level=a===hero||dist<7?2:dist<21?1:0;level>0;level--){
        const candidate=get(id,level),extra=(candidate.index.count-g.index.count)/3;
        if(cost+extra<=127500){cost+=extra;g=candidate;break;}
      }
      mesh.geometry=g;
      mesh.castShadow=casters<2&&dist<8&&cost+g.index.count/3<=127500;
      if(mesh.castShadow){casters++;cost+=g.index.count/3;}
      mesh.visible=true;mesh.position.set(a.x,a.y,a.z);mesh.rotation.y=a.yaw;
      const dx=p.x-a.x,dz=p.z-a.z,range=Math.hypot(dx,dz);
      const facing=wrap(Math.atan2(dx,dz)-a.yaw+PI,tau)-PI;
      const passing=smooth((3.75-range)/2.35)*smooth((1.94-abs(facing))/.91);
      const inspect=a.job==='browse',talk=a.job==='talk';
      const glance=a===hero?0:clamp(facing,-.73,.73)*passing;
      const watch=glance+(1-passing)*(a===hero?.046:talk?.12:.23)*sin(time*.69+seed);
      a.look=ease(a.look,watch,5,step);
      a.bend=inspect?.103+.039*sin(time*.93+seed):0;
      a.nod=(inspect?.22:0)+(talk?.055:.022)*sin((talk?3.8:1.75)*time+seed);
      pose(a,time);
    }
    shade(visible);start=false;
  };
}
