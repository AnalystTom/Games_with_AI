import * as T from 'three';

// Westminster • views along the river. Survey: © OpenStreetMap contributors,
// ODbL 1.0, Geofabrik Greater London 2026-12-17. Same projection as district.py.
// Way numbers below index that survey. Pier locations, bridge axes, footprints
// and tagged heights are measurements; superstructures, stay layout, cladding,
// trains, lighting and the temporary cranes are architectural interpretations.
export const skylineOmit = [
  27038418,151744360,125410508,5987419, // Charing Cross, approaches, Festival Hall
  38325236,95199889,30734422, // Adelphi, Savoy, St Martin-in-the-Fields
  97809194,1472868037,32998733, // St Mary-at-Lambeth, Morton's Tower, Vauxhall
  46250966,535308530,535308531,535308535, // Shell Centre / Casson Square
  24553530,540215910,540215912, // Millbank, the Corniche
  5022282,41117907, // BT, Centre Point
  31110737,28815418,389881291,964724670,25298098, // Shard, Bankside, OXO
  717332347,96937598,309413981,498820075,166431059,4959489,665615923,
  1136851840,201247295,143113934, // Eastern Cluster
];
const {PI,cos,sin,hypot}=Math, tau=2*PI;
const steel=0x64727d, iron=0x35404a, cream=0xe3ddce, pearl=0xf1f2ec,
      zinc=0xa3b1ba, gold=0xd2a868, glass=0x517183, stone=0xaba498,
      cut=0x746d67, lead=0x525960, warm=0xffcf84, red=0xa72a32;
const mix=(a,b,t)=>a+(b-a)*t;
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
const oval=(x,z,w,d,n,angle=0)=>Array.from({length:n},(_,i)=>[x+w*cos(angle+i*tau/n),z+d*sin(angle+i*tau/n)]);
const scale=(p,s,x=0,z=0)=>p.map(([a,b])=>[x+(a-x)*s,z+(b-z)*s]);

// One indexed batch per sightline, not one mesh per span, mullion or pane.
// Each local drawing has its own metric X axis; positive Z is its right normal.
class Drawing {
  constructor(){this.xyz=[];this.rgb=[];this.info=[];this.idx=[];this.ink=new T.Color();this.frame()}
  frame(x=0,z=0,a=0){this.x=x;this.z=z;this.c=cos(a);this.s=sin(a);return this}
  face(col,m,points,u=0,w=0){
    const i=this.xyz.length/3, c=this.ink.set(col);
    for(let j=0;j<points.length;j++){
      const [x,y,z]=points[j];this.xyz.push(this.x+x*this.c-z*this.s,y,this.z+x*this.s+z*this.c);
      this.rgb.push(c.r,c.g,c.b);this.info.push(j===1||j===2?u+w:u,y,m);
    }
    for(let j=2;j<points.length;j++)this.idx.push(i,i+j-1,i+j);
  }
  // Corresponding plan contours, variable parapet levels, optional floor grid.
  skin(p,q,y,h,col,m=0,repeat=0){
    let u=0;
    for(let i=0;i<p.length;i++){
      const j=(i+1)%p.length,[a,b]=p[i],[c,d]=p[j],[e,f]=q[j],[g,k]=q[i];
      const w=repeat||hypot(c-a,d-b);
      this.face(Array.isArray(col)?col[i%col.length]:col,m,[[a,y,b],[c,y,d],[e,h[j]??h,f],[g,h[i]??h,k]],u,w);u+=w;
    }
  }
  cap(p,y,c,m=0){this.face(c,m,p.map(([x,z])=>[x,y,z]))}
  solid(p,y,h,c,m=0,roof=lead){this.skin(p,p,y,h,c,m);this.cap(p,h,roof===lead&&m<=0?c:roof,m<0?m:0)}
  box(x,y,z,w,h,d,c,m=0,base=false){
    const p=rect(x,z,w,d);this.solid(p,y-h/2,y+h/2,c,m);
    if(base)this.cap(p,y-h/2,c,m);
  }
  drum(x,z,y,h,r,c,n=12,m=0,rTop=r){
    const p=oval(x,z,r,r,n),q=rTop===r?p:oval(x,z,rTop,rTop,n);
    this.skin(p,q,y,h,c,m);this.cap(q,h,c,m<0?m:0);
  }
  // Narrow relief at long range is a single section, not four invisible backs.
  strip(x,y,u,v,z,w,col,m=0){
    const r=.5*w/hypot(u-x,v-y),a=(y-v)*r,d=(u-x)*r;
    this.face(col,m,[[x+a,y+d,z],[u+a,v+d,z],[u-a,v-d,z],[x-a,y-d,z]]);
  }
  // Tapered hollow-section members. Ends terminate inside the adjoining node.
  bar(a,b,w,c,m=0,d=w,n=4){
    const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
    const u=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.995?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();
    const v=new T.Vector3().crossVectors(axis,u);
    const loop=(p,s)=>Array.from({length:n},(_,i)=>{
      const th=(i+.5)*tau/n, f=s*.5/cos(PI/n);
      return new T.Vector3().fromArray(p).addScaledVector(u,cos(th)*f).addScaledVector(v,sin(th)*f).toArray();
    });
    const l=loop(a,w),r=loop(b,d);
    for(let i=0;i<n;i++){let j=(i+1)%n;this.face(c,m,[l[i],l[j],r[j],r[i]])}
  }
  // The thinnest ties are view-facing strips, with the axis in the normal slot.
  wire(a,b,w,c,m=-1){
    const i=this.xyz.length/3;this.face(c,m,[a,b,b,a]);
    const dir=new T.Vector3().fromArray(this.xyz,3*i+3).sub(new T.Vector3().fromArray(this.xyz,3*i)).normalize();
    this.ax??=[];
    for(let j=0;j<4;j++){this.ax.push(dir.x,dir.y,dir.z);this.info[3*(i+j)]=j<2?-w:w}
  }
  mesh(parent,material,name){
    const g=new T.BufferGeometry();
    for(const [k,p] of [['position',this.xyz],['color',this.rgb],['panel',this.info]])g.setAttribute(k,new T.Float32BufferAttribute(p,3));
    g.setIndex(this.idx);
    if(this.ax)g.setAttribute('normal',new T.Float32BufferAttribute(this.ax,3));else g.computeVertexNormals();
    g.computeBoundingSphere();
    const o=new T.Mesh(g,material);o.name=name;parent.add(o);return o;
  }
}

