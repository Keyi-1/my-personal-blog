import test from "node:test";
import assert from "node:assert/strict";
import { routes, step, eyeHeight, district, moonMap } from "../public/walking.js";

function walk(place,p,forward,side,seconds,yaw=0) {
  for(let i=0;i<seconds*60;i++)step(place,p,yaw,forward,side,1/60);
}

test("room movement stops at the table and can pass down the left aisle",()=>{
  const p=[...routes.living.start];
  walk("living",p,1,0,4);
  assert.ok(p[1]>1.8 && p[1]<2.1);
  walk("living",p,0,-1,.54);
  walk("living",p,1,0,3);
  assert.ok(p[1]<-.1 && p[1]>-.65);
  walk("living",p,0,-1,4);
  assert.ok(p[0]>-1.59);
});

test("the side door blocks passage until opened and the basin limits travel",()=>{
  const p=[-2,1.85];
  const move=(side,angle)=>{for(let i=0;i<100;i++)step("living",p,0,0,side,.03,angle);};
  move(-1,0);
  assert.ok(p[0]>-3.78 && p[0]<-3.65);
  move(-1,-Math.PI/2);
  assert.ok(p[0]>=-5.91 && p[0]<-5.8);
  move(1,-Math.PI/2);
  assert.ok(p[0]>-3);
});

test("walking respects the kitchen cabinet swing and recovers after closing",()=>{
  const p=[-1.86,3.2];
  for(let i=0;i<30;i++)step("living",p,0,-1,0,.05,0,1.63);
  assert.ok(p[1]>3.99 && p[1]<=4.09);
  walk("living",p,-1,0,1);
  assert.ok(p[1]>4.59 && p[1]<=4.69);
});

test("walk from the first gate to the stage and back without changing worlds",()=>{
  const p=[...routes.gate.start],visited=new Set();
  let previous=eyeHeight("gate",p[1]);
  for(let i=0;i<1600;i++){
    const place=district(p[1]);
    visited.add(place);
    step(place,p,0,1,0,1/60);
    const h=eyeHeight(district(p[1]),p[1]);
    assert.ok(h>=previous && h-previous<.025);
    previous=h;
  }
  assert.deepEqual([...visited],["gate","stairs","shore","stage"]);
  assert.ok(p[1]<moonMap.stage-1.5);
  walk("stage",p,-1,0,25);
  assert.ok(p[1]>39.3 && p[1]<=39.4);
});

test("both waterside promenades connect the central plaza to the stage bridge",()=>{
  for(const sign of [-1,1]){
    const p=[0,moonMap.near];
    walk("shore",p,0,sign,2.85);
    assert.ok(Math.abs(p[0]-sign*moonMap.loopX)<.1);
    walk("shore",p,1,0,5.83);
    assert.ok(Math.abs(p[1]-moonMap.far)<.1);
    walk("shore",p,0,-sign,2.85);
    assert.ok(Math.abs(p[0])<.1);
    walk("shore",p,1,0,4);
    assert.ok(p[1]<moonMap.stage);
  }
  const p=[...routes.shore.start];
  walk("shore",p,0,1,2);
  assert.ok(p[0]>.7 && p[0]<.82);
});

test("diagonals have consistent speed and turning changes travel direction",()=>{
  const p=[0,4],q=[0,4];
  walk("living",p,1,1,.25);
  walk("living",q,1,0,.25,Math.PI/2);
  assert.ok(Math.abs(Math.hypot(p[0],4-p[1])-q[0])<.0001);
  assert.equal(q[1],4);
});

test("both taiko leave the stage centre open",()=>{
  const p=[0,moonMap.stage];
  walk("stage",p,0,1,1);
  assert.ok(p[0]>1 && p[0]<1.08);
  walk("stage",p,0,-1,1);
  assert.ok(p[0]<-1 && p[0]>-1.08);
});
