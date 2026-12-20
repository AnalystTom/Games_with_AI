// Night Run • the stolen No. 7 duffel. Local +Z is
// the wearer's front. The barrel and trims are one draw; only the sling flexes.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const {sin,cos,PI,abs,sign,max,min}=Math,V=T.Vector3;
const smooth=T.MathUtils.smoothstep;
const ink=0x19232c,edge=0x354047,brass=0xffcf78,orange=0xff7713;

function barrel(){
  const pieces=[];
  function part(g,dye,x=0,y=0,z=0){
    g.deleteAttribute('uv');
    const p=g.attributes.position,c=new T.Color(dye),colors=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++)c.toArray(colors,i*3);
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    pieces.push(g.translate(x,y,z));
  }
  function seam(points,r,dye,n=12,loop=false){
    part(new T.TubeGeometry(new T.CatmullRomCurve3(points,loop),n,r,5,loop),dye);
  }
  function tab(x,y,z,w,h,d,c,angle=0){part(new T.BoxGeometry(w,h,d).rotateZ(angle),c,x,y,z)}
  // Loft a soft-sided section. The canvas pinches in under both webbing
  // bands. Break the silhouette with bias creases and worn, darker gussets.
  const round=x=>sign(x)*abs(x)**.79;
  function shell(x,a,pad=0){
    const u=abs(x),end=smooth(u,.242,.288);
    const crease=.0034*sin(49*x+5*a)+.002*sin(87*x-3*a)+.0021*sin(103*x+9*a);
    const pinch=1-smooth(abs(u-.151),.012,.043);
    const r=pad+crease-.006*pinch-.027*end;
    return new V(x,(.137+r)*round(cos(a))+.009*end-.004*cos(16*x),-(.143+r)*round(sin(a)));
  }
  function band(start,end,n,pad,dye){
    const xyz=[],rgb=[],indices=[],c=new T.Color();
    for(let i=0;i<=n;i++)for(let j=0;j<=28;j++){
      const a=j*PI/14,x=start+(end-start)*i/n,k=xyz.length/3;
      const p=shell(x,a,pad),wear=sin(163*x+7*a)*cos(73*x-13*a);
      const edgeWear=1-smooth(abs(abs(x)-.151),.008,.045);
      const shaded=.84+.18*cos(a)+.096*wear-.13*smooth(abs(x),.231,.28)-.21*edgeWear;
      const face=dye||(p.y<-.105?0x99470c:abs(x)>.247?0xf09609:0xffc313);
      xyz.push(p.x,p.y,p.z);c.set(face).multiplyScalar(shaded).toArray(rgb,k*3);
      if(i<n&&j<28)indices.push(k,k+29,k+1,k+1,k+29,k+30);
    }
    const g=new T.BufferGeometry();g.setIndex(indices);
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();pieces.push(g);
  }
  band(-.283,.283,36,0);
  for(const s of [-1,1]){
    const x=.151*s;
    band(x-.019,x+.019,4,.007,ink);
    for(const side of [-1,1]){
      const u=x+side*.016;band(u-.0014,u+.0014,1,.009,0x716952);
    }
    const ring=Array.from({length:24},(_,j)=>shell(.248*s,j*PI/12,.003));
    seam(ring,.0041,0x713909,28,true);
    // Bulging end panels, bound end pocket, handles and reinforcement tape.
    part(new T.SphereGeometry(1,16,12).scale(.022,.122,.127),0xeb920b,s*.272,.006,0);
    part(new T.SphereGeometry(1,14,8).scale(.019,.072,.106),0xffb414,s*.283,-.028,0);
    tab(s*.299,.02,0,.007,.012,.165,ink);tab(s*.304,.013,-.05,.009,.037,.014,brass);
    tab(s*.286,.079,0,.02,.055,.053,ink);
    seam([new V(s*.275,.083,-.041),new V(s*.317,.089,0),new V(s*.275,.083,.041)],.008,ink,7);
    for(const d of [-1,1]){
      tab(x,.07,d*.132,.044,.056,.016,ink);
      tab(x,.085,d*.143,.028,.005,.004,brass);
    }
    seam([new V(-.151,.076,s*.131),new V(-.09,.139,s*.127),new V(0,.154,s*.112),new V(.09,.135,s*.124),new V(.151,.076,s*.131)],.012,ink);
    seam([new V(-.059,.149,s*.12),new V(0,.154,s*.112),new V(.059,.146,s*.12)],.016,edge,6);
  }
  const zip=Array.from({length:23},(_,i)=>shell((i-11)*.024,0,.006));
  seam(zip,.009,ink,24);seam(zip.map(v=>v.clone().add(new V(0,.008,0))),.0025,brass,24);
  tab(-.18,.147,0,.034,.011,.022,brass);tab(-.199,.145,-.025,.014,.012,.061,ink);
  tab(-.199,.145,-.059,.015,.012,.014,orange);
  // Face towards the chase camera: rolled binding, ink badge and orange 7.
  const disc=(r,z,dye)=>part(new T.CylinderGeometry(r,r,.006,32).rotateX(PI/2),dye,0,-.011,z);
  disc(.065,-.142,0x783707);disc(.061,-.147,brass);disc(.057,-.151,ink);
  tab(0,.018,-.156,.066,.015,.005,orange);tab(-.005,-.016,-.156,.017,.074,.005,orange,.517);
  tab(-.006,-.011,-.157,.034,.007,.005,orange);
  const g=mergeGeometries(pieces),p=g.attributes.position,uv=[];
  for(let i=0;i<p.count;i++)uv.push((p.getX(i)+p.getZ(i)*.78)*4.5,(p.getY(i)-p.getZ(i)*.46)*4.5);
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g;
}

