// One physically based surface for everything the city is built from. Each
// module still paints its own albedo in onBeforeCompile; this adds the shared
// normal and roughness detail afterwards, just before the lights are summed.
import * as T from 'three';
const detail={pbrMap:{value:null},pbrWet:{value:0}};
export function surfaceDetail(ctx){
 const map=ctx.tex('pavingN');map.colorSpace=T.NoColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=ctx.compact?1:4;
 detail.pbrMap.value=map;detail.pbrWet=ctx.u.wet;
}
// Object space, so the grain is locked to moving vehicles as well as walls.
const vertex=`void main() {
 pbrP=position;
 #ifdef USE_INSTANCING
  pbrP*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 #endif`;
const fragment=`{
 float range=length(vViewPosition);
 float near=1.-smoothstep(16.,64.,range);
 vec3 flat_=abs(cross(dFdx(pbrP),dFdy(pbrP)));
 vec2 at=flat_.x>max(flat_.y,flat_.z)?pbrP.zy:flat_.y>flat_.z?pbrP.xz:pbrP.xy;
 vec3 fine=texture2D(pbrMap,at*.71).rgb-.5,broad=texture2D(pbrMap,at*.093).rgb-.5;
 // Weathering is broken up at two scales. Polished parts stay polished.
 float worn=smoothstep(.1,.55,roughnessFactor);
 roughnessFactor+=pbrGrain.x*worn*(.34*fine.b*near+.42*broad.b);
 vec3 upward=normalize((vec4(normal,0.)*viewMatrix).xyz);
 roughnessFactor*=1.-.34*pbrGrain.x*pbrWet*smoothstep(.2,.9,upward.y);
 roughnessFactor=clamp(roughnessFactor,.045,1.);
 if(near*pbrGrain.x>.003){
  vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition);
  vec2 sx=dFdx(at),sy=dFdy(at);
  vec3 a=cross(Y,normal),b=cross(normal,X);
  vec3 t=a*sx.x+b*sy.x,u=a*sx.y+b*sy.y;
  float big=max(dot(t,t),dot(u,u));
  vec3 bent=normal;
  if(big>0.)bent+=(t*fine.x+u*fine.y)*inversesqrt(big)*pbrGrain.x*near*worn*.9;
  // Mortar, courses and seams already in the paint become shallow relief.
  float h=dot(diffuseColor.rgb,vec3(.23,.625,.145));
  float det=dot(X,a)*(gl_FrontFacing?1.:-1.);
  vec2 slope=clamp(vec2(dFdx(h),dFdy(h)),-.25,.25)*pbrGrain.y*near*.011;
  bent=normalize(bent)*max(abs(det),1e-9)-sign(det)*(slope.x*a+slope.y*b);
  normal=normalize(bent);
 }
}
#include <lights_physical_fragment>`;
export class LitSurface extends T.MeshStandardMaterial{
 // grain: strength of the shared texture; relief: height taken from the paint.
 constructor({grain=.3,relief=0,...rest}={}){super(rest);this.grain=new T.Vector2(grain,relief)}
 copy(source){super.copy(source);this.grain=source.grain.clone();return this}
 customProgramCacheKey(){return 'lit:'+(this.recipe?.toString()??'')}
 set onBeforeCompile(f){this.recipe=f?.recipe??f}
 get onBeforeCompile(){
  const {recipe,grain}=this,wrapped=(sh,renderer)=>{
   recipe?.(sh,renderer);Object.assign(sh.uniforms,detail,{pbrGrain:{value:grain}});
   sh.vertexShader='varying vec3 pbrP;\n'+sh.vertexShader.replace('void main() {',vertex);
   sh.fragmentShader='varying vec3 pbrP;uniform sampler2D pbrMap;uniform vec2 pbrGrain;uniform float pbrWet;\n'
    +sh.fragmentShader.replace('#include <lights_physical_fragment>',fragment);
  };
  wrapped.recipe=recipe;return wrapped;
 }
}
// Stone, brick, plaster, leaves: anything without a deliberate sheen.
export class LitMatte extends LitSurface{
 constructor(params={}){super({roughness:.86,metalness:0,grain:1,relief:1,...params})}
}
// Light through a leaf is diffuse. The highlight keeps the ordinary cosine;
// without it, GGX divides by almost nothing on leaves lit from behind.
export const leafLight=irradiance=>T.ShaderChunk.lights_physical_pars_fragment
 .replace('vec3 irradiance = dotNL * directLight.color;',irradiance)
 .replace('reflectedLight.directSpecular += irradiance *','reflectedLight.directSpecular += dotNL * directLight.color *');
// Rain, spray and sparks are gone by the next frame. Their opacity is taken out
// of the HDR alpha channel, which tells the temporal pass to trust the present.
export function transient(material){
 return Object.assign(material,{transparent:true,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,
  blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});
}
