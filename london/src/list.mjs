// A short, optional click-and-collect trail. Every parcel sits outside a modelled
// shop. The player can collect it by walking there, not just opening a menu.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const order=[
  {name:'velvet ribbon',store:'Christmas Shop',x:-52.74,z:-.48,col:0x9a1530,yaw:-.048},
  {name:'silver star',store:'Lumière',x:41.58,z:-23.07,col:0x124f45,yaw:.026},
  {name:'wooden train',store:'Oxford Toy Co.',x:73.58,z:-2.87,col:0x103b6e,yaw:.046}
];
const gold=0xeeb657;
function hamper(col){
  const parts=[];
  function piece(mesh,x,y,z,tint,rotation){
    if(rotation)mesh.rotateY(rotation);
    mesh.translate(x,y,z);
    const colour=new T.Color(tint),c=new Float32Array(mesh.attributes.position.count*3);
    for(let i=0;i<c.length;i+=3)colour.toArray(c,i);
    mesh.setAttribute('color',new T.BufferAttribute(c,3));parts.push(mesh);
  }
  function box(x,y,z,w,h,d,c){piece(new T.BoxGeometry(w,h,d),x,y,z,c)}
  // Painted stand with a brass shoe, gold-edged velvet lid and pale ribbon.
  box(0,.304,0,.535,.608,.535,0x13413a);
  box(0,.046,0,.562,.082,.562,0xad8241);
  box(0,.585,0,.594,.075,.594,gold);
  const plinth=mergeGeometries(parts);parts.length=0;
  box(0,.775,0,.431,.328,.41,col);
  box(0,.935,0,.453,.048,.433,col);
  box(0,.796,0,.068,.35,.439,gold);box(0,.791,0,.457,.356,.065,gold);
  for(const sign of [-1,1]){
    const band=new T.TorusGeometry(.056,.013,5,15).scale(1.38,.65,.76).rotateZ(sign*.53);
    piece(band,sign*.075,1.01,0,gold);
  }
  return {plinth,parcel:mergeGeometries(parts)};
}
function star(){
  const path=new T.Shape();
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,r=i%2?.039:.136;
    path[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r*1.28);
  }
  return new T.ExtrudeGeometry(path,{depth:.012,bevelSize:.009,bevelThickness:.008,bevelSegments:1});
}
export function shoppingTrail(group,district){
  const finish=new LitSurface({vertexColors:true,roughness:.47,metalness:.31,emissive:0x221106});
  const light=new T.MeshBasicMaterial({color:new T.Color(3.3,1.89,.54)}),gem=star();
  const props=order.map(item=>{
    const {x,z,col,yaw}=item;
    const {plinth,parcel}=hamper(col);
    const base=new T.Mesh(plinth,finish);base.position.set(x,district.ground(x,z),z);base.rotation.y=yaw;
    base.name='Oxford • '+item.store+' collection';base.castShadow=base.receiveShadow=true;
    const gift=new T.Mesh(parcel,finish);gift.castShadow=gift.receiveShadow=true;
    const token=new T.Mesh(gem,light);base.add(gift,token);group.add(base);
    district.blockers.push([x,z,.356]);
    return {base,token,gift,item};
  });
  return {presents:order,update({time,photo,collected,camera,reduced}){
    for(const {token,base,gift,item} of props){
      const found=collected.has(item.name);
      gift.visible=!found;
      token.visible=!found&&!photo;
      if(!token.visible)continue;
      token.position.y=1.36+(reduced?0:.052*Math.sin(time*2.35+item.x));
      const {x,z}=camera.position;
      token.rotation.y=Math.atan2(x-item.x,z-item.z)-base.rotation.y;
      token.scale.setScalar(Math.min(1.95,.79+Math.hypot(item.x-x,item.z-z)/25));
    }
  }};
}
