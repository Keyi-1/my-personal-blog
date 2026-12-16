import * as T from "three";
import { moonMap } from "./walking.js";

// Vertical ribs, paper and two matching faces wrap around each hanging lantern.
function paper(glyph,color){
  const sheet=document.createElement("canvas");
  sheet.width=768;sheet.height=384;
  const ctx=sheet.getContext("2d");
  const grad=ctx.createLinearGradient(0,0,0,384);
  for(const [t,c] of [[0,"#763256"],[.18,color],[.5,"#fff3c3"],[.82,color],[1,"#73283f"]])grad.addColorStop(t,c);
  ctx.fillStyle=grad;ctx.fillRect(0,0,768,384);
  ctx.fillStyle="#5417334a";
  for(let i=0;i<384;i+=17)ctx.fillRect(0,i,768,3);
  ctx.fillStyle="#542345";ctx.font="bold 149px serif";ctx.textAlign="center";ctx.textBaseline="middle";
  for(const x of [192,576])ctx.fillText(glyph,x,199);
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function lanterns(scene){
  const colors=["#ffaf49","#ff74ae","#4ae6df"];
  const profile=[[.136,-.39],[.238,-.32],[.315,-.14],[.326,0],[.315,.14],[.238,.32],[.136,.39]];
  const shape=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),28);
  const pole=new T.CylinderGeometry(1,1,1,12);
  const lacquer=new T.MeshStandardMaterial({color:0x852538});
  const gold=new T.MeshBasicMaterial({color:0xffce79});
  const entries=[[-1.45,1.61,33.38],[2.19,2.01,3.04],[-1.22,moonMap.deck+1.62,-23]];
  const bodies=[];
  const halos=[];
  for(const [i,[x,y,z]] of entries.entries()){
    const holder=new T.Group();
    holder.position.set(x,y,z);
    scene.add(holder);
    function trim(dx,dy,r,h,mat=gold,tilt=0){
      const mesh=new T.Mesh(pole,mat);
      mesh.position.set(dx,dy,0);mesh.scale.set(r,h,r);mesh.rotation.z=tilt;
      mesh.userData.target="seal"+i;
      holder.add(mesh);
    }
    const s=Math.sign(x);
    trim(.35*s,.696,.044,.92,lacquer,Math.PI/2);
    const base=i===2?-3.85:-1.83;
    if(i!==1){
      trim(.69*s,(.72+base)/2,.056,.72-base,lacquer);
      trim(.69*s,.775,.075,.09);
    }
    trim(0,.545,.015,.26);
    for(const side of [-1,1]){
      trim(0,side*.401,.171,.074,lacquer);
      trim(0,side*.37,.177,.023);
    }
    trim(0,-.495,.016,.141);
    trim(0,-.63,.048,.156,lacquer);
    const lamp=new T.Mesh(shape,new T.MeshBasicMaterial({map:paper("月花潮"[i],colors[i]),side:T.DoubleSide}));
    lamp.rotation.y=-Math.PI/2+Math.atan2(-x,[4.62,3.56,3.9][i]);
    lamp.userData.target="seal"+i;
    bodies.push(lamp);
    holder.add(lamp);
    const ring=new T.Mesh(new T.TorusGeometry(.461,.012,6,48),gold);
    ring.userData.target=lamp.userData.target;
    ring.visible=window.MoonFestival.has(i);
    halos.push(ring);
    holder.add(ring);
  }
  return {
    pick(ray){
      const hit=ray.intersectObjects(bodies,false)[0];
      if(hit && hit.distance<8.5)return hit.object.userData.target;
      return null;
    },
    light(i){halos[i].visible=true}
  };
}
