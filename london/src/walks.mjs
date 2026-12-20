// The Tube links separate metric maps. They share the daylight, lens, traveller,
// vehicle fleet and the current session's photographs, not the Thames water plane.
import * as T from 'three';
import {District, streets} from './city.mjs';
import {shoppingTrail} from './list.mjs';
import {setPieces} from './nightProps.mjs';
import {response} from './blueLights.mjs';

export const places = {
  oxford: {name:'Oxford Street', code:'W1', line:'#ff5953', times:['15:25','12:18','17:12','16:43'], weather:2, title:'Christmas rush', copy:'December. Follow the stars through the last shopping rush before Christmas.'},
  kings: {name:'King’s Cross', code:'N1C', line:'#6fc9ff', times:['17:32','13:32','20:12','18:43'], weather:0, title:'The station clock', copy:'September. Walk from the great train sheds towards St Pancras.'},
  old: {name:'Old Street', code:'EC1', line:'#e2c7ff', weather:2, title:'City lights', copy:'August. Explore the station, glass towers and streets of Shoreditch.'},
  hill: {name:'Primrose Hill', code:'NW1', line:'#d4f57c', times:['20:24','14:18','22:49','19:53'], weather:0, title:'Above the trees', copy:'High summer. Climb to the summit for a view across London.'}
};

export function coordinates([lat,lon,theta],x,z){
  const c=Math.cos(theta),s=Math.sin(theta);
  return [lat-(s*x+c*z)/111257,lon+(c*x-s*z)/69435];
}

export class Neighbourhood extends District {
  constructor(data,key,art){
    super(data);
    this.key=key;
    this.art=art;
    this.name=art.name??places[key].name;
    this.extent=art.bounds||[-200,-180,200,180];
    for(const ring of art.blocks||[])this.block(ring);
    this.blockers.push(...art.blockers||[]);
  }
  valid(x,z,r=.26){
    const [west,north,east,south]=this.extent;
    if(!(x>=west+r&&z>=north+r&&x<=east-r&&z<=south-r))return false;
    return (!this.art.valid||this.art.valid(x,z,r))&&!this.obstacle(x,z,r);
  }
  ground(x,z){return this.art.ground?this.art.ground(x,z):super.ground(x,z)}
  region(){return this.name}
}

// Only one outer neighbourhood needs to be resident. Sky, cast, fleet and the
// three pavement materials are shared with the original chapter and never freed.
export function neighbourhood(key,artist,data,ctx,buildTrees,buildShop,nightUnit,archive=false){
  const scene=new T.Group(), owned=new Set();scene.name=places[key]?.name||'Crystal Palace';
  const local={...ctx,stats:{},tex(name){const tex=ctx.tex(name);owned.add(tex);return tex}};
  const art=artist(scene,local,data);
  if(!art.views?.length)throw Error('Missing arrival point: '+key);
  const shop=key==='old'?buildShop?.(scene,local):null;
  if(shop){art.blocks.push(...shop.blocks||[]);art.blockers.push(...shop.blockers||[]);}
  const district=new Neighbourhood(data,key,art);
  local.district=district;
  if(key!=='hill'&&key!=='crystal'){
    const omit=new Set(art.omit||[]);
    streets(scene,local,district,{skylineOmit:{includes:id=>omit.has(id)}});
  }
  const trees=art.noTrees?[]:art.trees||data.trees.filter(([x,z])=>district.ground(x,z)===0&&!district.obstacle(x,z,.23));
  for(const [x,z] of trees)district.blockers.push([x,z,.184]);
  const canopy=trees.length?buildTrees?.(scene,local,trees):null;
  art.attach?.(district);
  const trail=key==='oxford'?shoppingTrail(scene,district):null;
  const props=archive&&shop?setPieces(scene,district):null;
  const unit=shop?nightUnit?.(scene,local):null;
  const cars=archive&&shop?response(scene,local):null;
  const update=state=>{canopy?.(state);art.update?.(state);trail?.update(state);shop?.update(state);props?.(state);unit?.(state);cars?.(state)};
  const dispose=()=>{
    scene.removeFromParent();
    const borrowed=new Set([ctx.road,ctx.paving,ctx.grass,...Object.values(ctx.u).map(u=>u.value)]);
    function keep(m){
      if(!m||borrowed.has(m)||owned.has(m))return;
      owned.add(m);
      for(const v of Object.values(m))if(v?.isTexture&&!borrowed.has(v))owned.add(v);
      for(const u of Object.values(m.uniforms||{}))if(u?.value?.isTexture&&!borrowed.has(u.value))owned.add(u.value);
    }
    scene.traverse(o=>{
      if(o.geometry)owned.add(o.geometry);
      if(o.isInstancedMesh)owned.add(o);
      if(Array.isArray(o.material))o.material.forEach(keep);else keep(o.material);
      keep(o.customDepthMaterial);
    });
    art.dispose?.();shop?.dispose?.();
    for(const item of owned)item.dispose();
    owned.clear();
  };
  return {key,scene,district,art,data,shop,presents:trail?.presents,update,dispose};
}
