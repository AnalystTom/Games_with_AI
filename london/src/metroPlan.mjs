// GTS7's fictional West End. One metric frame for rendering, pedestrians,
// cars, tills and cartography. +X east, -Z north. The Thames is kept at 1:1.
const {PI,abs,hypot,cos,sin}=Math;
export const cols=[-370,-240,-115,28],rows=[-429,-310,-198,-92];
export const tills=[
 {name:'Bossman’s',kind:'Groceries',district:'Old Street',code:'EC1',x:-50,z:-323,dir:1,total:1600,hue:'#ff9b57'},
 {name:'Needle Drop',kind:'Records',district:'Oxford Street',code:'W1',x:-288,z:-211,dir:1,total:2400,hue:'#f687bb'},
 {name:'Platform News',kind:'Newsagent',district:'King’s Cross',code:'N1',x:-157,z:-416,dir:-1,total:2000,hue:'#9bdfff'},
 {name:'Night Owl',kind:'Late café',district:'Soho',code:'W1',x:-162,z:-105,dir:1,total:1200,hue:'#ffd269'}
];
// Each icon marks a real door, not the centre of an inaccessible building.
export const points=[...tills.map(s=>({...s,z:s.z+1.9*s.dir})),
 {name:'King’s Cross',x:-198,z:-442},{name:'Primrose Hill',x:-308,z:-370},
 {name:'Piccadilly Circus',x:-246,z:-87},{name:'Old Street',x:-118,z:-313},
 {name:'Parliament Square',x:-161,z:51},{name:'Big Ben',x:8,z:12.95},
 {name:'Westminster Bridge',x:166,z:10.62},{name:'South Bank',x:333,z:10.6},
 {name:'London Eye',x:353,z:-272},{name:'Westminster Abbey',x:-194,z:97},
 {name:'Oxford Circus',x:-244,z:-195},{name:'Jubilee Square',x:-18,z:-347,district:'Old Street · EC1'}];
