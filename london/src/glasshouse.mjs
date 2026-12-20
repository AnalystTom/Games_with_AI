// Hyde Park, 1851. This is the 77 x 17 bay building, not the rebuilt palace.
// Sections, roof drainage, tracery, construction & Jones's colouring: Berlyn and
// Fowler, The Crystal Palace (1851), pp.34-60, 84-86; especially plates 37-39,
// 48, 55 and 58. The three horizontal datums follow Britannica, 8th edition.
import * as T from 'three';

const ft=.3048, B=24*ft, D=B/3, R=1.5*B, E=2.5*B, L=38.5*B, Z=8.5*B;
const H=44*ft, N=64*ft, S=72*ft, PI=Math.PI, {cos,sin,abs}=Math;
const blue=0x457b9a, deep=0x214761, shade=0x345872, zinc=0x86a6b0,
      ivory=0xfff2d3, white=0xe8e7d6, pale=0xb9d1d2, gilt=0xe7ac4e, gold=0xffd481,
      red=0xb13d2d, carmine=0x852e2a, oak=0x935839, dark=0x563329;
const palette=new Map();
function pigment(c){
  if(Array.isArray(c))return c;
  if(!palette.has(c))palette.set(c,new T.Color(c).toArray().map(v=>Math.round(v*255)));
  return palette.get(c);
}
const tint=(c,k)=>pigment(c).map(v=>Math.min(255,Math.round(v*k)));
const plus=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]];
const unit=a=>{const r=1/(Math.hypot(...a)||1);return [a[0]*r,a[1]*r,a[2]*r]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const Y=[0,1,0],W=[0,0,1];

// Mesh the webs separately from the flanges. The distant flats need only
// one double-sided sheet. Use local (run, height, offset) for either axis.
class Mill {
  constructor(){this.p=[];this.c=[];this.n=[];this.i=[];this.uv=[];this.side=false}
  face(a,b,c,d,col,uv){
    const m=this.p.length/3, rgb=pigment(col), s=this.side;
    const h=unit(cross(plus(b,a,-1),plus(d,a,-1)));
    const x=Math.round(127*(s?-h[2]:h[0])),y=Math.round(127*(s?-h[1]:h[1])),z=Math.round(127*(s?-h[0]:h[2]));
    for(const v of [a,b,c,d]){
      this.p.push(v[s?2:0],v[1],v[s?0:2]);this.n.push(x,y,z);this.c.push(rgb[0],rgb[1],rgb[2]);
    }
    if(uv)this.uv.push(...uv);
    this.i.push(m,m+1,m+2,m,m+2,m+3);
  }
  rect(x,y,z,w,h,col,uv){this.face([x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],col,uv)}
  deck(x,y,z,w,d,col){this.face([x,y,z],[x,y,z+d],[x+w,y,z+d],[x+w,y,z],col)}
  strip(a,b,v,t,col){this.face(plus(a,v,-t*.5),plus(b,v,-t*.5),plus(b,v,t*.5),plus(a,v,t*.5),col)}
  bar(a,b,h,d,col,soffit=col,axis=W){
    const v=unit(cross(axis,plus(b,a,-1))),u=unit(cross(plus(b,a,-1),v));
    if(!d){this.strip(a,b,v,h,col);return}
    const p=plus(a,u,-d/2),q=plus(b,u,-d/2),r=plus(a,u,d/2),s=plus(b,u,d/2);
    this.strip(p,q,v,h,col);this.strip(r,s,v,h,col);
    this.strip(plus(a,v,-h/2),plus(b,v,-h/2),u,d,soffit);
    this.strip(plus(a,v,h/2),plus(b,v,h/2),u,d,col);
  }
  rail(x,y,z,w,h,d,col,soffit){this.bar([x,y,z],[x+w,y,z],h,d,col,soffit)}
  stem(x,y,z,h,w,col,d=w){this.bar([x,y,z],[x,y+h,z],w,d,col)}
  turn(x,y,z,profile,n=8){
    for(let j=0;j<n;j++){
      const a=(j+.5)*2*PI/n,b=a+2*PI/n;
      const point=([v,r],t)=>[x+cos(t)*r,y+v,z+sin(t)*r];
      let p=point(profile[0],a),q=point(profile[0],b);
      for(let k=1;k<profile.length;k++){
        const r=point(profile[k],a),s=point(profile[k],b);
        this.face(p,q,s,r,profile[k][2]);p=r;q=s;
      }
    }
  }
  mount(root,name,material,cast=true,receive=true){
    if(!this.p.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true));
    g.setAttribute('normal',new T.Int8BufferAttribute(this.n,3,true));
    if(this.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.setIndex(this.i);g.computeBoundingSphere();
    const m=new T.Mesh(g,material);m.name=name;m.castShadow=cast;m.receiveShadow=receive;root.add(m);
    this.p=this.c=this.n=this.i=this.uv=null;
    return m;
  }
}
const uvBox=(a,b,c,d)=>[a,b,c,b,c,d,a,d];

// One original cut-work sheet for the inches of detail between the real,
// shadow-casting members. All glazing behind these openings is separate.
function foundry(){
  const sheet=document.createElement('canvas');sheet.width=sheet.height=1536;
  const g=sheet.getContext('2d');
  const chalk='#f6f1db',steel='#648399',navy='#20465f',light='#cce1da',ochre='#edb453',wine='#8e3326';
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const stroke=(colour,w)=>{g.lineWidth=w;g.strokeStyle=colour;g.stroke()};
  const curve=(x,y,r,a,b,c,w)=>{g.beginPath();g.arc(x,y,r,a,b);stroke(c,w)};
  const spangle=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,2*PI);g.fillStyle=c;g.fill()};
  const line=(x,y,u,v,c,w)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);stroke(c,w)};
  const frame=(x,y,w,h,c,d)=>{g.beginPath();g.rect(x,y,w,h);stroke(c,d)};
  // One eight-foot light, semicircular head and the eye in the louvre box.
  g.save();g.translate(8,8);
  for(let j=1;j<6;j++){
    const x=400*j/6;
    fill(x-4,155,8,835,steel);fill(x-3,155,4,835,chalk);
  }
  for(const y of [397,606,813,988]){fill(0,y,400,8,steel);fill(0,y,400,4,light)}
  for(const x of [0,382]){fill(x,0,18,1000,steel);fill(x+2,0,9,1000,chalk)}
  for(const x of [12,388]){fill(x-12,322,24,18,navy);fill(x-12,323,24,6,ochre);fill(x-12,333,24,3,chalk)}
  curve(200,340,187,PI,2*PI,navy,26);curve(200,340,186,PI,2*PI,chalk,16);
  curve(200,340,194,PI,2*PI,ochre,4);
  for(const x of [64,336]){
    curve(x,197,30,0,2*PI,steel,12);curve(x,197,30,0,2*PI,chalk,6);spangle(x,197,11,ochre);
  }
  for(let i=0;i<6;i++){fill(0,9+i*22,400,15,steel);fill(0,9+i*22,400,6,light)}
  frame(200-185,6,370,132,navy,14);frame(16,6,368,132,chalk,8);
  curve(200,73,63,0,2*PI,navy,21);curve(200,73,64,0,2*PI,chalk,12);curve(200,73,56,0,2*PI,ochre,4);
  fill(0,139,400,14,navy);fill(0,137,400,7,chalk);fill(0,146,400,3,ochre);g.restore();
  // Boarding below the gallery line, joint cover fillets and pivoted blades.
  g.save();g.translate(424,8);fill(0,0,400,1000,'#acc0bf');
  for(let i=0;i<10;i++){
    fill(i*40,0,40,800,['#a4b8b5','#aebeb9','#a8bcba'][i%3]);fill(i*40,0,4,800,steel);fill(i*40+4,0,3,800,light);
  }
  fill(0,770,400,230,navy);
  for(let j=0;j<7;j++){fill(0,776+j*25,400,17,steel);fill(0,776+j*25,400,7,light)}
  frame(10,768,380,188,chalk,12);fill(0,959,400,30,steel);fill(0,960,400,5,ochre);g.restore();
  // Gallery diamond net. Two opposed curling tendrils grow from each knot.
  g.save();g.translate(844,8);g.lineCap='round';
  for(let j=0;j<5;j++){
    const x=j*134;
    for(const i of [0,1]){
      const y=i*123+2;
      for(const s of [0,1]){
        const u=x+s*134,v=x+(1-s)*134;
        line(u,y,v,y+123,navy,9);line(u,y-1,v,y+122,'#70959d',3);
      }
      spangle(x+67,y+61,12,navy);spangle(x+67,y+61,8,ochre);spangle(x+65,y+59,4,chalk);
      for(const s of [-1,1]){
        g.beginPath();g.moveTo(x+67,y+55);g.bezierCurveTo(x+123*s+67,y-30,x+67,y-6,x+67,y+40);stroke(navy,4);
        curve(x+67+s*15,y+34,11,s<0?0:PI,s<0?1.64*PI:2.64*PI,navy,4);
      }
    }
    for(const y of [2,124,247]){spangle(x,y,11,navy);spangle(x,y,6,ochre)}
  }
  fill(0,0,670,6,navy);fill(0,244,670,6,navy);g.restore();
  // Cresting ornament: alternating pierced trefoils above the cornice.
  g.save();g.translate(844,280);
  for(let i=0;i<7;i++){
    const x=48+i*96;for(const [y,w,c] of [[0,15,steel],[-2,8,chalk]]){
      line(x,122,x,14+y,c,w);curve(x,39+y,18,0,2*PI,c,w);
      for(const d of [-1,1])curve(x+21*d,76+y,17,0,2*PI,c,w);
    }spangle(x,14,8,ochre);
  }fill(0,110,672,13,light);g.restore();
  // The principal Union at the crown. Counterchanged saltire, then St George.
  g.save();g.translate(850,430);fill(0,0,640,320,'#18365e');g.beginPath();g.rect(0,0,640,320);g.clip();
  for(const [x,y] of [[0,0],[0,320],[640,0],[640,320]])line(x,y,320,160,chalk,64);
  for(const [x,y] of [[0,0],[0,320],[640,0],[640,320]])line(x,y+(x? -12:12),320,160+(x? -12:12),'#b22430',22);
  fill(0,106,640,108,chalk);fill(266,0,108,320,chalk);fill(0,128,640,64,'#b22430');fill(288,0,64,320,'#b22430');g.restore();
  // Recessed sign, small enough to belong to the entrance joinery.
  g.save();g.translate(8,1038);fill(0,0,1510,140,navy);frame(6,6,1498,128,ochre,8);frame(18,18,1474,104,wine,4);
  g.font='bold 72px Georgia, serif';g.textAlign='center';g.fillStyle=chalk;g.fillText('T H E   G R E A T   E X H I B I T I O N',755,94,1310);
  for(const x of [62,1448]){spangle(x,70,21,ochre);spangle(x,70,13,wine);spangle(x,70,7,chalk)}g.restore();
  // Smaller tricolours strung along the cornices, and a pierced corner casting.
  for(const [i,cols] of [['#204471',chalk,'#ae2533'],['#223448','#edbf51','#c23932'],['#236952',chalk,'#c0393d']].entries()){
    for(let a=0;a<3;a++)fill(850+a*214,786+i*80,214,66,cols[a]);
  }
  g.save();g.translate(12,1200);
  for(const [th,c] of [[18,navy],[11,light],[5,ochre]]){
    g.beginPath();g.moveTo(14,308);g.lineTo(14,14);g.lineTo(308,14);g.bezierCurveTo(233,80,72,215,14,308);stroke(c,th);
    curve(81,81,61,0,2*PI,c,th);
    for(let i=0;i<4;i++){
      g.translate(81,81);g.rotate(PI*.5);g.translate(-81,-81);
      g.beginPath();g.moveTo(81,81);g.bezierCurveTo(15,51,84,-11,81,81);stroke(c,th*.67);
    }
  }
  for(const [x,y,r] of [[81,81,16],[46,174,23],[174,46,23],[18,18,12]]){
    spangle(x,y,r,navy);spangle(x,y,r*.71,ochre);spangle(x-1,y-3,r*.32,chalk);
  }g.restore();
  // Gilt, enamel and laurel entrance escutcheon.
  g.save();g.translate(541,1360);
  for(let j=0;j<18;j++){
    g.rotate(PI/9);g.beginPath();g.ellipse(0,117,17,33,.57,0,2*PI);g.fillStyle=ochre;g.fill();stroke(wine,2);
  }
  spangle(0,0,110,navy);curve(0,0,99,0,PI*2,ochre,5);curve(0,0,92,0,PI*2,wine,4);
  g.fillStyle=chalk;g.textAlign='center';g.font='italic 114px Georgia, serif';g.fillText('V',-20,33);g.fillStyle=ochre;g.fillText('R',19,58);
  for(const y of [-75,76])spangle(0,y,7,ochre);g.restore();
  const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
