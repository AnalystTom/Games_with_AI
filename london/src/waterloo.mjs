// The landing, linkspans and approach to the Eye share one coordinate
// transform. Dimensions in local metres: centre X,Z and full width, length.
export const rotation=.07286,baseX=323,baseZ=-283;
export const pontoons=[[-50.88,-3.96,10.11,92.81],[-47.05,71.3,3.44,39.6],[-48.8,46.53,5.82,12.37]];
const decks=[...pontoons,[2.21,0,22.37,62.84],[-16.1,-34,60,4.1],[-16.1,34,60,4.1]];
const c=Math.cos(rotation),s=Math.sin(rotation);
export function pierSpace(x,z){
 if(x<240||z> -155||z< -364)return 100;
 const u=(x-baseX)*c+(z-baseZ)*s,v=(z-baseZ)*c-(x-baseX)*s;
 let d=100;
 for(const [a,b,w,h] of decks)d=Math.min(d,Math.hypot(Math.max(0,Math.abs(a-u)-w*.5),Math.max(0,Math.abs(b-v)-h*.5)));
 return d;
}
