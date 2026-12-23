import * as T from 'three';
import {LitSurface} from './pbr.mjs';

// EMBERWING • Thames express catamaran. Metres from the waterline, stem at -Z.
// The only time base for the catch is delivery.cheers. There is no simulation
// state to rewind when the director cuts to a different camera or retakes a shot.
const WATER=-8.25, TAU=Math.PI*2, sides=[-1,1];
const {sin,cos,abs,min,max,sqrt,hypot}=Math;
const sat=t=>max(0,min(1,t)), lerp=(a,b,t)=>a+(b-a)*t;
function ease(a,b,t){t=sat((t-a)/(b-a));return t*t*(3-2*t)}
const vec=p=>new T.Vector3(...p);
const pearl=0xe6ece9, white=0xfff9ec, navy=0x112743, blue=0x154363, ink=0x0b1621;
const coral=0xf43b22, ember=0xff7922, amber=0xffb135, aqua=0x10bfcd;
// Surface codes: 0 gelcoat, 1 polished alloy, 2 matte, 3 saloon, 4 crew,
// 5 caulked deck, 6 ensign, 7 smoked glass. > 10 is luminous output.
const finish=(c,k)=>[c,k], emit=(c,k)=>finish(c,10+k);
const steel=finish(0xbdcbd2,1), chrome=finish(0xefece2,1), rubber=finish(0x151c22,2);
const screen=finish(0x102d43,7), bronze=finish(0xc79659,1);
const lamp=emit(0xffd39a,4.1), ice=emit(0xbceeff,4.9), cool=emit(0x35ccff,3.7);
const neon=emit(0xff4b17,2.9), port=emit(0xff2619,7), starboard=emit(0x16ffa9,5);

// Flat plates keep their hard edges. Each smooth tube / lathed section shares
// a ring of vertices, including on the elbows of the handrails and lifebelts.
class Loft {
  xyz=[]; normals=[]; colours=[]; grades=[]; faces=[]; palette=new Map();
  point(p,n,paint){
    let c=this.palette.get(paint);
    if(!c){const [rgb,k]=Array.isArray(paint)?paint:[paint,0];
      c=[...new T.Color(rgb).toArray(),k];this.palette.set(paint,c)}
    this.xyz.push(...p);this.normals.push(n.x,n.y,n.z);
    this.colours.push(c[0],c[1],c[2]);this.grades.push(c[3]);
  }
  plate(c,a,b,d,e){
    const n=vec(b).sub(vec(a)).cross(vec(d).sub(vec(a))).normalize();
    if(!n.lengthSq())return;
    const i=this.grades.length;
    this.point(a,n,c);this.point(b,n,c);this.point(d,n,c);this.faces.push(i,i+1,i+2);
    if(e){this.point(e,n,c);this.faces.push(i,i+2,i+3)}
  }
  cap(c,row){for(let i=2;i<row.length;i++)this.plate(c,row[0],row[i-1],row[i])}
  join(c,rows,ends=true){
    const m=rows[0].length, col=i=>typeof c==='function'?c(i):c;
    for(let j=1;j<rows.length;j++)for(let i=0;i<m;i++){
      const k=(i+1)%m,a=rows[j-1],b=rows[j];this.plate(col(i),a[i],a[k],b[k],b[i]);
    }
    if(ends){this.cap(col(0),rows[0].slice().reverse());this.cap(col(0),rows.at(-1))}
  }
  // A set of transverse frames: [station, bottom half-beam, keel, top, top half-beam].
  shell(c,rows,x=0){
    this.join(c,rows.map(([z,r,y,h,w=r])=>[[x-r,y,z],[x+r,y,z],[x+w,h,z],[x-w,h,z]]));
  }
  box(c,x,y,z,w,h,d){
    this.shell(c,[[z-d/2,w/2,y-h/2,y+h/2],[z+d/2,w/2,y-h/2,y+h/2]],x);
  }
  beam(c,a,b,w,h=w){
    const t=vec(b).sub(vec(a)).normalize();
    const u=new T.Vector3(0,1,0);if(abs(t.y)>.97)u.set(0,0,1);
    const r=u.cross(t).normalize(),s=t.clone().cross(r);
    this.join(c,[a,b].map(p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
      vec(p).addScaledVector(r,i*w/2).addScaledVector(s,j*h/2).toArray())));
  }
  tube(c,r,path,n=6,caps=false){
    let u,start=this.grades.length;
    const last=path.length-1,loop=last>2 && vec(path[0]).distanceToSquared(vec(path[last]))<1e-9;
    for(let j=0;j<path.length;j++){
      const t=vec(path[j===last&&loop?1:min(last,j+1)]).sub(vec(path[j===0&&loop?last-1:max(0,j-1)])).normalize();
      if(!u)u=abs(t.y)>.96?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
      const v=t.clone().cross(u).normalize();u=v.clone().cross(t);
      const rad=Array.isArray(r)?r[j]:r, p=vec(path[j]);
      for(let i=0;i<n;i++){
        const a=TAU*i/n,normal=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a));
        this.point(p.clone().addScaledVector(normal,rad).toArray(),normal,c);
        if(j){const k=start+(j-1)*n,l=k+i,m=k+(i+1)%n;this.faces.push(l,m,m+n,l,m+n,l+n)}
      }
    }
    if(caps)for(const j of [0,path.length-1]){
      const ring=Array.from({length:n},(_,i)=>{const k=(start+j*n+i)*3;return this.xyz.slice(k,k+3)});
      this.cap(c,j?ring:ring.reverse());
    }
  }
  // Elliptical profiles: height, radii X/Z, offset fore/aft, offset laterally.
  turn(c,x,y,z,rows,n=8){
    const start=this.grades.length;
    for(let j=0;j<rows.length;j++){
      const [h,w,d=w,off=0,dx=0]=rows[j],a=rows[max(0,j-1)],b=rows[min(rows.length-1,j+1)];
      for(let k=0;k<n;k++){
        const u=sin(k*TAU/n),v=cos(k*TAU/n),slope=(a[1]-b[1])/(b[0]-a[0]);
        this.point([x+dx+u*w,y+h,z+off+v*d],new T.Vector3(u,slope,v*w/d).normalize(),c);
        if(j){const i=start+(j-1)*n,l=i+k,m=i+(k+1)%n;this.faces.push(l,m,m+n,l,m+n,l+n)}
      }
    }
  }
  geometry(){
    const g=new T.BufferGeometry();
    for(const [name,a,n] of [['position',this.xyz,3],['normal',this.normals,3],['color',this.colours,3],['grade',this.grades,1]])
      g.setAttribute(name,new T.Float32BufferAttribute(a,n));
    g.setIndex(this.faces);g.computeBoundingSphere();return g;
  }
}

