import * as T from 'three';
import {LitSurface} from './pbr.mjs';

// Foreign avenue. Both pieces are designed looking into the counter from local +Z.
// Catalogue III (1851) 1197, 879; Brewster, The Stereoscope, ch. IV, figs. 14 & 16.
// The rosette and the astronomical complications are our own exhibition conceits.
const pi = Math.PI, tau = 2*pi, {sin,cos} = Math;
const blank = [1984,712,0,0], wood = [1032,656,368,360], silk = [1414,654,244,364];
const city = [1028,156,504,244], lake = [1540,156,504,244], lens = [1665,649,254,254];
const enamel = [1921,777,126,126], nameplate = [1667,907,378,114];
const gild = [0xf8be5a,.89], pale = [0xffdf8a,.96], worn = [0xb86b28,.65], bronze = [0x84411f,.64];
const ebony = [0x281b20,.22], ebonite = [0x161922,.36], steel = [0x92a9b3,.73], scarlet = [0xb22e28,.26];
const walnut = [0xb68c77,.23,wood], fruit = [0xffe2af,.22,wood], rose = [0xbd7360,.25,wood];
const plum = [0x793e3c,.17,wood], ink = [0x18314a,.18], damask = [0xfff6e7,.08,silk];
const oak = [0x855949,.19,wood], carved = [0xc0916e,.22,wood], heart = [0x563637,.15,wood];
const mahogany = [0x8e5042,.23,wood], satinwood = [0xfac78a,.21,wood];
const malachite = [0x185658,.23], teal = [0x103e41,.18], crimson = [0x89272b,.07], cream = [0xffecc6,.2];
const white = [0xffffff,0], sides = [-1,1];
const vec = (x,y,z) => new T.Vector3(x,y,z);
const smooth = x => x<=0 ? 0 : x>=1 ? 1 : x*x*(3-2*x);

// A single drawing surface, including a broad, view-dependent reflection of the
// light/dark belts of the nave in polished metal. No environment pass or readback.
function polish(atlas) {
  atlas.anisotropy = 4;
  const mat = new LitSurface({map:atlas,vertexColors:true,roughness:.6});
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float lustre; varying float polish;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n polish = lustre;');
    shader.fragmentShader = 'varying float polish;\n' + shader.fragmentShader
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nroughnessFactor=mix(.6,.24,polish);metalnessFactor=.4*polish;')
      .replace('#include <opaque_fragment>', `
      vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float sky = smoothstep(.05,.42,ray.y);
      float band = smoothstep(.68,.78,ray.y) - smoothstep(.82,.93,ray.y);
      float rib = pow(abs(sin(ray.x*6. + ray.z*2.)),12.0);
      vec3 tint = mix(diffuseColor.rgb, vec3(1.,.943,.84), .22);
      outgoingLight = outgoingLight*(1. - polish*(.42 - .28*sky)) +
        polish*polish*tint*(.12 + .22*sky + .65*band + rib*(.11+.57*sky));
      #include <opaque_fragment>
    `);
  };
  return mat;
}

