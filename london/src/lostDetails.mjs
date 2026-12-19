// Things you see from a boat: river-facing service rooms, small balconies,
// projecting bucket arms and linens. Facades are intentionally not identical
// to the more carefully kept fronts on the shopping street.
import {dice,PI,choose,shade} from './lostMesh.mjs';

const rope=0x755735;
export function riverSide(rear,w,H,h,trim,mode,id) {
  const r=dice(Math.round(w*10000)+id),wood=shade(trim,1.23);
  const shutter=choose(r,[0x75432d,0x485d55,0x743728,0x6e4e29,0x78603b]);
  const y=H+h*.536;
  if(mode%3===0 || mode===5) {
    for(const k of [-1,1])rear.brace('wood',wood,.064,.138,k*(w*.5-.119),.421,k*.49,H-.139,.124,45);
    for(const k of [-1,1])rear.brace('wood',wood,.066,.135,k*(w*.5-.165),H+h-.16,k*(w*.5-.642),H+.167,.123,45);
  }
  if(mode%3===0) {
    // Frames for the splayed shutters, opening from the river casements.
    const g=rear.sub(0,.181);
    for(const k of [-1,1]) {
      const a=g.sub(k*w*.296,.068,-k*r(.147,.804));
      a.box('wood',shutter,k*w*.081,y,0,w*.163,h*.54,.073,31);
      for(const s of [-1,1])a.box('wood',wood,k*w*.081,y+s*h*.153,.044,w*.159,.078,.059,29);
    }
  }
  if(id%4===0 || id===7) {
    const platform=rear.sub(0,.152);
    const b=H+.163,L=w*.74;
    platform.box('wood',wood,0,b,.554,L,.169,1.204);
    for(const k of [-1,1]) {
      const end=platform.sub(k*L*.467,0,PI/2);
      end.brace('wood',wood,0,.137,0,b-1.034,-1.041,b-.043,.156);
      end.box('wood',wood,-.593,b+.892,0,1.177,.113,.137);
    }
    platform.box('wood',wood,0,b+.903,1.116,L+.139,.125,.141);
    for(let j=-4;j<=4;j++)platform.box('wood',wood,j*L*.117,b+.467,1.116,.091,.883,.087,15);
    if(id===7) {
      // Boards of a small enclosed service bay, over the river.
      platform.box('wood',0x75604a,0,b+1.093,.623,L*.421,2.168,1.281,13);
      platform.box('roof',0x544936,0,b+2.183,.678,L*.523,.138,1.482);
      platform.front('glass',0x817566,0,b+1.413,1.276,.607,.472);
    }
  }
  if((id+mode)%3===0) {
    const x=w*.38*(mode%2?-1:1),g=rear.sub(x,.135,PI/2),t=H+h-.328,b=r(-3.05,.271);
    g.box('wood',wood,-1.161,t,0,2.327,.113,.131);
    g.brace('wood',wood,0,.119,-.012,t-.873,-1.207,t,.11);
    g.box('wood',rope,-2.141,(t+b)/2,0,.024,t-b,.024,15);
    g.lathe('wood',0x896148,-2.141,0,[[.147,b-.33],[.198,b+.003]],8);
    g.lathe('metal',0x383331,-2.141,0,[[.207,b-.061],[.207,b-.018]],8,1,false);
  }
  if(id%3===1) {
    const t=H+2*h-.201,span=.847*w;
    for(const k of [-1,1])rear.box('wood',wood,k*span*.5,t,.876,.081,.091,1.662,31);
    const high=u=>t-.266+.266*Math.pow(2*u-1,2);
    const laundry=[0xf0e3c9,0xbab395,0xced3cc,0xae8e76,0xe7dcc1,0xb6b4ab];
    for(let i=0;i<5;i++) {
      const l=i/5,L=l+.2,a=(l-.5)*span,b=(L-.5)*span;
      rear.brace('wood',rope,1.503,.028,a,high(l),b,high(L),.029,13);
      if(r()<.25)continue;
      const d=r(.548,1.296),c=choose(r,laundry);
      for(let k=0;k<3;k++) {
        const x=a+.07+(b-a-.12)*k/3,X=x+(b-a-.12)/3,u=high(l)+k*(high(L)-high(l))/3,v=u+(high(L)-high(l))/3;
        const z=k=>1.557+.142*(k%2);
        rear.q('lime',c,[[x,u-d,z(k)],[X,v-d,z(k+1)],[X,v,1.502],[x,u,1.502]],null,[.934,.86,1,1]);
      }
    }
  }
}
// Compact window boxes on selected upper floors. Nothing projects into the
// collision envelope below. Rosemary, marigolds and box, not tropical leaves.
export function garden(f,x,b,w,seed) {
  const r=dice(seed),g=f.sub(x,.354),W=Math.min(w,1.638);
  g.box('wood',0x8c5736,0,b-.147,.11,W,.253,.322);
  g.box('wood',0xaf774e,0,b-.041,.11,W+.052,.077,.395,31);
  for(const k of [-1,1])g.box('metal',0x443322,k*W*.35,b-.128,.216,.055,.28,.168,31);
  for(let j=0;j<63;j++) {
    const u=r(-W*.48,W*.48),z=r(.078,.278),h=r(.1,.277),dx=r(-.13,.13),dy=r(-.238,.027),c=choose(r,[0x596837,0x8e8938,0x899046,0x526530,0x334f21]);
    const p=[u+dx,b+h+dy,z+.147];
    g.q('lime',c,[[u-.043,b-.03,z],[u+.038,b-.03,z],p]);
    if(j%5===0)g.disc('lime',j%2?0xfaad2c:0xf2d4a2,p[0],p[1],p[2],.046,5);
  }
}