// Metre-space bays. Fade unresolved detail to its area average, not to a black
// grid. Reflected light changes with the facet normal even on the curved towers.
// Lighting and fog are inherited from outdoor.mjs; nothing is added to its rig.
function finish(ctx,kind=''){
  const u=ctx.u;
  const mat=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,fog:true,
    defines:kind?{[kind]:1}:{},
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),sun:u.sun,sunLight:u.sunLight,skyLight:u.skyLight,
      airColour:u.airColour,night:u.night,time:u.time,shower:u.shower,station:{value:0}},
    vertexShader:`
      #include <fog_pars_vertex>
      attribute vec3 panel;
      uniform float station;
      varying vec3 tint,detail,N,W;
      void main(){
        vec3 p=position;
        #ifdef TRAIN
          // The six roads fan into the terminal and bend off the viaduct.
          float chain=station+p.x;
          p.z+=.227*min(0.,chain+12.)-.097*clamp(chain-312.,0.,97.);
          // Cut inside the covered throats, never reset over the river.
          p.x=clamp(chain,-138.,607.)-station;
        #endif
        W=(modelMatrix*vec4(p,1.)).xyz;
        N=mat3(modelMatrix)*normal;
        #ifdef CABLE
          vec3 right=normalize(cross(N,cameraPosition-W));
          float metre=length(cameraPosition-W)/max(.1,projectionMatrix[1][1])/800.;
          W+=right*sign(panel.x)*max(abs(panel.x)*.5,.79*metre);
          N=normalize(cross(right,N));
        #endif
        vec4 mvPosition=viewMatrix*vec4(W,1.);
        gl_Position=projectionMatrix*mvPosition;
        tint=color;detail=panel;
        #include <fog_vertex>
        #ifdef USE_FOG
          // Less low-lying mist above the roof line. Keep the quays and both
          // approaches in exactly the same fog as the district at street level.
          vFogDepth*=mix(1.,.374,smoothstep(14.,139.,W.y));
        #endif
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying vec3 tint,detail,N,W;
      uniform vec3 sun,sunLight,skyLight,airColour;
      uniform float night,shower,time;
      float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){
        vec3 n=normalize(N),eye=normalize(cameraPosition-W);
        if(dot(n,eye)<0.)n=-n;
        float key=max(0.,dot(n,sun)),m=detail.z;
        vec3 amb=mix(skyLight,skyLight.bgr*vec3(.92,.76,.55),.46-.46*n.y);
        vec3 light=.323*(amb+sunLight*key);
        vec3 col=tint*light;
        #ifdef CABLE
          // A round stay has a lit edge and a shaded belly. Integrate over
          // its width; a flat diffuse ribbon would disappear against cloud.
          col=tint*(.24*amb+sunLight*(.049+.048*key))*.92;
        #endif
        if(m>4.5){
          // Large round-headed openings between paired pilasters, two
          // orders only. The cathedral is not another grid of office bays.
          vec2 p=detail.xy/vec2(6.66,14.83);
          vec2 q=vec2(abs(fract(p.x)-.5),fract(p.y));
          float gap=max(q.x-.205,max(.16-q.y,length(vec2(q.x,(max(.66,q.y)-.66)*2.2))-.205));
          float w=clamp(.6*max(fwidth(p.x),fwidth(p.y)),.003,.16);
          float pane=1.-smoothstep(-w,w,gap);
          float reveal=1.-smoothstep(.02-w,.02+w,gap);
          float mould=1.-smoothstep(.034-w,.034+w,gap);
          float pilaster=smoothstep(.367-w,.367+w,q.x);
          col*=.91+.15*pilaster-.31*reveal+.12*mould;
          col=mix(col,vec3(.063,.076,.081)*light+night*vec3(.23,.102,.034),pane);
          col+=night*tint*.17*(1.-pane);
        }else if(m>.5){
          bool spiral=m>1.5&&m<2.5,limestone=m>2.5&&m<3.5;
          vec2 p=detail.xy/vec2(limestone?2.64:1.82,limestone?3.92:3.64);
          vec2 s=fwidth(p),aa=clamp(s*.57,.002,.12),q=abs(fract(p)-.5);
          vec2 box=limestone?vec2(.298,.35):vec2(.464,.421);
          vec2 mask=1.-smoothstep(box-aa,box+aa,q);
          mask=mix(mask,box*2.,smoothstep(.21,1.01,s));
          float clear=mask.x*mask.y;
          float seed=hash(floor(p)+floor(W.xz*.004));
          float fine=1.-smoothstep(.27,1.14,max(s.x,s.y));
          float unit=mix(.46,seed,fine);
          vec3 r=reflect(-eye,n);
          float spec=pow(max(0.,dot(r,sun)),52.);
          float lit=clamp(.47+.42*r.y+.105*sin(16.*r.x+18.*r.y)+.13*cos(7.*r.z+28.*r.y),.05,.99);
          vec3 sky=mix(airColour*.28,skyLight*.55,lit)+sunLight*spec*.81;
          vec3 pane=mix(limestone?vec3(.056,.086,.103):tint,tint*sky*2.14,.39);
          pane=pane*(.57+.56*unit)*(.42*amb+.47*light)+sky*(.06+.28*pow(1.-abs(dot(n,eye)),3.));
          if(spiral){
            vec2 diag=vec2(detail.x/30.+W.y/52.,detail.x/30.-W.y/52.);
            vec2 edge=abs(fract(diag*3.)-.5),fade=fwidth(diag)*3.;
            float strip=smoothstep(.19,.25,abs(fract(diag.x)-.5));
            pane*=.41+.67*strip;
            vec2 steel=(1.-smoothstep(vec2(.009),vec2(.028)+fade*.46,edge))*(1.-smoothstep(.11,.38,fade));
            pane+=light*.36*max(steel.x,steel.y);
          }
          float occ=mix(.23,step(.735,seed)*(.59+.4*hash(floor(p)*3.2)),fine);
          pane+=night*mix(vec3(.91,.57,.29),vec3(.57,.76,.94),step(.83,unit))*occ*.59;
          col=mix(col*(limestone?1.02:m>3.5?1.69:.57),pane,clear);
        }else if(m< -5.5){
          // Cutwater courses get progressively darker below the tide mark.
          vec2 uv=vec2(dot(W.xz,vec2(.71,.97))/.9,W.y/.43);
          uv.x+=.5*mod(floor(uv.y),2.);
          vec2 s=fwidth(uv),bed=abs(fract(uv)-.5);
          vec2 joint=smoothstep(vec2(.43)-min(vec2(.12),s*.53),vec2(.51),bed)*(1.-smoothstep(.2,.98,s));
          float grit=hash(floor(uv));
          float rain=hash(vec2(floor(dot(W.xz,vec2(1.19,2.47))),.3));
          col*=.76+.18*rain+.18*grit+.33*max(joint.x,joint.y);
          col*=.45+.55*smoothstep(-7.87,-5.1,W.y+rain*.47);
          col+=night*vec3(.139,.065,.031)*smoothstep(-4.,2.1,W.y);
        }else if(m<-.5){
          // White floodlights, warm deck lamps, coloured navigation lights,
          // and low-output architectural grazing lights, all in the same pass.
          float k=m> -1.5?.62*night:m> -2.5?.44+3.4*night:m> -3.5?1.1+4.*night:m> -4.5?.27*night:.12+.16*night+2.6*step(.75,sin(time*2.52+W.x*.003));
          #ifdef CABLE
            k*=.42+.17*smoothstep(5.,32.,W.y);
          #endif
          col+=tint*k;
        }
        // Night washes follow the ironwork itself, not a second light rig.
        if(W.z>660.&&W.z<743.&&W.x>15.&&W.x<273.&&W.y<2.&&tint.r>2.*tint.g){
          col+=night*tint*vec3(.75,.42,.28)*(.72+.21*cos(.13*W.x+.18*time));
        }
        col*=.57+.43*smoothstep(-8.23,-5.98,W.y);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`});
  mat.name='Horizon • '+(kind||'cut stone / glass / iron');return mat;
}

// HUNGERFORD • origin at the western brick pier. Rail outline 184107136,
// footways 4254123 & 4254120; the two outlying dolphins 166709479/480 have
// the same chainage (206.4 m) and are 73.2 m apart. The river is not due N/S.
const H=[149.7,-645.3,.40577];
function jubilee(scene,ctx,mat){
  const b=new Drawing().frame(...H),tie=new Drawing().frame(...H);
  const white=0xe7ebe9, shadow=0x79878c,metal=0x505e68;
  const L=51.55, track=6.15, walk=5.06;
  b.box(135,track-.81,-.42,355,1.04,30.6,iron,0,true);
  b.box(135,track-.26,-.42,355,.17,30.8,0x695e55);
  for(const z of [-12,-7.5,-3,1.6,6.1,10.6]){
    for(let s of [-1,1])b.box(135,track-.08,z+s*.72,355,.18,.14,zinc);
  }
  // Open rhomboidal wrought-iron girders, dark against the two new walks.
  for(const s of [-1,1]){
    const z=s*15.3-.45;
    for(const y of [4.52,7.86])b.box(135,y,z,355,.41,.68,metal);
    b.box(135,8.13,z,355,.145,.78,zinc);
    for(let i=0;i<110;i++){
      const x=-42.5+i*3.228;
      b.bar([x,4.53,z],[x+3.23,7.85,z],.214,metal);
      b.bar([x,7.85,z],[x+3.23,4.53,z],.214,iron);
      if(i%2===0)b.box(x,6.13,z,.24,3.3,.57,shadow);
    }
    const f=s>0?24:-25.56;
    b.box(120,walk-.42,f,325,.84,4.75,shadow,0,true);
    for(const edge of [f-2.33,f+2.33]){
      b.box(120,walk-.2,edge,325,.46,.32,white,-4);
      b.box(120,walk+.92,edge,325,.175,.15,white,-4);
      b.box(120,walk+1.32,edge,325,.095,.155,steel);
      for(let i=0;i<82;i++){
        let x=-42+i*4;
        b.bar([x,walk-.38,edge],[x+.51,walk+1.34,edge],.105,zinc);
        if(i%3===0)b.box(x+.47,walk+1.14,edge,.59,.19,.19,warm,-2);
      }
    }
    // Under-deck bracing and the repeated projecting pale floor beams.
    for(let j=0;j<81;j++){
      const x=-40+j*4;
      b.box(x,4.15,f,.26,.36,5.07,zinc,0,true);
      b.bar([x,4.13,f-2*s],[x+4,4.13,f+2*s],.132,metal);
      if(j%2===0)b.bar([x,4.28,15.58*s],[x,4.28,f-2.23*s],.48,metal);
    }
    // At river scale these are silhouettes: shoulders, hair, a coat and the
    // gap between the legs. Keep them in the main batch behind the railing.
    const coats=[0x452f33,0x283244,0x25282b,0xb39171,0x626f66,0x394652,0x976d52,0x332e38];
    for(let j=0;j<77;j++){
      const x=-33+((j*147.734+61*s+310)%310),z=f+1.48*sin(j*26.44+s),y=walk;
      const h=.94+.095*cos(j*137.2);
      b.box(x,y+1.08*h,z,.45*h,.81*h,.33,coats[j%8]);
      b.box(x,y+1.61*h,z,.243*h,.32*h,.249,coats[(j+3)%8]);
      for(let k of [-1,1])b.strip(x+k*.16,y,x+k*.085,y+.83*h,z,.16,iron);
    }
    // At the outer end each walkway steps down into the South Bank promenade.
    for(const [x,d] of [[281,1],[-41,-1]]){
      const z=f+s*3.4;
      b.box(x,4.57,z,5,.92,8,steel,0,true);
      for(let i=0;i<14;i++)b.box(x+d*(2+i),4.58-.36*i,z+s*2.15,1.07,1.02,4,cut);
      for(let a of [-1,1])b.bar([x+d*1.6,6.2,z+s*2.15+1.9*a],[x+d*16,.97,z+s*2.15+1.9*a],.16,white);
    }
  }
  for(let i=0;i<=5;i++){
    const x=L*i;
    if(i===0||i===4){
      // Brunel's two retained masonry piers have curved cutwaters.
      const r=i===0?5.65:3.96;
      b.box(x,-2.6,-.33,2*r,15.2,31,0x775347,-6);
      for(const s of [-1,1]){
        const z=15.3*s-.33;
        b.drum(x,z,-9.6,4.69,r,0x846053,12,-6);
        for(let [h,w,c] of [[-6.8,1.1,iron],[-4.5,.48,cut],[3.8,.83,stone]])b.drum(x,z,h,h+w,r+.26,c);
        if(i===4){
          for(const [y,h,r,c] of [[-9.5,-6.6,5.57,iron],[-6.6,-2.5,5.34,0x75554a],[-2.5,-2,5.51,cut]]){
            b.solid(oval(x,36.6*s,r,r*1.34,12),y,h,c,-6);
          }
          for(const a of [-1,1]){
            b.bar([x+2.42*a,-2.1,33.56*s],[x+a*.34,4.78,26.22*s],.69,white,-4);
            b.box(x+3.98*a,-4.58,39.62*s,.46,5.22,.51,iron);
          }
        }
      }
    }else{
      for(let j=-2;j<=2;j++){
        const z=j*6.65-.4;
        b.drum(x,z,-10,4.92,1.65,0x544e47,9,0,1.43);
        for(const y of [-7.27,-3.88,3.74])b.drum(x,z,y,y+.54,1.77,y<0?iron:cut,9);
      }
      b.box(x,4.18,0,4.17,1.1,31.5,metal,0,true);
    }
    for(const s of [-1,1]){
      for(let j=0;j<2;j++)b.box(x,-1.41,s*(18.62+j*2.23),1.4,15.4,1.36,0x515359);
      b.bar([x,-4,s*18.5],[x,4.55,s*24.8],1.02,zinc);
      b.box(x,4.09,s*22,2.5,.9,10.1,steel,0,true);
      b.box(x,4.44,s*26.96,.84,.32,.26,i===3||i===2?0x30ee86:0xff5436,-3);
    }
  }
  // White raking masts, forks, rear anchor struts and two planes of stays.
  // Distinct cable heads keep the fans legible on the approach by launch.
  const nodes=[-38,0,L,2*L,3*L,4*L,5*L];
  for(const s of [-1,1])for(let i=0;i<nodes.length;i++){
    const x=nodes[i],f=s>0?24:-25.56,h=i===0?26.7:31.45,top=f+4.15*s;
    const toe=f-5.64*s;
    // Wide shoe ties the two lower legs to the caisson head. The western
    // landing is over dry land, hence its shorter foundation.
    b.box(x,-1.57,toe,6.49,1.19,3.78,cut,0,true);
    b.box(x,-2.31,toe,5.72,.64,3.36,iron,0,true);
    if(i===0)b.box(x,.74,toe,4.36,7.32,3.39,stone);
    else{
      b.drum(x,toe,-9.72,-2,1.94,0x6a6058,10);
      b.drum(x,toe,-8.46,-6.42,2.16,0x373632,10);
      b.drum(x,toe,-3.17,-2.35,2.16,0x56585b,10);
    }
    b.bar([x,1.12,toe],[x,h-1.08,top],1.57,white,-1,.76,8);
    b.bar([x,h-2.1,top-.37*s],[x,h+.45,top+.47*s],1.07,pearl,-1,.64,8);
    b.drum(x,top+.47*s,h+.17,h+.59,.34,warm,6,-2);
    for(const a of [-1,1]){
      b.bar([x+a*4.38,4.34,f+2.39*s],[x,h-1.13,top-.16*s],.48,white,-1,.31,6);
      b.bar([x+a*2.52,-1.35,toe],[x,6.76,toe+1.84*s],.83,shadow,0,.7);
      const reach=i===0&&a===-1?0:i===nodes.length-1&&a===1?23:Math.abs(nodes[i+a]-x)/2;
      for(let k=1;k<=7&&reach;k++){
        const u=k/7,dx=reach*(.09+.91*u),y=h-3.28+u*2.68;
        for(let j of [-1,1])tie.wire([x+a*.31,y,top+(y-h)*.34*s],[x+dx*a,walk-.12,f+j*2.3],.107,pearl);
        b.box(x+dx*a,walk-.39,f+2.42*s,.31,.62,.64,white);
      }
    }
    tie.wire([x,h-.32,top-.04*s],[x,1.66,16*s],.25,white);
  }
  // The deck runs into the station rather than terminating at the river wall.
  for(let s of [-1,1]){
    const z=15.1*s;
    b.bar([-42,5.15,z],[-133,5.15,z-20.68],1.9,iron);
    b.bar([312,5.15,z],[413,5.15,z-9.8],1.8,iron);
  }
  for(const [x,y,z,w,d] of [[-135,5,-21,-42,0],[312,5,0,421,-10.56]]){
    const shape=[[x,z-15.8],[w,d-15.8],[w,d+15.8],[x,z+15.8]];
    b.solid(shape,y-1.11,5.98,0x635047);b.cap(shape,y-1.11,iron);
    for(let n=0;n<5;n++){
      const u=(n+.5)/5; b.box(mix(x,w,u),1.75,mix(z,d,u),2.28,4.57,30.97,0x725446);
    }
    for(const a of [-12,-7.5,-3,1.6,6.1,10.6])for(const s of [-.72,.72])b.bar([x,6.04,z+a+s],[w,6.04,d+a+s],.18,zinc);
  }
  b.box(520,2.91,-10.56,198,6.12,31.5,0x6a5346);
  b.box(366,3,-25.51,93,5.99,8,cut);
  b.mesh(scene,mat,'Hungerford • South Eastern Main Line & Golden Jubilee');
  tie.mesh(scene,finish(ctx,'CABLE'),'Golden Jubilee • radial stays');
}