// Keep the game's PBR sky, shadows, fog and HDR lens. Local light pools are
// evaluated in hull space, so they also line up in the river mirror and never
// change the light count (or shaders) on the rest of Westminster.
function enamel(uniforms){
  const mat=new LitSurface({vertexColors:true,side:T.DoubleSide});
  mat.customProgramCacheKey=()=> 'emberwing-enamel';
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,uniforms);
    const common='varying float surface; varying vec3 localP; uniform float dusk,clockF;\n';
    sh.vertexShader=common+'attribute float grade;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      localP=position;surface=grade;
      if(grade==6.){
        float sail=max(0.,position.z-14.09);
        transformed.x+=sail*(.094*sin(sail*8.-clockF*4.8+position.y*2.)+.066*sin(sail*4.-clockF*3.6));
        transformed.y+=sail*.045*sin(clockF*4.1-sail*6.);
      }`);
    sh.fragmentShader=common+'uniform sampler2D grainF;\n'+sh.fragmentShader
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=surface<.5?.279:surface<1.5?.184:surface>6.5?.151:abs(surface-5.)<.5?.32:.73;`)
      .replace('#include <metalnessmap_fragment>',`float metalnessFactor=abs(surface-1.)<.5?.66:.037;`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 P=localP;float X=abs(P.x);float Z=P.z;
        vec2 paintUV=vec2(P.z+P.x*.59,P.y+P.x*.69);
        float grain=texture2D(grainF,paintUV*3.61).r-.5;
        float drops=texture2D(grainF,paintUV*vec2(1.82,.59)).r-.5;
        diffuseColor.rgb*=1.+grain*.106+drops*.081;
        if(abs(surface-5.)<.5){
          vec2 pl=vec2(P.x*6.13,P.z*.43);float id=floor(pl.x);
          float gap=abs(fract(pl.x+.5)-.5);
          float aa=max(fwidth(pl.x),.001);
          float seam=smoothstep(.014-aa*.5,.014+aa*.5,gap);
          float wood=texture2D(grainF,P.xz*vec2(3.13,.123)).r;
          diffuseColor.rgb*=(.52+.48*seam)*(.67+.095*cos(id*93.)+.513*wood);
        }`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 bumps=vec3(grain,drops,-grain);
        float amount=surface<1.5?.042:surface<6.5?.098:.012;
        normal=normalize(normal+amount*bumps);`)
      .replace('#include <opaque_fragment>',`
        vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz);
        vec3 V=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
        vec3 R=reflect(-V,N);float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
        float inner=smoothstep(1.27,1.55,P.y)*(1.-smoothstep(3.48,3.72,P.y))
          *(1.-smoothstep(3.42,3.95,X))*smoothstep(-12.,-9.,Z)*(1.-smoothstep(5.3,6.7,Z));
        float deck=smoothstep(4.5,5.5,Z)*(1.-smoothstep(10.6,14.8,Z))*smoothstep(1.03,1.43,P.y);
        float lampDist=mod(Z-1.09,2.4)-1.2;
        float pools=1./(1.+lampDist*lampDist*2.16);
        float key=1./(1.+dot(P-vec3(-4.,2.55,7.),P-vec3(-4.,2.55,7.))*1.24);
        vec3 warm=vec3(1.,.453,.134),moon=vec3(.162,.467,1.);
        vec3 fill=inner*warm*(.215+.772*pools)*(.67+.56*N.y);
        vec3 source=vec3(3.217-X,3.3-P.y,clamp(floor((Z-4.825)/2.15),0.,2.)*2.15+5.9-Z);
        source.x*=sign(P.x);
        float bulb=deck/(.36+dot(source,source));
        float incidence=max(.0,dot(normalize(source),N));
        fill+=warm*bulb*(.053+1.023*incidence);
        fill+=deck*warm*(.063+.127*pools)*(.64+.43*N.y);
        fill+=key*(vec3(.88,.52,.29)*max(0.,.086+.373*N.y-.27*N.x-.397*N.z)+moon*(.147+.147*N.z));
        fill+=moon*.081*(.62+.37*N.y);
        if(surface>2.5 && surface<3.5){
          outgoingLight*=.534;
          fill+=warm*(.071+.684*pools)*(.75+.49*N.y)*(.515+.54*smoothstep(1.93,3.41,P.y));
          fill*=.842+.156*texture2D(grainF,vec2(Z+X,.114*P.y)).r;
        }
        if(surface>3.5 && surface<4.5){
          fill*=.702;
          fill+=vec3(.337,.305,.303)*max(0.,.252-.424*N.x+.415*N.y-.539*N.z);
          outgoingLight+=mix(vec3(.92,.48,.12),vec3(.152,.47,1.),.5+.5*N.z)*rim*key*.38;
        }
        if(abs(surface-5.)<.5){
          float shine=max(0.,dot(R,normalize(source)));
          outgoingLight+=warm*bulb*pow(shine,37.)*(.34+.39*grain);
          float foot=length((P.xz-vec2(-3.842,6.952))*vec2(3.1,2.06));
          float ao=(1.-.91*exp(-foot*foot*1.24))*smoothstep(5.21,5.71,Z);
          ao*=.33+.67*smoothstep(.077,.69,length(vec2(max(.0,abs(X-2.526)-.86),Z-11.61)));
          outgoingLight*=ao;fill*=ao;
        }
        // Grazing bands on stainless rails, a cold scuff of river bounce and
        // warm fall-off from the two recessed strips under the sills.
        if(surface<1.5 || (surface>6.5 && surface<7.5)){
          float steel=step(.5,surface)*(1.-step(1.5,surface));
          float sky=smoothstep(-.096,.13,R.y);
          float line=exp(-abs(R.y-.09)*15.);
          vec3 reflection=mix(vec3(.009,.021,.03),vec3(.137,.248,.421),sky)+vec3(.49,.51,.54)*line;
          reflection+=warm*exp(-abs(R.y+.42)*13.)*deck;
          reflection+=vec3(.39,.63,.82)*exp(-abs(R.y-.41)*24.)*steel;
          float spec=pow(max(0.,dot(R,normalize(source))),22.);
          outgoingLight+=reflection*(.037+.19*rim+.45*steel+.404*step(6.5,surface))*(1.-.39*dusk);
          outgoingLight+=warm*bulb*spec*(.24+1.11*steel);
          if(surface>6.5){
            float path=atan(R.x,R.z);
            float land=texture2D(grainF,vec2(path*.45,.89)).r*.22;
            float lights=texture2D(grainF,vec2(path*.88,R.y*.65)).r;
            float urban=1.-smoothstep(land-.19,land+.03,R.y);
            outgoingLight+=urban*vec3(.027,.052,.079)*(.34+.54*lights);
            outgoingLight+=vec3(.132,.086,.028)*smoothstep(.74,.93,lights)*exp(-abs(R.y+.1)*9.)*dusk;
          }
          float wash=exp(-abs(P.y-1.18)*7.6)*smoothstep(3.7,4.2,X);
          fill+=vec3(.048,.51,1.)*wash*.82;
          fill+=vec3(.99,.26,.06)*exp(-abs(P.y-3.56)*10.)*smoothstep(3.7,4.2,X);
        }
        outgoingLight+=diffuseColor.rgb*fill*(.243+.917*dusk);
        if(surface<1.5 && P.y<1.34){
          float wetLine=1.-smoothstep(.01,.703,P.y);
          float glint=texture2D(grainF,vec2(Z+.037*clockF,P.y*.7+.238*clockF)).r;
          outgoingLight*=1.-.422*wetLine-.22*exp(-abs(P.y-1.)*14.);
          outgoingLight+=moon*wetLine*(.009+.036*glint*glint)*dusk;
        }
        if(surface>10.)outgoingLight+=diffuseColor.rgb*(surface-10.)*(.43+.77*dusk);
        #include <opaque_fragment>`);
  };
  return mat;
}

// True parallax into the lit cabins, with a cool, reflective outer skin.
function glazing(u,panes){
  const {tex,width,geometry}=blinds(panes);
  const mat=new T.ShaderMaterial({uniforms:{...u,bits:{value:tex}},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`varying vec3 p,n;varying vec2 st;void main(){st=uv;p=(modelMatrix*vec4(position,1.)).xyz;
      n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p,n;varying vec2 st;uniform float dusk;uniform sampler2D grainF,bits;
      void main(){
        if(st.x>=0.){
          vec2 cell=st*vec2(${width}.,7.);vec2 delta=fwidth(cell);
          float disc=1.-smoothstep(.32,.52,length(fract(cell)-.5));
          float light=texture2D(bits,st).r*mix(.16+.84*disc,.78,smoothstep(.15,1.,max(delta.x,delta.y)));
          vec3 c=st.x<.16?vec3(1.65,2.42,2.6):vec3(3.4,1.33,.091);
          gl_FragColor=vec4(vec3(.007,.008,.008)+c*light,1.);return;
        }
        vec3 v=normalize(cameraPosition-p);vec3 r=reflect(-v,normalize(n));
        float f=pow(1.-abs(dot(normalize(n),v)),3.);
        float az=atan(r.x,r.z);
        float skyline=.048+.132*texture2D(grainF,vec2(floor(az*48.)*.008,.217)).r;
        float s=smoothstep(skyline-.013,skyline+.014,r.y);
        vec3 col=mix(vec3(.009,.019,.033),vec3(.061,.166,.253),s);
        col+=exp(-abs(r.y-.165)*6.)*vec3(.18,.14,.124)*s;
        float pane=texture2D(grainF,vec2(az*.714,r.y*.79)).r;
        float gleam=exp(-abs(r.y-.071)*13.)*smoothstep(.681,.866,pane)*(1.-s);
        col*=1.-.77*dusk;
        col+=vec3(.913,.54,.186)*gleam*(.096+.61*dusk);
        gl_FragColor=vec4(col,.594-.245*dusk+.405*f);
      }`});
  const mesh=new T.Mesh(geometry,mat);mesh.name='Glazing • RB1   GREENWICH   21:00';mesh.renderOrder=5;
  return mesh;
}

// Bespoke extended lettering. Stroke outlines are mitred in the plane of the
// fascia rather than relying on browser fonts or a separate texture atlas.
const glyphs={
  E:[[[.89,0],[0,0],[0,1],[.89,1]],[[0,.5],[.76,.5]]],
  M:[[[0,0],[0,1],[.51,.32],[1.02,1],[1.02,0]]],
  B:[[[0,0],[0,1],[.66,1],[.8,.95],[.86,.851],[.86,.664],[.78,.551],[.6,.51],[0,.51]],[[.6,.51],[.8,.468],[.897,.36],[.897,.154],[.827,.052],[.67,0],[0,0]]],
  R:[[[0,0],[0,1],[.67,1],[.83,.938],[.887,.809],[.887,.62],[.83,.49],[.68,.438],[.01,.438]],[[.49,.43],[.9,-.03]]],
  W:[[[0,1],[.28,0],[.635,.708],[.985,0],[1.279,1]]], I:[[[0,0],[0,1]]],
  N:[[[0,0],[0,1],[.932,0],[.932,1]]],
  G:[[[.88,.793],[.82,.924],[.68,1],[.214,1],[.06,.925],[0,.788],[0,.206],[.065,.068],[.223,0],[.71,0],[.891,.085],[.891,.454],[.468,.454]]]
};
function nameplate(b,at,w,h){
  let x=0;const outlines=[];
  for(const ch of 'EMBERWING'){
    let width=0;
    for(const line of glyphs[ch]){
      const norm=line.slice(1).map(([a,y],i)=>{const r=a-line[i][0],s=y-line[i][1],d=hypot(r,s);return [-s/d,r/d]});
      const corners=line.map(([a,y],i)=>{
        width=max(width,a);
        const p=norm[max(i-1,0)],q=norm[min(i,norm.length-1)],k=.103/max(.365,1+p[0]*q[0]+p[1]*q[1]);
        return sides.map(s=>[x+a-.115*y+s*k*(p[0]+q[0]),y+s*k*(p[1]+q[1])]);
      });
      outlines.push(corners);
    }
    x+=width+.463;
  }
  const p=([a,y])=>at(w*((a+.057)/(x-.463)-.5),h*(y-.5));
  const lit=emit(0xffdfa5,2.68);
  for(const row of outlines)for(let i=1;i<row.length;i++){
    const a=row[i-1],d=row[i];b.plate(lit,p(a[0]),p(a[1]),p(d[1]),p(d[0]));
  }
}
function wing(b,at,w,h){
  // Three tapering feathers: vermilion, orange, gold.
  for(let i=0;i<3;i++){
    const p=(t,f)=>at(w*(t*(1-i*.213)-.5),h*(.06-.224*i+t*(.31-i*.034)+.19*t*t-f*(1.-t)*.205));
    for(let j=0;j<6;j++)b.plate([neon,emit(ember,1.65),emit(amber,1.72)][i],p(j/6,0),p(j/6,1),p((j+1)/6,1),p((j+1)/6,0));
  }
}