const print=(x,y,w,h)=>uvBox((x+1)/1536,1-(y+h-1)/1536,(x+w-1)/1536,1-(y+1)/1536);
const sash=print(8,8,400,1000),boards=print(424,8,400,1000),net=print(844,8,670,250),
      crest=print(844,280,672,123),legend=print(8,1038,1510,140);

function crownGlass(ctx){
  // Unbacked hand-made sheet glass. Ridges change the actual normal. The
  // smaller sash lines are coverage-filtered, not an opaque sky replacement.
  return new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    uniforms:{sun:ctx.u.sun,airColour:ctx.u.airColour,clouds:ctx.u.clouds,shower:ctx.u.shower},
    vertexShader:`varying vec3 point,norm; varying vec2 pane;
      void main(){point=(modelMatrix*vec4(position,1.)).xyz;norm=mat3(modelMatrix)*normal;pane=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`,
    fragmentShader:`uniform vec3 sun,airColour; uniform float shower; uniform sampler2D clouds;
      varying vec3 point,norm; varying vec2 pane;
      float hash(vec2 p){vec3 h=fract(p.xyx*vec3(.103,.109,.097));h+=dot(h,h.yzx+31.);return fract((h.x+h.y)*h.z);}
      void main(){
        vec3 eye=cameraPosition-point;float dist=length(eye);eye/=dist;
        vec2 cell=floor(pane);vec2 w=max(fwidth(pane),.0001);vec2 e=abs(fract(pane+.5)-.5);
        vec2 bars=(1.-smoothstep(vec2(0.),w*1.04,e-vec2(.034,.015)+w*.48))*min(vec2(1.),vec2(.095,.043)/w);
        float fine=1.-smoothstep(.20,1.15,max(w.x,w.y));
        float old=hash(cell)-.5;
        vec3 n=normalize(norm+fine*(.058*vec3(old,hash(cell+1.)-.5,hash(cell.yx+3.)-.5)
            +.012*sin(point*vec3(3.7,6.5,5.3)+point.yzx*2.91)));
        vec3 ray=reflect(-eye,n);float facing=abs(dot(eye,n));float glint=max(0.,dot(ray,sun));
        float fres=pow(1.-min(1.,facing),3.6);float outside=smoothstep(-.1,.32,ray.y);
        vec3 reflection=mix(vec3(.215,.442,.507),vec3(.36,.65,.91),outside);
        float front=smoothstep(61.96,62.74,cameraPosition.z)*step(62.,point.z);
        if(front>.0){
          vec2 tc=vec2(.53+ray.x*.38,.51+max(.0,ray.y)*.363);
          vec3 light=textureLod(clouds,tc,1.7).rgb;
          vec3 field=mix(vec3(.031,.085,.091),light*vec3(.47,.79,.98),smoothstep(-.03,.47,ray.y));
          float horizon=.114+.056*cos(ray.x*15.)+.028*sin(ray.x*31.)+.012*sin(ray.x*77.);
          float grove=1.-smoothstep(horizon-.04,horizon+.033,ray.y);
          field=mix(field,vec3(.045,.108,.083),grove*.7);
          reflection=mix(reflection,field,front);
        }
        reflection+=vec3(.24,.22,.17)*(1.-smoothstep(.05,.47,abs(ray.y)))*(1.-.7*front);
        float scatter=pow(max(0.,dot(-eye,sun)),15.);
        reflection+=vec3(1.,.86,.57)*(pow(glint,36.)*.94+pow(glint,658.)*12.+scatter*(.79+old*.71))*(1.-shower);
        float haze=smoothstep(60.,183.,dist);
        float seam=max(bars.x,bars.y)*.87;
        float a=.205+.332*front+.29*fres+old*fine*.177;
        vec3 col=mix(reflection*(1.+old*fine*.61),vec3(.105,.166,.204),seam);
        gl_FragColor=vec4(mix(col,airColour,haze*.92),mix(a,.90,seam)*(1.-.19*haze));
      }`});
}