function locate(o,[x,z,a],u,v,y,pitch=0){
  o.position.set(x+u*cos(a)-v*sin(a),y,z+u*sin(a)+v*cos(a));
  o.rotation.set(0,-a,pitch,'YXZ');
}
// Electric multiple units. One draw for an entire consist; the shader follows
// the bend into the shed even while the rear coaches are still on the bridge.
function service(scene,ctx,sign){
  const b=new Drawing(), blue=0x1a3454, cab=0xffb726, band=0x162835;
  const paint=sign>0?0xe9e7dc:0x89b7d9;
  for(let j=0;j<8;j++){
    const x=(j-3.5)*20.2;
    b.box(x,.48,0,18.81,.66,2.18,iron);
    b.box(x,1.17,0,19.85,1.04,2.81,blue);
    b.box(x,1.7,0,19.89,.26,2.85,paint);
    b.box(x,3.09,0,19.89,.26,2.85,paint);
    b.box(x,3.29,0,19.83,.13,2.83,0xe38943);
    b.box(x,3.48,0,19.8,.33,2.59,zinc);
    b.box(x,3.72,0,7.8,.28,1.86,steel);
    b.box(x-9.97,1.89,0,.46,2.8,2,iron);
    for(const a of [-1,1]){
      // Segment the skin at each pane: at 600 m the camera depth buffer
      // cannot distinguish a painted stripe 4 cm above a solid carriage.
      const z=1.425*a;
      const film=(l,r,y,h,c,m=0)=>b.face(c,m,[[x+l,y,z],[x+r,y,z],[x+r,h,z],[x+l,h,z]]);
      for(let k of [-1,1]){
        const door=sign>0?0x30679a:blue;
        film(k*5.87-.92,k*5.87-.71,1.83,2.96,door);
        film(k*5.87-.71,k*5.87-.07,1.83,2.96,band);
        film(k*5.87-.07,k*5.87+.07,1.83,2.96,door);
        film(k*5.87+.07,k*5.87+.71,1.83,2.96,band);
        film(k*5.87+.71,k*5.87+.92,1.83,2.96,door);
      }
      let prev=-9.947;
      for(const t of [-8.15,-3.58,-1.21,1.21,3.58,8.15]){
        if(t===-3.58||t===8.15){const centre=t<0?-5.87:5.87;film(prev,centre-.92,1.83,2.96,paint);prev=centre+.92}
        film(prev,t-1,1.83,2.96,paint);
        const c=(j*7+Math.round(t*3))%3?0x807668:0x465762;
        film(t-1,t+1,1.83,2.74,c,-1);
        film(t-1,t+1,2.74,2.96,warm,-2);prev=t+1;
      }
      film(prev,9.947,1.83,2.96,paint);
    }
  }
  for(const s of [-1,1]){
    b.box(80.63*s,1.93,0,.78,2.98,2.78,cab);
    b.box(81.09*s,2.37,0,.32,1.4,2.55,band);
    b.box(81.29*s,2.19,0,.23,2.63,.68,cab);
    for(const a of [-1,1])b.box(81.17*s,1.2,a*.97,.3,.28,.42,s===sign?pearl:0xff3222,-3);
  }
  const mat=finish(ctx,'TRAIN'),o=b.mesh(scene,mat,sign>0?'Charing Cross • outbound':'Charing Cross • arriving');
  o.geometry.boundingSphere.radius+=12;
  return t=>{
    const phase=((t+(sign>0?27:17))/(sign>0?86:107))%1;
    const u=sign>0?mix(-217,702,phase):mix(702,-217,phase);
    mat.uniforms.station.value=u;
    locate(o,H,u,sign>0?6.1:-7.5,6.15);
  };
}