// Amber dot matrix, including individual LED lenses when seen from the launch.
function blinds(panes){
  const alphabet={R:'1e11111e141211',B:'1e11111e11111e',1:'040c040404040e',G:'0f10101311110e',
    E:'1f10101e10101f',N:'11191915131311',W:'1111111515150a',I:'0e04040404040e',C:'0f10101010100f',
    H:'1111111f111111',2:'0e11010204081f',0:'0e11131519110e',':':'00040400040400'};
  const text='RB1  GREENWICH  21:00',width=text.length*6-1,bits=new Uint8Array(width*7);
  for(let i=0;i<text.length;i++)if(alphabet[text[i]])for(let j=0;j<7;j++){
    const row=parseInt(alphabet[text[i]].slice(j*2,j*2+2),16);
    for(let k=0;k<5;k++)if(row&(16>>k))bits[(6-j)*width+6*i+k]=255;
  }
  const tex=new T.DataTexture(bits,width,7,T.RedFormat);tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=4;tex.needsUpdate=true;
  // A negative UV distinguishes the saloon windows from the glass of the sign.
  const uv=Array(panes.grades.length*2).fill(-1);
  function display(at,w,h){
    const corners=[[0,0],[1,0],[1,1],[0,1]].map(([s,t])=>{uv.push(s,t);return at((s-.5)*w,(t-.5)*h)});
    panes.plate(white,...corners);
  }
  for(const s of sides)display((u,v)=>[s*4.214,3.804+v,7.452-s*u],3.648,.258);
  display((u,v)=>[2.516+u,3.13+v,5.443],2.306,.165);
  display((u,v)=>[-u,4.153+v,-9.687],3.07,.178);
  const geometry=panes.geometry();geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return {tex,width,geometry};
}

function rail(b,path,h=.982){
  const line=y=>path.map(([x,v,z])=>[x,y+v,z]);
  for(const [x,y,z] of path){b.tube(steel,.03,[[x,y,z],[x,y+h,z]],6);b.box(steel,x,y+.043,z,.097,.086,.097)}
  for(const k of [.3,.63,1])b.tube(k===1?chrome:steel,k===1?.035:.017,line(k*h),k===1?7:4);
}
function lifebelt(b,x,y,z,across=false){
  const at=(a,r,off=0)=>across?[x+sin(a)*r,y+cos(a)*r,z+off]:[x+off,y+cos(a)*r,z+sin(a)*r];
  const loop=(r)=>Array.from({length:25},(_,j)=>at(j*TAU/24,r));
  b.tube(finish(0xff4816,2),.083,loop(.307),8);
  b.tube(white,.014,loop(.413),4);
  for(let i=0;i<4;i++){
    const a=TAU*(i+.5)/4;
    b.tube(white,.087,[at(a-.144,.307),at(a,.307),at(a+.144,.307)],8);
    b.tube(white,.016,[at(a,.374),at(a,.424)],4);
  }
}
function bollard(b,x,y,z){
  b.box(rubber,x,y+.026,z,.28,.052,.55);
  for(const k of sides){const p=h=>[x,y+h,z+k*.142];b.tube(steel,[.084,.082,.105,.103],[p(.042),p(.236),p(.243),p(.27)],8,true)}
}

// Two fine wave-piercing bows and a deep, genuinely open tunnel between them.
const stations=[[-16.02,.042,1.666],[-15.33,.314,1.583],[-13.64,.692,1.478],[-11.36,.941,1.38],
  [-8.6,1.066,1.335],[7.8,1.066,1.335],[12.92,1.023,1.335],[15.52,.92,1.287]];
function hull(b,lights){
  const deck=[[-13.56,2.69,1.094,1.413,3.14],[-11.29,3.828,.886,1.337,4.085],[-8.56,4.194,.853,1.334,4.29],
    [12.89,4.194,.853,1.334,4.29],[15.274,3.935,.926,1.3,4.085]];
  b.shell(i=>[ink,pearl,0x71858c,pearl][i],deck);
  b.shell(finish(0x91735b,5),[[5.275,4.193,1.322,1.36],[12.88,4.193,1.323,1.36],[15.266,4.01,1.281,1.327]]);
  for(const s of sides){
    const cx=s*3.222,axes=stations.map(([z,w,h])=>[z,w,h]);
    const paint=[navy,navy,blue,aqua,pearl,pearl,pearl,pearl,pearl,aqua,blue,navy];
    b.join(i=>paint[i],axes.map(([z,w,h])=>[
      [cx-w*.57,-.824,z+.24],[cx+w*.57,-.824,z+.24],[cx+w*.883,.02,z],[cx+w*.945,.328,z],
      [cx+w*.951,.408,z],[cx+w,.955,z],[cx+w*.995,h,z],[cx-w*.995,h,z],[cx-w,.955,z],
      [cx-w*.951,.408,z],[cx-w*.945,.328,z],[cx-w*.883,.02,z]]));
    const line=(k,drop,offset=0)=>axes.map(([z,w,h])=>[cx+s*k*(w+offset),h-drop,z]);
    for(const k of sides){b.tube(rubber,.084,line(k,.271),8);b.tube(steel,.022,line(k,.258,.076),5)}
    b.tube(rubber,.063,[[cx,.098,-16.029],[cx,1.675,-16.029]],8,true);
    b.tube(cool,.021,line(1,.119,.009),6);
    b.tube(0xf36433,.033,axes.map(([z,w])=>[cx+s*w*.959,.472,z]),5);
    // Cutwater, toe rails and returns around the forward crossbeam.
    rail(b,line(1,-.009,-.082).slice(0,5),.79);
    rail(b,[[cx,1.674,-16.015],[s*2.928,1.58,-15.315],[s*2.62,1.478,-13.61],[s*1.349,1.427,-13.44],[0,1.427,-13.44]],.79);
    bollard(b,cx,1.536,-14.675);
    for(const z of [-8.68,-5.94,5.199,8.24,12.899]){
      b.box(rubber,s*4.304,.857,z,.195,.939,.321);
      b.box(0x273340,s*4.402,.858,z,.04,.792,.168);
      b.box(steel,s*4.334,1.314,z,.191,.057,.28);
    }
    // Big stern boarding steps, recessed waterjets, guards and anodes.
    b.box(ink,cx,.657,15.544,1.557,1.076,.103);
    b.box(steel,cx,.91,15.619,1.407,.093,.087);
    b.tube(steel,[.408,.422,.356],[[cx,.401,15.563],[cx,.401,15.78],[cx,.394,15.918]],14);
    b.tube(rubber,.339,[[cx,.394,15.907],[cx,.394,15.926]],14,true);
    for(const k of sides){b.beam(steel,[cx+k*.456,.722,15.601],[cx+k*.456,.39,15.916],.082);}
    b.box(navy,cx,1.195,15.604,1.986,.261,.163);
    b.box(ice,cx,1.216,15.695,.76,.05,.019);lights(cx,1.22,15.72,0x90d9ff,1.25);
    b.box(rubber,s*1.018,1.101,15.291,1.943,.26,.17);
    b.box(neon,s*.877,1.132,15.381,.567,.068,.035);
    rail(b,[[s*4.145,1.346,8.037],[s*4.145,1.346,9.41],[s*4.145,1.346,10.95],
      [s*4.145,1.346,12.543],[s*4.012,1.337,14.037],[s*3.926,1.322,15.112],[s*2.47,1.322,15.112],
      [s*1.474,1.322,15.112],[s*.668,1.322,15.112]],1.045);
    rail(b,[[s*4.145,1.346,5.24],[s*4.145,1.346,5.979]],1.045);
    if(s>0)rail(b,[[4.145,1.346,5.983],[4.145,1.346,7.01],[4.145,1.346,8.036]],1.04);
    for(const z of [5.918,8.096]){
      b.box(navy,s*4.123,1.899,z,.118,1.108,.124);
      b.box(lamp,s*4.123,2.479,z,.099,.098,.109);lights(s*4.131,2.493,z,0xffad4d,.814);
    }
    b.box(amber,s*4.185,1.364,7.012,.104,.026,2.091);
    lifebelt(b,s*4.236,1.896,8.797);lifebelt(b,s*2.726,1.882,15.213,true);
    bollard(b,s*3.508,1.35,14.55);
    for(let j=0;j<3;j++){
      const path=Array.from({length:13},(_,k)=>[s*3.427+(.33-.046*j)*sin(TAU*k/12),1.39+j*.04,13.656+(.404-.046*j)*cos(TAU*k/12)]);
      b.tube(finish(0xc4a976,2),.029,path,5);
    }
    for(const z of [5.78,8.248,11.037,14.12]){
      b.box(navy,s*4.159,1.406,z,.146,.129,.293);
      b.box(lamp,s*4.239,1.41,z,.018,.048,.218);
    }
    b.tube(chrome,.032,[[s*.43,.18,15.626],[s*.43,1.792,15.626],[s*.43,1.917,15.508],[s*.43,1.917,15.189],[s*.43,1.325,15.064]],7);
  }
  for(let j=0;j<5;j++)b.box(steel,0,.261+.246*j,15.626,.843,.048,.099);
}

