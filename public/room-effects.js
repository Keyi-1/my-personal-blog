import * as T from "three";

// Keep thin objects easy to pick without adding a visible surface.
function pickBox(parent,target,x,y,z,w,h,d){
  const pick=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({visible:false}));
  pick.position.set(x,y,z);
  pick.userData.target=target;
  parent.add(pick);
}

export function wardrobe(wall,workshop) {
  const frame=workshop(wall);
  const oak=0x87563f, cedar=0xcea57f;
  const id="wardrobe";
  frame.box(-4.67,1.49,-.78,.06,2.76,3.51,0x674530);
  for(const z of [-2.52,.96])frame.box(-4.25,1.48,z,.86,2.76,.085,oak);
  for(const y of [.17,2.25,2.86])frame.box(-4.27,y,-.78,.81,.085,3.51,cedar);
  frame.round(-4.23,2.08,-.78,.038,3.38,.038,0xb3b1aa,undefined,Math.PI/2);
  const fabric=[0x93c3d3,0xef9e9c,0xf9f2dc,0x424869,0x91af96];
  const clothes=[.48,-.17,-.84].map((z,index)=>hangOutfit(wall,z,index));
  for(const z of [-.82,.34]){
    frame.box(-4.23,2.518,z,.45,.44,.83,0xe2c7a0);
    frame.box(-3.99,2.53,z,.03,.04,.21,oak);
    for(let i=0;i<3;i++)frame.box(-4.24,.29+.143*i,z,.47,.145,.76,fabric[i+1]);
  }
  frame.finish();
  const doors=[];
  for(let i=0;i<3;i++){
    const door=new T.Group(),kit=workshop(door);
    door.position.set(-3.885+i*.056,0,-1.91+i*1.13);
    kit.box(0,1.5,0,.048,2.62,1.128,0xeddac0,id);
    for(const z of [-.546,.546])kit.box(.026,1.5,z,.019,2.62,.034,oak,id);
    kit.box(.045,1.41,.419,.042,.246,.055,0x423a3e,id);
    kit.finish();
    wall.add(door);
    doors.push(door);
  }
  return {doors,clothes};
}

export function runningWater(scene,x,top,z,bottom,target){
  const group=new T.Group();
  group.position.set(x,bottom,z);
  if(target==="tap")pickBox(scene,target,x,1.506,5.55,.32,.465,.302);
  else pickBox(scene,target,x,1.41,5.612,.46,.385,.427);
  const h=top-bottom;
  const liquid=new T.MeshBasicMaterial({color:0x91dcff,transparent:true,opacity:.65,depthWrite:false});
  const highlight=new T.MeshBasicMaterial({color:0xf0fcff,transparent:true,opacity:.83,depthWrite:false});
  const stream=new T.Mesh(new T.CylinderGeometry(.025,.018,h,12),liquid);
  stream.position.y=h/2;
  group.add(stream);
  const glint=new T.Mesh(new T.CylinderGeometry(.006,.005,h,8),highlight);
  glint.position.set(.012,h/2,-.011);
  group.add(glint);
  const ripple=new T.Mesh(new T.RingGeometry(.078,.084,32),liquid);
  ripple.rotation.x=-Math.PI/2;
  ripple.position.y=.005;
  group.add(ripple);
  const drops=new T.InstancedMesh(new T.SphereGeometry(.009,6,4),highlight,14);
  drops.frustumCulled=false;
  group.add(drops);
  for(const obj of group.children)obj.userData.target=target;
  group.visible=false;
  scene.add(group);
  const matrix=new T.Matrix4();
  function animate(now){
    const cycle=now/460;
    ripple.scale.setScalar(.34+cycle%1);
    for(let i=0;i<drops.count;i++){
      const t=(cycle+i*.618)%1,a=i*2.4,r=.017+t*.098;
      matrix.makeTranslation(Math.cos(a)*r,.008+.27*t*(1-t),Math.sin(a)*r);
      drops.setMatrixAt(i,matrix);
    }
    drops.instanceMatrix.needsUpdate=true;
  }
  return {group,animate};
}

