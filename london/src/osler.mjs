import * as T from 'three';
import {LitSurface} from './pbr.mjs';

// F. & C. Osler, Hyde Park, 1851. Proportions from C.-M. Ferrier's salted
// paper print (RCIN 2800080) and the V&A stereo view O1049545. Each tier
// has TWO bowls, the lower one inverted, with water running over its ribs.
const PI = Math.PI, TAU = 2 * PI, pool = .202;
const {sin, cos} = Math;

// A tiny, local, cylindrical light field. The cuts need both very bright and
// very dark things to reflect. Paint the glazing bars, trusses, balconies,
// stalls and their broken reflection in the floor just once, not every frame.
function pavilion() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 512;
  const c = canvas.getContext('2d');
  function rect(x,y,w,h,fill) { c.fillStyle=fill; c.fillRect(x,y,w,h); }
  const grade=c.createLinearGradient(0,0,0,512);
  for (const [t,s] of [[0,'#fcfffa'],[.29,'#aecfde'],[.39,'#fffbe4'],[.45,'#869eab'],
    [.51,'#564543'],[.57,'#44322b'],[.71,'#b7a086'],[1,'#294452']]) grade.addColorStop(t,s);
  rect(0,0,1024,512,grade);
  let seed=851;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<128;i++) {
    const x=i*8, a=x*TAU/1024, top=159+48*Math.pow(cos(2*a),6);
    rect(x,0,7,top,rand()<.55?'#fffef7':'#e2f4ff');
    rect(x,12, i%8===0?4:1,top-12,i%8===0?'#4d6375':'#98a9ad');
    rect(x,top,8,16,'#46566a'); rect(x,top+2,8,4,'#f1e7d2');
    rect(x,top+17,8,238-top,'#18242e');
    rect(x,top+19,5,25,'#dbedf7');
    rect(x,226,8,5,'#dbc399'); rect(x,231,8,3,'#111923');
    rect(x,244,7,20,['#272019','#241618','#853426','#bf9a58','#242f39','#39221a'][Math.floor(rand()*6)]);
    if(i%4===0) {rect(x,top-8,4,106,'#25425a');rect(x,top-8,1,106,'#faf4de');}
    if(i%16===0) rect(x-1,130,5,115,'#f8faff');
    if(i%32===0) rect(x-17,212,34,43,'#c7d9db');
    rect(x,270,6,rand()*95,rand()<.6?'#2f4b5644':'#ded1a233');
  }
  for(let j=0;j<6;j++) {
    c.beginPath();
    for(let x=0;x<=1024;x+=4) c.lineTo(x,11+j*27+14*cos(x*TAU/256));
    c.lineWidth=j%2?2:5; c.strokeStyle=j%2?'#9bbacc':'#445365'; c.stroke();
  }
  const map=new T.CanvasTexture(canvas);
  map.wrapS=T.RepeatWrapping; map.colorSpace=T.SRGBColorSpace;
  return map;
}

const optics=`
  uniform sampler2D hallLight;
  uniform float clock, show;
  uniform vec3 solar;
  vec3 lightField(vec3 r, float blur) {
    vec2 uv=vec2(atan(r.x,r.z)*.15915494+.5, .5+.5*r.y);
    vec3 c=textureLod(hallLight,uv,blur).rgb;
    return c*(.73+.85*smoothstep(.61,1.,c.b));
  }
  float band(float x) {return exp(-x*x);}
`;
const finish=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
`;
const surfaceVS=`
  #include <common>
  #include <fog_pars_vertex>
  #include <shadowmap_pars_vertex>
  varying vec3 world, facet;
  attribute vec4 cut;
  varying vec4 carving;
  void main(){
    vec4 worldPosition=modelMatrix*vec4(position,1.);
    vec3 transformedNormal=normalMatrix*normal;
    world=worldPosition.xyz;
    facet=mat3(modelMatrix)*normal;
    carving=cut;
    vec4 mvPosition=viewMatrix*worldPosition;
    gl_Position=projectionMatrix*mvPosition;
    #include <shadowmap_vertex>
    #include <fog_vertex>
  }