export const boxPhone={x:-23,z:-342};
export const inSquare=({x,z})=>x> -39&&x<4&&z< -322&&z> -377;
export function streetName(x,z){
 if(inSquare({x,z}))return 'Jubilee Square';
 if(x>75||z>-25&&x>-213)return '';
 if(z>-45)return x<-213?'Great George Street':'Westminster';
 if(z< -323&&x< -253)return 'Primrose Hill';
 if(z< -384)return x<-262?'Regent’s Park':'King’s Cross';
 if(x>15&&z>-209)return 'Victoria Embankment';
 if(z< -253)return x< -236?'Marylebone':x< -119?'Bloomsbury':'Old Street';
 if(z< -151)return abs(x+240)<26?'Oxford Circus':x< -98?'Oxford Street':'Holborn';
 if(x< -270)return 'Piccadilly';
 if(x< -204)return 'Piccadilly Circus';
 if(x< -124)return 'Soho';
 return z< -94?'Covent Garden':'Whitehall';
}
export function interior(x,z,loose=0){
 return tills.findIndex(s=>abs(x-s.x)<6+loose&&(z-s.z)*s.dir<loose&&(z-s.z)*s.dir>-10-loose);
}
export function atTill(p,near=false){
 if(p.jump?.air)return -1;
 return tills.findIndex(s=>{
  const u=abs(p.x-s.x),d=(s.z-p.z)*s.dir;
  return u<(near?1.25:1.94)&&d>=(near?5.39:4.31)&&d<6.57;
 });
}
export const rect=(x,z,X,Z)=>[[x,z],[X,z],[X,Z],[x,Z]];
export function townPlan(){
 const fronts=[],plots=[],walls=[],lanes=[];
 function front(a,b,c,d,yaw,style){
  const w=hypot(a-c,b-d);if(w<2.45)return;
  fronts.push({x:(a+c)/2,z:(b+d)/2,yaw,w,style});
 }
 const row=(x,X,z,style,dir=1)=>front(x,z,X,z,dir===1?0:PI,style);
 const side=(x,z,Z,style,dir)=>front(x,z,x,Z,dir*PI/2,style);
 function block(x,z,X,Z,style,{lane,corner,arcade}={}){
  plots.push([x,z,X,Z,style]);
  const shop=tills.find(s=>s.x>x&&s.x<X&&(s.z===z||s.z===Z));
  if(shop){
   // A continuous walkable footprint through a glazed frontage. The returns
   // beside the door match the shelving, the back wall is the counter lip.
   const a=shop.x,k=shop.dir,b=shop.z;
   walls.push(rect(x,z,a-2.35,Z),rect(a+2.35,z,X,Z),rect(a-2.35,b-k*6.46,a+2.35,k>0?z:Z));
   for(const s of [-1,1])walls.push(rect(a+1.8*s,b,a+2.36*s,b-k*.23));
  }else walls.push(rect(x,z,X,Z));
  for(const dir of [-1,1]){
   const b=dir<0?z:Z;
   const theme=lane===dir?'lane':style;
   const a=corner?.dir===dir?x+corner.w:x;
   if(dir===1&&arcade==='clock'){row(a,-39,b,theme);row(4,X,b,theme)}
   else if(shop?.dir===dir){row(a,shop.x-6,b,theme,dir);row(shop.x+6,X,b,theme,dir)}
   else row(a,X,b,theme,dir);
  }
  if(arcade!=='east')side(x,z+(corner?.dir===-1?corner.d:0),Z-(corner?.dir===1?corner.d:0),style,-1);
  if(arcade!=='west')side(X,z,Z,style,1);
 }
 // Two public mews cut across the middle of long blocks. They are pedestrian
 // space, not hidden transition triggers; you can walk, stop or double back.
 function mews(x,z,X,Z,style,f){
  const mid=z+(Z-z)*f;
  block(x,z,X,mid-3.66,style,{lane:1});block(x,mid+3.66,X,Z,style,{lane:-1});
  lanes.push([[x-3,mid],[X+3,mid]]);
 }
 // North to south. A park and three landmark corners replace regular bays.
 block(-227,-416,-128,-323,'rail');
 // Recess the block beside the grocer. The clock entrance and both side
 // arcades share the original mews; the whole southern edge is open.
 block(-102,-416,15,-376.88,'east',{lane:1,arcade:'clock'});
 block(-102,-369.56,-39,-323,'east',{lane:-1,arcade:'west'});
 block(4,-369.56,15,-323,'east',{lane:-1,arcade:'east'});
 lanes.push([[-105,-373.22],[18,-373.22]]);
 block(-357,-297,-253,-211,'west');
 mews(-227,-297,-128,-211,'west',.54);
 block(-102,-297,15,-211,'east',{corner:{dir:-1,w:34,d:34}});
 mews(-357,-185,-253,-105,'west',.43);
 block(-227,-185,-128,-105,'west',{corner:{dir:1,w:36,d:32}});
 block(-102,-185,-47,-105,'royal');block(-39,-185,15,-105,'east');
 lanes.push([[-43,-188],[-43,-102]]);
 block(-357,-79,-253,-28,'royal');block(-227,-79,-128,-18,'royal');
 block(-102,-76,-68,-15,'royal');
 // The eastern frontage here is the original Portcullis House arcade.
 row(-383,-298,-449,'rail');row(-106,41,-449,'east');
 side(-383,-449,-307,'rail',1);side(-383,-307,-151,'west',1);side(-383,-151,0,'royal',1);
 walls.push(rect(-446,-547,-383,11),rect(-419,-536,49,-449));
 for(const [a,b] of [[-416,-323],[-297,-211],[-185,-105]]){
  const east=50+(a< -330?8:a< -230?2:0);
  block(41,a,east,b,a< -199?'east':'royal');
 }
 return {fronts,plots,walls,lanes};
}
export const parkTop=(x,z)=>{
 if(x<=-357||x>=-253||z<=-416||z>=-323)return 0;
 return 11.1*sin((x+357)*PI/104)**2*sin((z+416)*PI/93)**2;
};
export function cityLines(plan){
 const paths=[],traffic=[];
 const walk=(points,count,spread=.46)=>paths.push({points,count,spread});
 for(const z of rows)for(const k of [-1,1]){
  for(let i=0;i<3;i++)walk([[cols[i]+11,z+9.77*k],[cols[i+1]-11,z+9.77*k]],z===-198?6:z===-310?5:4);
 }
 for(const x of cols)for(const k of [-1,1]){
  for(let j=0;j<4;j++)walk([[x+9.87*k,rows[j]+11],[x+9.87*k,(rows[j+1]??-17)-11]],2,.38);
 }
 walk([[-298,-443],[-111,-443]],9);
 for(const line of plan.lanes)walk(line,2);
 walk([[-351,-372],[-307,-369],[-257,-367]],4);
 walk([[-220,11.12],[52,10.67],[291,10.71],[394,11.66]],18,.54);
 walk([[-203,-11.14],[291,-10.61],[398,-11.26]],17,.54);
 walk([[327,-14],[330,-84],[332,-180],[355,-285]],8);
 walk([[-189,15],[-186,78],[-124,73],[-125,14]],7);
 // Closed loops turn at actual corners rather than crossing orthogonal flows.
 // With a left-hand offset the outer circuit is clockwise in screen space.
 const loop=(x,z,X,Z,k,count,speed,fleet)=>{
  const p=[],r=10+2.42*k;
  for(const [a,b,start] of [[X-10,z+10,-PI/2],[X-10,Z-10,0],[x+10,Z-10,PI/2],[x+10,z+10,PI]]){
   for(let j=0;j<=10;j++){const q=start+PI*j/20;p.push([a+r*cos(q),b+r*sin(q)])}
  }
  p.push(p[0]);if(k<0)p.reverse();traffic.push({points:p,count,speed,fleet});
 };
 const fleet=['bus','cab','car','car','cab'];
 for(const k of [1,-1]){
  const bridge=[[-202,-2.1*k],[512,-2.1*k]];if(k<0)bridge.reverse();
  traffic.push({points:bridge,count:9,speed:k>0?8.9:10.2,fleet});
  loop(-370,-429,28,-92,k,17,k>0?8.34:7.51,fleet);
  loop(-240,-310,-115,-198,k,7,k>0?7.58:8.73,['cab','car','bus','car']);
  const link=(a,b,count,speed)=>traffic.push({points:k>0?[a,b]:[b,a],count,speed,fleet:['car','cab','car']});
  for(const z of [-310,-198]){
   link([-370,z-2.64*k],[-240,z-2.64*k],3,6.75);
   link([-115,z-2.64*k],[28,z-2.64*k],4,7.23);
  }
  for(const x of [-240,-115]){
   link([x-2.79*k,-8],[x-2.79*k,-198],4,7.95);
   link([x-2.79*k,-310],[x-2.79*k,-429],2,7.25);
  }
 }
 return {paths,traffic};
}