// One clock for independent room effects. No frames when all switches are off.
export function roomEffects(room,draw,signal,dialog,reduced) {
  const panel=document.querySelector("#scene-panel");
  const water={tap:room.tap,bathTap:room.bathTap};
  let fan=document.querySelector("#room-fan").getAttribute("aria-pressed")==="true";
  let cabinetOpen=false, cabinetTravel=0;
  let selected=-1, bathOpen=false, swing=0;
  const travel=room.clothes.map(()=>0);
  let frame=0, last=0, open=false, progress=0;
  function schedule(){
    if(!frame&&!signal.aborted)frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(!dialog.open || panel.open || document.hidden)return;
    const elapsed=Math.min(80,now-last);
    if(elapsed>=40){
      last=now;
      const goalDoor=Number(cabinetOpen);
      cabinetTravel=reduced.matches?goalDoor:cabinetTravel+Math.sign(goalDoor-cabinetTravel)*Math.min(Math.abs(goalDoor-cabinetTravel),elapsed/510);
      const turnDoor=cabinetTravel*cabinetTravel*(3-2*cabinetTravel)*1.63;
      room.cabinet[0].rotation.y=turnDoor;
      room.cabinet[1].rotation.y=-turnDoor;
      const angle=Number(bathOpen);
      swing=reduced.matches?angle:swing+Math.sign(angle-swing)*Math.min(Math.abs(angle-swing),elapsed/440);
      room.bathDoor.rotation.y=-Math.PI/2*swing*swing*(3-2*swing);
      if(fan)room.rotor.rotation.z-=elapsed*(reduced.matches ? .0015:.010);
      room.clothes.forEach((item,i)=>{
        const target=selected===i?1:0;
        const delta=target-travel[i];
        travel[i]=reduced.matches?target:travel[i]+Math.sign(delta)*Math.min(Math.abs(delta),elapsed/540);
        const t=travel[i];
        // Lift the hook clear before pulling it off the rail.
        item.position.x=-4.23+1.02*Math.max(0,t-.14)/.86;
        item.position.y=1.898+.081*Math.max(0,Math.min(t/.14,1,(.35-t)/.1));
        const turn=Math.max(0,t-.52)/.48;
        // Bring the far hanger towards the viewer once it clears the door.
        item.position.z=item.userData.railZ+(i===2 ? .36*turn:0);
        item.rotation.y=.04+turn*(Math.PI/2-.04);
      });
      const goal=Number(open||travel.some(t=>t>0));
      progress=reduced.matches?goal:progress+Math.sign(goal-progress)*Math.min(Math.abs(goal-progress),elapsed/560);
      const ease=progress*progress*(3-2*progress);
      room.doors.forEach((door,i)=>{door.position.z=-1.91+i*1.13*(1-ease);});
      for(const flow of Object.values(water))if(flow.group.visible)flow.animate(reduced.matches?100:now);
      draw();
    }
    if(elapsed<40 || cabinetTravel!==Number(cabinetOpen) || swing!==Number(bathOpen) || fan || travel.some((t,i)=>t!==Number(i===selected)) || progress!==Number(open) || (!reduced.matches && Object.values(water).some(f=>f.group.visible)))schedule();
  }
  const observer=new MutationObserver(schedule);
  for(const d of [dialog,panel])observer.observe(d,{attributes:true,attributeFilter:["open"]});
  document.addEventListener("visibilitychange",schedule,{signal});
  signal.addEventListener("abort",()=>{observer.disconnect();cancelAnimationFrame(frame);},{once:true});
  if(fan)schedule();
  return (action,value)=>{
    schedule();
    if(action==="sinkCabinet")return cabinetOpen=!cabinetOpen;
    if(action==="bathDoor")return bathOpen=value??!bathOpen;
    if(action==="fan")return fan=value;
    if(action==="wardrobe"){
      selected=-1;
      return open=!open;
    }
    if(action.startsWith("outfit")){
      const i=Number(action.slice(-1));
      if(open && progress>.96)selected=selected===i?-1:i;
      return selected===i;
    }
    const flow=water[action];
    return flow.group.visible=!flow.group.visible;
  };
}