function flooring(){
  const m=new T.MeshStandardMaterial({color:0xbda17b,roughness:.64,side:T.DoubleSide});
  m.customProgramCacheKey=()=> 'tongued-boards-1851';
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 deal;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      deal=position.xz;`);
    s.fragmentShader=`varying vec2 deal;
      float knot(vec2 p){vec3 a=fract(p.xyx*.1071);a+=dot(a,a.yzx+21.57);return fract((a.x+a.y)*a.z);}
    `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 a=abs(deal.x)>18.288?deal:deal.yx;
      a/=vec2(3.6576,.18288);a.x+=floor(a.y)*.471;
      float k=knot(floor(a));vec2 uvb=fract(a);vec2 df=fwidth(a);
      vec2 dist=min(uvb,1.-uvb);vec2 seam=1.-smoothstep(vec2(.0002,.003),df+vec2(.0008,.017),dist);
      float ae=(uvb.y-.5)*6.+k*5.;float curl=cos(a.x*4.+ae*.8)+cos(a.x*1.72-k*7.);
      float ray=sin(ae*6.+curl*1.7)+.57*cos(ae*15.+curl*1.8)+.26*sin(ae*49.+curl*4.);
      float rim=min(abs(deal.x),abs(deal.y))-10.9728;
      diffuseColor.rgb*=(.86+.28*k+ray*.068*(1.-smoothstep(.05,.29,df.y)))*
        (1.-.52*max(seam.x,seam.y)*(1.-smoothstep(.08,.58,df.y)))*(.61+.39*smoothstep(.0,.55,rim));`);
  };
  return m;
}

// Three-foot trusses with eight-foot panels. The four at the lead flats
// are doubled in depth and carry the inner sockets of the timber vault.
function truss(b,x,y,z,n,detail=1,double=false,camber=false){
  const h=double?1.83:.915, th=double?.168:.111;
  const base=i=>y-h+(camber?.247*4*i*(n-i)/(n*n):0);
  const point=(i,t,f=0)=>[x+i*D,base(i)+t*h,z+f];
  const chord=(i,j,t,c)=>{
    b.bar(point(i,t),point(j,t),th,detail?.167:0,c,red);
    if(detail>1){
      b.bar(point(i,t,-.088),point(j,t,-.088),.027,0,gold);
      b.bar(point(i,t,.088),point(j,t,.088),.027,0,gold);
    }
  };
  for(let i=0;i<n;i++){
    if(camber||!i){const j=camber?i+1:n;chord(i,j,0,detail?blue:shade);chord(i,j,1,detail?pale:zinc)}
    if(i||double)b.stem(x+i*D,base(i),z,h,double&&i%3===0?.147:.067,detail?ivory:pale,detail>1?.107:0);
    const web=(a,j,c,k)=>{
      b.bar(a,j,double?.093:.072,detail>1?.059:0,c,k);
      if(detail===1)b.strip(a,j,W,.055,blue);
    };
    for(let j=0;j<(double?2:1);j++){
      const a=j*.5,t=double?a+.5:1;
      web(point(i,a,.021),point(i+1,t,.021),detail?pale:zinc,red);
      web(point(i,t,-.021),point(i+1,a,-.021),detail?white:zinc,blue);
    }
    if(detail>1){
      const u=x+(i+.5)*D,v=.5*(base(i)+base(i+1)+h);
      for(const s of [-1,1])b.rect(u-.062,v-.062,z+s*.063,.124,.124,gilt);
    }
  }
}

function column(b,x,z,top,quality,cut=false){
  // Four flats on the round tube. A gilt raised edge against the hollow
  // Prussian-blue face reads as fine vertical fluting from the gallery.
  const shaft=(y,end)=>{
    if(quality===0){b.stem(x,y,z,end-y,.206,blue);return}
    const r=.109;
    for(let i=0;i<4;i++){
      const p=i*PI/2,off=(a,h,rad=r)=>[x+cos(a)*rad,h,z+sin(a)*rad];
      const flat=(a,c,col,rad)=>b.face(off(a,y,rad),off(c,y,rad),off(c,end,rad),off(a,end,rad),col);
      flat(p-.47,p+.47,blue,r);
      if(quality>1){
        flat(p-.195,p+.195,deep,r*.942);
        flat(p+.47,p+.675,ivory,r);flat(p+.675,p+.896,gold,r);flat(p+.896,p+PI/2-.47,gilt,r);
      }else flat(p+.47,p+PI/2-.47,gilt,r);
    }
  };
  if(cut){shaft(0,B-.09);shaft(B+3.62,top)}else shaft(0,top);
  if(!quality)return;
  if(quality>1){
    b.turn(x,0,z,[[0,.254],[.102,.254,deep],[.128,.207,gilt],[.348,.177,blue],[.366,.19,ivory],[.433,.121,gilt]]);
    if(!cut){
      b.turn(x,B,z,[[0,.197],[.095,.197,deep],[.145,.163,gold],[.309,.125,zinc],[.342,.144,gilt],[.36,.11,red]]);
      b.turn(x,B+1,z,[[-.122,.105],[-.096,.127,gilt],[-.068,.124,ivory],[.059,.122,blue],[.091,.155,gilt],[.124,.105,gold]]);
    }
  }
  for(const y of [B-.21,H,N])if(y<=top+.01){
    const cap=y-.939;
    b.turn(x,cap,z,quality>1?
      [[-.235,.114],[-.194,.139,gilt],[-.116,.139,red],[-.03,.207,ivory],[.009,.21,gold],[.105,.198,deep],[.143,.112,zinc]]:
      [[-.114,.115],[0,.181,gilt],[.093,.159,deep],[.126,.106,pale]],quality>1?8:6);
    b.stem(x,cap+.071,z,.872,.254,blue);
    b.stem(x,cap+.838,z,.107,.343,gilt);
  }
  if(top===S)b.turn(x,S,z,[[-.31,.115],[-.219,.186,gilt],[.118,.186,deep],[.198,.136,red]]);
}