// A small, tileable swatch on the canvas and tape. Mip-filter the tight
// weave; its dust and faded patches should never sparkle in a sprint.
function twill(){
  const n=128,data=new Uint8Array(n*n*4);
  let seed=77;
  for(let i=0;i<n*n;i++){
    seed=(1664525*seed+1013904223)>>>0;
    const x=i%n,y=i>>7,u=x*PI/64,v=y*PI/64;
    const grain=seed/4294967296-.5,wear=sin(7*u+4*v)*cos(13*v-3*u);
    const value=min(255,Math.round(235+grain*47+wear*18+12*sin((x+y)*PI*.5)));
    data.set([value,value,value,255],i*4);
  }
  const tex=new T.DataTexture(data,n,n);tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;
  tex.generateMipmaps=tex.needsUpdate=true;return tex;
}

// The strap is a ribbon with woven selvedges: over the shoulder, across
// the chest and underneath the arm. Endpoints ride the independent bag,
// while the contact points stay on the articulated jacket, not a rigid box.
function sling(actor,material){
  // bone, local centre, outward normal, width (half)
  const rows=[
    [-1,-.068,.118,.067,0,0,-1],
    [2,-.075,-.048,-.15,0,0,-1],
    [2,.003,.035,-.155,0,0,-1],
    [2,.085,.117,-.161,0,.2,-1],
    [2,.125,.171,-.132,0,.5,-1,.032],
    [2,.136,.219,-.095,0,.75,-.64,.032],
    [2,.141,.243,-.036,0,1,0,.032],
    [2,.142,.242,.018,0,1,.18,.032],
    [2,.139,.217,.076,0,.7,.72,.032],
    [2,.124,.176,.108,0,.4,1,.032],
    [2,.093,.112,.131,0,.2,1],
    [2,.017,.033,.157,0,0,1],
    [2,-.066,-.041,.156,0,0,1],
    [1,-.157,.102,.129,-.61,0,.79],
    [1,-.202,.071,.08,-.95,0,.35],
    [1,-.225,.044,.014,-1,0,0],
    [-1,-.21,.095,.111,-1,0,0],
    [-1,-.284,.084,0,-1,0,0],
  ];
  // Folded keepers with two worn brass bars. They deform with the tape.
  for(const i of [10,2]){
    const keeper=[];
    for(const [t,tint] of [[.21,ink],[.245,brass],[.277,brass],[.306,ink],[.477,ink],[.508,brass],[.538,brass],[.56,ink]]){
      const row=rows[i].slice(0,7).map((x,j)=>x+t*(rows[i+1][j]-x));
      keeper.push([...row,.029,tint]);
    }
    rows.splice(i+1,0,...keeper);
  }
  const g=new T.BufferGeometry(),rgb=[],indices=[],uv=[];
  const points=rows.map(()=>new V()),p=new T.BufferAttribute(new Float32Array(rows.length*12),3);
  const dirs=rows.map(row=>new V().fromArray(row,4).normalize());
  const width=[-1,-.87,.87,1];
  for(let i=0;i<rows.length;i++)for(let j=0;j<4;j++){
    const k=i*4+j;
    uv.push(width[j]*.12,i*.34);
    const base=rows[i][7]===.032?edge:ink;
    rgb.push(...new T.Color(rows[i][8]??(j===0||j===3?0x9d8057:base)).toArray());
    if(i&&j)indices.push(k-5,k-4,k,k-5,k,k-1);
  }
  g.setAttribute('position',p.setUsage(T.DynamicDrawUsage));g.setIndex(indices);
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const tape=new T.Mesh(g,material);tape.name='No. 7 • cross-body sling';
  tape.frustumCulled=false;tape.receiveShadow=true;actor.mesh.add(tape);
  const normal=new V(),across=new V();
  // The waxed day bag is rigid on the chest. Give it the same continuous
  // shoulder fit, with narrower tape and a shorter return under the arm.
  const dayEnds=[[-.133,-.12,-.174],[-.215,-.17,-.047],[-.213,-.18,-.157]];
  return function fit(bag,slung){
    tape.visible=slung>0;
    if(!tape.visible)return;
    const anchor=bag??actor.joints[2];
    let end=0;
    for(let i=0;i<rows.length;i++){
      const [index,x,y,z]=rows[i],bone=index<0?anchor:actor.joints[index];
      const centre=points[i];
      if(!bag&&index<0)centre.fromArray(dayEnds[end++]);else centre.set(x,y,z);
      centre.applyQuaternion(bone.quaternion).add(bone.position);
    }
    for(let i=0;i<rows.length;i++){
      const index=rows[i][0],w=rows[i][7]??.024;
      normal.copy(dirs[i]).applyQuaternion((index<0?anchor:actor.joints[index]).quaternion);
      across.subVectors(points[min(i+1,rows.length-1)],points[max(i-1,0)]).cross(normal).normalize();
      for(let j=0;j<4;j++){
        const d=w*width[j]*slung,v=points[i];
        const camber=w===.032&&rows[i][2]>.175?.36*d:0;
        p.setXYZ(i*4+j,v.x+d*across.x,v.y+d*across.y+camber*normal.y,v.z+d*across.z+camber*normal.z);
      }
    }
    p.needsUpdate=true;g.computeVertexNormals();
  };
}