// Passengers are modelled inside, not painted on the windows. Their lowered
// seats, raised shoulders and hair catch the strips above the centre aisle.
function traveller(b,x,y,z,i,standing=false,outside=false,yaw=0){
  const start=b.xyz.length;
  const coat=finish([0x273b4b,0xb54832,0x326262,0x32343e,0xcea969,0x717a87,0x682e38][i%7],2);
  const hair=finish([0x402916,0x1d1919,0xc59859,0x25171a,0x5c4940][i%5],2);
  const skin=finish([0x985a3c,0xe0ae8e,0xb97957,0x754535,0xd69b76,0xc5875f][i%6],2);
  const lean=.047*sin(9*i),dy=.056*cos(3.74*i),p=(a,h,d)=>[x+a,y+h,z+d];
  const w=.192+.023*sin(2*i),bob=i%3===0;
  if(standing)for(const k of sides)b.tube(finish(0x25354a,2),[.092,.074,.056],
    [p(k*.096,.038,0),p(k*.123,-.39,-.064+k*.059),p(k*.144,-.823,.031+k*.077)],6);
  b.turn(coat,x,y,z,[[-.033,w*.88,.129],[.177,w*.83,.133],[.388+dy,w*1.099,.135,lean],[.481+dy,.113,.105,lean]],7);
  const ax=x+.041*sin(i),ay=y+.482+dy,az=z+lean-.05;
  b.turn(skin,ax,ay,az,[[-.046,.057,.056],[.047,.068,.088,-.012],[.106,.088,.105],[.181,.088,.099]],8);
  b.turn(hair,ax,ay,az,[[bob?-.042:.072,bob?.113:.086,.076,.069],[.155,.106,.115,.015],
    [.21,.092,.109,.014],[.248,.036,.04,.013],[.249,.002,.003]],8);
  if(i%4===1)b.tube(hair,[.056,.045,.023],[[ax,ay+.162,az+.087],[ax,ay+.085,az+.145],[ax+.025,ay-.083,az+.161]],6);
  b.plate(skin,[ax-.017,ay+.091,az-.094],[ax+.018,ay+.091,az-.094],[ax,ay+.103,az-.128],[ax,ay+.144,az-.096]);
  for(const k of sides){
    const phone=k===1&&(i%4===0||i===23),elbowY=standing?.103+dy:.175;
    const end=phone?p(.13,.516+dy,-.317):standing?p(.027*k,.148,-.252):p(k*.108,.143+lean,-.329);
    b.tube(coat,[.078,.065,.049],[p(k*w*.863,.389+dy,lean),p(k*w*1.186,elbowY,-.089),end],5);
    if(phone||outside)b.tube(skin,[.047,.038],[end,[end[0],end[1]+.042,end[2]-.054]],6,true);
    if(phone){b.box(ink,end[0],end[1]+.074,end[2]-.059,.084,.146,.024);b.box(ice,end[0]+.021,end[1]+.126,end[2]-.074,.013,.013,.008)}
  }
  if(outside){
    const scarf=i%2?0xdb8c3d:0xb93424;
    b.tube(scarf,.13,[p(0,.434+dy,lean),p(.009,.49+dy,lean)],8);
    for(const k of sides){
      if(!standing)b.tube(finish(0x243341,2),[.104,.09,.06],[p(k*.091,.007,0),p(k*.137,-.038,-.423),p(k*.126,-.387,-.45)],6);
      b.box(rubber,...p(k*.132,standing?-.832:-.44,standing?-.019+k*.071:-.513),.135,.102,.243);
      b.tube(hair,.006,[[ax+k*.02,ay+.117,az-.102],[ax+k*.046,ay+.119,az-.091]],5);
    }
  }
  // Opposing pairs around a table, or the friends filming from the open deck.
  const a=yaw+.184*sin(3.9*i),c=cos(a),s=sin(a);
  for(let j=start;j<b.xyz.length;j+=3){
    const u=b.xyz[j]-x,v=b.xyz[j+2]-z,r=b.normals[j],t=b.normals[j+2];
    b.xyz[j]=x+c*u+s*v;b.xyz[j+2]=z+c*v-s*u;
    b.normals[j]=c*r+s*t;b.normals[j+2]=c*t-s*r;
  }
}
function saloon(b,glass,lights){
  const soot=finish(0x19232d,2), leather=finish(0x29506a,2),teak=finish(0xad6944,3);
  const lower=[[-12.649,2.331,1.358,1.956,2.368],[-11.347,3.604,1.33,1.998,3.56],[-9.117,4.065,1.334,2.062],
    [5.32,4.065,1.334,2.062]];
  b.shell(i=>[0x887258,pearl,0x5d4634,pearl][i],lower);
  // A lower saloon floor between the two hulls; the sill hides seat cushions.
  b.box(0x4d3d36,0,1.757,-1.815,7.974,.069,14.25);
  for(const s of sides){
    const p=(x,y,z)=>[s*x,y,z];
    // Raised ebonised blue plinth, polished edges and the swept maker's mark.
    b.box(navy,s*4.077,1.711,-1.884,.061,.678,14.404);
    b.box(steel,s*4.093,1.376,-1.884,.057,.044,14.467);
    b.box(ink,s*4.068,2.041,-1.889,.166,.116,14.482);
    b.box(bronze,s*4.143,1.998,-1.894,.017,.021,14.334);
    const centre=s<0?-.641:-1.777;
    nameplate(b,(u,v)=>p(4.121,1.702+v,centre-s*u),7.341,.395);
    wing(b,(u,v)=>p(4.121,1.708+v,centre-s*(u-4.99)),1.706,.503);
    // Long red and copper flash around the wave-piercing bows.
    for(let i=0;i<2;i++){
      const edge=(x,y,z)=>p(x+.014,y+.081*i,z+.03*i);
      b.plate(i?ember:coral,edge(2.365,1.748,-12.642),edge(3.591,1.532,-11.329),edge(3.589,1.668,-11.329),edge(2.365,1.758,-12.642));
      b.plate(i?ember:coral,edge(3.593,1.532,-11.329),edge(4.086,1.384,-9.095),edge(4.086,1.584,-9.095),edge(3.593,1.668,-11.329));
    }
    b.plate(coral,p(4.113,1.391,-9.091),p(4.113,1.39,-6.26),p(4.113,1.424,-6.391),p(4.113,1.708,-9.091));
    // Cant the panoramic side glazing inboard. Slender bronze inner mullions
    // and widely spaced polished spandrels cast real shadows across the booths.
    const pane=(i,t)=>p(4.058-.247*t,2.061+1.458*t,-9.077+i*1.2+t*.328);
    for(let i=0;i<12;i++){
      glass.plate(0xffffff,pane(i,0),pane(i+1,0),pane(i+1,1),pane(i,1));
      b.beam(ink,pane(i,-.02),pane(i,1.026),.081,.1);
      if(i%3===0)b.beam(steel,pane(i-.003,-.02),pane(i-.003,1.024),.123,.05);
    }
    b.box(ink,s*3.854,3.466,-1.464,.222,.14,14.637);
    for(let i=0;i<6;i++){
      const z=-7.91+2.4*i;
      b.box(bronze,s*3.446,2.73,z-1.117,.07,1.579,.086);
      b.box(soot,s*3.62,3.349,z,.19,.131,2.37);
      b.box(lamp,s*3.719,3.353,z,.044,.042,1.897);
      b.box(emit(0xffae5d,1.43),s*3.577,3.212,z,.058,.035,1.989);
      b.box(white,s*3.256,2.15,z,.942,.05,.411);
      for(const k of sides){
        b.box(leather,s*3.293,2.136,z+k*.831,1.15,.691,.122);
        b.box(finish(0x9f6754,2),s*3.293,2.464,z+k*.831,1.133,.053,.152);
        if((i*2+k+s)%5!==0)traveller(b,s*(3.452-.037*cos(i)),1.965,z+k*.567,7*i+(k+1)*2+(s+1)*5,false,false,k<0?Math.PI:0);
      }
      if((i+s)%3===0)traveller(b,s*2.556,2.227,z-.26,i+23,true);
    }
    // Wood ribs and light panels over a dark central service spine, leaving
    // gaps through to the other side between groups of seats.
    for(let i=0;i<5;i++){
      const z=-7.751+i*2.689;
      b.box(teak,s*.867,2.636,z,.12,1.849,1.499);
      b.box(finish(0xffcf91,3),s*.952,2.677,z,.062,1.216,1.271);
      b.box(emit(0xffb75b,1.69),s*.998,2.889,z,.059,.077,.952);
      b.box(emit(0xffb760,1.371),s*1.592,3.467,z,.346,.069,2.503);
    }
    // Forward quarter. Two changes of rake and a separate eyebrow.
    const A=p(2.354,1.948,-12.644),B=p(3.572,1.977,-11.331),C=p(3.468,3.499,-10.021),D=p(2.739,3.485,-10.624);
    glass.plate(white,A,B,C,D);glass.plate(white,B,pane(0,0),pane(0,1),C);
    b.beam(pearl,A,D,.128);b.beam(ink,B,C,.126);b.beam(pearl,pane(0,-.21),pane(0,1.05),.216);
    b.beam(navy,p(4.067,2.053,-9.091),B,.113);b.beam(navy,B,A,.101);
    b.beam(ink,pane(0,1),C,.171);b.beam(ink,C,D,.171);
    b.box(teak,s*.853,2.564,-9.328,1.667,1.78,.168);
    b.box(emit(0xffc679,.91),s*.867,2.815,-9.425,1.556,.623,.055);
    // Aft entrance: folding glass door, brass grab bar and a lit threshold.
    b.box(teak,s*2.545,1.706,5.312,2.873,.787,.126);
    b.box(navy,s*3.965,2.457,5.32,.189,2.216,.22);
    b.beam(pearl,p(4.077,1.376,5.236),p(3.817,3.579,5.641),.275,.29);
    b.plate(coral,p(4.176,1.403,4.276),p(4.176,1.403,5.32),p(3.957,3.53,5.743),p(3.957,3.53,5.282));
    b.plate(ember,p(4.188,1.403,3.95),p(4.188,1.403,4.155),p(3.965,3.53,5.184),p(3.965,3.53,5.021));
    b.box(steel,s*1.043,2.454,5.324,.157,2.15,.165);
    b.box(steel,s*2.537,2.729,5.327,.066,1.466,.122);
    const pt=(x,y)=>p(x,y,5.342);
    glass.plate(white,pt(1.097,2.036),pt(3.907,2.036),pt(3.907,3.486),pt(1.097,3.486));
    glass.plate(white,pt(.035,1.585),pt(.992,1.585),pt(.992,2.961),pt(.035,2.961));
    b.box(steel,s*.035,2.192,5.33,.064,1.674,.117);
    b.tube(bronze,.026,[pt(.177,1.969),p(.177,2.026,5.459),p(.177,2.52,5.459),pt(.177,2.577)],6);
    b.box(pearl,s*.517,1.46,5.352,1.032,.227,.138);
    b.box(lamp,s*2.579,3.391,5.409,2.535,.046,.072);
    b.box(ink,s*1.442,1.875,5.407,.36,.816,.13);
    b.box(lamp,s*1.442,2.192,5.487,.23,.056,.029);
  }
  b.box(ink,2.516,3.13,5.361,2.562,.332,.142);
  b.box(navy,0,3.198,5.333,2.193,.466,.108);
  b.box(steel,0,2.962,5.34,2.266,.055,.147);
  b.box(bronze,0,3.033,5.39,2.147,.019,.019);
  b.box(steel,0,1.374,5.557,2.194,.036,.352);
  b.box(lamp,0,1.391,5.734,1.978,.029,.023);
  for(let i=-3;i<3;i++){
    const p=(s,t)=>[s*(t?2.745:2.357)/3,t?3.489:1.947,t?-10.622:-12.645];
    glass.plate(white,p(i,0),p(i+1,0),p(i+1,1),p(i,1));
    b.beam(ink,p(i,0),p(i,1),.081);
  }
  // Cambered, cantilevered roof with a dark underside and two tapered aft fins.
  const crown=[[-10.844,2.899,3.436],[-10.163,3.608,3.461],[-8.852,4.045,3.471],
    [5.261,4.108,3.471],[9.291,4.088,3.455],[10.763,3.722,3.391],[11.387,3.317,3.357]];
  b.join(i=>[0x87725f,pearl,pearl,pearl,pearl,pearl,pearl,pearl][i],crown.map(([z,w,h])=>[
    [-w,h,z],[w,h,z],[w+.038,h+.203,z],[w-.083,h+.321,z],[w*.603,h+.419,z],
    [-w*.603,h+.419,z],[-w+.083,h+.321,z],[-w-.038,h+.203,z]]));
  for(const s of sides){
    const p=(x,y,z)=>[s*x,y,z],edge=(y,x)=>crown.map(([z,w,h])=>p(w+x,h+y,z));
    b.tube(navy,.078,edge(.081,.009),6);
    b.tube(neon,.021,edge(.121,.08),5);
    b.tube(chrome,.024,edge(.269,-.013),5);
    b.box(steel,s*4.089,3.803,7.451,.183,.511,4.069);
    b.box(ink,s*4.183,3.803,7.451,.048,.451,3.987);
    b.box(navy,s*4.135,4.063,7.451,.23,.033,4.089);
    for(const k of sides)for(const r of sides)b.tube(steel,.013,[p(4.199,3.803+r*.151,7.451+k*1.919),p(4.219,3.803+r*.151,7.451+k*1.919)],6,true);
    for(let k=0;k<3;k++){
      const z=5.9+2.15*k;
      b.box(ink,s*3.217,3.409,z,.26,.092,.466);
      b.box(lamp,s*3.217,3.348,z,.194,.045,.382);lights(s*3.219,3.294,z,0xffbb68,1.54);
      b.box(emit(0xffb557,1.98),s*2.098,3.374,z,.071,.042,1.746);
      b.box(teak,s*1.283,3.417,z-.872,2.62,.091,.109);
    }
    const fin=[[9.563,3.433,3.774],[10.687,3.433,3.61],[13.692,1.384,3.925],[12.344,1.384,3.911]];
    b.join(pearl,[-.119,.119].map(k=>fin.map(([z,y,x])=>p(x+k,y,z))));
    b.plate(navy,p(3.907,3.399,9.716),p(3.778,3.399,10.577),p(4.074,1.423,13.371),p(4.074,1.423,12.688));
    b.beam(coral,p(3.898,3.417,9.731),p(4.097,1.384,12.481),.098,.114);
    b.tube(lamp,.027,[p(3.692,3.327,10.816),p(3.974,1.45,13.609)],6);
    // Aft benches, their armrests, and a small group watching the river.
    const bench=finish(0x24465c,2);
    b.box(blue,s*2.526,1.579,11.567,1.984,.438,.686);
    b.box(bench,s*2.526,1.803,11.55,2.037,.124,.742);
    b.box(bench,s*2.526,2.087,11.88,2.045,.664,.143);
    b.box(0xac633d,s*2.526,2.42,11.88,2.077,.066,.166);
    for(const k of sides)b.tube(chrome,.028,[p(2.52+k*.949,1.788,11.259),p(2.52+k*.949,2.049,11.282),p(2.52+k*.949,2.049,11.818)],6);
    traveller(b,s*2.942,1.859,11.51,s+9,false,true);
    traveller(b,s*2.196,1.859,11.53,s+4,false,true);
    b.box(navy,s*3.277,1.697,12.718,.986,.689,1.264);
    b.box(pearl,s*3.277,2.063,12.711,1.037,.072,1.294);
    for(let j=0;j<5;j++)b.box(ink,s*3.277,1.577+.08*j,13.358,.746,.045,.037);
  }
  traveller(b,2.592,2.239,7.959,23,true,true,1.352);
  traveller(b,2.395,2.239,8.693,29,true,true,1.17);
  b.box(navy,0,3.549,11.383,6.623,.593,.107);
  b.box(steel,0,3.873,11.36,6.683,.059,.164);
  b.box(lamp,0,3.239,11.387,5.683,.029,.083);
  nameplate(b,(u,v)=>[u+.49,3.55+v,11.445],4.547,.325);
  wing(b,(u,v)=>[u-2.439,3.55+v,11.445],.922,.396);
}