`;
const crystalFS=`
  #include <common>
  #include <packing>
  #include <fog_pars_fragment>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  varying vec3 world,facet;
  varying vec4 carving;
  ${optics}
  void main(){
    vec3 eye=normalize(cameraPosition-world), n=normalize(facet);
    // Cross-cutting wheel marks, shoulder of a flute and narrow polished arris.
    vec2 uv=carving.xy, fw=fwidth(uv);
    vec2 d=abs(fract(uv)-.5);
    float close=1.-smoothstep(.17,.64,fw.x);
    float edge=(1.-smoothstep(.0,.032+fw.x*.32,.5-d.x))*close;
    float line=(1.-smoothstep(.0,.038+fw.x*.3,abs(d.x-d.y)))*carving.z*close;
    vec3 side=normalize(vec3(n.z+.0001,0.,-n.x));
    vec3 up=cross(n,side);
    float wheel=fract(uv.x)-.5;
    n=normalize(n+side*wheel*(.15+.53*edge)+vec3(.11,-.21,.09)*line);
    float nv=clamp(dot(n,eye),0.,1.);
    float glancing=pow(1.-nv,3.);
    float lod=clamp(log2(1.+.098*length(cameraPosition-world)),.25,3.7);
    vec3 R=reflect(-eye,n);
    vec3 reflection=lightField(R,lod);
    // Approximate the other wall by the exit normal of the local osculating
    // sphere, then tilt for the pitch of the cut. A lead-crystal ray either
    // exits this face or is totally reflected into a neighbouring prism.
    vec3 inside=refract(-eye,n,.63);
    vec3 rear=2.*dot(inside,n)*inside-n;
    float pitch=.39*sin(11.*n.y+5.*n.z+2.*n.x+carving.y*.045);
    float bevel=2.*smoothstep(-.05,.05,wheel)-1.;
    rear=normalize(rear+side*(pitch+.63*wheel)+up*(.34*bevel+.3*line));
    vec3 exitRay=refract(inside,rear,1.59);
    float tir=1.-step(.1,dot(exitRay,exitRay));
    exitRay=mix(exitRay,reflect(inside,rear),tir);
    vec3 behind=lightField(exitRay,lod+.36);
    vec3 dispersed=lightField(normalize(exitRay+(.009+.022*glancing)*side+vec3(0.,.012,0.)),lod+.32);
    behind.gb=mix(behind.gb,dispersed.gb,vec2(.34,.8));
    float sunlight=getShadowMask();
    float facetLight=smoothstep(-.46,.85,dot(n,solar))*(.54+.46*sunlight);
    float flash=max(0.,dot(R,solar));
    float glint=pow(flash,110.)*.75+pow(flash,620.)*5.;
    float caustic=.5+.5*sin(world.y*18.-clock*2.8+dot(n,vec3(11.,17.,5.)));
    float transmission=1.-.81*tir;
    vec3 col=mix(behind*vec3(.68,.91,1.04)*transmission,reflection,.081+.8*glancing);
    // Absorption in the thick unions and the undercut of each lip. At the
    // nave entrances the silhouette must still read against the bright roof.
    float y=world.y;
    float waist=band((y-3.70)/.102)+band((y-5.94)/.063)+.6*band((y-1.23)/.12);
    float soffit=.58*smoothstep(.15,.9,-n.y)+.36*band((y-3.162)/.055)+.35*band((y-5.642)/.04);
    float shade=min(.8,.76*soffit+.61*waist);
    col*=carving.w*(.59+.63*facetLight)*(1.-shade)*(.82+.18*sunlight);
    col+=vec3(.004,.011,.018)*carving.w;
    col+=vec3(.84,.97,1.)*(.52*edge+.29*line)*(.27+facetLight+.25*caustic);
    // Narrow moving highlights along the polished, wet margins.
    float lip=band((y-4.185)/.026)+band((y-6.224)/.019)+band((y-3.164)/.031)+band((y-5.65)/.023);
    col+=vec3(1.,.92,.73)*(glint*(.48+.52*sunlight)+show*.079*caustic*facetLight+lip*(.12+.37*caustic));
    float alpha=clamp(.55+.28*shade+.33*glancing+.31*tir+.32*edge+.18*line+.13*reflection.g+.31*glint,.28,.97);
    gl_FragColor=vec4(col,alpha);
    ${finish}
  }
