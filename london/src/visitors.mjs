// A shilling day at the Exhibition. Local +Z is the front of the sitter.
// Original portraits, tailoring and pocket guide: tools/visitorsPaint.py.
// One indexed surface per cut and distance; the people wearing it share
// neither a pose nor a palette. Metres throughout, except for the face study.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';
const {abs,sin,cos,atan2,hypot,sqrt,PI,min,max,exp,floor}=Math, TAU=2*PI;
const sat=x=>max(0,min(1,x)),lerp=(x,y,a)=>x+(y-x)*a;
function smooth(a,b,x){const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4;
const H=.93,K=.502,A=.074,S=1.387,E=1.097,F=.838;
const rest=[new V(0,H,0),new V(0,1.275,0),new V(0,1.508,.013)];
for(const s of [1,-1])for(const [x,y] of [[.095,H],[.095,K],[.095,A],[.2,S],[.2,E],[.2,F]])rest.push(new V(s*x,y,0));
rest.push(new V()); // 15: the free edge of a skirt
const WHITE=0,COAT=1,VEST=2,LEGS=3,HAIR=4,FACE=5,SKIN=6,HAT=7,TIE=8,LINEN=9,GILT=10,BOOT=11,GLOVE=12,INK=13,EDGE=14;
const clothes=p=>[0,1,smooth(.962,1.284,p[1])];
const plain=-1; // the white reserve above the woodcut in cell 8
const gown=kind=>(kind>=4&&kind<=6)||kind===8||kind===11;
const workman=kind=>kind===3||kind===7||kind===10;

// Cut an indexed strip on the dress stand. Only two joints ever influence a
// point. A seam in the print must not become a seam in the lighting.
function tailor(kind,level){
  const xyz=[],uv=[],dye=[],stitch=[],indices=[],seams=[];
  const hero=kind===0,close=level<2,far=level===3,dress=gown(kind);
  const cap=kind===3||kind===7,guide=kind===1||kind===4,shawl=kind===6;
  const smock=kind===10,wrap=kind===11,work=workman(kind);
  const count=(a,b,c,d)=>hero?a:close?b:far?d:c;
  const n=count(28,18,12,7),ns=count(14,10,7,5);
  const fabric=kind===3||kind===5?7:kind===4?6:4;
  function point(p,colour,bone,shade,tile,u,v){
    xyz.push(...p);
    if(typeof bone==='function')bone=bone(p);
    if(typeof bone==='number')stitch.push(bone,bone,0,colour);else stitch.push(...bone,colour);
    dye.push(shade,shade,shade);
    if(tile===plain){tile=8;u=.13;v=.88}
    uv.push((tile%3+.016+sat(u)*.968)/3,1-(floor(tile/3)+.016+(1-sat(v))*.968)/3);
  }
  function patch(nx,ny,closed,fn){
    const start=xyz.length/3;
    for(let j=0;j<=ny;j++){
      if(closed)seams.push([start+j*(nx+1),start+j*(nx+1)+nx]);
      for(let i=0;i<=nx;i++){
        const k=xyz.length/3;
        fn(i/nx,j/ny,i,j);
        if(i*j)indices.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1);
      }
    }
  }
  // [height, half-width, half-depth, centre depth, local light, centre x]
  function cut(c,b,num,path,tile=plain,shape=null,angle=PI){
    patch(num,path.length-1,angle===PI,(u,v,i,j)=>{
      const [y,rx,rz=rx,z=0,k=1,x=0]=path[j],a=angle*(2*u-1);
      const p=[x+sin(a)*rx,y,z+cos(a)*rz];
      const q=shape?.(p,a,v,j)??1;
      point(p,c,b,k*q,tile,u,v);
    });
  }
  function bead(c,b,x,y,z,w,h,d,num=ns,rows=4,k=1,tile=plain,slant=0){
    patch(num,rows,true,(u,v)=>{
      const a=(u-.5)*TAU,t=PI*(v-.5),r=cos(t);
      point([x+w*r*sin(a)+slant*sin(t),y+h*sin(t),z+d*r*cos(a)],c,b,k*(.79+.26*v),tile,u,v);
    });
  }
  function panel(c,b,vs,k=1,tile=plain){
    const first=xyz.length/3;
    for(const [i,p] of vs.entries()){
      point(p,c,b,k*(i<2?.87:1),tile,i===1||i===2?1:0,i>1?1:0);
      if(i>=2)indices.push(first,first+i-1,first+i);
    }
  }
  function piping(c,b,pts,r,k=1,num=4){
    const axis=new V(),w=new V(),h=new V(),side=new V(0,0,1),o=new V(),q=new V();
    patch(num,pts.length-1,true,(u,v,i,j)=>{
      if(!i){
        axis.fromArray(pts[min(j+1,pts.length-1)]).sub(o.fromArray(pts[max(0,j-1)])).normalize();
        if(abs(axis.z)>.93)side.set(0,1,0);
        w.crossVectors(side,axis).normalize();h.crossVectors(axis,w);o.fromArray(pts[j]);
      }
      q.copy(o).addScaledVector(w,r*cos(u*TAU)).addScaledVector(h,r*sin(u*TAU));
      point([q.x,q.y,q.z],c,b,k,plain,0,0);
    });
  }
  function rosette(c,b,x,y,z,r){
    for(let j=0;j<6;j++){
      const a=j*PI/3;
      bead(c,b,x+r*cos(a)*.59,y+r*sin(a)*.59,z,r*.49,r*.5,r*.39,5,3,.9+.16*cos(3*a));
    }
    bead(GILT,b,x,y,z+r*.37,r*.37,r*.37,r*.28,6,3);
  }
  function bow(c,b,x,y,z,r){
    for(const s of [-1,1]){
      bead(c,b,x+s*r*.64,y+.14*r,z,r*.68,r*.48,r*.32,ns,4,1,4,s*r*.23);
      panel(c,b,[[x+s*r*.59,y-r*1.46,z],[x+s*r*1.08,y-r*1.68,z+.003],[x+s*r*.4,y,z],[x,y,z+.004]],1.12,4);
    }
    bead(c,b,x,y,z+.012,r*.38,r*.39,r*.36,ns,4,1.28);
  }

  // The skull section is cut more closely at the chin than at the temples.
  // Relief measured on the same unrolled arc as the painted eyelids and lips.
  const head=close?[[0,18,26,45],[5,31,39,37],[14,44,53,27],[23,53,61,20],[32,58,66,16],[39,61,70,14],[46,64,73,12],[53,66,75,10],[61,68,79,7],[68,69,81,5],[73,70,82,4],[78,71,83,3],[86,73,86,0],[95,75,88,-2],[103,76,89,-3],[108,76,89,-3],[112,76,89,-3],[116,76,89,-3],[121,77,89,-3],[128,78,91,-3],[137,78,92,-3],[148,79,92,-4],[166,78,90,-5],[193,70,81,-6],[217,51,58,-7],[234,10,14,-8]]:
    far?[[0,49,59,23],[101,87,99,0],[192,85,89,0]]:[[0,31,43,34],[26,55,68,13],[73,72,91,1],[116,78,91,0],[165,82,94,-6],[226,52,58,-11]];
  const g=(x,y,w,h)=>exp(-((x/w)**2+(y/h)**2));
  const whiskers=hero||kind===2||kind===3||smock;
  patch(count(58,32,16,7),head.length-1,true,(u,v,i,j)=>{
    const [y,rx,rz,z]=head[j],t=(2*u-1),a=t*(1.35+(PI-1.35)*t*t),x=a*82,r=abs(x);
    let d=0;
    if(r<119&&!far){
      d=7.4*g(r-37,y-88,22,15)+4.8*g(r-32,y-128,27,9)-6.7*g(r-32,y-112,25,11)+3*g(r-33,y-111,13,5);
      d+=4.6*g(x,y-46,24,9)+5.1*g(x,y-17,21,10)-2.7*g(r-23,y-50,7,7);
      d+=11*g(x,y-96,9.5,27)+15.4*g(x,y-77,10,10.8)+8*g(r-10,y-72,6,5.6)-2*g(x,y-65,12,4);
    }
    const p=[sin(a)*rx*(dress?.00104:.001),1.48+y*.001, .019+(cos(a)*rz+z+d)*.001];
    p[1]+=.029*smooth(51,155,r)*(1-v);
    point(p,far?SKIN:FACE,2,1-.32*smooth(130,185,y),far?plain:dress?1:whiskers?0:2,.5+x/270,y/240);
  });
  cut(SKIN,[1,2,.34],ns,[[1.384,.066,.068,0,.49],[1.46,.053,.054,0,.63],[1.558,.056,.055,.005,.42]]);
  if(!far){
    cut(HAIR,2,n,[[1.509,.048,.034,-.044,.43],[1.544,.072,.054,-.038,.75],[1.594,.085,.076,-.027],[1.651,.089,.094,-.01],[1.708,.068,.074,-.008],[1.727,.009,.01]],3,(p,a)=>{
      p[1]+=.079*smooth(-.12,.96,cos(a))*smooth(1.666,1.534,p[1]);return 1+.1*sin(14*a);
    });
    for(const s of [-1,1]){
      bead(SKIN,2,s*.076,1.566,.013,.014,.031,.017,ns,5,.84,plain,s*.004);
      if(close){
        bead(SKIN,2,s*.088,1.568,.014,.004,.021,.012,9,5,.43,plain,s*.003);
        bead(SKIN,2,s*.087,1.553,.024,.006,.009,.007,7,4,.84);
        piping(SKIN,2,[[s*.089,1.552,.01],[s*.092,1.567,.009],[s*.094,1.58,.013],[s*.093,1.582,.022],[s*.091,1.575,.023]],.0028,1.05);
      }
      if(kind===1&&close){
        const rim=[];
        for(let j=0;j<=18;j++){
          const t=j*TAU/18,x=.032+.022*cos(t);
          rim.push([s*x,1.588+.017*sin(t),.118-.22*x]);
        }
        piping(GILT,2,rim,.0016,.91);
        piping(GILT,2,[[s*.01,1.589,.116],[0,1.593,.118]],.0017);
        piping(BOOT,2,[[s*.054,1.588,.106],[s*.074,1.59,.081],[s*.086,1.591,.018]],.002);
      }
      if(dress){
        bead(HAIR,2,s*.072,1.591,.046,.024,.07,.036,ns,5,1,3,s*.004);
        bead(HAIR,2,s*.039,1.659,.085,.043,.026,.02,ns,5,.94,3,-s*.022);
        if(close)bead(HAIR,2,s*.058,1.641,.082,.024,.022,.021,ns,5,1.11,3,-s*.019);
        if(close&&!wrap){
          for(let i=0;i<4;i++)bead(HAIR,2,s*(.074+.004*sin(i)),1.616-i*.026,.064,.019,.021,.019,7,4,1.18,3,s*.006);
          bead(GILT,2,s*.079,1.512,.056,.006,.012,.006,7,4);
        }
      }else{
        bead(HAIR,2,s*.076,1.621,.038,.018,.042,.038,ns,4,1,3,s*.006);
        bead(HAIR,2,s*.071,1.584,.058,.009,.041,.011,ns,3,.84,3,s*.006);
        if(kind===2)bead(HAIR,2,s*.056,1.549,.063,.014,.04,.019,ns,4,1,3,s*.012);
        if(close){
          for(let i=0;i<(hero?7:3);i++){
            const a=.86+.31*i;
            bead(HAIR,2,s*.078*sin(a),1.622-.024*i/5,.085*cos(a),.017,.027+.014*i/5,.023,8,4,.94+.18*cos(3*i),3,s*.009);
          }
        }
      }
    }
    if(close&&!dress){
      // Parted waves below the brim, graduating to shorter curls at the nape.
      for(let i=-4;i<=4;i++){
        const x=i*.014;bead(HAIR,2,x,1.643-.004*cos(51*x+1.8),.098-6.2*x*x,.016,.008,.01,9,4,1.06,3,-.009);
        bead(HAIR,2,x,1.55+.012*abs(i)/4,-.085+5.4*x*x,.016,.027,.015,8,4,1.05,3,.007);
      }
    }
  }

  if(wrap){
    // Plain gathered linen, a low crown and a small goffered edge. Leave
    // the curls beside the cheek visible rather than framing them in silk.
    bead(HAT,2,0,1.633,-.042,.106,.107,.111,n,far?3:5,.96,4);
    patch(far?9:close?36:18,far?2:4,false,(u,v)=>{
      const a=(u-.5)*4.49,r=.101+.009*v+.006*cos(17*a)*v;
      point([sin(a)*r,1.604+cos(a)*(r+.035),-.084+v*(.143+.046*cos(a))],HAT,2,.87+.13*cos(17*a),4,u,v);
    });
    if(!far){
      cut(HAT,2,n,[[1.467,.102,.067,-.083],[1.54,.084,.053,-.086],[1.58,.095,.069,-.068]],4,(p,a)=>{p[1]+=.006*sin(11*a);return 1+.19*cos(11*a)});
      if(close)bow(TIE,2,0,1.542,-.142,.039);
    }
  }else if(dress){
    // Gathered bonnet with a forward-flared, lined horseshoe brim, tied at
    // the chin. This is the low, deep 1850s form, not a late bustle hat.
    const bonnet=kind===6?COAT:HAT;
    bead(bonnet,2,0,1.626,-.063,.113,.125,.106,n,far?3:6,.94,4);
    patch(count(26,30,15,8),close?5:2,false,(u,v)=>{
      const a=(u-.5)*4.61,r=.103+.026*v+.005*cos(a*14)*v;
      const y=1.603+cos(a)*(r+.038),z=-.092+v*(.191+.039*cos(a));
      point([sin(a)*r,y,z],bonnet,2,(.76+.19*v)*(1+.16*cos(14*a)),4,u,v);
    });
    if(!far){
      const brim=[];
      for(let j=0;j<=26;j++){const a=(j/26-.5)*4.61,r=.129+.005*cos(14*a);brim.push([r*sin(a),1.603+cos(a)*(r+.038),.099+.039*cos(a)])}
      piping(LINEN,2,brim,.008,1.12,close?5:3);
      for(const s of [-1,1]){
        panel(TIE,2,[[s*.006,1.442,.106],[s*.044,1.452,.083],[s*.119,1.55,.083],[s*.098,1.584,.069]],1.12,4);
        panel(TIE,2,[[s*.065,1.405,-.143],[s*.106,1.429,-.126],[s*.092,1.622,-.097],[s*.051,1.59,-.151]],.95,4);
        if(close){rosette(TIE,2,s*.12,1.627,.098,.035);rosette(LINEN,2,s*.108,1.665,.111,.018)}
      }
      if(close){bow(TIE,2,0,1.454,.103,.039);bow(TIE,2,0,1.564,-.148,.057)}
    }
  }else if(smock){
    cut(HAT,2,n,[[1.638,.087,.092],[1.63,.193,.201],[1.642,.195,.204],[1.657,.112,.123],[1.74,.096,.113],[1.749,.003,.003]],7,(p,a,v)=>{
      p[1]+=.022*(sin(a)**2-.44*cos(a))*(1-v);return .98+.08*cos(12*a);
    });
    if(!far)cut(BOOT,2,n,[[1.658,.114,.125],[1.68,.11,.123]],4);
  }else if(kind===9){
    cut(HAT,2,n,[[1.642,.095,.102],[1.648,.163,.177],[1.656,.174,.183],[1.664,.106,.117],[1.732,.102,.115],[1.757,.089,.099],[1.76,.002,.002]],7,(p,a,v)=>{p[1]+=.018*sin(a)**2*(1-v);return 1});
    if(!far)cut(TIE,2,n,[[1.66,.109,.12],[1.685,.109,.119]],4);
  }else if(cap){
    // Two cloth cuts: a full, side-falling crown and a smaller round cap.
    if(kind===3){
      cut(HAT,2,n,[[1.644,.096,.105],[1.671,.134,.139,.006],[1.71,.128,.132,.003],[1.728,.082,.092],[1.735,.001,.001]],4,(p,a,v)=>{
        p[0]+=.023*v;p[1]-=.019*sin(a)*sin(PI*v);return 1+.14*cos(8*a);
      });
      if(close)bead(HAT,2,.023,1.734,0,.011,.006,.011,8,3,1.35);
    }else bead(HAT,2,0,1.68,-.009,.111,.061,.117,n,far?3:5,.98,4,-.006);
    cut(BOOT,2,n,[[1.632,.094,.102,.006],[1.66,.102,.108,.005]]);
    bead(BOOT,2,0,1.631,.107,.093,.009,.069,ns,3,.89);
  }else{
    const top=hero?1.813:kind===1?1.792:1.835,b=1.661;
    const brim=(p,a)=>{p[1]+=.019*sin(a)**2-.006*cos(a);return 1};
    cut(HAT,2,n,far?[[b-.01,.146,.164],[b,.14,.154],[b+.002,.101,.108],[top,.103,.111],[top,.001,.001]]:
      [[b-.013,.079,.093,0,.39],[b-.012,.138,.155,0,.5],[b-.009,.144,.16],[b-.002,.142,.158,0,1.63],[b,.131,.146],[b,.091,.099]],4,brim);
    if(!far){
      cut(HAT,2,n,[[b-.012,.096,.11,0,.5],[b+.034,.096,.108],[top-.044,.093,.104],[top-.009,.102,.112,0,1.18],[top-.002,.101,.111,0,1.32],[top,.094,.103],[top-.004,.001,.001]],4);
      cut(hero?TIE:EDGE,2,n,[[b+.012,.099,.111,0,.45],[b+.016,.101,.112],[b+.044,.098,.11],[b+.047,.096,.109,0,1.34]],4);
      if(close){
        panel(hero?TIE:EDGE,2,[[-.099,b+.012,-.04],[-.102,b+.019,.047],[-.101,b+.045,.049],[-.1,b+.047,-.04]],1.27,4);
        bead(hero?GILT:EDGE,2,-.105,b+.031,0,.004,.012,.007,9,4);
        if(hero)cut(TIE,2,n,[[b+.039,.099,.111,0,1.56],[b+.042,.099,.111,0,.74]]);
      }
    }
  }

  // Trousers fall to the vamp, with folds above the welt and at the knee.
  if(!dress)for(const s of [-1,1]){
    const j=s>0?3:9,x=s*.095;
    const leg=p=>[j+1,j,smooth(.403,.603,p[1])];
    const path=close?[[.063,.068,.085,.007,.52],[.08,.069,.09,.008],[.103,.075,.087,.012],[.126,.064,.073,0,.7],[.149,.069,.081],[.192,.061,.07],[.327,.068,.077,-.01],[.445,.063,.077,-.005,.79],[.481,.068,.078],[.523,.072,.088,.009],[.573,.068,.081],[.692,.084,.096,-.002],[.82,.095,.109,-.009],[.929,.101,.116,-.009],[1.019,.083,.084]]:
      [[.071,.072,.083,.01,.56],[.168,.067,.075],[.497,.073,.083],[.84,.097,.106],[1.018,.085,.087]];
    cut(LEGS,leg,ns,path,kind===2?7:4,(p,a,v,i)=>{
      p[0]+=x*(1-.13*v*v);p[1]+=.008*cos(a+.82*i)*sin(PI*v);return 1+.115*cos(4*a-.25*i);
    });
    cut(BOOT,j+2,ns,close?[[0,.053,.119,.054,.39],[.008,.057,.131,.058],[.019,.057,.131,.058],[.021,.053,.13,.058,.57],[.043,.051,.125,.057],[.058,.051,.111,.045],[.068,.049,.082,.017],[.088,.048,.065,.001],[.13,.046,.06],[.132,.001,.001]]:
      [[0,.059,.125,.06,.31],[.053,.054,.127,.059],[.103,.046,.067]],plain,(p,a)=>{p[0]+=x;return 1+.25*cos(a)});
  }
  if(dress){
    const skirt=p=>[15,0,smooth(.017,1.01,p[1])],flutes=close?52:far?9:23;
    const folds=(p,a,v)=>{
      const h=p[1],f=1+.034*sin(12*a+.51*h)+.022*cos(17*a-.82*h),k=1-.13*abs(sin(3*a));
      // Soft petticoats, not a cage: take fullness out below the hip and
      // further in on the plain working skirt. Trim follows the same cut.
      const fall=f*(1-(wrap?.186:.097)*smooth(1.015,.49,h));
      p[0]*=fall;p[2]*=fall;p[1]+=.011*cos(a*5)*(1-h);
      return k*(1+4.35*(f-1));
    };
    const profile=close?[[.061,.462,.457,-.044,.45],[.079,.469,.463,-.047],[.132,.465,.457,-.05],[.26,.45,.432,-.038],[.44,.412,.394,-.034],[.68,.354,.346,-.035],[.814,.304,.301,-.028],[.94,.236,.232,-.017],[1.015,.178,.165,0,.75],[1.057,.144,.117,0,.46]]:
      [[.062,.47,.46,-.047,.71],[.54,.395,.384,-.035],[.86,.276,.265,-.018],[1.054,.151,.121]];
    cut(COAT,skirt,flutes,profile,fabric,folds);
    if(wrap){
      // The apron is a partial second layer, bound at the waist, not a
      // colour painted across the entire skirt. Keep its edge at every LOD.
      cut(LINEN,skirt,far?5:close?27:13,[[.154,.482,.478,-.046,.84],[.54,.41,.403,-.033],[.86,.307,.293,-.02],[1.047,.176,.149]],7,folds,1.035);
      if(!far)cut(LINEN,skirt,close?27:13,[[.177,.488,.48,-.042,.87],[.197,.483,.476,-.042]],4,folds,1.035);
    }else if(!far){
      for(const [i,y] of (kind===5?[.105,.162,.238]:[.111,.28]).entries()){
        const x=.479-.14*(y-.11),z=-.047+.038*(y-.11);
        cut(i===1?TIE:EDGE,skirt,flutes,[[y,x,x-.002,z,.71],[y+.028,x-.005,x-.009,z]],4,folds);
      }
      if(close&&kind!==5){
        for(const h of [.33,.565]){
          const r=.462-(h-.33)*.247;
          cut(COAT,skirt,flutes,[[h,r,r-.015,-.047,.71],[h+.029,r-.009,r-.023,-.04,1.19],[h+.15,r-.045,r-.053,-.037],[h+.224,r-.08,r-.083,-.03,.74]],4,folds);
          cut(LINEN,skirt,flutes,[[h-.006,r+.004,r-.009,-.047,.76],[h+.008,r+.003,r-.01,-.047]],plain,folds);
        }
      }
    }
  }else if(!work){
    // Split the skirts of the frock coat. The leading leg carries the front
    // edge; the curved back panel follows the seat rather than the knee.
    for(const s of [-1,1]){
      const rows=close?5:2;
      patch(close?16:far?4:8,rows,false,(u,v)=>{
        const b=s>0?1-u:u,t=1-v,a=s*lerp(.33+.65*t*t,PI-.033*t*t,b),r=.174+.076*sqrt(t),k=1+.027*sin(8*a+v);
        const p=[r*k*sin(a),1.035-(kind===9?.271:.391)*t+.037*t*cos(a),(.138+.053*t)*k*cos(a)-.028*t];
        point(p,COAT,[0,s>0?3:9,.79*t*smooth(-.88,.26,cos(a))],(.78+.23*v)*(1+.12*cos(7*a)),4,u,v);
      });
    }
  }
  const chest=dress?[[.978,.194,.166],[1.04,.14,.12],[1.091,.134,.107],[1.183,.153,.123,.005],[1.275,.181,.143,.015],[1.333,.194,.133,.008],[1.394,.197,.099],[1.432,.115,.085],[1.455,.057,.064]]:
    [[.917,.194,.139,-.008,.66],[.995,.173,.128,-.005],[1.057,.16,.122],[1.144,.162,.123],[1.22,.184,.132],[1.305,.203,.14],[1.356,.214,.131],[1.404,.201,.105],[1.438,.131,.092],[1.46,.081,.068]];
  const jacket=kind===7?VEST:COAT;
  if(smock){
    // Full-cut smock-frock: the gathers open out below the worked yoke.
    // The lower sides follow the thighs, fading to the centre at the split.
    const loose=p=>p[1]>H?clothes(p):[0,p[0]>0?3:9,.83*sat((H-p[1])/.29)*smooth(0,.139,abs(p[0]))];
    const fall=[[.638,.286,.251,-.014,.77],[.676,.284,.247],[.916,.232,.178],[1.18,.214,.169],[1.314,.219,.153],[1.394,.206,.114],[1.449,.073,.074]];
    cut(COAT,loose,close?42:far?9:19,fall,4,(p,a,v)=>{
      const pleat=cos(12*a+.62*v),f=1+.042*pleat*(1-v);
      p[0]*=f;p[2]*=f;p[1]+=.012*sin(6*a)*(1-v);return .95+.19*pleat;
    });
    if(!far){
      for(const side of [-1,1])patch(close?24:10,close?8:4,false,(u,v,i,j)=>{
        const x=(u-.5)*.29,y=1.14+v*.227+.005*cos(10*PI*u);
        const z=(.185-.038*v*v)*sqrt(1-(x/.235)**2)+.004*cos(20*PI*u);
        point([x*side,y,z*side],COAT,clothes,.94+.19*cos(20*PI*u)+.09*((i+j)%2),5,u,v);
      });
    }
  }else{
    cut(jacket,clothes,n,far?chest.filter((p,i)=>i===0||i===2||i===5||i===chest.length-2):chest,fabric,(p,a,v,i)=>{
      p[1]+=.008*sin(a*2+.35)*sin(PI*v)-.018*sin(a)**4*smooth(.71,.89,v);
      if(kind===3){p[0]*=1+.105*(1-v);p[2]*=1+.12*(1-v);p[1]-=.063*(1-v)**4}
      return 1+.104*sin(8*a-.67*i)-.11*sin(a)**6;
    });
  }
  if(wrap){
    // A square shawl folded on the diagonal. Carry its outer corners on
    // the arms; the two deep points stay loose over the apron and back.
    const drape=p=>[1,p[0]>0?6:12,.86*smooth(.164,.314,abs(p[0]))];
    function mantle(p,a,v){
      const c=cos(a);p[1]-=(c>0?.266:.355)*(1-v)*abs(c)**2.4;
      p[2]+=.019*c*(1-v);return .97+.12*cos(12*a+.9*v);
    }
    const rows=[[1.219,.33,.211],[1.323,.305,.189],[1.408,.24,.143],[1.462,.081,.085]];
    const edge=(a,v)=>{
      const p=[(.333-.012*v)*sin(a),1.216+.046*v,(.216-.008*v)*cos(a)];mantle(p,a,.135*v);return p;
    };
    cut(TIE,drape,close?40:far?10:20,rows,5,mantle);
    if(!far){
      patch(close?40:20,4,true,(u,v,i,j)=>point(edge((u-.5)*TAU,v),j===2?TIE:EDGE,drape,.91+.24*v,4,u,v));
      if(close)for(let i=0;i<90;i++){
        const a=i*TAU/90,p=edge(a,0),q=edge(a+.035,0);
        panel(EDGE,drape,[[p[0]*1.02,p[1]-.035-.009*sin(11*a),p[2]*1.045],q,p],.96);
      }
      bead(BOOT,1,0,1.34,.184,.016,.017,.009,ns,3);
    }
  }else if(work){
    // Short ribbed fustian or shirtsleeves and a waistcoat. Horn buttons,
    // welt pockets and a soft knotted kerchief instead of a watch and stock.
    if(!smock){
      const insert=[[1.214,.003,.151],[1.305,.048,.163],[1.358,.064,.155],[1.43,.075,.119]];
      patch(far?2:4,3,false,(u,v,i,j)=>{
        const [y,w,z]=insert[j],x=(2*u-1)*w;
        point([x,y,z-2*x*x],LINEN,clothes,.94+.09*sin(PI*u),4,u,v);
      });
      if(!far){
        cut(jacket,clothes,n,kind===3?[[.855,.221,.165,-.009,.72],[.894,.215,.161,-.009]]:[[.918,.199,.144,-.007,.74],[.95,.194,.143,-.007]],4);
        for(const s of [-1,1]){
          panel(EDGE,clothes,[[s*.067,1.012,.145],[s*.157,1.043,.09],[s*.153,1.067,.091],[s*.066,1.037,.144]],1.08,4);
          if(close)piping(jacket,clothes,[[s*.067,1.041,.146],[s*.112,1.053,.129],[s*.153,1.068,.091]],.003,1.38);
        }
        for(let i=0;i<5;i++)bead(BOOT,clothes,.009,.958+i*.064,.148-.01*sin(i*.82),.008,.008,.006,6,3);
        if(close)piping(jacket,clothes,[[0,.925,-.155],[0,1.165,-.136],[0,1.309,-.15],[0,1.411,-.111]],.0032,.62);
      }
    }
    for(const s of [-1,1])panel(smock?COAT:kind===7?LINEN:EDGE,1,[[s*.078,1.341,.158],[s*.168,1.391,.096],[s*.092,1.448,.081],[s*.026,1.444,.134]],1.19,4);
    cut(TIE,1,n,[[1.41,.098,.138,.014,.74],[1.438,.095,.127,.011],[1.463,.072,.084,.011]],4,(p,a,v)=>{
      p[1]-=.029*max(0,cos(a))**4*(1-v);return .97+.12*cos(5*a);
    });
    if(!far){
      bead(TIE,1,-.012,1.401,.156,.028,.026,.026,ns,4,1.26,5);
      panel(TIE,1,[[-.065,1.276,.191],[-.018,1.296,.192],[.007,1.403,.164],[-.026,1.41,.167]],1.08,5);
      panel(TIE,1,[[.016,1.322,.188],[.057,1.345,.18],[.001,1.409,.166],[-.022,1.405,.17]],.88,5);
    }
  }else if(dress){
    cut(TIE,clothes,n,[[1.016,.163,.136,0,.69],[1.042,.151,.124],[1.071,.146,.118]],4);
    cut(shawl?TIE:LINEN,1,n,[[1.34,.218,.153],[1.39,.206,.131],[1.447,.095,.085],[1.462,.062,.067]],shawl?5:4,(p,a,v)=>{
      p[1]-=(.102+(shawl?.113:0))*(1-v)*abs(cos(a))**5;
      if(cos(a)>.33)p[2]+=.031*(1-v);return .95+.086*sin(a*12);
    });
    if(!far){
      if(close){
        const flounce=shawl?.113:0;
        patch(46,1,true,(u,v)=>{
          const a=(u-.5)*TAU;
          point([.221*sin(a),1.323-(.102+flounce)*abs(cos(a))**5+.022*v+.008*cos(a*23),.156*cos(a)+.033*max(0,cos(a))],LINEN,1,.94,8,u,.576+.16*v);
        });
      }
      bead(GILT,1,0,1.32,.173,.017,.022,.009,ns,4);
      if(close){
        bead(TIE,1,0,1.32,.181,.012,.016,.005,ns,4);
        bead(LINEN,1,-.003,1.323,.187,.005,.008,.002,7,4);
        bow(TIE,clothes,0,1.051,-.143,.062);
      }
      for(let j=0;j<4;j++)bead(GILT,clothes,0,1.108+.04*j,.119+.013*j,.007,.007,.005,6,3);
    }
  }else{
    // Waisted, high-fastening, with contrasting waistcoat, linen and an
    // asymmetrical folded stock. The lapels are raised, not painted lines.
    const front=(x,y)=>{
      let j=0;while(j<chest.length-2&&chest[j+1][0]<y)j++;
      const l=chest[j],h=chest[j+1],f=sat((y-l[0])/(h[0]-l[0]));
      return lerp(l[3]||0,h[3]||0,f)+lerp(l[2],h[2],f)*sqrt(max(0,1-(x/lerp(l[1],h[1],f))**2));
    };
    // Drape each layer on the measured chest section. The outside of the
    // collar rolls down towards the shoulder while the inside stands proud.
    function facing(s,c,rows,tile,light=1){
      patch(close?6:far?2:3,rows.length-1,false,(u,v,i,j)=>{
        const [y,l,h,roll,edge=roll]=rows[j],f=s<0?1-u:u,x=s*lerp(l,h,f);
        point([x,y,front(x,y)+lerp(roll,edge,f)+.002*sin(PI*f)],c,clothes,light*(.91+.12*sin(PI*f)),tile,u,v);
      });
    }
    facing(1,VEST,[[.951,-.002,.002,.01],[.983,-.055,.055,.01],[1.066,-.039,.039,.011],[1.14,-.04,.04,.012],[1.22,-.058,.058,.011],[1.305,-.078,.078,.011],[1.36,-.091,.091,.011],[1.422,-.06,.06,.011]],5);
    facing(1,LINEN,[[1.272,0,0,.018],[1.307,-.019,.019,.018],[1.37,-.051,.051,.022],[1.423,-.054,.054,.026]],plain);
    for(const s of [-1,1]){
      const lapel=[[1.1,.018,.02,.017,.009],[1.147,.031,.047,.02,.009],[1.22,.053,.091,.021,.008],[1.305,.073,.143,.021,.008],[1.338,.079,.108,.023,.011],[1.384,.079,.088,.025,.015]];
      facing(s,EDGE,lapel,4,1.14);
      facing(s,EDGE,[[1.334,.092,.093,.027],[1.347,.076,.137,.03,.012],[1.404,.065,.103,.029,.012],[1.449,.047,.061,.023,.012]],4,1.26);
      if(close){
        piping(COAT,clothes,lapel.slice(0,5).map(([y,,x,,d])=>[s*x,y,front(x,y)+d]),.0021,1.82);
        piping(EDGE,clothes,[[s*.064,1.431,-.091],[s*.137,1.356,-.104],[s*.115,1.291,-.121],[s*.088,1.15,-.112],[s*.078,1.036,-.129]],.0035,.91);
        bead(GILT,clothes,s*.076,1.031,-.13,.011,.011,.008,9,4);
        bead(INK,clothes,s*.066,1.023,.129,.011,.011,.006,8,3);
      }
    }
    cut(LINEN,1,n,[[1.412,.113,.117,0,.64],[1.46,.085,.085,.013],[1.482,.066,.069,.012],[1.481,.052,.061,.012]]);
    cut(TIE,1,n,[[1.404,.107,.124,.009,.64],[1.423,.111,.122,.008],[1.452,.095,.104,.006]],4);
    if(!far){
      for(const s of [-1,1]){
        panel(LINEN,1,[[s*.059,1.384,.143],[s*.083,1.46,.059],[s*.034,1.484,.084],[s*.026,1.456,.116]]);
        patch(close?8:3,4,false,(u,v)=>{
          const t=s>0?u:1-u,x=.009+.067*t,y=1.423+.01*t+(v-.5)*(.023+.024*t);
          point([s*x,y,.16-.034*t+.006*sin(v*9+t)],TIE,1,.97+.23*cos(9*v+t),4,u,v);
        });
        facing(s,TIE,[[1.339,.031,.046,.025],[1.367,.009,.044,.03],[1.4,0,.037,.036],[1.423,0,.019,.046]],4);
      }
      bead(TIE,1,0,1.425,.151,.021,.022,.015,ns,6,1.16,4,.004);
      bead(GILT,1,0,1.41,.166,.006,.007,.004,ns,3);
      if(close){
        cut(EDGE,1,n,[[1.39,.14,.112,-.011],[1.434,.128,.116,-.01],[1.456,.101,.104,-.006]],4,(p,a)=>{p[1]-=.048*max(0,cos(a));return 1},PI);
        for(let j=0;j<6;j++){
          const y=.994+.048*j;bead(GILT,clothes,.004,y,front(.004,y)+.015,.0065,.0065,.0046,8,3);
        }
        const chain=[];
        for(let i=0;i<=20;i++){
          const f=i/20,x=-.105*f,y=1.09-.043*sin(f*PI)-.018*f;
          chain.push([x,y,front(x,y)+.016]);
        }
        piping(GILT,clothes,chain,.0022,1.42);
        piping(EDGE,clothes,[[-.126,1.068,.082],[-.107,1.074,.109],[-.082,1.077,.116]],.004,.88);
        piping(EDGE,clothes,[[0,1.033,-.142],[0,1.175,-.129],[0,1.317,-.144],[0,1.402,-.112]],.003,.63);
        piping(EDGE,clothes,[[-.084,1.033,-.126],[0,1.035,-.143],[.084,1.033,-.126]],.008,1.18);
        if(hero){
          rosette(TIE,1,-.104,1.31,.141,.018);
          piping(GILT,clothes,[[0,1.087,.143],[.001,1.041,.152],[.005,1.029,.151]],.0019,1.25);
          bead(GILT,clothes,.004,1.028,.151,.007,.01,.004,8,4);
        }
      }
    }
  }

  for(const s of [-1,1]){
    const arm=s>0?6:12,x=s*.2;
    const sleeve=p=>p[1]>1.36?[arm,1,smooth(1.36,1.473,p[1])*.74]:[arm+1,arm,smooth(1.014,1.188,p[1])];
    const full=dress||kind===7||smock;
    const sleevePath=close?[[.854,.044,.054,0,.54],[.862,.05,.06],[.886,.05,.061],[.901,.045,.056],[.945,.052,.06],[1.019,full?.076:.058,.071],[1.073,.06,.064,0,.72],[1.101,.069,.078,-.005],[1.137,.067,.073],[1.187,.067,.077],[1.296,full?.089:.077,.093],[1.355,.079,.092],[1.397,.064,.075],[1.418,.044,.055],[1.429,.013,.017]]:
      [[.852,.05,.056],[1.09,.068,.076],[1.313,full?.09:.079,.091],[1.384,.075,.075],[1.425,.01,.015]];
    const rolled=kind===7;
    cut(rolled?LINEN:COAT,sleeve,ns,rolled?sleevePath.slice(close?5:1):sleevePath,fabric,(p,a,v,i)=>{
      if(smock){p[0]*=1+.28*sin(PI*v);p[2]*=1+.25*sin(PI*v)}
      p[0]+=x-s*.032*v**5;p[1]+=.011*sin(a+i*.53)*sin(v*PI)-.02*v**5-.01*s*sin(a)*v**4;
      return .96+.12*cos(a*3+i*.67);
    });
    if(rolled){
      cut(SKIN,arm+1,ns,[[.824,.032,.035,0,.84,x],[.971,.048,.05,0,1,x],[1.061,.052,.057,0,.65,x]]);
      cut(LINEN,sleeve,ns,[[.995,.062,.064,0,.73,x],[1.012,.075,.076,0,1,x],[1.095,.076,.079,0,.92,x]],4);
    }else if(work&&!far){
      cut(COAT,arm+1,ns,[[.829,.042,.044,0,.72,x],[.846,.053,.062,0,1,x],[.896,.054,.064,0,1.06,x]],smock?5:4);
    }else if(!far){
      cut(LINEN,arm+1,ns,[[.829,.042,.044,0,.75,x],[.871,.045,.052,0,1,x]]);
      if(close){
        cut(EDGE,arm+1,ns,[[.861,.051,.063,0,.75,x],[.904,.052,.061,0,1,x]],4);
        bead(GILT,arm+1,x+s*.049,.881,0,.005,.009,.009,7,3);
      }
    }
    const hand=arm+2,c=(dress&&!wrap)||hero?GLOVE:SKIN;
    if(close){
      cut(c,hand,ns,[[.742,.022,.034,0,.7,x],[.766,.024,.044,0,.88,x],[.802,.027,.045,0,1,x],[.841,.025,.034,0,.75,x],[.863,.029,.036,0,.68,x]]);
      for(let i=0;i<4;i++){
        const z=.03-i*.019,h=.686+.009*abs(i-1)+.008*(guide?1:0),q=.015+.018*(guide?1:0);
        cut(c,hand,6,[[h,.005,.006,z,.48,x-s*q],[h+.012,.01,.009,z,.74,x-s*q*.85],[.732,.012,.011,z,.86,x-s*q*.35],[.757,.015,.011,z,1,x]]);
      }
      bead(c,hand,x-s*.018,.781,.042,.014,.037,.015,7,4,.94,plain,s*.011);
    }else bead(c,hand,x,.769,0,.034,.083,.047,far?5:7,3);
  }
  if(guide&&!far){
    for(const s of [-1,1]){
      const l=s*.16,leaf=[[0,1.11,.41],[l,1.145,.37],[l,1.297,.483],[0,1.268,.523]];
      panel(BOOT,1,leaf,.82);
      if(close){
        const rule=[];
        for(const [u,v] of [[.08,.09],[.92,.09],[.92,.91],[.08,.91],[.08,.09]])rule.push([l*u,1.11+.035*u+.156*v,.413-.04*u+.113*v]);
        piping(GILT,1,rule,.0016,.98);
        if(s>0)rosette(GILT,1,.081,1.208,.453,.025);
      }
      patch(1,1,false,(u,v)=>{
        const t=s>0?u:1-u;
        point([l*t,1.114+.035*t+.155*v,.407-.04*t+.113*v],WHITE,1,1,8,.025+.95*u,.017+v*.466);
      });
    }
  }
  if(kind===8){
    // A light silk parasol for the south walk only. The shaft and wrist are
    // solved against the chest together so the handle never trails the hand.
    const top=[.19,2.102,-.079];
    piping(BOOT,1,[[.244,1.015,.349],top],.009,1,far?3:6);
    const silk=(a,t)=>{
      const r=.476*t,scallop=(.005-.012*cos(8*a))*t**4;
      return [top[0]+r*sin(a),top[1]+.116*t*cos(a)-.191*t**1.7-scallop,top[2]+r*cos(a)+.058*t*t];
    };
    patch(close?40:far?8:24,far?2:5,true,(u,v)=>{
      const a=TAU*u;
      point(silk(a,v),HAT,1,1.14+.147*cos(a*8),4,u,v);
    });
    if(!far){
      patch(close?48:24,1,true,(u,v)=>{
        const a=TAU*u,p=silk(a,.99);p[1]-=.031*v;
        point(p,TIE,1,1.17,4,u,v);
      });
      bead(GILT,1,top[0],top[1]+.012,top[2],.012,.031,.012,7,4);
      if(close)for(let j=0;j<8;j++){
        const ribs=[];
        for(let k=0;k<=5;k++)ribs.push(silk(j*PI/4,k/5));
        piping(TIE,1,ribs,.0029,1);
      }
    }
  }else if(kind===6&&!far){
    // Sticks and pleated leaf of an open fan.
    const leaf=(a,t)=>[.115+t*sin(a),1.137+t*cos(a),.302-.039*t];
    patch(24,3,false,(u,v,i)=>{
      const p=leaf((u-.5)*2.33,.009+v*.211);p[2]+=.007*(i%2);
      point(p,LINEN,1,i%2?1.145:.84,5,u,v);
    });
    if(close){
      for(let i=0;i<=12;i++){
        const a=(i/12-.5)*2.33;
        piping(BOOT,1,[leaf(a,.004),leaf(a,.074)],.0031);
      }
      const edging=[];for(let i=0;i<=24;i++)edging.push(leaf((i/24-.5)*2.33,.22));
      piping(TIE,1,edging,.0056,1);
    }
  }
  const geom=new T.BufferGeometry();
  for(const [attr,array,size] of [['position',xyz,3],['uv',uv,2],['sew',stitch,4],['color',dye,3]])geom.setAttribute(attr,new T.Float32BufferAttribute(array,size));
  geom.setIndex(indices);geom.computeVertexNormals();
  const norm=geom.attributes.normal,l=new V(),r=new V();
  for(const [a,b] of seams){l.fromBufferAttribute(norm,a).add(r.fromBufferAttribute(norm,b)).normalize();norm.setXYZ(a,l.x,l.y,l.z);norm.setXYZ(b,l.x,l.y,l.z)}
  return geom;
}

