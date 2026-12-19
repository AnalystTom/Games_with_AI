import {Vector3} from 'three';
import {places} from './walks.mjs';

// Film negatives live in memory for the duration of the walk. Keep a copy of
// the pixels, not the WebGL canvas: switching districts mustn't replace them.
export function subject(world){
  const {camera,away}=world;
  const card=away.art.postcard;
  if(!card)return null;
  const look=new Vector3(...card.at);
  if(camera.position.distanceTo(look)>card.range)return null;
  look.project(camera);
  return look.z>0&&look.z<1&&Math.abs(look.x)<.93&&Math.abs(look.y)<.93?card.name:null;
}
export function expose(trip,screen,name){
  const scale=Math.min(1,1200/Math.max(screen.width,screen.height));
  const frame=document.createElement('canvas');
  frame.width=Math.round(screen.width*scale);frame.height=Math.round(screen.height*scale);
  const c=frame.getContext('2d',{alpha:false});
  c.imageSmoothingQuality='high';c.drawImage(screen,0,0,frame.width,frame.height);
  trip.stamps.set(trip.area,{frame,name,time:trip.showingTime});
}
export function contactSheet(stamps,save){
  if(!Object.keys(places).every(key=>stamps.has(key)))return;
  const portrait=[...stamps.values()].every(s=>s.frame.height>s.frame.width);
  const print=document.createElement('canvas');print.width=1920;print.height=portrait?2826:1430;
  const ctx=print.getContext('2d',{alpha:false});
  ctx.fillStyle='#f6f0dc';ctx.fillRect(0,0,print.width,print.height);
  ctx.fillStyle='#141c23';ctx.font='83px Sign, sans-serif';ctx.fillText('FOUR WALKS IN LONDON',62,114);
  ctx.font='24px Mono, monospace';ctx.textAlign='right';ctx.fillText('GTS7    /    LONDON',1858,110);
  ctx.textAlign='left';ctx.imageSmoothingQuality='high';
  Object.entries(places).forEach(([key,location],i)=>{
    const {frame,name,time}=stamps.get(key),w=881,h=portrait?1201:503;
    const x=62+(i%2)*913,y=163+Math.floor(i/2)*(h+98);
    const scale=Math.max(w/frame.width,h/frame.height);
    ctx.drawImage(frame,(frame.width-w/scale)/2,(frame.height-h/scale)/2,w/scale,h/scale,x,y,w,h);
    ctx.fillStyle='#121b25';ctx.fillRect(x,y+h+16,43,38);
    ctx.fillStyle=location.line;ctx.font='bold 21px Mono,monospace';ctx.fillText('0'+(i+1),x+8,y+h+43);
    ctx.fillStyle='#151d28';ctx.font='bold 28px Sans, sans-serif';ctx.fillText(location.name,x+59,y+h+45,340);
    ctx.textAlign='right';ctx.font='21px Mono,monospace';ctx.fillText(name+'   /   '+time,x+w,y+h+44,460);ctx.textAlign='left';
  });
  ctx.fillStyle='#444441';ctx.font='18px Sans,sans-serif';ctx.fillText('Photographed in GTS7 London   /   Map data © OpenStreetMap contributors, ODbL 1.0',62,print.height-49);
  print.toBlob(b=>{if(b)save(b,'Four walks in London.jpg','image/jpeg')},'image/jpeg',.966);
}

export function destinations(world,pack){
  const {trip}=world;
  const panels=Object.entries(places).flatMap(([key,loc])=>{
    if(!world.artists.walks[key])return [];
    const stamp=trip.stamps.get(key),photo=pack.resources['view-'+key];
    if(stamp&&!stamp.thumbnail)stamp.thumbnail=stamp.frame.toDataURL('image/jpeg',.78);
    const thumb=stamp?.thumbnail||(photo&&'data:image/webp;base64,'+photo[1]);
    const img=thumb?`<img alt="" decoding="async" src="${thumb}">`:'';
    return [`<button class="destination" data-travel="${key}" style="--line:${loc.line}" aria-label="${loc.name} · ${loc.title}">${img}<span class="ticket">${loc.code}${stamp?' &nbsp; ✓':''}</span><strong>${loc.name}<small>${loc.title}</small></strong></button>`];
  });
  if(!panels.length)return '';
  return `<div class="destinations">${panels.join('')}</div>`;
}

// Rasterise a small local street plan once on arrival, rather than re-tessellate
// thousands of survey polygons on every animation tick of the compass.
export function streetPlan(away){
  const data=away.data,park=away.key==='hill';
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1670;
  const c=canvas.getContext('2d');c.translate(835,835);c.scale(1.5,1.5);
  c.fillStyle=park?'#416550':'#3c474d';c.fillRect(-570,-570,1140,1140);
  function ring(p){c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath()}
  for(const [polygons,colour] of [[data.grass,'#416650'],[data.street,'#929d9e']]){
    c.fillStyle=colour;
    for(const p of polygons){c.beginPath();for(const r of p)ring(r);c.fill('evenodd')}
  }
  c.lineCap='round';c.lineJoin='round';c.strokeStyle=park?'#99a781':'#6f7878';c.lineWidth=park?3.7:2.3;
  for(const path of data.paths){c.beginPath();for(const pt of path)c.lineTo(...pt);c.stroke()}
  const omit=new Set(away.art.omit||[]);
  for(const [id,h,style,line] of data.buildings){
    if(omit.has(id))continue;
    c.fillStyle=h>23?'#5e6868':'#535e62';c.beginPath();ring(line);c.fill();
  }
  c.fillStyle='#987d61';
  for(const line of away.art.blocks||[]){if(!line.length)continue;c.beginPath();ring(line);c.fill()}
  if(park){
    c.fillStyle='#315742';
    for(const [x,z,h] of away.art.trees||[]){c.beginPath();c.arc(x,z,h*.235,0,Math.PI*2);c.fill()}
  }
  const [x0,z0,x1,z1]=away.district.extent;
  c.beginPath();c.rect(-560,-560,1120,1120);c.rect(x0,z0,x1-x0,z1-z0);c.fillStyle='#0b182286';c.fill('evenodd');
  c.strokeStyle='#e8f1f259';c.lineWidth=1.4;c.setLineDash([5,6]);c.strokeRect(x0,z0,x1-x0,z1-z0);
  // Match the on-foot route from the collision tests in the local frame.
  const trail=new Path2D();
  for(const [i,[x,z]] of (away.art.route||[]).entries())i?trail.lineTo(x,z):trail.moveTo(x,z);
  return {canvas,trail,x:(x0+x1)/2,z:(z0+z1)/2,k:Math.min(916/(x1-x0),532/(z1-z0))};
}
