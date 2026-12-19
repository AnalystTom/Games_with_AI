// Lamp spill is baked to one byte per static vertex. No lights are added to
// the parent scene, so shader cost doesn't change as the player walks past a
// window. The shared light rig supplies the actual sun and environment.
import * as T from 'three';

const grain=`
float fleck(vec2 p) {
  vec3 a=fract(p.xyx*vec3(.1177,.1889,.1773));
  a+=dot(a,a.yzx+31.11);return fract((a.x+a.y)*a.z);
}
float flecks(vec2 p) {
  vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
  return mix(mix(fleck(i),fleck(i+vec2(1.,0.)),f.x),mix(fleck(i+vec2(0.,1.)),fleck(i+1.),f.x),f.y);
}`;
const cobbles=`
// Tone across courses rather than one repeating grid. The fine layer carries
// joints and wear; the broad layer gathers water in patches and in the kennel.
vec2 lane=lostP.xz;
float slurry=flecks(lane*vec2(2.41,.814));
float coarse=flecks(lane*vec2(.993,.506)+.08*slurry);
float pits=flecks(lane*12.24);
float kennel=1.-smoothstep(.034,.208,abs(lane.x+.048*(slurry-.5)));
float basin=.63*coarse+.25*slurry+.12*pits+.114*kennel;
float damp=smoothstep(.632,.725,basin+.154*soak);
float grit=.58+.48*slurry+.248*pits;
diffuseColor.rgb*=grit*(1.-.40*damp)*(1.-.253*kennel);
`;
const puddles=`
// The period chapter doesn't render a road mirror. Estimate the opening
// between the eaves analytically in the reflected direction instead. This
// keeps the extra glancing sky just on the wet stones, not in covered shops.
vec3 ld=normalize(lostP-cameraPosition);
vec3 skinN=vec3((pits-.5)*.031,1.,(slurry-.5)*.025);
vec3 ray=reflect(ld,normalize(skinN));
float run=clamp(7.4/max(ray.y,.079),0.,43.);
vec2 seen=lane+ray.xz*run;
float openGap=max(1.-smoothstep(6.,10.,abs(seen.y-54.)),1.-smoothstep(6.,9.,abs(seen.y+64.)));
float slot=1.-smoothstep(1.35,2.27,abs(seen.x));
float sky=max(slot,.72*openGap);
float graze=pow(1.-max(.0,-ld.y),3.35);
vec3 glint=mix(vec3(.146,.106,.075),vec3(.63,.723,.845),sky);
float varied=.47+.53*smoothstep(.13,.67,texture2D(map,vMapUv).r);
outgoingLight+=damp*graze*varied*glint*(.57-.486*dusk)*(.34+.66*soak);
`;
const face=`
// Ragged tide line in lime and stone, dirty soles and uneven limewash.
vec2 patina=vec2(lostP.x+.861*lostP.z,lostP.y);
float soot=flecks(patina*vec2(1.063,.71))*.64+flecks(patina*vec2(6.48,2.171))*.36;
float streak=flecks(patina*vec2(11.22,.927));
float foot=1.-smoothstep(.07,.91,lostP.y+.336*(soot-.5));
float dampWall=1.-smoothstep(-7.22,-4.43,lostP.y+.77*soot+.24*streak);
float rub=.687+.43*soot+.151*streak;
diffuseColor.rgb*=mix(vec3(1.),vec3(.59,.64,.46),dampWall)*rub*(1.-foot*.153);
`;
export function bake(work,materials) {
  const bins=new Map();
  for(const p of work.lamps) {
    const cell=Math.floor(p[2]/4);
    for(let j=cell-1;j<=cell+1;j++) {
      if(!bins.has(j))bins.set(j,[]);
      bins.get(j).push(p);
    }
  }
  const level={value:.137},dusk={value:0},soak={value:.72};
  for(const [key,m] of Object.entries(materials)) {
    if(!m.isMeshStandardMaterial || key==='wick')continue;
    const street=key==='street',wall=key==='stone'||key==='lime';
    m.customProgramCacheKey=()=> 'lost-spill-v2'+(street?'lane':wall?'ashlar':'');
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{lostIntensity:level,dusk,soak});
      shader.vertexShader=`attribute float spill;
varying float wickLight;varying vec3 lostP;
`+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        wickLight=spill;lostP=position;`);
      shader.fragmentShader=`uniform float lostIntensity,dusk,soak;
varying float wickLight;varying vec3 lostP;
${street||wall?grain:''}
`+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        ${street?cobbles:wall?face:''}`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          ${street?'roughnessFactor=mix(roughnessFactor,.126,damp);':''}`)
        .replace('#include <opaque_fragment>',`
        ${street?puddles:''}
        outgoingLight+=lostIntensity*wickLight*vec3(1.,.434,.126)*(diffuseColor.rgb+.019);
        #include <opaque_fragment>`);
    };
  }
  work.root.traverse(m=>{
    if(!m.isMesh || !m.material.isMeshStandardMaterial || m.material===materials.wick)return;
    const g=m.geometry,p=g.attributes.position.array,c=g.attributes.color.array,n=g.attributes.normal.array;
    const values=new Uint8Array(p.length/3),street=m.material===materials.street;
    const moving=m.parent!==work.root;
    if(!moving)for(let i=0,j=0;i<p.length;i+=3,j++) {
      const x=p[i],y=p[i+1],z=p[i+2];
      if(y<-4.64 && m.material===materials.stone) {
        const v=.52+.48*Math.min(1,Math.max(0,(y+8.26)/2.91));c[i]*=v;c[i+1]*=v*1.043;c[i+2]*=v;
      }
      if(Math.abs(x)>10 || y<-.41 || y>6.63)continue;
      const a=bins.get(Math.floor(z/4));if(!a)continue;
      let light=0;
      for(let k=0;k<a.length;k++) {
        const v=a[k],dx=v[0]-x,dy=v[1]-y,dz=v[2]-z,d2=dx*dx+dy*dy+dz*dz;
        if(d2>15.9)continue;
        const l=Math.sqrt(d2+.03),dot=Math.max(.04,(dx*n[i]+dy*n[i+1]+dz*n[i+2])/l);
        light+=(.31+.69*dot)*(1-d2/16)**2/(.61+d2);
      }
      values[j]=Math.min(255,Math.round(light*(street?396:192)));
    }
    g.setAttribute('spill',new T.BufferAttribute(values,1,true));
  });
  return (night,t,wet=.72)=>{
    level.value=(.39+2.12*night)*(1+.048*Math.sin(t*9.68)+.033*Math.sin(t*14.19));
    dusk.value=night;soak.value=wet;
  };
}