// Each row is sixteen 3x4 affine joint transforms then sixteen swatches of
// dyed cloth, skin, hair and metal. Both colour and depth use the same pose.
const poses=`
  uniform highp sampler2D castRows;
  attribute float seat;
  attribute vec4 sew;
  vec4 rowAt(int col){return texelFetch(castRows,ivec2(col,int(seat)),0);}
  mat3x4 joint(int j){int k=3*j;return mat3x4(rowAt(k),rowAt(k+1),rowAt(k+2));}
`;
function wardrobe(ctx,table){
  const texture=ctx.tex('visitorsSilk');texture.anisotropy=4;
  const silk=new LitSurface({map:texture,vertexColors:true,roughness:.84,side:T.DoubleSide});
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  function prepare(shader,lit){
    shader.uniforms.castRows={value:table};
    const vertex=poses+(lit?'varying vec3 finish;\n':'')+shader.vertexShader;
    shader.vertexShader=vertex.replace('#include <skinbase_vertex>',`
      mat3x4 fold=joint(int(sew.x));
      if(sew.z>0.)fold+=(joint(int(sew.y))-fold)*sew.z;
      ${lit?`vec4 dye=rowAt(48+int(sew.w));
        vColor.rgb*=dye.rgb;
        objectNormal=objectNormal*mat3(fold);
        finish=vec3(dye.a,float(sew.w==5.||sew.w==6.),sew.w==5.?rowAt(63).x:0.);`:''}
    `).replace('#include <begin_vertex>','vec3 transformed=vec4(position,1.)*fold;');
    if(lit)shader.fragmentShader='varying vec3 finish;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec4 cloth=texture2D(map,vMapUv);
      if(finish.z>.001){
        // A blink rolls down across the painted iris, leaving a curved lash.
        vec2 arc=(fract(vMapUv*3.)-.016)/.968*vec2(270.,240.);
        float x=abs(arc.x-135.)-32.5;
        float y=arc.y-111.-.057*x;
        float h=1.-smoothstep(12.,18.,abs(x));
        float lid=mix(8.,-5.,finish.z)*(1.-.0035*x*x);
        float cover=smoothstep(-1.,1.,y-lid)*(1.-smoothstep(6.,10.,y))*h;
        vec3 skin=texture2D(map,vec2(vMapUv.x,.859)).rgb;
        cloth.rgb=mix(cloth.rgb,skin*(.48+.31*smoothstep(0.,7.,y-lid)),cover);
        cloth.rgb*=1.-.72*h*finish.z*(1.-smoothstep(.35,1.4,abs(y-lid)));
      }
      diffuseColor*=cloth;
    `).replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=finish.x;
    `).replace('#include <opaque_fragment>',`
      float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      vec3 spill=diffuseColor.rgb*(.083+.081*max(normal.y,0.)+finish.y*.124);
      outgoingLight+=spill+(.009+.027*finish.y)*edge*edge*vec3(1.,.85,.71);
      #include <opaque_fragment>`);
  }
  silk.onBeforeCompile=s=>prepare(s,true);depth.onBeforeCompile=s=>prepare(s,false);
  return {silk,depth};
}

