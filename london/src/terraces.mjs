// GREAT GEORGE STREET • the north and west walls of Parliament Square
// Plan: © OpenStreetMap contributors, ODbL 1.0, local XML work/w and the
// Greater London extract (17 December 2026) for the park trees only. See
// tools/terracesSurvey.py for projection, relation members and simplification.
// Heights are estimates; elevations and ornament are drawn interpretations.
import * as T from 'three';
import {LitMatte} from './pbr.mjs';
const {PI,cos,sin,hypot,round,min,max,ceil}=Math, TAU=PI*2;

// Generated plan: R78284, R78291, R8244903 and their inner rings, followed
// by W39811548 etc. Ring order in XZ: positive exterior, negative courtyard.

const treasury=[[-205.19,-109.66],[-204.94,-115.68],[-196.28,-115.34],[-196.35,-113.36],[-146.24,-111.46],[-146.15,-113.51],[-137.48,-113.15],[-137.84,-104.39],[-139.91,-104.47],[-140.92,-77.64],[-139.04,-77.58],[-139.2,-73.57],[-137.35,-73.5],[-138.04,-55.88],[-139.89,-55.95],[-140.05,-52.0],[-141.9,-52.06],[-142.92,-25.22],[-140.85,-25.14],[-141.22,-16.38],[-149.89,-16.73],[-149.83,-18.72],[-154.15,-18.89],[-199.94,-20.63],[-200.02,-18.66],[-208.7,-19.02],[-208.45,-24.99],[-223.47,-25.57],[-223.5,-24.72],[-241.55,-25.39],[-241.52,-26.26],[-256.51,-26.83],[-256.75,-20.81],[-265.43,-21.17],[-265.35,-23.15],[-315.46,-25.04],[-315.53,-23.04],[-324.21,-23.4],[-324.12,-25.37],[-341.13,-26.01],[-341.08,-27.12],[-345.95,-28.39],[-348.86,-31.47],[-349.7,-34.19],[-349.69,-36.51],[-351.02,-36.57],[-350.11,-60.02],[-351.96,-60.09],[-351.81,-64.07],[-353.66,-64.13],[-352.98,-81.75],[-351.13,-81.68],[-350.98,-85.65],[-349.12,-85.59],[-348.21,-108.98],[-346.91,-108.93],[-345.64,-113.75],[-342.55,-116.65],[-339.9,-117.45],[-337.56,-117.48],[-337.5,-118.78],[-320.52,-118.11],[-320.44,-120.17],[-311.77,-119.81],[-311.85,-117.75],[-261.76,-115.85],[-261.67,-117.83],[-253.0,-117.48],[-253.25,-111.49],[-238.24,-110.92],[-238.2,-111.77],[-220.14,-111.1],[-220.18,-110.23]];
const treasuryCourts=[[[-313.93,-89.3],[-315.23,-53.56],[-284.9,-52.47],[-283.6,-88.2]],[[-190.39,-49.0],[-157.65,-47.8],[-157.24,-58.76],[-162.14,-58.94],[-164.73,-60.56],[-166.05,-62.66],[-165.81,-69.22],[-163.18,-72.01],[-161.66,-72.65],[-158.73,-72.55],[-158.64,-74.62],[-156.66,-74.54],[-156.33,-83.47],[-189.06,-84.67]],[[-213.54,-48.89],[-208.55,-55.17],[-205.76,-62.68],[-205.42,-70.68],[-207.59,-78.39],[-209.56,-81.89],[-212.05,-85.05],[-218.36,-90.0],[-225.9,-92.76],[-229.88,-93.23],[-237.87,-92.27],[-245.15,-88.88],[-248.31,-86.38],[-252.8,-80.84],[-256.08,-72.1],[-256.47,-69.22],[-255.97,-62.75],[-252.52,-54.08],[-246.16,-47.22],[-240.72,-44.13],[-234.69,-42.45],[-231.87,-42.12],[-225.33,-42.76],[-216.71,-46.42]],[[-210.98,-100.3],[-211.75,-97.64],[-205.84,-92.81],[-200.2,-85.09],[-197.41,-85.8],[-196.86,-99.75]],[[-208.21,-41.68],[-214.09,-37.7],[-213.48,-34.78],[-199.44,-34.23],[-198.88,-48.33],[-201.67,-49.17]],[[-264.3,-50.66],[-264.84,-36.76],[-250.99,-36.23],[-250.04,-38.9],[-256.55,-44.28],[-261.78,-51.49]],[[-248.13,-101.74],[-262.28,-102.27],[-262.82,-88.58],[-260.27,-87.73],[-255.85,-93.13],[-247.73,-99.17]],[[-316.23,-97.84],[-302.71,-97.26],[-302.25,-107.74],[-315.77,-108.32]]];
const foreign=[[-152.16,-230.44],[-152.22,-231.36],[-140.84,-232.08],[-139.91,-220.63],[-140.84,-220.56],[-138.85,-192.81],[-137.16,-192.91],[-135.6,-173.35],[-137.03,-173.2],[-135.04,-145.48],[-134.14,-145.56],[-133.06,-133.72],[-143.78,-133.06],[-143.84,-134.13],[-173.06,-135.29],[-173.11,-133.92],[-186.43,-134.38],[-186.41,-135.52],[-218.51,-136.79],[-218.56,-135.58],[-235.82,-136.43],[-235.8,-137.55],[-267.6,-138.65],[-267.67,-137.6],[-280.85,-137.99],[-280.82,-139.21],[-311.65,-140.31],[-311.71,-138.98],[-329.02,-139.7],[-328.96,-140.62],[-339.7,-140.91],[-339.38,-151.88],[-341.12,-151.96],[-340.2,-175.04],[-338.37,-174.96],[-337.91,-186.3],[-336.26,-186.23],[-335.47,-189.78],[-333.36,-192.67],[-330.57,-194.14],[-327.25,-194.61],[-327.22,-195.77],[-314.18,-195.42],[-314.31,-190.55],[-308.8,-190.42],[-307.17,-225.97],[-309.49,-226.06],[-308.85,-242.98],[-291.74,-242.29],[-291.91,-235.96],[-259.93,-234.89],[-259.87,-236.28],[-251.72,-236.07],[-251.76,-234.44],[-231.65,-233.79],[-231.57,-236.09],[-215.28,-235.49],[-215.38,-233.02],[-194.98,-232.27],[-194.86,-235.06],[-187.63,-234.77],[-187.72,-232.3],[-186.58,-233.53],[-183.1,-233.56],[-181.38,-230.93],[-181.35,-229.17]];
const foreignCourts=[[[-262.76,-160.34],[-233.67,-159.25],[-233.58,-161.45],[-217.35,-161.01],[-217.37,-158.73],[-189.4,-157.91],[-188.86,-173.89],[-190.54,-173.99],[-189.67,-192.96],[-187.99,-192.91],[-187.43,-209.76],[-261.16,-212.53]],[[-174.99,-192.4],[-157.96,-191.64],[-157.41,-209.55],[-174.42,-209.99]],[[-176.29,-156.01],[-149.56,-154.77],[-151.09,-173.2],[-175.36,-174.06]],[[-294.73,-193.47],[-275.78,-192.81],[-275.05,-212.95],[-293.9,-213.56]]];
const centre=[[-273.08,96.6],[-330.67,97.7],[-331.14,72.37],[-327.93,72.15],[-328.19,67.46],[-330.92,65.46],[-333.56,65.52],[-334.31,37.3],[-289.79,35.53],[-284.84,36.33],[-273.03,46.35]];
const centreCourts=[[[-304.74,81.69],[-292.22,81.49],[-292.53,61.8],[-305.06,61.99]]];
const guild=[[-226.36,94.68],[-227.0,96.37],[-255.91,102.84],[-256.59,102.28],[-259.04,88.47],[-260.39,88.82],[-260.99,85.45],[-259.69,85.2],[-261.58,74.67],[-261.34,53.37],[-234.31,48.3],[-231.9,62.33],[-230.99,62.32],[-230.21,67.48],[-229.3,67.3],[-228.2,73.61],[-229.11,73.63],[-228.23,78.97],[-228.97,79.45]];
const surveyors=[[-248.61,-0.99],[-242.02,-0.61],[-241.84,-1.92],[-238.15,-1.82],[-238.26,-0.4],[-233.68,-0.17],[-234.63,20.17],[-232.99,36.65],[-239.45,38.16],[-241.87,39.17],[-247.21,39.81],[-252.74,37.84],[-252.74,33.04],[-261.28,33.12],[-261.13,31.35],[-259.73,12.04],[-249.28,12.07]];
const eleven=[[-258.76,-1.46],[-248.61,-0.99],[-249.28,12.07],[-259.73,12.04]];
const eight=[[-282.92,-2.6],[-258.76,-1.46],[-259.73,12.04],[-261.13,31.35],[-286.49,29.94],[-283.76,8.75]];
const engineers=[[-289.79,35.53],[-337.44,37.42],[-337.49,26.35],[-334.75,26.41],[-334.34,6.25],[-337.55,6.11],[-337.11,-5.06],[-282.92,-2.6],[-283.76,8.75],[-288.17,8.22],[-289.39,16.46],[-285.14,17.26],[-286.49,29.94],[-289.73,29.68]];
const parliament=[[-70.97,-60.86],[-70.51,-30.02],[-69.91,-12.33],[-70.66,-11.94],[-76.85,-12.03],[-78.35,-10.98],[-81.66,-11.1],[-82.15,-11.62],[-92.62,-11.25],[-95.52,-14.03],[-95.76,-29.03],[-95.76,-59.98]];
const derby=[[-95.76,-59.98],[-95.38,-104.14],[-71.63,-104.62],[-70.97,-60.86]];
const lion=[[-95.01,-114.76],[-94.92,-120.44],[-82.03,-120.56],[-79.1,-120.59],[-79.11,-121.89],[-76.19,-121.92],[-76.13,-114.91]];
const white=[[-94.92,-120.44],[-94.94,-131.3],[-82.05,-131.58],[-82.03,-120.56]];
const brick=[[-94.94,-131.3],[-95.34,-143.44],[-82.22,-143.64],[-82.05,-131.58]];
const richmond=[[-27.39,-180.41],[-32.79,-180.38],[-34.19,-179.39],[-34.19,-178.38],[-40.12,-178.24],[-40.35,-195.72],[-41.59,-197.08],[-59.3,-196.93],[-60.57,-195.27],[-62.22,-195.21],[-62.26,-176.54],[-53.42,-176.47],[-53.42,-178.27],[-50.33,-178.3],[-50.37,-170.42],[-45.93,-170.56],[-44.57,-169.36],[-44.55,-167.43],[-45.82,-166.39],[-61.53,-166.11],[-61.66,-155.22],[-62.57,-155.19],[-62.55,-150.43],[-53.37,-150.64],[-53.38,-151.39],[-51.36,-151.44],[-51.26,-144.03],[-48.07,-144.15],[-46.85,-142.82],[-46.8,-140.98],[-47.85,-139.84],[-51.83,-139.75],[-51.69,-134.85],[-55.78,-134.74],[-55.73,-127.61],[-56.71,-127.59],[-56.62,-122.54],[-63.25,-122.44],[-63.21,-118.97],[-65.82,-118.92],[-65.85,-121.04],[-70.44,-120.89],[-70.55,-124.35],[-74.54,-124.2],[-76.21,-125.7],[-76.25,-127.39],[-75.06,-128.78],[-75.52,-160.19],[-79.37,-160.26],[-79.54,-146.3],[-95.3,-146.48],[-95.17,-168.36],[-82.62,-168.28],[-82.6,-169.76],[-81.49,-170.1],[-81.25,-171.52],[-79.86,-171.2],[-79.18,-172.48],[-75.44,-175.53],[-75.77,-196.92],[-77.04,-197.53],[-77.91,-196.84],[-82.92,-196.71],[-82.9,-191.38],[-91.88,-191.46],[-92.16,-212.61],[-80.06,-212.8],[-80.05,-211.87],[-62.84,-211.98],[-62.84,-212.76],[-45.8,-212.71],[-45.75,-211.65],[-26.75,-211.53],[-26.76,-212.5],[-15.15,-212.6],[-14.95,-193.36],[-23.87,-193.22],[-23.95,-196.61],[-27.68,-196.52]];
const turret=[[-34.19,-178.38],[-34.19,-179.39],[-32.79,-180.38],[-27.39,-180.41],[-26.74,-180.41],[-25.67,-179.39],[-25.63,-177.51],[-26.65,-176.56],[-33.05,-176.44],[-34.2,-177.42]];
const arch=[[-145.38,-134.21],[-146.24,-111.46],[-150.5,-111.63],[-149.64,-134.39]];
const rotunda=[[-95.52,-14.03],[-95.55,-16.97],[-93.18,-19.42],[-90.4,-19.58],[-88.03,-17.29],[-87.77,-13.79],[-89.55,-11.36],[-92.62,-11.25]];
const lanternW=[[-263.56,-26.75],[-261.85,-28.33],[-259.51,-28.25],[-257.91,-26.53],[-258.0,-24.2],[-259.73,-22.61],[-262.07,-22.7],[-263.66,-24.41]];
const lanternE=[[-206.86,-24.49],[-205.14,-26.07],[-202.8,-25.98],[-201.21,-24.26],[-201.3,-21.93],[-203.02,-20.34],[-205.36,-20.44],[-206.95,-22.15]];
const corner=[[-149.89,-16.73],[-149.53,-25.48],[-140.85,-25.14],[-141.22,-16.38]];
const cornerN=[[-146.51,-104.75],[-146.15,-113.51],[-137.48,-113.15],[-137.84,-104.39]];
const entry=[[-140.05,-52.0],[-150.52,-52.37],[-149.54,-77.97],[-139.04,-77.58]];
const towerW=[[-265.07,-29.93],[-256.39,-29.58],[-256.75,-20.81],[-265.43,-21.17]];
const towerE=[[-208.33,-27.77],[-199.68,-27.41],[-200.02,-18.66],[-208.7,-19.02]];
const india=[[-327.22,-195.77],[-314.18,-195.42],[-314.54,-182.5],[-327.57,-182.85]];
const indiaN=[[-308.85,-242.98],[-291.74,-242.29],[-292.22,-225.52],[-309.49,-226.06]];
const office=[[-95.76,-29.03],[-95.76,-59.98],[-70.97,-60.86],[-70.83,-51.72],[-77.81,-51.71],[-77.18,-29.42]];
const riser=[[-95.71,-24.73],[-95.76,-29.03],[-82.26,-29.37],[-82.36,-25.13]];
const cornerHouse=[[-95.71,-24.73],[-82.36,-25.13],[-82.15,-11.62],[-89.55,-11.36],[-87.77,-13.79],[-88.03,-17.29],[-90.4,-19.58],[-93.18,-19.42],[-95.55,-16.97]];
const two=[[-85.73,-67.97],[-85.78,-60.32],[-95.76,-59.98],[-95.69,-67.79]];
const three=[[-85.73,-67.97],[-95.69,-67.79],[-95.62,-75.69],[-85.93,-75.92]];
const derbyHouse=[[-95.49,-90.92],[-83.59,-91.25],[-83.6,-76.0],[-95.62,-75.69]];
const gate=[[-71.63,-104.62],[-71.43,-91.59],[-95.49,-90.92],[-95.38,-104.14]];
const tavern=[[-78.35,-10.98],[-81.66,-11.1],[-82.15,-11.62],[-82.26,-29.37],[-77.18,-29.42],[-77.81,-51.71],[-70.83,-51.72],[-70.51,-30.02],[-69.91,-12.33],[-70.66,-11.94],[-76.85,-12.03]];
const row=[[-83.6,-76.0],[-83.59,-91.25],[-71.43,-91.59],[-70.97,-60.86],[-85.78,-60.32],[-85.93,-75.92]];
const railways=[[[-199.6,-14.14],[-181.09,-13.57]],[[-167.66,-13.15],[-149.24,-12.39]],[[-130.79,-62.82],[-131.77,-34.32]],[[-130.58,-67.44],[-129.55,-92.43]],[[-135.23,-221.32],[-132.23,-189.59]],[[-131.37,-179.51],[-128.91,-141.76]],[[-95.75,-60.44],[-96.67,-60.46],[-97.01,-60.24],[-97.18,-28.94],[-95.76,-29.03]],[[-227.02,82.26],[-224.95,94.0],[-225.29,95.61],[-226.0,96.9],[-226.84,97.82],[-228.29,98.55],[-256.01,103.97],[-258.23,103.16],[-258.64,101.99],[-261.03,88.95],[-260.39,88.82]],[[-260.99,85.45],[-261.63,85.59],[-263.01,74.86],[-262.85,53.33]]];
const park=[[-553.3,9.4],[-552.8,-75.8],[-552.5,-45.9],[-549.8,-62.0],[-548.9,-89.6],[-542.3,-12.4],[-539.5,-96.2],[-538.4,-62.5],[-536.7,-49.7],[-534.3,5.1],[-528.9,-21.1],[-527.7,-80.6],[-525.0,-62.3],[-520.1,-95.3],[-516.1,-118.1],[-515.3,1.6],[-507.4,-58.5],[-506.1,-100.9],[-504.6,-119.8],[-500.0,-28.3],[-495.7,-44.5],[-493.8,-101.2],[-492.2,-4.2],[-490.3,11.6],[-476.9,-6.7],[-476.7,-98.8],[-476.6,-111.6],[-472.2,-33.6],[-472.0,-46.6],[-471.8,9.8],[-465.3,-51.2],[-464.3,-10.0],[-464.1,-29.2],[-463.9,-90.0],[-462.7,-111.7],[-458.8,13.2],[-457.3,-74.6],[-455.8,4.9],[-452.7,-35.4],[-451.7,-102.7],[-447.6,-13.3],[-445.6,-119.8],[-440.0,-58.0],[-439.5,5.6],[-439.1,-107.0],[-435.9,-46.0],[-433.0,-16.7],[-431.0,-74.6],[-430.9,-65.2],[-430.4,-123.1],[-426.8,0.0],[-425.5,10.8],[-420.2,-123.3],[-420.1,-24.6],[-418.2,1.2],[-411.5,-111.1],[-406.6,-31.0],[-400.5,-69.5],[-400.4,-78.8],[-398.2,-144.4],[-391.4,-116.0],[-390.7,-149.5],[-389.1,-37.7],[-386.3,-124.8],[-378.4,-83.2],[-378.3,-62.6],[-377.9,-99.9],[-376.5,-45.7],[-376.1,-112.1],[-374.4,-80.6],[-372.4,-149.8],[-370.5,-126.2],[-370.1,-135.1]];
export const terracesOmit=[39811548,86101218,232703591,113081337,31116957,114715680,46138969,547238388,547238387,547238386,31117518,1490173182,547238381];
export const terracesBlocks=[treasury,foreign,centre,guild,surveyors,eleven,eight,engineers,parliament,derby,lion,white,brick,richmond,turret];


