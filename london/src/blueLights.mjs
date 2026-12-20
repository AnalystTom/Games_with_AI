// Old Street • three glimpses of the response, from the runner's side of the kerb.
// Local +X is the nose. All animation is sampled, including the wheel rotation.
import * as T from 'three';
import {clamp} from './city.mjs';
import {betweenCamera} from './kerb.mjs';
const {PI,sin,cos,abs,min,max}=Math, sides=[-1,1];
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const white=0xe9f1f5,black=0x10131b,seal=0x232830,alloy=0xbac7d4,lime=0xe4ff16;
const glass=0x122238,red=0xfb1812,ice=0xd8f6ff,blue=0x0366ff;
const radius=.365,axle=1.46;

// One small print sheet. The lower edge of the side graphic is cut around
// the wheel openings by the coachwork mesh, not by a second set of decals.
function markings(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
 const c=canvas.getContext('2d'),ink='#031765',sun='#e1ff00',royal='#0038c5';
 function word(text,x,y,w,h,bg,fg){
  c.fillStyle=bg;c.fillRect(x,y,w,h);c.fillStyle=fg;c.font='900 110px Arial';
  const m=c.measureText(text),top=m.actualBoundingBoxAscent;
  c.save();c.translate(x+w*.044,y+h*.84);c.scale(.912*w/m.width,.68*h/top);c.fillText(text,0,0);c.restore();
 }
 c.fillStyle='white';c.fillRect(0,0,1024,512);
 for(let i=0;i<7;i++)for(let j=0;j<2;j++){
  c.fillStyle=(i+j)%2?royal:sun;c.fillRect(8+i*144,7+j*86,144,86);
 }
 c.fillStyle=royal;c.fillRect(8,3,1008,4);c.fillRect(8,179,1008,5);
 c.fillStyle=ink;c.fillRect(290,48,444,100);word('POLICE',294,52,436,92,'white',ink);
 c.fillStyle=sun;c.fillRect(8,198,505,117);word('POLICE',8,223,505,79,sun,ink);word('POLICE',8,330,505,110,ink,'white');
 word('LC  07',8,460,245,48,'white','#0e1115');word('LC  07',266,460,245,48,'#ffbc0b','#0e1115');
 c.beginPath();c.rect(530,198,494,314);c.clip();c.fillStyle=sun;c.fill();c.fillStyle='#fd2411';
 for(let i=-3;i<5;i++){
  const y=350+i*100;c.beginPath();c.moveTo(530,y+152);c.lineTo(777,y);c.lineTo(1024,y+152);
  c.lineTo(1024,y+202);c.lineTo(777,y+50);c.lineTo(530,y+202);c.fill();
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
const plain=[.2,.42,.2,.42],door=[9,180,1015,6],bonnet=[10,313,511,200],badge=[10,438,511,332],chevrons=[534,508,1020,203];
// Finish index: enamel, reflective film, smoked glazing, alloy, running
// light, blue bank A/B. Moving spokes share the same draw as the body.
function coachwork(){
 const verts=[],uv=[],rgb=[],finish=[],index=[],tint=new T.Color();
 let rolling=0;
 function quad(a,b,c,d,k,f=0,rect=plain){
  const n=verts.length/3,[l,bottom,r,top,right=bottom]=rect;tint.setHex(k);
  verts.push(...a,...b,...c,...d);uv.push(l,bottom,r,right,r,top,l,top);
  for(let i=0;i<4;i++){rgb.push(tint.r,tint.g,tint.b);finish.push(f,rolling)}
  index.push(n,n+1,n+2,n,n+2,n+3);
 }
 function box(x,y,z,w,h,d,k,f=0){
  const corner=(a,b,c)=>[x+a*w/2,y+b*h/2,z+c*d/2];
  for(const s of sides){
   quad(corner(-1,-1,s),corner(1,-1,s),corner(1,1,s),corner(-1,1,s),k,f);
   quad(corner(-1,s,-1),corner(1,s,-1),corner(1,s,1),corner(-1,s,1),k,f);
   quad(corner(s,-1,-1),corner(s,-1,1),corner(s,1,1),corner(s,1,-1),k,f);
  }
 }
 const width=x=>.967-.052*(x/2.4)**4-1.53*max(0,abs(x)-2.09)**2;
 const sill=x=>1.082-.048*x-.079*max(0,x-1.24)**2;
 const arch=[[-2.4,.269],[-2.26,.24],[-2.09,.24]];
 for(const s of sides){
  const x=s*axle;arch.push([x-.432,.24]);
  for(let i=0;i<=14;i++){const a=i*PI/14;arch.push([x-.432*cos(a),radius+.432*sin(a)])}
  arch.push([x+.432,.24]);
 }
 arch.push([2.09,.24],[2.26,.24],[2.4,.269]);
 const [l,b,r,t]=door;
 for(const s of sides){
  // The waist crease runs into the rear lamps. Roll the return of each
  // opening under the painted arches, leaving the tyres clear of the skin.
  const panel=([x,h])=>{
   const z=width(x),y=sill(x),p=(v,w)=>[x,v,s*w];
   const high=y-.082,low=max(h+.035,.335),u=l+(r-l)*(.5+s*x/4.8);
   return {u,v:b+(t-b)*(low-.335)/(high-.335),pts:[p(h,z-.204),p(h,z+.01),p(h+.035,z+.017),p(low,z),p(high,z-.006),p(y,z-.055),p(y+.017,z-.122)]};
  };
  const strips=arch.map(panel);
  for(let i=1;i<strips.length;i++){
   const a=strips[i-1],d=strips[i],A=a.pts,B=d.pts;
   for(const j of [0,1,2,3,4,5]){
    if(j===3){
     quad(A[3],B[3],B[4],A[4],0xffffff,1,[a.u,a.v,d.u,t,d.v]);
    }else quad(A[j],B[j],B[j+1],A[j+1],j<3?seal:white);
   }
  }
  // Black liners close the backs of the wheel wells at low viewing angles.
  quad([-2.23,.244,s*.724],[2.23,.244,s*.724],[2.23,.842,s*.724],[-2.23,.842,s*.724],black);
  box(0,.256,s*.939,2.021,.082,.074,black);box(0,.284,s*.98,2.021,.026,.016,alloy,3);
  for(const x of [-.943,.071,1.024]){
   const h=abs(x)>.95?.576:.315;box(x,(h+1)/2,s*.965,.008,1-h,.009,seal);
  }
  for(const x of [-.838,.192]){box(x,.953,s*.965,.184,.038,.032,black);box(x,.962,s*.987,.156,.024,.021,alloy,3)}
  // Smoked side glass with satin dividing pillars and a bright reveal.
  const low=(x,off=0)=>[x,sill(x)+.014,s*(width(x)-.051+off)],high=(x,off=0)=>[x,1.654,s*(.757+off)];
  const bars=[[-2.229,-1.885],[-2.066,-1.767],[-1.268,-1.24],[-1.205,-1.171],[-.144,-.2],[.004,-.052],[1.156,.323],[1.264,.449]];
  for(let j=1;j<bars.length;j++){
   const [x,u]=bars[j-1],[y,v]=bars[j],pane=j%2===0;
   quad(low(x),low(y),high(v),high(u),pane?glass:j===1||j===7?white:black,pane?2:0);
   quad(low(x,-.078),low(y,-.078),low(y),low(x),black);
   quad(low(x,.006),low(y,.006),[y,sill(y)+.037,low(y,.006)[2]],[x,sill(x)+.037,low(x,.006)[2]],alloy,3);
  }
  quad(high(-1.885),high(.449),[.39,1.719,s*.669],[-1.82,1.719,s*.669],white);
  box(-.735,1.736,s*.618,1.946,.043,.056,seal);box(-.735,1.762,s*.618,1.885,.016,.05,alloy,3);
  box(.861,1.136,s*.962,.119,.057,.214,black);box(.836,1.191,s*1.085,.165,.137,.194,black);
  box(.857,1.224,s*1.085,.136,.064,.201,lime,1);box(.751,1.19,s*1.085,.01,.098,.149,0x324453,3);
 }
 const cross=(x,y,w,u,v,q,k,f=0,rect=plain)=>quad([x,y,w],[x,y,-w],[u,v,-q],[u,v,q],k,f,rect);
 cross(-1.82,1.719,.669,.39,1.719,.669,white);
 for(const s of sides){
  const x=s<0?-2.229:1.264,u=s<0?-1.885:.449,y=sill(x)+.014,w=width(x)-.051;
  cross(x,y,w,u,1.654,.757,glass,2);cross(u,1.654,.757,u-.06*s,1.719,.669,white);
  // Wiper blades parked against the black frit at the foot of the glass.
  const blade=(v,z)=>[x+(u-x)*v+s*.012,y+(1.654-y)*v,z];
  for(const z of s<0?[-.34]:[-.735,.032]){
   quad(blade(.071,z),blade(.114,z+.655),blade(.142,z+.655),blade(.1,z),black);
   quad(blade(.071,z+.227),blade(.001,z+.54),blade(.001,z+.587),blade(.099,z+.227),seal);
  }
 }
 box(-1.876,1.686,0,.329,.067,1.492,white);box(-2.044,1.676,0,.021,.035,.855,red,4);
 cross(-2.401,1.215,.77,-2.229,sill(-2.229)+.014,width(-2.229)-.051,white);
 for(const s of sides)quad([-2.4,1.215,s*.77],[-2.229,1.205,s*(width(-2.229)-.051)],[-2.18,1.155,s*.87],[-2.4,1.151,s*.77],white);
 cross(2.4,sill(2.4)+.017,.626,1.264,sill(1.264)+.017,.728,0xffffff,1,bonnet);
 for(const s of sides){
  for(const [x,u] of [[1.264,2.09],[2.09,2.26],[2.26,2.4]]){
   const edge=X=>[X,sill(X)+.017,s*(width(X)-.122)],
    inset=(X,q)=>[X,sill(2.4)+.017+(2.4-X)*.141+q,s*(.626+(2.4-X)*.0898+q)];
   quad(edge(x),edge(u),inset(u,.012),inset(x,.012),white);
   quad(inset(x,.012),inset(u,.012),inset(u,-.003),inset(x,-.003),seal);
  }
 }
 // Radiator recess, projectors, split running lamps and lower valance.
 cross(2.4,.27,.767,2.4,.875,.769,white);cross(2.41,.46,.546,2.41,.864,.623,black);
 for(let j=0;j<6;j++)box(2.416,.497+j*.063,0,.017,.017,1.07,seal);
 box(2.383,.318,0,.116,.131,1.651,black);box(2.43,.265,0,.036,.032,1.517,alloy,3);
 box(2.391,.866,0,.096,.014,1.585,alloy,3);box(2.425,.395,0,.024,.036,1.143,seal);
 cross(2.435,.625,.545,2.435,.858,.545,0xffffff,1,badge);
 cross(2.44,.41,.26,2.44,.531,.26,0xffffff,1,[10,506,251,462]);
 for(const s of sides){
  box(2.344,.74,s*.697,.135,.216,.406,black);box(2.416,.738,s*.697,.026,.121,.315,0x325770,3);
  box(2.307,.818,s*.903,.176,.032,.013,ice,4);box(2.272,.767,s*.903,.087,.033,.011,0xff8012,1);
  for(const q of [.603,.737])box(2.435,.749,s*q,.033,.074,.091,ice,4);
  box(2.435,.821,s*.695,.037,.028,.355,ice,4);box(2.433,.785,s*.864,.03,.098,.027,ice,4);
  box(2.442,.545,s*.419,.033,.054,.193,blue,s<0?5:6);
  box(2.415,.431,s*.714,.043,.083,.212,black);box(2.44,.43,s*.718,.022,.026,.156,ice,4);
 }
 // High contrast tailgate, black glass and wraparound red blades.
 cross(-2.401,.272,-.77,-2.401,1.215,-.771,0xffffff,1,chevrons);
 cross(-2.417,.892,-.572,-2.417,1.146,-.572,0xffffff,1,badge);
 box(-2.352,1.207,0,.194,.05,1.587,black);box(-2.391,.301,0,.141,.112,1.622,black);
 cross(-2.42,.469,-.272,-2.42,.585,-.272,0xffffff,1,[269,506,508,462]);
 for(const s of sides){
  box(-2.347,.968,s*.719,.15,.356,.259,black);box(-2.432,1.078,s*.719,.023,.053,.218,red,4);
  box(-2.433,.96,s*.794,.023,.228,.063,red,4);box(-2.426,.809,s*.69,.026,.046,.169,blue,s<0?5:6);
  box(-2.164,1.065,s*.885,.364,.111,.096,black);box(-2.165,1.079,s*.913,.352,.048,.063,red,4);
  box(-2.399,.404,s*.674,.059,.045,.167,0xba1319,1);
 }
 box(0,.33,0,4.65,.159,1.5,black);
 // Clear lightbar on short feet; the individual lenses alternate across its spine.
 for(const s of sides){
  box(-.322,1.777,s*.52,.216,.118,.104,black);
  for(let i=0;i<5;i++)box(-.322,1.882,s*(.103+i*.135),.302,.134,.12,blue,s<0?5:6);
 }
 box(-.322,1.805,0,.33,.036,1.491,seal);box(-.322,1.96,0,.281,.025,1.424,alloy,3);
 for(const x of [-axle,axle])for(const s of sides){
  rolling=x;
  const at=(a,r,w)=>[x+r*cos(a),radius+r*sin(a),s*w];
  const profile=[[0,.957,0x474b52],[.169,.957,black],[.196,.957,alloy],[.224,.989,alloy],[.237,.989,black],[.335,.976,seal],[radius,.935,black],[radius,.764,black],[.306,.736,black],[0,.736,black]];
  for(let i=0;i<24;i++){
   const a=i*PI/12,b=a+PI/12;
   for(let j=1;j<profile.length;j++){
    const [r,z,k]=profile[j-1],[R,Z]=profile[j];quad(at(a,r,z),at(b,r,z),at(b,R,Z),at(a,R,Z),k,k===alloy?3:0);
   }
   if(!(i%3))quad(at(a,.026,1.001),at(b+.45,.026,1.001),at(b,.203,.989),at(a+.09,.203,.989),alloy,3);
   quad(at(a,0,1.006),at(b,0,1.006),at(b,.054,1.006),at(a,.054,1.006),0x6e737b,3);
  }
 }
 const g=new T.BufferGeometry();g.setIndex(index);
 for(const [name,data,n] of [['position',verts,3],['uv',uv,2],['paint',rgb,3],['finish',finish,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
 g.computeVertexNormals();return g;
}

function enamel(uniforms){
 return new T.ShaderMaterial({uniforms,side:T.DoubleSide,
  vertexShader:`attribute vec3 paint; attribute vec2 finish;
   uniform vec2 rotor;
   varying vec2 st; varying vec3 P,N,local,look; varying vec4 coat;
   void main(){
    vec3 p=position,n=normal;
    if(abs(finish.y)>1.){
     vec2 hub=vec2(finish.y,${radius});mat2 roll=mat2(rotor.x,-rotor.y,rotor.y,rotor.x);
     p.xy=hub+roll*(p.xy-hub);n.xy=roll*n.xy;
    }
    st=vec2(uv.x/1024.,1.-uv.y/512.);coat=vec4(paint,finish.x);
    local=p;N=mat3(modelMatrix)*n;P=(modelMatrix*vec4(p,1.)).xyz;
    look=(cameraPosition-P)*mat3(modelMatrix);
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,
  fragmentShader:`uniform sampler2D printMap; uniform float night,fade; uniform vec2 lamps;
   varying vec2 st; varying vec3 P,N,local,look; varying vec4 coat;
   // Project two seats and the driver's silhouette behind the glass rather
   // than stamping them on it. The eye ray is in the estate's local space.
   vec3 cabin(vec3 reflection,float rim){
    vec3 ray=normalize(look);
    bool front=local.x>1.264-1.315*(local.y-1.04)-.028&&abs(local.z)<.941;
    bool rear=local.x< -2.229+.77*(local.y-1.205)+.026;
    float depth=front?(local.x-.26)/max(.12,ray.x):rear?(-local.x-1.31)/max(.12,-ray.x):
      (abs(local.z)-.426)/max(.12,abs(ray.z));
    vec3 q=local-ray*depth;
    vec2 a=vec2(front||rear?abs(q.z)-.428:q.x-.26,q.y-1.33);
    float seat=1.-smoothstep(.064,.091,length(max(abs(a)-vec2(.056,.035),0.)));
    seat=max(seat,1.-smoothstep(.092,.117,length(max(vec2(abs(a.x)-.108,a.y+.203),0.))));
    float driver=step(.0,q.z)*(front||(!rear&&q.x>0.)?1.:0.);
    float head=1.-smoothstep(.103,.114,length((a-vec2(.0,.052))*vec2(1.,.81)));
    float shoulder=1.-smoothstep(.19,.224,length((a+vec2(0.,.232))*vec2(.857,1.42)));
    float shade=smoothstep(1.1,1.63,local.y);
    vec3 inside=vec3(.019,.032,.053)*(1.-.73*max(seat,driver*max(shoulder,head)));
    float jacket=smoothstep(.051,.086,abs(a.x))*(1.-smoothstep(.149,.18,abs(a.x)));
    inside+=driver*(vec3(.068,.043,.032)*head*(1.-smoothstep(.071,.106,a.y))+vec3(.088,.105,.012)*shoulder*jacket);
    vec3 col=inside*(1.-shade*.7)+reflection*(.09+.21*rim)*(.4+.6*shade);
    if(front||rear){
     float h=front?(local.y-1.035)/.619:(local.y-1.203)/.451;
     float edge=min(min(h-.055,.94-h),mix(front?.873:.825,.718,h)-abs(local.z));
     col*=.22+.78*smoothstep(.0,.014,edge);
     if(rear)col*=.78+.22*smoothstep(.0,.13,fract(h*11.));
     else {
      float mirror=length(max(abs(vec2(local.z,h-.792))-vec2(.099,.044),0.));
      if(mirror<.016||(abs(local.z)<.017&&h>.8))col*=.16;
      col+=vec3(.016,.028,.048)*smoothstep(.4,.43,h+.45*local.z)*(1.-smoothstep(.63,.68,h+.45*local.z));
     }
    }
    return col;
   }
   void main(){
    if(fade<.999&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>fade)discard;
    vec3 eye=normalize(cameraPosition-P),n=normalize(N);
    if(dot(eye,n)<0.)n=-n;
    vec3 R=reflect(-eye,n);
    float rim=pow(1.-clamp(dot(eye,n),0.,1.),3.);
    // The skyline slides over the blue-black windows even when parked.
    float angle=atan(R.x,R.z+.0001)*10.186+.08*dot(P.xz,vec2(R.z,-R.x));
    float tower=.23+.44*fract(sin(floor(angle)*56.67)*28.5);
    float sky=smoothstep(tower-.04,tower+.04,R.y);
    float panes=smoothstep(.12,.2,fract(angle*8.))*smoothstep(.4,.49,fract(R.y*22.));
    vec3 horizon=vec3(.16,.33,.61)*(.22+.78*sky)+vec3(.65,.49,.3)*panes*(1.-sky)*(.08+.43*step(.71,fract(angle*1.44)));
    horizon*=smoothstep(-.28,.03,R.y)*(1.6-night*.84);
    vec3 ink=coat.rgb*texture2D(printMap,st).rgb;
    float light=.33+.34*n.y+.22*max(0.,dot(n,vec3(-.69,.52,.49)));
    vec3 col=ink*light*mix(1.14,.54,night)+horizon*(.038+.19*rim);
    float kind=coat.w;
    if(kind>4.5)col=vec3(.001,.035,.84)+vec3(.36,1.83,10.)*(kind<5.5?lamps.x:lamps.y);
    else if(kind>3.5)col=ink*3.45;
    else if(kind>2.5)col+=horizon*.47+ink*(.13+.28*rim);
    else if(kind>1.5)col=cabin(horizon,rim);
    else if(kind>.5)col=ink*(.48+.14*n.y+.10*rim+.16*(1.-night)+.13*local.y)+horizon*.038;
    float pulse=mix(lamps.x,lamps.y,smoothstep(-.46,.46,local.z));
    vec3 delta=(local-vec3(-.32,1.86,0.))*vec3(.91,1.91,.71);
    col+=vec3(.003,.084,.64)*pulse*exp(-dot(delta,delta))*(.34+.66*ink.b);
    gl_FragColor=vec4(col,1.);
   }`});
}

// Depth-tested, camera-facing glints. The roof, grille, headlamps and rear
// blades are one pass, including in the game's existing wet-street mirror.
function halos(){
 const verts=[],uv=[],beams=[],index=[];
 function bulb(x,y,z,size,bank,dir){
  const i=verts.length/3;
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){verts.push(x,y,z);uv.push(a,b);beams.push(size,bank,dir)}
  index.push(i,i+1,i+2,i,i+2,i+3);
 }
 for(const s of sides){
  bulb(-.322,1.913,s*.603,2.36,s,0);bulb(2.46,.548,s*.412,.87,s,1);
  bulb(2.46,.769,s*.686,.799,0,1);bulb(-2.47,.81,s*.686,.99,s,-1);bulb(-2.46,1.047,s*.761,.498,0,-1);
 }
 const g=new T.BufferGeometry();g.setIndex(index);
 for(const [name,a,n] of [['position',verts,3],['uv',uv,2],['beam',beams,3]])g.setAttribute(name,new T.Float32BufferAttribute(a,n));
 g.computeBoundingSphere();g.boundingSphere.radius+=2;return g;
}
function glints(uniforms){
 return new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute vec3 beam; uniform vec2 lamps; varying vec2 disc; varying vec3 tint;
   void main(){
    disc=uv;
    vec4 p=modelViewMatrix*vec4(position,1.);
    float facing=dot(normalize(-p.xyz),modelViewMatrix[0].xyz);
    float gain=beam.z==0.?1.:smoothstep(.04,.76,facing*beam.z);
    float size=beam.x*(1.+.013*min(33.,-p.z));
    float bank=beam.y<0.?lamps.x:lamps.y;
    tint=gain*(beam.y==0.?(beam.z>0.?vec3(.69,.78,.89):vec3(.68,.015,.006)):vec3(.013,.24,2.92)*(.15+bank)*step(.001,bank));
    p.xy+=uv*size;p.z+=beam.z==0.?.247:.06;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`uniform float fade; varying vec2 disc; varying vec3 tint;
   void main(){
    float d=dot(disc,disc);
    float veil=.174*exp(-d*6.)+.52*exp(-d*43.);
    float line=.32*exp(-d*4.-disc.y*disc.y*921.);
    vec3 light=tint*(line+veil)+vec3(.41,.75,1.)*tint.g*6.*exp(-d*639.);
    gl_FragColor=vec4(light,fade);
   }`});
}

// A contact patch and a broken strip of reflected blue drawn on the same
// horizontal plane. Use a world-space grain so the puddles don't follow the car.
function pools(uniforms){
 return new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:`varying vec2 p,world; varying vec2 sight;
   void main(){
    p=position.xz;
    vec4 q=modelMatrix*vec4(position,1.);world=q.xz;
    vec3 eye=cameraPosition-modelMatrix[3].xyz;
    sight=vec2(dot(eye,modelMatrix[0].xyz),dot(eye,modelMatrix[2].xyz));
    gl_Position=projectionMatrix*viewMatrix*q;
   }`,
  fragmentShader:`uniform float fade,wet,night; uniform vec2 lamps;
   varying vec2 p,world,sight;
   float grit(vec2 u){vec3 h=fract(vec3(u.xyx)*vec3(.1031,.103,.0973));h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
   float streak(vec2 d,vec2 ray,float grain){
    float u=dot(d,ray),v=dot(d,vec2(ray.y,-ray.x));
    float w=.12+.087*abs(u);
    return smoothstep(.54,2.13,u)*(1.-smoothstep(3.13,7.2,u))*exp(-v*v/(w*w))*grain;
   }
   void main(){
    vec2 e=abs(p);
    float occ=(1.-smoothstep(-.38,.48,max(e.x-2.22,e.y-.918)))*.85;
    occ+=.65*(1.-smoothstep(.06,.34,distance(e,vec2(1.46,.856))));
    vec2 ray=normalize(sight+.0001);
    float grain=.17+.93*grit(floor(world*vec2(13.,19.)))+.72*grit(floor(world*31.));
    float wetness=.25+.75*wet;
    float wash=exp(-dot(p,p)*.079)*(.37+.63*grain);
    float a=lamps.x+.096*step(.001,lamps.x),b=lamps.y+.096*step(.001,lamps.y);
    float sky=streak(p+vec2(.32,.61),ray,grain)*a+streak(p+vec2(.32,-.61),ray,grain)*b;
    float side=mix(a,b,smoothstep(-.95,.95,p.y));
    float bounce=side*wash*.68+(a+b)*wash*.14+sky*wet*.89;
    float x=p.x-2.31,v=(e.y-.72)/(.21+.17*max(0.,x));
    float lampsOn=smoothstep(.03,.94,x)*(1.-smoothstep(.95,6.42,x))*exp(-v*v)*(.49+.51*grain);
    float tail=1.-smoothstep(.08,1.49,length((vec2(p.x,e.y)-vec2(-2.79,.71))*vec2(.61,1.)));
    vec3 light=(vec3(.004,.102,1.32)*bounce*wetness+night*(vec3(.19,.24,.29)*lampsOn+vec3(.149,.008,.003)*tail))*(1.-.72*min(occ,1.));
    // Straight alpha, retaining the tarmac underneath the coloured light.
    float opacity=min(.98,occ+.22*max(light.b,max(light.r,light.g)));
    if(opacity<.001)discard;
    gl_FragColor=vec4(vec3(.004,.007,.012)+light/opacity,opacity*fade);
   }`});
}

function unit(scene,parts,ctx,points){
 const road=points&&new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)));
 const uniforms={lamps:{value:new T.Vector2()},rotor:{value:new T.Vector2()},fade:{value:1},night:ctx.u.night,wet:ctx.u.wet,printMap:{value:parts.map}};
 const group=new T.Group(),body=new T.Mesh(parts.skin,enamel(uniforms)),
       flare=new T.Mesh(parts.lights,glints(uniforms)),spill=new T.Mesh(parts.ground,pools(uniforms));
 group.name=road?'Old Street • response estate':'Westminster • police pursuit';group.visible=false;spill.renderOrder=-2;flare.renderOrder=3;
 group.add(body,flare,spill);scene.add(group);
 const pose={x:0,z:0,yaw:0},pos=new T.Vector3(),dir=new T.Vector3(),length=road?.getLength();
 return (cars,d,opacity,t,reduced,live)=>{
  group.visible=opacity>.001;if(!group.visible)return;
  if(live){pose.x=live.x;pose.z=live.z;pose.yaw=live.yaw}
  else{
   const u=clamp(d/length);road.getPointAt(u,pos);road.getTangentAt(u,dir);
   pose.x=pos.x;pose.z=pos.z;pose.yaw=Math.atan2(dir.x,-dir.z);d=u*length;
  }
  cars.push(pose);
  group.position.set(pose.x,ctx.district.ground(pose.x,pose.z)-.002,pose.z);group.rotation.y=PI/2-pose.yaw;
  const roll=d/radius;uniforms.rotor.value.set(cos(roll),sin(roll));uniforms.fade.value=opacity;
  // Never alternate between full brightness and darkness. In reduced motion
  // both sides are steady and the entire spill stays at its lower exposure.
  const wave=sin(t*12.4);
  const a=.064+.96*ease(.32+wave),b=.064+.96*ease(.32-wave);
  if(live?.responding===false)uniforms.lamps.value.set(0,0);
  else uniforms.lamps.value.set(reduced?.128:a,reduced?.128:b);
 };
}

const makeParts=()=>({skin:coachwork(),map:markings(),lights:halos(),ground:new T.PlaneGeometry(17.8,15).rotateX(-PI/2).translate(.88,.025,0)});
// Share the print sheet and geometry; live street poses come from the simulation.
export function streetFleet(scene,ctx){
 const parts=makeParts(),poses=[],fleet=Array.from({length:3},()=>unit(scene,parts,ctx));
 return (cars,{time,reduced,camera,player,patrol,photo})=>{
  poses.length=0;
  fleet.forEach((draw,i)=>{
   const car=cars?.[i],fade=car&&patrol&&!photo?betweenCamera(car,camera.position,player):1;
   draw(poses,car?.travel??0,car?fade:0,time+.36*i,reduced,car);
  });
 };
}
export function highway(scene,ctx){
 const parts=makeParts(),cars=[],fleet=[unit(scene,parts,ctx),unit(scene,parts,ctx)];
 const safe=v=>{
  if(v.type==='bike')return 1;
  let fade=1;
  for(const p of cars){
   const x=abs(v.x-p.x)-v.length*.5-2.62,z=abs(v.z-p.z)-v.width*.5-1.34;
   fade=min(fade,ease(max(x/7.1,z/.73)));
  }
  return fade;
 };
 return (state,h)=>{
  cars.length=0;const alpha=!h?0:h.phase==='won'?1-ease((h.after-.69)/1.83):1;
  for(const [i,draw] of fleet.entries()){
   const pose=h?.units[i];draw(cars,pose?.travel,alpha,state.time+.36*i,state.reduced,pose);
  }
  if(cars.length)state.responseFade=safe;
 };
}
export function response(scene,ctx){
 const parts=makeParts();
 const ramp=unit(scene,parts,ctx,[[-25.46,-33.23],[-26.46,-34.65],[-29.18,-36.43],[-32.34,-37.05],[-35.45,-36.86],[-37.15,-36.35]]);
 // Leave the approach behind the lift free for the officer crossing the plaza.
 const station=unit(scene,parts,ctx,[[23.22,-2.61],[22.48,1.21],[21.13,4.81],[18.44,8.94],[15.25,14.12],[13.8,16.41]]);
 const west=unit(scene,parts,ctx,[[-.75,66],[.23,60.4],[.4,52],[2.04,46.83],[3.29,42.34],[3.12,39.3],[.7,36.2],[-5.41,31.97],[-18.82,22.56],[-32.6,13.67],[-38.8,11.16],[-45.9,10.39],[-53.81,11.05],[-67.22,14.21],[-95,19.01]]);
 const cars=[];
 // Traffic calls this for ordinary vehicles only, before its usual distance
 // fade. Test the two oriented footprints, not a bus-sized circular exclusion.
 function responseFade(v){
  let visibility=1;
  for(const car of cars){
   const dx=v.x-car.x,dz=v.z-car.z,dist2=dx*dx+dz*dz;
   if(dist2>900)continue;
   // Along the west kerb the estate runs against the ambient stream. Let
   // those vehicles fade at a distance, not right beside the runner.
   if(car.x<5&&car.z>8&&v.x<3&&v.z>7&&v.z<39&&sin(v.yaw)>.7&&v.type!=='bike'){
    visibility=min(visibility,ease((dist2-441)/459));
   }
   if(dist2>256)continue;
   const c=abs(cos(car.yaw-v.yaw)),s=abs(sin(car.yaw-v.yaw));
   const x=abs(dx*sin(car.yaw)-dz*cos(car.yaw)),z=abs(dx*cos(car.yaw)+dz*sin(car.yaw));
   const front=x-2.53-.5*(v.length*c+v.width*s),side=z-1.16-.5*(v.length*s+v.width*c);
   visibility=min(visibility,ease(max((front-.56)/2.1,(side-.09)/.35)));
  }
  return visibility;
 }
 return state=>{
  const r=state.take;cars.length=0;if(r)r.cars=cars;
  const won=r?.phase==='won',active=won||r?.phase==='run'||r?.phase==='busted';
  const d=active?(r.responseProgress??r.along):0,after=active?r.after||0:0,t=active?r.elapsed+after:0;
  const visible=active?(won?1-ease((after-3.52)/.81):1):0;
  // The Arcade shortcut skips the station. Start the last pass early so
  // the estate crosses the mouth of the arcade as the runner reaches it.
  const quiet=state.reduced,arcade=r?.path===1;
  ramp(cars,12.96*ease((d-9)/27),visible*ease(t/.55)*(1-ease((d-54)/10)),t,quiet);
  station(cars,20.8*ease((d-81)/37),arcade?0:visible*ease((d-60)/9)*(1-ease((d-130)/8)),t+.713,quiet);
  const drive=arcade?(d-61)*1.29+27.8:(d-83)*.93;
  west(cars,max(0,drive)+(won?after*8.7:0),visible*ease((d-(arcade?61:83))/10),t+1.18,quiet);
  if(cars.length)state.responseFade=responseFade;
 };
}