// Dyestuffs before the mauveine craze. Mix two hues with the neutrals, not
// a whole rainbow on every visitor. Silks read lighter than the woollens.
const wools=[0x3c3838,0x283446,0x4e4a3b,0x4e4640,0x222933,0x303934,0x453342,0x453024,0x244052,0x302d35,0x59605b];
const silks=[0x913c35,0xa3574c,0x3e7169,0xc6a372,0x8f6a38,0x658d9d,0x434b6c,0xaa8079,0x72374a,0x974e2b,0x355c52,0x836882,0x41758b,0xc7b598,0x82834e,0x844439,0x6f8598,0xd7c7a6];
const bands=[0x66322b,0x34594e,0x8c6330,0x6e3b45,0x283a4a,0x452f28,0x925039,0x41455b,0xa67a3c];
const skin=[0xf6dfda,0xfff1ec,0xfff9f8,0xe8c4a6,0xab856e,0xf5dac6,0xeecfb8,0xffe3d2,0xfff8f4,0xbb9582,0xfce8dc,0xffe7d2,0x8a6454,0xffebe0];
const hair=[0x52372b,0x231b17,0x68462f,0x423028,0x311e1b,0x946649,0x70432c,0xad9b80,0x583f31,0xa5a397];
const linen=[0xfde8c4,0xf1e7dc,0xfff9e0,0xe4d5be,0xf7efdc];
const fustian=[0x835835,0x565342,0x805145,0x384b5b,0x795c43,0x4c5958,0x5b463c,0x956e46,0x374253];
const homespun=[0xdac8a5,0xb9aa8f,0xa7b3ae,0xcbb897,0x829ba7,0xbda57f,0xefe0c1];
function colours(kind,r){
  const pick=list=>list[floor(r()*list.length)],dress=gown(kind);
  const coat=pick(kind===10?homespun:kind===3||kind===11?fustian:dress?silks:wools),face=pick(skin);
  const palette=kind===0?[0xffffff,0x164655,0xc0883c,0x474552,0x673d28,0xfff4ee,0xefb092,0x222837,0x862d31,0xfff4df,0xe3b766,0x3a241e,0xaa6636,0x231a19,0x26394a]:
    [0xffffff,coat,pick(silks),pick(wools),face<0xb50000?pick(hair.slice(0,4)):pick(hair),face,face,dress?(r()<.68?pick(linen):pick(silks)):pick(wools),pick(bands),pick(linen),0xc69c51,0x30221c,pick(linen),0x221b1b,dress?pick(bands):pick(wools)];
  if(workman(kind)||kind===11){
    palette[VEST]=pick(fustian);palette[LINEN]=pick(homespun);
    palette[HAT]=kind===10?pick([0xc19454,0x9f7646,0x72533a,0xd4aa69]):kind===11?pick(linen):pick(fustian);
    palette[EDGE]=kind===11?pick([0xceb68b,0x694226,0x95a6a1,0xcbb897,0x493634,0xbda57f,0xddc5a0]):coat;
    if(kind===11)palette[TIE]=pick([0x984232,0x3e615a,0x8e6341,0x3d6663,0x7e4249,0x435775,0xb47a3c]);
  }
  const swatches=new Float32Array(64),c=new T.Color();
  palette.forEach((hex,i)=>{
    c.setHex(hex);
    if(i===SKIN&&kind)c.multiply(new T.Color(0xefaf8a));
    if(i===HAIR)c.multiplyScalar(1.76);
    if(i===COAT||i===VEST||i===EDGE)c.multiplyScalar(1.33);
    c.toArray(swatches,4*i);
    swatches[4*i+3]=i===GILT?.27:i===BOOT?.42:i===TIE?.48:i===HAT?.57:i===FACE?.64:dress?.69:.83;
  });
  return swatches;
}