const W=0xffffff, stone=0xd7cbb9, pale=0xe9dfcd, cream=0xf4ecde, ash=0xb4a893,
  grime=0x8a8178, slate=0x494e56, lead=0x666b72, iron=0x23282c, bronze=0x4b453e,
  brass=0xc09a5c, red=0x924d38, green=0x173c36, claret=0x651c26, blue=0x203942;
const dist=(a,b)=>hypot(b[0]-a[0],b[1]-a[1]);
const mean=p=>p.reduce(([x,z],[a,b])=>[x+a/p.length,z+b/p.length],[0,0]);
const between=(a,b,s)=>[a[0]+s*(b[0]-a[0]),a[1]+s*(b[1]-a[1])];
const end=(p,i)=>p[(i+1)%p.length];
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
const stretch=(r,k)=>{const m=mean(r);return r.map(a=>between(m,a,k))};
const count=(len,pitch=3.2)=>max(1,round(len/pitch));
function street(a,b){
 const u=(b[0]-a[0])/dist(a,b),v=(b[1]-a[1])/dist(a,b);
 return (x,z)=>[a[0]+u*x-v*z,a[1]+v*x+u*z];
}
// A surveyed upper-floor way, not a block across King Charles Street. Leave
// all three passages free. The central opening sits over the carriageway.
const archLine=street(arch[1],arch[0]),archSpan=dist(arch[0],arch[1]);
const piers=[[.625,1.25],[5.61,1.82],[archSpan-5.61,1.82],[archSpan-.625,1.25]];
for(const [x,w] of piers)terracesBlocks.push(rect(x,-2.13,w,4.26).map(p=>archLine(...p)));
for(const path of railways)for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i],w=dist(a,b),line=street(a,b);
 terracesBlocks.push(rect(w*.5,0,w,.27).map(p=>line(...p)));
}