function balcony(k,x,end,z,detail,cuts=[]){
  const {iron:b,print:g}=k;
  const segment=(a,u)=>{
    const w=u-a;if(w<.01)return;
    const n=Math.max(1,Math.round(w/D));
    for(let i=0;i<n;i++){
      const p=a+i*w/n;
      g.rect(p,B+.085,z,w/n,.884,0xffffff,net);
      if(detail){
        const f=p+.052;
        b.stem(f,B,z,1.03,.062,deep);
        b.stem(f,B+.055,z,.104,.096,gilt);
        b.stem(f,B+.858,z,.07,.093,gold);
        b.deck(f-.0465,B+.928,z-.0465,.093,.093,gilt);
      }
    }
    if(detail){
      b.stem(u-.036,B,z,1.022,.063,deep);
      b.rail(a,B+.088,z,w,.061,.085,blue);
      b.rail(a,B+.967,z,w,.056,.084,gilt);
      b.rail(a,B+1.016,z,w,.053,.113,dark);
      for(const s of [-1,1]){
        const p=[a,B+1.0425,z+s*.0565],q=[a,B+1.073,z+s*.029];
        b.face(p,plus(p,[w,0,0]),plus(q,[w,0,0]),q,0x7f4226);
      }
      b.deck(a,B+1.073,z-.029,w,.058,oak);
      for(const f of [a+.065,u-.065])b.turn(f,B+1.061,z,[[0,.041],[.04,.065,gilt],[.086,.039,gold],[.102,.008,gilt]],6);
    }else b.rail(a,B+1.004,z,w,.102,.069,oak);
  };
  let a=x;
  for(const [l,r] of cuts){if(l>=end||r<=x)continue;segment(a,l);a=Math.max(a,r)}
  segment(a,end);
}
function transfer(b,z,opening){
  // The regular grid would have put an iron column right through each
  // stair landing. Carry its upper part on a header with two end shoes.
  const [l,r]=opening,y=B+3.6;
  for(const u of [l-.096,r+.096]){
    b.stem(u,B,z,H-B-.891,.165,blue);
    b.stem(u,B+.047,z,.19,.184,gilt);
    b.stem(u,B+.24,z,.049,.19,ivory);
    b.stem(u,B+.921,z,.192,.192,deep,.198);
    b.stem(u,B+1.11,z,.062,.192,gold,.202);
    b.deck(u-.096,B+1.172,z-.101,.192,.202,gilt);
    for(const s of [-1,1])b.stem(u,B+1.17,z+s*.086,2.233,.033,ivory,0);
    b.stem(u,y-.19,z,.191,.19,ivory);
    b.stem(u,H-1.071,z,.164,.223,gilt);
    b.bar([u,y-.8,z],[u+(u<l?.78:-.78),y,z],.094,.1,gilt);
  }
  b.rail(l-.18,y,z,r-l+.36,.162,.244,blue,red);b.rail(l-.2,y+.101,z,r-l+.4,.043,.267,gilt);
}
const naveCut=[-57.95,-54.35],crossCut=[17.25,20.85];
function gallery(k,start,stop,z,detail,cut){
  const s=Math.sign(z),b=k.iron;
  const a=start>0?Math.max(start,E):start,u=stop<0?Math.min(stop,-E):stop;
  const p=b.side?a:start,q=b.side?u:stop;
  k.wood.deck(p,B,z,q-p,s*B,white);
  b.deck(p,B-.18,z,q-p,s*B,dark);
  for(const face of [z,z+s*B]){
    const f=face===z?start:a,t=face===z?stop:u;
    b.rail(f,B-.11,face,t-f,.202,.165,oak);
    b.rail(f,B-.053,face,t-f,.04,.187,gilt);
    balcony(k,f,t,face,detail&&face===z,cut&&face===z?[cut]:[]);
  }
  if(cut)transfer(b,z,cut);
}

// A few lengths of festooned silk along the gallery beams. The strong
// folds converge at the pins and fall away to a heavy braid at the hem.
function festoon(k,x,z,w,damask){
  const b=k.iron,c=k.silk,t=Math.sign(z),n=20;
  const cloth=(u,v)=>{
    const hang=4*u*(1-u),wave=sin(PI*(u*12+.46*v));
    return [x+w*u,H-.9-hang*(.28+.725*v)-v*.174+.037*wave,z-t*(.172+.21*hang+.086*wave+.053*cos(v*15))];
  };
  for(let i=0;i<n;i++){
    const a=i/n,r=(i+1)/n;
    for(let j=0;j<4;j++){
      const l=j*.25,h=l+.25;
      c.face(cloth(a,l),cloth(r,l),cloth(r,h),cloth(a,h),tint(damask,[1,.69,.91,.79][j]*(.94+.144*cos(i*1.89))));
    }
    const p=cloth(a,1),q=cloth(r,1);
    b.strip(p,q,Y,.089,gilt);b.strip(plus(p,Y,-.059),plus(q,Y,-.059),Y,.041,ivory);
    b.strip(plus(p,Y,-.118),plus(q,Y,-.118),Y,.054,carmine);
  }
  for(const u of [0,1]){
    const a=cloth(u,.85);
    b.turn(a[0],a[1]-.49,a[2],[[0,.071],[.058,.091,gilt],[.197,.033,gold],[.348,.027,gilt],[.507,.107,gilt],[.553,.037,ivory]],5);
  }
}

