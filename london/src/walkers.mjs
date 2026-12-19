// A pair of passing lanes follows each authored desire line. A pedestrian can
// step out of the lane to pass someone, but must stay on a walkable surface.
import {rng,clamp} from './city.mjs';
const {hypot,atan2,cos,sin,exp}=Math;

function route(points){
  const segments=[];let length=0;
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z,n=hypot(dx,dz);
    if(n<.01)continue;
    segments.push({x,z,dx:dx/n,dz:dz/n,start:length,end:length+n});length+=n;
  }
  return {segments,length};
}
export class HighStreet {
  constructor({key,art,district}){
    const r=rng(279013); this.all=[];this.district=district;
    for(const line of art.paths||[]){
      const {length:L,segments}=route(line.points);if(!segments.length)continue;
      for(let i=0;i<line.count&&this.all.length<240;i++){
        const dir=i%2===0?1:-1;
        const shop=key==='oxford'&&r()<.65;
        this.all.push({id:this.all.length,L,segments,dir,dist:(i+.22+.55*r())*L/line.count,
          speed:line.still?0:(.924+.716*r())*(key==='kings'?1.15:key==='hill'?.83:1),
          spread:line.spread??.56,bias:(r()-.5)*.31,phase:6.28*r(),shop,
          train:key==='kings'&&r()<.31,pause:!!line.still,face:line.yaw,visible:false});
      }
    }
    // A fraction travel in pairs rather than a second identical, independent
    // lane. Keep the two speeds equal and the companions slightly out of step.
    const target=key==='oxford'?240:key==='kings'?191:key==='old'?165:104;
    const original=this.all.slice();
    for(let j=0;j<original.length&&this.all.length<target;j+=3){
      const a=original[j];if(a.pause||a.spread<.37||a.L<29)continue;
      this.all.push({...a,id:this.all.length,dist:clamp(a.dist+.16*a.dir,0,a.L),
        bias:a.bias+a.dir*(.76+.12*r()),phase:r()*6.28,shop:key==='oxford'&&r()<.82,train:key==='kings'&&r()<.38});
    }
  }
  update({dt,time,player:p,camera}){
    const district=this.district,eye=camera.position;
    const dx=eye.x-p.x,dz=eye.z-p.z,len=dx*dx+dz*dz;
    const follow=p.visible&&len>.4&&len<37;
    const lens=camera.matrixWorld.elements;
    const eyeX=eye.x-.66*lens[8],eyeZ=eye.z-.66*lens[10];
    const bins=new Map();
    for(const person of this.all){
      const a=person;
      a.dist+=dt*a.speed*a.dir;
      if(a.dist>a.L||a.dist<0){a.dir*=-1;a.dist=clamp(a.dist,0,a.L)}
      const s=a.segments.find(k=>a.dist<=k.end)||a.segments.at(-1),t=a.dist-s.start;
      const x=s.x+s.dx*t,z=s.z+s.dz*t;
      const yaw=a.pause?(a.face??atan2(s.dz,-s.dx)+(a.phase>3?Math.PI:0))+.18*sin(a.phase+.43*time):atan2(s.dx*a.dir,-s.dz*a.dir);
      if(a.yaw===undefined||!dt||!a.visible)a.yaw=yaw;
      else a.yaw+=atan2(sin(yaw-a.yaw),cos(yaw-a.yaw))*(1-exp(-dt*7.8));
      const base=a.pause?0:a.dir*a.spread+a.bias+.107*sin(a.phase+time*.739);
      let offset=base;
      if((p.x-x)**2+(p.z-z)**2<56){
        const u=follow?clamp(((x-p.x)*dx+(z-p.z)*dz)/len):0;
        const rx=p.x+u*dx-x,rz=p.z+u*dz-z,axis=rx*s.dx+rz*s.dz,across=rz*s.dx-rx*s.dz;
        const reach=clamp((3.65-axis*axis)/2.78),gap=offset-across;
        if(Math.abs(gap)<.95)offset+=reach*(.95-Math.abs(gap))*(gap>0?1:-1);
      }
      // Give people at the front of a queue room to step out of a photograph.
      // Keep a continuous lateral preference rather than flipping at the lens.
      const vx=eyeX-x,vz=eyeZ-z;
      if(vx*vx+vz*vz<8.4){
        const along=vx*s.dx+vz*s.dz,cross=vz*s.dx-vx*s.dz;
        const gap=offset-cross;
        if(Math.abs(gap)<1.18){
          const sign=Math.abs(gap)<.21?(a.offset??base)>=cross?1:-1:Math.sign(gap);
          offset+=clamp((3.28-along*along)/2.29)*(1.18-Math.abs(gap))*sign;
        }
      }
      // Stable ordering (not camera distance) keeps the same person yielding.
      const cellX=Math.floor(x/2.4),cellZ=Math.floor(z/2.4);
      for(let i=cellX-1;i<=cellX+1;i++)for(let j=cellZ-1;j<=cellZ+1;j++){
        const near=bins.get(i*2048+j);if(!near)continue;
        for(const b of near){
          const along=(b.x-x)*s.dx+(b.z-z)*s.dz;if(Math.abs(along)>.94)continue;
          const gap=offset+(b.x-x)*s.dz-(b.z-z)*s.dx;
          const pass=Math.sqrt(Math.max(0,.468-along*along*.65));
          if(Math.abs(gap)<pass)offset+=(pass-Math.abs(gap))*(gap>=0?1:-1);
        }
      }
      offset=clamp(offset,base-1.42,base+1.42);
      if(a.visible&&dt)offset=a.offset+(offset-a.offset)*(1-exp(-dt*9.24));
      const valid=q=>district.valid(x-s.dz*q,z+s.dx*q,.127);
      if(!valid(offset)){
        const next=[base,0,-base,.84,-.84].find(valid);
        if(next===undefined){a.visible=false;continue}
        offset=next;
      }
      a.offset=offset;a.x=x-s.dz*offset;a.z=z+s.dx*offset;a.y=district.ground(a.x,a.z);
      const closest=follow?clamp(((a.x-p.x)*dx+(a.z-p.z)*dz)/len):0;
      const clear=(a.x-p.x-closest*dx)**2+(a.z-p.z-closest*dz)**2;
      a.visible=(!p.visible||clear>.278)&&(a.x-eyeX)**2+(a.z-eyeZ)**2>.59;
      const k=cellX*2048+cellZ;
      if(!bins.has(k))bins.set(k,[]);
      bins.get(k).push(a);
    }
    return this.all;
  }
}