// One opaque Lambert pass. The book's fourth channel describes the glazing
// (and openwork) instead of blending. Room-by-room occupancy, blinds, warm
// pools of shop light, a reflected cornice line and weathering all share it.
function paint(ctx,night){
 const book=ctx.tex('terraces');book.anisotropy=6;
 const mat=new LitMatte({side:T.DoubleSide,vertexColors:true});
 mat.name='Terraces • Portland stone, soot, lead and mahogany';
 mat.customProgramCacheKey=()=> 'westminster-terraces-1';
 mat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{trBook:{value:book},trNight:night});
  sh.vertexShader=`attribute vec3 page;varying vec3 tr,site;\n`+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   tr=page;site=position;`);
  sh.fragmentShader=`uniform sampler2D trBook;uniform float trNight;varying vec3 tr,site;
   float trHash(vec2 p){vec3 u=fract(p.xyx*vec3(.1031,.103,.0973));u+=dot(u,u.yzx+33.33);return fract((u.x+u.y)*u.z);}
   `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float k=floor(tr.z+.0001), ad=fract(tr.z), dusk=trNight;
   vec2 cell=fract(tr.xy);
   vec3 trEye=normalize(cameraPosition-site);
   vec3 trNormal=normalize(cross(dFdx(site),dFdy(site)));
   if(k>=0.){
    // Padded, locally repeating pages. Differentiate continuous coordinates
    // before fract(), avoiding seams and bleeding at grazing incidence.
    vec2 size=vec2(240.,304.), origin=vec2(mod(k,8.)*256.,(5.-floor(k/8.))*320.);
    if(k>=50.){size=vec2(496.,64.);origin=vec2(floor((k-50.)*.25)*512.,320.+(3.-mod(k-50.,4.))*80.);}
    vec2 rat=1./vec2(2048.,1920.);
    vec2 dx=dFdx(tr.xy)*size,dy=dFdy(tr.xy)*size;
    float mip=min(1.,22./max(.01,max(length(dx),length(dy))));
    vec4 pigment=textureGrad(trBook,(origin+8.+cell*size)*rat,dx*mip*rat,dy*mip*rat);
    bool cut=k==25.||k==42.||k==43.;
    if(cut&&pigment.a<.42)discard;
    float pick=trHash(floor(tr.xy)+vec2(ad*174.7,ad*391.3));
    float pane=clamp((1.-pigment.a)*2.02,0.,1.);
    vec3 skin=pigment.rgb*(.926+.134*pick);
    if(cut)pane=0.;
    if(pane>.005){
     bool store=k==20.||k==21.||k==22.||k==30.;
     float lease=trHash(floor(tr.xy)+ad*59.);
     float occupancy=store?.82:step(.601,pick)*(.22+.81*lease);
     vec3 refl=reflect(-trEye,trNormal);
     float angle=abs(dot(refl,trNormal));
     float slope=dot(vec2(-trNormal.z,trNormal.x),trEye.xz);
     vec2 room=cell-clamp(vec2(slope,trEye.y)*.193/max(.24,angle),-.34,.34);
     float hem=1.-.858*lease*lease;
     float shade=store?0.:smoothstep(hem,hem+.014,cell.y-.064*trEye.y);
     float slats=.9+.1*cos(181.*cell.y);
     float bay=smoothstep(.125,.301,room.x)*(1.-smoothstep(.67,.869,room.x));
     float cornice=.44+.56*smoothstep(.02,.31,1.-cell.y);
     float lighting=(.28+.72*bay)*cornice;
     // A soft impression of the facing street in the glass. The skyline
     // slides across the panes in world space; curtains stay in the room.
     vec3 reflected=site+refl*(21./max(.349,angle));
     float run=dot(reflected.xz,vec2(-trNormal.z,trNormal.x));
     float roof=16.+6.*trHash(vec2(floor(run*.063),31.));
     float sky=smoothstep(roof-2.,roof+1.45,reflected.y);
     vec2 opposite=abs(fract(vec2(run*.318,reflected.y*.233))-.5);
     float silhouette=.49+.51*smoothstep(.21,.32,max(opposite.x,opposite.y));
     vec3 cool=mix(vec3(.068,.061,.055)*silhouette,vec3(.059,.097,.147),sky);
     cool*=.11+.75*pick+.98*pow(1.-angle,2.);
     float desk=smoothstep(.114,.135,room.y+.034*step(.57,room.x));
     float litEdge=1.-smoothstep(.019,.032,abs(.791-room.y));
     vec3 lamp=mix(vec3(1.,.369,.082),vec3(.867,.773,.56),lease*lease);
     lamp*=(lighting+.19*litEdge*bay)*occupancy*(1.-.673*shade)*(.421+.579*desk);
     skin*=1.-pane*(.49-.3*pick);
     skin+=vec3(.169,.158,.144)*shade*slats*pane*cornice;
     if(store){
      lamp*=vec3(.79,.59,.48)*(.48+.52*cell.y);
      totalEmissiveRadiance+=max(0.,.5-pigment.a)*vec3(3.5,1.62,.36)*(.54+2.7*dusk)+skin*dusk*.224;
     }
     totalEmissiveRadiance+=pane*(cool*(1.-.917*dusk)+lamp*(.021+dusk*.856));
    }
    if(k>=50.||k==27.||k==29.||k==41.)totalEmissiveRadiance+=skin*(.117+.55*dusk);
    if(k==42.)totalEmissiveRadiance+=skin*(.327+.46*cell.y)*(1.-dusk*.921);
    diffuseColor.rgb*=skin;
   }else if(k==-2.)totalEmissiveRadiance+=vec3(1.,.534,.153)*(.71+3.65*dusk);
   // Soot collects just above the pavement; mottling on cut projecting stone
   // deliberately crosses the divisions between windows and floor courses.
   vec2 grain=vec2(site.x+.571*site.z+.1*site.y,site.y-.27*site.z);
   vec2 dirtUv=grain*vec2(.139,.098);
   vec2 dr=vec2(225.,294.)/vec2(2048.,1920.);
   float dust=textureGrad(trBook,vec2(14.,1610.)/vec2(2048.,1920.)+fract(dirtUv)*dr,dFdx(dirtUv)*dr,dFdy(dirtUv)*dr).r;
   float shaft=site.x*.741+site.z*.873;
   float drips=trHash(vec2(floor(shaft*3.8),11.));
   float soot=.575+.425*smoothstep(-.85,10.9,site.y);
   float damp=(.63+.347*smoothstep(0.,1.2,site.y+.28*drips));
   diffuseColor.rgb*=soot*damp*(.493+.747*dust)*(.918+.144*drips);
   if(k==-3.)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.3,.183,.081)*dusk;
   if(dusk>.0){
    float lights=.5+.5*cos((site.x+site.z)*.569);
    float splash=exp(-.073*(site.y-3.2)*(site.y-3.2));
    float wash=.12+.56*lights*lights;
    totalEmissiveRadiance+=diffuseColor.rgb*dusk*vec3(.389,.211,.093)*(splash*lights*lights+wash*smoothstep(3.,18.,site.y));
   }
  `);
 };
 return mat;
}

// All geometry is generated in metres. Along a frontage X runs from left
// to right when viewed from the street, Y up, +Z towards the pedestrian.
class Bank{
 constructor(){this.p=[];this.uv=[];this.c=[];this.idx=[];this.col=new T.Color()}
 point(v,u,t,k){
  this.p.push(...v);this.uv.push(u,t,k);
  this.c.push(round(this.col.r*255),round(this.col.g*255),round(this.col.b*255));
 }
 face(a,b,c,d,col,k,u=1,v=1,s=0,t=0){
  const i=this.p.length/3;this.col.setHex(col);
  this.point(a,s,t,k);this.point(b,s+u,t,k);this.point(c,s+u,t+v,k);
  this.idx.push(i,i+1,i+2);
  if(d){this.point(d,s,t+v,k);this.idx.push(i,i+2,i+3)}
 }
 flush(scene,m,name,casts){
  if(!this.idx.length)return;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  g.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true));
  g.setAttribute('page',new T.Float32BufferAttribute(this.uv,3));
  g.setIndex(this.idx);g.computeVertexNormals();g.computeBoundingSphere();
  const obj=new T.Mesh(g,m);obj.castShadow=casts;obj.receiveShadow=true;obj.name=name;
  scene.add(obj);return obj;
 }
}
class Yard{
 constructor(scene,material){
  this.scene=scene;this.mat=material;this.level=0;this.seed=1647;this.lods=[];
  this.banks=[new Bank(),new Bank(),new Bank()];this.reset();
 }
 reset(){this.line=(x,z)=>[x,z]}
 finish(label){
  for(let i=0;i<3;i++){
   const m=this.banks[i].flush(this.scene,this.mat,`Terraces • ${label} • ${['Fabric','Carving','Street'][i]}`,i<2);
   if(m&&i){m.geometry.computeBoundingBox();this.lods.push([m,m.geometry.boundingBox,i])}
  }
  this.banks=[new Bank(),new Bank(),new Bank()];this.reset();this.level=0;
 }
 tier(n,fn){const last=this.level;this.level=this.twoLevels?min(1,n):n;fn();this.level=last}
 run(a,b,fn){const last=this.line;this.line=street(a,b);fn(dist(a,b));this.line=last}
 side(p,i,fn){this.run(end(p,i),p[i],fn)}
 along(p,fn){for(let i=0;i<p.length;i++)this.side(p,i,w=>fn(w,i))}
 local(x,z,a,fn){
  const last=this.line,u=cos(a),v=sin(a);this.line=(b,d)=>last(x+u*b-v*d,z+v*b+u*d);fn();this.line=last;
 }
 xyz(x,y,z){const [a,b]=this.line(x,z);return [a,y,b]}
 stamp(k){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return k<0?k:k+.01+.97*(this.seed/4294967296)}
 q(a,b,c,d,col,k=-1,u=1,v=1,s=0,t=0){
  this.banks[this.level].face(this.xyz(...a),this.xyz(...b),this.xyz(...c),d&&this.xyz(...d),col,this.stamp(k),u,v,s,t);
 }
 panel(x,y,z,w,h,k,col=W,u=1,v=1){
  let a=x-w/2,b=x+w/2;
  this.q([a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],col,k,u,v);
 }
 // Boxes normally meet a masonry backing. No need to submit the sixth face.
 box(x,y,z,w,h,d,c,k=-1,back=false,u=1,v=1){
  const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,top=y+h;
  const A=[a,y,r],B=[b,y,r],C=[b,top,r],D=[a,top,r],E=[a,y,l],F=[b,y,l],G=[b,top,l],H=[a,top,l];
  this.q(A,B,C,D,c,k,u,v);this.q(B,F,G,C,c);this.q(E,A,D,H,c);this.q(D,C,G,H,c);this.q(E,F,B,A,c);
  if(back)this.q(F,E,H,G,c);
 }
 strip(x,y,w,h,d,c,z=0,k=-1,repeat=1){
  // Continuous bands and full-height jambs die into adjacent masonry.
  // Only isolated projecting blocks need both pairs of end caps.
  const a=x-w*.5,b=x+w*.5,l=z-.033,r=z+d,t=y+h;
  this.panel(x,y,r,w,h,k,c,repeat);
  if(h>w*.43||w<1.39){
   this.q([a,y,l],[a,y,r],[a,t,r],[a,t,l],c);
   this.q([b,y,r],[b,y,l],[b,t,l],[b,t,r],c);
  }
  if(h<w*3.15||h<.87){
   this.q([a,t,r],[b,t,r],[b,t,l],[a,t,l],c);
   this.q([a,y,l],[b,y,l],[b,y,r],[a,y,r],c);
  }
 }
 // A sloping, square-section moulding in the elevation plane.
 rake(x,y,X,Y,z,w,d,c){
  let h=hypot(Y-y,X-x),u=-(Y-y)/h*w/2,v=(X-x)/h*w/2;
  const a=[x-u,y-v,z],b=[X-u,Y-v,z],e=[x+u,y+v,z],f=[X+u,Y+v,z];
  this.q(a,b,f,e,c);this.q(a,[a[0],a[1],z-d],[b[0],b[1],z-d],b,c);this.q(e,f,[f[0],f[1],z-d],[e[0],e[1],z-d],c);
 }
 // Turn a profile [height,radius] about its axis. Optional top disc.
 turn(x,z,profile,c,n=8,cap=false,phase=PI/n){
  const ring=([y,r])=>Array.from({length:n},(_,i)=>[x+r*cos(phase+TAU*i/n),y,z+r*sin(phase+TAU*i/n)]);
  let last=ring(profile[0]);
  for(let i=1;i<profile.length;i++){
   const cur=ring(profile[i]);for(let j=0;j<n;j++){const t=(j+1)%n;this.q(last[t],last[j],cur[j],cur[t],c)}last=cur;
  }
  if(cap)for(let j=2;j<n;j++)this.q(last[0],last[j],last[j-1],null,c);
 }
 deck(r,holes,y,col){
  const shape=[r,...holes].map(l=>l.map(([x,z])=>new T.Vector2(x,-z)));
  const tri=T.ShapeUtils.triangulateShape(shape[0],shape.slice(1)),p=shape.flat().map(v=>[v.x,y,-v.y]);
  for(const [a,b,c] of tri)this.q(p[a],p[b],p[c],null,col);
 }
}
function parapet(m,x,y,z,w,h=.94,col=W,pattern=8){
 m.box(x,y,z,w,h,.33,col,pattern,true,count(w,1.96));
 m.box(x,y+h-.095,z,w+.08,.149,.46,pale,-1,true);
}
function pediment(m,x,y,z,w,rise,c=pale,shield=false){
 m.q([x-w/2,y,z],[x+w/2,y,z],[x,y+rise,z],null,stone);
 m.strip(x,y-.14,w+.18,.17,.21,c,z-.04);
 for(const t of [-1,1]){
  m.rake(x+t*(w/2+.074),y,x,y+rise+.03,z+.121,.178,.34,c);
  if(w>3.1)m.rake(x+t*w*.443,y+.02,x,y+rise-.113,z+.047,.063,.14,grime);
 }
 if(shield)m.panel(x,y+.05,z+.032,rise*.89,rise*.76,24);
}
function column(m,x,y,z,h,r,c=pale,order=false){
 m.turn(x,z,[[y,r*1.36],[y+.25,r*1.36],[y+.39,r],[y+h-.49,r*.84],[y+h-.38,r],[y+h-.21,r*1.33]],c,r<.3?6:8);
 m.box(x,y+h-.23,z,r*2.83,.23,r*2.83,c,-1,true);
 if(order)m.tier(2,()=>{
  m.panel(x,y+h-.57,z+r*1.22,r*2.15,.391,47);m.turn(x,z,[[y+.41,r*1.13],[y+.49,r*1.13]],cream,8);
 });
}
function sign(m,k,x,y,z,w,h){
 m.box(x,y,z,w,h,.061,W,k,true);
}
function gaslight(m,x,y,z){
 m.box(x,y-.09,z-.18,.067,.08,.47,iron,-1,true);
 m.turn(x,z,[[y-.11,.059],[y+.08,.161],[y+.56,.213],[y+.64,.235],[y+.81,.058],[y+.91,.034]],iron,4,true);
 for(let i=0;i<4;i++)m.local(x,z,i*PI/2,()=>m.q([-.088,y+.12,.126],[.088,y+.12,.126],[.123,y+.55,.165],[-.123,y+.55,.165],0xffdfaa,-2));
}
function stack(m,x,z,y,h=2.8,c=stone,w=1.32,pots=2){
 m.box(x,y,z,w,h,.77,c,-1,true);m.box(x,y+h-.34,z,w+.22,.18,1,ash,-1,true);
 m.box(x,y+h-.12,z,w+.34,.136,1.09,pale,-1,true);
 m.tier(1,()=>{for(let i=0;i<pots;i++){
  const u=x+w*((i+.5)/pots-.5);m.turn(u,z,[[y+h,.184],[y+h+.611,.148]],c===red?0x974933:grime,5,true);
 }});
}
function flag(m,x,y,z,h,w=4.25){
 m.turn(x,z,[[y,.087],[y+h,.053],[y+h+.118,.025]],cream,6);m.turn(x,z,[[y+h,.045],[y+h+.11,.109],[y+h+.2,.03]],brass,6);
 const pt=(u,v)=>[x+w*u,y+h-.23-w*(.5*v+.17*u+.03*sin(8*u)),z+w*.096*sin(10*u+.4*v)];
 for(let i=0;i<12;i++){const a=i/12,b=(i+1)/12;m.q(pt(a,1),pt(b,1),pt(b,0),pt(a,0),W,26,1/12,1,a)}
}
// A slate hip set *inside* the wall line. Each wing can carry its own ridge.
function hip(m,x,y,z,w,d,h,k=3,cut=.16){
 const a=x-w/2,b=x+w/2,r=min(w*.41,d*.47),q=d*cut;
 const A=[a,y,z],B=[b,y,z],C=[b,y,z-d],D=[a,y,z-d];
 const E=[a+r,y+h,z-d*.5+q],F=[b-r,y+h,z-d*.5+q],G=[b-r,y+h,z-d*.5-q],H=[a+r,y+h,z-d*.5-q];
 const n=count(w,3.75),v=h*.33;
 m.q(A,B,F,E,W,k,n,v);m.q(B,C,G,F,W,k,d*.24,v);m.q(C,D,H,G,W,k,n,v);m.q(D,A,E,H,W,k,d*.24,v);m.q(E,F,G,H,lead);
 m.box(x,y+h-.048,z-d*.5+q,w-2*r+.09,.133,.195,lead,-1,true);
}
function dormer(m,x,y,z,w=1.45,h=1.57){
 m.box(x,y,z-.92,w,h,1.84,W,40);m.box(x,y+h-.047,z-.91,w+.17,.14,2.14,lead,-1,true);
 m.tier(1,()=>pediment(m,x,y+h+.073,z+.031,w+.11,.427,ash));
}
// Upright jambs, sills, sunken aprons, and hood moulds. Painted elements
// beneath match the same divisions, so single stones can drop out in LOD.
function surround(m,x,y,w,h,type,rich=false){
 const u=w*.613,b=y+h*.143;
 m.strip(x,b,u+.09,.14,.226,pale);
 if(rich&&type!==6&&type!==11&&type!==12){
  m.strip(x,y+h*(type===5?.789:.882),u+.16,.132,.214,cream);
  if(type===5)m.tier(2,()=>{for(const t of [-1,1])m.rake(x+t*w*.368,y+h*.839,x,y+h*.959,.224,.13,.222,pale)});
 }
 m.tier(2,()=>{
  const a=type===6||type===11||type===12,dy=h*(a?.528:type===5?.62:.704);
  for(let t of [-1,1])m.strip(x+t*w*(a?.312:.286),b+.08,w*.04,dy,.101,stone);
  if(a)m.strip(x,y+h*.877,.232,.399,.189,pale);
 });
}
function rust(m,x,y,w,h,d=.24){
 m.strip(x,y,w,h,d,W,0,1,1);
}
function irons(m,id,wall){
 const path=railways[id];
 for(let i=1;i<path.length;i++)m.run(path[i-1],path[i],w=>{
  const low=wall?.43:.193; m.box(w/2,-.17,0,w+.022,low+.17,wall?.38:.28,wall?ash:grime,-1,true);
  m.box(w/2,low-.042,0,w+.045,.092,wall?.46:.34,pale,-1,true);
  m.tier(1,()=>{
   m.panel(w/2,low+.043,0,w,wall?.64:1.23,25,W,count(w,1));
   m.box(w/2,low+(wall?.59:1.142),0,w,.055,.06,iron,-1,true);
   const n=ceil(w/2.9);
   for(let j=0;j<=n;j++)m.box(w*j/n,low,0,.083,wall?.73:1.33,.09,iron,-1,true);
  });
 });
}