// All the shafts and gallery edges facing an avenue. Their inside faces
// remain open from one axis to the other. No wall across the crossing.
function arcade(k,side,sign,back,i0,i1){
  const b=k.iron,z=back*R;
  const x=i=>sign*(R+i*B),a=Math.min(x(i0),x(i1)),u=Math.max(x(i0),x(i1));
  const detail=side||i0<12,cut=side?(sign>0&&back<0?crossCut:null):(sign<0&&back>0?naveCut:null);
  const gap=cut&&a<cut[0]&&u>cut[1]?cut:null;
  gallery(k,a,u,z,detail,gap);
  for(let i=i0;i<=i1;i++){
    const v=x(i),quality=detail?2:0;
    if((i>i0||!i0)&&(!side||i!==0)){
      const bridge=gap&&v>gap[0]&&v<gap[1];
      column(b,v,z,side||!i?S:N,quality,bridge);
    }
    if(i>i0||!i0){
      if(i>0&&(!side||i>1))column(b,v,back*E,side||i===1?N:H,detail?1:0);
      if(i>0){
        const lo=Math.min(z,back*E);
        b.side=!side;
        for(const h of [B-.21,H,...(side||i===1?[N]:[])])truss(b,lo,h,v,3,detail?1:0);
        b.side=side;
      }
    }
    if(i===i1)break;
    const l=Math.min(v,x(i+1));
    for(const h of [B-.21,H,N])truss(b,l,h,z,3,detail?(h===B-.21?2:1):0);
    if(i!==0){truss(b,l,B-.21,back*E,3,detail?1:0);truss(b,l,H,back*E,3,0)}
    if(detail){
      if(i===0||i===3||i===6||i===10)festoon(k,l+.19,z,B-.38,i===6?0x376693:0xbe3733);
      // Slender corner shoes and pinned braces on either side of the open storey.
      for(const t of [-1,1]){
        const c=l+B/2+t*(B/2-.06);
        b.bar([c,H-1.81,z],[c-t*.81,H-.937,z],.072,.088,blue,red);
        b.bar([c,H-1.46,z],[c-t*.475,H-.937,z],.045,0,gilt);
        k.print.rect(c,H-2.161,z-.019*back,-t*1.267,1.218,0xffffff,print(12,1200,322,322));
        k.print.rect(c,N-2.351,z-.024*back,-t*1.39,1.419,0xffffff,print(12,1200,322,322));
      }
      for(let j=0;j<3;j++){
        const c=l+(j+.5)*D;
        b.rail(c-.072,H-1.003,z,.144,.135,.206,gilt);
      }
    }
  }
}

function nave(k,s,i0,i1){
  const b=k.iron,near=i0===0;
  const x=i=>s*(R+i*B),start=Math.min(x(i0),x(i1)),w=B*(i1-i0);
  const span=w-(i0===0?B:0),left=s>0&&i0===0?start+B:start;
  b.side=true;
  for(let i=i0;i<=i1;i++){
    if(i===i0&&i0!==0)continue;
    truss(b,-R,i<=1?N-.15:N,x(i),9,i<=1?2:near?1:0,i<=1,i>1&&near);
  }
  b.side=false;
  if(!i0){
    const edge=Math.min(x(0),x(1));
    b.deck(edge,N+.016,-Z,B,Z*2,0xc9d6ce);
    // Lead-covered returns above the transept: joist pairs and the
    // diagonal horizontal ties that resist the thrust of the arch.
    b.side=true;
    for(let i=0;i<3;i++)for(const sign of [-1,1])b.rail(-Z,N-.089,edge+D*(i+.5)+sign*.086,Z*2,.181,.079,white,blue);
    b.side=false;
    for(let i=0;i<17;i++){
      const z=-Z+i*B;
      for(const t of [0,1]){
        b.strip([edge,N-.247,z+B*t],[edge+B,N-.247,z+B*(1-t)],unit([1,0,t?1:-1]),.071,shade);
      }
      b.rail(edge,N-.204,z,B,.133,.134,zinc,red);
      for(let j=1;j<3;j++)b.rail(edge,N-.046,z+D*j,B,.114,.098,pale);
      b.stem(edge+B/2,N-.315,z+B/2,.17,.254,gilt);
    }
    for(const v of [-1,1])b.rail(Math.min(x(0),x(1)),N+.05,v*Z,B,.14,.15,blue);
  }
  for(let i=0;i<18;i++){
    const z=-R+i*D/2,y=N+.238+(i%2)*.48,y2=N+.238+(1-i%2)*.48;
    k.glass.face([left,y,z],[left+span,y,z],[left+span,y2,z+D/2],[left,y2,z+D/2],white,uvBox(0,i,span*18/B,i+1));
    b.rail(left,y-.062,z,span,i%2?.072:.135,near?(i%2?.062:.11):0,i%2?white:zinc);
  }
  // The heavy sash at intervals; in between, the lighter bars are drawn
  // analytically on the glazing. These really cast the grid on the boards.
  if(near)for(let j=1;j<Math.round(span/D)*2;j++){
    const xx=left+j*D/2;
    for(let i=0;i<18;i++){
      const z=-R+i*D/2,y=N+.238+(i%2)*.48;
      b.strip([xx,y,z],[xx,N+.718-(i%2)*.48,z+D/2],[1,0,0],j%3?.039:.063,pale);
    }
  }
}

// The timber is laminated to an 18 by 8 inch section; minor ribs sit at
// the bottom of each furrow. Purlins are just under the crown of the ribs.
const bow=(u,r,z)=>[-r*cos(PI*u),S+r*sin(PI*u),z];
function vault(k){
  const b=k.iron,div=48;
  for(let j=0;j<=102;j++){
    const z=-Z+j*D/2,major=j%6===0,ridge=j%2===1;
    const r=R+(ridge?.447:0),r1=R+(ridge?0:.447);
    for(let i=0;i<div;i++){
      const u=i/div,v=(i+1)/div,a=bow(u,r,z),d=bow(v,r,z);
      if(j!==102)k.glass.face(a,bow(u,r1,z+D/2),bow(v,r1,z+D/2),d,white,uvBox(i*2,j,(i+1)*2,j+1));
      if(major){
        const a2=bow(u,r-.46,z),d2=bow(v,r-.46,z);
        for(const s of [-1,1]){
          const t=.103*s;
          b.face(plus(a,W,t),plus(d,W,t),plus(d2,W,t),plus(a2,W,t),0xc99a64);
          b.face(bow(u,r-.349,z+t*1.03),bow(v,r-.349,z+t*1.03),bow(v,r-.436,z+t*1.03),bow(u,r-.436,z+t*1.03),ivory);
        }
        b.strip(a2,d2,W,.212,red);b.strip(a,d,W,.22,zinc);
        b.strip(bow(u,r-.47,z),bow(v,r-.47,z),W,.068,gold);
      }else{
        b.strip(a,d,W,ridge?.058:.107,ridge?white:pale);
        if(!ridge)b.face(a,d,bow(v,r-.127,z),bow(u,r-.127,z),zinc);
      }
    }
    if(major&&j<102){
      // Rather than concentric plastic hoops: diagonal tie rods terminating
      // in a little cast ring exactly half way between each pair of ribs.
      for(let i=0;i<6;i++){
        const mid=(i+.5)/6,ci=bow(mid,R-.52,z+B/2),dx=[sin(mid*PI),cos(mid*PI),0];
        for(const h of [0,1])for(const v of [0,1]){
          const end=bow((i+h)/6,R-.355,z+B*v),tip=plus(ci,unit(plus(end,ci,-1)),.113);
          b.strip(end,tip,unit(cross(plus(end,ci,-1),[cos(mid*PI),-sin(mid*PI),0])),.043,deep);
        }
        const rim=(i,r)=>plus(plus(ci,W,r*cos(i*PI/4)),dx,r*sin(i*PI/4));
        for(let l=0;l<8;l++)b.face(rim(l,.119),rim(l+1,.119),rim(l+1,.186),rim(l,.186),l%2?gilt:deep);
      }
    }
  }
  b.side=true;
  for(let i=0;i<=12;i++){
    const [x,y]=bow(i/12,R-.117,0);
    b.rail(-Z,y,x,2*Z,.125,.125,i%2?zinc:pale);
    for(let j=0;j<18;j++)b.stem(-Z+j*B,y-.19,x,.302,.241,i%2?blue:deep,.29);
  }
  for(const s of [-1,1]){
    b.rail(-Z,S-.126,R*s,Z*2,.224,.316,blue,red);
    b.rail(-Z,S-.269,R*s,Z*2,.057,.371,gold);
    b.rail(-Z,N+.256,R*s,Z*2,.162,.221,deep,gilt);
    for(let j=0;j<7;j++)b.rail(-Z,S-.478-j*.212,R*s,Z*2,.128,.116,j%2?pale:zinc,blue);
    for(let i=0;i<=51;i++){
      const u=-Z+D*i;b.stem(u,N+.1,s*R,S-N-.1,i%3?.09:.224,i%3?white:blue,.157);
      if(i%3===0)for(const sign of [-1,1]){
        if((sign<0&&!i)||(sign>0&&i===51))continue;
        b.bar([u,N+.941,s*R],[u+.66*sign,N+.076,s*R],.149,.152,oak);
      }
    }
  }
  b.side=false;
}

