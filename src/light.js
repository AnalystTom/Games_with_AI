// All shading is in painter's RGB. Bright colours remain unclipped until the
// last pass, so a lit blade, gilded edge or a whitecap can bloom into the air.
const commonGL=`
uniform float uClock,uMirror,uNight,uDusk,uFire,uBreath,uOpening,uChapter,uShore,uAge;
uniform vec4 uSeason,uTouch;
uniform vec3 sunDir,sunWash,lakeFloor,lakeBody,skyLight,cloudLight;
uniform sampler2D atlas;
uniform vec2 uRes;
float sat(float x){return clamp(x,0.,1.);}
float n(vec2 uv){return texture(atlas,uv).r;}
float grit(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
`;
const gardenVS=commonGL+`
attribute vec4 pigment;
attribute vec3 data;
varying vec3 P,N,C,D;
varying float kind;
void main(){
 int k=int(pigment.w+.5); vec3 pt=position;
 vec3 norm=mat3(modelMatrix)*normal;
 if(k==17&&abs(pt.z)>.078){
   float span=abs(pt.z)-.078;
   float speed=(uShore==1.||uShore==3.)?9.4:(uShore==2.&&length(modelMatrix[0].xyz)<.61?12.85:4.2);
   float beat=uClock*speed+modelMatrix[3].x*.63+modelMatrix[3].z*.41;
   float rot=.22+.874*sin(beat-span*1.65)*(.711+.289*sin(beat*.27));
   pt.z=sign(pt.z)*(.078+cos(rot)*span);pt.y+=sin(rot)*span;
   norm.y*=.54+.46*cos(rot);
 }else if(k==18){
   float t=pt.x;
   float phase=uClock*(6.1+data.z)+data.y;
   pt.z+=sin(phase+t*6.)*(.014+.24*pow(max(0.,.21-t),2.));
 }
 P=(modelMatrix*vec4(pt,1.)).xyz;
 if(k==27){
   float billow=sin(4.*data.y-3.13*uClock+P.x*2.+data.z)+.45*sin(data.y*10.-uClock*5.+P.y*2.2);
   P.z+=.102*billow*data.y;P.x+=.046*sin(6.*data.y-3.3*uClock+P.z)*data.y;P.y+=.049*data.y*billow;
 }else if(k==28||k==29){
   float f=9.3*uClock+data.z*64.;float l=data.y*data.y;
   P.xz+=vec2(.23*sin(f)+.28*sin(f*.65),.26*cos(f*.77))*l;P.y+=l*(.18*sin(f)+.14*cos(f*1.74));
   if(k==28&&uShore==0.)P.y+=l*1.1*exp(-uAge*.62)*(1.+.31*sin(8.*uAge));
 }else if((k>=5&&k<=8)||k==16||k==23||k==19||k==22||k==24||k==26||k==33){
   float wind=.53*sin(P.x*1.81+P.z*.81+uClock*1.42)+.32*sin(P.z*3.9+.91*P.y+2.1*uClock)+.15*sin(uClock*3.4+P.x*5.);
   float scale=k==8||k==16||k==19?.039*data.y:(k==23?.125:k==22?.006:k==24?.08*data.y:k==33?.049*data.y:.017)*(.8+.14*P.y);
   float gust=uBreath*exp(-length(P-uTouch.xyz)*.7)*sin(uTouch.w*4.-length(P-uTouch.xyz)*2.);
   P.xz+=scale*(wind+gust*3.)*vec2(1.,.45);P.y+=scale*.48*wind;
 } else if(k==14||k==15){
   P.y+=.007*sin(P.z*4.6+1.87*uClock+3.5*P.x)+.003*cos(2.*P.x-2.76*uClock);
   if(k==15){P.y+=.044*data.y*uOpening;P.xz+=.074*data.y*data.xz*uOpening;}
 }
 N=norm;D=data;kind=pigment.w;vec3 ink=pigment.rgb;
 float spring=uSeason.x,autumn=uSeason.z,winter=uSeason.w;
 if(k==5||k==6||k==7||k==23){
   float light=dot(ink,vec3(.31,.61,.08));
   float mottling=.5+.5*sin(P.x*3.1+P.z*1.2+P.y*4.1+2.4*data.z);
   if(k==6){
     vec3 pink=mix(vec3(1.,.36,.50),vec3(1.02,.925,.922),sat(.4+mottling*.39+data.z*.37));
     ink=mix(ink,pink*(.66+.69*light),spring);
   }else ink*=1.+spring*vec3(.15,.07,.0);
   vec3 copper=mix(vec3(1.56,.34,.134),vec3(1.89,1.39,.35),sat(.54*mottling+.77*data.z));
   if(k==7)copper=vec3(1.05,1.20,.63);
   if(k==23)copper=vec3(1.76,1.6,.44);
   ink=mix(ink,light*copper,autumn);
   ink=mix(ink,mix(vec3(.27,.37,.43),vec3(.94,1.,1.1),sat(data.z*2.35))*(.52+.93*light),winter);
 }else if(k==2||k==8||k==14||k==19){
   float light=dot(ink,vec3(.3,.58,.12));
   ink=mix(ink,vec3(1.57,1.12,.50)*light,autumn*(k==19?.67:.8));
   ink=mix(ink,(k==14?vec3(.57,.82,1.)*light:vec3(.78,.88,1.01)*(light+.46)),winter);
 }
 C=ink;gl_Position=projectionMatrix*viewMatrix*vec4(P.x,P.y*uMirror,P.z,1.);
}`;
const gardenFS=commonGL+`
uniform highp sampler2DShadow lightDepth;
uniform mat4 lightSpace;
uniform vec4 lamps[8];
uniform float uGlass;
varying vec3 P,N,C,D;
varying float kind;
float shadeAt(vec3 wp,vec3 norm,float nl){
 vec4 sc=lightSpace*vec4(wp+norm*.004,1.);
 vec3 q=sc.xyz*.5+.5;
 if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;
 q.z-=.00017+.00028*(1.-abs(nl));
 float a=6.28318*grit(floor(gl_FragCoord.xy));
 vec2 v=vec2(cos(a),sin(a))*.00048;
 float sh=texture(lightDepth,q)*2.;
 for(int j=0;j<7;j++){
  sh+=texture(lightDepth,vec3(q.xy+v,q.z));v=mat2(-.772,.707,-.707,-.772)*v;
 }
 return sh*.1111111;
}
void main(){
 int k=int(kind+.5);
 bool tree=k==5||k==6||k==7||k==23||k==26||k==33;
 bool thin=tree||k==8||k==14||k==15||k==16||k==19||k==27;
 if(uMirror<0.&&P.y<-.003)discard;
 if((tree||k==14||k==16)&&k!=26&&k!=33&&uSeason.w>.4&&D.z<(uSeason.w-.4)*(k==7?.51:1.03)) discard;
 if(k==28||k==29){
   float lit=k==28?1.:sat(uGlass*1.15+smoothstep(D.z,D.z+.28,uAge)*(1.-smoothstep(6.,9.,uAge)));
   float dance=.94+.078*sin(17.*uClock+P.z*6.+P.x*8.);
   gl_FragColor=vec4(mix(vec3(.26,.106,.04),C*vec3(2.05,1.7,1.14)*dance,lit),1.);return;
 }
 vec3 V=normalize(cameraPosition*vec3(1.,uMirror,1.)-P);
 vec3 raw=normalize(N+vec3(0.00001));
 vec3 geom=normalize(cross(dFdx(P),dFdy(P))+vec3(1e-12));
 if(dot(geom,V)<0.)geom=-geom;if(dot(raw,geom)<0.)raw=-raw;
 vec3 normal=raw;
 vec3 color=C, glossColor=vec3(1.,.95,.85);
 float shine=.045,hard=24.,ao=1.,snow=0.,trans=0.,edge=0.;
 vec2 uv=P.xz+P.y*vec2(.48,.8);
 vec4 grain=texture(atlas,uv*.85);
 float fissure=grain.g-.5;
 float mottling=n(uv*.34)+.4*n(uv*1.22+.53);
 float winter=uSeason.w;
 if(k==1||k==2||k==3||k==21){
   vec2 p=P.xz+P.y*vec2(.51,.91);
   vec4 crag=texture(atlas,p*.57);vec2 grad=crag.ba-.5;
   float rough=k==1?1.:k==2?.65:k==3?.51:.22;
   vec2 geology=vec2((P.x*.61+P.z*.37)+.297*P.y,P.y*2.35+.31*P.x-.213*P.z);
   vec4 fracture=texture(atlas,geology*.672+.11*crag.r);
   float band=abs(fracture.r-.415);
   normal=normalize(mix(raw,geom,k==1?.58:.09)+rough*vec3(grad.x,grad.x*.35+grad.y*.2,grad.y)*.73+rough*(grain.bga-.5)*.319+rough*(fracture.bag-.5)*.293);
   color*=1.+rough*(.38*(mottling-.69)+.21*(crag.r-.5)+.18*fissure+.168*(grain.r-.5)-.192*(1.-smoothstep(.0,.059,band))+.128*(fracture.r-.5));
   if(k==1||k==3){
     float moss=smoothstep(.961,1.19,mottling*.8+.39*normal.y+fissure*.373+max(0.,.55-P.y)*.37);
     if(k==3)moss*=.39;
     color=mix(color,vec3(.26,.36,.106)*(.46+.75*grain.r+.35*crag.r),moss*.84);
     float wet=1.-smoothstep(.01,.31,P.y+mottling*.065);
     color*=1.-wet*.41;shine+=.18*wet;hard=38.;
   }
   if(k==2)color*=.75+.39*crag.r;
   if(k==21)color*=1.-.24*(1.-smoothstep(.07,.71,D.y))*(1.-crag.r);
   snow=smoothstep(.01,.65,raw.y+mottling*.41-.36);
 }else if(k==4||k==22){
   vec2 bark=vec2(D.x*2.5+.05*sin(D.y*4.3),D.y*.29);vec4 lines=texture(atlas,bark);
   color*=(.68+lines.r*.61+.25*(grain.r-.5))*(.9+.1*sin(92.*D.x+3.*D.y+lines.r*4.));
   normal=normalize(normal+vec3(lines.b-.5,.15*fissure,lines.a-.5)*.38);
   snow=smoothstep(.2,.85,raw.y+.3*mottling-.15);
 }else if(thin){
   float ny=abs(normal.y);
   if(normal.y<0.)normal=-normal;
   normal=normalize(normal+vec3(0.,tree?.66:.42,0.));
   trans=tree?.277:.34;shine=tree?.236:.16;hard=tree?38.:21.;
   if(k==8||k==19){trans=.29;shine=.104;}
   if(k==27){trans=.53;shine=.086;color*=.95+.09*grain.r+.036*sin(D.x*192.);}
   if(k==14){shine=.17;hard=41.;color*=.79+.339*grain.r+.109*fissure+.046*pow(abs(cos(D.x*48.)),5.);}
   if(k==6||k==15||k==16)trans=.48;
   if(tree)color*=.89+.2*grain.r;
   snow=(k==15||k==14)?0.:smoothstep(.17,.89,ny+grain.r*.29)*.88;
 }else if(k==30){
   // Fired tile: concentric eight-point stars outlined in lapis and gold.
   vec2 r=abs(fract(D.xy)-.5);vec2 s=vec2(r.x+r.y,abs(r.x-r.y))*.707107;
   float d=min(max(r.x,r.y),max(s.x,s.y));float line=length(r);
   float border=abs(d-.308);float aa=clamp(fwidth(d)*.57,.003,.045);
   vec3 enamel=mix(C,vec3(.042,.154,.37),1.-smoothstep(.29-aa,.29+aa,d));
   enamel=mix(enamel,vec3(.26,.862,.8),1.-smoothstep(.163-aa,.163+aa,d));
   enamel=mix(enamel,vec3(1.06,.802,.392),1.-smoothstep(.021,.042+aa,min(border,abs(line-.079))));
   float seam=1.-smoothstep(.451,.493,d);
   color=mix(C*.63,enamel,seam)*(.89+.19*grain.r+.096*fissure);
   shine=.59;hard=51.;glossColor=vec3(.68,.93,1.);trans=.098;edge=.053;
   normal=normalize(normal+(grain.bag-.5)*.108);snow=.83*smoothstep(.32,.74,raw.y);
 }else if(k==31||k==32){
   float v=k==31?D.x:.86*(P.x+P.z);float s=k==31?D.y:P.y;
   vec4 lines=texture(atlas,vec2(v*3.71,s*.45)+.038*grain.r);
   if(k==31){color*=.7+.44*lines.r+.16*grain.g+.1*cos(123.*v+.45*lines.r);snow=smoothstep(.04,.85,raw.y+.21*grain.r);}
   else{float pit=n(vec2(v*1.53,s*6.3)+.034*grain.r);color*=.94+.15*lines.r-.68*smoothstep(.689,.77,pit);}
   normal=normalize(normal+(lines.bag-.5)*.24);
 }else if(k==9){
   color*=.86+.22*grain.r+.11*(mottling-.67);
   normal=normalize(normal+(grain.gba-.5)*.085);
   shine=.29;hard=52.;glossColor=vec3(.85,.92,1.);snow=smoothstep(.14,.56,raw.y-.13+.24*grain.r);
 }else if(k==10||k==25){
   shine=k==10?.21:.07;hard=33.;color*=.9+.17*n(vec2(P.x+P.z,P.y*.17)*3.7)+.09*fissure;
   snow=.74*smoothstep(.52,1.,normal.y+.15*mottling);
 }else if(k==11){
   color*=.88+.21*grain.r+.068*fissure;glossColor=vec3(1.,.836,.541);shine=1.54;hard=49.;
   edge=pow(1.-sat(dot(normal,V)),3.)*.28;
   color*=.821+.32*sin(11.*reflect(-V,normal).y+.2)+.083; 
 }else if(k==18){
   float b=sin(D.x*19.+.77*sin(D.x*16.+D.z*13.)+D.z*9.+P.y*4.);
   if(uShore<0.&&D.x>-.287&&D.x<.336&&b>.311&&color.r>.41)color=mix(color,vec3(1.,.937,.81),.9);
   if(uShore>=0.)color+=vec3(.21,.194,.131)*pow(max(0.,dot(normal,normalize(V+sunDir))),8.)+vec3(.04,.057,.082)*b;
   gl_FragColor=vec4(color*(.46+.58*abs(normal.y)),1.);return;
 }
 if(k==20){
   float st=n(vec2(D.x*2.7,D.y*.52+uClock*.85));
   color=mix(vec3(.22,.53,.65),vec3(.97,1.,1.04),sat(.64*st+D.y*.56+.14*grain.r));
   if(st<.12)discard;
 }
 color=mix(color,vec3(.88,.937,1.)*(.95+.11*grain.r),winter*snow);
 float nl=dot(normal,sunDir), hemi=sat(.46+.54*normal.y);
 float lit=shadeAt(P,normal,nl);
 float lambert=sat((nl+.117)/1.117);
 float back=pow(max(0.,dot(V,-sunDir)),3.);
 float translucence=trans*(.62+1.18*back)*(1.38-lambert);
 float refl=sat(dot(normal,normalize(V+sunDir)));
 float spec=shine*pow(refl,hard);
 float fres=pow(1.-sat(dot(normal,V)),4.);
 float horizontal=1.-abs(normal.y);
 float height=smoothstep(-.025,.76,P.y);
 ao*=.75+height*.25;
 if(P.y<.17)ao*=.73+.27*smoothstep(-.04,.14,P.y);
 if(k==14||k==15)ao=.96;
 vec3 fill=mix(vec3(.381,.424,.487),vec3(.677,.735,.845),hemi);
 if(thin)fill*=.9;
 fill+=vec3(.053,.049,.032)*(1.-hemi);fill*=.91+.12*height;
 fill*=mix(vec3(1.),vec3(.80,.73,.8),uDusk);
 fill*=mix(vec3(1.),vec3(.29,.4,.61),uNight);
 vec3 direct=sunWash*(lambert*.88+translucence);
 float rim=pow(1.-sat(dot(normal,V)),3.7)*sat(nl+.21);
 vec3 outCol=color*(fill*ao+lit*direct)+lit*(spec*glossColor+rim*.168+vec3(1.,.97,.64)*trans*(.04+.045*back)*lambert)*sunWash;
 outCol+=edge*glossColor*(.24+.76*lit)+fres*vec3(.035,.044,.055);
 if(k==11)outCol+=color*(.056+uNight*.264);
 if(k==30)outCol+=color*vec3(.18,.26,.34)*(.51+uNight);
 if(k==17)outCol+=color*.16;
 if(k==12||k==13){
   float lantern=k==13?1.:.15+.79*uGlass;
   float flicker=.98+.018*sin(uClock*4.+P.z*6.);
   outCol=mix(outCol,color*vec3(1.94,1.51,1.12)*flicker,sat(.27*lantern+.53*uDusk+.93*uNight+uFire*.68+lantern*.17));
   if(k==13)outCol+=color*.46;
 }
 if(uNight+uDusk+uFire+uGlass>.02){
   vec3 irradiance=vec3(0.);
   for(int j=0;j<8;j++){
     vec3 diff=lamps[j].xyz-P;float d2=dot(diff,diff);
     float attenuation=(.27+.73*max(0.,dot(normal,diff)*inversesqrt(.001+d2)))/(.115+d2*2.8);
     irradiance+=vec3(1.,.51,.16)*lamps[j].w*attenuation;
   }
   outCol+=(color+.19)*irradiance*(.05+.31*uDusk+.67*uNight+.56*uFire+.13*uGlass);
 }
 if(uMirror<0.)outCol*=.97;
 outCol=mix(outCol,skyLight,.024+.025*smoothstep(-1.,3.5,-P.z));
 gl_FragColor=vec4(outCol,1.);
}`;
// Screen-projected reflection, refracted koi and a mirrored sky. The water has
// three scales of small waves, with local circular swells written by the visitor.
const waterVS=`varying vec3 surf;
void main(){surf=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(surf,1.);}`;
const waterFS=commonGL+`
varying vec3 surf;
uniform sampler2D imageWater,imageKoi,shallows;
uniform vec4 circles[10];
uniform float uPitch;
void main(){
 vec3 v=normalize(cameraPosition-surf);
 vec2 uv=gl_FragCoord.xy/uRes,p=surf.xz;
 float t=uClock;
 vec4 shore=texture(shallows,p/20.+.5);
 float closeToLand=shore.r;
 vec4 wa=texture(atlas,p*vec2(.154,.26)+t*vec2(-.008,.007));
 vec4 wb=texture(atlas,p.yx*vec2(.341,.207)+vec2(-t*.020,-t*.003));
 vec4 wc=texture(atlas,p*vec2(.052,.082)-vec2(t*.002,-t*.008));
 vec4 wd=texture(atlas,p*vec2(.57,.91)+vec2(t*.018,t*.037));
 vec2 w=(wa.ba-.5)*.48+(wb.ab-.5)*.33+(wc.ba-.5)*.33+(wd.ba-.5)*.21;
 float wave=0.;vec2 ripple=vec2(0.);
 for(int j=0;j<10;j++){
    vec4 c=circles[j];float age=t-c.z;
    if(age<3.8&&age>0.){
     vec2 d=p-c.xy;float r=length(d);float x=r-(age*1.07+.02);
     float envelope=exp(-abs(x+.14)*5.6)*smoothstep(0.,.08,age)*(1.-smoothstep(.09,2.85,age))*c.w;
     float val=cos(x*38.)*envelope;
     ripple+=val*d/max(r,.001);wave+=val;
    }
 }
 vec2 undisturbed=w;
 w+=ripple*1.38;
 vec2 dF=vec2((wa.r-.5)*.72+(wb.g-.5)*.24,(wb.r-.5)*.52+(wa.g-.5)*.21);
 vec2 opt=vec2(w.x*.011,w.y*.012)+dF*.0065;
 vec2 reflectedUV=clamp(uv+opt,vec2(.002),vec2(.998));
 vec4 reflection=texture(imageWater,reflectedUV);
 vec4 fish=texture(imageKoi,clamp(uv+opt*.49,vec2(0.),vec2(1.)));
 vec2 wind=vec2(.0018*t,.0007*t);
 // Mist folds back on itself, on a different stretch of sky for each island.
 vec2 ray=vec2(-v.x,v.z);
 vec2 sc=(uv-.5)*vec2(uRes.x/uRes.y,1.);
 vec2 cloudUV=sc*vec2(.584,.967)+ray*.30+wind+vec2(.655,.261)+uChapter*vec2(.19,.426);
 vec2 wrinkle=vec2(n(cloudUV*.876),n(cloudUV*1.3+.514))-.5;
 cloudUV+=.12*wrinkle+.19*opt+vec2(.0,.003*wa.r);
 float billow=n(cloudUV*.699+vec2(-.1,.07));
 float cloud2=n(cloudUV*1.76+wind+.271);
 float cloud3=n(cloudUV*3.8+vec2(.213,.475));
 float cloud4=n(cloudUV*7.3+.29);
 float band=n(vec2(sc.x*.677,sc.y*1.11)+wind+vec2(.74,.09)+ray*.27);
 float banks=.391*billow+.224*cloud2+.165*cloud3+.065*cloud4+.155*band;
 float lint=n(p*vec2(.145,.39)+wind*4.+.015*w);
 float bg=sat(uv.y*.864+.114+.017*wa.r-.16*(v.y-uPitch));
 vec3 water=mix(lakeFloor,lakeBody,smoothstep(.03,.775,bg));
 water=mix(water,skyLight,.426*smoothstep(.492,1.12,bg));
 float fog=(.12+1.10*smoothstep(.28,1.,bg));
 float mist=smoothstep(.412,.825,banks+.026*wrinkle.x)*fog;
 vec2 ro=(uv-vec2(.758,.68))*vec2(4.2,2.6);
 float rays=exp(-dot(ro,ro));
 water+=(banks-.45)*.204*fog+.029*(lint-.51)+.027*(wa.r+wc.r-1.)+.013*(wb.g-.5);
 water=mix(water,cloudLight,clamp(.754*mist+.24*rays*(.19+.85*banks),0.,.886));
 water+=skyLight*(.038*w.y+.036*w.x+.024*(wb.r-.5))+.019*(wd.r-.5);
 if(uShore==3.||uShore==4.||uShore==1.){
   // A broken column of light cast by the reflected moon / low sun. It lives
   // under the actual island reflection so the silhouettes can interrupt it.
   bool moon=uShore==3.;
   vec2 axis=vec2(moon?-.324:.351,moon?.766:.731);
   vec2 h=vec2(uv.x-.5-axis.x,uv.y-axis.y);h.x*=uRes.x/uRes.y;
   vec2 rr=h+opt*vec2(1.03,2.1);float halo=exp(-10.*length(rr));
   vec3 tint=moon?vec3(.652,.841,1.17):vec3(1.36,.774,.342);
   float column=exp(-abs(h.x)*17.)*smoothstep(-.91,-.07,h.y)*(1.-smoothstep(.0,.19,h.y));
   float specks=smoothstep(.59,.83,.5+.46*w.y+.187*wd.r+.16*(wa.r-wb.r));
   float disk=1.-smoothstep(.035,.04,length(rr));
   if(moon)disk*=smoothstep(.028,.037,length(rr-vec2(.014,.009)));
   if(uShore==1.)disk=0.;
   water+=tint*(halo*(moon?.31:.45)+disk*(moon?.69:.56)+column*(.077+.641*specks*specks))*(uShore==1.?.48-.31*uNight:1.);
 }
 water+=vec3(.0,.055,.062)*smoothstep(.02,.3,closeToLand)*(1.-closeToLand);
 water=mix(water,lakeFloor*vec3(.51,.79,.72),.76*closeToLand);
 float vis=.628+.117*cos(p.x*1.42+t*.7);
 water=mix(water,fish.rgb*.95+water*.20,fish.a*vis);
 float reflectionStrength=(.88-.12*uv.y)*(1.-.41*fish.a);
 water=water*(1.-reflectionStrength*reflection.a)+reflection.rgb*reflectionStrength*vec3(.71,.78,.81);
 water*=1.-.19*shore.g;
 vec4 spec=texture(atlas,p*vec2(.73,1.33)+vec2(t*.015,-t*.029));
 float crest=dot(undisturbed+.092*ripple,vec2(.76,1.1))+.22*wb.r+.146*wa.r+.32*spec.g+.33*(wd.b-.5);
 float glitter=smoothstep(.613,.856,crest)*(.27+.73*smoothstep(.35,.76,wd.r));
 float glint=glitter*(.19+.278*uv.y+.91*rays)*(.976-.51*reflection.a);
 water+=glint*mix(vec3(1.11,1.19,1.33),vec3(.62,.78,1.2),uNight);
 water+=vec3(1.,1.01,1.1)*(.141*max(wave,0.)+.15*pow(sat(abs(wave)),4.));
 water+=.012*(grit(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(water,1.);
}`;
const screenVS=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const blurFS=`uniform sampler2D tex;uniform vec2 stepXY;uniform float firstPass;varying vec2 vUv;
vec3 sampleAt(vec2 off){vec3 c=texture(tex,vUv+stepXY*off).xyz;float m=max(c.r,max(c.g,c.b));return mix(c,c*smoothstep(.62,1.24,m),firstPass);}
void main(){vec3 s=sampleAt(vec2(0.))*.2;
 s+=.13*(sampleAt(vec2(1.,1.))+sampleAt(vec2(-1.,1.))+sampleAt(vec2(1.,-1.))+sampleAt(vec2(-1.)));
 s+=.07*(sampleAt(vec2(2.,0.))+sampleAt(vec2(-2.,0.))+sampleAt(vec2(0.,2.))+sampleAt(vec2(0.,-2.)));
 gl_FragColor=vec4(s,1.);}`;
