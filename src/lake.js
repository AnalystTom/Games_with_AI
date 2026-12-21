// Drawing the island, its mirror, and the life on either side of the surface.
const canvas=document.getElementById('art'), $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const lowPower=matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<=4;
let renderer,camera,shadowCam,lightTarget,worldRT,mirrorRT,fishRT,glowRT,fogRT,wideRT,waterMaterial,landMaterial,waterPlane,mainScene;
let solids,waterScene,koiScene,skyScene,fullscreenScene,screenQuad,postFX,blur,ortho,shadowMaterial;
const uniformMap=o=>Object.fromEntries(Object.entries(o).map(([k,value])=>[k,{value}]));
const U=uniformMap({
  uChapter:0,uShore:-1,uAge:100,uClock:0,uMirror:1,uNight:0,uDusk:0,uBreath:0,uOpening:0,uFire:0,uGlass:0,uTouch:new T.Vector4(0,0,0,99),
  uSeason:new T.Vector4(0,1,0,0),sunDir:new T.Vector3(1,1,0).normalize(),sunWash:hex(0xffefce),lakeFloor:new T.Vector3(),lakeBody:new T.Vector3(),skyLight:new T.Vector3(),cloudLight:new T.Vector3(),
  uRes:new T.Vector2(1,1),uPitch:.32,lightSpace:new T.Matrix4(),lamps:Array.from({length:8},()=>new T.Vector4(0,0,0,0)),circles:Array.from({length:10},()=>new T.Vector4(0,0,-100,0)),
  nearD:2.3,farD:2500,quality:1,focalPixels:1700,atlas:null,lightDepth:null,shallows:null,imageWater:null,imageKoi:null,image:null,depths:null,glow:null,fog:null
});
const shader=(vs,fs,more={})=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:U,side:T.DoubleSide,...more});
let width=0,height=0,pixels=1,dpr=1,accum=0,frames=0,clock=0,dirtyView=5,frameID=0,was=0,lastMirror=-1e4,tide=0;
let mode=0,season=1,swatch=new T.Vector4(),activeChange=false,still=!!params.get('still'),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let angle=0,pitch=0,zoom=1,goalAngle=0,goalPitch=0,goalZoom=1,orbit=0,panX=0,panY=0,panToX=0,panToY=0,visited=false,cutAt=-8,cutSince=-8;
let paused=false,touched=-15,actionAt=-120,openingAt=-8,flashed=-60,until=0,glowOn=false,ringN=0;
let quality=lowPower?.83:1,hq=false,currentFps=0,timers=[],flowStopped=false,baseCamera=new T.Vector3();
function makeTarget(x=1,y=1,depth=false,float=false,samples=0){
  const t=new T.WebGLRenderTarget(x,y,{type:float?T.HalfFloatType:T.UnsignedByteType,depthBuffer:depth,samples,stencilBuffer:false});t.texture.generateMipmaps=false;return t;
}
function initRenderer(){
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
 if(!gl)return false;
 renderer=new T.WebGLRenderer({canvas,context:gl,antialias:false,alpha:false});renderer.autoClear=false;renderer.info.autoReset=false;renderer.setClearColor(0x000000,0);
 const hdr=renderer.extensions.has('EXT_color_buffer_float');
 camera=new T.PerspectiveCamera(22,1,U.nearD.value,U.farD.value);shadowCam=new T.OrthographicCamera(-8.05,8.05,7.77,-7.77,.2,36);
 solids=new T.Scene();koiScene=new T.Scene();waterScene=new T.Scene();skyScene=new T.Scene();fullscreenScene=new T.Scene();
 mainScene=new T.Scene();mainScene.add(solids,waterScene,skyScene);
 U.atlas.value=atlas();
 const shadowSize=lowPower?2048:3072;
 lightTarget=makeTarget(shadowSize,shadowSize,true);let dep=new T.DepthTexture(shadowSize,shadowSize,T.UnsignedIntType);
 dep.compareFunction=T.LessEqualCompare;dep.minFilter=dep.magFilter=T.LinearFilter;lightTarget.depthTexture=dep;U.lightDepth.value=dep;
 shadowMaterial=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
 worldRT=makeTarget(1,1,true,hdr,lowPower?0:4);worldRT.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
 mirrorRT=makeTarget(1,1,true);fishRT=makeTarget(1,1,true);
 glowRT=makeTarget(1,1,false,hdr);fogRT=makeTarget(1,1,false,hdr);wideRT=makeTarget(1,1,false,hdr);
 U.imageWater.value=mirrorRT.texture;U.imageKoi.value=fishRT.texture;U.image.value=worldRT.texture;U.depths.value=worldRT.depthTexture;U.glow.value=glowRT.texture;U.fog.value=fogRT.texture;
 landMaterial=shader(gardenVS,gardenFS);waterMaterial=shader(waterVS,waterFS);
 waterPlane=new T.Mesh(new T.PlaneGeometry(5200,5200),waterMaterial);waterPlane.rotation.x=-PI/2;waterPlane.renderOrder=2;waterScene.add(waterPlane);
 ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 blur=shader(screenVS,blurFS,{uniforms:uniformMap({tex:null,stepXY:new T.Vector2(1,1),firstPass:1}),depthTest:false,depthWrite:false});
 postFX=shader(screenVS,postFS,{depthTest:false,depthWrite:false});screenQuad=new T.Mesh(new T.PlaneGeometry(2,2),postFX);screenQuad.frustumCulled=false;fullscreenScene.add(screenQuad);
 fit();return true;
}
function fit(){
 width=window.innerWidth;height=window.innerHeight;if(!renderer||!width||!height)return;
 pixels=width*height;
 const budget=hq?(lowPower?2680000:4380000):lowPower?1520000:2916000;
 dpr=hq?min(3.72,sqrt(budget/pixels),3276/max(width,height)):(+params.get('dpr')||min(max(1.29,window.devicePixelRatio),sqrt(budget/pixels))*quality);
 const w=round(width*dpr),h=round(height*dpr);
 renderer.setSize(w,h,false);U.uRes.value.set(w,h);camera.aspect=width/height;
 worldRT.setSize(w,h);mirrorRT.setSize(ceil(w*(lowPower?.485:.66)),ceil(h*(lowPower?.485:.66)));fishRT.setSize(ceil(w*.68),ceil(h*.68));
 glowRT.setSize(ceil(w*.3333),ceil(h*.3333));wideRT.setSize(ceil(w/7),ceil(h/7));fogRT.setSize(ceil(w/12),ceil(h/12));
 dirtyView=4;resizeBower();
}
function target(rt){renderer.setRenderTarget(rt);renderer.clear(true,true,false)}
function shadow(){
 let dir=U.sunDir.value;shadowCam.position.copy(dir).multiplyScalar(17);shadowCam.position.y+=2.1;shadowCam.lookAt(0,2.1,0);shadowCam.updateMatrixWorld();
 U.lightSpace.value.multiplyMatrices(shadowCam.projectionMatrix,shadowCam.matrixWorldInverse);
 target(lightTarget);solids.overrideMaterial=shadowMaterial;renderer.render(solids,shadowCam);solids.overrideMaterial=null;
}
function install(id){
 if(garden){
   for(let scene of [solids,koiScene,skyScene]){let trash=new Set();scene.traverse(o=>{if(o.geometry)trash.add(o.geometry);if(o.material&&o.material!==landMaterial)o.material.dispose()});trash.forEach(g=>g.dispose());scene.clear()}
   garden.map.dispose();
 }
 mode=id;U.uChapter.value=id;let g=makeGarden(id);actionAt=openingAt=touched=flashed=-120;glowOn=false;
 U.uShore.value=g.shore?id:-1;U.uAge.value=120;U.uGlass.value=g.baseGlow||0;U.uFire.value=0;
 solids.add(new T.Mesh(g.static,landMaterial));
 for(let q of g.mobiles)solids.add(q.mesh);
 U.sunDir.value.copy(vec(g.dir)).normalize();U.shallows.value=g.map;
 for(let j=0;j<8;j++)U.lamps.value[j].fromArray(g.lights[j]||[0,0,0,0]);
 U.circles.value.forEach(c=>c.z=-100);U.uDusk.value=g.dusk;U.uNight.value=g.night;
 season=g.season;chooseSeason(season,true);centerView(true);setPalette();
 cutAt=clock;cutSince=clock;lastMirror=-100;visited=false;flowStopped=false;
 shadow();addLife();dirtyView=3;setChapter();
}
function centerView(force=false){
 goalAngle=garden.yaw;goalPitch=garden.pitch;goalZoom=1;orbit=0;panToX=panToY=0;
 if(force){pitch=goalPitch;angle=goalAngle;zoom=goalZoom;panX=panY=0}dirtyView=3;
}
function chooseSeason(s,force=false){
 season=s;swatch.set(0,0,0,0).setComponent(s,1);
 if(force)U.uSeason.value.copy(swatch);dirtyView=3;updateSeasonControls();
}
function setPalette(){
 const g=garden,a=U.uSeason.value,s=[a.x,a.y,a.z,a.w];
 const defaultSky=[[0x184456,0x388890,0x96bfc5,0xffeee6],[0x113954,0x416c97,0x82a4cd,0xe0efff],[0x2a3546,0x736c7a,0xb98e8b,0xffd5ab],[0x16283d,0x486083,0x93b2df,0xe5f5ff]];
 const lake=[U.lakeFloor,U.lakeBody,U.skyLight,U.cloudLight];
 for(let i=0;i<4;i++){
   let c=lake[i].value.set(0,0,0);
   for(let j=0;j<4;j++)if(s[j]>.001)c.addScaledVector(hex(g.palette[i]).lerp(hex(defaultSky[j][i]),g.season===j?0:g.night>.5?.27:g.shore?.54:.81),s[j]);
 }
 U.uDusk.value=clamp(g.dusk*.67+s[g.season]*g.dusk*.33+.16*(g.season===2?0:a.z));
 U.uNight.value=g.night;
 U.sunWash.value.set(1.15,1.026,.769).lerp(new T.Vector3(1.25,.871,.532),U.uDusk.value).lerp(new T.Vector3(.96,1.027,1.19),a.w).lerp(new T.Vector3(.48,.568,.903),g.night);
 if(g.tint)U.sunWash.value.multiply(vec(g.tint));
}
function aim(dt){
 let g=garden,delta=goalAngle-angle,deltaZ=goalZoom-zoom,deltaP=goalPitch-pitch;
 let factor=1-exp(-dt*10.8);
 angle+=delta*factor;zoom+=deltaZ*factor;pitch+=deltaP*factor;
 panX+=(panToX-panX)*factor;panY+=(panToY-panY)*factor;
 if(abs(delta)+abs(deltaZ)+abs(deltaP)+abs(panX-panToX)+abs(panY-panToY)>.0004)dirtyView=3;
 if(!visited&&!reduced&&!still)orbit=.057*sin((clock-cutAt)*.137);
 let az=angle+orbit,tilt=pitch;
 let span=max(g.span,g.wide/max(camera.aspect,.22)*((g.shore?.728:.689)+(g.shore?.272:.311)*min(1,camera.aspect/1.46)));
 const dist=span/(2*Math.tan(.5*21.5*PI/180))/zoom;
 const center=new T.Vector3(cos(az)*panX,g.target+panY-.594*smooth(1.,.41,camera.aspect),-sin(az)*panX);
 camera.position.set(dist*sin(az)*cos(tilt),dist*sin(tilt),dist*cos(az)*cos(tilt)).add(center);
 camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 U.uPitch.value=sin(tilt);U.focalPixels.value=U.uRes.value.y*camera.projectionMatrix.elements[5]*.5;
 if(camera.position.distanceToSquared(baseCamera)>.0036)dirtyView=max(dirtyView,1);
}
function downscale(input,rt,f,first){
 let u=blur.uniforms;u.tex.value=input.texture;u.stepXY.value.set(f/input.width,f/input.height);u.firstPass.value=first;
 screenQuad.material=blur;target(rt);renderer.render(fullscreenScene,ortho);
}
function draw(dt=0,force=false){
 if(!garden)return;
 const g=garden;
 clock+=dt;g.clock+=dt;U.uClock.value=clock;U.uTouch.value.w=clock-touched;
 const since=clock-actionAt;g.trigger=since;U.uAge.value=since;
 U.uBreath.value=exp(-max(0,clock-touched)*.79)*2.93;
 U.uOpening.value=clamp(1-exp(-(clock-openingAt)*7))*exp(-max(0,clock-openingAt-2.4)*1.53);
 U.uFire.value=(.5+.5*cos(since*6.1))*exp(-since*.34)*1.35+exp(-(clock-flashed)*.88);
 U.uGlass.value=lerp(U.uGlass.value,glowOn?.99:g.baseGlow||0,1-exp(-dt*4));
 const s=U.uSeason.value;
 if(s.dot(swatch)<.99996){s.lerp(swatch,1-exp(-dt*1.81));if(s.dot(swatch)>.99996)s.copy(swatch);setPalette();dirtyView=max(1,dirtyView)}
 if(g.shore&&mode===1){
   // As the lamps catch, the other colours recede into a brief blue hour.
   setPalette();
   const eve=smooth(0,2.36,since)*smooth(10.83,6.23,since);
   if(eve>0){
     U.uNight.value=lerp(g.night,.792,eve);U.uDusk.value=lerp(U.uDusk.value,.277,eve);
     U.sunWash.value.lerp(new T.Vector3(.278,.312,.476),eve);
     U.lakeFloor.value.lerp(hex(0x0a1d2e),eve);U.lakeBody.value.lerp(hex(0x233963),eve);
     U.skyLight.value.lerp(hex(0xac6c88),eve);U.cloudLight.value.lerp(hex(0xf8956e),eve);
   }
 }
 aim(dt);renderer.info.reset();
 for(let m of g.mobiles)m.update(m.mesh,dt,g.clock,since);
 advanceLife(dt,clock);
 if(force||dirtyView||clock-lastMirror>(lowPower?.155:.085)){
   U.uMirror.value=-1;target(mirrorRT);renderer.render(solids,camera);U.uMirror.value=1;lastMirror=clock;baseCamera.copy(camera.position);
   dirtyView=max(0,dirtyView-1);
 }
 target(fishRT);renderer.render(koiScene,camera);
 target(worldRT);renderer.render(mainScene,camera);
 downscale(worldRT,glowRT,1.22,1);downscale(glowRT,wideRT,1.61,0);downscale(wideRT,fogRT,1.4,0);
 screenQuad.material=postFX;target(null);renderer.render(fullscreenScene,ortho);
 if(!still||force)driftBower();
}
function loop(now){
 if(document.hidden||activeChange){was=now;frameID=requestAnimationFrame(loop);return}
 let raw=was?(now-was)*.001:.0167;
 if(!dirtyView&&(paused||still||reduced&&clock>until)&&clock>until){was=now;frameID=requestAnimationFrame(loop);return}
 if(!dirtyView&&raw<(lowPower?1/32:1/61)){frameID=requestAnimationFrame(loop);return}
 was=now;const dt=min(raw,.082);draw(dt);
 accum+=raw;frames++;
 if(accum>1.6){
   currentFps=frames/accum;accum=0;frames=0;
   if(currentFps<23&&!params.has('dpr')&&!hq&&!reduced&&!still&&quality>.74&&clock-cutAt>2.8){quality=max(.7,quality*.86);fit()}
 }
 frameID=requestAnimationFrame(loop);
}
function mobile(tag,fn,p,update){
 const mesh=new T.Mesh(build(fn),landMaterial);mesh.userData.tag=tag;mesh.position.fromArray(p);garden.mobiles.push({mesh,update});return mesh;
}
function ripple(x,z,strength=1,delay=0){U.circles.value[ringN++%10].set(x,z,clock+delay,strength)}