`;

// All turned work is batched. A station is radius, height, radial relief,
// vertical scallop, light transmission and (for the flying ribs) centre shift.
function turning(glass=false) {
  const pos=[], detail=[], smooth=[];
  function lathe(n,profile,{angle=0,offset=0,flutes=0,tint=0xffffff,engrave=0}={}) {
    const col=new T.Color(tint), sx=sin(angle), sz=cos(angle);
    let lower,prevR,nr,ny;
    function put(p){
      pos.push(p[0],p[1],p[2]);detail.push(p[3],p[4],p[5]);
      if(glass) detail.push(p[6]);
      else smooth.push(nr*p[6],ny,nr*p[7]);
    }
    for(const [r,y,dr=0,dy=0,k=1,shift=0] of profile) {
      const row=[];
      // The bronze is turned smooth around a parallel but retains a sharp
      // profile. Only the optical surfaces break at each meridian as well.
      if(lower&&!glass) {
        nr=y-lower[0][1]; ny=prevR-r;
        const len=Math.hypot(nr,ny); nr/=len;ny/=len;
      }
      for(let i=0;i<=n;i++) {
        const a=TAU*i/n, ripple=flutes ? .5+.5*cos(a*flutes) : 0;
        const radius=r+dr*ripple, h=y+dy*ripple, sn=sin(angle+a), cs=cos(angle+a);
        const x=(offset+shift)*sx+radius*sn, z=(offset+shift)*sz+radius*cs;
        row.push(glass?[x,h,z,.5+i*(flutes||n)/n,h*6.6,engrave,k]:[x,h,z,k*col.r,k*col.g,k*col.b,sn,cs]);
        if(lower&&i) {
          const a=lower[i-1],b=lower[i],c=row[i],d=row[i-1];
          if(r||dr){put(a);put(c);put(d);}
          if(b[0]!==a[0]||b[2]!==a[2]){put(a);put(b);put(c);}
        }
      }
      lower=row;prevR=r;
    }
  }
  function build() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute(glass?'cut':'color',new T.Float32BufferAttribute(detail,glass?4:3));
    if(glass) g.computeVertexNormals();
    else g.setAttribute('normal',new T.Float32BufferAttribute(smooth,3));
    g.computeBoundingSphere(); return g;
  }
  return {lathe,build};
}

function cutGlass(compact) {
  const b=turning(true), cut=b.lathe;
  // The wide drum and fluted shoe beneath the open arcade.
  cut(compact?144:192,[[1.055,.45],[1.09,.51,.017],[1.046,.55,.034],[1.034,.72,.041],[1.07,.76,.025],
    [1.015,.826,.02],[.956,.86],[.88,.89,.012],[.79,.95,.046],[.70,1.125,.058],
    [.676,1.18,.026],[.7,1.21],[.705,1.24],[.632,1.27],[.623,1.41,.045],[.605,1.45],
    [.51,1.47],[.446,1.58],[.36,1.61]],{flutes:48,engrave:.86});
  cut(48,[[.35,1.53],[.38,1.58],[.37,1.635,.017],[.293,1.72,.022],[.265,2.76,.028],
    [.301,2.93,.048],[.48,3.14,.04],[.65,3.26],[.78,3.39],[.5,3.52]],{flutes:16});
  // Flanking polygonal shafts. The small returns join the waist of the bell.
  for(let i=0;i<10;i++) {
    const angle=i*TAU/10, offset=.687;
    cut(14,[[.103,.91],[.143,1.036],[.121,1.11],[.083,1.177],[.119,1.216],
      [.087,1.248],[.079,1.273],[.058,1.298],[.057,2.643],[.087,2.69],
      [.093,2.733],[.074,2.767],[.1,2.808],[.100,2.849],[.074,2.92],
      [.087,3.033,0,0,.97,-.054],[.122,3.14,0,0,1,-.15],[.125,3.288,0,0,.86,-.241]],{angle,offset});
    cut(16,[[.077,2.804],[.112,2.836,.011],[.077,2.908,.011],[.085,2.969,.013],
      [.091,3.057,.015],[.137,3.21,.012],[.159,3.366]],{angle,offset,flutes:8,engrave:.71});
    cut(12,[[.075,.464],[.088,.53],[.064,.573],[.059,.82],[.096,.858],[.065,.89],
      [.044,.925],[.099,.978],[.091,1.008],[.0,1.093]],{angle,offset:1.062,engrave:.8});
  }
  // Back-to-back fluted basins. Ground and polished ogee edges, reeded
  // undersides, lozenge cutting along each lobe and a rolled-over water lip.
  function bowls(y,scale,lobes,petals) {
    function shape(n,profile,engrave) {
      cut(n*(compact?5:7),profile.map(([r,h,d=0,v=0,ao])=>[scale*r,y+scale*h,d*scale,v*scale,ao]),{flutes:n,engrave});
    }
    shape(lobes,[[.34,.25,0,0,.51],[.82,.224,.034,-.03,.64],[1.08,.112,.031,-.043,.72],
      [1.243,.014,.043,-.008,.8],[1.264,-.012,.063,-.018],[1.294,.008,.054,-.015],
      [1.282,.084,.062,.012],[1.255,.165,.065,.018],[1.184,.271,.064,.024],
      [1.084,.355,.052,.019],[.97,.402,.048,.016],[.82,.448,.033,.013],[.585,.469]],.84);
    shape(petals,[[.49,.552,0,0,.78],[.61,.589,.036],[.702,.63,.05],[.78,.735,.057],
      [.829,.846,.068],[.913,.928,.074,.009],[.997,.951,.082,.02],[1.01,.979,.079,.037],
      [.991,1.007,.064,.042],[.974,1.012,.042,.036],[.902,.975,.041],
      [.808,.892,.046],[.718,.741,.037],[.618,.668,.03],[.251,.661]],.32);
    shape(18,[[.52,.425],[.635,.46,.013],[.651,.486,.012],[.59,.519,0,0,.63],
      [.634,.558,.02],[.626,.592],[.516,.616]],.93);
    // Raised brilliant cuts, not just lines drawn on the bell.
    for(let i=0;i<lobes;i++) {
      const station=(r,h,shift)=>[scale*r,y+scale*h,0,0,1,shift*scale];
      cut(6,[station(0,.047,1.336),station(.039,.123,1.322),station(.045,.168,1.314),
        station(.024,.222,1.285),station(0,.256,1.258)],{angle:i*TAU/lobes});
    }
  }
  bowls(3.17,1,36,28); bowls(5.651,.558,22,18);
  cut(36,[[.342,3.775],[.415,3.882,.016],[.298,4.104,.039],[.244,4.205],[.19,4.355,.018],
    [.161,4.805],[.221,4.871],[.226,4.906],[.155,4.945],[.184,5.008],[.151,5.058],
    [.105,5.079],[.108,5.57],[.157,5.608],[.266,5.75],[.292,5.855]],{flutes:12});
  for(let i=0;i<6;i++) {
    const angle=i*TAU/6;
    cut(9,[[.036,3.984],[.04,4.468],[.078,4.557],[.044,4.595],[.067,4.636],[0,4.742]],{angle,offset:.435});
    cut(9,[[.064,4.47,0,0,1,.428],[.082,4.523,0,0,1,.36],[.085,4.589,0,0,1,.272],
      [.069,4.703,0,0,1,.204],[.071,4.838,0,0,1,.157],[.048,4.914,0,0,1,.133]],{angle});
  }
  // The narrow upper standard and its three floral sockets.
  cut(24,[[.135,6.003],[.18,6.157],[.126,6.222],[.081,6.292],[.064,6.439],
    [.084,6.5,.029],[.118,6.586,.014,.03],[.065,6.56],[.053,6.884],
    [.095,6.958,.019],[.122,7.035,.019,.034],[.063,7.032],[.059,7.404],
    [.1,7.48,.012],[.103,7.53,.012],[.067,7.62],[.067,7.765],[.141,7.813,.021],
    [.088,7.848],[.069,7.94],[.176,7.982,.032],[.193,8.02,.022],[.106,8.036],
    [.25,8.205,.025,.024],[.244,8.234,.019,.02],[.156,8.176],[.082,8.094]],{flutes:8,engrave:.33});
  return b.build();
}

// A second, much softer image of the roof in burnished metal. Keep the
// director's sun, shadow mask, AO and colour space conversion intact.
function trim(tone,env) {
  const metal=tone==='brass';
  const material=new LitSurface({roughness:metal ? .25 : .36,metalness:metal ? .56 : .09,vertexColors:true});
  material.onBeforeCompile=s=>{
    s.uniforms.hallLight={value:env};
    s.fragmentShader='uniform sampler2D hallLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 dir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      vec2 field=vec2(atan(dir.x,dir.z)*.15915494+.5, .5+.5*dir.y);
      vec3 gleam=texture2D(hallLight,field,${metal?'.28':'1.25'}).rgb;
      float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      vec3 pos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      float az=atan(pos.x,pos.z);
      float patina=sin(az*94.+sin(pos.y*49.))*cos(pos.y*81.+az*32.);
      ${metal?`outgoingLight=outgoingLight*(.62+.61*gleam+.074*patina)+gleam*diffuseColor.rgb*(.55+grazing);`
        :`outgoingLight=outgoingLight*(.97+.044*patina)+gleam*(.013+.17*grazing);`}
      #include <opaque_fragment>
    `);
  };
  material.customProgramCacheKey=()=>`osler-${tone}`;
  return material;
}