function hangOutfit(wall,z,index){
  const outfit=new T.Group();
  outfit.rotation.y=.04;
  outfit.userData.railZ=z;
  outfit.position.set(-4.23,1.898,z);
  wall.add(outfit);
  pickBox(outfit,"outfit"+index,0,-.41,.035,.69,.89,.25);
  const palette=new Map();
  function piece(geo,color,x=0,y=0,depth=0,angle=0){
    if(!palette.has(color))palette.set(color,new T.MeshStandardMaterial({color,roughness:.95,side:T.DoubleSide}));
    const mesh=new T.Mesh(geo,palette.get(color));
    mesh.position.set(x,y,depth);
    mesh.rotation.z=angle;
    mesh.userData.target="outfit"+index;
    outfit.add(mesh);
  }
  function cut(points,color,depth=0,thickness=.008){
    const pattern=new T.Shape(points.map(([x,y])=>new T.Vector2(x,-y)));
    piece(new T.ExtrudeGeometry(pattern,{depth:thickness,bevelEnabled:false}),color,0,0,depth);
  }
  const hook=new T.CatmullRomCurve3([[0,-.038,.024],[0,.087,.024],[.052,.149,0],[.04,.198,0],[0,.21,0],[-.042,.193,0],[-.048,.165,0]].map(p=>new T.Vector3(...p)));
  piece(new T.TubeGeometry(hook,20,.009,6),0xffde9b);
  for(const sign of [-1,1])piece(new T.BoxGeometry(.173,.019,.017),0xc38d55,sign*.079,-.066,.024,-sign*.41);
  const white=0xfffaf0,red=0xcb3043,blue=0x438cae;
  if(index===2){
    const black=0x292737;
    cut([[-.09,0],[-.06,.05],[0,.064],[.06,.05],[.09,0],[.25,.064],[.358,.307],[.237,.362],[.201,.266],[.215,.656],[.194,.84],[.04,.857],[-.185,.84],[-.21,.68],[-.201,.266],[-.237,.362],[-.358,.307],[-.25,.064]],black,0,.083);
    const collar=new T.TorusGeometry(.087,.012,8,22,Math.PI);
    collar.scale(1,.76,1);
    piece(collar,0x434153,0,0,.083,Math.PI);
    for(const sign of [-1,1]){
      cut([[.25*sign,.071],[.272*sign,.203],[.242*sign,.256]],0x393645,.083);
      cut([[.185*sign,.41],[.198*sign,.815],[.124*sign,.829]],0x1d1b2d,.083);
      cut([[.055*sign,.65],[.08*sign,.845],[.038*sign,.849]],0x353344,.083);
    }
    return outfit;
  }
  const shirt=index===0, base=white;
  for(const s of [-1,1]){
    cut([[s*.1,.015],[s*.281,.09],[s*.349,shirt ? .284:.63],[s*.188,shirt ? .316:.666],[s*.126,.215]],base,0,.052);
    if(shirt)cut([[s*.205,.292],[s*.34,.265],[s*.343,.279],[s*.202,.308]],blue,.053);
  }
  cut([[-.084,0],[0,.066],[.084,0],[.209,.07],[.164,.456],[-.164,.456],[-.209,.07]],base,0,.068);
  if(shirt){
    for(let j=0;j<10;j++){
      const a=j-5;
      cut([[a*.031,.43],[(a+1)*.031,.43],[(a+1)*.05,.923],[a*.05,.923]],j%2?0x439fc2:blue,.034,.027);
    }
    cut([[-.094,0],[0,.21],[.094,0],[.202,.062],[0,.278],[-.202,.062]],red,.069);
    cut([[-.092,0],[0,.21],[.092,0],[.177,.056],[0,.257],[-.177,.056]],white,.078);
    cut([[-.033,.236],[0,.267],[.031,.236],[.022,.398],[-.027,.398]],blue,.088);
  }else{
    cut([[-.162,.395],[.162,.395],[.187,1.11],[-.187,1.11]],base,0,.066);
    const trim=0xbfcbb8;
    cut([[-.102,0],[.12,.362],[.076,.362],[-.127,.018]],trim,.072);
    cut([[.102,0],[-.122,.362],[-.079,.362],[.129,.018]],trim,.082);
    cut([[-.185,.316],[.185,.316],[.177,.492],[-.177,.492]],red,.094,.02);
    piece(new T.BoxGeometry(.36,.014,.008),0xf6cc86,0,-.399,.119);
    const petal=new T.SphereGeometry(1,8,6);
    petal.scale(.013,.036,.004);
    const center=new T.CircleGeometry(.026,16);
    for(const [x,y] of [[-.075,-.846],[.077,-.644],[.243,-.191]]){
      for(let j=0;j<10;j++){
        const a=j*.2*Math.PI;
        piece(petal,0xffc42a,x-.054*Math.sin(a),y+.054*Math.cos(a),.076,a);
      }
      piece(center,0xb5692b,x,y,.083);
    }
  }
  return outfit;
}