// The two blocks are hollow, including Brydon's circular court. The trees
// already in geo.json are thus in daylight rather than poking through roofs.
function courts(m,ring,holes,h,kind=4){
 m.deck(ring,holes,h,0x666569);
 for(const p of holes){
  m.along(p,w=>{
   m.panel(w/2,-.13,0,w,h+.13,w>=1.95?kind:0,0xdad8d5,count(w,3.12),round(h/4.18));
   if(w>3)m.strip(w/2,h-.35,w+.076,.36,.22,ash);
  });
 }
}
// Lantern drums sit on the surveyed octagons, not on the centreline of
// the street. The lead cap has ribs running all the way over the shoulder.
function dome(m,r,y,radius,h,tall=false){
 const [x,z]=mean(r),v=radius,profile=[[0,1.03],[.04,1.05],[.073,1],[.33,.966],[.5,.85],[.65,.69],[.75,.48],[.83,.32],[.89,.243],[.944,.239],[1,.13]];
 const pt=(a,i,k=0)=>[x+(profile[i][1]*v+k)*cos(a),y+h*profile[i][0],z+(profile[i][1]*v+k)*sin(a)];
 const paint=tall?0x465a5d:0x4a4e57;
 m.turn(x,z,profile.map(([t,u])=>[y+h*t,v*u]),paint,24,true);
 m.tier(1,()=>{
  for(let j=0;j<12;j++){
   const a=j*PI/6;
   for(let i=1;i<profile.length;i++)m.q(pt(a-.021,i-1,.057),pt(a+.021,i-1,.057),pt(a+.021,i,.057),pt(a-.021,i,.057),0x949797);
  }
  m.turn(x,z,[[y+h*.831,v*.358],[y+h*.876,v*.358],[y+h*.91,v*.29]],lead,16);
 });
 const Y=y+h;
 m.turn(x,z,[[Y-.1,.39],[Y+.21,.39],[Y+.31,.22],[Y+.93,.24],[Y+1.18,.083],[Y+1.97,.039]],bronze,8);
 m.turn(x,z,[[Y+1.02,.11],[Y+1.28,.231],[Y+1.52,.11]],brass,8);
}
function lantern(m,r,tower){
 const [x,z]=mean(r);
 m.along(tower,w=>{
  m.panel(w/2,23.3,0,w,5.03,11,W,3);
  m.strip(w/2,27.74,w+.66,.52,.48,pale);m.strip(w/2,28.25,w+.85,.21,.56,cream);
  m.tier(1,()=>{for(const u of [.39,w-.39])m.strip(u,23.58,.58,4.27,.25,pale)});
  parapet(m,w/2,28.41,-.12,w,.82);
 });
 m.deck(tower,[],28.29,lead);
 const square=stretch(tower,.779);
 m.along(square,w=>{m.panel(w/2,28.27,0,w,2.08,7,W,3);m.strip(w/2,30.21,w+.54,.34,.292,pale)});
 m.deck(square,[],30.52,ash);
 m.along(r,w=>{
  m.panel(w/2,30.49,0,w,4.71,11);m.strip(w/2,34.82,w+.21,.26,.24,pale);
  m.tier(1,()=>column(m,0,30.58,.036,4.28,.192));
 });
 m.turn(x,z,[[34.95,3.23],[35.22,3.54],[35.51,3.54],[35.67,3.25]],pale,8);
 dome(m,r,35.66,3.15,4.15);
}
function door(m,x,w,h,k=10,z=.01){
 m.panel(x,0,z,w,h,k);
 m.tier(1,()=>{
  m.strip(x,.02,w*.86,.147,.386,grime,z);
  for(let t of [-1,1]){
   m.strip(x+t*w*.353,.13,.214,h*.58,.326,ash,z);
   m.strip(x+t*w*.353,h*.59,.36,.192,.392,pale,z);
  }
  m.tier(2,()=>{for(let t of [-1,1])gaslight(m,x+t*w*.421,2.24,z+.425)});
 });
}
// Barrel openings. The return into the stone has real depth in the road arch.
function voussoirs(m,x,y,z,rx,ry,thick,depth,n=15){
 for(let i=0;i<n;i++){
  const a=i*PI/n,b=(i+1)*PI/n,key=i*2===n-1,t=thick*(key?1.43:1),d=z+(key?.089:0);
  const pt=(a,r,h)=>[x+(rx+r)*cos(a),y+(ry+r)*sin(a),h];
  m.q(pt(a,0,d),pt(b,0,d),pt(b,t,d),pt(a,t,d),key?cream:i%2?stone:pale);
  m.q(pt(a,0,d),pt(a,0,z-depth),pt(b,0,z-depth),pt(b,0,d),ash);
  if(depth<1)m.q(pt(a,t,d),pt(a,t,z-depth),pt(b,t,z-depth),pt(b,t,d),pale);
 }
}
// Great George Street, Parliament Street, King Charles Street. Principal
// bays turn the corners with the plan; their shadow profiles stay visible
// far beyond the range of the actual shadow camera.
function officeWing(m,w,i,fo){
 const h=fo?23.73:22.46,hero=fo?i<=29:i<39||i>=64;
 const port=fo?[6,19].includes(i):[12,28,49,70].includes(i);
 const tower=!fo&&[5,6,18,19,24,32,36,62,66,1].includes(i);
 const grand=port||tower||(fo&&[2,10,11,15,23,27].includes(i));
 const n=port?5:tower?3:count(w,fo?3.49:3.27),dx=w/n;
 const tint=fo?0xffebd4:0xfffdfb,accent=fo?0xefceaa:pale;
 if(w<2.13){
  m.panel(w/2,-.17,0,w,h+.21,0,tint,1,5);
  if(hero){
   m.strip(w/2,.08,w+.06,.388,.162,grime);
   m.strip(w/2,5.357,w+.181,.367,.26,stone);
   m.strip(w/2,h-.391,w+.381,.558,.491,accent);
  }
  return;
 }
 const doorHere=port||!fo&&[1,19,24,32,36,62,66].includes(i);
 const y0=5.73,y1=fo?11.84:11.01,y2=fo?16.79:15.85,y3=h-1.43;
 m.panel(w/2,-.17,0,w,.65,1,ash,n);
 m.panel(w/2,.48,0,w,y0-.48,6,tint,n);
 m.panel(w/2,y0,0,w,y1-y0,fo?11:5,tint,n);
 m.panel(w/2,y1,0,w,y2-y1,fo?5:4,tint,n);
 m.panel(w/2,y2,0,w,y3-y2,fo?4:7,tint,n);
 m.panel(w/2,y3,0,w,h-y3,0,tint,n);
 m.strip(w/2,.082,w+.061,.378,.184,grime);
 m.strip(w/2,y0-.36,w+.181,.33,.287,stone);
 m.strip(w/2,y2-.213,w+.137,.28,.209,accent);
 m.strip(w/2,h-.627,w+.332,.622,.467,ash);
 m.strip(w/2,h-.172,w+.532,.391,.59,accent);
 m.tier(1,()=>{
  if(!hero)return;
  m.strip(w/2,.49,w+.08,.147,.176,ash);m.strip(w/2,y0-.078,w+.29,.165,.45,cream);
  m.strip(w/2,y1-.081,w+.051,.151,.136,stone);
  m.strip(w/2,y3+.064,w+.287,.54,.253,fo?0xffefd3:W,0,9,count(w,3));
  m.strip(w/2,h-.6,w+.356,.146,.547,grime);
  for(let j=0;j<n;j++){
   const x=(j+.5)*dx;
   surround(m,x,y0,dx,y1-y0,fo?11:5,true);
   surround(m,x,y1,dx,y2-y1,fo?5:4,grand);
   if(doorHere&&j===n>>1)continue;
   if(grand||!fo&&[8,16,21,22].includes(i)){
    m.strip(x,5.036,.319,.403,.203,pale);
    m.tier(2,()=>voussoirs(m,x,3.976,.145,dx*.287,1.18,.176,.175,9));
   }
  }
  // The lower gallery projects at the principal entrances. Repeat the iron
  // Juliets only on the piano nobile of the principal wings.
  if(!fo&&[8,16,22,34].includes(i)){
   for(let j=1;j<n-1;j+=3)balcony(m,(j+.5)*dx,y0+.537,dx*.712,.037);
  }
  if(tower){
   m.strip(w/2,y2-.033,w+.081,.54,.299,W,0,9,3);
   m.strip(w/2,y2+.438,w+.125,.143,.35,accent);
   for(const t of [-1,1]){
    const x=w/2+t*(w/2-.429);
    m.strip(x,y2+.551,.577,y3-y2-.532,.244,stone);
    m.strip(x,y3-.541,.641,.441,.328,W,0,47);
   }
  }
  // Recessed piers, not a second grid pasted through the middle of rooms.
  if(grand||fo||i===22||i===16||i===8||i===34){
   const freq=grand?1:fo?2:3;
   for(let j=0;j<=n;j++){
    if(j!==n&&j%freq!==0)continue;
    const x=j*dx+(j===0?.203:j===n?-.203:0);
    if(!port||j!==2&&j!==3)rust(m,x,.57,.433,4.83,.167);
    if(grand&&n>=3)column(m,x,y0+.082,.19,y2-y0-.26,fo?.265:.251,accent,true);
    else{
     m.strip(x,y0+.08,.41,y2-y0-.34,.193,stone);m.strip(x,y2-.62,.59,.372,.28,pale);
    }
   }
  }
 });
 if(doorHere){
  const dw=port?dx*1.28:dx;
  door(m,w/2,dw,5.54,23,.062);
  if(tower)m.tier(1,()=>{
   balcony(m,w/2,5.806,dw*1.282,.196,true);
   for(let t of [-1,1]){
    m.strip(w/2+t*dw*.46,4.889,.339,.681,.687,stone);
    m.strip(w/2+t*dw*.46,5.421,.493,.245,.773,pale);
    m.strip(w/2+t*dw*.598,1.662,.394,.623,.267,bronze);
    m.panel(w/2+t*dw*.598,1.691,.281,.365,.579,24,0xd4b580);
   }
  });
  if(port){
   m.box(w/2,5.23,.48,dx*1.86,.47,1.28,accent,-1,true);parapet(m,w/2,5.69,1,dx*1.84,.91);
   for(let t of [-1,1])column(m,w/2+t*dw*.61,.015,.58,5.26,.327,stone);
   m.tier(1,()=>voussoirs(m,w/2,3.536,.467,dw*.318,1.355,.272,.48));
   m.box(w/2,4.701,.458,.793,.817,.164,W,24);
   m.tier(1,()=>{
    for(const t of [-1,1]){
     const x=w/2+t*dx*1.021;
     m.box(x,1.101,.284,.621,1.184,.158,bronze,-1,true);
     m.panel(x,1.197,.379,.538,.919,24,0xc39e6b);
     m.box(x,2.244,.31,.729,.093,.227,brass);
    }
    m.strip(w/2,y2-.101,w+.101,.61,.414,W,0,9,6);
    m.strip(w/2,y2+.431,w+.184,.122,.49,accent);
   });
   sign(m,fo?56:i===12?63:i===49?54:62,w/2,5.323,1.151,dx*1.34,.317);
  }
 }
 if(!grand&&w>5){
  parapet(m,w/2,h+.145,-.03,w,.962,fo?0xffeace:W);
  if(w>8){
   hip(m,w/2,h,-.674,w-.06,min(11,w*.71),fo?2.65:2.92);
   if(hero)for(let j=1;j<n;j+=3){
    const x=j*dx;stack(m,x,-4.66,h,fo?4.01:4.73,fo?0xd3b090:stone,1.56,3);
   }
   if(!fo&&hero)for(let j=0;j<n;j+=2)dormer(m,(j+.5)*dx,h+.53,-1.18,1.38,1.436);
  }
 }else{
  m.panel(w/2,h+.172,0,w,1.19,9,tint,count(w,2.37));m.strip(w/2,h+1.228,w+.35,.224,.351,accent);
  if(port||fo&&grand){
   if(port)pediment(m,w/2,h+1.44,.25,w+.348,3.21,accent,true);
   else parapet(m,w/2,h+1.427,-.1,w,1.12);
   if(fo||i===28||i===70||i===49)hip(m,w/2,h,-.12,w,11.5,port?4.22:3.58);
  }
 }
}
function attic(m,ring,y,h,n=3,light=7){
 m.along(ring,w=>{
  m.panel(w/2,y,0,w,h,light,W,n);
  m.strip(w/2,y+h-.43,w+.25,.228,.32,ash);m.strip(w/2,y+h-.209,w+.582,.272,.48,pale);
 });m.deck(ring,[],y+h,lead);
}
function exchequer(m){
 courts(m,treasury,treasuryCourts,22.46);
 m.along(treasury,(w,i)=>officeWing(m,w,i,false));
 for(const [p,y] of [[corner,27.67],[cornerN,26.02]]){
  m.along(stretch(p,.994),w=>m.panel(w/2,22.441,0,w,1.411,0,W,3));
  attic(m,p,23.798,y-23.798);
  m.along(p,w=>{
   parapet(m,w/2,y,-.16,w,1.18);
   m.box(.23,y,-.168,.552,1.54,.615,stone,-1,true);m.box(.23,y+1.49,-.168,.72,.158,.75,pale,-1,true);
   m.turn(.23,-.168,[[y+1.652,.14],[y+1.87,.277],[y+2.14,.117]],pale,7);
  });
  const [x,z]=mean(p);m.local(x,z,.039,()=>hip(m,0,y,3.89,7.8,7.78,1.87));
 }
 attic(m,stretch(entry,.992),22.43,3.46,5);
 for(const [r,b] of [[lanternW,towerW],[lanternE,towerE]])lantern(m,r,b);
 // The main recessed south front between the two pavilions.
 m.side(treasury,28,w=>{
  m.box(w*.5,22.47,-4.09,w,3.55,7.2,W,7,true,5);
  m.box(w*.5,25.98,-4.09,w+.48,.33,7.74,pale,-1,true);
  flag(m,w*.5,26.27,-3.73,10.5);
 });
 m.side(treasury,19,w=>{sign(m,60,w*.829,2.995,.32,2.461,.393)});
 m.side(treasury,18,w=>{sign(m,59,w*.191,2.91,.32,2.372,.388)});
 for(let i=0;i<4;i++)irons(m,i,true);
}
function triumph(m){
 const L=archSpan;
 m.side(arch,0,()=>{
  for(const [x,w] of piers){
   m.box(x,-.17,-2.13,w,7.96,4.26,stone,-1,true);
   m.box(x,-.12,-2.13,w+.37,.77,4.58,ash,-1,true);
   m.box(x,4.67,-2.13,w+.34,.33,4.76,pale,-1,true);
  }
  m.box(L/2,8.38,-2.13,L,3.811,4.26,stone,-1,true);
  for(let i=0;i<3;i++){
   const a=piers[i][0]+piers[i][1]/2,b=piers[i+1][0]-piers[i+1][1]/2,x=(a+b)/2;
   const rx=(b-a)/2,ry=i===1?3.23:1.88,y=i===1?5:4.05;
   for(let j=0;j<20;j++){
    const pt=k=>[x+rx*cos(k*PI/20),y+ry*sin(k*PI/20)], [u,v]=pt(j),[U,V]=pt(j+1);
    m.q([u,v,0],[U,V,0],[U,8.46,0],[u,8.46,0],stone);
    m.q([u,v,-4.26],[U,V,-4.26],[U,8.46,-4.26],[u,8.46,-4.26],stone);
    m.q([u,v,0],[U,V,0],[U,V,-4.26],[u,v,-4.26],ash);
   }
   for(const t of [-1,1])m.local(x,t===1?0:-4.26,t===1?0:PI,()=>{
    voussoirs(m,0,y,.26,rx,ry,.416,.29,17);
    if(i!==1)m.panel(0,6.404,.014,rx*1.44,2.744,24);
   });
  }
  for(const t of [-1,1])m.local(L/2,t===1?0:-4.26,t===1?0:PI,()=>{
   for(let x of [-L/2+5.61,L/2-5.61]){
    column(m,x,.362,.226,8.857,.531,stone,true);
    m.strip(x,9.26,1.688,2.594,.48,pale);m.panel(x,9.54,.509,1.33,1.93,47);
    m.box(x,12.34,0,1.646,.818,1.775,stone,-1,true);
    m.turn(x,0,[[13.13,.39],[13.43,.521],[14.221,.391],[14.381,.261],[14.55,.226],[14.9,.302],[15.15,.076]],ash,8);
   }
   m.strip(0,9.233,L+.19,.328,.69,pale);m.strip(0,9.605,L,1.956,.116,W,0,17,7);
   m.strip(0,11.42,L+.33,.305,.437,grime);m.strip(0,11.71,L+.515,.621,.676,pale);
   parapet(m,0,12.26,-.16,10.42,.745);m.panel(0,11.84,.941,2.13,2.28,24);
  });
 });
}
function whitehall(m){
 courts(m,foreign,foreignCourts,23.73,11);
 m.along(foreign,(w,i)=>officeWing(m,w,i,true));
 attic(m,india,23.66,7.37,3,11);attic(m,indiaN,23.68,5.92,4,11);
 m.side(foreign,6,w=>flag(m,w*.5,27.89,-4.86,9.89));
 m.side(foreign,11,w=>sign(m,64,w*.62,2.91,.32,2.086,.35));
 for(let i=4;i<6;i++)irons(m,i,true);
 triumph(m);
}