function bridge(b,lights){
  // Reverse-rake wheelhouse; four shallow corner facets carry the sightline
  // round into the bridge wings without turning this into a second saloon.
  b.shell(pearl,[[-9.64,2.123,3.764,4.269,2.213],[-8.408,2.694,3.764,4.269,2.725],
    [-5.816,2.584,3.764,4.269],[-4.215,1.993,3.764,3.911]]);
  b.box(ink,0,4.153,-9.644,3.314,.289,.07);
  b.shell(ink,[[-9.389,2.149,4.241,4.979],[-8.414,2.647,4.241,4.979],[-5.884,2.533,4.241,4.979]]);
  const bow=(s,h)=>[s*(2.092+.103*h),4.271+.699*h,-9.579-.207*h-.168*(1-abs(s))];
  for(let i=-3;i<3;i++){
    const a=i/3,d=(i+1)/3;
    b.plate(screen,bow(a,0),bow(d,0),bow(d,1),bow(a,1));
    b.beam(steel,bow(a,0),bow(a,1),.047);
    const pt=(u,y)=>{const p=bow((i+u)/3,y);p[2]-=.045;return p};
    b.tube(ink,.013,[pt(.78,.04),pt(.356,.628),pt(.142,.762)],5);
    b.tube(ink,.017,[pt(.163,.651),pt(.689,.577)],4);
  }
  b.shell(pearl,[[-10.117,2.217,4.942,5.048],[-8.611,2.951,4.941,5.16],[-5.414,2.792,4.941,5.131]]);
  b.box(navy,0,4.933,-10.127,4.446,.074,.072);
  for(const s of sides){
    const p=(x,y,z)=>[s*x,y,z];
    const a=p(2.707,4.267,-8.39),d=p(2.862,4.965,-8.49);
    b.plate(screen,bow(s,0),a,d,bow(s,1));b.beam(pearl,bow(s,0),bow(s,1),.088);
    b.plate(screen,a,p(2.59,4.267,-5.718),p(2.703,4.967,-5.677),d);
    b.beam(pearl,a,d,.112);b.beam(pearl,p(2.59,4.248,-5.74),p(2.708,4.994,-5.694),.165);
    b.beam(steel,p(2.673,4.267,-7.411),p(2.821,4.973,-7.479),.058);
    b.beam(navy,p(2.865,4.947,-8.489),p(2.704,4.947,-5.657),.083);
    b.box(navy,s*2.788,4.126,-8.109,.237,.233,.547);
    b.box(s<0?port:starboard,s*2.92,4.136,-8.113,.091,.12,.311);
    lights(s*2.989,4.137,-8.118,s<0?0xff2111:0x15ffa3,2.154);
    // Rear facing work lights, enclosed life-rafts and solar arrays.
    b.box(navy,s*3.298,3.833,11.264,.298,.173,.36);
    b.box(ice,s*3.298,3.836,11.455,.193,.071,.034);lights(s*3.298,3.836,11.499,0xbadeff,2.14);
    for(const z of [-3.548,-.811,1.857,4.513,7.171]){
      const x=s*3.287;
      b.tube(pearl,[.164,.263,.263,.164],[[x,4.059,z-.877],[x,4.059,z-.679],[x,4.059,z+.679],[x,4.059,z+.877]],10,true);
      for(const k of sides){b.tube(steel,.27,[[x,4.059,z+k*.413],[x,4.059,z+k*.413+.077]],10);
        b.box(blue,x,3.883,z+k*.413,.577,.207,.136)}
      b.box(steel,s*1.568,3.918,z,2.197,.083,2.523);
      b.box(screen,s*1.568,3.969,z,2.119,.035,2.423);
      for(let j=-2;j<=2;j++)b.box(0x778995,s*1.568,3.991,z+j*.432,2.13,.009,.018);
      b.box(steel,s*1.569,3.99,z,.026,.011,2.446);
    }
    b.turn(pearl,s*1.428,5.157,-6.626,[[0,.224],[.068,.316],[.309,.314],[.452,.246],[.52,.091],[.523,.003]],10);
    b.tube(steel,.019,[p(2.127,5.129,-6.082),p(2.202,6.456,-5.97)],5);
    b.tube(chrome,.041,[p(.967,5.117,-7.904),p(.325,5.981,-7.491),p(0,6.147,-7.414)],6);
    b.box(ink,s*2.434,4.996,-9.734,.318,.202,.208);
    b.box(ice,s*2.434,4.984,-9.851,.244,.118,.036);lights(s*2.434,4.98,-9.897,0xd4faff,1.693);
  }
  b.plate(screen,[-2.594,4.268,-5.711],[2.594,4.268,-5.711],[2.711,4.969,-5.67],[-2.711,4.969,-5.67]);
  for(const z of [-2.948,.228,3.431,6.611,9.338]){
    b.box(pearl,0,4.027,z,.811,.305,2.027);
    for(let k=-3;k<=3;k++)b.box(0x506575,0,4.188,z+k*.231,.718,.021,.112);
  }
  b.tube(steel,[.139,.067,.043],[[0,5.131,-7.962],[0,6.14,-7.412],[0,6.574,-7.365]],8);
  b.tube(white,.168,[[0,5.393,-8.347],[0,5.648,-8.347]],10,true);
  b.box(pearl,0,5.667,-8.347,1.789,.125,.218);
  b.box(navy,0,5.651,-8.465,1.584,.033,.03);
  b.tube(ice,.082,[[0,6.505,-7.363],[0,6.632,-7.363]],8,true);lights(0,6.57,-7.365,0xe1faff,1.4);
  b.box(steel,0,6.062,-7.441,1.551,.057,.126);
  b.tube(port,.061,[[0,6.666,-7.354],[0,6.786,-7.354]],8,true);
  // Red Ensign: fine hems, a navy canton, saltire and cross, all deforming
  // in the same vertex shader so the flag doesn't cost a moving draw call.
  b.tube(chrome,.026,[[3.702,1.33,13.915],[3.814,3.326,14.106]],7);
  b.tube(bronze,.056,[[3.813,3.292,14.1],[3.816,3.379,14.106]],7,true);
  const flag=(u,v,d=0)=>[3.812-.043*v+d,3.281-v*.607-u*.134,14.107+u*1.289-v*.056];
  for(let j=0;j<10;j++)for(let k=0;k<4;k++){
    const p=(a,b)=>flag((j+a)/10,(k+b)/4);
    b.plate(finish(j<5&&k<2?navy:0xc6262e,6),p(0,0),p(1,0),p(1,1),p(0,1));
  }
  for(const s of sides)for(const [m,c,d] of [[.048,white,.009],[.025,0xd81c21,.014]]){
    const p=(a,b)=>flag(a,b,s*d);
    for(let i=0;i<5;i++){
      const a=i*.1,t=a+.1;
      for(const [h,k] of [[a,t],[.5-a,.5-t],[.25,.25]])b.plate(finish(c,6),p(a,h-m),p(t,k-m),p(t,k+m),p(a,h+m));
    }
    b.plate(finish(c,6),p(.25-m*.54,0),p(.25+m*.54,0),p(.25+m*.54,.5),p(.25-m*.54,.5));
  }
}