function terminal(scene,mat){
  const b=new Drawing().frame(-8.16,-748.78,.663);
  // Embankment Place: two measured barrel roofs (1376788631/32), rising
  // in steps behind the glazed arch over the six Charing Cross platforms.
  b.box(-49,10,0,45,20,75,0xc2ab8e,3);
  for(const [x,w,h] of [[0,67,50],[49,32,42]]){
    for(const s of [-1,1]){
      b.box(x,h*.38,s*26.8,w,h*.76,15.5,0xb9bcc1,4);
      b.box(x,h-11.5,s*21.5,w,13.4,8.57,0x839da0,4);
      for(let k=0;k<3;k++){
        const dx=x+w*((k+.5)/3-.5);
        b.box(dx,(h-4)*.5,s*29,w*.254,h-4,13.32,0x99a8ac,1);
        b.box(dx,h-2.73,s*25.32,w*.211,5.18,10.63,0x85a2a2);
        b.box(dx,h-.21,s*25,w*.222,.57,11.2,cream);
      }
    }
    const a=x-w/2,d=x+w/2;
    const arch=i=>[19.32*cos(PI*i/16),h-15.4+15.4*sin(PI*i/16)];
    for(let i=0;i<16;i++){
      const [z,y]=arch(i),[z1,y1]=arch(i+1);
      b.face(i%2?0x658087:0x58777d,1,[[a,y,z],[d,y,z],[d,y1,z1],[a,y1,z1]],0,w);
      b.face(0x5e7b82,1,[[d,11,z],[d,11,z1],[d,y1,z1],[d,y,z]],z,z1-z);
      for(let q of [a+.26,x,d])b.bar([q,y,z],[q,y1,z1],.71,zinc);
      b.box(d+.27,(y+11)*.5,z,.52,y-11,.37,zinc);
    }
    b.box(d+.78,h-15.73,0,1.55,1.21,39,cream);
    b.box(d+.91,11.03,0,1.85,1.44,41,cream);
  }
  b.box(-1,3,0,144,6,62,cut);
  b.frame(...H);b.box(605,12,-12,38,24,39,0x887e73,3);
  // Royal Festival Hall • outer white box over the recessed perimeter foyer.
  b.frame(509,-569.6,.561);
  b.box(0,3,0,78,6,71,stone);
  b.box(0,10,0,71,11,66,glass,1);
  b.box(0,16.1,0,75,3.41,69,cream);
  b.box(3,21,0,48,9.4,63,0xddd5c3);
  b.box(0,26,0,43,2,59,0xb8b5aa);
  for(let z=-30;z<31;z+=6)b.box(-36,10,z,1.4,10,1.33,cream);
  b.box(-18,18.1,0,10,1,70,pearl);
  b.box(-23,20.2,0,2,3.5,69,glass,1);
  // Waterloo Bridge (208169532) beyond the stays. Its four river supports
  // are ways 1256346290–3. Vary the haunch depth continuously into the pier.
  b.frame(371,-1055.6,1.006);
  const spans=[0,101.9,179.3,256.2,333,433];
  const deck=x=>5.92*(1-((x-216)/218)**2);
  for(const x of spans.slice(1,-1)){
    b.solid(oval(x,0,3.52,17,10),-10,deck(x)-3.6,stone);
    b.box(x,-1.87,0,6.92,9.05,25.13,0x989388);
  }
  for(let i=1;i<spans.length;i++)for(let k=0;k<10;k++){
    const u=spans[i-1],v=spans[i],x=mix(u,v,k/10),w=mix(u,v,(k+1)/10);
    const h=deck(x),y=deck(w),ha=t=>1.45+2.87*(2*t-1)**4;
    b.face(cut,0,[[x,h,-12],[x,h,12],[w,y,12],[w,y,-12]]);
    for(let z of [-12,12]){
      b.face(0xb5b0a3,0,[[x,h+.2,z],[w,y+.2,z],[w,y-ha((k+1)/10),z],[x,h-ha(k/10),z]]);
      b.bar([x,h+.65,z],[w,y+.65,z],.64,cream);
      if(k%3===0){b.box(x,h+3,z,.16,6,.16,iron);b.box(x,h+6,z,.42,.38,.42,warm,-2)}
    }
  }
  northRoofs(b);
  b.mesh(scene,mat,'Embankment Place • Strand clock • Festival Hall • Waterloo Bridge');
}

function northRoofs(b){
  // The clock visible through the stays is Shell Mex House on the Strand,
  // not the Shell Centre by the Eye. Clock bay and cascaded crown measured
  // from 1395618330/31/33/34; the highest pyramidal cap is 60 m above grade.
  b.frame(179.38,-976.85,-.684);
  const ivory=0xded7c4;
  b.box(0,19.25,-4,56.3,38.5,88,ivory,3);
  b.box(0,40.14,-12,51.6,3.53,76,0xc0b7a6,3);
  b.box(0,43.75,-15,29,3.5,21,ivory,3);
  b.box(0,47.12,-15,16,3.76,17.5,stone);
  for(let s of [-1,1]){
    b.box(16.78*s,20.96,40,10.68,42,4.52,ivory,3);
    b.box(24.91*s,21,30,6.5,42,11,ivory,3);
    b.box(13.37*s,44.32,29,8.32,5.36,10,stone,3);
    b.box(12.01*s,42.78,31,7,3.22,12.38,cream);
  }
  for(let j=-4;j<=4;j++)b.box(j*2.61,24.7,40.1,.64,27.63,1.11,ivory);
  for(let y of [9.5,32,38.53])b.box(0,y,40.22,56.83,.84,1.87,cream);
  b.box(0,41.87,30,51.35,7.19,18.77,stone,3);
  b.box(0,47.76,30,19.44,16.5,12.5,ivory);
  for(let s of [-1,1])for(let z of [24.22,36.06])b.box(8.63*s,48,z,1.97,16.37,1.74,cream);
  for(let i=0;i<4;i++)b.box(0,56.32+i*.6,30,17-i*3,.6,10.2-.65*i,stone);
  b.skin(rect(0,30,6.84,6.84),rect(0,30,.4,.4),58.38,60,lead);
  for(let i=0;i<32;i++){
    const a=tau*i/32,d=tau*(i+1)/32;
    b.face(0xe7dfc6,-1,[[0,50,36.7],[4.02*cos(a),50+4.02*sin(a),36.7],[4.02*cos(d),50+4.02*sin(d),36.7]]);
    b.strip(4.03*cos(a),50+4.03*sin(a),4.03*cos(d),50+4.03*sin(d),37.14,.37,iron);
  }
  for(let i=0;i<12;i++){
    const t=tau*i/12;b.strip(3.1*cos(t),50+3.1*sin(t),3.83*cos(t),50+3.83*sin(t),37.29,.29,iron);
  }
  b.strip(0,50,-1.93,51.17,37.54,.49,iron);b.strip(0,50,2.77,51.96,37.54,.38,iron);
  // Adelphi and the Savoy, including their setbacks and chimney groups.
  b.frame(114.7,-910.35,-.712);
  b.box(0,18.8,-6.83,59.6,37.6,46.06,0xd0c5ad,3);
  b.box(0,39.4,-5,54.5,3.72,39,stone,3);
  b.box(0,43,-5,36,4,24,cream,3);
  for(let s of [-1,1]){
    b.box(s*23,19.8,21.02,13.68,39.6,17.63,ivory,3);
    b.box(s*23,40.2,21.02,13.73,1.31,17.83,cream);
    for(let j=-2;j<=2;j++)b.box(s*23+j*2.6,19.91,29.97,.56,33.7,.77,cream);
  }
  b.frame(250,-1005,-.52);
  b.box(0,15.12,2,58.73,30.23,49.6,0xc7b299,3);
  b.box(5,14,-57.3,34.8,28,70,0xb5a995,3);
  b.skin(rect(0,2,59,50),rect(0,2,55,41),30.12,36,lead);b.cap(rect(0,2,55,41),36,lead);
  for(let s of [-1,1]){
    b.box(s*22,15,27,12,30,3.47,ivory,3);
    for(let k=0;k<4;k++){
      b.box(s*(5+6*k),32,24,2.75,3.83,3.47,stone,3);
      b.box(s*(5+6*k),36.52,13,1.76,6,3.1,0x947963);
    }
    b.drum(s*23,24,29,34,4.77,ivory,10,3);b.drum(s*23,24,34,39,4.61,lead,10,0,1.97);
    b.drum(s*23,24,38.96,42,.67,gold,6,0,.2);
  }
  // St Martin-in-the-Fields • spire clears the terminal behind Whitehall.
  b.frame(-195.31,-866.23,-.059);
  b.box(2,10.52,0,45,21.04,24,cream,5);
  b.skin(rect(2,0,45,24),rect(2,0,45,1),21,25,lead);
  for(let j=-3;j<=3;j++)b.drum(-24,j*3.45,0,20,.76,ivory,7);
  b.box(-18,27,0,8.81,13,8.84,stone,5);b.box(-18,33,0,10.04,1.34,10,ivory);
  b.drum(-18,0,33,41.5,4.35,cream,8,-4,3.06);
  b.drum(-18,0,41.45,57.82,3.35,lead,8,0,.39);
  b.drum(-18,0,57.81,59.62,.31,gold,6);
}