// Shared scratch skeleton. Pose is absolute in the frame of the wearer; a
// child transform starts at its parent's displaced joint, never the origin.
const points=rest.map(()=>new V()),turn=rest.map(()=>new Q());
const euler=new T.Euler(),down=new V(0,-1,0),axis=new V(),bend=new V(),tip=new V(),delta=new V(),tmp=new M(),rot=new Q();
function attach(i,parent){points[i].subVectors(rest[i],rest[parent]).applyQuaternion(turn[parent]).add(points[parent])}
function angles(i,x,y,z){turn[i].setFromEuler(euler.set(x,y,z,'YXZ'))}
function aim(i,to){turn[i].setFromUnitVectors(down,axis.subVectors(to,points[i]).normalize())}
function writePose(data,k,young){
  for(let i=0;i<16;i++,k+=12){
    const m=tmp.makeRotationFromQuaternion(turn[i]).elements;
    delta.copy(rest[i]).applyQuaternion(turn[i]);
    // A child's head is proportionately larger. Scale about the neck joint.
    if(young&&i===2){for(let j=0;j<12;j++)m[j]*=1.2;delta.multiplyScalar(1.2)}
    const p=points[i];
    data[k]=m[0];data[k+1]=m[4];data[k+2]=m[8];data[k+3]=p.x-delta.x;
    data[k+4]=m[1];data[k+5]=m[5];data[k+6]=m[9];data[k+7]=p.y-delta.y;
    data[k+8]=m[2];data[k+9]=m[6];data[k+10]=m[10];data[k+11]=p.z-delta.z;
  }
}
function curve(a,b,da,db,t){return lerp(a,b,t*t*(3-2*t))+t*(1-t)*((1-t)*da-t*db)}
// A contact solve in the spirit of people.mjs, with stride tied to the host's
// distance counter. Heel, sole, toe and then the return arc of the boot.
function foot(j,s,f,motion,run,stride,stagger){
  const stance=.602-run*.195,u=f/stance,v=sat((f-stance)/(1-stance));
  const span=motion*stride,reach=span*stance,front=.462*reach,back=front-reach;
  const strike=-.21*motion,lift=motion*(.626+.24*run);
  let a=strike*(1-smooth(0,.24,u))+lift*smooth(.66,1,u),air=0,z=front-reach*u;
  if(u>1){
    a=lerp(lift,strike,smooth(.14,.93,v));
    z=curve(back,front,-span*(1-stance),-span*(1-stance),v);
    air=motion*sin(PI*v)**2*(.059+run*.193);
  }
  const c=cos(a),q=sin(a),pivot=a<0?-.066:.173;
  const h=A*c+pivot*q+air;
  attach(j,0);
  const heel=points[j+2].set(s*lerp(.113,.075,motion),h,z+pivot*(1-c)+A*q+stagger*s*(1-motion));
  angles(j+2,a,s*(.128-.074*motion),0);
  const length=delta.subVectors(heel,points[j]).length();delta.normalize();
  const soft=length<.823?length:.823+.032*(1-exp((.823-length)/.032));
  bend.set(s*.09,0,1);bend.addScaledVector(delta,-bend.dot(delta)).normalize();
  const knee=points[j+1].lerpVectors(points[j],heel,.5).addScaledVector(bend,sqrt(.428**2-.25*soft**2));
  aim(j,knee);aim(j+1,heel);
}
// Spherical arm solve with the elbow pole behind and outside the coat. The
// guide follows the chest so both wrists stay bound to its folding leaves.
function reach(j,s,x,y,z,w,tilt){
  tip.set(x,y,z).sub(rest[1]).applyQuaternion(turn[1]).add(points[1]);
  const arm=points[j],len=delta.subVectors(tip,arm).length();delta.normalize();
  bend.set(.42*s,-.77,-.79);bend.addScaledVector(delta,-bend.dot(delta)).normalize();
  const d=min(len,.548),e=(.29**2-.259**2+d*d)/(2*d);
  const elbow=axis.copy(arm).addScaledVector(delta,e).addScaledVector(bend,sqrt(max(0,.29**2-e*e)));
  rot.setFromUnitVectors(down,elbow.sub(arm).normalize());turn[j].slerp(rot,w);
  attach(j+1,j);
  rot.setFromUnitVectors(down,axis.subVectors(tip,points[j+1]).normalize());turn[j+1].slerp(rot,w);
  rot.setFromEuler(euler.set(tilt,-s*.31,-s*.055,'YXZ'));turn[j+2].slerp(rot,w);
}
function pose(a,time,reduced,selfie,demo){
  const {kind,seed,dress}=a,hero=kind===0,reading=kind===1||kind===4;
  const t=seed+(reduced?0:time),beat=a.step,speed=hero?a.speed:a.motion,run=smooth(2.42,4.05,speed),m=smooth(.01,.61,speed);
  const sway=m*sin(beat-.19),drive=m*cos(beat-.1),breath=sin(t*1.576+.36*sin(.694*t)),shift=sin(.736*t+.26*sin(1.29*t));
  const cue=!reduced&&a.exhibit&&demo?.id===a.exhibit?demo.age-.24*(seed%3):-1;
  const notice=smooth(0,.92,cue)*(1-smooth(4.4,6.1,cue));
  const idle=(1-m)*shift,turning=smooth(-.31,.81,sin(.63*t+seed))*(1-notice),nod=sin(1.781*t);
  const stagger=hero?.039:.137*sin(4.39*seed),resting=hero?0:stagger*(1-m);
  const pivot=.109*drive+.048*idle+.71*resting;
  points[0].set(.019*idle+.024*sway+.17*resting,lerp(.917+.0024*breath-.82*resting**2,.899-.022*cos(2*beat-.26)-.02*run,m),-.01*(1-m));
  angles(0,.006,-pivot,.018*idle-.034*sway);
  attach(1,0);points[1].y+=.0029*breath;
  const attend=a.mind?(.32+.68*turning)*(1-m)*(1-notice):0;
  const lean=.018+.035*m+.151*run-.008*breath+(reading?.046:0)+.119*attend+(a.young?.051:0);
  angles(1,lean,.86*pivot+(selfie?-.105:0)+.156*attend*a.mind,-.01*idle+.024*sway-.096*attend*a.mind);
  attach(2,1);
  const look=lerp(reading?.276*(1-turning):a.look||0,(a.look||0)-.095+.052*sin(4.1*cue),notice);
  angles(2,selfie?.036+.01*nod:lerp(look,.38,attend)+.019*nod-.015*m*cos(2*beat)+.029*run,
    selfie?.094+.012*shift:.23*pivot+turning*(hero?.105:.33)*sin(t*.794)+.046*shift+.65*attend*a.mind,
    selfie?-.037:.027*idle+.013*sway);
  points[15].set(.013*sway,.004*drive,.017*drive);angles(15,-.014*sway,-.088*drive,.021*drive);
  for(let side=0;side<2;side++){
    const s=side?-1:1,leg=side?9:3,j=leg+3;
    if(!dress)foot(leg,s,((beat/TAU+.5*side)%1+1)%1,m,run,a.stride,stagger);
    attach(j,1);
    const swing=s*drive*(.351+.31*run),open=(dress?.248:.132)+.019*s*shift;
    angles(j,.115+swing+.13*run+.022*breath,.45*pivot,s*open);
    angles(j+1,-.169+swing-.65*run-(dress?.51:0)+.042*idle,-s*.135,s*(dress?.06:.044));
    angles(j+2,-.171+swing-.61*run-(dress?.51:0),-s*.116,s*.074);
    if(reading)reach(j,s,.171*s,1.133,.3,1,-1.981);
    else if(kind===8&&s===1)reach(j,s,.251,1.143,.223,1,-1.812);
    else if(kind===6&&s===1)reach(j,s,.139,1.086,.229,1,-2.218);
    else if(selfie&&s===1){
      reach(j,s,.161,1.175,.147,1,-3.05);
      angles(j+2,-3.031,-.04,-.597);
    }else if(!hero){
      const gesture=max(notice,smooth(.04,.71,sin(.899*t+seed)))*(1-m*.78);
      if(a.action===1&&s===1){
        if(a.young)reach(j,s,.276,1.674+.056*nod,.436,.45+.55*max(gesture,turning),-2.21);
        else reach(j,s,.216,1.438+.056*nod,.517,gesture,-1.84);
      }
      if(a.action===2&&s===-1)reach(j,s,-.208,1.137+.071*nod,.392,gesture,-2.14);
      if((a.action===3||dress||a.young)&&s===-1)reach(j,s,-.125,1.091+.025*breath,kind===11?.226:.189,.86-.53*m,-1.65);
      if(kind===11&&s===1&&a.action!==1)reach(j,s,.132,1.175+.013*breath,.237,(.52+.46*turning)*(1-.59*m),-2.25);
      // A thumb tucked at the belt, or a hand up at the cap to shade the eyes.
      if(a.action===4&&s===-1)reach(j,s,-.213,1.017,.106,.94-.52*m,-1.16);
      if(a.action===5&&s===1)reach(j,s,.111,1.575,.211,gesture,-3.39);
    }
    attach(j+1,j);attach(j+2,j+1);
  }
}