// The deckhand, modelled along +Z before posing. Warm skin, watch cap, drysuit,
// inflatable yoke, reflective tape, two-tone gloves and a clipped marine radio.
const oil=finish(0xffad19,4),oilShade=finish(0xd66b12,4),flame=finish(0xf5411c,4);
const cloth=finish(0x15283d,4),web=finish(0x0c1521,4),tape=emit(0xe6ffa9,.53);
function face(b){
  const skin=finish(0xd78f69,4),lip=finish(0x84372c,4),beard=finish(0x3c261b,4);
  const knit=finish(0x102839,4),ridge=finish(0x264459,4);
  b.turn(skin,0,0,0,[[-.061,.068,.067],[.056,.069,.069],[.105,.079,.072]],10);
  b.turn(skin,0,0,0,[[.028,.042,.049,.043],[.053,.066,.073,.026],[.078,.078,.077,.026],
    [.107,.089,.093,.009],[.119,.091,.091,.007],[.132,.091,.09,.005],[.145,.092,.098,.003],
    [.177,.092,.101,-.002],[.216,.091,.095],[.242,.04,.051]],18);
  b.turn(beard,0,0,0,[[.02,.026,.034,.064],[.027,.044,.049,.055],[.041,.065,.068,.038],
    [.056,.076,.079,.022],[.077,.086,.082,.009],[.108,.094,.078,-.004]],16);
  b.turn(skin,0,.103,.098,[[-.009,.008,.009,.01],[-.006,.015,.017,.01],[.006,.012,.017,.011],[.04,.006,.008]],9);
  for(const s of sides){
    b.turn(skin,s*.095,.114,-.005,[[-.037,.005,.006],[-.024,.013,.014],[.018,.018,.022],[.034,.009,.014]],7);
    b.tube(beard,.009,[[s*.087,.091,.021],[s*.091,.139,.019],[s*.091,.176,.02]],6);
    b.tube(beard,[.002,.004,.004,.001],[[s*.012,.15,.102],[s*.026,.154,.099],[s*.047,.154,.088],[s*.06,.148,.078]],5);
    b.turn(finish(0xdac2ab,4),s*.036,.131,.088,[[-.006,.004,.004],[-.004,.014,.008],[.001,.016,.01],[.006,.011,.007],[.008,.003,.003]],9);
    b.turn(finish(0x291d16,4),s*.034,.131,.098,[[-.005,.003,.002],[-.003,.0055,.003],[.004,.005,.003],[.006,.002,.001]],7);
    b.tube(beard,[.001,.002,.0025,.001],[[s*.02,.134,.096],[s*.031,.138,.099],[s*.044,.137,.096],[s*.055,.132,.087]],5);
    b.tube(finish(0x824231,4),.0016,[[s*.007,.097,.118],[s*.012,.098,.117]],5);
    b.tube(beard,[.003,.005,.004,.002],[[s*.002,.087,.107],[s*.017,.086,.106],[s*.034,.081,.097],[s*.039,.076,.093]],7);
    b.tube(lip,[.006,.005,.0015],[[0,.068,.106],[s*.016,.07,.105],[s*.035,.079,.096]],6);
    b.tube(finish(0xffe3bd,4),[.0037,.0035,.001],[[0,.071,.11],[s*.017,.073,.107],[s*.03,.077,.1]],5);
  }
  b.turn(knit,0,0,0,[[.168,.106,.118,-.013],[.239,.099,.119,-.02],
    [.272,.08,.094,-.029],[.292,.048,.068,-.038],[.302,.002,.003,-.043]],14);
  b.turn(ridge,0,0,0,[[.166,.101,.115,-.012],[.172,.11,.121,-.012],[.218,.108,.121,-.012],[.224,.101,.119,-.012]],16);
  for(let i=0;i<22;i++){
    const x=.109*sin(TAU*i/22),z=.121*cos(TAU*i/22)-.012;
    b.tube(knit,.0027,[[x,.175,z],[x,.216,z]],4);
  }
  b.box(cloth,0,.195,.111,.064,.044,.009);
  wing(b,(u,v)=>[u,.195+v,.117],.048,.027);
}
function jacket(b){
  b.turn(cloth,0,0,0,[[-.084,.147,.118],[.023,.191,.148],[.095,.189,.153]],12);
  b.turn(oil,0,0,0,[[.12,.179,.134],[.172,.181,.134],[.19,.161,.128],
    [.254,.178,.129],[.291,.192,.134],[.376,.202,.126],[.426,.215,.132],[.505,.182,.116],[.546,.094,.078]],12);
  b.turn(oilShade,0,0,-.061,[[.387,.141,.112],[.475,.175,.143],[.566,.152,.143],[.598,.121,.115]],10);
  b.turn(cloth,0,0,0,[[.504,.123,.141],[.551,.128,.132],[.589,.111,.111],[.607,.061,.072]],10);
  b.turn(web,0,0,0,[[.062,.202,.152],[.082,.201,.157],[.143,.19,.151]],12);
  b.box(web,0,.292,.137,.019,.422,.014);
  b.box(steel,0,.111,.153,.081,.046,.019);
  b.box(web,0,.112,.164,.058,.026,.012);
  for(const s of sides){
    const at=(x,y,z)=>[s*x,y,z];
    // Curved flotation collar, seam tape and mirrored stainless pull tabs.
    b.tube(flame,[.044,.068,.073,.065,.068,.06,.048],
      [at(.06,.128,.125),at(.083,.199,.132),at(.108,.363,.127),at(.133,.507,.082),
       at(.128,.549,.012),at(.124,.527,-.113),at(.09,.243,-.143)],8,true);
    b.tube(web,.013,[at(.027,.155,.165),at(.057,.368,.182),at(.083,.522,.102),at(.082,.566,-.027)],5);
    b.tube(tape,.079,[at(.115,.411,.117),at(.125,.468,.101)],10);
    b.tube(tape,.074,[at(.074,.173,.131),at(.085,.206,.131)],10);
    b.tube(web,.011,[at(.09,.241,.189),at(.091,.314,.201)],5);
    b.box(steel,...at(.089,.254,.201),.041,.035,.012);
    b.box(web,...at(.151,.081,.105),.049,.076,.038);
  }
  b.box(web,-.143,.331,.174,.086,.123,.043);
  b.box(steel,-.142,.341,.198,.062,.027,.007);
  b.box(cool,-.163,.374,.197,.014,.01,.008);
  b.tube(web,.006,[[-.167,.39,.18],[-.176,.527,.16]],5);
  for(let i=0;i<4;i++)b.box(cloth,-.142,.284+.009*i,.197,.061,.004,.004);
}
function trousers(b){
  for(const s of sides){
    const foot=[s*.189,.095,s*.153],knee=[s*.147,.458,.141+s*.068],hip=[s*.104,.864,0];
    b.tube(cloth,[.076,.087,.092,.103,.12,.119],[foot,[s*.176,.234,s*.128],
      [s*.148,.385,.12+s*.07],knee,[s*.117,.661,.084+s*.033],hip],9);
    b.tube(web,.098,[[s*.15,.409,.17+s*.076],[s*.147,.498,.174+s*.076]],8);
    b.tube(tape,.097,[[s*.176,.234,s*.128],[s*.167,.281,.037+s*.113]],10);
    b.box(cloth,s*.227,.665,.062+s*.044,.046,.173,.134);
    b.box(web,s*.241,.727,.069+s*.044,.034,.043,.146);
    b.turn(web,foot[0],0,foot[2],[[.012,.083,.149,.066],[.063,.081,.153,.067],
      [.103,.075,.129,.052],[.144,.071,.088,.013],[.191,.078,.075,.004]],9);
    b.turn(rubber,foot[0],0,foot[2],[[0,.084,.157,.067],[.042,.089,.157,.067]],9);
  }
}
function sleeve(b,upper){
  const rows=upper?[[-.077,.032],[-.044,.086],[.022,.103],[.122,.092],[.179,.086],[.229,.094],[.295,.081],[.343,.059]]
    :[[-.047,.041],[.003,.082],[.066,.085],[.151,.073],[.211,.068],[.26,.069],[.302,.051],[.31,.042]];
  b.turn(oil,0,0,0,rows,10);
  if(upper){
    b.turn(cloth,0,0,0,[[.078,.105],[.174,.097]],10);
    b.turn(tape,0,0,0,[[.102,.106],[.152,.102]],10);
    b.turn(oilShade,0,0,0,[[.187,.091],[.207,.094]],10);
  }else{
    b.turn(tape,0,0,0,[[.165,.078],[.214,.074]],10);
    b.turn(web,0,0,0,[[.238,.075],[.287,.069],[.328,.055]],10);
    b.turn(cloth,0,0,0,[[.249,.078],[.266,.078]],10);
  }
}
function glove(b,s){
  const palm=finish(0x384857,4);
  b.tube(palm,[.048,.063,.057],[[0,0,-.102],[0,0,-.045],[0,0,.012]],8,true);
  for(let j=0;j<4;j++){
    const y=.043-.027*j,d=.053-j*j*.0018;
    b.tube(web,[.017,.016,.014,.011],[[0,y,-.016],[s*.011,y,d],[-s*.014,y,d+.019],[-s*.033,y+.001,d+.012]],6,true);
    b.tube(cloth,.018,[[s*.007,y,.008],[s*.009,y,d-.004]],5);
  }
  b.tube(palm,[.029,.023,.017],[[-s*.018,.026,-.045],[-s*.064,.048,-.019],[-s*.066,.047,.01]],7,true);
  b.box(oil,s*.058,.009,-.029,.006,.049,.031);
}