function wheel(k,s){
  const z=s*Z,b=k.iron,glass=k.glass,span=16;
  const p=(i,r,f=0)=>bow(i/span,r,z+s*f);
  for(let i=0;i<span;i++){
    for(let j=0;j<3;j++){
      const a=i+j/3,d=a+1/3;
      glass.face(p(a,0,-.146),p(a,R,-.146),p(d,R,-.146),p(d,0,-.146),white,uvBox(0,0,9,1));
      for(const r of [1.214,3.31,5.68,8.033,R-.254,R+.067]){
        b.bar(p(a,r,.137),p(d,r,.137),r>10?.163:.103,r>10?.217:.092,r>10?ivory:pale);
        if(r===3.31||r>10)b.bar(p(a,r-.115,.204),p(d,r-.115,.204),.051,0,r===3.31?gilt:blue);
      }
    }
    b.bar(p(i,.65,.108),p(i,R-.164,.108),.181,.169,ivory);
    for(const r of [3.31,5.68,8.033]){
      const c=p(i,r,.247);b.rect(c[0]-.148,c[1]-.142,c[2],.296,.284,blue);
      b.rect(c[0]-.103,c[1]-.096,c[2]+s*.013,.206,.192,gold);
    }
    b.bar(p(i,1.02,.208),p(i,R-.33,.208),.052,0,gilt);
    b.bar(p(i+.5,3.26,-.033),p(i+.5,R-.204,-.033),.068,0,pale);
    // Circular cast heads in the outer and inner bands of radial lights.
    for(const [r,width] of [[9.614,.92],[5.104,.463]]){
      const c=p(i+.5,r,.137),a=PI*(i+.5)/span;
      const pt=t=>plus(plus(c,[sin(a),cos(a),0],width*cos(t)),[-cos(a),sin(a),0],width*sin(t));
      for(let j=0;j<8;j++)b.bar(pt(j*PI/8),pt((j+1)*PI/8),.089,0,white);
    }
    const b0=p(i,1.077,.067),b1=p(i+1,1.077,.067);
    b.face(p(i,0,.057),b0,b1,p(i+1,0,.057),i%2?blue:deep);
    b.bar(p(i,.18,.221),p(i,.995,.221),.067,0,gold);
    const g=p(i+.5,10.358,.225);
    b.rect(g[0]-.076,g[1]-.076,g[2],.152,.152,gilt);
  }
  for(const y of [S,S-.222])b.rail(-R,y,z+s*.128,R*2,.189,.327,y===S?white:blue,gilt);
  b.rail(-R,S+.124,z+s*.144,R*2,.052,.266,gold);
  b.rail(-R,S-.522,z,R*2,.105,.15,pale);
  for(let i=0;i<9;i++){
    k.print.rect(-R+i*D,S-2.064,z,D,1.517,0xffffff,print(8,8,400,151));
    k.glass.rect(-R+i*D,N,z-s*.117,D,S-N,white,uvBox(0,0,6,2));
  }
  for(let i=0;i<=9;i++)b.stem(-R+i*D,N,z,S-N,.118,white);
}

function ensign(k,x,y,z,big=0){
  const b=k.iron,f=k.flags,w=big===2?5.27:big?2.62:1.96,h=w*.5,top=y+w*1.127;
  b.stem(x,y-.153,z,top-y+.219,big===2?.13:.075,ivory);
  b.stem(x,y-.132,z,.47,big===2?.35:.179,deep);b.stem(x,y+.335,z,.099,big===2?.407:.21,gilt);
  if(big)b.turn(x,top,z,[[0,.059],[.083,.139,gilt],[.219,.078,gold],[.343,.006,gilt]],6);
  const n=big?12:5;
  for(let i=0;i<n;i++){
    const corner=(j,v)=>{
      const t=j/n,fold=sin(10*t+v*.63+x*.16+z*.43),u=w*t;
      return [x-u*.947,top-.103-h*v-h*(.118*t+.114*sin(t*PI)-.047*t*fold),z+u*.163+w*.088*t*fold];
    };
    const row=Math.floor(abs((x+z*.37)/B))%3;
    const uv=uvBox((851+638*i/n)/1536,(big?787:693-80*row)/1536,(851+638*(i+1)/n)/1536,(big?1105:741-80*row)/1536);
    f.face(corner(i,1),corner(i+1,1),corner(i+1,0),corner(i,0),0xffffff,uv);
  }
}

// Eight-foot lights, an arch over each, a circular field above and rows of
// ventilating louvres. Exterior posts project beyond the printing plane.
function wall(k,start,z,n,y,end,s,near=0,base=false,flying=false){
  const b=k.iron,g=k.print,h=end-y,w=n*B;
  for(let i=0;i<3*n;i++){
    const x=start+D*i;
    g.rect(x,y,z+s*.053,D,h,0xffffff,sash);
    if(base)g.rect(x,y,z-.031*s,D,h,0xffffff,boards);
    else k.glass.rect(x,y,z-.082*s,D,h,white,uvBox(0,0,6,4));
    if(near||i%3===0)b.stem(x,y,z+s*.112,h,i%3?.084:.15,i%3?pale:white,near?.148:0);
    if(near>1){
      b.stem(x,y,z+s*.198,h,.04,blue,0);
      const spring=end-h*.34;
      const p=t=>[x+D*.5-(D*.5-.077)*cos(t),spring+h*.186*sin(t),z+s*.147];
      for(let j=0;j<9;j++)b.bar(p(PI*j/9),p(PI*(j+1)/9),.077,0,ivory);
      for(const v of [spring,end-.144*h]){
        b.stem(x,v-.073,z+s*.135,.145,.238,deep,.182);b.stem(x,v,z+s*.157,.053,.257,gilt,.186);
      }
    }
    if(flying)g.rect(x,end+.032,z+.09*s,D,.43,0xffffff,crest);
  }
  if(near)b.stem(start+w,y,z+s*.112,h,.141,white,.176);
  b.rail(start,end-.087,z+s*.08,w,.166,.318,ivory,blue);
  b.rail(start,end+.039,z+s*.087,w,.096,.35,zinc,gilt);
  if(near){
    b.rail(start,end-.155*h,z+s*.089,w,.099,.244,white,blue);
    b.rail(start,end-.205,z+s*.09,w,.066,.27,blue);
    if(base){
      b.rail(start,.156,z+s*.112,w,.24,.244,shade);
      b.rail(start,1.71,z+s*.108,w,.093,.239,white,deep);
    }
  }
  if(flying)for(let i=0;i<n;i++){
    const x=start+i*B;
    if(near>1||i%2===0)ensign(k,x,end,z,near>1&&Math.abs(x)<22?1:0);
  }
}