// Lambeth • bridge outline 378460900, supports 256594814/818/816/817.
// The central opening is 54.81 m centre to centre, not five identical bays.
const LAMBETH=[26.88,693.12,.1115];
const crown=x=>1.67*(1-((x-119)/119)**2);
function lambeth(scene,mat){
  const b=new Drawing().frame(...LAMBETH), ruby=0xa3232a, wine=0x721e26, lip=0xd45141;
  const piers=[0,41.55,91.76,146.57,196.76,238.4];
  for(let k=0;k<piers.length;k++){
    const x=piers[k],y=crown(x),end=k===0||k===5;
    b.box(x,(y-11)*.5,0,end?7.4:4.74,y+9.4,21.55,stone);
    for(const s of [-1,1]){
      const z=11.03*s;
      for(const [lo,hi,r,c] of [[-10,-6.7,2.67,0x524846],[-6.7,y-1.6,2.43,0xa38878],[y-1.6,y-.97,2.64,cream],[y-.97,y+.34,2.21,stone],[y+.34,y+.68,2.31,cream]]){
        b.drum(x,z,lo,hi,r,c,10,lo< -1?-6:0);
      }
      if(!end){
        b.box(x,y+1.32,z,2.03,1.48,2,0xb1947f);
        b.box(x,y+2.12,z,2.28,.28,2.28,cream);
        b.drum(x,z,y+2.2,y+3.63,.67,ruby,8,0,.43);
        b.drum(x,z,y+3.5,y+6.1,.24,ruby,8,0,.15);
        b.drum(x,z,y+5.9,y+6.42,.46,gold,8);
        for(let j=-1;j<=1;j++){
          b.bar([x,y+5.09,z],[x+j*.86,y+6.56,z],.103,wine);
          b.drum(x+j*.86,z,y+6.47,y+7.36+(j===0?.32:0),.34,warm,8,-2,.42);
          b.drum(x+j*.86,z,y+7.36+(j===0?.32:0),y+7.68+(j===0?.32:0),.49,ruby,8,0,.09);
        }
      }
      b.box(x,-2.17,z+s*2.47,.68,.43,.24,0xff3b16,-3);
    }
  }
  // Original stone obelisks, individually surveyed (the western pair flare).
  for(let [x,z] of [[245.43,-12.36],[245.77,12.23],[-8.28,-20.73],[-6.54,19.97]]){
    b.box(x,1.39,z,2.83,2.8,2.76,stone);
    b.box(x,2.98,z,3.21,.54,3.22,cream);
    b.skin(rect(x,z,1.92,1.92),rect(x,z,1.1,1.1),3.18,12.58,0xc1ad9e);
    b.box(x,12.63,z,1.65,.51,1.65,cream);
    b.drum(x,z,12.83,13.66,.48,gold,8,0,.72);
    b.drum(x,z,13.66,14.48,.72,gold,8,0,.22);
  }
  for(let k=1;k<piers.length;k++){
    const x=piers[k-1],w=piers[k]-x;
    const arch=t=>crown(x+w*t)-1.16-(k===3?4.77:4.17)*(2*t-1)**2;
    for(let i=0;i<16;i++){
      const a=i/16,d=(i+1)/16,u=x+a*w,v=x+d*w,ya=crown(u),yd=crown(v),ha=arch(a),hd=arch(d);
      for(let [z,q,c] of [[-7,7,0x474544],[7,9.99,stone],[-9.99,-7,stone]]){
        const j=c===stone?.143:0;
        b.face(c,0,[[u,ya+j,z],[v,yd+j,z],[v,yd+j,q],[u,ya+j,q]]);
      }
      b.face(0x442e2e,0,[[u,ya-.86,-10],[v,yd-.86,-10],[v,yd-.86,10],[u,ya-.86,10]]);
      for(let z of [-9.37,-4.61,0,4.61,9.37]){
        b.face(wine,0,[[u,ha,z],[v,hd,z],[v,hd-1,z],[u,ha-1,z]]);
        b.face(0x672526,0,[[u,ha-1,z-.42],[u,ha-1,z+.42],[v,hd-1,z+.42],[v,hd-1,z-.42]]);
      }
      for(const s of [-1,1]){
        const z=9.76*s;
        b.face(ruby,0,[[u,ya+.21,z],[v,yd+.21,z],[v,yd-.78,z],[u,ya-.78,z]]);
        b.face(ruby,0,[[u,ha+.23,z],[v,hd+.23,z],[v,hd-.81,z],[u,ha-.81,z]]);
        for(const [h,j,r,c] of [[ya+.19,yd+.19,.21,lip],[ya+1.36,yd+1.36,.165,ruby],[ya+1.05,yd+1.05,.12,wine],[ha-.71,hd-.71,.21,lip],[ha+.23,hd+.23,.17,lip]]){
          b.strip(u,h,v,j,z+s*.23,r,c,-4);
        }
        if(i!==0){
          b.strip(u,ha-.19,u,ya-.41,z,.34,wine);
          if(i<6||i>9)b.strip(u,ya-.53,v,hd+.07,z,.19,ruby);
        }
        for(let j=0;j<4;j++){
          let q=mix(u,v,j/4);b.strip(q,crown(q)+.1,q,crown(q)+1.34,z,j?.079:.169,ruby);
        }
        if(i===8){
          b.box(u,ya-.36,z+s*.32,1.42,1.69,.33,wine);
          b.box(u,ya-.34,z+s*.53,.92,1.13,.18,gold,-4);
          b.box(u,ya-1.85,z,.8,.29,.41,0x71f0a2,-3);
        }
      }
    }
  }
  b.mesh(scene,mat,'Lambeth Bridge • five spans in red and gold');
  const bus=new Drawing();
  for(let [y,h] of [[.59,.71],[2.51,.72],[4.23,.28]])bus.box(0,y,0,10.82,h,2.5,0xcd1925);
  for(let y of [1.54,3.48])bus.box(0,y,0,10.7,1.23,2.44,0x192c34,-4);
  for(let a of [-1,1]){
    for(let j=0;j<7;j++)bus.box(-5.35+j*1.76,2.52,1.31*a,.127,3.6,.08,red);
    for(let x of [-3.75,3.31])bus.box(x,.38,1.26*a,1.08,.78,.21,iron);
    bus.box(5.46,.61,.83*a,.16,.23,.44,warm,-3);
  }
  const o=bus.mesh(scene,mat,'Lambeth • eastbound');
  return t=>{
    const u=(t*7.2+89)%493-116;
    o.visible=u> -18&&u<260;
    locate(o,LAMBETH,u,-4.24,Math.max(0,crown(u)),(crown(u+3)-crown(u-3))/6);
  };
}

// LONDON ROOFLINE. Each tower uses a different massing and profile. In this
// view most are tens of pixels high; large divisions and the last 30 metres
// of the silhouette matter much more than modelling rooms or windows.
function beacon(b,x,y,z){b.box(x,y+.34,z,.85,.86,.85,0xff4427,-5)}
function crane(b,x,z,h,a,reach,colour,lift=.07){
  b.frame(x,z,a);
  const y=h-14,mast=2.11;
  for(const s of [-1,1])b.box(s*mast*.5,y/2,0,.47,y,1.25,colour);
  for(let j=0;j<y;j+=5)b.strip(-1.1,j,1.1,j+4.91,0,.37,colour);
  b.box(0,y+1.55,0,3.46,3.33,3.3,colour);
  b.box(2.39,y+2.16,0,2.58,2.73,2.6,cream);
  b.box(2.6,y+2.53,0,2.77,1.36,2.82,iron);
  b.box(-11,y+2,0,18,2.47,3.19,colour);
  b.box(-16.2,y+.42,0,7.8,4.34,3.35,0x8d8d87);
  const tip=y+3+reach*lift;
  for(let s of [-1,1]){
    b.bar([0,y+3+s,0],[reach,tip+s*.51,0],.52,colour);
    b.bar([s*2,y+2,0],[0,h,0],.41,colour);
  }
  b.bar([-19,y+3,0],[0,h,0],.29,iron);
  for(let t of [.48,.87])b.bar([0,h,0],[t*reach,y+4+t*lift*reach,0],.25,iron);
  for(let j=0;j<16;j++){
    const d=reach/16;b.strip(j*d,y+2+j*d*lift,(j+1)*d,y+3.69+(j+1)*d*lift,0,.23,colour);
  }
  b.box(reach*.68,y-6+reach*.68*lift,0,.18,18,.18,iron);
  b.box(reach*.68,y-15+reach*.68*lift,0,1.05,1.68,1.11,colour);
  beacon(b,0,h,0);beacon(b,reach,tip,0);
}
function shard(scene,mat){
  const b=new Drawing().frame(2619,-524.15,.588);
  // Eight blades of slightly different tilts stop short of one another, leaving
  // the steelwork visible between the incomplete planes of the summit.
  const plan=[[-38,-18],[-20,-36],[15,-41],[37,-11],[32,28],[11,34],[-25,30],[-38,11]];
  const edge=[310,292,299,306,286,301,309,290];
  const palette=[0x7995a7,0x446376,0x7897a9,0x91a9b1,0x617f8d,0x9eb2bb,0x577688,0x87a1ac];
  b.skin(scale(plan,.934),scale(plan,.154),0,249,0x243d4f,1);
  b.box(-1,246,0,8.3,46,8.53,steel);
  for(let y=237;y<295;y+=6.53){
    let w=3.32+(302-y)*.21;
    b.box(0,y,0,w,.65,w,zinc);
  }
  for(let i=0;i<8;i++){
    const [x,z]=plan[i],[a,d]=plan[(i+1)%8],h=edge[i];
    function pt(t,y){const k=1-y/340,f=.012*y*(i%2?1:-1);return [mix(x,a,t)*k+f*.49,y,mix(z,d,t)*k+f*.2]}
    b.face(palette[i],1,[pt(-.021,0),pt(.984,0),pt(.924,h-6),pt(-.09,h)],i*9,hypot(a-x,d-z));
    b.bar(pt(-.021,0),pt(-.09,h),.78,i%2?zinc:iron,0,.47);
    for(const y of [73,127,184,214,233])b.bar(pt(-.04,y),pt(.97,y),1.05,y===233?cream:steel,-4);
    if(i%3===0){b.bar(pt(.07,248),pt(.82,h-3),.64,steel);const [a,y,d]=pt(-.09,h);beacon(b,a,y,d)}
  }
  b.mesh(scene,mat,'London Bridge • The Shard');
}