// Smooth an authored closed promenade twice, then sample by arc length, not
// by point number. No need for a conspicuous U-turn or an offscreen teleport.
function circuit(points){
  for(let k=0;k<2;k++){
    const next=[];
    for(let i=0;i<points.length;i++){
      const [x,z]=points[i],[a,b]=points[(i+1)%points.length];
      const f=min(.24,1.27/hypot(a-x,b-z));
      next.push([lerp(x,a,f),lerp(z,b,f)],[lerp(a,x,f),lerp(b,z,f)]);
    }
    points=next;
  }
  let length=0;
  const sections=points.map(([x,z],i)=>{
    const [a,b]=points[(i+1)%points.length],n=hypot(a-x,b-z),start=length;
    length+=n;return {x,z,dx:(a-x)/n,dz:(b-z)/n,start,end:length};
  });
  return {sections,length};
}
function population(hall){
  let seed=185141;
  const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const range=(a,b)=>lerp(a,b,r()),pick=a=>a[floor(r()*a.length)],gallery=hall.height;
  const cast=[],types=[1,2,2,3,3,3,4,5,5,6,7,7,10,11,11],walkers=[2,2,3,3,3,5,6,7,7,10,11,11];
  function guest(x,z,face,kind,y=0,backdrop=false,child=false){
    const dress=gown(kind),young=child||(kind===7||kind===5)&&r()<.18;
    const height=kind===0?1.021:young?range(.619,.811):dress?range(.897,.993):range(.92,1.073);
    const width=kind===0?1.018:range(.926,1.104)*height*(young?1.075:1);
    const a={x,z,y,kind,dress,young,mind:0,height,width,face,seed:range(0,140),step:range(0,TAU),stride:range(1.087,1.321),speed:0,
      id:cast.length,swatches:colours(kind,r),action:floor(r()*4),look:range(-.13,.053),backdrop,radius:(dress?.514:.369)*max(width,height),
      homeX:x,homeZ:z,ox:0,oz:0,level:3,visible:false,path:null,dist:0,motion:0,allowed:false};
    if(young)new T.Color(hair[floor(r()*7)]).multiplyScalar(1.76).toArray(a.swatches,HAIR*4);
    cast.push(a);return a;
  }
  const hero=guest(0,0,0,0);cast.pop();hero.id=-1;hero.level=0;
  function party(x,z,tx,tz,list,y=0,backdrop=false){
    // In a family, place the youngster a little ahead, between the adults.
    const heading=atan2(tx-x,tz-z),family=list.length===3&&(list[1]===7||list[1]===5);
    for(let j=0;j<list.length;j++){
      const child=family&&j===1;
      const side=(j-(list.length-1)*.5)*(family?.851:1.104),shift=range(-.21,.21)+(child?.29:0);
      const px=x+cos(heading)*side+sin(heading)*shift,pz=z-sin(heading)*side+cos(heading)*shift;
      const a=guest(px,pz,heading+range(-.25,.25)-(family?.58:.25)*side,list[j],y,backdrop,child);
      a.look=y?.23:abs(tx)+abs(tz)<.1?range(-.49,-.148):range(-.17,.153);
      if(!y)a.exhibit=tx===0&&tz===0?'glass':tx===-26?'press':tx===-43?'loom':tx===25?'stereo':tx===48?'clock':null;
      if(!j&&r()<.58)a.action=1;
      if(child)a.action=1;
      else if(family&&!a.young){
        a.mind=j===0?1:-.64;
        if(workman(a.kind))a.action=a.seed%2<1?4:3;
      }else if(workman(a.kind)&&!a.young)a.action=a.seed%3<1?5:4;
    }
  }
  party(3.86,4.26,0,0,[3,5,11]);party(-4.39,3.52,0,0,[6,1]);
  party(-5.36,-1.84,0,0,[10,7,4]);party(4.88,-2.79,0,0,[6,2]);party(-1.38,-5.78,0,0,[3,11]);
  party(-3.05,12.28,-.17,14,[10,7,11]);party(5.14,13.56,3,10,[4,2]);
  party(5.91,20.2,8.25,19.11,[11,5,3]);party(-5.94,48.37,-3.18,45.5,[2,6]);
  party(4.35,47.78,8.2,45.5,[3,5,11]);
  // Leave a deliberate gap between the two shoulders of each audience,
  // so operators and moving details stay visible from a standing camera.
  for(const [x,z] of [[-26,-6.45],[-43,6.2],[25,-6.15],[48,6.3]]){
    const side=Math.sign(z);
    party(x-2.69,z-3.64*side,x,z,x<0?[3,11]:[2,6]);party(x+2.91,z-3.7*side,x,z,side>0?[5,7]:[11,3]);
    party(x+5.16,z-.52*side,x,z,side>0?[10,7,4]:[3,5,11]);party(x-5.19,z+.15*side,x,z,x<0?[1,5]:[10,7]);
  }
  const room=()=>r()<.55?[pick(types),pick(types)]:r()<.54?[pick([2,3,10,11]),pick([5,7]),pick([4,6,11])]:[pick(types),pick(types),pick(types)];
  for(const side of [-1,1]){
    for(let x=-71;x<75;x+=range(6.1,11.5)){
      if(abs(x)<11||x< -52&&side>0)continue;
      const z=side*range(8.32,9.43);
      party(x,z,x+range(-1.92,1.92),side*13,room());
    }
    for(let z=-54;z<59;z+=range(6.1,10.4)){
      if(abs(z)<11||z>15&&z<37&&side<0)continue;
      const x=side*range(8,9.29);
      party(x,z,side*13,z+range(-2,2),room());
    }
    // Attentive listeners at the parapets. The farther three corners are
    // scenery, outside the player's walkable L, not on the ground below.
    for(const s of [-1,1]){
      const background=!(side===-1&&s===1);
      for(let x=15;x<92;x+=range(6.3,13.7)){
        if(!background&&x>52&&x<61)continue;
        party(side*x,12*s,side*x+range(-2,2),0,room(),gallery,background||x>71);
      }
      for(let z=16;z<55;z+=range(6.4,11.6)){
        if(!background&&z<23)continue;
        party(side*12.11,s*z,0,s*z+range(-1,1),room(),gallery,background||z>52);
      }
    }
    // The vista continues a long way past the public ropes.
    for(let i=0;i<62;i++)guest(side*range(79,201),range(-8.7,8.7),range(-PI,PI),pick(types),0,true);
  }
  for(let i=0;i<17;i++){
    const x=range(4.7,33)*(i%2?1:-1),z=range(67,99);
    party(x,z,r()<.61?0:x+range(-8,8),r()<.76?62:z+5,room());
  }
  party(-4.13,73,0,62,[5,2]);party(4.15,68.8,0,62,[3,7,6]);
  party(-8.12,89.5,0,62,[11,7,10]);
  function promenade(points,count,y=0){
    const path=circuit(points);
    for(let i=0;i<count;i++){
      const a=guest(0,0,0,pick(walkers),y);
      a.path=path;a.dist=(i+range(.11,.85))*path.length/count;a.pace=range(.824,1.349);
      a.lane=range(-.42,.42);a.hesitate=r()<.57;a.look=range(-.099,.029);a.action=r()<.33?2:0;
    }
  }
  // Long pairs of counterflow lanes weave in front of both sets of cases.
  for(const s of [-1,1]){
    promenade([[s*6.7,-.2],[s*13,1.67],[s*37,1.08],[s*62,2.37],[s*74,2.13],[s*74,-2.85],[s*55,-1.9],[s*31,-.99],[s*12,-1.84]],24);
    promenade([[s*8.19,8.11],[s*9.21,1.16],[s*6.36,-7.61],[s*3,-11.56],[s>0?2:.41,-20],[s>0?2.2:.53,-27.5],[s>0?.15:-1.46,-36.72],[s>0?.09:-1.21,-44.2],[s*2.7,-54.28],[s*7.31,-54.21],[s*7.27,-31.68],[s*6.94,-13.27],[s*8.68,-5.46],[s*9.52,4.14]],13);
  }
  promenade([[-1.86,9.46],[-1.39,26.41],[-.13,41.34],[-.07,46.28],[-2.08,54.38],[-1.39,64.27],[-4.28,81.4],[-4.53,95.88],[4.33,95.32],[5.61,83.42],[1.49,64.41],[1.87,53.42],[1.34,36],[.02,30.52],[.09,24.35],[1.39,18.43],[1.45,8.87]],28);
  promenade([[6.81,8.61],[7.79,22.9],[7.26,40.73],[6.1,56.8],[3.89,55.89],[3.05,44.29],[6.41,32.29],[6.62,27.8],[5.52,20.35],[3.74,10.2]],12);
  promenade([[-5.78,8.09],[-5.23,30.1],[-6.91,40.9],[-6.8,46.75],[-6.32,54],[-3.4,55.14],[.82,47.2],[.79,41.1],[-2.87,30],[-1.88,10.73]],12);
  promenade([[-70,13.26],[-40,13.49],[-13.36,13.12],[-13.38,52.7],[-14.69,52.7],[-14.54,14.77],[-70,14.58]],20,gallery);
  promenade([[-27,73.41],[-3,71.79],[29,74.64],[27.3,90.05],[4.8,86.88],[-28.93,90.61]],16);
  for(const a of cast){
    if(a.young)a.look-=.174;
    if(a.dress&&a.kind!==11&&!a.young&&(a.z>66||a.path?.sections[0].z>71)&&a.seed%5<3){
      a.kind=8;a.radius+=.081;a.swatches.set(a.swatches.subarray(LINEN*4,LINEN*4+3),HAT*4);
    }else if(a.kind===2&&a.seed%7<1.15){
      a.kind=9;a.swatches.set(a.swatches.subarray(LINEN*4,LINEN*4+3),HAT*4);
    }
  }
  return {cast,hero};
}