// Bridge Street • the doors wrap the actual splayed corner. Intervals in the
// fascia follow the public house and shop POIs, not an arbitrary retail strip.
function blind(m,x,y,w,c){
 const h=.612,d=1.184;
 m.q([x-w/2,y,d],[x+w/2,y,d],[x+w/2,y+h,.177],[x-w/2,y+h,.177],c,28,count(w,.887));
 m.box(x,y-.188,d,w,.192,.064,c,28,true,count(w,.887));
 m.box(x,y-.191,d+.021,w,.027,.069,brass,-1,true);
 m.box(x,y+h-.018,.19,w+.093,.085,.126,brass,-1,true);
 for(const side of [-1,1]){
  let u=x+side*w*.5;m.q([u,y,d],[u,y,.19],[u,y+h,.19],null,c);
  m.q([u-.022,y-.491,.08],[u+.022,y-.491,.08],[u+.022,y,d],[u-.022,y,d],bronze);
 }
}
function pubSign(m,x,y,z){
 m.box(x,y+.326,z+.719,.083,.105,1.472,iron,-1,true);
 m.box(x,y-.31,z+.164,.09,.832,.118,brass,-1,true);
 for(let t of [-1,1]){
  m.box(x,y-.022,z+.929+t*.27,.049,.376,.043,brass,-1,true);
  m.local(x,z+.928,t*PI/2,()=>m.panel(0,y-1.182,.074,.78,1.024,27));
 }
 m.box(x,y-1.204,z+.928,.127,1.074,.824,iron,-1,true);
}
function flowers(m,x,y,z,w){
 // Trough, lip and two crossed layers of geraniums in the window reveal.
 m.box(x,y,z,w,.205,.281,green,-1,true);
 m.box(x,y+.173,z,w+.073,.058,.335,brass,-1,true);
 const n=count(w,.834);
 for(let i=0;i<n;i++){
  const a=x-w/2+w*(i+.5)/n;
  m.panel(a,y+.076,z+.163,w/n+.086,.653,43);
  m.local(a,z-.06,i%2?.192:-.176,()=>m.panel(0,y+.117,0,w/n+.061,.828,43));
 }
}
function retail(m,w,kind,doors,awning=false,label=false){
 const toy=kind===22,redPub=kind===30,trim=toy?0x103c3d:redPub?claret:green;
 const n=count(w,1.96),dx=w/n;
 m.panel(w/2,-.17,0,w,4.05,1,ash,n);
 m.box(w*.5,-.14,.068,w,.444,.31,iron);
 for(let j=0;j<n;j++){
  const x=(j+.5)*dx,door=doors.includes(j);
  m.panel(x,door?.021:.309,.102,dx,door?2.976:2.69,door?21:kind);
  if(door){
   m.box(x,0,.18,dx-.092,.068,.462,grime);
   for(const t of [-1,1])m.strip(x+dx*.069*t,.821,.03,.345,.073,brass,.103);
  }else if(!toy&&j%2===1)m.tier(2,()=>flowers(m,x,.335,.32,dx*.86));
  m.tier(2,()=>{
   if(!door)for(let t of [-1,0,1])m.strip(x+t*dx*.426,.31,.061,2.626,.088,trim,.105);
   m.box(x,2.411,.164,dx,.062,.073,brass);
  });
 }
 for(let j=0;j<=n;j++){
  const u=j*dx+(j===0?.099:j===n?-.099:0);
  m.strip(u,.014,.187,3.112,.328,trim);m.strip(u,.071,.228,.506,.391,trim);m.strip(u,2.754,.261,.229,.418,brass);
  m.tier(2,()=>{m.strip(u,.507,.043,2.169,.052,brass,.334);m.strip(u,2.964,.321,.111,.491,trim)});
 }
 m.box(w/2,3.017,.147,w,.744,.536,trim);
 m.box(w/2,3.026,.448,w,.046,.111,brass);m.box(w/2,3.654,.444,w,.091,.149,brass);
 m.box(w/2,3.735,.247,w+.076,.129,.66,trim);
 if(label)sign(m,toy?51:redPub?52:50,w*.5,3.109,.453,min(w-.261,toy?6.247:5.397),.521);
 if(awning){
  const n=max(1,round(w/3.1));for(let j=0;j<n;j++)blind(m,(j+.5)*w/n,2.53,w/n-.09,redPub?0xffbbb0:0xe0d6ba);
 }
 m.tier(1,()=>{
  if(label&&!toy){
   pubSign(m,.198,4.091,.272);
   m.box(w-.301,1.214,.365,.538,.827,.127,bronze);
   m.panel(w-.301,1.231,.439,.504,.791,29);
  }
  if(!awning)for(let i=1;i<n;i+=2)gaslight(m,i*dx,2.104,.52);
  else for(let j=0;j<n;j++)m.box((j+.5)*dx,2.777,.396,.433,.027,.113,0xffdfae,-2,true);
 });
}
function balcony(m,x,y,w,z=.073,stonework=false){
 m.box(x,y-.115,z+.284,w+.18,.172,.803,pale,-1,true);
 if(stonework)parapet(m,x,y+.019,z+.611,w,.78);
 else{
  m.panel(x,y+.012,z+.637,w,.923,25,W,count(w,1.37));
  m.box(x,y+.834,z+.63,w+.11,.064,.088,iron,-1,true);
  for(let s of [-1,1])m.local(x+s*w*.5,z+.307,s*PI/2,()=>m.panel(0,y+.021,0,.648,.922,25));
 }
 m.tier(2,()=>{for(let s of [-1,1])m.box(x+s*w*.37,y-.394,z+.18,.192,.321,.491,ash)});
}
// A street bay always has a scale-bearing door or plinth, a principal
// floor, string course, individual reveals and a strongly profiled eave.
function facade(m,w,height,rows,tiles,{pitch=3.04,g=4.47,ground=6,front=true,colour=W,doorAt=-1,clay=false,grand=false,bal=false,open=false}={}){
 const n=count(w,pitch),dx=w/n,dy=(height-g)/rows;
 if(w<1.98){m.panel(w/2,-.165,0,w,height+.165,clay?2:0,colour,1,rows+1);return}
 if(!open){
  m.panel(w/2,-.15,0,w,g+.15,ground,colour,n);
  if(front){
   if(doorAt>=0)door(m,((doorAt%n)+.5)*dx,dx,g,clay?10:23,.022);
   m.strip(w/2,-.152,w+.023,.523,.157,grime);
   m.tier(1,()=>{for(let j=0;j<=n;j++)rust(m,j*dx+(j===0?.14:j===n?-.14:0),.341,.282,g-.54,.127)});
  }
 }
 m.strip(w/2,g-.251,w+.18,.253,.284,stone);
 for(let row=0;row<rows;row++){
  let y=g+dy*row,k=tiles[row%tiles.length];
  m.panel(w/2,y,0,w,dy,k,colour,n);
  if(!front)continue;
  if(row<rows-1&&(grand||row===0))m.strip(w/2,y+dy-.107,w+.098,.135,.151,clay?ash:pale);
  m.tier(1,()=>{
   for(let j=0;j<n;j++){
    const x=(j+.5)*dx;
    if(grand||row<2)surround(m,x,y,dx,dy,k,k!==13&&k!==12&&row===0);
    if(row===0&&bal)balcony(m,x,y+.353,dx*.78,.095,grand);
   }
  });
 }
 if(front&&grand)m.tier(1,()=>{
  for(let j=0;j<=n;j++){
   const x=j*dx+(j===0?.157:j===n?-.157:0);
   m.strip(x,g,.311,height-g-.381,.233,stone);m.strip(x,height-.842,.437,.368,.307,pale);
  }
 });
 m.strip(w/2,height-.407,w+.272,.292,.321,ash);
 m.strip(w/2,height-.178,w+.47,.244,.457,pale);
 if(front)m.tier(1,()=>{m.strip(w/2,height-.723,w+.114,.351,.197,W,0,9,count(w,2.57))});
}
function party(m,w,h,from=0,k=0){
 if(from>=h)return;
 m.panel(w/2,from,0,w,h-from,k,0xd8d1c9,count(w,3.67),max(1,round((h-from)/4.24)));
}
function pub(m){
 const h=16.714;
 m.deck(tavern,[],h,lead);
 m.along(tavern,(w,i)=>{
  if(i>=2&&i<=5)return;
  if(i===6){
   facade(m,w,h,3,[13,13,13],{clay:true,ground:44,doorAt:3,pitch:2.72});
   for(let j of [0,3,5,8])m.strip(j*w/8,.042,.119,h-.184,.18,iron);
   return;
  }
  if(i===7){
   retail(m,7.34,20,[2],true,true);
   m.local(7.34,0,0,()=>facade(m,w-7.34,h,3,[44,13,13],{ground:6,clay:true,doorAt:2}));
   facade(m,7.34,h,3,[12,44,13],{g:3.9,open:true,clay:true,pitch:2.43,bal:true});
   m.tier(1,()=>{for(let j=0;j<3;j++)flowers(m,(j+.5)*7.34/3,4.849,.841,1.764)});
   m.tier(1,()=>{for(let j=0;j<3;j++)dormer(m,(j+.5)*w/3,h+.21,-.528,1.36,1.63)});
   return;
  }
  const shop=i===9||i===10;
  if(shop)retail(m,w,20,i===9?[0]:[],i===9,i===9);
  if(i===0){
   door(m,w/2,w,3.848,10,.059);
   m.strip(w/2,3.434,w,.287,.36,stone);
   m.strip(w/2,2.846,.518,.646,.232,brass);
   m.panel(w/2,2.87,.244,.49,.597,41);
  }
  facade(m,w,h,3,[12,44,13],{open:shop,g:3.9,front:shop,clay:true,bal:true,pitch:i===9?2.09:2.72});
  if(i===9)m.tier(1,()=>{for(let j=0;j<3;j++)flowers(m,(j+.5)*w/3,4.871,.841,1.547)});
  if(i===0||i===9){
   pediment(m,w/2,h+.201,.23,w+.17,i===0?2.191:1.434,stone);
   m.strip(w/2,h-.021,w,.267,.281,stone);
   if(i===0)m.panel(w/2,h+.33,.274,1.078,1.147,47);
  }
 });
 m.side(tavern,7,w=>{hip(m,w/2,h,-.113,w,9.428,3.971);stack(m,8.66,-3.15,h,5.203,red,1.69,3)});
 m.side(tavern,6,w=>{hip(m,w/2,h,-.115,w,6.834,3.187);stack(m,6,-2.99,h,4.801,red)});
}
function parliamentHouse(m){
 pub(m);
 m.deck(office,[],18.905,lead);
 m.along(office,(w,i)=>{
  if(i===4||i===3)return party(m,w,18.9,16.704);
  if(i===1)return party(m,w,18.9,13.64);
  if(i===5)return party(m,w,18.9,16.704);
  facade(m,w,18.902,3,[5,4,7],{g:5.22,pitch:3.226,grand:true,bal:i===0});
  hip(m,w/2,18.842,-.295,w,10.262,3.298);
  if(i===0){
   for(let j=0;j<5;j++)dormer(m,(j+.5)*w/5,19.374,-.93,1.894,2.146);
   for(let j of [2.72,16.147,27.281])stack(m,j,-4.89,18.9,5.348,stone,1.573,3);
   for(let j of [1,4,6,9])m.tier(1,()=>column(m,j*w/10,5.178,.451,8.987,.299,cream,true));
  }
 });
 m.deck(riser,[],24.53,lead);
 m.along(riser,(w,i)=>{
  if(i===0)facade(m,w,24.53,5,[11,4,4,7,7],{grand:true,pitch:3.473,doorAt:0});
  else party(m,w,24.53,[0,18.896,16.701,20.802][i]);
  m.strip(w/2,24.42,w+.19,.376,.241,pale);
 });
 m.deck(cornerHouse,[],20.805,lead);
 m.along(cornerHouse,(w,i)=>{
  if(i===0||i>=3&&i<=7)return;
  if(i===1)return party(m,w,20.805,16.701);
  retail(m,w,22,i===2?[0]:[],true,i===2);
  facade(m,w,20.805,4,[5,11,4,7],{g:3.983,pitch:2.674,grand:true,bal:true,open:true});
  if(i===2)sign(m,58,w*.5,4.551,.921,1.707,.308);
  for(let j=0;j<3;j++)dormer(m,(j+.5)*w/3,21.262,-.719,1.464,1.973);
 });
 m.side(cornerHouse,2,w=>{
  hip(m,w/2-1.992,20.781,-.268,11.276,12.081,4.199);
  stack(m,w*.5,-9.33,20.805,4.971,stone,1.62,3);
 });
 m.along(rotunda,(w,i)=>{
  if(i>=1&&i<=5)party(m,w,26.901,20.783,7);
  else{
   retail(m,w,22,i===7?[0,1]:[],false,false);
   facade(m,w,20.805,4,[11,5,4,7],{g:3.983,pitch:3.64,grand:true,bal:true,open:true});
   m.panel(w/2,20.805,0,w,6.096,11);
   m.tier(1,()=>{column(m,0,20.85,.093,5.543,.245,pale);parapet(m,w/2,20.893,.491,w,.868)});
   if(i===7){sign(m,51,w*.5,3.099,.488,w*.919,.524);m.panel(w/2,10.286,.256,.924,1.112,24)}
   if(i===0)sign(m,59,w*.5,4.554,.921,1.891,.327);
  }
  m.strip(w/2,26.371,w+.44,.412,.332,stone);m.strip(w/2,26.754,w+.57,.249,.463,cream);
  m.tier(1,()=>{
   m.strip(w/2,25.813,w+.032,.582,.209,W,0,9,1);
   if(i===0||i>=6){
    m.strip(w/2,20.317,w+.168,.235,.366,pale);
    m.strip(w/2,20.561,w+.291,.163,.407,ash);
   }
  });
 });
 const [x,z]=mean(rotunda);m.turn(x,z,[[26.851,4.278],[27.214,4.315],[27.441,4.103]],lead,12);
 dome(m,rotunda,27.396,4.109,5.523,true);
 m.turn(x,z,[[33.271,.257],[33.645,.486],[34.201,.384],[34.78,.15],[36.829,.032]],bronze,8);
 irons(m,6,false);
}
function derbyGate(m){
 // 1 Derby Gate and 2–3 Parliament Street share a building way but have
 // distinct mapped parts, materials and storey counts.
 for(const [p,h,n,tiles,front,clay] of [[two,13.68,3,[13,13],2,true],[three,16.314,4,[4,4,7],1,false],[derbyHouse,19.89,5,[5,4,4,7],3,false],[gate,18.62,4,[11,5,7],2,false],[row,15.35,4,[13],-1,true]]){
  m.deck(p,[],h,lead);
  m.along(p,(w,i)=>{
   if(i===front||p===gate&&(i===3||i===0)||p===row&&i===2){
    facade(m,w,h,n-1,tiles,{ground:clay?13:6,clay,doorAt:i===front?0:p===gate&&i===3?3:-1,grand:p===gate||p===derbyHouse,bal:i===front});
    if(i===front){hip(m,w/2,h,-.134,w,8.98,3.17);stack(m,2.11,-4.54,h,4.656,clay?red:stone);for(let j=0;j<count(w,5);j++)dormer(m,(j+.5)*w/count(w,5),h+.103,-.6)}
   }else party(m,w,h,13.52,clay?2:0);
  });
 }
 for(const [p,h,clay] of [[lion,18.957,false],[white,18.391,false],[brick,19.418,true]]){
  m.deck(p,[],h,lead);m.along(p,(w,i)=>{
   const hero=i===0||p===lion&&i===6;
   if(!hero){
    if(i===2||p===lion&&i>2||p===brick&&i===1)facade(m,w,h,4,[13],{ground:2,front:false});
    else party(m,w,h,18.337);
    return;
   }
   if(p===lion)retail(m,w,30,i===6?[2,7]:[0],i===6,true);
   facade(m,w,h,4,clay?[44,13,13,13]:[11,4,4,7],{clay,open:p===lion,g:p===lion?3.899:4.442,doorAt:1,bal:true,grand:p===lion,pitch:2.943});
   if(i===0){hip(m,w/2,h,-.114,w,11.743,3.913);stack(m,1.82,-5.981,h,5.046,red,1.752,3)}
   else{hip(m,w/2,h,-.101,w,5.35,2.26);for(let j of [3,9,15])dormer(m,j,h+.218,-.4)}
  });
 }
}
function richmondHouse(m){
 m.deck(richmond,[],18.745,slate);
 m.deck(turret,[],21.651,lead);
 m.along(turret,(w,i)=>{
  const bottom=i<=2?18.745:-.169;
  m.panel(w/2,bottom,0,w,21.651-bottom,w>1.38?13:2,W,count(w,2.79),i<=2?1:6);
  m.strip(w/2,21.332,w+.174,.329,.23,stone);
 });
 m.along(richmond,(w,i)=>{
  if(i<=2)return;
  const front=[50,64,65,67,69,71,73].includes(i);
  if(!front){
   m.panel(w/2,-.165,0,w,18.924,w>2.32?13:2,0xe6d4cd,count(w,3.024),5);
   if(w>3.52){m.strip(w/2,18.4,w+.21,.512,.251,ash);m.strip(w/2,4.06,w+.062,.197,.152,stone)}
  }else{
   facade(m,w,18.745,4,[44,13,13,13],{ground:12,clay:true,doorAt:2,pitch:3.115,g:4.379});
   hip(m,w/2,18.702,-.101,w,9.22,3.751);stack(m,w*.365,-4.314,18.745,5.153,red,1.73,3);
   for(let j=0;j<count(w,5);j++)dormer(m,(j+.5)*w/count(w,5),19.094,-.901,1.67,1.79);
  }
 });
}