function city(scene,mat){
  const b=new Drawing();
  // 30 St Mary Axe • a 56 m bulge, two interleaved helical light wells,
  // and a small lenticular crown rather than a conical roof.
  b.frame(2983.3,-1669.35);
  const rings=[[0,17.6],[15,20.8],[34,24.6],[59,27.15],[78,27.9],[95,27.5],[110,26.1],[125,23.6],[139,20.5],[152,16.48],[162,12.45],[170,8.5],[176,4.96],[179.6,1.67]];
  for(let j=1;j<rings.length;j++){
    const [y,r]=rings[j-1],[h,q]=rings[j];
    b.skin(oval(0,0,r,r,24),oval(0,0,q,q,24),y,h,0x67889d,2,7.5);
  }
  b.drum(0,0,179.55,180,1.72,pearl,10);
  // 20 Fenchurch Street. The concave southern elevation flares outwards;
  // only the two end cheeks have the strong white fin and roof band.
  b.frame(2780.5,-1298,.109);
  const path=t=>{
    const w=21.07+8.6*t,d=21.14+12.91*t*t,z=5.8*t*t;
    return [[-w,-d+z+4],[-w+5,-d+z],[0,-d+z-1.24],[w-5,-d+z],[w,-d+z+4],[w,d+z-4],[w-4,d+z],[0,d+z+2.02],[-w+4,d+z],[-w,d+z-4]];
  };
  for(let j=0;j<9;j++){
    const a=path(j/9),d=path((j+1)/9);
    b.skin(a,d,17*j,17*(j+1),[zinc,0x5c7987,0x6a8998,zinc,0xb1bdbe,zinc,0x506d80,0x41637a,zinc,0x94a4ab],1);
    for(const i of [0,4,5,9])b.bar([a[i][0],17*j,a[i][1]],[d[i][0],17*(j+1),d[i][1]],2.16,cream);
  }
  b.skin(path(1),scale(path(1),.986),153,157,pearl,-4);
  const top=path(1);b.cap(top,157,zinc);
  b.box(0,158,0,47,4.1,52,glass,1);
  for(let i=-4;i<=4;i++)b.box(6*i,159.6,1,1.77,1,58,cream);
  // Leadenhall: vertical north service core; the whole southern face recedes.
  b.frame(2851.2,-1595.75,-.059);
  b.box(0,111, -23.5,44,221.9,11,0x5c6f76,1);
  b.box(0,112.1,-30.22,22,224.5,3.6,0xbda888,4);
  const base=rect(0,5,48.2,50),peak=rect(0,-15.75,48.2,8.5);
  b.skin(base,peak,0,224.5,0x607f91,1);b.cap(peak,224.5,zinc);
  for(const s of [-1,1]){
    const x=s*24.29;
    b.bar([x,0,30],[x,224.5,-11.5],1.73,pearl);
    b.bar([x,0,-20],[x,224.5,-20],1.27,zinc);
    for(let j=0;j<7;j++){
      const y=j*32,h=y+32;
      b.bar([x,y,-19],[x,h,30-h*.185],1.34,cream);
      b.bar([x,h,-19],[x,y,30-y*.185],1.34,zinc);
      b.bar([-24,h,30-h*.185],[24,h,30-h*.185],1.06,steel);
    }
  }
  beacon(b,-23,224.5,-20);
  // 22 Bishopsgate • slanted facets and asymmetric setback service crown.
  b.frame(2799.35,-1655.6,.588);
  const p=[[-23,-32],[-13,-45],[14,-42],[23,-21],[24,9],[17,41],[6,47],[-18,36],[-23,11]];
  const blue=[0x526f83,0x84a1b2,0x7692a5,0x557184,0x93aab7,0x5d7888,0x688698,0xa0b5bb,0x768f9c];
  b.solid(p,0,240,blue,1);
  b.skin(p,scale(p,.989),240,[268,268,266,263,254,248,248,257,267],blue,4);
  b.solid(scale(p,.79),243,261,0x638196,4);b.box(-1,268,-11,27,20,46,0x758992,1);
  b.box(-3,275,-7,25,6,39,zinc);beacon(b,-13,278,-19);
  for(let i of [0,2,4,6,7])b.box(p[i][0],125,p[i][1],1.07,250,1.06,zinc);
  for(let y of [144,217,239])b.solid(scale(p,1.01),y,y+1.3,0x475661);
  // Three lobes of Tower 42, and the stack of offset blocks at 8 Bishopsgate.
  b.frame(2729.2,-1736.55,.42);
  b.drum(0,0,0,183,10,stone,9,4);
  for(let i=0;i<3;i++){
    const a=i*tau/3;
    b.solid(oval(cos(a)*13,sin(a)*13,15,15,6,a+.22),0,[147,168,181][i],0x314452,4);
  }
  b.frame(2775,-1580.3,-.068);
  for(const [x,z,y,w,h,d] of [[0,0,0,52,58,69],[-6,4,58,44,49,48],[0,-4,107,47,29,36],[5,-11,136,34,32.2,30]]){
    b.box(x,y+h/2,z,w,h,d,0x688797,1);b.box(x,y+h-.75,z,w+.9,1.54,d+.9,cream);
  }
  // Heron Tower: the entrance to Liverpool Street marked by its slender mast.
  b.frame(2932.15,-1864.45,.415);
  b.box(0,98,0,49,196,35,0x5b7684,1);
  for(let x of [-21,-16,13,21])b.box(x,101,17.23,1.2,202,1.94,cream);
  for(let j=0;j<13;j++)b.bar([-22,j*14,18.21],[14,j*14+14,18.21],1.09,zinc);
  b.box(-11,199,-2,22,7,22,steel);b.drum(-15,0,198,230.1,1.04,pearl,6,0,.42);beacon(b,-15,230,0);
  // The Scalpel, 100 Bishopsgate and the Willis-facing side of the cluster.
  b.frame(2934.65,-1526.15,-.043);
  const q=[[-31,-21],[31,-20],[27,20],[-2,22]],r=[[-24,-20],[21,-20],[-1,-14],[-7,-16]];
  b.skin(q,r,0,[176,190,190,181],[0x6b8697,0x98adba,0x44637d,0x829cae],1);
  b.bar([-2,0,22],[-7,181,-16],1.36,cream);
  b.frame(2897.75,-1800.5,.39);b.box(0,86,0,57,172,43,0x8a9ca7,1);
  b.frame(2747.9,-1508.5,-.12);b.skin(rect(0,0,52,45),rect(3,4,42,39),0,158.8,0x6a8394,4);b.box(3,157,4,42.1,4,39,steel);
  crane(b,2503.5,-1878.09,145,1.26,54,0xb39c68,.46); // Sixty, way 31240434 (construction)
  b.mesh(scene,mat,'City • Fenchurch, Bishopsgate, Leadenhall & St Mary Axe');
}

function bankside(scene,mat){
  const b=new Drawing();
  // One Blackfriars: principal axes measured from OSM storey contours
  // 771700385 down to 771700358. The maximum girth is NOT at the base.
  const rings=[[0,1323.26,-847.54,18.12,13.54],[25.18,1322.87,-846.76,19.76,14.33],
    [56.65,1322.18,-845.34,22.37,15.62],[81.82,1321.59,-844.03,24.29,16.64],
    [100.7,1320.88,-842.45,25.94,17.68],[107,1320.88,-842.45,25.94,17.68],
    [125.88,1322.11,-845.12,22.46,15.25],[144.76,1323.39,-848.02,18.45,12.54],
    [151.06,1324.13,-851.09,16.41,11.62],[157.35,1323.88,-846.34,10.69,10.49],[163,1323.41,-842.55,4.62,9.82]];
  const angle=-1.244;
  function ring([,x,z,u,v]){return oval(0,0,u,v,28).map(([a,d])=>[x+a*cos(angle)-d*sin(angle),z+a*sin(angle)+d*cos(angle)])}
  for(let i=1;i<rings.length;i++){
    const a=ring(rings[i-1]),d=ring(rings[i]);
    b.skin(a,d,rings[i-1][0],rings[i][0],0x71909f,1,4.75);
    for(let j=0;j<28;j+=4)b.bar([a[j][0],rings[i-1][0],a[j][1]],[d[j][0],rings[i][0],d[j][1]],.43,0xa5b7bd);
  }
  b.cap(ring(rings.at(-1)),163,zinc);
  b.frame(1161.05,-809.25,-.126);
  b.box(0,60,0,28,120,28.9,0x677d8c,4);
  for(let x of [-14,14])for(let z of [-13,13])b.box(x,61,z,1.72,122,2.86,cream);
  b.box(0,136.6,0,25,35.4,27,0x839da8,1);b.box(0,154.3,0,26,1.4,28,zinc);
  // OXO Tower Wharf's 60 m tag is the tower, not an 80 m wide slab.
  b.frame(1080.74,-884.9,-.135);
  b.box(0,13.5,0,79.2,27,19.77,0x968674,3);b.box(0,29.1,2,78.8,5.8,15,glass,1);
  b.box(0,32.6,2,80,1,16,cream);b.box(0,42,0,7,20,7,0xc4b8a8);
  for(let s of [-1,1]){
    b.box(s*3.31,42,0,.73,20.5,7.94,cream);
    b.box(0,42,3.61*s,5.6,16,.33,iron);
    for(const y of [37,47])for(let i=0;i<10;i++){
      let a=tau*i/10,d=tau*(i+1)/10;
      b.strip(1.81*cos(a),y+1.81*sin(a),1.81*cos(d),y+1.81*sin(d),s*3.92,.67,0xff694a,-1);
    }
    for(let j of [-1,1])b.strip(-1.91*j,40,1.91*j,44,3.95*s,.72,0xff694a,-1);
  }
  b.box(0,53.5,0,5.8,3,5.8,stone);b.box(0,57.4,0,3.38,4.85,3.38,zinc);
  // Bankside Power Station: 123075366 records a 99 m chimney even though
  // the main building's low roof was culled by the district distance filter.
  b.frame(1705.91,-866.78,.028);b.box(0,15,39,192,30,75,0x84634e,3);
  b.skin(rect(0,0,13,13),rect(0,0,10.16,10.16),0,99,0x865d49);
  for(let y of [89,96,98.6])b.box(0,y,0,11.29,1.12,11.29,stone);
  b.box(0,33,26,157,6,19,0x9ea99e,1);
  // Opus, tagged construction. The crane geometry and progress are indicative.
  b.frame(1383.81,-854.12,-.077);
  b.box(0,62,0,25.91,124,29,0x76929b,4);b.box(0,143,0,12,40.4,16,stone);
  for(let y=124;y<157;y+=3.6)b.box(0,y,0,26.1,.84,29.1,stone);
  b.box(0,145,0,26.82,8.84,29.56,0x979f9f);
  crane(b,1372,-850,186,1.27,56,0xbd6c46,.54);
  crane(b,1396,-859,176,-1.33,48,0xc0a26c,.19);
  b.mesh(scene,mat,'Bankside • OXO, South Bank Tower, One Blackfriars & Tate');
}