// Optional follow point for the caller's reel, in metres from the waterline.
// Contact is held for 180 ms about the cut. The supporting hand then gathers
// the can to the jacket while the free hand punches the air twice.
export function ferryCatch(cheers){
  const inwards=ease(.76,1.125,cheers),settle=ease(1.12,1.47,cheers);
  return [-4.6+.502*inwards-.043*settle,2.55-.163*inwards+.083*settle,7-.125*inwards];
}
function deckhand(parent,mat){
  // Rigid pieces sharing one dynamic vertex buffer, with a two-link elbow
  // solve. No skeleton textures, mixer, per-limb draws or accumulating deltas.
  const b=new Loft(),pieces=[];
  function piece(model){
    const record={begin:b.xyz.length,m:new T.Matrix4()};model(b);record.end=b.xyz.length;
    pieces.push(record);return record.m;
  }
  const legs=piece(trousers),body=piece(jacket),head=piece(face);
  const arms=sides.map(s=>({s,upper:piece(q=>sleeve(q,true)),lower:piece(q=>sleeve(q,false)),palm:piece(q=>glove(q,s))}));
  const g=b.geometry(),pos=g.attributes.position,norm=g.attributes.normal;
  pos.setUsage(T.DynamicDrawUsage);norm.setUsage(T.DynamicDrawUsage);
  g.boundingSphere=new T.Sphere(new T.Vector3(-4,2.391,7),1.59);
  const mesh=new T.Mesh(g,mat);mesh.name='EMBERWING • port deckhand';mesh.receiveShadow=true;parent.add(mesh);
  const yAxis=new T.Vector3(0,1,0),dir=new T.Vector3(),q=new T.Quaternion(),angles=new T.Euler();
  const shoulder=new T.Vector3(),wrist=new T.Vector3(),elbow=new T.Vector3(),bend=new T.Vector3();
  function rotate(m,x,y,z){return m.makeRotationFromEuler(angles.set(x,y,z,'YXZ'))}
  function aim(m,a,b){dir.subVectors(b,a);const d=dir.length();dir.normalize();
    m.makeRotationFromQuaternion(q.setFromUnitVectors(yAxis,dir)).setPosition(a);
    m.elements[4]*=d/.314;m.elements[5]*=d/.314;m.elements[6]*=d/.314;
  }
  function skin(){
    for(const {begin,end,m} of pieces){
      const e=m.elements,p=pos.array,n=norm.array;
      for(let i=begin;i<end;i+=3){
        const x=b.xyz[i],y=b.xyz[i+1],z=b.xyz[i+2],u=b.normals[i],v=b.normals[i+1],w=b.normals[i+2];
        for(let k=0;k<3;k++){
          p[i+k]=e[k]*x+e[k+4]*y+e[k+8]*z+e[k+12];
          n[i+k]=e[k]*u+e[k+4]*v+e[k+8]*w;
        }
      }
    }
    pos.needsUpdate=norm.needsUpdate=true;
  }
  const yaw=-1.438,base=new T.Vector3(-3.813,1.361,6.899);
  rotate(legs,0,yaw,0).setPosition(base);
  function pose(t,c){
    const reach=ease(0,.58,c),pull=ease(.76,1.125,c),lift=ease(1.072,1.53,c),fall=ease(2.84,3.462,c);
    const cheer=lift-fall,pump=cheer*(1-cos((c-1.55)*8.6))*.5,breath=(1-reach)*sin(t*2.57);
    const lean=.37+.139*reach-.467*pull+.028*breath-.041*cheer;
    const tilt=.038*breath-.053*cheer,turn=yaw+.19*pull;
    rotate(body,lean,turn,tilt).setPosition(base.x,2.214+.026*pull+.009*breath,base.z);
    dir.set(0,.549,.026).applyMatrix4(body);
    rotate(head,.086-.16*cheer+.059*pull+.042*breath,turn+.054+.116*breath,-.069*cheer).setPosition(dir);
    const [x,y,z]=ferryCatch(c),wait=1-reach;
    for(const {s,upper,lower,palm} of arms){
      const up=s<0?cheer:0;
      shoulder.set(.205*s,.463,.012).applyMatrix4(body);
      const px=x+.098*wait-.035*breath+.02*pull+.043*up;
      const py=y+.052*breath+s*.035*wait-.018*pull+up*.786-.145*pump*(s<0?1:0);
      const pz=z+s*(.181+.12*wait-.009*pull)-.159*up;
      rotate(palm,-1.04*up,-Math.PI/2-s*.178*wait,-s*(.16+.21*wait)).setPosition(px,py,pz);
      wrist.set(0,0,-.088).applyMatrix4(palm);
      dir.subVectors(wrist,shoulder);const d=dir.length();dir.normalize();
      bend.set(.44+up,-1.16+.75*up,s*(.763+.629*up));
      bend.addScaledVector(dir,-dir.dot(bend)).normalize();
      elbow.lerpVectors(shoulder,wrist,.5).addScaledVector(bend,sqrt(max(.001,.315*.315-d*d*.25)));
      aim(upper,shoulder,elbow);aim(lower,elbow,wrist);
    }
    skin();
  }
  pose(0,-1);return {mesh,pose};
}

// Waterline, bow waves and twin jet plumes. A single tiled noise source,
// sampled in river coordinates so the moving hull cuts through the texture.
function chop(){
  const n=128,pixels=new Uint8Array(n*n),noise=new Float32Array(n*n);
  let seed=5792;
  for(let i=0;i<noise.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;noise[i]=seed/4294967296;
  }
  function tile(x,y,period){
    const u=x|0,v=y|0,at=(a,b)=>noise[(a%period)+(b%period)*n];
    const h=ease(0,1,x-u),k=ease(0,1,y-v);
    return lerp(lerp(at(u,v),at(u+1,v),h),lerp(at(u,v+1),at(u+1,v+1),h),k);
  }
  for(let i=0;i<n*n;i++){
    const x=i%n,y=(i/n)|0;
    const a=.421*tile(x/8,y/8,16)+.314*tile(x/4,y/4,32)+.188*tile(x/2,y/2,64)+.077*noise[i];
    pixels[i]=255*sat(.5+(a-.5)*1.81);
  }
  const tex=new T.DataTexture(pixels,n,n,T.RedFormat);tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}
