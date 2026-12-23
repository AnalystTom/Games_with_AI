// Energy-conserving bloom: a chain of half-size images, filtered on the way
// down and spread with a tent on the way up. There is no brightness threshold,
// so only light far above the exposure visibly leaves its source.
import * as T from 'three';
const downFS=`
varying vec2 st;uniform sampler2D source;uniform vec2 texel;uniform float first;
vec3 tap(float x,float y){return texture2D(source,st+vec2(x,y)*texel).rgb;}
float calm(vec3 c){return first>.5?1./(1.+max(c.r,max(c.g,c.b))):1.;}
void main(){
 vec3 a=tap(-1.,1.),b=tap(1.,1.),c=tap(-1.,-1.),d=tap(1.,-1.);
 vec3 l=tap(-2.,0.),r=tap(2.,0.),u=tap(0.,2.),n=tap(0.,-2.),m=tap(0.,0.);
 vec3 tl=tap(-2.,2.),tr=tap(2.,2.),bl=tap(-2.,-2.),br=tap(2.,-2.);
 vec3 g[5];g[0]=(a+b+c+d)*.25;g[1]=(tl+u+l+m)*.25;g[2]=(u+tr+m+r)*.25;g[3]=(l+m+bl+n)*.25;g[4]=(m+r+n+br)*.25;
 vec3 sum=vec3(0.);float w=0.;
 for(int i=0;i<5;i++){float k=(i==0?.5:.125)*calm(g[i]);sum+=g[i]*k;w+=k;}
 gl_FragColor=vec4(min(sum/w,vec3(60.)),1.);
}`;
const upFS=`
varying vec2 st;uniform sampler2D source;uniform vec2 texel;uniform float share;
vec3 tap(float x,float y){return texture2D(source,st+vec2(x,y)*texel).rgb;}
void main(){
 vec3 c=tap(0.,0.)*4.+(tap(1.,0.)+tap(-1.,0.)+tap(0.,1.)+tap(0.,-1.))*2.+tap(1.,1.)+tap(-1.,1.)+tap(1.,-1.)+tap(-1.,-1.);
 gl_FragColor=vec4(c/16.,share);
}`;
export function bloom(screen,levels,type){
 const chain=Array.from({length:levels},()=>new T.WebGLRenderTarget(2,2,{type,depthBuffer:false}));
 const v={source:{value:null},texel:{value:new T.Vector2()},first:{value:0},share:{value:.62}};
 const down=screen(downFS,v),up=screen(upFS,v,{transparent:true});
 const from=t=>{v.source.value=t.texture;v.texel.value.set(1/t.width,1/t.height)};
 return {
  texture:chain[0].texture,
  resize(w,h){for(const t of chain){w=Math.max(2,w>>1);h=Math.max(2,h>>1);t.setSize(w,h)}},
  paint(r,image,px){
   v.source.value=image;v.texel.value.copy(px);v.first.value=1;down(r,chain[0]);v.first.value=0;
   for(let i=1;i<levels;i++){from(chain[i-1]);down(r,chain[i])}
   // Blend over each larger image without clearing what it already holds.
   for(let i=levels-1;i>0;i--){from(chain[i]);up(r,chain[i-1])}
  }
 };
}