function cathedral(scene,mat){
  // St Paul's, way 369161987. The dome centre is 9 m east of the footprint
  // midpoint. OSM parts 61381786, 398708092/95 and 664613338–41 give the
  // distinct levels of drum, lead shell, lantern, ball and cross.
  const b=new Drawing().frame(1741.03,-1524.44,-.161);
  const portland=0xd8ccb1, slate=0x60676d;
  for(const [x,z,w,d] of [[-9,0,145,37],[0,0,39,69],[-75,0,21,49]]){
    b.box(x,15.36,z,w,30.72,d,portland,5);
    for(let y of [2.4,14.6,29.9])b.box(x,y,z,w+1.55,1.36,d+1.52,portland);
    b.skin(rect(x,z,w,d),rect(x,z,w*.87,d*.76),31,35,slate);b.cap(rect(x,z,w*.87,d*.76),35,slate);
  }
  // Double order of columns facing Ludgate Hill, pediment and the two
  // semicircular transept porticoes. Recess the walls behind the colonnade.
  b.box(-84.61,15,0,2.22,28.6,29.9,0x8a8070,5);
  for(let j=0;j<6;j++)for(const side of [-1,1]){
    const z=(j-2.5)*5.57+side*.9;
    b.drum(-88.61,z,2.37,15.45,.71,cream,7,-4,.62);
    if(j>0&&j<5)b.drum(-88.6,z*1.3,15.64,29.53,.67,portland,7,-4,.58);
  }
  for(const y of [1.87,15.47,29.14])b.box(-87,y,0,7.63,1.62,32.66,cream);
  b.face(stone,0,[[-90.64,29.77,-16.5],[-90.64,29.77,16.5],[-90.64,36.57,0]]);
  for(let s of [-1,1]){
    b.bar([-90.71,29.78,s*16.65],[-90.71,36.68,0],1.22,cream);
    b.drum(0,s*34.1,14.83,16.41,8.36,cream,16,-4);
    for(let j=0;j<8;j++)b.drum(7.37*cos(j*PI/7),s*(34+7.37*sin(j*PI/7)),2,15,.62,cream,7);
    b.face(stone,0,[[-16.52,30,s*35.37],[16.52,30,s*35.37],[0,36.41,s*35.37]]);
    for(const q of [-1,1])b.bar([q*16.77,30,s*35.69],[0,36.55,s*35.69],1.18,cream);
    for(const x of [-62,-55,-48,-41,-34,-27,-20,20,27,34,41,48,55,62]){
      b.box(x,16.5,s*18.82,1.14,27,1.11,cream);
      b.drum(x,s*18.82,30.6,32.83,.6,portland,6,0,.36);
    }
  }
  b.drum(0,0,29,40,20.43,portland,32,-4);
  b.drum(0,0,39.3,41.15,21.02,cream,32,-4);
  b.drum(0,0,41,52.37,16.85,cut,32);
  for(let j=0;j<32;j++){
    const a=j*tau/32;
    b.drum(19.6*cos(a),19.6*sin(a),40.64,52.8,j%4===0?1.32:.86,portland,6,-4);
  }
  for(const [y,h,r,c,m] of [[52,55,20.79,portland,-4],[55,56.1,21.05,cream,-4],[56,64.4,16.7,stone,3],[64.4,66,17.47,cream,-4]])b.drum(0,0,y,h,r,c,32,m);
  const arc=j=>[66+19*sin(1.36*j/10),16.12*cos(1.36*j/10)];
  for(let j=1;j<=10;j++){
    const [y,r]=arc(j-1),[h,d]=arc(j);
    b.skin(oval(0,0,r,r,32),oval(0,0,d,d,32),y,h,slate);
    for(let k=0;k<16;k++){
      let a=k*PI/8;
      b.bar([r*cos(a),y,r*sin(a)],[d*cos(a),h,d*sin(a)],.31,zinc);
    }
  }
  b.drum(0,0,84,86,4.24,cream,16,-4);
  b.drum(0,0,86,95,3.36,stone,8,3);
  for(let j=0;j<8;j++)b.drum(3.44*cos(j*PI/4),3.44*sin(j*PI/4),86,95,.47,cream,6,-4);
  b.drum(0,0,94.52,95.71,4.02,portland,12,-4);
  b.drum(0,0,95.71,101.2,3.31,slate,12,0,1.93);
  b.drum(0,0,101.18,104.58,2.18,portland,10,0,.68);
  b.drum(0,0,104.5,106.52,1.29,gold,10,-1);
  b.box(0,108.47,0,.56,5.11,.53,gold,-1);b.box(0,109.22,0,.54,.59,3.57,gold,-1);
  // West towers 629776388 and 664630391. Their peaks measure 68 m.
  for(let [x,z] of [[-77.45,20.54],[-77.73,-20.27]]){
    b.box(x,20.5,z,12,41,12,portland,5);b.box(x,40.4,z,13.1,1.62,13.1,cream);
    for(let s of [-1,1]){
      for(let a of [-1,1]){
        b.box(x+5.25*s,22,z+5.25*a,1.83,37,1.83,cream);
        b.drum(x+5.24*s,z+5.24*a,41,44.5,.81,cream,6,0,.18);
      }
      b.box(x,32.55,z+s*6.14,11.08,.58,.74,stone);
    }
    // Black dial and gilt hands on the south-west clock tower only.
    if(z>0){
      for(let j=0;j<12;j++){
        let a=j*PI/6,d=a+PI/6;
        b.face(iron,0,[[x,35.75,z+6.18],[x+3*cos(a),35.75+3*sin(a),z+6.18],[x+3*cos(d),35.75+3*sin(d),z+6.18]]);
        b.strip(x+3*cos(a),35.75+3*sin(a),x+3*cos(d),35.75+3*sin(d),z+6.48,.26,gold);
      }
      b.strip(x,35.75,x-1.11,37.31,z+6.68,.27,gold);b.strip(x,35.75,x+2.18,36.38,z+6.68,.27,gold);
    }
    b.drum(x,z,41,52,5.3,cut,8);
    for(let j=0;j<8;j++){
      const a=j*PI/4;
      b.drum(x+5*cos(a),z+5*sin(a),41,52.4,.86,portland,6,-4);
    }
    b.drum(x,z,51.7,53.47,6.16,cream,8);
    b.drum(x,z,53.32,59,5.38,portland,8,-4,2.43);
    b.drum(x,z,59,61.5,2.47,slate,8,0,2.93);
    b.drum(x,z,61.5,65,2.93,slate,8,0,.82);
    b.drum(x,z,64.84,68,.71,gold,6,-1,.29);
  }
  b.mesh(scene,mat,'Ludgate Hill • St Paul’s Cathedral');
}

function west(scene,mat){
  const b=new Drawing().frame(-1113.2,-2221.15);
  // BT Tower 5022282. The open aerial galleries are noticeably narrower
  // than the glazed offices below and the revolving restaurant above them.
  b.drum(0,0,0,164,4.68,stone,16);
  b.drum(0,0,26,111,7.52,0x628099,20,4);
  for(let h=29;h<111;h+=4.22)b.drum(0,0,h,h+.79,7.86,cream,16);
  for(let h=111;h<144;h+=5.86)b.drum(0,0,h,h+1.17,9.6,zinc,16);
  for(let k=0;k<9;k++){
    const a=k*tau/9;b.box(8.6*cos(a),127,8.6*sin(a),.42,33,.42,steel);
  }
  b.drum(0,0,143.6,148.2,8.1,zinc,20,0,10.37);
  b.drum(0,0,148,159.6,10.39,0x354c5e,20,1);
  for(let y of [149,154,158.6,161.1])b.drum(0,0,y,y+1.04,10.51,cream,20,-4);
  b.drum(0,0,159,161.48,10.27,0x658ebe,20,-1);
  b.drum(0,0,161,165,8.38,stone,16);b.drum(0,0,165,175,3.4,steel,10,0,1.14);
  b.drum(0,0,174,188.42,.93,cream,8,0,.38);beacon(b,0,188.4,0);
  b.frame(-452.3,-1671.3,1.282);
  b.box(0,57,0,40,114,14.76,0xadb2b2,3);
  for(let z of [-7.83,7.83])for(let j=0;j<31;j++){
    b.strip(-20.9,7+j*3.41,20.9,7+j*3.41,z,1.07,cream);
    for(let k=-19;k<=18;k+=3.2)b.strip(k,7+j*3.41,k+(j%2?1:-1)*1.32,10.4+j*3.41,z,.52,cream);
  }
  b.box(0,115,0,39,4,12,steel);b.mesh(scene,mat,'Fitzrovia • BT Tower & Centre Point');
}