function advance(a,time,dt,snap){
  const {sections,length}=a.path;
  const moving=a.hesitate?smooth(-.946,-.74,sin(.381*time+a.seed)):1;
  a.speed=dt?a.pace*moving:0;
  a.dist=(a.dist+dt*a.speed)%length;
  let i=0;while(sections[i].end<a.dist)i++;
  const q=sections[i],t=a.dist-q.start,w=a.lane+.095*sin(a.seed+.79*time);
  a.homeX=q.x+q.dx*t-q.dz*w;a.homeZ=q.z+q.dz*t+q.dx*w;
  const dir=atan2(q.dx,q.dz)+(1-moving)*.59*sin(a.seed);
  a.face=snap?dir:a.face+atan2(sin(dir-a.face),cos(dir-a.face))*(1-exp(-dt*7));
}

// The fixed parties take precedence; moving visitors yield in stable cast
// order, not camera-distance order. Use the same envelope for a bonnet and
// its petticoats. Never allow the pressure of a group to push one upstairs.
const trees=[[3.3,28],[-3.45,44],[-2.9,-24],[3.4,-40]];
const exhibits=[[-26,-6.45],[-43,6.2],[25,-6.15],[48,6.3]];
function clear(hall,a,x,z){
  const r=a.radius;
  if(!a.y){
    if(x>-11-r&&x< -7.15+r&&z>17.1-r&&z<36+r||x> -74-r&&x< -54.15+r&&z>7-r&&z<11+r)return false;
    if(x*x+z*z<(4.55+r)**2)return false;
    for(const [bx,bz] of exhibits)if(abs(x-bx)<4+r&&abs(z-bz)<2.7+r)return false;
    for(const [bx,bz] of trees)if((x-bx)**2+(z-bz)**2<(2.2+r)**2)return false;
  }
  if(a.backdrop)return true;
  return hall.valid(x,z,r);
}
function avoid(hall,cast){
  const bins=new Int32Array(256*128),links=new Int32Array(cast.length);
  const cell=(x,y,z)=>128*(64+floor(x*.62))+floor(z*.62)+48+(y?128*128:0);
  function project(a,x,z,amount){
    const key=cell(x,a.y,z);
    for(let j=-128;j<=128;j+=128)for(let k=-1;k<=1;k++){
      for(let n=bins[key+j+k];n>=0;n=links[n]){
        const b=cast[n],ax=x-b.x,az=z-b.z,rr=ax*ax+az*az,r=amount*(a.radius+b.radius);
        if(rr>=r*r)continue;
        const f=r/(sqrt(rr)||.001)-1;x+=ax*f;z+=az*f;
      }
    }
    a.tx=x;a.tz=z;
  }
  return function arrange(camera,p,dt,snap){
    bins.fill(-1);
    const eye=camera.position,px=p.x,pz=p.z,vx=eye.x-px,vz=eye.z-pz,len=vx*vx+vz*vz;
    const follow=p.visible&&len>.45&&len<43;
    for(let i=0;i<cast.length;i++){
      const a=cast[i],bx=a.homeX,bz=a.homeZ,y=a.y;
      let x=bx,z=bz;
      const dx=x-eye.x,dz=z-eye.z,near=abs(y+.98-eye.y)<2.22;
      if(near&&dx*dx+dz*dz<15.21){
        const d=hypot(dx,dz)||.001,f=smooth(3.86,2.22,d)*min(1.45,3.86-d);
        x+=f*dx/d;z+=f*dz/d;
      }
      if(p.visible&&abs(y-p.y)<1.5){
        const u=follow?sat(((x-px)*vx+(z-pz)*vz)/len):0;
        const qx=x-px-u*vx,qz=z-pz-u*vz,rr=qx*qx+qz*qz;
        if(rr<3.61){const d=sqrt(rr)||.001,f=smooth(1.9,.9,d)*max(0,1.426-d);x+=qx*f/d;z+=qz*f/d}
      }
      if(!a.backdrop){
        project(a,x,z,1.115);
        const f=snap?1:1-exp(-dt*5.53);
        x=bx+lerp(a.ox,a.tx-bx,f);z=bz+lerp(a.oz,a.tz-bz,f);
        project(a,x,z,.975);x=a.tx;z=a.tz;
      }
      const active=!snap&&a.allowed&&dt>0;
      if(active){
        const dd=(x-a.x)**2+(z-a.z)**2,step=dt*(a.path?2.5:1.82);
        if(dd>step*step){const f=step/sqrt(dd);x=lerp(a.x,x,f);z=lerp(a.z,z,f)}
      }
      // Slide along the edge of a bed rather than teleporting back onto
      // the unperturbed route as soon as one toe crosses the boundary.
      if(!clear(hall,a,x,z)){
        if(active&&clear(hall,a,x,a.z))z=a.z;
        else if(active&&clear(hall,a,a.x,z))x=a.x;
        else if(clear(hall,a,bx,bz)){
          let f=0,g=1;
          for(let n=0;n<5;n++){
            const t=(f+g)*.5;
            if(clear(hall,a,lerp(bx,x,t),lerp(bz,z,t)))f=t;else g=t;
          }
          x=lerp(bx,x,f);z=lerp(bz,z,f);
        }else {a.allowed=false;continue}
      }
      if(!a.backdrop){
        // If two people have been funnelled against an exhibit, slide the
        // yielding visitor around the other's shoulder, not through it.
        project(a,x,z,.936);
        if(a.tx!==x||a.tz!==z){
          if(clear(hall,a,a.tx,a.tz)){x=a.tx;z=a.tz}
          else{
            const tx=a.tx-x,tz=a.tz-z,k=hypot(tx,tz)||.001;
            const s=tx*(z-bz)-tz*(x-bx)>0?-1:1;
            for(const angle of [1.23,-1.23,1.57,-1.57]){
              const dx=tx*cos(angle)-tz*sin(angle)*s,dz=tz*cos(angle)+tx*sin(angle)*s;
              const m=sqrt(1.94/k);
              if(clear(hall,a,x+dx*m,z+dz*m)){x+=dx*m;z+=dz*m;break}
            }
          }
        }
      }
      if(a.path){
        // A second neighbour can occupy the escape side of a cluster.
        for(let pass=0;pass<3;pass++){
          project(a,x,z,.875);
          if((a.tx-x)**2+(a.tz-z)**2<.00001||!clear(hall,a,a.tx,a.tz))break;
          x=a.tx;z=a.tz;
        }
      }
      a.ox=x-bx;a.oz=z-bz;
      const distance=active?hypot(x-a.x,z-a.z):a.speed*dt;
      const pace=active?distance/dt:dt?a.speed:0;
      a.motion=lerp(a.motion,min(a.path?1.73:.403,pace),active?1-exp(-dt*17):1);
      a.step=(a.step+TAU*distance/(a.stride*a.height))%TAU;
      a.x=x;a.z=z;
      a.allowed=!(near&&(x-eye.x)**2+(z-eye.z)**2<2.3**2);
      if(p.visible&&abs(p.y-y)<1.65){
        const u=follow?sat(((x-px)*vx+(z-pz)*vz)/len):0;
        if((x-px-u*vx)**2+(z-pz-u*vz)**2<(a.radius+.29)**2)a.allowed=false;
      }
      if(a.allowed&&!a.backdrop){const key=cell(x,y,z);links[i]=bins[key];bins[key]=i}
    }
  };
}