const postFS=commonGL+`
varying vec2 vUv;
uniform sampler2D image,depths,glow,fog;
uniform float nearD,farD,focalPixels,quality;
float depthAt(vec2 p){float z=texture(depths,p).r;return nearD*farD/(farD-z*(farD-nearD));}
// Compare opposing depth samples. Locally planar pairs cancel so the lake and
// long slopes stay clear while pebbles, joints and leaves cast contact shade.
float occlusion(vec2 uv){
 float z=depthAt(uv);float px=focalPixels/z;
 float v=grit(floor(gl_FragCoord.xy));
 float a=v*3.14159;vec2 q=vec2(cos(a),sin(a));
 float occ=0.;
 for(int j=0;j<8;j++){
   float r=(.026+(.37/8.)*(float(j)+v));vec2 u=q*max(1.7,r*px)/uRes;
   vec2 diff=vec2(z-depthAt(uv+u),z-depthAt(uv-u));
   vec2 o=diff*inversesqrt(diff*diff+vec2(r*r))*(1.-smoothstep(vec2(.08),vec2(.73),abs(diff)));
   occ+=max(0.,o.x+o.y-.055);
   q=mat2(-.739,.674,-.674,-.739)*q;
 }
 return max(.56,1.-occ*.056);
}
void main(){
 vec2 uv=vUv;vec2 dv=uv-.5;
 vec3 c=texture(image,uv).rgb;
 float ao=occlusion(uv);
 c*=vec3(ao,ao,mix(ao,1.,.17));
 vec3 a=texture(glow,uv).rgb,b=texture(fog,uv).rgb;
 c+=(a*.129+b*.222)*(1.+.65*uNight);
 c+=vec3(.022,.027,.044)*(1.-smoothstep(.0,.65,dot(c,vec3(.33))));
 float br=dot(c,vec3(.24,.62,.14));c=mix(vec3(br),c,1.056);
 c=(c-.395)*1.037+.395;
 vec3 over=max(c-.781,0.);c=min(c,vec3(.781))+.246*(1.-exp(-over*4.95));
 c*=1.-.39*dot(dv,dv);
 c+=.015*(grit(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(c,1.);
}`;
