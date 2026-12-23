// Hyde Park, summer 1851. The 24 ft grid comes from the exhibition accounts.
// These are local theatrical coordinates, not a recovered survey of the park.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';
import {clamp} from './city.mjs';
import {gallery} from './gallery.mjs';
export const bay=7.3152;
export const hydePark={street:[],origin:[51.50326,-.17048,.04],trees:[],river:null,blocks:[],paths:[],buildings:[],grass:[]};
export const palaceLights=[['Amber light',.19,0,0,.05,'16:35'],['Open sky',1,0,0,.01,'12:40'],['Silver light',.6,0,.56,.21,'14:22'],['Rain on glass',.46,0,1,.95,'15:15']];
const {abs,PI}=Math;
export const roomViews=[
 {name:'Under the glass',x:1.12,z:17.24,yaw:-.088,pitch:.202},
 {name:'The south entrance',x:-5.16,z:96.5,yaw:.167,pitch:.289},
 {name:'The elms',x:1.42,z:53.4,yaw:-.078,pitch:.253},
 {name:'Osler’s fountain',x:-7.07,z:6.85,yaw:.792,pitch:.216},
 {name:'The silk loom',x:-42.14,z:.11,yaw:-3.004,pitch:.043},
 {name:'The stereoscope',x:25.52,z:-.816,yaw:-.104,pitch:-.044},
 {name:'The musical clock',x:46.78,z:-.73,yaw:2.948,pitch:.141},
 {name:'The printing press',x:-24.38,z:-.71,yaw:-.308,pitch:-.052},
 {name:'The high gallery',x:-23.58,z:11.683,yaw:1.123,pitch:-.135},
 {name:'The long view',x:70,z:-1.34,yaw:-PI*.495,pitch:.088}
];
// Both flights share a section in their own right-handed coordinates. U goes
// uphill from the last tread out onto the landing, V towards the parapet.
export const stairs=[{x:-8.95,z:20.85,angle:PI/2},{x:-57.95,z:8.95,angle:0}];
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
const run=15.05;
function floorHeight(x,z){
 if(x<=-10.85&&z>=10.85&&z<=55.1)return bay;
 if(x<-7.05&&z>17.1&&x>-11.1&&z<36)return bay*clamp((35.9-z)/run);
 if(x<-54.22&&z>7.05&&z<11.1)return bay*clamp((73+x)/run);
 return 0;
}
function inside(x,z,r){
 if(z>58.4){
   if(z<=61.12-r)return abs(x)<10.52-r;
   if(z<63.34+r)return abs(x)<3.43-r;
   return abs(x)<43.35-r&&z<103-r;
 }
 if(abs(x)<10.55-r&&z>-58.82+r)return true;
 if(abs(z)<10.55-r&&abs(x)<76.64-r)return true;
 // Four courts are set pieces. Only the inner L of the SW gallery is open.
 if(x<-11.23-r&&z>11.23+r&&((x>-15.86+r&&z<54.68-r)||(x>-73.61+r&&z<15.86-r)))return true;
 return (z>17.25+r&&z<20.85-r&&x>-12.8&&x<-8.1)||(x<-54.35-r&&x>-57.95+r&&z<12.8&&z>8.1);
}
function boards(root){
 const plank=new LitSurface({color:0xbea781,roughness:.684,metalness:.021});
 plank.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 hallPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  hallPos=(modelMatrix*vec4(transformed,1.)).xyz;`);
  s.fragmentShader=`varying vec3 hallPos;
   float patina(vec2 a){vec3 a3=fract(vec3(a.xyx)*vec3(.0771,.0873,.0823));a3+=dot(a3,a3.yzx+19.19);return fract((a3.x+a3.y)*a3.z);}
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=hallPos.xz;float row=floor(p.y/.18);
   float grain=sin(p.y*254.+sin(p.x*1.6+row)*1.4+sin(p.x*3.82)*.62+row);
   vec2 u=p/vec2(4.21,.18)+vec2(patina(vec2(row))*3.,0.);
   float board=patina(floor(u));vec2 edge=.5-abs(fract(u)-.5);vec2 du=max(fwidth(u),vec2(.0001));
   float gap=1.-min(1.,min((edge.x+.5*du.x-.00087)/du.x,(edge.y+.5*du.y-.013)/du.y));
   float wear=1.-smoothstep(.0004,.05,du.y);float g=sin(1534.*p.y+sin(12.*p.x+row)+grain*1.79);
   diffuseColor.rgb*=vec3(1.,.98,.944)*(.77+.34*board+.088*grain*(1.-smoothstep(.03,.23,du.y))+.092*g*wear)*(1.-.73*gap*(1.-smoothstep(.31,.99,du.y)));
   `);
 };
 const floor=new T.Mesh(new T.PlaneGeometry(77*bay,17*bay),plank);floor.rotation.x=-PI/2;floor.receiveShadow=true;root.add(floor);
}
export function exhibition(scene,ctx,artists){
 const blocks=[],blockers=[],modules=[];
 const hall={bay,height:bay,circle(x,z,r){blockers.push([x,z,r])},box(x,z,w,d){blocks.push(rect(x,z,w,d))}};
 boards(scene);gallery(scene,bay,run,stairs);
 // Ground barriers and balustrade end returns. The two monumental stairs
 // lead anticlockwise to the gallery, with a shared flight and landing.
 for(const [x,z,w,d] of [[-7.21,26.54,.157,18.73],[-10.73,28.39,.224,15.04],[-9.14,17.16,3.98,.18],[-63.69,7.21,18.88,.157],[-65.43,10.73,15.12,.224],[-54.25,9.14,.18,3.98]])hall.box(x,z,w,d);
 for(const [key,build] of Object.entries(artists)){
  const root=new T.Group();root.name='1851 · '+key;scene.add(root);
  const part=build(root,ctx,hall);if(part)modules.push(part);
 }
 return {name:'Crystal Palace',bounds:[-78,-62,78,104],noTrees:true,blocks,blockers,
  valid:inside,ground:floorHeight,views:roomViews,postcard:{name:'Osler’s glass fountain',at:[0,4,0]},
  attach(district){hall.valid=(x,z,r)=>district.valid(x,z,r)},
  update(state){for(const m of modules)m.update?.(state)},
  dispose(){for(const m of modules)m.dispose?.()}};
}