function ripples(root,u){
  const p=[],streams=[],index=[];
  function grid(m,n,point){
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const k=p.length/3, [x,z,offset,age,track]=point(i/n,j/m);
      p.push(x,.033,z);streams.push(offset,age,track);
      if(i&&j)index.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
    }
  }
  for(const s of sides){
    for(const dir of sides)grid(32,6,(a,t)=>{
      const z=lerp(-16.165,16.042,t);let i=1;
      while(i<stations.length-1 && z>stations[i][0])i++;
      const start=stations[i-1],end=stations[i],w=lerp(start[1],end[1],sat((z-start[0])/(end[0]-start[0])));
      const d=lerp(-.427,dir===1?4.09:1.935,a*a);
      return [s*(3.222+dir*(w*.883+d)),z,d,t,dir];
    });
    grid(22,6,(a,t)=>[s*(3.222+(2*a-1)*(.963+t*4.822)+1.626*t),15.419+t*49,2*a-1,t,2]);
    grid(32,4,(a,t)=>[s*(3.4+1.474*ease(0,.174,t)+14*t*t+(2*a-1)*(.346+2.179*t)),-15.726+77*t,2*a-1,t,3]);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('stream',new T.Float32BufferAttribute(streams,3));g.setIndex(index);
  const mat=new T.ShaderMaterial({uniforms:{...u,noiseF:u.grainF},transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
    vertexShader:`uniform float clockF,thrust;attribute vec3 stream;varying vec3 band;varying vec2 waterUV;varying float station;
      void main(){vec3 p=position;station=p.z;band=stream;
        if(stream.z>1.5 && stream.z<2.5){p.z=15.419+(p.z-15.419)*(.041+.959*thrust);}
        waterUV=(modelMatrix*vec4(p,1.)).xz;
        float swell=.42+.23*sin(p.z*5.2+clockF*3.)+.25*cos(p.z*2.-clockF*4.);
        float peak=stream.z<1.5?exp(-abs(stream.x-.19)*3.):1.-abs(stream.x);
        p.y+=peak*swell*(.022+thrust*(.187-.09*stream.y));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`uniform sampler2D noiseF;uniform float clockF,thrust,dusk;
      varying vec3 band;varying vec2 waterUV;varying float station;
      void main(){
        float t=clockF;float age=band.y;float z=station;
        vec2 q=waterUV*vec2(.23,.13)+t*vec2(.039,-.108);
        float a=texture2D(noiseF,q).r;
        float b=texture2D(noiseF,q.yx*2.76+vec2(.019,-.199)*t+a*.079).r;
        float c=texture2D(noiseF,q*5.41-vec2(.03,-.291)*t-b*.039).r;
        float foam=.445*a+.343*b+.212*c;
        float alpha=0.,froth=0.;vec3 col=vec3(.001,.006,.011);
        if(band.z<1.5){
          float d=band.x+(a-.49)*.5+(b-.5)*.166;
          float end=smoothstep(.0,.027,age)*(1.-smoothstep(.971,1.,age));
          float edge=abs(d-.035-.131*thrust);
          float curl=1.-smoothstep(.026,.26+.67*thrust,edge);
          float wake=1.-smoothstep(.017,.107+.33*thrust,abs(edge-.412-.232*thrust));
          froth=(curl+.36*wake)*(.41+.86*thrust)*smoothstep(.31,.64,foam+.12*curl)*end;
          alpha=.69*(1.-smoothstep(-.12,.86,d))*end;
          float lamp=1.-smoothstep(.05,.98,abs(mod(z-1.09+.68*a,2.4)-1.2));
          float outside=step(0.,band.z);
          float light=outside*dusk*end*exp(-max(.0,d)*.72)*smoothstep(.48,.757,.43*a+.37*b+.2*c);
          vec3 strip=vec3(.009,.453,.92)*(.53+.24*lamp);
          strip+=vec3(1.34,.48,.053)*lamp*smoothstep(-11.,-7.,z)*(1.-smoothstep(10.,15.,z));
          col+=strip*light*1.93;alpha=max(alpha,light*.9);
        }else{
          float jet=1.-step(2.5,band.z);
          float d=abs(band.x+(a-.5)*.652+(c-.5)*.28);
          float core=1.-smoothstep(.02,.94,d);
          float crest=1.-smoothstep(.05,.31,abs(d-.68));
          float mask=1.-smoothstep(.036,1.,age);
          froth=(core+.26*crest)*smoothstep(.284,.662,foam+.153*core)*mask;
          froth*=mix(thrust*smoothstep(0.,.059,age),.13+1.26*thrust,jet);
        }
        vec3 white=mix(vec3(.342,.62,.723),vec3(1.067,1.128,1.11),smoothstep(.29,.65,foam));
        white*=mix(vec3(1.),vec3(.176,.309,.466),dusk);
        col=mix(col,white,clamp(froth*2.2,0.,1.));
        gl_FragColor=vec4(col,clamp(max(alpha,froth),0.,.97));
      }`});
  const mesh=new T.Mesh(g,mat);mesh.name='Wave trains • twin jets';mesh.renderOrder=3;root.add(mesh);return mesh;
}

// A single depth-tested billboard batch, kept small for the HDR lens. No
// point lights and no use of the session's postprocessing or reflection targets.
function lamps(root,u){
  const xyz=[],tint=[],uv=[],index=[];
  function add(x,y,z,colour,width){const i=xyz.length/3,c=new T.Color(colour).toArray();
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){xyz.push(x,y,z);tint.push(...c);uv.push(a,b,width)}
    index.push(i,i+1,i+2,i,i+2,i+3);
  }
  function finish(){
    const g=new T.BufferGeometry();g.setIndex(index);
    for(const [k,v] of [['position',xyz],['tint',tint],['sizeF',uv]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));
    const mat=new T.ShaderMaterial({uniforms:u,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
      vertexShader:`attribute vec3 tint,sizeF;varying vec2 v;varying vec3 hue;
        void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=sizeF.xy;hue=tint;
          p.xy+=v*sizeF.z*vec2(.77,.468)*clamp(-p.z*.031,1.,2.28);p.z+=.058;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`varying vec2 v;varying vec3 hue;uniform float dusk;
        void main(){float d=length(v*vec2(1.61,1.));
          float halo=exp(-d*5.8)*.45+exp(-d*18.)*1.19;
          float flare=exp(-abs(v.y)*79.)*pow(max(0.,1.-abs(v.x)),3.)*.45;
          gl_FragColor=vec4(hue*(halo+flare),.051+.786*dusk);}`});
    const mesh=new T.Mesh(g,mat);mesh.name='Running lights • lens scatter';mesh.renderOrder=7;root.add(mesh);return mesh;
  }
  return {add,finish};
}

// Partition the same index buffer once. Shadows only need the broad plates;
// the broken, half-resolution river image also needs the bright lettering,
// windows and running lights. Skip subpixel hardware in both auxiliary passes.
function passRanges(mesh,mirror,character=false){
  const g=mesh.geometry,idx=g.index.array,{position,grade}=g.attributes;
  const broad=[],lit=[],fine=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<idx.length;i+=3){
    a.fromBufferAttribute(position,idx[i]);b.fromBufferAttribute(position,idx[i+1]);c.fromBufferAttribute(position,idx[i+2]);
    const area=.5*b.sub(a).cross(c.sub(a)).length();
    const group=area>(character?.0036:.31)?broad:
      (area>(character?.0022:.132)||grade.getX(idx[i])>10 && area>(character?.001:.004))?lit:fine;
    group.push(idx[i],idx[i+1],idx[i+2]);
  }
  idx.set(broad);idx.set(lit,broad.length);idx.set(fine,broad.length+lit.length);
  const shadowCount=broad.length,mirrorCount=shadowCount+lit.length;
  mesh.onBeforeShadow=()=>g.setDrawRange(0,shadowCount);
  mesh.onBeforeRender=()=>g.setDrawRange(0,mirror.value?mirrorCount:idx.length);
  mesh.onAfterRender=mesh.onAfterShadow=()=>g.setDrawRange(0,idx.length);
}

export function buildFerry(scene,ctx,data){
  const root=new T.Group(),dry=new T.Group();root.add(dry);
  root.name='EMBERWING • The Last Boat';root.visible=false;
  const u={dusk:{value:0},clockF:{value:0},thrust:{value:0},grainF:{value:chop()},reflected:ctx?.u?.mirror??{value:0}};
  const trim=enamel(u),light=lamps(dry,u),b=new Loft(),panes=new Loft();
  hull(b,light.add);saloon(b,panes,light.add);bridge(b,light.add);
  const solid=new T.Mesh(b.geometry(),trim);solid.name='EMBERWING • hull and saloon';solid.receiveShadow=true;dry.add(solid);
  dry.add(glazing(u,panes));
  const crew=deckhand(dry,trim),glow=light.finish(),wake=ripples(root,u);
  passRanges(solid,u.reflected);passRanges(crew.mesh,u.reflected,true);
  wake.onBeforeRender=()=>wake.geometry.setDrawRange(0,u.reflected.value?0:wake.geometry.index.count);
  wake.onAfterRender=()=>wake.geometry.setDrawRange(0,wake.geometry.index.count);
  scene.add(root);
  return function update({time=0,camera,night=0,delivery}={}){
    root.visible=!!delivery && delivery.visible!==false;
    if(!root.visible)return;
    const {x,z,speed=0,cheers=-1}=delivery;
    root.position.set(x,WATER,z);
    const eye=camera?.position,d=eye?hypot(eye.x-x,eye.y-WATER,eye.z-z):0;
    const power=sat(abs(speed)/12);
    u.dusk.value=sat(night);u.clockF.value=time;u.thrust.value=power;
    // Settle the boat for the handoff, then let her rise onto her bows again.
    const motion=1-ease(0,.56,cheers)+ease(2.06,3.12,cheers);
    dry.position.y=motion*(.024*sin(time*1.612)+.035*power);
    dry.rotation.set(motion*(.0024*cos(time*1.7)+.006*power),0,.0057*motion*sin(time*1.91));
    solid.castShadow=d<145;crew.mesh.visible=d<118;crew.mesh.castShadow=d<72;
    if(crew.mesh.visible)crew.pose(time,cheers);
    glow.visible=d<346;wake.visible=d<325;
  };
}
