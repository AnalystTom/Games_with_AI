// Only inside the open shops. The host owns the player and street crowd.
// All keepers, including their little white caps and collars, share a draw.
import {dice,PI,TAU,choose,shade} from './lostMesh.mjs';
const coats=[0x764329,0x454b49,0x3d5558,0x8c4230,0x625536,0x685549,0x514340,0x633936,0x3c3e38];
const linen=[0xe3d8bd,0xf0e0c6,0xcfbea3,0xcebc94];
const skin=[0xc68c66,0xc48a6c,0xb37a5b,0xd59a77,0xaa7658,0x865038];
function keeper(f,r,coif) {
  const m='lime',jacket=choose(r,coats),shirt=choose(r,linen),face=choose(r,skin),hair=choose(r,[0x453527,0x3c2a1a,0x251c17,0x714d33,0x987957]);
  const hatColour=choose(r,[0x4e3b2e,0x362a20,0x362e27,0x322a25,0x292b27]);
  const round=(c,x,z,p,n=9,ratio=1)=>f.lathe(m,c,x,z,p,n,ratio);
  round(jacket,0,0,[[.214,.631],[.165,1.006],[.203,1.228],[.19,1.348],[.125,1.402]],12,.787);
  round(0x352216,0,0,[[.178,.983],[.175,1.034]],12,.851);
  f.box(m,0xc29857,0,1.013,.154,.071,.044,.019,31);
  for(let j=0;j<5;j++)f.disc(m,0xc19755,0,1.061+.055*j,.163,.012,5);
  if(coif||r()<.39) {
    f.q(m,shirt,[[-.115,1.014,.147],[.114,1.014,.147],[.14,1.318,.174],[-.14,1.318,.174]]);
    f.front(m,shirt,0,.934,.153,.365,.161);
  }
  round(face,0,.015,[[.075,1.361],[.072,1.534]],7);
  round(shirt,0,.011,[[.211,1.315],[.225,1.341],[.098,1.433]],12,.828);
  for(let j=0;j<24;j++) {
    const a=j*TAU/24,b=(j+1)*TAU/24;
    f.q(m,shade(shirt,j%2?.73:1),[[.222*Math.sin(a),1.348,.192*Math.cos(a)],[.224*Math.sin(b),1.348,.192*Math.cos(b)],[.091*Math.sin(b),1.423,.079*Math.cos(b)],[.091*Math.sin(a),1.423,.079*Math.cos(a)]]);
  }
  for(const k of [-1,1]) {
    f.q(m,shirt,[[k*.139,1.255,.159],[k*.013,1.295,.174],[0,1.408,.117],[k*.165,1.352,.113]]);
    const u=k*.226;
    round(jacket,u,0,[[.072,1.059],[.084,1.155],[.092,1.264],[.076,1.331],[.035,1.364]],7,1.162);
    const arm=f.sub(u,.025,PI/2+k*.37);
    arm.brace(m,shade(jacket,1.097),0,.119,0,1.093,-.218,.996,.124);
    arm.brace(m,shirt,0,.11,-.212,.996,-.265,.982,.108);
    arm.brace(m,face,0,.087,-.253,.982,-.364,.979,.073);
  }
  const a=f.sub(0,.016,r(-.47,.47));
  a.lathe(m,face,0,.013,[[.054,1.422],[.085,1.471],[.103,1.567],[.093,1.644],[.042,1.681]],12,1.039);
  a.lathe(m,hair,0,-.029,[[.064,1.428],[.113,1.513],[.112,1.614],[.085,1.685]],10,1.006);
  for(const k of [-1,1]) {
    a.lathe(m,hair,k*.093,-.016,[[.026,1.43],[.041,1.517],[.033,1.619]],6,1.51);
    a.lathe(m,face,k*.103,.029,[[.012,1.485],[.017,1.525],[.01,1.55]],5);
    a.brace(m,hair,.12,.004,k*.018,1.561,k*.057,1.565,.009,1);
    a.front(m,0x442d24,k*.034,1.547,.117,.022,.007);
    a.front(m,0x962b1e,k*.049,1.507,.115,.009,.004);
  }
  a.q(m,shade(face,.89),[[0,1.558,.123],[-.015,1.508,.119],[.009,1.505,.148],[.017,1.509,.114]]);
  a.front(m,0x8c513d,0,1.478,.108,.049,.009);
  if(!coif && r()<.71){
    a.lathe(m,hair,0,.069,[[.037,1.357],[.078,1.451],[.081,1.473]],9,.67);
    for(const k of [-1,1])a.brace(m,hair,.131,.011,0,1.495,k*.051,1.481,.016,1);
  }
  if(coif) {
    a.lathe(m,shirt,0,-.029,[[.123,1.598],[.123,1.635],[.088,1.697],[.045,1.717]],10,1.178);
    for(const k of [-1,1])a.q(m,shirt,[[k*.069,1.412,-.06],[k*.128,1.538,.085],[k*.121,1.617,.089],[k*.056,1.577,-.163]]);
  } else if(r()<.57) {
    const w=r(.187,.237),h=r(1.731,1.817);
    a.lathe(m,hatColour,0,0,[[.086,1.606],[w,1.605],[w*.98,1.619],[.128,1.626],[.092,h]],14);
    a.lathe(m,0x8d6344,0,0,[[.131,1.628],[.122,1.669]],14);
    a.box(m,0xd7ae6b,.08,1.652,.094,.041,.029,.021,31);
  } else a.lathe(m,hatColour,0,.006,[[.107,1.613],[.161,1.625],[.123,1.684],[.072,1.703]],9);
}
export function shopkeepers(work) {
  const r=dice(1036);
  for(const [x,z,angle] of work.stalls)keeper(work.frame(x,z,angle,.892),r,r()<.53);
  work.flush('Keepers');
}