export function kitbag(actor,day,light){
  // wardrobe.luggage batches its two tape dyes before the actual bag.
  // Retain the original case and hardware without doubling up on straps.
  const dyes=day.geometry.attributes.color,tint=new T.Color();
  let first=0;
  while(first<dyes.count){
    const dye=tint.fromBufferAttribute(dyes,first).getHex();
    if(dye!==0x192732&&dye!==0x172433)break;
    first++;
  }
  day.geometry.setDrawRange(first,dyes.count-first);day.material.onBeforeCompile=light;
  const canvas=twill();
  const material=new T.MeshStandardMaterial({vertexColors:true,map:canvas,bumpMap:canvas,bumpScale:.0012,roughness:.69,side:T.DoubleSide});
  material.onBeforeCompile=light;
  const fit=sling(actor,material),turn=new T.Quaternion(),e=new T.Euler(),v=new V();
  let bag;
  return function wear(player,nightRun=false){
    const age=player?.grab??99;
    day.visible=!nightRun&&!player?.carry;
    if(!player?.carry||age<=.19){
      if(bag)bag.visible=false;
      fit(null,day.visible?.73:0);return;
    }
    if(!bag){
      bag=new T.Mesh(barrel(),material);bag.name='Night Run • No. 7 duffel';
      bag.castShadow=bag.receiveShadow=true;actor.mesh.add(bag);
    }
    bag.visible=true;
    const [hip,,chest]=actor.joints,beat=actor.phase*2*PI;
    const j=player.jump,air=j?.air,land=j?.land??99;
    const stride=min(1,actor.velocity/4.4)*(air?1-smooth(j.age??.2,0,.12):smooth(land,.06,.21));
    // A delayed double beat from the footfalls, a little weightlessness
    // over the apex, and a damped bounce just after landing.
    const bob=air?.034*smooth(j.age??.2,0,.23):land<.48?.034*cos(34*land)*Math.exp(-7*land)*(j.impact??1):0;
    const rise=bob+.018*stride*sin(2*beat-.34),swing=.085*stride*sin(beat-.76);
    bag.quaternion.copy(hip.quaternion).slerp(chest.quaternion,.47);
    bag.position.set(-.077+swing*.135,.094+rise,-.267-.019*stride).applyQuaternion(bag.quaternion).add(hip.position);
    bag.quaternion.multiply(turn.setFromEuler(e.set(-.065+rise,.155+swing,.137-.63*swing,'YXZ')));
    // Bring the bag round the right hip, never through the torso. Blend to
    // the live moving anchors so a player can already be turning or running.
    if(age<.441){
      const pull=smooth(age,.19,.321),seat=smooth(age,.306,.441);
      const distance=player.inCity?.982:min(2.08,Math.hypot(player.x+57.5,player.z+55.45));
      const follow=(distance-.982)*(1-smooth(age,.19,.235));
      v.set(-.458*pull,1.198-.114*pull+.035*sin(PI*pull),.982-.916*pull+follow);
      bag.position.lerp(v,1-seat);
      bag.quaternion.slerp(turn.setFromEuler(e.set(.04,1.403*pull,.18*pull,'YXZ')),1-seat);
    }
    fit(bag,smooth(age,.313,.411));
    return bag;
  };
}