function contacts(root,capacity){
  const size=48,pixels=new Uint8Array(size*size*4);
  for(let j=0;j<size*size;j++){
    const x=(j%size+.5)*2/size-1,y=(floor(j/size)+.5)*2/size-1;
    pixels[4*j+3]=Math.round(181*max(0,1-x*x-y*y)**2.12);
  }
  const map=new T.DataTexture(pixels,size,size);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  const mat=new T.MeshBasicMaterial({map,transparent:true,opacity:.67,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const batch=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),mat,3*capacity);
  batch.name='Soles and hems';batch.frustumCulled=false;batch.count=0;batch.renderOrder=-2;root.add(batch);
  const m=new M(),v=new V();
  function shadow(model,x,z,w,d){
    m.makeScale(w,1,d);m.setPosition(x,.009,z);m.premultiply(model);batch.setMatrixAt(batch.count++,m);
  }
  return {batch,draw(a,model){
    shadow(model,0,-.014,a.dress?1.59:1.08,a.dress?1.59:1.37);
    if(a.level===3)return;
    if(a.dress){shadow(model,0,-.037,1.23,1.22);return}
    for(let j=5;j<=11;j+=6){
      v.set(0,-A,.054).applyQuaternion(turn[j]).add(points[j]);
      const f=1-smooth(.021,.199,v.y);if(f>.04)shadow(model,v.x,v.z,.444*f,.663*f);
    }
  }};
}