function entry(k){
  const z=Z,b=k.iron,g=k.print;
  // Leave over 7.6 m clear even between the projecting shoes. A deep timber
  // reveal under the transom, pairs of panelled doors folded into the jambs.
  const a=4.22;
  for(const s of [-1,1]){
    const l=s>0?a:-R,w=R-a;
    for(let i=0;i<3;i++){
      const x=l+i*w/3;
      g.rect(x,0,z+.121,w/3,B,0xffffff,sash);
      k.glass.rect(x,1.24,z-.03,w/3,B-1.24,white,uvBox(0,0,6,4));
      for(let j=0;j<2;j++){
        const u=x+j*w/6;
        b.rect(u,0,z,w/6,1.3,shade);
        b.rect(u+.082,.189,z+.026,w/6-.164,.991,blue);
        for(const r of [.176,1.13])b.rail(u+.086,r,z+.054,w/6-.172,.056,.065,gilt);
      }
      b.stem(x,0,z+.19,B,.142,white,.142);
      b.rail(x,1.32,z+.088,w/3,.118,.256,deep,gilt);
      b.rail(x,4.48,z+.098,w/3,.074,.153,ivory);
    }
    const centre=a*s;
    b.stem(centre,0,z,5.87,.455,deep,.718);
    g.rect(centre-.571,5.137,z+.579,1.142,1.142,0xffffff,print(380,1200,322,322));
    g.rect(centre+.571,5.137,z-.579,-1.142,1.142,0xffffff,print(380,1200,322,322));
    for(const v of [-1,1]){
      const p=centre+v*.132;
      b.stem(p,0,z+.391,5.557,.108,gilt);
      b.stem(p,.53,z+.456,4.66,.047,ivory);
      b.stem(p,.46,z-.399,4.85,.099,gilt);
    }
    for(const [y,r,c] of [[0,.579,blue],[.33,.591,gilt],[.49,.522,red],[5.043,.553,red],[5.22,.622,gilt],[5.36,.702,ivory]]){
      b.stem(centre,y,z,.158,r,c,.948);
    }
    b.side=true;
    const tone=0x784434;
    b.rail(z-2.135,2.443,centre,1.861,4.878,.16,tone);
    for(const y of [0,.256,1.392,4.549,4.85])b.rail(z-2.135,y+.039,centre,1.861,.096,.23,oak);
    for(let j=0;j<2;j++){
      const v=z-2.115+j*.912;
      for(let i=0;i<2;i++){
        const y=i?1.54:.416,hh=i?2.937:.884;
        b.rect(v+.069,y,centre-s*.09,.759,hh,0x55302a);
        b.rect(v+.121,y+.059,centre-s*.099,.655,hh-.118,tone);
        for(const x of [v+.068,v+.826])b.stem(x,y,centre-s*.102,hh,.031,gilt);
      }
    }
    for(const p of [z-2.083,z-.354])b.stem(p,.037,centre,4.829,.136,oak,.226);
    for(const y of [1.427,3.933]){
      b.rail(z-2.119,y,centre-s*.135,.524,.079,.027,gilt);
      for(const x of [z-2.08,z-1.67])b.stem(x,y-.05,centre-s*.152,.103,.083,gold,.028);
    }
    b.side=false;
    for(const t of [-1,1]){
      g.rect(centre,4.472,z+t*.458,-1.02*s,.951,0xffffff,print(12,1200,322,322));
      b.bar([centre,4.651,z+t*.348],[centre-s*.822,5.532,z+t*.348],.137,.123,white,gilt);
      b.bar([centre,4.92,z+t*.348],[centre-s*.472,5.488,z+t*.348],.058,0,gilt);
    }
  }
  b.rail(-a,5.973,z,2*a,1.04,.843,deep,red);
  b.rail(-a-.17,5.459,z,2*a+.34,.117,1.044,gilt);
  b.rail(-a-.24,6.428,z,2*a+.48,.128,1.064,ivory,gilt);
  g.rect(-4.004,5.575,z+.463,8.008,.734,0xffffff,legend);
  for(let i=0;i<9;i++)g.rect(-a+i*2*a/9,6.483,z,2*a/9,B-6.483,0xffffff,print(8,8,400,151));
  b.rail(-R,B-.072,z,2*R,.244,.53,white,blue);
}

const courtBand=4.5*B,outer=5.5*B;
function elevation(k,s){
  const z=s*Z;
  if(s>0)entry(k);else wall(k,-R,z,3,0,B,s,2);
  wall(k,-courtBand,z,9,B,H,s,2);
  wall(k,-E,z,5,H,N,s,2);
  wheel(k,s);
  ensign(k,0,S+R+.096,z,2);
  for(const v of [-1,1]){
    const left=v<0?-courtBand:R;
    wall(k,left,z,3,0,B,s,2,true);
    for(const [a,u] of [[courtBand,8.5*B],[8.5*B,L]])wall(k,v<0?-u:a,z,Math.round((u-a)/B),0,B,s,a===courtBand?2:0,true,true);
    for(const [x,n,y] of [[R,3,N],[E,6,H]]){
      const a=x===R?E:courtBand;
      for(let j=0;j<n;j++)k.print.rect((v<0?-a:x)+D*j,y+.026,z+.09*s,D,.43,0xffffff,crest);
      ensign(k,v*a,y,z,1);
    }
    ensign(k,v*R,S,z,1);
  }
}

function sideCourt(k,x0,x1,s){
  const b=k.iron,near=Math.max(abs(x0),abs(x1))<121,sign=Math.sign(x0),w=x1-x0;
  const lo=abs(x0)<abs(x1)?x0:x1,n=Math.round(w/B);
  // The two return bays against the 24 ft lead flat stay two storeys
  // high out to the facade; the rest step down to the 24 ft side aisle.
  for(const [z,d,y] of [[R,4*B,H],[outer,3*B,abs(lo)<courtBand-.01?H:B]]){
    const count=Math.round(d/D);
    for(let i=0;i<count;i++){
      const a=(z+i*D)*s,c=a+s*D,mid=(a+c)*.5;
      const edge=y+.04,peak=edge+D*.2;
      k.glass.face([x0,edge,a],[x1,edge,a],[x1,peak,mid],[x0,peak,mid],white,uvBox(0,i*2,w*18/B,i*2+1));
      k.glass.face([x0,peak,mid],[x1,peak,mid],[x1,edge,c],[x0,edge,c],white,uvBox(0,i*2+1,w*18/B,i*2+2));
      b.rail(x0,y-.031,a,w,.144,near?.11:0,zinc);
      if(near)b.rail(x0,peak,mid,w,.073,.068,white);
      if(near&&z===R&&i<6)for(let j=0;j<n*3;j++){
        const x=x0+j*D;
        b.strip([x,edge,a],[x,peak,mid],[1,0,0],.052,pale);
        b.strip([x,peak,mid],[x,edge,c],[1,0,0],.052,pale);
      }
    }
    b.side=true;
    for(let i=0;i<n;i++){
      const x=lo+i*B*sign;
      b.rail(s>0?z:-z-d,y-.112,x,d,.184,near?.133:0,blue,red);
      if(near){
        if(z===R){
          truss(b,s>0?E:-courtBand,H-.19,x,6,0);
          truss(b,s>0?courtBand:-outer,H-.19,x,3,0);
        }else if(i%2===0)truss(b,s>0?outer:-Z,y-.25,x,9,0);
      }
    }
    b.side=false;
  }
  k.wood.deck(x0,B,s*courtBand,w,B*s,white);
  b.rail(x0,B-.134,s*courtBand,w,.25,.163,oak);
  balcony(k,x0,x1,s*courtBand,false);
  for(let i=0;i<n;i++){
    const x=lo+(i+1)*B*sign;
    for(const z of [courtBand,outer,7.5*B]){
      if(z>outer&&abs(x)<courtBand)continue;
      b.stem(x,0,s*z,z>outer?B:H,.201,zinc,near?.18:0);
    }
    if(i%5===3){
      k.wood.deck(x-B*sign,B,s*E,B*sign,2*B*s,white);
      b.side=true;
      for(const v of [x,x-B*sign]){
        b.rail(s>0?E:-courtBand,B-.122,v,2*B,.234,.163,oak);
        balcony(k,s>0?E:-courtBand,s>0?courtBand:-E,v,false);
      }
      b.side=false;
    }
  }
  wall(k,x0,s*R,n,H,N,s,near?1:0,false,true);
  if(abs(lo)>courtBand-.01)wall(k,x0,s*outer,n,B,H,s,0,false,true);
}