// Middlesex Guildhall. The three breaks along the east face of way
// 39811548 give the wings, shoulders and projecting central porch.
function pinnacle(m,x,z,y,h,r){
 m.turn(x,z,[[y,r*1.13],[y+h*.53,r],[y+h*.57,r*1.16],[y+h*.614,r*1.16],[y+h*.646,r*.87],[y+h*.945,r*.21],[y+h,.035]],pale,5);
}
function crown(m,w,y,tall=false){
 const n=max(2,round(w/.918)),dx=w/n,h=tall?1.207:.871;
 m.strip(w/2,y-.256,w+.13,.261,.28,ash);m.strip(w/2,y-.062,w+.19,.163,.326,pale);
 m.box(w/2,y+.082,-.014,w,h,.424,W,16,true,count(w,1.74));
 m.box(w/2,y+h+.029,0,w+.077,.138,.492,pale,-1,true);
 for(let j=0;j<n;j++){
  const x=(j+.5)*dx;
  m.box(x,y+h+.147,-.01,dx*.561,.456,.427,stone,-1,true);
  m.tier(1,()=>m.box(x,y+h+.547,0,dx*.706,.112,.514,pale,-1,true));
 }
}
function buttress(m,x,y,z,height,tall=false){
 const w=tall?.878:.541;
 m.strip(x,y,w*1.34,height*.38,.72,W,z,0);
 m.strip(x,y+height*.364,w*1.44,.308,.811,pale,z);
 m.strip(x,y+height*.378,w,height*.62,.531,W,z,0);
 for(let k of [.109,.683,.943])m.strip(x,y+height*k,w*1.228,.234,.631,cream,z);
 m.tier(1,()=>{
  for(let t of [-1,1])m.strip(x+t*w*.357,y+height*.409,w*.144,height*.528,.63,cream,z);
  m.panel(x,y+height*.726,z+.546,w*.585,height*.176,17);
  m.strip(x,y+.021,w*1.47,.66,.833,ash,z);
  m.strip(x,y+.624,w*1.51,.17,.889,pale,z);
  m.strip(x,y+height*.315,w*1.21,w*1.34,.829,W,z,24);
  m.strip(x,y+height*.361,w*1.413,.122,.88,stone,z);
  if(tall){
   for(const t of [-1,1])m.strip(x+t*w*.429,y+.829,w*.167,height*.267,.812,pale,z);
   m.strip(x,y+height*.502,.541,1.754,.632,W,z,17);
   m.strip(x,y+height*.502-.187,.661,.201,.753,pale,z);
  }
 });
 pinnacle(m,x,z+.239,y+height-.291,tall?3.549:2.6,w*.591);
}
function guildhall(m){
 const top=18.962;
 m.deck(guild,[],top,slate);
 m.along(guild,(w,i)=>{
  const hero=i===1||i===9||i===10||i===18,shoulder=i===12||i===16;
  if(w<2){party(m,w,top,-.177);return}
  if(i===14){
   m.panel(w/2,-.16,0,w,7.58,18);
   m.panel(w/2,7.42,0,w,2.32,17,W,3);
   m.panel(w/2,9.74,0,w,10.412,15);
   m.strip(w/2,7.372,w+.154,.32,.718,pale);m.strip(w/2,9.52,w+.144,.347,.716,cream);
   m.strip(w/2,.01,w,.14,1.144,ash);m.strip(w/2,.136,w-.412,.142,.815,stone);
   m.tier(1,()=>{
    for(let t of [-1,1]){
     m.rake(w/2+t*2.264,4.53,w/2,6.849,.524,.295,.546,pale);
     m.strip(w/2+t*2.241,.214,.253,4.39,.553,cream);
     m.strip(w/2+t*1.188,10.019,.107,9.351,.21,pale);
     gaslight(m,w/2+t*2.062,2.765,.876);
     m.rake(w/2+t*2.052,4.471,w/2,6.482,.433,.133,.494,ash);
     m.rake(w/2+t*2.491,4.624,w/2,7.086,.377,.113,.401,cream);
     for(let j=0;j<4;j++){
      const u=w/2+t*(.721+.414*j),v=6.932-.411*j;
      m.box(u,v,.21,.363,.396,.476,W,47);
     }
     m.strip(w/2+t*2.244,4.317,.543,.233,.659,pale);
     m.strip(w/2+t*1.951,.263,.174,4.244,.396,stone);
     m.strip(w/2+t*2.891,1.511,.714,1.137,.926,blue);
     m.panel(w/2+t*2.891,1.637,.938,.606,.836,24,0xdec283);
    }
   });
   m.box(w/2,6.042,.367,1.325,1.296,.511,W,24);
   m.strip(w/2,7.685,w-.294,.799,.243,ash);
   sign(m,53,w/2,7.763,.421,4.326,.517);
   m.strip(w/2,8.299,w-.124,.166,.423,pale);
   for(let j=0;j<6;j++)m.strip(w*(j+.5)/6,8.51,.816,.893,.136,W,0,j%2?17:24);
   m.strip(w/2,13.871,w-.471,.212,.226,pale);
   for(const t of [-1,1])buttress(m,w/2+t*(w/2-.176),.05,.113,23.734,true);
   return;
  }
  const n=count(w,hero?3.52:3.906),u=w/n;
  m.panel(w/2,-.176,0,w,1.584,1,0xc6c5c2,n);
  m.panel(w/2,1.408,0,w,4.684,14,0xfffaf8,n);
  m.panel(w/2,6.092,0,w,1.388,hero||shoulder?17:16,W,n*2);
  m.panel(w/2,7.48,0,w,7.11,15,W,n);
  m.panel(w/2,14.59,0,w,top-14.59,14,W,n);
  for(let y of [1.327,5.963,7.353,14.479,18.613])m.strip(w/2,y,w+.133,.212,.253,y===1.327?ash:pale);
  if(hero||shoulder){
   crown(m,w,top);
   if(shoulder)m.tier(1,()=>{
    // The shallow oriel picks up a line of gold on the return at dusk.
    m.box(w/2,7.274,.206,w-.47,7.236,.693,W,15,false,2);
    m.box(w/2,7.114,.302,w-.243,.319,.877,stone);
    m.box(w/2,10.346,.262,w-.414,.159,.785,pale);
    m.box(w/2,14.367,.34,w-.179,.235,.892,pale);
    for(const t of [-1,0,1])m.strip(w/2+t*(w*.5-.351),7.479,.179,7.092,.683,pale);
    for(const t of [-1,1]){
     m.strip(w/2+t*(w*.5-1.094),6.346,.532,.911,.644,W,0,24);
     m.strip(w/2+t*(w*.5-1.094),7.029,.671,.183,.822,pale);
    }
   });
   for(let j=0;j<=n;j++){
    const x=u*j+(j===0?.177:j===n?-.177:0);
    if(j===0||j===n||i===10||i===18)buttress(m,x,.016,.061,top+.67,j===0||j===n);
    else m.tier(1,()=>m.strip(x,1.424,.274,17.278,.336,pale));
   }
   m.tier(1,()=>{for(let j=0;j<n;j++){
    const x=(j+.5)*u;
    for(const t of [-1,1])m.strip(x+u*.19*t,7.807,.078,6.417,.163,cream);
    m.strip(x,10.396,u*.83,.156,.172,pale);
    m.strip(x,13.907,u*.792,.139,.169,stone);
   }});
   if(w>8)hip(m,w/2,top,-.227,w,12.441,4.181);
  }
 });
 // The tower reuses the surveyed central facet and the line between the
 // shoulders; no additional footprint is introduced at street level.
 m.side(guild,14,w=>{
  const y=20.079;
  m.box(w/2,y,-3.54,w,5.433,7.085,W,14,true,2);
  m.box(w/2,top,-3.54,w,1.116,7.004,stone,-1,true);
  m.strip(w/2,y-.064,w+.399,.349,.527,pale);
  m.strip(w/2,24.953,w+.094,.562,.267,W,0,17,4);crown(m,w,25.441,true);
  for(let s of [-1,1]){
   m.local(w/2+s*w/2,-3.537,s*PI/2,()=>{
    m.panel(0,20.26,.031,7.072,5.035,14,W,2);
    m.local(-3.535,0,0,()=>crown(m,7.07,25.441,true));
   });
   for(let z of [-.168,-6.924]){
    m.box(w/2+s*(w/2-.087),20.186,z,.832,7.089,.894,pale,-1,true);
    pinnacle(m,w/2+s*(w/2-.088),z,26.959,3.03,.482);
   }
  }
  m.local(w,-7.056,PI,()=>crown(m,w,25.441,true));
  flag(m,w/2,25.481,-4.69,10.311,3.612);
 });
 m.side(guild,1,w=>{for(let x of [4.529,w-3.756])stack(m,x,-6.022,top,5.89,stone,1.41,3)});
 m.side(guild,9,w=>{hip(m,w/2,top,-11.094,w-4.67,13.481,5.176);stack(m,w*.357,-5.491,top,5.763,stone,1.396,3)});
 m.side(guild,18,w=>{sign(m,61,w*.117,6.169,.277,2.087,.361)});
 for(let j of [7,8])irons(m,j,false);
}
function survey(m){
 const h=15.713;
 m.deck(surveyors,[],h,lead);
 m.along(surveyors,(w,i)=>{
  if(i>=13)return party(m,w,h,i===13?-.17:14.519,2);
  const streetSide=i===5||i===6||i<5;
  facade(m,w,h,2,[12,44],{pitch:3.271,g:5.223,clay:true,ground:11,grand:streetSide,doorAt:i===2?0:-1,front:streetSide});
  if(w<2)return;
  m.strip(w/2,h-.17,w+.077,.71,.218,W,0,9,count(w,1.83));
  if(i===5||i===6){
   const n=count(w,3.353);
   // The borough's widened carriageway meets this measured edge. Continue
   // the building's granite foot down to the road, never move the outline.
   m.box(w/2,-.147,.121,w+.079,.282,.38,grime);
   m.tier(1,()=>{
    for(let j=1;j<n;j++){
     const x=w*j/n;
     m.strip(x,4.719,.486,.283,.347,W,0,47);
     m.strip(x,10.164,.54,.36,.354,W,0,47);
     m.strip(x,10.5,.48,.17,.451,cream);
    }
   });
   for(let j=0;j<n;j++){
    const x=w*(j+.5)/n;
    if(j%2===0)pediment(m,x,h+.419,.29,w/n-.19,2.487,stone,true);
    else dormer(m,x,h+.344,-.638,1.312,1.748);
   }
   hip(m,w/2,h,-.122,w,12.17,5.202,3,.061);
   stack(m,w-2.14,-4.644,h,5.97,red,1.931,3);
  }
  if(i===2){
   m.box(w/2,4.617,.452,w+.261,.404,1.728,stone,-1,true);
   for(let t of [-1,1])column(m,w/2+t*1.553,.069,.875,4.531,.233,pale);
   sign(m,55,w/2,4.645,1.367,2.842,.346);
  }
  if(i===5){
   m.strip(w/2,5.052,w-.04,.643,.193,red);
   sign(m,55,w*.686,5.147,.274,2.768,.398);
   sign(m,60,w-2.338,5.118,.378,2.163,.33);
   // Stone oriel at the Great George Street corner.
   m.box(w-2.338,5.412,.404,3.621,9.325,1.043,W,12,false,1,2);
   for(let y of [5.494,10.09,14.717])m.box(w-2.338,y,.451,3.816,.273,1.217,pale);
   pediment(m,w-2.338,14.983,1.029,3.991,2.421,stone,true);
   flag(m,w*.515,19.476,-5.693,9.51,3.91);
  }
 });
 m.side(surveyors,0,w=>{hip(m,-.693,h,-.213,14.487,12.657,5.104);stack(m,w-1.689,-5.09,h,6.519,red,1.865,3)});
 m.side(surveyors,12,w=>hip(m,w*.5,h,-.204,w,15.789,3.869));
}
function georgeStreet(m){
 survey(m);
 for(const [p,h,n] of [[eleven,17.184,4],[eight,24.611,7],[engineers,21.365,4]]){
  let ice=p===engineers,clay=p===eleven;
  m.deck(p,[],h,lead);
  m.along(p,(w,i)=>{
   const front=ice?i===6:i===0,side=ice&&[1,3,5].includes(i);
   if(front||side){
    const dx=ice?3.62:clay?2.651:3.154;
    facade(m,w,h,n-1,ice?[11,5,7]:clay?[13]:[4,4,7],{pitch:dx,g:ice?5.95:4.322,clay,ground:clay?13:6,doorAt:front?ice?7:0:-1,grand:ice,bal:clay});
    hip(m,w/2,h,-.228,w,clay?10.556:13.77,3.366);
    for(let x=dx;x<w;x+=dx*4)stack(m,x,-5.836,h,4.726,clay?red:stone,1.639,3);
    if(ice&&front){
     const n=count(w,dx),b=w/n;
     for(let j=-2.5;j<=2.5;j++)column(m,w/2+j*b,6.017,.61,10.957,.446,pale);
     pediment(m,w/2,h+.031,.893,b*5+.511,3.668,pale,true);
     balcony(m,w/2,5.92,b*5,1.08,true);
     sign(m,65,w/2,5.391,.84,6.381,.461);
    }
   }else if(w>2.1){m.panel(w/2,-.17,0,w,h+.17,clay?13:4,0xe2d5c9,count(w,3.217),n)}else party(m,w,h,-.17);
  });
 }
}
function conference(m){
 // A deliberately different silhouette in Broad Sanctuary: deep horizontal
 // spandrels, gold-grey glazing and concrete fins behind the Guildhall.
 const h=23.316;
 courts(m,centre,centreCourts,h,19);
 m.along(centre,(w,i)=>{
  m.panel(w/2,-.164,0,w,4.934,31,0xa1a7a8,count(w,4.17));
  m.panel(w/2,4.77,0,w,h-4.77,19,0xd9d7cc,count(w,2.94),5);
  for(let y of [4.633,11.862,19.269,h-.451])m.strip(w/2,y,w+.211,.547,.331,0xadaea7);
  if(i!==0&&i!==10&&i!==9)return;
  const n=count(w,6.341);
  for(let j=0;j<=n;j++)m.strip(w*j/n,0,.39,h,.469,0xc3bfb2);
  if(i===0){
   m.box(w/2,4.369,.923,24.591,.532,2.712,lead,-1,true);
   sign(m,57,w/2,4.442,2.325,5.804,.419);
   for(const t of [-1,1]){
    const x=w/2+t*9.928;
    m.box(x,0,1.327,.387,4.396,.42,0x909596,-1,true);
    m.box(x,4.014,1.153,.419,.366,2.186,0xc7c5b9,-1,true);
    m.strip(w/2+t*17.621,.089,5.173,4.442,.619,W,0,46,2);
   }
   for(let j=0;j<5;j++){
    m.box(w/2+(j-2)*2.668,.013,.348,2.64,4.226,.331,W,19);
    m.box(w/2+(j-2)*2.668,4.293,1.418,1.951,.054,.173,0xffedcb,-2,true);
   }
   m.box(w/2,h,-6.232,39.668,1.748,6.041,0x93999e,46,true,13);
   m.box(w/2,h+1.712,-6.232,40,.176,6.236,0x888883,-1,true);
  }
 });
}