// Bake in object space, one indexed surface per independent moving part. Shape
// helpers use metres, with a right handed local frame even on the reverse doors.
function workshop(ctx) {
  const surface = polish(ctx.tex('wonders'));
  const compact=ctx.compact;
  const facets=n=>compact ? Math.max(5,Math.round(n*.86)) : n;
  const colours = new Map();
  let P,N,U,C,L,I,frame;
  const point = vec(), normal = vec();
  function group(parent,x,y,z,ry=0) {
    const g = new T.Group(); g.position.set(x,y,z); g.rotation.y=ry; parent.add(g); return g;
  }
  function bake(parent,name,x,y,z,build) {
    P=[]; N=[]; U=[]; C=[]; L=[]; I=[]; frame=new T.Matrix4();
    build();
    const geo = new T.BufferGeometry();
    for (const [key,data,size] of [['position',P,3],['normal',N,3],['uv',U,2],['color',C,3],['lustre',L,1]])
      geo.setAttribute(key,new T.Float32BufferAttribute(data,size));
    geo.setIndex(I); geo.computeBoundingSphere();
    P=N=U=C=L=I=null;
    const mesh = new T.Mesh(geo,surface);
    mesh.name=name; mesh.position.set(x,y,z); mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh); return mesh;
  }
  function at(x,y,z,rx,ry,rz,fn,scale=1) {
    const previous=frame;
    frame = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
    if(scale!==1) frame.scale(vec(scale,scale,scale));
    frame.setPosition(x,y,z).premultiply(previous); fn(); frame=previous;
  }
  function v(x,y,z,nx,ny,nz,m,u=0,v=0,shade=1,uv=m[2]||blank) {
    point.set(x,y,z).applyMatrix4(frame); normal.set(nx,ny,nz).transformDirection(frame);
    P.push(point.x,point.y,point.z); N.push(normal.x,normal.y,normal.z);
    if(!colours.has(m[0])) colours.set(m[0],new T.Color(m[0]));
    const c=colours.get(m[0]); C.push(c.r*shade,c.g*shade,c.b*shade); L.push(m[1]);
    U.push((uv[0]+u*uv[2])/2048,1-(uv[1]+v*uv[3])/1024);
    return L.length-1;
  }
  function quad(a,b,c,d,m,tex,foot=1) {
    const n = vec(...b).sub(vec(...a)).cross(vec(...d).sub(vec(...a))).normalize();
    const k=v(...a,n.x,n.y,n.z,m,0,1,foot,tex);
    v(...b,n.x,n.y,n.z,m,1,1,foot,tex);v(...c,n.x,n.y,n.z,m,1,0,1,tex);v(...d,n.x,n.y,n.z,m,0,0,1,tex);
    I.push(k,k+1,k+2,k,k+2,k+3);
  }
  function print(x,y,z,w,h,uv,m=white) {
    quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],m,uv);
  }
  // Mouldings with optional cut corners, and darker wood down against the rail.
  function box(x,y,z,w,h,d,m,cut=0) {
    const a=w/2,b=d/2,l=y-h/2,r=y+h/2;
    const outline=cut ? [[-a+cut,b],[a-cut,b],[a,b-cut],[a,-b+cut],[a-cut,-b],[-a+cut,-b],[-a,-b+cut],[-a,b-cut]]
      : [[-a,b],[a,b],[a,-b],[-a,-b]];
    const len=outline.length;
    for(let i=0;i<len;i++) {
      const [u,t]=outline[i],[s,q]=outline[(i+1)%len];
      quad([x+u,l,z+t],[x+s,l,z+q],[x+s,r,z+q],[x+u,r,z+t],m,undefined,m[2] ? .65 : .88);
    }
    for(const sign of sides) {
      const k=L.length;
      for(const [u,t] of outline) v(x+u,y+h/2*sign,z+t,0,sign,0,m,u/w+.5,t/d+.5,sign>0?1:.7);
      for(let j=2;j<len;j++) I.push(k,k+j-(sign>0?1:0),k+j-(sign<0?1:0));
    }
  }
  // Profile = [radius, height] from bottom lip upwards; coincident shoulders
  // give sharp arrises, while the broad lathed faces retain smooth normals.
  function turn(x,y,z,profile,m,n=16) {
    n=facets(n);
    for(let j=1;j<profile.length;j++) {
      const [r,a]=profile[j-1], [s,b]=profile[j],dy=b-a,dr=r-s;
      if(!dy&&!dr) continue;
      const k=L.length;
      for(let i=0;i<=n;i++) {
        const u=i/n, sn=sin(tau*u),cs=cos(tau*u);
        v(x+sn*r,y+a,z+cs*r,sn*dy,dr,cs*dy,m,u,1-(j-1)/(profile.length-1),.88);
        v(x+sn*s,y+b,z+cs*s,sn*dy,dr,cs*dy,m,u,1-j/(profile.length-1));
        const f=k+i*2;
        if(i && r) I.push(f-2,f,f-1);
        if(i && s) I.push(f-1,f,f+1);
      }
    }
  }
  function post(x,y,z,r,h,m,n=12,s=r) {turn(x,y,z,[[0,-h/2],[r,-h/2],[s,h/2],[0,h/2]],m,n)}
  function face(x,y,z,r,m,tex,n=32) {
    n=facets(n);
    const k=v(x,y,z,0,0,1,m,.5,.5,1,tex);
    for(let j=0;j<n;j++) {
      const a=j*tau/n,dx=cos(a),dy=sin(a);
      v(x+r*dx,y+r*dy,z,0,0,1,m,.5+.5*dx,.5-.5*dy,1,tex);
      I.push(k,k+j+1,k+1+((j+1)%n));
    }
  }
  function disc(x,y,z,r,d,m,n=24) {at(x,y,z,pi/2,0,0,()=>post(0,0,0,r,d,m,n))}
  function ring(x,y,z,r,w,m,n=32,depth=w) {
    const profile=r<.175 ? [[r-w,-depth*.6],[r+w,-depth*.6],[r,depth],[r-w,-depth*.6]]
      : [[r-w,-depth*.6],[r+w,-depth*.6],[r+w,depth*.35],[r,depth],[r-w,depth*.35],[r-w,-depth*.6]];
    at(x,y,z,pi/2,0,0,()=>turn(0,0,0,profile,m,n));
  }
  function ball(x,y,z,r,m,n=10,h=r,d=r) {
    n=facets(n);
    const k=L.length, bands=Math.ceil(n*.5);
    for(let j=0;j<=bands;j++) {
      const a=pi*(j/bands-.5);
      for(let i=0;i<n;i++) {
        const u=sin(i*tau/n)*cos(a), t=cos(i*tau/n)*cos(a),s=sin(a);
        v(x+u*r,y+s*h,z+t*d,u/r,s/h,t/d,m,i/n,j/bands);
        const l=k+j*n+i,f=k+j*n+(i+1)%n;
        if(j>1) I.push(l-n,f-n,l);
        if(j&&j<bands) I.push(l,f-n,f);
      }
    }
  }
  // Plane of a bent strip is inferred from the path; no TubeGeometry objects.
  function cord(points,r,m,n=5) {
    if(compact) n=Math.max(4,n-1);
    const path=points.map(p=>vec(...p)),k=L.length;
    let ref=vec(0,0,1);
    for(let j=0;j<path.length;j++) {
      const a=path[j], tangent=path[Math.min(j+1,path.length-1)].clone().sub(path[Math.max(0,j-1)]).normalize();
      if(Math.abs(ref.dot(tangent))>.98) ref=vec(1,0,0);
      const u=tangent.clone().cross(ref).normalize(); ref=u.clone().cross(tangent);
      const radius=typeof r==='number'?r:r[j];
      for(let i=0;i<n;i++) {
        const p=ref.clone().multiplyScalar(cos(tau*i/n)).addScaledVector(u,sin(tau*i/n));
        v(a.x+radius*p.x,a.y+radius*p.y,a.z+radius*p.z,p.x,p.y,p.z,m,i/n,j/path.length);
        const l=k+j*n+i,f=k+j*n+(i+1)%n;
        if(j) I.push(l-n,f-n,l,l,f-n,f);
      }
    }
  }
  const rod=(a,b,r,m,n=6)=>cord([a,b],r,m,n);
  function scroll(x,y,z,r,dir,m=gild,twist=1.22) {
    const pts=[],rr=[],steps=facets(r<.13?13:18);
    for(let i=0;i<=steps;i++) {
      const f=i/steps,a=twist*tau*f, q=r*(1-f*.857);
      pts.push([x+dir*cos(a)*q,y+sin(a)*q,z]); rr.push(r*(.134-f*.072));
    }
    cord(pts,rr,m); ball(...pts.at(-1),r*.116,pale,7);
  }
  function finial(x,y,z,r) {
    turn(x,y,z,[[r,0],[r,.27*r],[r*.42,.58*r],[r*.55,.8*r],[r*.36,1.28*r]],worn,10);
    ball(x,y+1.98*r,z,.91*r,gild,10,1.12*r);
    post(x,y+3.25*r,z,.37*r,1.08*r,pale,8,0);
  }
  function plaque(x,y,z,w,h,uv,m=ebony) {
    box(x,y,z,w+.045,h+.045,.045,m);box(x,y,z+.025,w+.019,h+.019,.02,gild);
    print(x,y,z+.037,w,h,uv);
  }
  function framePanel(x,y,z,w,h,m,edge=gild,b=.019) {
    box(x,y,z,w,h,.03,m);
    for(const s of sides) {
      box(x+s*(w-b)/2,y,z+.024,b,h,.026,edge);
      box(x,y+s*(h-b)/2,z+.024,w-b*2,b,.026,edge);
    }
  }
  // A fielded panel: recessed quirk, bevel and book-matched veneer.
  function field(x,y,z,w,h,m,fillet,b=.045) {
    const a=w/2,d=h/2;
    box(x,y,z,w,h,.035,heart);
    for(const s of sides) {
      box(x+s*(a-.01),y,z+.023,.02,h,.021,fillet);
      box(x,y+s*(d-.01),z+.023,w-.04,.02,.021,fillet);
      const p=sign=>[x+s*(a-.029),y+sign*(d-.029),z+.019];
      const t=sign=>[x+s*(a-b),y+sign*(d-b),z+.048];
      quad(p(-s),p(s),t(s),t(-s),m);
      quad([x-s*(a-.029),y-s*(d-.029),z+.019],p(-s),t(-s),[x-s*(a-b),y-s*(d-b),z+.048],m);
      const leaf=[[x,y-d+b,z+.048],[x+s*(a-b),y-d+b,z+.048],[x+s*(a-b),y+d-b,z+.048],[x,y+d-b,z+.048]];
      if(s<0) leaf.reverse();
      quad(...leaf,m,wood,.75);
    }
  }
  // Undercut, folded relief. The halves meet on a raised midrib.
  function leaf(x,y,z,len,width,angle,m) {
    at(x,y,z,0,0,angle,()=>{
      const line=[[0,0,0],[.76,.35,.12],[1,.61,.07],[.58,.88,.24],[0,1,.35]];
      for(const s of sides) {
        const k=L.length;
        for(const [u,t,d] of line) {
          const nx=.47*s,ny=-width/len*(.35+cos(t*pi));
          v(0,len*t,width*(d+.55*sin(t*pi)),nx,ny,1,m,.5,1-t);
          if(u)v(s*width*u,len*t,width*d,nx,ny,1,m,.5+s*u*.5,1-t,.68);
        }
        for(let i=0;i<6;i++) {
          if((i%2===0)===(s<0))I.push(k+i,k+i+1,k+i+2);
          else I.push(k+i,k+i+2,k+i+1);
        }
      }
    });
  }
  function plinth(w,d,layers) {
    let y=0;
    for(const [h,offset,m] of layers) {
      box(0,y+h/2,0,w-offset*2,h,d-offset*2,m,.19);y+=h;
    }
  }
  // Soft, baked penumbra on parquet and beneath small counter objects.
  const shadeMat = new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  function shadow(parent,items) {
    const pos=[],col=[],index=[];
    for(const [x,y,z,w,d,alpha,blur] of items) {
      const q=pos.length/3;
      for(let j=0;j<6;j++) for(let i=0;i<6;i++) {
        const coord=(a,k)=>[-k/2,-k/2+blur*.56,-k/2+blur,k/2-blur,k/2-blur*.56,k/2][a];
        pos.push(x+coord(i,w),y,z+coord(j,d));
        const f=[0,.32,1,1,.32,0]; col.push(.035,.012,.009,f[i]*f[j]*alpha);
        const k=q+j*6+i;
        if(i&&j) index.push(k-7,k-1,k,k-7,k,k-6);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setIndex(index);
    parent.add(new T.Mesh(g,shadeMat));
  }
  return {group,bake,at,quad,print,box,turn,post,face,disc,ring,ball,cord,rod,scroll,finial,plaque,framePanel,field,leaf,plinth,shadow};
}

function optician(parent,w) {
  const {bake,at,quad,print,box,turn,post,face,disc,ring,ball,cord,rod,scroll,finial,plaque,field,leaf,plinth,shadow}=w;
  const axis=2.715, ruby=[0xb12536,.29], lapis=[0x255b96,.34];
  const centreY=1.496,centreZ=1.326,scaleUp=1.35,tilt=.19;
  const shadows=[[0,.009,0,6.34,3.72,.62,.44]];
  // Paired, focusable eye tubes and a sliding screw on a blackened plate.
  function eyes(open,scale) {
    box(0,0,0,.126,.057,.01,open?worn:ebony);
    for(const s of sides) {
      // Keep binocular spacing at 66 mm even on the larger demonstration box.
      const x=s*.033/scale;
      box(s*.031,0,.006,.059,.051,.006,open?plum:walnut);
      for(const q of sides)disc(s*.056,q*.02,.01,.002,.003,pale,6);
      at(x,0,.008,pi/2,0,0,()=>{
        turn(0,0,0,[[.024,0],[.024,.004],[.018,.007],[.016,.019],[.018,.021],[.018,.029],[.022,.032]],gild,14);
        turn(0,0,0,[[.022,.031],[.023,.035],[.022,.04],[.014,.039]],ebonite,16);
      });
      face(x,0,.0475,.014,[0xffffff,.43],lens,16);
      ring(x,0,.047,.0145,.0013,pale,16);
    }
    post(0,.032,.004,.003,.019,worn,6);
    post(0,.042,.004,.006,.005,gild,8);
  }
  function reflector(colour) {
    box(0,0,-.058,.155,.006,.117,colour);
    box(0,-.004,-.058,.143,.003,.105,cream);
    box(0,.002,-.114,.16,.006,.006,gild);
    for(const s of sides)box(s*.071,.003,-.058,.002,.002,.111,worn);
    for(const z of [-.012,-.104])box(0,.003,z,.143,.002,.002,worn);
    at(0,.0036,-.058,-pi/2,0,0,()=>face(0,0,0,.027,white,enamel,16));
  }
  function viewer(x,h,z,yaw,scale,open,uv,colour) {
    const top = h-1.075, low=top<.21;
    shadows.push([x,1.078,z,.36*scale,.32*scale,.57,.10]);
    at(x,1.075,z,0,yaw,0,()=>{
      if(low) {
        // A bench pattern, with a tilting box held between brass cheeks.
        box(0,.015,0,.346,.028,.246,mahogany,.021);
        box(0,.033,0,.329,.012,.226,walnut,.016);
        for(const s of sides) {
          box(s*.13,.106,0,.016,.14,.054,worn);
          box(s*.13,.048,0,.044,.018,.131,gild);
          at(s*.131,top-.008,0,0,s*pi/2,0,()=>{
            disc(0,0,-.013,.029,.047,gild,14);
            disc(0,0,.012,.018,.017,ebony,12);
            box(0,0,.022,.025,.003,.004,pale);
          });
        }
      } else {
        post(0,.013,0,.106*scale,.026,ebony,18,.1*scale);
        post(0,.029,0,.094*scale,.012,walnut,18,.089*scale);
        turn(0,.035,0,[[.082,0],[.079,.006],[.052,.013],[.034,.035],[.018,.059],[.018,top-.149],[.027,top-.134],[.024,top-.106]],gild,14);
        post(0,.126,0,.022,.079,mahogany,12);
        for(const y of [.088,.163,top-.093]) post(0,y,0,.027,.009,pale,10);
        ball(0,top-.05,0,.035,worn,10);
        rod([-.081,top-.044,0],[.081,top-.044,0],.014,ebony);
        for(const s of sides) ball(s*.084,top-.044,0,.019,gild,8);
      }
      // Optical axis tips up towards the visitor. In the open pattern the
      // S-shaped brass arm carries a pair of pictures, not a box camera.
      at(0,top,0,low?-.44:-tilt,0,0,()=>{
        at(0,0,.069,0,0,0,()=>eyes(open,scale));
        box(0,0,-.077,.205,.112,.016,colour);
        for(const s of sides)box(0,.054*s,-.069,.204,.004,.009,worn);
        box(0,0,-.086,.19,.099,.005,cream);
        print(0,0,-.068,.19,.095,uv);
        if(open) {
          cord([[0,-.027,.069],[0,-.046,.061],[0,-.059,.035],[0,-.054,0],[0,-.045,-.035],[0,-.047,-.075]],.0065,gild,7);
          for(const s of sides) at(s*.006,-.057,-.02,0,pi/2,0,()=>scroll(0,0,0,.022,1,gild));
        } else {
          for(const s of sides) {
            const p=s*.062,q=s*.095;
            const side=[[p,-.028,.067],[q,-.053,-.071],[q,.053,-.071],[p,.028,.067]];
            if(s<0) side.reverse();
            quad(...side,colour);quad(...side.reverse(),ebonite);
            rod([p,.028,.067],[q,.053,-.07],.003,gild,5);
            rod([p,-.029,.067],[q,-.053,-.07],.0025,worn,5);
          }
          const bottom=[[-.095,-.053,-.07],[.095,-.053,-.07],[.062,-.028,.067],[-.062,-.028,.067]];
          quad(...bottom,ebony);quad(...bottom.reverse(),ebonite);
          quad([-.063,.028,.068],[.063,.028,.068],[.074,.035,.032],[-.074,.035,.032],colour);
          box(0,-.002,-.009,.004,.067,.118,ebony);
          if(x!==0)at(0,.035,.032,.82,0,0,()=>reflector(colour));
          rod([-.082,.036,.032],[.082,.036,.032],.0045,gild);
          for(const t of [-.062,0,.062]) rod([t-.016,.036,.032],[t+.016,.036,.032],.0057,worn);
          box(.104,0,-.073,.016,.092,.005,worn);
        }
      },scale);
    });
  }
  function counter() {
    plinth(5.94,3.24,[[.09,0,ebony],[.044,.032,mahogany],[.016,.061,walnut],[.063,.08,plum],[.707,.14,mahogany],[.055,.092,plum],[.018,.068,worn],[.059,.04,rose],[.023,.075,mahogany]]);
    box(0,1.074,0,5.53,.004,2.89,teal,.106);
    // Cabinet doors, gilt escutcheons, recessed panels and ebonised runners.
    for(const s of sides) {
      at(0,.57,1.49*s,0,s<0?pi:0,0,()=>{
        for(const x of [-2.14,-1.05,0,1.05,2.14]) {
          field(x,0,0,.954,.578,rose,plum,.061);
          if(x===0) plaque(x,0,.089,.779,.267,nameplate,mahogany);
          else {
            for(const q of sides) {
              box(x+.382*q,0,.05,.006,.379,.005,satinwood);
              box(x,.188*q,.05,.764,.006,.005,satinwood);
            }
            // Oval back-plate, drop handle and key-tree.
            ball(x,.039,.063,.082,worn,12,.052,.014);
            for(const q of sides)disc(x+.056*q,.042,.081,.017,.042,gild,8);
            cord([[-.056,.044],[-.074,.005],[-.052,-.031],[0,-.042],[.052,-.031],[.074,.005],[.056,.044]].map(([u,v])=>[x+u,v,.108]),.009,gild,6);
            disc(x,.04,.079,.014,.009,ebony,9);
            box(x,.023,.083,.013,.03,.006,ebony);
          }
        }
        for(const x of [-2.68,-1.58,-.523,.523,1.58,2.68]) {
          post(x,0,.014,.042,.62,mahogany,10);for(const u of sides)post(x,.273*u,.014,.056,.056,walnut,8);
        }
      });
      at(s*2.84,.568,0,0,s*pi/2,0,()=>{
        for(const x of [-.64,.64]) {
          field(x,0,0,1.14,.58,rose,plum,.062);
          field(x,0,.051,.931,.376,mahogany,walnut,.059);
        }
      });
      box(0,1.077,1.47*s,5.55,.008,.017,worn);
      box(2.77*s,1.077,0,.016,.008,2.95,gild);
    }
    box(0,1.156,-.115,5.54,.162,1.31,mahogany,.12);
    box(0,1.241,-.115,5.61,.03,1.34,plum,.14);
    box(0,1.267,-.115,5.63,.033,1.35,rose,.14);
    for(const s of sides)for(let i=-3;i<=3;i++) {
      const z=s*.549-.115;
      box(i*.741,1.16,z,.719,.126,.037,plum);
      box(i*.741,1.16,z+.021*s,.697,.112,.028,rose);
      for(const q of sides)ball(i*.741+q*.225,1.16,z+.051*s,.025,gild,8);
    }
  }
  function showcases() {
    // Two hinged mahogany sample boards with recessed, paired views.
    for(const s of sides) {
      const x=s*1.942;
      at(x,0,-.109,0,-s*.242,0,()=>{
        box(0,1.994,0,1.37,1.423,.222,mahogany,.026);
        box(0,2.683,0,1.421,.048,.277,plum,.024);
        box(0,2.744,0,1.462,.074,.316,rose,.032);
        box(0,2.791,0,1.358,.024,.268,mahogany,.03);
        for(const k of sides) {
          at(0,0,k*.116,0,k<0?pi:0,0,()=>{
            for(const y of [1.693,2.311]) {
              field(0,y,.005,1.167,.606,plum,walnut,.044);
              plaque(0,y,.062,1.016,.495,(y>2)===(s*k>0)?lake:city,ebony);
            }
            for(const q of sides) {
              box(q*.624,1.985,.028,.052,1.292,.052,rose);
              box(q*.623,1.985,.058,.007,1.256,.006,satinwood);
            }
          });
          for(const y of [1.435,2.501])post(k*.675,y,.068,.025,.16,gild,10);
        }
        // Folding brass bail let into the upper edge.
        cord([[-.157,2.8,0],[-.142,2.871,0],[-.109,2.893,0],[.109,2.893,0],[.142,2.871,0],[.157,2.8,0]],.014,gild,7);
        for(const q of sides)post(q*.157,2.808,0,.042,.018,worn,10);
      });
      // French-polished standards with boxwood stringing and brass collars.
      const xx=s*1.119;
      box(xx,2.596,-.16,.204,2.626,.616,mahogany,.039);
      for(const q of sides) {
        const zz=-.16+q*.311;
        turn(xx,1.281,zz,[[.115,0],[.115,.083],[.073,.18],[.088,.227],[.067,.29],[.061,2.21],[.09,2.32],[.089,2.49],[.119,2.6],[.119,2.718]],rose,14);
        for(const y of [1.403,1.567,3.519,3.768,3.951]) post(xx,y,zz,.097,.031,y===1.567||y===3.519?gild:plum,12);
        for(const d of sides)rod([xx+.033*d,1.58,zz+q*.055],[xx+.033*d,3.496,zz+q*.053],.006,satinwood);
      }
      box(xx,3.967,-.16,.314,.079,.853,plum);
      box(xx,3.946,-.16,.317,.014,.86,worn);
      // Swept brackets join the sample wings to the central standard.
      for(const q of sides)at(0,0,-.16+q*.106,0,q<0?pi:0,0,()=>{
        const d=q*s;
        cord([[1.182*d,3.461,0],[1.319*d,3.188,0],[1.484*d,2.994,0],[1.644*d,2.899,0],[1.913*d,2.779,0]],.041,mahogany,7);
        scroll(1.344*d,2.951,0,.135,-d,walnut);
      });
    }
    box(0,1.434,-.16,2.162,.302,.472,mahogany,.05);
    box(0,1.591,-.16,2.167,.032,.5,walnut,.04);
    disc(0,axis,-.16,.077,.935,worn);
    for(const s of sides) {
      rod([0,axis+s*.101,.347],[1.119,axis+s*.065,.347],.005,worn,5);
      box(0,axis,-.16+s*.442,2.278,.047,.058,bronze);
      box(0,axis,-.16+s*.476,2.288,.009,.022,gild);
      ring(0,axis,-.16+s*.151,.872,.016,gild,72,.028);
      ring(0,axis,-.16+s*.091,.924,.051,mahogany,72,.107);
      for(const q of sides) {
        rod([q*.71,axis+s*.603,-.161],[q*1.094,axis+s*1.063,-.161],.059,mahogany,8);
        rod([q*.957,axis+s*.133,-.159],[q*1.065,axis+s*.133,-.159],.034,worn,7);
      }
      // Reverse viewing station.
      at(0,0,s*.476-.16,0,s<0?pi:0,0,()=>{
        disc(0,axis,.013,.113,.084,worn,24);
        ring(0,axis,.052,.096,.014,gild,24);
        face(0,axis,.059,.081,[0xffffff,.35],lens,24);
        plaque(0,4.267,-.147,2.906,.415,[1028,4,1016,144],mahogany);
        plaque(0,1.547,-.142,.886,.413,[1028,408,504,236],mahogany);
      });
    }
    box(0,4.268,-.16,3.061,.535,.61,mahogany,.041);
    box(0,4.549,-.16,3.142,.037,.682,walnut,.047);
    box(0,4.591,-.16,3.197,.061,.72,plum,.057);
    for(const s of sides) {
      const crown=[[0,4.923,0],[.252*s,4.916,0],[.482*s,4.837,0],[.806*s,4.71,0],[1.345*s,4.619,0]];
      cord(crown,.058,mahogany,8);
      for(const q of sides)for(let i=0;i<5;i++)leaf(s*(.071+.121*i),4.647,q*.025,.291-.024*i,.05,-s*1.033,walnut);
    }
    finial(0,4.618,-.16,.114);
    // Folded cards and angled sample plates on the velvet, at the visitor's hand.
    for(const side of sides) for(const s of sides) {
      if(side>0 && s>0)continue;
      at(1.251*s,1.078,side*1.16,0,(side<0?pi:0)-s*.148,0,()=>{
        box(0,.018,0,.596,.036,.31,walnut,.027);
        const sample=side===1&&s===-1 ? [1028,408,504,236] : s*side>0?city:lake;
        at(0,.181,-.02,-.48,0,0,()=>plaque(0,0,0,.528,.265,sample));
        box(0,.052,.108,.576,.037,.046,gild);
      });
      shadows.push([1.251*s,1.078,side*1.16,.813,.49,.51,.09]);
    }
    for(const s of sides) {
      at(2.53*s,1.077,1.12,0,-s*.31,0,()=>{
        box(0,.064,0,.328,.125,.362,rose,.025);
        box(0,.125,0,.34,.014,.374,gild,.026);
        for(let i=0;i<7;i++) at(0,.142+i*.012,.112-i*.038,-.213,0,0,()=>{
          box(0,0,0,.283,.15,.012,cream);print(0,0,.007,.277,.137,i%2?lake:city);
        });
      });
      shadows.push([2.53*s,1.078,1.12,.688,.688,.48,.169]);
    }
    // An open, baize-lined slide case and a smaller shut travelling box.
    for(const s of sides) at(s*1.956,1.079,.741,0,-s*.122,0,()=>{
      box(0,.097,0,.585,.194,.315,mahogany,.021);
      box(0,.19,0,.59,.022,.322,walnut,.024);
      box(0,.2,0,.54,.006,.282,ink);
      for(const q of sides) {
        box(q*.184,.196,-.156,.086,.041,.023,gild);
        box(q*.189,.179,.164,.043,.061,.012,gild);
      }
      at(0,.201,-.154,s>0?-1.743:0,0,0,()=>{
        box(0,.036,.157,.583,.069,.316,rose,.019);
        box(0,-.003,.157,.548,.013,.283,crimson);
        for(const q of sides)box(q*.189,.011,.316,.041,.045,.011,worn);
        if(s>0)at(0,-.012,.157,pi/2,0,0,()=>print(0,0,0,.391,.117,nameplate));
      });
      if(s>0)for(let j=0;j<10;j++)at(0,.224+j*.008,.12-j*.025,-.124,0,0,()=>{
        box(0,0,0,.464,.223,.012,j%3?cream:walnut);
        print(0,0,.007,.438,.211,j%2?lake:city);
      });
      shadows.push([s*1.956,1.078,.741,.791,.542,.57,.109]);
    });
    for(const s of sides) at(.327*s,1.084,1.037,0,-s*.306,0,()=>{
      box(0,0,0,.253,.013,.134,cream);
      at(0,.007,0,-pi/2,0,0,()=>print(0,0,0,.249,.132,s>0?city:lake));
    });
    viewer(0,centreY,centreZ,0,scaleUp,false,city,walnut);
    viewer(1.244,1.255,1.183,-.615,1.32,false,lake,rose);
    for(const s of sides) {
      viewer(s*.604,s>0?1.372:1.261,1.216,-s*.413,s>0?1.14:1.29,s>0,lake,rose);
      viewer(s*1.957,1.437,1.243,-s*.354,1.19,s<0,city,walnut);
      viewer(s*.686,1.417,-1.244,pi+s*.19,1.13,s<0,s<0?city:lake,fruit);
      viewer(s*2.03,1.428,-1.225,pi+s*.28,1.1,false,city,rose);
    }
  }
  bake(parent,'Cabinet · Duboscq-Soleil',0,0,0,()=>{counter();showcases()});
  shadow(parent,shadows);
  const lid=bake(parent,'Hinged light reflector',0,
    centreY+scaleUp*(.035*cos(tilt)+.032*sin(tilt)),centreZ+scaleUp*(.032*cos(tilt)-.035*sin(tilt)),
    ()=>at(0,0,0,0,0,0,()=>reflector(fruit),scaleUp));
  // A short hand crank and gut drive on the end of the fixed front bridge.
  const crank=bake(parent,'Drive crank',1.119,axis,.364,()=>{
    disc(0,0,-.023,.091,.09,bronze,18);
    ring(0,0,.036,.074,.013,gild,16);
    rod([0,0,.047],[0,.174,.047],.019,gild,7);
    disc(0,0,.052,.032,.038,pale,10);
    disc(0,.174,.116,.021,.164,bronze,10);
    disc(0,.174,.169,.034,.119,walnut,12);
    ball(0,.174,.221,.032,gild,8);
  });
  const roseWheel=bake(parent,'Chromatic wheel',0,axis,-.16,()=>{
    disc(0,0,0,1.191,.084,teal,64);
    for(const s of sides) at(0,0,.044*s,0,s<0?pi:0,0,()=>{
      ring(0,0,.004,1.14,.018,gild,60);
      ring(0,0,.008,.939,.009,worn,48);
      for(let j=0;j<12;j++) at(0,0,0,0,0,j*tau/12,()=>{
        const a=j%3===0?ruby:j%3===1?lapis:malachite;
        const b=j%3===0?scarlet:j%3===1?[0x5787a5,.25]:[0x45a697,.24];
        for(const q of sides) {
          const pane=[[0,.094,.01],[.152*q,.584,.01],[.1*q,.804,.01],[0,.928,.01]];
          if(q<0) pane.reverse();
          quad(...pane,q===1?a:b);
          cord([[0,.084,.017],[.154*q,.587,.017],[.108*q,.804,.017],[0,.94,.017]],.007,gild,4);
        }
        face(0,1.034,.012,.069,[0xffffff,.37],lens,16);
        ring(0,1.034,.012,.074,.009,gild,16);
        at(0,0,0,0,0,pi/12,()=>{
          rod([0,.178,.017],[0,1.097,.017],.0065,worn,4);
          leaf(0,.697,.022,.214,.042,0,j%2?ruby:lapis);
          ball(0,1.024,.019,.021,pale,6);
        });
      });
    });
  });
  const lace=bake(parent,'Counter-rotating tracery',0,axis,-.16,()=>{
    for(const s of sides) at(0,0,s*.143,0,s<0?pi:0,0,()=>{
      ring(0,0,0,.497,.009,gild,48);ring(0,0,0,.263,.016,gild,36);
      for(let j=0;j<6;j++) at(0,0,0,0,0,j*pi/3,()=>{
        rod([0,.113,0],[0,.664,0],.011,worn,5);
        ring(0,.752,0,.106,.013,gild,18);
        face(0,.752,.01,.098,[0xffffff,.5],lens,18);
      });
    });
  });
  roseWheel.scale.setScalar(.694);
  lace.scale.setScalar(.694);
  return (time,age,reduced)=>{
    const motion=reduced?0:time*.119 + tau*smooth(age/6.6);
    roseWheel.rotation.z=motion;
    lace.rotation.z=-motion*.75;
    crank.rotation.z=2*motion;
    lid.rotation.x=.77-tilt+(reduced?0:.419*smooth(age/.85)*(1-smooth((age-5.15)/1.23)));
  };
}

// A Black Forest musical exhibition clock, with a separate train of the heavens.
// The musical and astronomical examples in the catalogue are distinct objects.
function horologist(parent,w) {
  const {group,bake,at,quad,box,turn,post,face,disc,ring,ball,cord,rod,scroll,finial,plaque,framePanel,field,leaf,plinth,shadow}=w;
  const height=4.585, dialZ=1.033, towerX=2.055, bellX=1.776, bellY=3.03, yoke=3.554;
  const bellZ=.91, stage=2.041;
  const burr=[0x985d54,.19,wood], blue=[0x183655,.32];
  const brass=[0xd99640,.84], silver=[0xe5d3ae,.81], black=[0x101829,.12];
  const dial=[0,0,1024,1024], heaven=[239,239,546,546];

  function cabinet() {
    plinth(5.946,3.218,[[.108,0,heart],[.046,.044,oak],[.053,.061,carved],[.024,.077,ebony],[.414,.128,oak],[.063,.101,heart],[.033,.077,worn],[.069,.055,walnut],[.038,.113,oak]]);
    for(const s of sides) {
      at(0,.44,s*1.492,0,s<0?pi:0,0,()=>{
        for(const q of sides) {
          field(1.607*q,0,0,1.85,.345,burr,carved,.065);
          for(const d of sides) {
            for(let j=0;j<5;j++) leaf(1.607*q+d*(.048+.131*j),0,.054,.189,.044,-d*(1.57+.44*(-1)**j),carved);
            rod([1.61*q,0,.06],[1.61*q+d*.68,0,.06],.009,oak);
          }
          ball(1.607*q,0,.064,.059,worn,10,.059,.027);
        }
        plaque(0,0,.066,1.032,.48,[1540,408,504,236]);
      });
      at(2.858*s,.441,0,0,s*pi/2,0,()=>{
        framePanel(0,0,0,2.308,.342,burr,worn);
        framePanel(0,0,.028,2.05,.252,walnut,ebony);
      });
    }
    box(0,1.982,-.078,2.644,2.292,1.046,oak,.103);
    framePanel(0,1.964,.463,2.499,2.198,[0x887769,.08,silk],bronze,.031);
    // Backplate and arbor bearings are visible through the open centres.
    for(const s of sides) {
      rod([s*.779,2.092,.55],[0,2.418,.55],.063,bronze,8);
      rod([s*.779,2.092,.55],[s*.574,2.981,.55],.038,worn,7);
      disc(s*.78,2.091,.543,.122,.078,worn,14);
    }
    disc(0,2.418,.564,.144,.068,worn,16);
    disc(0,2.985,.794,.085,.475,ebony,14);
    // Polished raised cases and inset doors, including a finished return.
    at(0,1.975,-.624,0,pi,0,()=>{
      framePanel(0,0,0,2.406,2.128,walnut,worn,.051);
      framePanel(0,0,.029,2.178,1.914,plum,gild,.016);
      framePanel(0,0,.057,1.947,1.72,damask,bronze,.037);
      for(const q of [-1,0,1]) {
        for(const s of sides) {
          const x=.816*s;
          box(x,.732*q,.105,.146,.052,.071,gild);
          post(x,.732*q,.114,.02,.143,worn,8);
        }
      }
      rod([0,.703,.123],[0,-.334,.123],.03,worn);
      ring(0,-.248,.156,.357,.017,gild,32);
      ring(0,-.248,.152,.224,.014,worn,24);
      face(0,-.248,.162,.198,white,enamel,24);
      for(const s of sides) scroll(s*.246,.341,.121,.212,-s,gild);
      ball(0,.611,.135,.081,gild,9);
    });
    for(const side of sides) {
      // Weight-driven going train. Alternating pale and dark links on the falls.
      const x=side*.925;
      for(const t of sides) {
        rod([x+t*.071,2.930,.677],[x+t*.071,1.488,.677],.0095,brass,5);
        for(let j=0;j<6;j++)post(x+t*.071,1.519+j*.046,.677,.014,.017,pale,5);
      }
      turn(x,1.035,.676,[[0,0],[.081,.034],[.112,.073],[.101,.111],[.101,.419],[.115,.444],[.067,.495],[.031,.519],[0,.535]],brass,18);
      for(const y of [1.146,1.44])post(x,y,.676,.109,.031,pale,12);
      for(const q of sides) {
        const u=1.281*side, z=q*1.215;
        box(u,.944,z,.33,.195,.315,walnut,.041);
        turn(u,1.02,z,[[.165,0],[.165,.075],[.121,.129],[.095,.164],[.118,.244],[.093,1.498],[.115,1.607],[.139,1.739],[.161,1.854]],oak,14);
        for(const y of [1.101,1.254,2.57,2.654,2.869])post(u,y,z,y===1.254||y===2.57 ? .121 : .151,.036,y===2.654?worn:carved,12);
        for(let i=0;i<6;i++) {
          const a=i*pi/3;
          rod([u+sin(a)*.116,1.27,z+cos(a)*.116],[u+sin(a)*.095,2.57,z+cos(a)*.095],.013,carved,5);
        }
        box(u,2.944,z,.349,.163,.327,walnut,.037);
        box(u,3.012,z,.378,.041,.358,heart,.039);
      }
    }
    for(const [y,width,h,d,m] of [[3.057,2.81,.106,2.659,oak],[3.124,2.86,.028,2.706,worn],[3.197,2.798,.133,2.641,walnut],[3.298,2.783,.078,2.55,heart]]) {
      box(0,y,0,width,h,d,m,.096);
    }
    // Pierced spandrels leave the entire path of the bob clear.
    for(const s of sides) at(0,0,s*1.266,0,s<0?pi:0,0,()=>{
      for(let j=-9;j<=9;j++) box(j*.141,3.191,.069,.071,.096,.049,oak);
      for(const q of sides) {
        const arch=[[1.213*q,2.219,0],[1.057*q,2.548,0],[.893*q,2.717,0],[.686*q,2.818,0],[.456*q,2.861,0],[.251*q,2.88,0],[0,3.033,0]];
        cord(arch,.056,oak,7);cord(arch.map(([x,y])=>[x,y,.045]),.013,carved);
        scroll(.984*q,2.846,.022,.164,q,walnut);
        for(let i=0;i<3;i++)leaf(q*1.173,2.6+i*.106,.061,.235,.043,q*(.78-i*.16),carved);
        box(1.157*q,1.82,-.03,.078,1.96,.128,oak);
        rod([1.108*q,.96,.018],[1.108*q,2.527,.018],.012,worn);
      }
    });
    // Hinged, glazed waist door. The rebate and traceried corners sit in
    // front of the moving parts rather than drawing across their path.
    for(const s of sides) {
      box(s*1.094,1.977,1.299,.073,2.02,.064,oak);
      rod([1.054*s,1.057,1.324],[1.054*s,2.58,1.324],.012,carved);
      for(const y of [1.223,2.323]) {
        box(-1.138,y+.096*s,1.34,.072,.057,.027,worn);
        post(-1.154,y+.096*s,1.36,.019,.069,brass,9);
      }
      const pts=[[s*.568,1.014,1.304],[s*.811,1.075,1.304],[s*.958,1.185,1.304],[s*1.064,1.428,1.304]];
      cord(pts,.031,walnut,6);
      for(let i=0;i<3;i++)leaf(s*1.076,1.028,1.329,.218,.04,s*(.33+.419*i),carved);
    }
    box(0,1.015,1.301,2.225,.078,.061,oak);
    box(0,1.054,1.317,2.156,.016,.018,carved);
    ball(1.094,1.831,1.34,.056,worn,12,.094,.013);
    disc(1.094,1.831,1.366,.023,.049,bronze,10);
    ball(1.094,1.831,1.395,.033,gild,10);
    box(0,.912,0,2.766,.124,2.654,oak,.048);
    box(0,.974,0,2.798,.024,2.679,carved,.052);
  }

  // A continuous carved carcase. Stopped pipes at the back, a proscenium
  // for the two jacks on the front and the pinned cylinders at eye height.
  function belfry(s) {
    at(s*towerX,0,0,0,0,0,()=>{
      box(0,.929,0,1.538,.16,2.658,oak,.074);
      box(0,1.013,0,1.544,.042,2.681,carved,.08);
      box(0,2.412,-.207,1.453,2.79,1.069,heart);
      box(.671*s,2.415,0,.174,2.803,2.454,oak);
      box(-.746*s,2.415,-.346,.133,2.803,1.762,oak);
      at(.755*s,2.403,0,0,s*pi/2,0,()=>{
        for(const q of sides) {
          field(q*.561,0,0,1.021,2.603,oak,walnut,.093);
          field(q*.561,0,.056,.783,2.354,burr,heart,.081);
          for(const d of sides)scroll(q*.561,.897*d,.117,.144,d,carved);
        }
      });
      at(0,0,-.769,0,pi,0,()=>{
        framePanel(0,2.359,0,1.296,2.66,ink,walnut,.046);
        for(let i=-3;i<=3;i++) {
          const x=i*.159, top=3.587-.223*Math.abs(i);
          turn(x,1.103,.156,[[.031,0],[.064,.315],[.072,.413],[.072,top-1.103],[0,top-1.103]],i%2?brass:silver,12);
          box(x,1.636,.229,.082,.067,.008,ebonite);
          box(x,1.593,.233,.093,.019,.011,gild);
          post(x,top-.026,.156,.078,.035,gild,10);
        }
        box(0,1.237,.297,1.328,.23,.108,walnut);
        box(0,1.356,.299,1.35,.027,.135,worn);
      });
      framePanel(0,2.876,.349,1.329,1.716,[0xb6a789,.06,silk],oak,.041);
      box(0,1.974,.791,1.409,.103,.955,oak,.042);
      box(0,1.927,.811,1.43,.025,.972,carved,.047);
      box(0,2.032,.786,1.363,.017,.921,heart);
      // Suspension and journals; the bell swings about the visible cross pin.
      const bx=(bellX-towerX)*s;
      box(bx,3.67,.765,.104,.339,.193,oak);
      disc(bx,yoke,.757,.047,.706,bronze,12);
      disc(bx,yoke,1.114,.069,.041,worn,16);
      disc(bx,yoke,1.141,.036,.024,gild,12);
      box(bx,yoke,1.155,.039,.006,.007,ebony);
      for(const q of sides) {
        box(q*.619,1.47,.717,.115,.852,.708,heart);
        // Stop blocks, pivot bearings and the upright rebates of the two lights.
        at(q*.546,1.49,.75,0,-q*pi/2,0,()=>disc(0,0,0,.128,.082,worn,16));
        box(q*.577,1.475,1.173,.094,.887,.095,oak);
        box(q*.53,1.477,1.218,.017,.88,.021,walnut);
        for(const y of [1.106,1.84])box(q*.578,y,1.175,.121,.067,.122,carved,.012);
      }
      box(.124*s,1.282,1.113,.043,.42,.034,bronze);
      box(.124*s,1.111,1.116,.129,.085,.049,worn);
      box(0,1.061,1.154,1.235,.046,.145,walnut);
      box(0,1.888,1.154,1.235,.037,.145,walnut);
      // The foliate moulding runs round the stage, not through the jacks.
      for(let j=-5;j<=5;j++)leaf(j*.106-.044,1.967,1.272,.107,.028,-pi/2+(j%2?.29:-.29),carved);
      box(0,3.813,0,1.521,.183,2.539,oak,.054);
      box(0,3.922,0,1.586,.051,2.642,carved,.065);
      box(0,3.992,0,1.62,.097,2.689,heart,.071);
      for(const q of sides) at(0,0,1.213*q,0,q<0?pi:0,0,()=>{
        const x=q*s*.676;
        box(x,2.385,0,.183,2.702,.173,oak,.025);
        for(const d of [-1,0,1])rod([x+d*.048,1.278,.085],[x+d*.048,3.486,.085],.014,walnut);
        for(const y of [1.16,3.609]) {
          box(x,y,.01,.251,.206,.254,walnut,.032);
          box(x,y+.065,.01,.27,.042,.282,heart,.029);
        }
        for(const d of sides) {
          const path=[[d*.652,3.261,0],[d*.532,3.489,0],[d*.426,3.595,0],[d*.297,3.652,0],[d*.105,3.683,0],[0,3.757,0]];
          cord(path,.061,oak,7);cord(path.map(([x,y])=>[x,y,.052]),.019,carved);
          leaf(.587*d,3.558,.086,.209,.053,d*.664,walnut);
        }
        // The swept shoulders follow the arch of the hood, not a pair of turrets.
        const rake=[[.749,4.037],[.518,4.084],[.269,4.189],[.026,4.377],[-.207,4.659],[-.464,5.025],[-.673,5.244]];
        const rail=[];
        for(let j=0;j<rake.length;j++) {
          const [u,y]=rake[j],xx=u*q*s;
          rail.push([xx,y,-.182]);
          if(!j)continue;
          const [v,h]=rake[j-1],xp=v*q*s;
          const panel=[[xx,4.014,-.218],[xp,4.014,-.218],[xp,h,-.218],[xx,y,-.218]];
          if(q*s<0)panel.reverse();
          quad(...panel,oak);
          const cap=[[xp,h,-.218],[xx,y,-.218],[xx,y,-1.215],[xp,h,-1.215]];
          if(q*s>0)cap.reverse();
          quad(...cap,walnut);
        }
        cord(rail,.074,walnut,8);
        cord(rail.map(([x,y,z])=>[x,y-.066,z+.042]),.021,heart);
        scroll(-.264*q*s,4.279,-.142,.22,-s*q,carved);
        for(let j=0;j<4;j++)leaf(-.53*q*s,4.403+.109*j,-.119,.254,.057,-.533*q*s,walnut);
      });
    });
  }

  function bell(s) {
    return bake(parent,'Chiming bell',s*bellX,yoke,bellZ,()=>{
      box(0,-.031,0,.259,.112,.132,burr,.021);
      post(0,-.074,0,.064,.152,brass,12);
      at(0,bellY-yoke,0,0,0,0,()=>{
        turn(0,0,0,[[.37,.032],[.391,0],[.402,.038],[.384,.077],[.344,.106],[.293,.176],[.241,.338],[.233,.424],[.193,.495],[.127,.532],[.104,.567],[0,.567]],brass,32);
        turn(0,0,0,[[0,.394],[.238,.291],[.371,.027]],ebony,32);
        for(const [h,r] of [[.033,.409],[.093,.367],[.373,.249],[.421,.24]])
          turn(0,h,0,[[r-.019,-.018],[r,-.0075],[r,.0075],[r-.015,.015]],pale,32);
        post(0,.151,0,.019,.481,bronze,8);
        ball(0,-.075,0,.069,gild,10);
        for(let j=0;j<12;j++) at(0,0,0,0,tau*j/12,0,()=>{
          cord([[-.064,.332,.235],[0,.282,.264],[.064,.332,.235]],.0085,worn,5);
          ball(0,.25,.27,.019,pale,6,.033,.013);
        });
      },.748);
    });
  }
  function tuneBarrel(s) {
    return bake(parent,'Pinned music barrel',s*towerX,1.49,.75,()=>{
      at(0,0,0,0,0,-pi/2,()=>{
        post(0,0,0,.057,1.224,bronze,12);
        post(0,0,0,.303,.922,walnut,32);
        for(const q of sides) {
          post(0,.452*q,0,.326,.059,brass,28);
          post(0,.487*q,0,.301,.022,bronze,24);
          post(0,.347*q,0,.308,.013,pale,24);
        }
        // Four lifting studs per cylinder; shorter pins pick out the tune.
        for(let j=0;j<4;j++) at(0,0,0,0,j*pi/2,0,()=>{
          box(0,.391*s,.336,.054,.054,.082,gild);
          for(let i=0;i<3;i++) at(0,0,0,0,i*.41,0,()=>{
            for(const k of [0,3,5])box(0,((j*4+i*3+k)%9-4)*.072,.316,.031,.037,.048,pale);
          });
        });
      });
    });
  }

  function hood() {
    box(0,3.942,0,3.046,1.26,1.732,oak);
    disc(0,height,0,1.609,1.761,oak,72);
    for(const s of sides) {
      at(s*1.523,3.996,0,0,s*pi/2,0,()=>{
        framePanel(0,0,0,1.558,1.143,walnut,bronze,.04);
        framePanel(0,0,.034,1.322,.972,damask,worn,.021);
        plaque(0,0,.079,.874,.416,[1540,408,504,236]);
      });
      at(0,height,0,0,s<0?pi:0,0,()=>{
        ring(0,0,.884,1.556,.068,oak,72,.096);
        disc(0,0,.901,1.508,.117,walnut,68);
        ring(0,0,.95,1.461,.086,heart,72,.082);
        ring(0,0,.989,1.388,.024,carved,72,.046);
        ring(0,0,1.012,1.339,.024,gild,72,.038);
        disc(0,0,.983,1.322,.084,ebony,64);
        face(0,0,dialZ,1.311,white,dial,72);
        ring(0,0,dialZ,.714,.017,gild,56,.028);
        for(let i=0;i<56;i++) at(0,0,1.025,0,0,i*tau/56,()=>{
          leaf(-.084,1.462,0,.178,.051,-pi/2+(i%2?.21:-.21),i%2?walnut:carved);
        });
        for(const q of sides) {
          scroll(1.257*q,-1.067,1.004,.19,q,walnut);
          box(1.494*q,-.644,.891,.172,1.176,.197,oak,.022);
          for(let j=0;j<4;j++)leaf(q*1.453,-.741-j*.159,1.032,.213,.059,q*.88,carved);
          for(const y of [-1.141,-.113]) box(1.496*q,y,.903,.207,.078,.228,walnut,.023);
        }
      });
    }
    // Crown. An inclined armillary, rather than a solid painted globe.
    turn(0,6.002,0,[[.398,0],[.346,.094],[.244,.135],[.161,.226],[.218,.269],[0,.269]],walnut,28);
    post(0,6.263,0,.234,.043,gild,24);
    ring(0,6.72,0,.473,.029,worn,44,.046);
    rod([-.18,6.294,0],[.18,7.146,0],.021,pale);
    ball(0,6.72,0,.19,blue,16);
    for(const s of sides) {
      scroll(.52*s,6.222,0,.21,-s,carved);
      rod([.454*s,6.025,0],[.916*s,5.736,0],.049,oak);
      for(const q of sides) for(let j=0;j<4;j++)
        leaf(.133*s,6.153,.092*q,.32+j*.041,.06,-s*(.46+.27*j),walnut);
    }
    finial(0,7.173,0,.067);
  }
  bake(parent,'Musikwerk · walnut and ormolu',0,0,0,()=>{
    cabinet();belfry(-1);belfry(1);hood();
  });
  shadow(parent,[[0,.011,0,6.404,3.694,.65,.512],...sides.map(s=>[s*2.415,stage+.002,.729,.608,.531,.66,.211])]);
  // Three panes, one draw. A very faint reflection of skylights and roof
  // bars travels over the works without a scene texture or a second pass.
  const glazing=bake(parent,'Bevelled glass',0,0,0,()=>{
    for(const [x,y,z,a,b] of [[0,1.997,1.278,1.103,1.018],[-towerX,1.482,1.193,.56,.409],[towerX,1.482,1.193,.56,.409]]) {
      quad([x-a,y-b,z],[x+a,y-b,z],[x+a,y+b,z],[x-a,y+b,z],white,[0,0,2048,1024]);
    }
  });
  glazing.castShadow=glazing.receiveShadow=false;
  glazing.material=new T.MeshBasicMaterial({color:0xd3ebfc,transparent:true,depthWrite:false});
  glazing.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 glance; varying vec2 border;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      glance = reflect((modelMatrix * vec4(position,1.)).xyz-cameraPosition,mat3(modelMatrix)*normal);
      border = uv;`);
    shader.fragmentShader='varying vec3 glance; varying vec2 border;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 r = normalize(glance);
      float roof = smoothstep(-.12,.36,r.y);
      float bar = smoothstep(.96,.998,abs(sin(r.x*19. + r.y*6.)));
      vec2 edge = min(border,1.-border);
      diffuseColor.a = .026 + .055*roof + .07*bar*roof + .19*pow(1.-abs(r.z),3.)
          + .12*(1.-smoothstep(.003,.011,min(edge.x,edge.y)));`);
  };
  const armillary=bake(group(parent,0,6.72,0),'Great circles',0,0,0,()=>{
    for(const a of [0,pi/2]) at(0,0,0,0,a,0,()=>ring(0,0,0,.402,.014,gild,36));
    at(0,0,0,pi/2,0,0,()=>{
      ring(0,0,0,.41,.013,pale,36,.036);
      for(const s of sides)ring(0,0,.213*s,.332,.012,brass,28);
    });
    at(0,0,0,1.135,0,0,()=>{
      ring(0,0,0,.424,.017,gild,36,.023);
      ball(0,.424,0,.062,pale,9);
    });
  });
  armillary.parent.rotation.z=-.4;

  // Pitch radii are in the ratio 24:16:16. The pinions turn the other way
  // at 3:2, with their gaps registered to the teeth on the driving wheel.
  const gears=[];
  const pitch=.0213, theta=.394;
  function gear(n,x,y,phase,colour) {
    const r=n*pitch;
    const obj=bake(parent,`${n} teeth`,x,y,.852,()=>{
      disc(0,0,-.171,.053,.372,steel,10);
      ring(0,0,0,r-.064,.027,colour,n*2,.038);
      ring(0,0,.036,r-.075,.006,gild,n*2,.008);
      for(let j=0;j<n;j++) at(0,0,0,0,0,j*tau/n,()=>{
        box(r-.011,0,0,.081,.045,.054,colour);
        if(j%4===0) {
          const q=r-.077;
          box(q/2,0,0,q,.039,.037,colour);
          box(q/2,0,.024,q,.008,.011,gild);
          disc(q-.017,0,.036,.017,.018,steel,8);
        }
      });
      disc(0,0,0,.112,.123,brass,16);
      disc(0,0,.076,.076,.035,ebony,14);
      disc(0,0,.106,.045,.039,pale,12);
      box(0,0,.127,.047,.008,.004,ebony);
    });
    gears.push({obj,phase,ratio:n===24?1:-1.5});
  }
  gear(24,0,2.418,0,brass);
  for(const s of sides) {
    const angle=s>0?-theta:pi+theta;
    gear(16,pitch*40*cos(angle),2.418+pitch*40*sin(angle),angle*2.5+pi/16,worn);
  }
  const pendulum=bake(parent,'Gridiron pendulum',0,2.991,1.055,()=>{
    // Five broad and two fine rods, after the description in Switzerland 9.
    for(let j=-3;j<=3;j++) rod([j*.03,0,0],[j*.03,-1.628,0],Math.abs(j)===3 ? .0075 : .013,j%2?steel:gild);
    for(const y of [-.141,-.951,-1.158])box(0,y,0,.207,.043,.059,brass);
    disc(0,0,0,.109,.116,brass,16);
    disc(0,-1.63,.019,.316,.083,worn,36);
    ring(0,-1.63,.079,.284,.045,pale,36,.059);
    ball(0,-1.63,.074,.257,gild,18,.257,.11);
    face(0,-1.63,.191,.114,white,enamel,20);
    post(0,-1.946,0,.035,.071,brass,12);
    post(0,-1.977,0,.06,.029,gild,12);
  });
  // Carved hour-jacks. The shoulder spindle carries the whole bent arm;
  // the painted doublet rocks about the ankles as the load comes off it.
  function jack(s) {
    const body=group(parent,2.439*s,stage,.721);
    const coat=s<0?[0xc53527,.21]:[0x23778a,.24],hose=s<0?crimson:ink;
    const flesh=[0xffb577,.16], hair=[0x532a1b,.15];
    bake(body,'Carved quarter-jack',0,0,0,()=>{
      for(const q of sides) {
        const x=q*.077;
        ball(x-.039*s,.039,.012,.114,ebony,10,.046,.066);
        rod([x,.051,0],[x*.821,.314,.008],.041,cream,8);
        post(x,.099,0,.052,.039,ebony,9);
        post(x*.88,.244,.005,.051,.024,gild,9);
        ball(x*.85,.364,0,.105,hose,10,.139,.127);
        for(const a of [-.59,.08,.75])cord([[x*.85,.267,.066],[x*.85+sin(a)*.105,.36,.129*cos(a)],[x*.85,.454,.067]],.014,coat,5);
      }
      turn(0,.417,0,[[.158,0],[.122,.101],[.156,.239],[.131,.305],[.069,.345]],coat,13);
      post(0,.502,0,.136,.052,ebony,12);
      box(-s*.065,.502,.116,.077,.045,.023,gild);
      for(let j=0;j<4;j++)ball(-.067*s,.565+j*.045,.121,.016,pale,7);
      rod([.094*s,.673,-.059],[.158*s,.531,-.098],.058,hose,8);
      rod([.158*s,.531,-.098],[.099*s,.43,.032],.042,coat,7);
      ball(.11*s,.439,.049,.051,flesh,9);
      turn(0,.723,0,[[.095,0],[.176,.035],[.159,.066],[.086,.048]],cream,15);
      for(let j=0;j<8;j++)ball(.154*cos(j*pi/7),.771,.151*sin(j*pi/7),.032,cream,7,.029,.035);
      at(0,.881,0,0,-s*.984,0,()=>{
        ball(0,0,-.019,.139,hair,14,.149,.13);
        ball(0,-.008,.048,.111,flesh,14,.137,.107);
        ball(0,-.017,.145,.024,flesh,9,.032,.037);
        for(const q of sides) {
          ball(.045*q,.01,.146,.011,ebonite,7,.014,.009);
          rod([q*.024,.038,.148],[q*.065,.036,.134],.007,hair);
          for(let j=0;j<3;j++)ball(.101*q,-.054+.046*j,.006,.04,hair,8);
        }
        rod([-.028,-.069,.135],[.026,-.069,.135],.007,crimson);
        ball(0,.124,-.037,.169,coat,14,.074,.155);
        post(0,.089,0,.147,.034,worn,14);
        ball(.119*s,.112,.098,.035,gild,9);
        for(const q of sides)leaf(.126*s,.116,.067,.249,.051,-s*(.223+.169*q),cream);
      });
    });
    const arm=bake(body,s<0?'Bass hammer':'Treble hammer',0,.69,.173,()=>{
      ball(0,0,0,.103,coat,12,.113,.092);
      disc(0,0,.075,.051,.037,gild,12);
      disc(0,0,.098,.023,.012,ebony,10);
      rod([0,0,0],[-s*.114,-.07,.038],.062,hose,8);
      rod([-s*.116,-.07,.038],[-s*.239,.013,.074],.048,coat,8);
      rod([-s*.193,-.018,.062],[-s*.221,.002,.068],.053,pale,9);
      ball(-s*.244,.013,.079,.054,flesh,10);
      // The poll meets the underside of the sound bow, clear of the face.
      rod([-.16*s,-.083,.056],[-.411*s,.205,.145],.022,walnut,7);
      rod([-.296*s,.073,.099],[-.411*s,.205,.145],.024,gild,7);
      ball(-.411*s,.205,.145,.098,brass,14,.094,.096);
      disc(-.411*s,.205,.218,.062,.028,pale,14);
      disc(-.411*s,.205,.236,.034,.014,worn,12);
    });
    const follower=bake(parent,'Lifting pallet',s*(towerX+.124),1.49,1.146,()=>{
      disc(0,0,0,.051,.052,bronze,10);
      disc(0,0,.028,.031,.019,gild,10);
      box(s*.267,0,-.039,.092,.045,.102,gild);
      rod([s*.279,0,0],[-s*.329,0,0],.02,worn,7);
      ball(-s*.317,0,0,.034,gild,9);
    });
    const wire=bake(parent,'Pull wire',0,1.49,1.149,()=>{
      rod([0,0,0],[0,.617,0],.011,brass,6);
      disc(0,0,.018,.024,.014,pale,9);
    });
    return {body,arm,follower,wire,bell:bell(s),barrel:tuneBarrel(s)};
  }
  const jacks=sides.map(jack);
  const sky=bake(parent,'Moving star chart',0,height,dialZ+.008,()=>{
    face(0,0,0,.691,white,heaven,64);
    ring(0,0,.009,.519,.0065,gild,52,.0065);
    for(let j=0;j<3;j++) {
      const a=tau*j/3+.304,r=j===0 ? .519 : j===1 ? .322 : .609;
      const x=cos(a)*r,y=sin(a)*r;
      ball(x,y,.046,j===0 ? .078 : .049,j===1?brass:silver,12);
      if(j===0)at(x,y,.046,1.172,0,-.57,()=>ring(0,0,0,.114,.011,gild,20));
    }
  });
  function hand(hub,name,length,d,z) {
    return bake(hub,name,0,0,z,()=>{
      const eye=length*.645;
      box(0,eye*.45,0,d,eye*.81,.023,black);
      box(0,eye*.449,.014,d*.496,eye*.81,.008,pale);
      ring(0,eye,0,d*1.18,d*.315,black,20,.017);
      ring(0,eye,.019,d*1.17,.011,pale,18,.006);
      for(const q of sides) {
        const pts=[[0,eye+d*.85,.002],[q*d*.82,length*.821,0],[0,length,0],[0,length*.81,.022]];
        if(q<0)pts.reverse();
        quad(...pts,black);
        rod([0,eye+d*.9,.015],[q*d*.72,length*.822,.011],.007,brass,4);
      }
      box(0,-.118,0,d*.827,.266,.019,black);
      disc(0,-.208,0,d*.876,.036,black,12);
      disc(0,-.208,.021,d*.52,.011,gild,12);
    });
  }
  const faces=sides.map(s=>{
    const hub=group(parent,0,height,0,s<0?pi:0);
    const hour=hand(hub,'Hours',.87,.077,dialZ+.158);
    const minute=hand(hub,'Minutes',1.111,.053,dialZ+.209);
    const second=bake(hub,'Seconds',0,0,dialZ+.273,()=>{
      disc(0,0,-.148,.068,.311,brass,16);
      box(0,.428,0,.017,1.521,.018,scarlet);
      ring(0,-.354,.002,.057,.018,scarlet,16);
      disc(0,0,0,.103,.047,worn,20);disc(0,0,.034,.078,.038,pale,18);
      ball(0,0,.047,.046,blue,12);
    });
    return {hour,minute,second};
  });
  return (time,age,reduced)=>{
    const drive=reduced?0:tau*smooth(age/7.83), run=reduced?0:time;
    const t=36540+time;
    for(const {hour,minute,second} of faces) {
      hour.rotation.z=-tau*t/43200;
      minute.rotation.z=-tau*t/3600;
      second.rotation.z=-tau*(Math.floor(t)+smooth(t%1*6))/60;
    }
    sky.rotation.z=run*.089+drive;
    armillary.rotation.y=-run*.272-2*drive;
    for(const {obj,phase,ratio} of gears) obj.rotation.z=phase+ratio*(run*.286+drive);
    pendulum.rotation.z=(.19+.184*smooth(age/.49)*(1-smooth((age-7.48)/.52)))*sin(pi*run);
    for(let i=0;i<2;i++) {
      // A quarter turn per blow, alternating at .5, 1.5 ... 7.5 s. A stud
      // lifts the pallet, cocking the arm; release strikes the bell from below.
      const s=sides[i],{arm,body,bell,barrel,follower,wire}=jacks[i];
      const d=age-.5-i, beat=Math.floor((d+.5)/2), near=d-2*beat;
      const active=beat>=0&&beat<4;
      const lift=active?smooth((near+.5)/.289)*(1-smooth((near+.203)/.203)):0;
      const hit=active?smooth((near+.203)/.203)*(1-smooth(near/.212)):0;
      const settle=(1-smooth((near-1.13)/.37))*(1-smooth((age-7.74)/.26));
      const swing=active && near>0 ? sin(near*10.3)*Math.exp(-2.16*near)*settle : 0;
      arm.rotation.z=s*(.648+(reduced?-.095*hit:-.648*hit+.76*lift+.292*swing));
      body.rotation.z=reduced?0:-s*(.096*lift+.046*swing);
      bell.rotation.z=reduced?0:-s*.46*swing;
      const pull=reduced?0:.517*lift;
      follower.rotation.z=s*pull;
      wire.position.x=s*(towerX+.124-.317*cos(pull));
      wire.position.y=1.49-.317*sin(pull);
      wire.scale.y=(1.976-wire.position.y)/.617;
      barrel.rotation.x=.166-(reduced?0:pi/2*Math.min(4,beat+smooth((near+.5)/.784)));
    }
  };
}

export function wonders(root,ctx,hall) {
  const w=workshop(ctx);
  const stereo=optician(w.group(root,25,0,-6.15),w);
  const clock=horologist(w.group(root,48,0,6.3,pi),w);
  hall.box(25,-6.15,5.94,3.24);
  hall.box(48,6.3,5.946,3.218);
  return {update(state){
    const demo=state.demo;
    stereo(state.time,demo?.id==='stereo'?demo.age:0,state.reduced);
    clock(state.time,demo?.id==='clock'?demo.age:0,state.reduced);
  }};
}
