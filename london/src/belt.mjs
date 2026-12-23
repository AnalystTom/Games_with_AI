// A non-interactive, one-piece holstered silhouette on the masked runner's
// costume. It stays part of the clothing; nothing attaches to the hands.
import * as T from 'three';
import {LitSurface} from './pbr.mjs';
export function belt(hip){
 const patch=new T.Shape();
 patch.moveTo(-.075,-.168);patch.lineTo(.034,-.168);patch.lineTo(.064,.051);patch.lineTo(.027,.078);
 patch.lineTo(-.103,.116);patch.lineTo(-.122,.066);patch.lineTo(-.061,.024);patch.closePath();
 const form=new T.ExtrudeGeometry(patch,{depth:.049,bevelThickness:.007,bevelSize:.006,bevelSegments:2});
 const cloth=new T.Mesh(form,new LitSurface({color:0x202530,roughness:.61,emissive:0x0c101b}));
 cloth.rotation.set(-.12,-1.2,.057);cloth.position.set(-.177,-.013,-.046);cloth.name='Runner • belt silhouette';
 const band=new T.Mesh(new T.BoxGeometry(.139,.043,.068),new LitSurface({color:0x5f483a,roughness:.74,emissive:0x180e06}));
 band.position.set(-.008,-.01,.025);cloth.add(band);hip.add(cloth);return on=>{cloth.visible=on};
}