function returns(k,s){
  for(const v of [-1,1]){
    wall(k,v<0?-Z:R,s*E,7,H,N,s,1,false,true);
    wall(k,v<0?-Z:outer,s*courtBand,3,B,H,s,1,false,true);
  }
  wall(k,-Z,s*L,17,0,B,s,0,true);
  wall(k,-outer,s*L,11,B,H,s);wall(k,-R,s*L,3,H,N,s);
}

// Calico screens run on cords, gathered nearly shut for some bays and
// drawn well back on others. The openings leave both trusses and sky visible.
function screens(k,s){
  const b=k.iron,c=k.linen;
  for(let i=1;i<23;i++)for(const z of [-1,1]){
    const x=s>0?R+i*B:-R-(i+1)*B;
    const w=[2.67,6.74,4.32,6.02,1.03,4.74,7.153][(i+(z===1?1:4))%7];
    if(w<1.2)continue;
    const folds=i<12?18:8;
    // The cords follow the 8 ft roof pitch. A weighted hem, partial
    // gathering and woven transmission break up the flat white masses.
    const at=(u,d)=>{
      const across=.342+d*w-.116*sin(PI*u)*d;
      const furrow=1.-Math.abs(((across/D)%1)*2-1);
      return [x+B*u,N-.91+.294*furrow-(.198+w*.028)*sin(PI*u)-d*.141-.084*cos(d*w*5.17)*(.32+.68*sin(PI*u)),z*(R-across)];
    };
    for(let m=0;m<folds;m++){
      const a=m/folds,l=(m+1)/folds;
      for(let j=0;j<4;j++){
        const p=j/4,q=(j+1)/4;
        c.face(at(p,a),at(q,a),at(q,l),at(p,l),tint(0xfaf6e8,.942+.054*sin(m*1.22+.2)));
        if(m===folds-1){
          c.strip(at(p,l),at(q,l),Y,.077,0xc9ad7c);
          c.strip(plus(at(p,l),Y,-.062),plus(at(q,l),Y,-.062),Y,.031,0xeece90);
        }
      }
    }
    for(const u of [0,1]){
      const p=at(u,1),q=[x+u*B,N-.873,z*(R-.412-w)];
      b.strip(p,q,W,.044,deep);
      b.strip(at(u,0),p,Y,.061,gilt);
      b.strip([x+u*B,N-.937,z*R],p,[1,0,0],.054,blue);
      b.strip([x+u*B,N-.937,z*R],p,Y,.047,blue);
      b.stem(p[0],p[1]-.071,p[2],.129,.124,gold);
    }
  }
}

export function glasshouse(root,ctx,hall){
  const atlas=foundry();
  const paint={vertexColors:true,side:T.DoubleSide,roughness:.47,metalness:.115};
  const materials={iron:new T.MeshStandardMaterial(paint),glass:crownGlass(ctx),wood:flooring(),
    print:new T.MeshStandardMaterial({...paint,map:atlas,alphaTest:.36,metalness:.052}),
    flags:new T.MeshStandardMaterial({...paint,map:atlas,roughness:.85,metalness:0}),
    silk:new T.MeshStandardMaterial({...paint,roughness:.643,metalness:0}),
    linen:new T.MeshStandardMaterial({...paint,roughness:.94,metalness:0,emissive:0xfff6e1,emissiveIntensity:.282,transparent:true,opacity:.643,depthWrite:false})};
  materials.linen.forceSinglePass=true;
  materials.linen.customProgramCacheKey=()=> 'calico-transmission';
  materials.linen.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 weave;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      weave=position;`);
    sh.fragmentShader='varying vec3 weave;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 thread=weave.xz/.9144;
      float cord=1.-smoothstep(.005,.015+fwidth(thread.x),abs(fract(thread.x)-.5));
      float pleat=.5+.5*cos(weave.z*5.13+sin(weave.x*.916)*.12);
      diffuseColor.a*=.8+.15*pleat+.27*cord;
      outgoingLight*=(1.07-.084*pleat-.14*cord);
      #include <opaque_fragment>`);
  };
  // Motions and weather read only the local clock and shared sky uniforms.
  // Canvas, geometry and material ownership stays with the scene disposer.
  const wave={value:0};
  materials.flags.customProgramCacheKey=()=> 'park-standards';
  materials.flags.onBeforeCompile=sh=>{
    sh.uniforms.moment=wave;
    sh.vertexShader='uniform float moment;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float freeEnd=clamp((uv.x-.554)*2.4,0.,1.);
      transformed.z+=freeEnd*(.168*sin(moment*2.24+position.x*4.3+position.z)+.091*sin(moment*3.47+position.x*2.2));
      transformed.y+=freeEnd*.087*sin(moment*2.05+position.y*1.71+position.x*2.4);`);
  };
  function group(name,side,callback){
    const k={};
    for(const id of Object.keys(materials)){k[id]=new Mill();k[id].side=side}
    callback(k);
    for(const [id,material] of Object.entries(materials)){
      const m=k[id].mount(root,name+' · '+id,material,id!=='glass'&&id!=='flags'&&id!=='linen',id!=='glass');
      if(m&&id==='glass')m.renderOrder=1;
      if(m&&id==='linen')m.renderOrder=2;
    }
  }
  group('Laminated ribs & tension rings',false,vault);
  for(const s of [-1,1]){
    const bank=s<0?'West':'East';
    group(s<0?'North fanlight':'Hyde Park · principal entrance',false,k=>elevation(k,s));
    group(bank+' lead flat',true,k=>{returns(k,s);for(const v of [-1,1])arcade(k,true,v,s,0,7)});
    for(const [i,j] of [[0,12],[12,37]])group(bank+' nave '+i,false,k=>{
      nave(k,s,i,j);
      for(const v of [-1,1])arcade(k,false,s,v,i,j);
      if(!i)screens(k,s);
    });
    for(const t of [-1,1])group(bank+(t<0?' north':' south')+' court',false,k=>{
      for(const [l,r] of [[2.5,4.5],[4.5,15.5],[15.5,38.5]])sideCourt(k,(s>0?l:-r)*B,(s>0?r:-l)*B,t);
    });
  }
  return {update({time,reduced}){wave.value=reduced?0:time}};
}