function foundation(mesh,env) {
  const brass=turning(), stone=turning();
  const gold=0xdfb262, bronze=0x745234, midnight=0x20333b;
  // Two dark steps under the glass with a pale, polished table and bedding.
  stone.lathe(96,[[1.342,.141],[1.333,.24],[1.302,.278],[1.241,.302],[1.215,.322],
    [1.192,.39],[1.143,.429],[1.05,.43],[.0,.43]],{tint:0x233339});
  stone.lathe(96,[[1.127,.397],[1.177,.428],[1.177,.472],[1.14,.492],[1.067,.492]],{tint:0xd9ceb5});
  stone.lathe(96,[[1.079,.491],[.991,.513],[.85,.512],[.78,.533],[0,.533]],{tint:0x38525a});
  brass.lathe(96,[[1.274,.272],[1.281,.292],[1.264,.304],[1.239,.309]],{tint:gold});
  brass.lathe(80,[[1.084,.468],[1.102,.497],[1.098,.526],[1.076,.537],[1.035,.537]],{tint:bronze});
  // The pool is nearly flush with the nave boards in Ferrier's photograph.
  stone.lathe(144,[[4.476,-.01],[4.476,.038],[4.453,.066],[4.36,.09],[4.335,.107],
    [4.334,.211],[4.397,.258],[4.404,.282],[4.388,.305],[4.349,.322],
    [4.057,.322],[4.011,.309],[3.986,.285],[3.993,.254],[4.04,.207],[4.04,.11]],{tint:midnight});
  brass.lathe(144,[[4.336,.09],[4.356,.107],[4.356,.124],[4.328,.142]],{tint:bronze});
  brass.lathe(144,[[4.393,.24],[4.415,.258],[4.415,.276],[4.401,.283]],{tint:gold});
  brass.lathe(144,[[4.014,.31],[4.07,.324],[4.099,.324]],{tint:gold});
  brass.lathe(144,[[4.323,.324],[4.352,.324],[4.376,.315]],{tint:gold});
  const rail=new T.TorusGeometry(4.25,.020,10,180);
  rail.rotateX(PI/2);rail.translate(0,.668,0);
  const colours=new Float32Array(rail.attributes.position.count*3),brassColour=new T.Color(0xbb8a52);
  for(let j=0;j<colours.length;j+=3)brassColour.toArray(colours,j);
  rail.setAttribute('color',new T.BufferAttribute(colours,3));
  const bright=trim('brass',env);
  mesh(rail,bright,0,true);
  for(let i=0;i<18;i++) {
    const cfg={offset:4.25,angle:(i+.5)*TAU/18};
    brass.lathe(10,[[.094,.318],[.099,.343],[.081,.363],[.069,.37],[.043,.395],
      [.028,.428],[.023,.613],[.041,.636],[.044,.687],[.03,.703]],{...cfg,tint:0x634832});
    brass.lathe(12,[[.042,.397],[.048,.409],[.043,.423],[.026,.43]],{...cfg,tint:gold});
    brass.lathe(16,[[.028,.696],[.05,.709],[.055,.715],[.055,.722],[.059,.735],[.053,.754],
      [.038,.769],[.02,.771],[.02,.781],[0,.81]],{...cfg,tint:gold});
  }
  mesh(stone.build(),trim('stone',env),0,true);
  mesh(brass.build(),bright,0,true);

  // Coped stone, gilded honeysuckle and a pair of inlaid cords. UV follows
  // the rim, allowing all 36 hand-sized repeats to share one small strip.
  const canvas=document.createElement('canvas'); canvas.width=768; canvas.height=240;
  const p=canvas.getContext('2d');
  p.fillStyle='#263e45';p.fillRect(0,0,768,240);
  let seed=4;
  for(let i=0;i<5500;i++) {
    seed=seed*16807%2147483647;
    p.fillStyle=i%2?'#fff2cd13':'#040c1628';
    p.fillRect(seed%768,(seed>>10)%240,2+seed%9,1+seed%3);
  }
  for(const y of [13,21,217,225]){p.fillStyle='#c9914e';p.fillRect(0,y,768,3);}
  p.strokeStyle='#d8ad6e';p.fillStyle='#c89956';p.lineWidth=4;
  p.translate(384,120);
  for(let i=0;i<4;i++) {
    p.save();p.scale(i&1?-1:1,i&2?-1:1);
    p.beginPath();p.moveTo(0,-76);p.bezierCurveTo(52,-62,48,-25,94,0);
    p.bezierCurveTo(166,-26,231,-63,310,-60);p.bezierCurveTo(400,-56,350,-5,328,-24);
    p.bezierCurveTo(311,-37,333,-51,340,-39);p.stroke();
    for(let j=0;j<3;j++) {
      p.save();p.translate(95+j*47,-3-j*14);p.rotate(-.79+j*.18);
      p.beginPath();p.moveTo(0,0);p.quadraticCurveTo(29,-21,91,-6);p.quadraticCurveTo(27,9,0,0);p.fill();p.restore();
    }
    p.beginPath();p.moveTo(0,0);p.lineTo(0,-52);p.quadraticCurveTo(15,-19,60,0);p.fill();
    p.beginPath();p.moveTo(216,0);p.bezierCurveTo(248,-44,306,-30,305,0);p.stroke();p.restore();
  }
  const map=new T.CanvasTexture(canvas);map.wrapS=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const band=new T.RingGeometry(4.1,4.322,216,1);
  for(let i=0;i<band.attributes.uv.count;i++) band.attributes.uv.setXY(i,(i%217)/6,i<217?0:1);
  band.rotateX(-PI/2); band.translate(0,.323,0);
  const inlay=new LitSurface({map,roughness:.29,metalness:.22});
  inlay.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 foot=vec2((fract(vMapUv.x*.5+.5)-.5)*1.48,(vMapUv.y-.675)*.222);
      diffuseColor.rgb*=.46+.54*smoothstep(.075,.168,length(foot));
    `);
  };
  mesh(band,inlay,0,true);
}

const umbraVS=`
  #include <common>
  #include <fog_pars_vertex>
  varying vec3 world;
  void main(){
    world=(modelMatrix*vec4(position,1.)).xyz;
    vec4 mvPosition=viewMatrix*vec4(world,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }
`;
const umbraFS=`
  #include <common>
  #include <fog_pars_fragment>
  varying vec3 world;
  uniform vec3 solar;
  void main(){
    float r=length(world.xz),d=max(r-4.455,0.);
    float occlusion=.5*exp(-23.*d)+.31*exp(-5.*d);
    float shaft=dot(world.xz/r,solar.xz);
    float a=.17*exp(-4.*d)*max(-shaft,0.);
    gl_FragColor=vec4(.023,.016,.012,occlusion+a);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;
const mirrorVS=`
  #include <common>
  #include <fog_pars_vertex>
  #include <shadowmap_pars_vertex>
  varying vec3 world;
  void main(){
    vec4 worldPosition=modelMatrix*vec4(position,1.);
    world=worldPosition.xyz;
    vec4 mvPosition=viewMatrix*worldPosition;
    vec3 transformedNormal=normalMatrix*normal;
    gl_Position=projectionMatrix*mvPosition;
    #include <shadowmap_vertex>
    #include <fog_vertex>
  }
`;
const mirrorFS=`
  #include <common>
  #include <packing>
  #include <fog_pars_fragment>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  varying vec3 world;
  ${optics}
  // Closest point of a reflected ray to the axis gives a broken virtual
  // Osler beneath the pool, without another scene pass or render target.
  vec3 mirror(vec3 p,vec3 d,vec3 field) {
    float t=-dot(p.xz,d.xz)/max(dot(d.xz,d.xz),.0001);
    if(t<0.)return field;
    vec3 hit=p+t*d;
    float x=length(hit.xz), y=hit.y;
    float width=.153+.19*band((y-2.)/.9)+.83*band((y-.56)/.57)
      +1.2*band((y-3.38)/.4)+.92*band((y-4.1)/.27)+.55*band((y-5.9)/.37);
    float mask=1.-smoothstep(width-.054,width+.054,x);
    float grooves=sin(46.*x+3.*y)+cos(y*52.);
    float glint=smoothstep(.4,1.75,grooves);
    vec3 silver=vec3(.087,.153,.19)+glint*vec3(.76,.91,.99);
    return mix(field,silver,.89*mask*(1.-smoothstep(8.,8.25,y)));
  }
  // Local wavelets from the nearest impact plus lower frequency travelling rings.
  vec3 impact(float a,float r,float count,float target,float t) {
    float phi=(fract(a*count/6.28318531+.5)-.5)*6.28318531/count;
    vec2 p=vec2(r-target*cos(phi),target*sin(phi));
    float d=length(p)+.001;
    float k=sin(d*63.-t*13.)*exp(-5.1*d)+.24*sin((r-target)*31.-t*6.)*exp(-2.*abs(r-target));
    return vec3(p*k/d,band(d*12.));
  }
  void main(){
    float t=clock;
    vec3 eye=normalize(cameraPosition-world);
    vec2 p=world.xz;
    float r=length(p),a=atan(p.x,p.y);
    vec2 radial=p/r;
    vec2 tangent=vec2(radial.y,-radial.x);
    vec3 wave=impact(a,r,36.,1.61+.095*show,t);
    wave+=impact(a,r,10.,1.06+1.85*show,t*1.12)*show;
    vec2 slope=radial*wave.x+tangent*wave.y;
    vec2 drift=vec2(sin(p.x*11.+t*1.43)*cos(p.y*13.-t*2.),cos(p.y*16.+t)*sin(p.x*6.+t));
    vec2 small=sin(p*75.+drift*4.+t*3.)*cos(p.yx*54.+t);
    vec2 tilt=slope*.106+drift*.016+small*(.005+.09*wave.z)+radial*.009*sin(r*14.-t*4.);
    vec3 n=normalize(vec3(tilt.x,1.,tilt.y));
    vec3 R=reflect(-eye,n);
    vec3 reflection=mirror(world,R,lightField(R,1.9));
    float f=pow(1.-max(0.,dot(eye,n)),4.);
    float sun=getShadowMask();
    float rim=smoothstep(1.319,1.53,r)*(1.-smoothstep(3.77,4.036,r));
    // Glimpses of a submerged radial pavement in the quieter outer water.
    vec2 tiled=p+.095*tilt-.125*eye.xz;
    float tr=length(tiled),ta=atan(tiled.x,tiled.y);
    float joint=max(abs(fract(tr*4.)-.5),abs(fract(ta*50./PI)-.5));
    float caustic=band(3.2*(drift.x+drift.y+.23*small.x));
    vec3 ground=mix(vec3(.026,.089,.094),vec3(.074,.18,.174),sin(tr*6.+ta*7.)*.5+.5);
    ground*=1.-.31*smoothstep(.467,.5,joint);
    float border=band((tr-3.724)*55.)+band((tr-3.478)*55.);
    float points=abs(fract(ta*24./PI)-.5)+abs(tr-3.601)*3.9;
    ground+=vec3(.19,.137,.056)*(border+band((points-.38)*19.));
    ground+=sun*caustic*vec3(.038,.063,.054);
    vec3 col=mix(ground,reflection*vec3(.48,.63,.69),.156+.72*f);
    col*=mix(.52,1.0,sun)*(.43+.57*rim);
    col+=vec3(1.,.92,.69)*pow(max(dot(R,solar),0.),190.)*sun*1.82;
    col+=wave.z*vec3(.44,.65,.7)*(.58+.43*small.y);
    gl_FragColor=vec4(col,1.);
    ${finish}
  }
`;

// Water gathered in the two bowls catches the skylight at gallery level.
// The front rims, already in the depth buffer, mask their respective pools.
const catchmentFS=`
  #include <common>
  #include <fog_pars_fragment>
  varying vec3 world;
  ${optics}
  void main(){
    float scale=world.y>5. ? .558 : 1.;
    vec2 p=world.xz/scale;
    float a=atan(p.x,p.y), r=length(p);
    float ripple=sin(118.*r+clock*9.+cos(a*13.+clock));
    float fizz=smoothstep(.73,.88,r)*(.19+.18*ripple);
    vec2 tilt=normalize(p)*ripple*.05+sin(p.yx*78.+clock*4.)*.036;
    vec3 n=normalize(vec3(tilt.x,1.,tilt.y));
    vec3 R=reflect(normalize(world-cameraPosition),n);
    vec3 col=lightField(R,1.51)*vec3(.21,.34,.42)+vec3(.024,.062,.071);
    gl_FragColor=vec4(col+vec3(fizz),.46+.21*fizz);
    ${finish}
  }
`;

// A stream is a continuous pair of banks facing the eye. The centreline is
// ballistic, so both the breakup pattern and the beads accelerate downwards.
const streamVS=`
  #include <common>
  #include <fog_pars_vertex>
  attribute vec4 flight; // outlet radius & height, landing radius & height
  attribute vec4 jet;    // azimuth, arch, radius, family
  varying vec4 strand;
  varying vec3 ray;
  uniform float clock, show;
  void main(){
    float u=position.x, hand=position.y, a=jet.x;
    float phase=position.z, family=jet.w;
    float pressure=family>2.5 ? show : 1.;
    float end=mix(flight.x,flight.z,pressure)+(family<.5 ? .095*show : 0.);
    float arch=jet.y*pressure;
    if(family>1.5&&family<2.5) arch+=show*.54;
    vec2 p=mix(flight.xy,vec2(end,flight.w),u);
    p.y+=4.*arch*u*(1.-u);
    float wave=sin(u*36.-clock*12.+phase)+.43*cos(61.*u-clock*22.+phase);
    vec3 radial=vec3(sin(a),0.,cos(a));
    vec3 flow=radial*(end-flight.x)+vec3(0.,flight.w-flight.y+4.*arch*(1.-2.*u),0.);
    vec3 centre=radial*p.x+vec3(0.,p.y,0.)+vec3(radial.z,0.,-radial.x)*wave*.004*u;
    vec3 eye=cameraPosition-centre;
    vec3 across=normalize(cross(flow,eye));
    float size=jet.z*(1.-.35*u+.082*wave)*(1.+.44*show);
    float width=max(size,.00074*length(eye));
    vec3 world=centre+across*(width*hand);
    ray=normalize(eye);
    strand=vec4(hand,u,phase,(.28+.72*size/width)*smoothstep(.06,.55,pressure));
    vec4 mvPosition=viewMatrix*vec4(world,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }
`;
const streamFS=`
  #include <common>
  #include <fog_pars_fragment>
  uniform float clock;
  varying vec4 strand;
  varying vec3 ray;
  void main(){
    float u=strand.y, ph=strand.z, t=clock*(1.16+.13*sin(ph));
    float f=sin((u-t)*32.+ph)+.54*sin((u-t)*72.+ph);
    float x=strand.x+.102*f;
    float spec=exp(-38.*pow(abs(x-.33+.19*f),2.));
    float sheen=exp(-65.*pow(abs(x+.68),2.));
    float edge=1.-smoothstep(.65,1.085,abs(x));
    float breaks=1.-.75*smoothstep(.53,1.,u)*smoothstep(.05,.91,f);
    float bright=.39+.24*f+spec+.73*sheen+.14*ray.y;
    vec3 water=mix(vec3(.12,.26,.34),vec3(1.21,1.43,1.56),max(0.,bright));
    gl_FragColor=vec4(water,edge*breaks*strand.w*(.235+.31*spec+.205*sheen));
    ${finish}
  }
`;

// Spray, a much softer veil at the waterline, and very occasional pin fires
// on the lip. Size in metres rather than a fixed point-size in device pixels.
const dropVS=`
  #include <common>
  #include <fog_pars_vertex>
  attribute vec4 outlet;
  attribute vec4 birth;
  varying vec4 bead;
  uniform float clock, show, motion;
  void main(){
    float a=outlet.x, r=outlet.y, h=outlet.z, kind=outlet.w;
    float age=fract(birth.x+clock*birth.y);
    float w=birth.z, seed=birth.w;
    float alpha=1., stretch=1.;
    if(kind<3.5){
      if(kind<.5)r+=.095*show;
      if(kind>2.5){ r=1.06+1.85*show; alpha*=smoothstep(.25,.85,show); }
      float power=(.038+.141*seed)*(1.+.43*show);
      r+=age*.33*sin(seed*81.);
      a+=age*.25*cos(seed*63.)/r;
      h+=4.*age*(1.-age)*power;
      alpha*=sin(age*3.14159);
      stretch=1.+abs(age-.5)*2.5;
    }else if(kind<4.5){
      r+=age*(.21+.32*seed);
      h+=age*((1.65+.71*seed+1.7*show)*(1.-age)-.91*age);
      alpha*=1.-smoothstep(.45,.93,age);
    }else if(kind<5.5){
      r+=age*(.245+.095*show+.1*seed);
      h-=age*(.37+age*2.58);
      stretch=1.5+age*2.5;
    }else if(kind<6.5){
      float f=fract(birth.x+clock*birth.y*.21);
      alpha*=pow(max(0.,1.-abs(f-.5)*9.),3.)*motion;
      w*=.76+.4*show;
    }else{
      r+=age*.18*sin(seed*51.);
      if(kind<7.5)r+=.095*show;
      else if(kind<8.5){r=1.06+1.85*show;alpha*=show;}
      h+=age*.132;
      w*=.57+.9*age;
      alpha*=sin(age*3.14159)*(kind>8.5 ? .034 : .079);
    }
    vec3 p=vec3(sin(a)*r,h,cos(a)*r);
    vec4 mvPosition=viewMatrix*vec4(p,1.);
    float size=max(w,-mvPosition.z*.00069);
    mvPosition.xy+=position.xy*size*vec2(1.,stretch);
    gl_Position=projectionMatrix*mvPosition;
    bead=vec4(position.xy,alpha*w/size,kind);
    #include <fog_vertex>
  }
`;
const dropFS=`
  #include <common>
  #include <fog_pars_fragment>
  varying vec4 bead;
  void main(){
    vec2 uv=bead.xy;
    float d=dot(uv,uv);
    float amount=1.-smoothstep(.06,1.,d);
    vec3 c=vec3(1.18,1.52,1.66);
    if(bead.w>5.5&&bead.w<6.5){
      amount=exp(-11.*d)+exp(-135.*abs(uv.x*uv.y))*(1.-smoothstep(0.,1.,d));
      c=vec3(2.1,1.83,1.31);
    }else if(bead.w>6.5){amount=exp(-4.*d);}
    else{c*=.72+.4*uv.y;}
    gl_FragColor=vec4(c,min(.97,bead.z*amount));
    ${finish}
  }
`;

function waterworks(mesh,shader) {
  const position=[], flight=[], jets=[], index=[];
  let seed=1851;
  const rand=()=>(seed=seed*16807%2147483647)/2147483647;
  function falls(count,route,h,width,family,steps,offset=0) {
    for(let i=0;i<count;i++) {
      const angle=(i+offset)*TAU/count, phase=rand()*TAU;
      const size=width*(.69+.58*rand());
      for(let j=0;j<=steps;j++) {
        const k=position.length/3;
        for(const sign of [-1,1]) {
          position.push(j/steps,sign,phase);
          flight.push(...route);jets.push(angle,h,size,family);
        }
        if(j) index.push(k-2,k-1,k,k,k-1,k+1);
      }
    }
  }
  falls(36,[1.333,3.16,1.61,pool],.625,.016,0,23);
  falls(36,[1.323,3.16,1.656,pool],.564,.006,0,14,.096);
  falls(28,[1.066,4.177,1.247,3.405],.172,.012,1,10);
  falls(22,[.741,5.663,.868,4.138],.314,.013,1,16);
  falls(18,[.585,6.215,.694,5.78],.083,.007,1,9);
  falls(6,[.14,7.826,.374,6.18],.46,.013,1,19);
  falls(17,[.111,8.17,.491,6.18],1.04,.009,2,22);
  falls(23,[.117,8.179,.515,6.18],.937,.004,2,16,.42);
  // The demonstration opens the ten lower outlets in the balustrade.
  falls(10,[1.062,1.079,2.91,pool],1.875,.019,3,32);
  const ribbons=new T.BufferGeometry();
  ribbons.setAttribute('position',new T.Float32BufferAttribute(position,3));
  ribbons.setAttribute('flight',new T.Float32BufferAttribute(flight,4));
  ribbons.setAttribute('jet',new T.Float32BufferAttribute(jets,4));
  ribbons.setIndex(index);
  ribbons.boundingSphere=new T.Sphere(new T.Vector3(0,4.5,0),5.5);
  mesh(ribbons,shader(streamVS,streamFS,{transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}),5);

  const quad=[],outlet=[],birth=[],tri=[];
  function drops(count,r,y,kind,radius,speed,sources) {
    for(let i=0;i<count;i++) {
      const a=TAU*i/sources, t=rand(), k=rand(), w=radius*(.51+rand()*.8);
      const q=quad.length/3;
      for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        quad.push(x,z,0);outlet.push(a,r,y,kind);birth.push(t,speed*(.7+.64*k),w,k);
      }
      tri.push(q,q+1,q+2,q,q+2,q+3);
    }
  }
  drops(720,1.61,pool+.006,0,.0085,2.94,36);
  drops(198,.868,4.142,1,.008,3.42,22);
  drops(102,.42,6.19,2,.008,3.35,17);
  drops(380,2.91,pool+.006,3,.0095,2.97,10);
  drops(218,.13,8.178,4,.009,1.34,43);
  drops(324,1.34,3.155,5,.007,1.21,36);
  drops(36,1.349,3.214,6,.124,1.21,36);
  drops(28,1.07,4.201,6,.117,.93,28);
  drops(22,.746,5.666,6,.079,.92,22);
  drops(10,1.134,.97,6,.093,1.23,10);
  drops(216,1.61,pool+.02,7,.169,2.23,36);
  drops(90,2.91,pool+.02,8,.208,1.83,10);
  drops(62,.16,8.262,9,.162,1.55,31);
  const spray=new T.BufferGeometry();
  spray.setAttribute('position',new T.Float32BufferAttribute(quad,3));
  spray.setAttribute('outlet',new T.Float32BufferAttribute(outlet,4));
  spray.setAttribute('birth',new T.Float32BufferAttribute(birth,4));
  spray.setIndex(tri);spray.boundingSphere=ribbons.boundingSphere;
  mesh(spray,shader(dropVS,dropFS,{transparent:true,depthWrite:false}),6);
}

export function osler(root,ctx,hall) {
  hall.circle(0,0,4.55);
  const env=pavilion();
  const shared={hallLight:{value:env},clock:{value:0},show:{value:0},motion:{value:1},solar:{value:new T.Vector3(.5,.8,-.3).normalize()}};
  function shader(vertexShader,fragmentShader,params={}) {
    const base=T.UniformsUtils.merge(params.lights?[T.UniformsLib.fog,T.UniformsLib.lights]:[T.UniformsLib.fog]);
    return new T.ShaderMaterial({vertexShader,fragmentShader,fog:true,uniforms:{...base,...shared},...params});
  }
  function mesh(geometry,material,order,shadow=false) {
    const m=new T.Mesh(geometry,material);
    m.renderOrder=order;m.castShadow=m.receiveShadow=shadow;root.add(m);
    return m;
  }
  function disc(inner,outer,y) {
    const g=inner?new T.RingGeometry(inner,outer,128):new T.CircleGeometry(outer,128);
    g.rotateX(-PI/2);g.translate(0,y,0);return g;
  }
  foundation(mesh,env);
  mesh(disc(4.36,5.41,.006),shader(umbraVS,umbraFS,{transparent:true,depthWrite:false}),1);
  mesh(disc(1.31,4.068,pool),shader(mirrorVS,mirrorFS,{lights:true}),0).receiveShadow=true;
  const body=mesh(cutGlass(ctx.compact),shader(surfaceVS,crystalFS,{lights:true,transparent:true,depthWrite:true}),3,true);
  // Transmit much of the direct beam through the tower, including when the
  // viewer is too far away to resolve individual facets in the shadow map.
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  depth.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    if(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))<.68)discard;
  `);};
  body.customDepthMaterial=depth;
  const water=shader(umbraVS,catchmentFS,{transparent:true,depthWrite:false});
  mesh(disc(.19,.956,4.138),water,4);
  mesh(disc(.11,.535,6.19),water,4);
  waterworks(mesh,shader);
  return {
    update(state) {
      const a=state.demo?.id==='glass'?state.demo.age:-1;
      shared.show.value=T.MathUtils.smoothstep(a,0,1.25)*(1-T.MathUtils.smoothstep(a,5.4,7.4));
      shared.solar.value.copy(state.sun);
      shared.clock.value=state.time*(state.reduced ? .17 : 1);
      shared.motion.value=state.reduced?0:1;
    },
    dispose(){env.dispose();depth.dispose();}
  };
}