// The axial view finishes in foliage rather than empty sky. Only the trees
// in the sightline beyond Storey's Gate, outside the playable envelope; no
// overlap if the main survey grows. Cut-out crowns don't cast card shadows.
function parkEdge(m,data){
 for(const [x,z] of park){
  if(data?.trees?.some(([u,v])=>hypot(x-u,z-v)<3.8))continue;
  const h=13.34+5.022*(1+sin(x*3.8+z*11)),w=h*(.824+.081*cos(z));
  m.turn(x,z,[[0,h*.019],[h*.582,h*.009]],0x544a39,5);
  for(let j=0;j<3;j++)m.local(x,z,PI*j/3+z*.314,()=>{
   m.panel(0,h*.127,0,w,h*.902,42,j===1?0xe0e7b7:W);
  });
  const a=w*.382;
  m.q([x-a,h*.604,z-a],[x+a,h*.59,z-a],[x+a,h*.778,z+a],[x-a,h*.782,z+a],W,42);
 }
 m.banks[0].flush(m.scene,m.mat,'Terraces • St James’s Park edge',false);
}
export function buildTerraces(scene,ctx,data){
 const night={value:0},m=new Yard(scene,paint(ctx,night));
 exchequer(m);m.finish('Great George Street');
 whitehall(m);m.finish('King Charles Street');
 parliamentHouse(m);m.finish('Bridge Street');
 derbyGate(m);richmondHouse(m);m.finish('Parliament Street');
 m.twoLevels=true;
 guildhall(m);georgeStreet(m);conference(m);m.finish('Broad Sanctuary');
 parkEdge(m,data);
 const lods=m.lods;
 return function update({camera,night:amount=0}){
  night.value=amount;
  if(!camera)return;
  const eye=camera.position;
  for(const [mesh,box,tier] of lods){
   const reach=tier===1?267:52;
   mesh.visible=box.distanceToPoint(eye)<reach;
  }
 };
}
