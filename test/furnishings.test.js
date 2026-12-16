import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { headset, plateX, kitchenTap } from "../public/room-furnishings.js";

test("headset touches the tabletop without clipping the plate or table edges",()=>{
  const contact=[];
  function add(geometry,x,y,z,w,h,d,color,target,rx=0,ry=0,rz=0){
    assert.equal(target,".room-headphones");
    const rotation=new T.Euler(rx,ry,rz);
    const vertex=new T.Vector3();
    const p=geometry.attributes.position;
    let min=Infinity;
    for(let i=0;i<p.count;i++){
      vertex.fromBufferAttribute(p,i).multiply(new T.Vector3(w,h,d)).applyEuler(rotation);
      const a=x+vertex.x,b=z+vertex.z;
      min=Math.min(min,y+vertex.y);
      assert.ok(((a-.38)/1.31)**2+((b-.89)/.93)**2<1,"outside table");
      assert.ok(((a-plateX)/.5)**2+((b-.9)/.38)**2>1,"overlaps plate");
    }
    assert.ok(min>=.78999,"below tabletop");
    if(min<.7901)contact.push(geometry.type);
  }
  headset({add,box:add.bind(null,new T.BoxGeometry()),round:add.bind(null,new T.CylinderGeometry(.5,.5,1,32))});
  assert.deepEqual(contact,["TorusGeometry","TorusGeometry","TubeGeometry"]);
});

test("the kitchen tap clears the window sill and stays above the drain",()=>{
  const parts=[];
  function add(g,x,y,z,w,h,d){
    const bounds=new T.Box3().setFromBufferAttribute(g.attributes.position);
    const matrix=new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z);
    parts.push(bounds.applyMatrix4(matrix));
  }
  kitchenTap({add,box:add.bind(null,new T.BoxGeometry()),round:add.bind(null,new T.CylinderGeometry(.5,.5,1,32))});
  const sillFront=5.77-.1/2;
  for(const part of parts)assert.ok(part.max.z<sillFront-.02);
  const nozzle=parts[2].getCenter(new T.Vector3());
  assert.ok(Math.hypot(nozzle.x+2.08,nozzle.z-5.46)<.02);
});