export function visitors(root,ctx,hall){
  const {cast:all,hero}=population(hall),arrange=avoid(hall,all);
  const capacity=ctx.compact?116:184,data=new Float32Array(capacity*256);
  const table=new T.DataTexture(data,64,capacity,T.RGBAFormat,T.FloatType);
  const {silk,depth}=wardrobe(ctx,table),shadows=contacts(root,capacity),batches=[];
  const vp=new M(),planes=new T.Frustum(),sphere=new T.Sphere(new V(),1.24),model=new M(),size=new V(),at=new V(),spin=new Q(),up=new V(0,1,0);
  const selected=[],stats={people:0,triangles:0,near:0,middle:0,far:0};
  let last=-1;
  // Geometry is shared even between different scales and skin tones.
  for(let kind=0;kind<12;kind++){
    batches[kind]=[];
    for(const level of kind?[1,2,3]:[0]){
      const geom=tailor(kind,level),n=kind?capacity:1;
      const seat=new T.InstancedBufferAttribute(new Float32Array(n),1).setUsage(T.DynamicDrawUsage);
      geom.setAttribute('seat',seat);
      const m=new T.InstancedMesh(geom,silk,n);m.name=kind?'Visitors • '+kind+'/'+level:'Visitor • Player';
      m.customDepthMaterial=depth;m.frustumCulled=false;m.castShadow=level<3;m.receiveShadow=true;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.visible=false;m.count=0;root.add(m);
      batches[kind][level]={m,seat,cost:geom.index.count/3};
    }
  }
  function draw(a,state,selfie=false){
    const {time,reduced,demo,photo}=state;
    const {m,seat,cost}=batches[a.kind][a.level],i=m.count++,row=stats.people++;
    pose(a,time,reduced,selfie,demo);writePose(data,row*256,a.young);data.set(a.swatches,row*256+192);
    const blink=(time+a.seed)%(3.27+a.seed%2.44);
    data[row*256+252]=a.level<2&&!reduced&&!photo?smooth(0,.077,blink)*(1-smooth(.102,.206,blink)):0;
    at.set(a.x,a.y,a.z);spin.setFromAxisAngle(up,a.face);size.set(a.width,a.height,a.height);
    model.compose(at,spin,size);m.setMatrixAt(i,model);seat.array[i]=row;
    m.visible=true;a.visible=true;shadows.draw(a,model);stats.triangles+=cost;
    if(a.level<2)stats.near++;else if(a.level===2)stats.middle++;else stats.far++;
  }
  return {all,hero,stats,dispose(){table.dispose()},update(state){
    const {camera,time,player:p,reduced,selfie}=state,dt=min(.1,max(0,state.dt||0)),snap=last<0||abs(time-last)>.51;
    last=time;
    camera.updateWorldMatrix(true,false);planes.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const a of all){a.visible=false;if(a.path)advance(a,reduced?0:time,reduced?0:dt,snap)}
    arrange(camera,p,dt,snap);
    for(const row of batches)for(const b of row)if(b){b.m.count=0;b.m.visible=false}
    selected.length=0;shadows.batch.count=0;
    stats.people=stats.triangles=stats.near=stats.middle=stats.far=0;
    hero.visible=p.visible!==false;
    if(hero.visible){
      hero.x=p.x;hero.y=p.y||0;hero.z=p.z;hero.face=PI-p.yaw;hero.step=state.step||0;
      hero.speed=lerp(hero.speed,p.speed||0,snap?1:1-exp(-dt*23));hero.stride=TAU/(hero.speed>3.5?4.25:5.327)/hero.height;
      draw(hero,state,selfie);
    }
    // Mask the final positions, not the paths or the avoidance grid. A plate
    // can be exposed for a single frame, midway through a stride or camera cut.
    const {plate}=state,eye=camera.position;
    const dx=plate?plate.x-eye.x:0,dz=plate?plate.z-eye.z:0;
    const length=plate?hypot(dx,dz):0,inv=length?1/length:0;
    for(const a of all){
      if(!a.allowed)continue;
      if(plate&&(!a.y||eye.y>a.y-3.55)){
        const x=a.x-eye.x,z=a.z-eye.z;
        // Include the swept edge of a pointing hand, guide or parasol in
        // both the lens clearance and the taper (2 m at the exhibit).
        const reach=(a.action===1||a.kind===8?.81:.64)*max(a.width,a.height);
        if(x*x+z*z<(3.55+reach)**2)continue;
        const along=(x*dx+z*dz)*inv;
        if(along>0&&along<length+reach){
          const halfWidth=lerp(1.35,2,min(1,(along+reach)*inv));
          if(abs(x*dz-z*dx)*inv<halfWidth+reach)continue;
        }
      }
      sphere.center.set(a.x,a.y+.93*a.height,a.z);
      a.d=camera.position.distanceToSquared(sphere.center);
      if(a.d>(ctx.compact?107:159)**2||!planes.intersectsSphere(sphere))continue;
      selected.push(a);
    }
    selected.sort((a,b)=>a.d-b.d);selected.length=min(selected.length,capacity-stats.people);
    let reserve=0;
    const focal=min(3.8,max(.84,camera.projectionMatrix.elements[5]/1.63));
    // Allow for the contact plane and two soles per person, including the hero.
    const budget=(ctx.compact?112000:180000)-6*(selected.length+stats.people);
    for(const a of selected)reserve+=batches[a.kind][3].cost;
    // Buy the complete silhouettes first, then the middle group, then
    // spend the remaining budget where embroidery and faces are legible.
    let room=budget-reserve-stats.triangles;
    const portraits=min(ctx.compact?17300:33900,max(0,room*.48));
    for(const a of selected){
      const cut=batches[a.kind],upgrade=cut[2].cost-cut[3].cost;
      a.near=a.d<((a.level===1?8.92:8.25)*focal)**2;
      if(a.d<((a.level<3?23.85:21.69)*focal)**2&&room-upgrade>portraits){
        a.level=2;room-=upgrade;
      }else a.level=3;
    }
    for(const a of selected){
      const cut=batches[a.kind],upgrade=cut[1].cost-cut[a.level].cost;
      if(a.near&&room>=upgrade){a.level=1;room-=upgrade}
      draw(a,state);
    }
    for(const row of batches)for(const b of row)if(b?.m.visible){b.m.instanceMatrix.needsUpdate=true;b.seat.needsUpdate=true}
    shadows.batch.visible=shadows.batch.count>0;shadows.batch.instanceMatrix.needsUpdate=true;
    table.needsUpdate=true;
  }};
}
