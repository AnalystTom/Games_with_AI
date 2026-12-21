// Each volume has its own birds. The wing beat happens in the mesh shader so
// even a flock rising through the field of view shares a single wing model.
function lakeBird(type){
 const long=type==='stork'||type==='ibis',gull=type==='gull',swallow=type==='swallow',dove=type==='dove';
 const white=mat(K.bird,type==='ibis'?0xebe4d2:0xf5f3ed),dark=mat(K.bird,swallow?0x14324b:0x1e2531),grey=mat(K.bird,0xb1bec9),
       cream=mat(K.bird,0xfff3cf),orange=mat(K.bird,long?0xcd3413:0xe49727),neck=type==='ibis'?dark:swallow?mat(K.bird,0xa24831):white;
 const back=swallow?dark:gull?grey:white,span=dove?.456:swallow?.536:gull?.779:.732,tip=swallow?.286:gull?.247:.127;
 ell([0,0,0],[.189,.071,.079],white,12,8);ell([-.022,.033,0],[.164,.049,.077],back,12,7);
 const head=long?[.379,.047,0]:[.152,.069,0];
 if(long)pipe([[.093,.021,0],[.169,-.006,0],[.266,.029,0],head],[.046,.024],neck,8,9);
 ell(head,long?[.062,.043,.036]:[.072,.065,.057],swallow?dark:neck,12,7);
 if(type==='ibis')pipe([offset(head,.042),offset(head,.123,-.016),offset(head,.168,-.053),offset(head,.192,-.098)],[.016,.003],dark,6,7);
 else cylinder(offset(head,.044,.005),offset(head,long?.297:gull?.176:.121,-.003),long?.014:.019,.001,swallow?dark:orange,6);
 for(let s of both){
   ell(offset(head,.028,.012,s*(long?.034:.049)),.009,dark,6,4);
   if(long)cylinder([-.119,-.043,.024*s],[-.486,-.052,.038*s],.009,.005,type==='stork'?orange:dark,5);
   let near=[-.079,.003,0],rear=[-.271,.012,0];
   if(swallow)tri(near,[-.418,.021,.122*s],[-.195,.038,0],dark);
   else{
     for(let j=0;j<6;j++){
      let u=j/6,v=(j+1)/6;
      const f=t=>[-.351+t*t*.086,.029-.031*t,s*t*(dove?.157:.099)];
      tri(near,f(u),f(v),dove?cream:back);
     }
   }
   const edge=(u,v)=>{
    const lead=.116+.074*sin(PI*u)-tip*pow(u,2.62),chord=(dove?.293:.266)*(.822+.283*sin(PI*u))*pow(1.-.97*u,dove?.19:.46);
    return [lead-v*chord,.023+.103*sin(PI*u)-.057*v-.073*u*u,span*u*s];
   };
   grid(14,4,(u,v)=>V(edge(u,v*.694),back,.932+.076*v));
   for(let i=0;i<13;i++){
     let u=i/13,v=(i+1)/13,m=swallow||gull&&i>=9||long&&i>=4?dark:back;
     let a=edge(u,.42),b=edge(v,.42),c=offset(edge(v,1.08),-.018,-.012,.037*s),d=offset(edge(u,1.08),-.016,-.013,.037*s);
     quad(a,b,c,d,shade(m,.96-.114*(i%2)));
     tri(c,d,offset(mix(c,d,.5),-.043,-.008,.011*s),m);
   }
   for(let j=0;j<5;j++)tri(edge(.815,.131*j),edge(.892,(j+1)*.137),offset(edge(1,j*.124),-.049-j*.019,.006,.073*s),swallow||gull||long?dark:white);
 }
}
function templeDoves(){
 const geo=build(()=>lakeBird('dove'));
 for(let j=0;j<14;j++){
   const m=new T.Mesh(geo,landMaterial);m.visible=false;m.userData.tag='crane';m.frustumCulled=false;solids.add(m);
   const delay=.179*j,s=j%4===1||j%4===3?-1:1,phase=j*2.4,pace=.913+.138*cos(phase),r=.48+.176*sin(j*3.073);
   function at(t){
     const h=t*pace,a=.531*h+phase*.137;
     return [-1.216+s*(.243+1.872*h+.652*sin(a*2.7)),2.034+h*(1.374+.187*sin(phase))+.29*sin(phase+h*2.3),1.676+1.307*h-.29*h*h+.71*sin(a*2.3)];
   }
   eff((dot,t,age)=>{
     let u=age-delay;m.visible=u>0&&u<5.812;if(!m.visible)return;
     let q=at(u),d=sub(at(u+.037),q);
     m.position.fromArray(q);m.scale.setScalar(r*smooth(0,.461,u)*smooth(5.812,4.2,u));
     m.rotation.set(.32*cos(phase+u*.93),-atan2(d[2],d[0]),.207+.102*cos(u*1.611+phase),'YXZ');
   });
 }
}
function touchShore(p){
 const g=garden;
 if(mode===0){
   scatter(g.hearth,44,3);ripple(1.16,4.11,.817);ripple(-.167,3.917,.43,.49);
 }else if(mode===1){
   scatter([0,.14,2.412],45,3);ripple(0,2.61,.83);ripple(.247,3.038,.65,.43);
 }else if(mode===2){
   scatter([-1.39,1.912,1.344],24,3);ripple(2.424,3.668,.536);
 }else if(mode===3){
   ripple(0,3.127,.719);ripple(0,3.041,.58,.412);
 }else{
   g.sailing=1-g.sailing;ripple(-4.261+.941*g.crossing*9,3.357,.626);
 }
 sing();refresh(mode===0?13.37:mode===1?12.638:9.981);
}