function south(scene,mat){
  const b=new Drawing().frame(-39.85,973.15);
  // Millbank's concave/convex plan, not a cuboid. Offset a few decimetres
  // for the aluminium nosings. The survey follows both curves of the S.
  const s=[[-13.2,-17.3],[-3,-18.62],[5.25,-18.75],[19.85,-11.75],[13.15,2.95],[14.15,17.65],[2,18.3],[-3.25,18.75],[-19.85,10.95],[-13.15,-2.75]];
  b.skin(s,s,0,115.4,0x628394,4);
  for(let i=0;i<32;i++)b.skin(scale(s,1.018),scale(s,1.018),i*3.52+3,i*3.52+3.84,0xa1aaae);
  b.skin(s,s,115,118,zinc);b.cap(s.slice(0,6),118,lead);b.cap([s[0],...s.slice(4)],118,lead);
  for(const [x,z] of s)b.box(x,57,z,.39,114,.41,zinc);
  b.box(0,118.3,-2,19,1.1,14,steel);b.drum(2,-5,118,123,.29,cream,6);
  // The Corniche's curved balcony ends on the east bank.
  for(const [x,z] of [[250.85,1093.5],[280.45,1089.45]]){
    b.frame(x,z,-.26);
    const p=oval(0,0,12.31,15.71,16);
    b.solid(p,0,89.8,0x5e7282,1);
    for(let k=1;k<=26;k++)b.skin(scale(p,1.078),scale(p,1.078),k*3.4,k*3.4+.83,0xb5afa1);
    for(let x of [-6,1,6])b.box(x,44.6,14.33,1.02,89.28,1.27,cream);
  }
  // The local polygon file stops just short of Vauxhall: the following plan
  // centres come directly from greater.osm.pbf. St George Wharf 184057015
  // and four stepped roof sections 1429872268–71. One Nine Elms 1052491831
  // and 1485918440 are level-tagged only; heights here are estimates.
  b.frame(-141.25,1781.87);
  b.drum(0,0,0,148,17.1,0x728b91,24,4);
  for(let i=0;i<24;i++){
    let a=i*tau/24,h=148+Math.max(0,sin(a+.64))*20;
    b.box(17*cos(a),h*.5,17*sin(a),.57,h,.57,cream);
  }
  b.drum(0,0,147,159,15.74,0x43576a,24,1);
  b.drum(0,0,158,168,13.07,0x6a8291,24,4,10.46);
  b.drum(0,0,167,181,7.16,zinc,16,0,3.38);beacon(b,0,181,0);
  for(const [x,z,h,w,d,a,c] of [[-81.88,1860.43,200,35,42,-.71,0x59778b],[-138.71,1853.04,161,29,34,-.75,0x8b9a9f],
    [103.5,1874.46,168,25,34,.056,0x617580],[110.5,1984.11,126,27,31,.26,0x829d9e],
    [4.28,2009.19,103,27,25,-.41,0xb49a88],[-63.27,2133.39,120,31,26,.44,0x5d8293],
    [-126.91,2176.18,122,31,31,.6,0x957c69],[-242.45,2251.18,99,34,26,.4,0x8b7060]]){
    b.frame(x,z,a);b.box(0,h/2-1,0,w,h-2,d,c,4);
    b.box(-2,h-3.55,-1,w-5,7,d-6,steel,1);b.box(0,h-6,0,w+1,1.2,d+1,zinc);
    for(let s of [-1,1]){
      b.box(w*.48*s,(h-1)/2,-d/2,1.32,h-1,2.43,cream);
      b.box(s*4.31,h*.496,-d/2,.76,h-.77,1.47,zinc);
    }
    if(h>=158)beacon(b,-.37*w,h,-.35*d);
  }
  crane(b,-338.91,1990,138,.13,57,0xa77142,.48);
  crane(b,-139.84,1933.28,155,.08,46,0xc9ac70,.14);
  // Lambeth Palace: the Great Hall and smaller roofs are building parts,
  // not standalone footprints. These are below the survey's skyline cutoff.
  for(const [x,z,w,d,a,h] of [[336.49,602.93,32,19.14,-1.372,14.2],[345.44,560.9,18.16,14,.366,15.4],
      [325.31,557.08,17,13.46,-1.159,17.8],[324.06,568.54,13.8,13,.555,17.4],
      [351.59,550.69,14.73,10.2,-.721,12.7],[355.25,581.11,19.18,12.08,-1.558,13.2],
      [329.88,576.39,24,10.58,1.512,13.2],[351.85,593.1,11.34,6.5,.083,12.17]]){
    b.frame(x,z,a);b.box(0,h*.5,0,w,h,d,0x947365,5);
    b.skin(rect(0,0,w+.34,d+.32),rect(0,0,w-.27,.48),h,h+5.88,0x645552);
    for(const s of [-1,1])b.box(s*(w/2-.97),h+2.76,-1.03,1.3,7.29,1.72,0x98634e);
  }
  // Morton's red-brick gatehouse (1472868037) and Garden Museum tower.
  b.frame(313.82,635.01,.241);b.box(0,6,0,17,12,10,0x995642,5);
  for(let s of [-1,1]){
    b.box(6.63*s,9,0,6.65,18.08,16.5,0x905141,3);
    for(const z of [-8,8])b.drum(8.9*s,z,0,20.7,1.18,0x934e39,8);
    for(let j=0;j<4;j++)b.box(6.63*s+j*1.85-2.8,18.4,8.1,.95,.88,.84,0x965d42);
  }
  b.frame(345.25,647.57,.098);b.box(0,6,0,31,12,19,0x9c8973,5);
  b.skin(rect(0,0,32,20),rect(0,0,31,.5),12,17.8,lead);
  b.box(-15,12.7,0,9,25.4,9,0x9b9281,5);
  b.box(-15,25.4,0,9.87,.86,9.87,stone);
  for(let x of [-19.42,-10.58])for(let z of [-4.42,4.42])b.box(x,13.88,z,1.44,27.76,1.44,stone);
  // Distant Vauxhall Bridge (378283142); the second line of river arches
  // is visible underneath the Lambeth deck from a boat, not from the street.
  b.frame(-200.28,1423.94,.565);
  const stops=[0,54.64,103.23,153.29,202.48,264];
  for(const x of stops.slice(1,-1))b.solid(oval(x,0,3.38,15.26,12),-10,1.35,stone);
  for(let j=1;j<stops.length;j++){
    const x=stops[j-1],w=stops[j]-x;
    b.box(x+w/2,.11,0,w,1.46,23.8,0x495855,0,true);
    for(let s of [-1,1]){
      for(let i=0;i<10;i++)b.strip(x+w*i/10,-.68-4.04*(i/5-1)**2,x+w*(i+1)/10,-.68-4.04*((i+1)/5-1)**2,s*11.96,1.28,0x762b2a);
      b.box(x+w/2,1.51,11.98*s,w,1.14,.36,0x63836f);
    }
  }
  // Postmodern stepped riverside mass at Vauxhall Cross. The footprint lies
  // across a bend smoothed by the simplified bank, so keep its plinth deep.
  b.frame(92.94,1523.57,.456);
  b.box(0,7.2,0,70,31.3,91,0xb8b095,3);
  b.box(-7,25,0,73,13,64,0x738883,4);
  for(let j=0;j<4;j++){
    const y=30+j*4.31;
    b.box(-2,y,0,56-6*j,4.26,74-j*12,0xc2b9a5,3);
    b.box(-2,y+2.17,0,57-6*j,.87,75-12*j,0x759684);
  }
  b.box(1,47,0,20,7.44,28,0x629382,1);b.box(1,50,0,22,.89,30,stone);
  for(let s of [-1,1]){
    b.box(-14,19,37*s,47,38,14,0xbeb9a5,3);
    b.box(-27,40,37*s,21,4,12,0x628378,1);
    b.box(-29,43,37*s,13,3,11,zinc);
  }
  b.mesh(scene,mat,'Millbank • Albert Embankment • St George Wharf & Nine Elms');
}

function southbank(scene,mat){
  const b=new Drawing().frame(519.33,-342.87,.271);
  // Portland stone fins and the two-storey lantern of the Shell Centre.
  b.box(0,48.91,0,27.81,97.82,50,0xaaa28d,3);
  for(const s of [-1,1]){
    for(let i=-9;i<=9;i++)b.box(14.14*s,49,i*2.64,.98,97.96,.59,0xc9bca4);
    for(let i=-4;i<=4;i++)b.box(i*2.64,49,25.11*s,.58,97.96,1.18,0xd1c1a0);
    for(let a of [-1,1])b.box(13.22*s,49,24.52*a,2.43,98.1,2.85,0xdecfb3);
  }
  for(let h of [7.3,51,93,97.5])b.box(0,h,0,29.77,1.27,52.51,0xb9aa8c);
  b.box(0,100.7,0,24.6,5.62,47.7,0x58686c,1);
  b.box(0,103.56,0,25.8,.95,48.2,cream);b.box(0,105.42,-1,19,3.24,39,0xa8a596,3);
  for(let x of [-5,5])b.drum(x,-9,107,111.4,.17,zinc,6);
  for(const [x,z,w,d,c] of [[590.15,-426.35,26.9,26.7,0x4b6977],[628.5,-406.3,27.3,26.2,0x718391],[608.55,-372.85,39.2,23.3,0x72675b]]){
    b.frame(x,z,.281);
    b.box(0,50.9,0,w,101.8,d,c,1);
    for(let i=1;i<=29;i++){
      const y=i*3.49,dx=i%6<3?w+.74:w+1.29;
      b.skin(rect(0,0,dx,d+.69),rect(0,0,dx,d+.69),y,y+.41,i%6?0x92857a:cream);
    }
    for(let s of [-1,1]){
      b.box(s*(w*.5-.47),51.22,d*.39,1.66,102.5,d*.22,0xab9a84,3);
      for(let z of [-.47,-.18,.19])b.box(s*(w*.5+.23),51.1,d*z,1.04,102.4,1.13,0x9a8972);
    }
    b.box(0,102.62,0,w-1,1.38,d-.79,zinc);b.box(0,104.15,0,w*.74,1.82,d*.63,steel);
  }
  b.mesh(scene,mat,'Waterloo • Shell Centre & Casson Square');
}

export function buildHorizon(scene,ctx,data){
  const mat=finish(ctx);
  jubilee(scene,ctx,mat);terminal(scene,mat);
  const up=service(scene,ctx,-1),down=service(scene,ctx,1),cross=lambeth(scene,mat);
  southbank(scene,mat);bankside(scene,mat);city(scene,mat);shard(scene,mat);
  cathedral(scene,mat);south(scene,mat);west(scene,mat);
  const update=({time=0})=>{up(time);down(time);cross(time)};
  update({time:0}); // correct world transforms even for a still before the first tick
  return update;
}
