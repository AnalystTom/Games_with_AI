// Shared setting-out for the masonry, timber piles, foam field and wherry.
// Unequal stations and widths are a model of the historic pinch points,
// not measurements of individual medieval foundations. Metres.
export const stations=[-141,-127,-114,-100,-86,-72,-58,-43,-28,-14,0,14,28,41.5,55,69,84,98,112,126,141];
export const widths=[4,6.2,4.65,5.69,4.22,6.4,5.1,4.23,5.3,6.77,4.61,4.47,5.61,4.41,5.36,6.25,5.15,4.11,5.6,5.04,4];
export const head=1.38;
// Make the upstream plateau continuous from before the ride's first frame.
export const upstreamStart=-42,upstreamEnd=-24;
export const starlings=stations.map((z,i)=>{
 const half=widths[i]*.5+.992;
 return [z,half,(z===-14?20.884:8.555)+half+.14];
});
