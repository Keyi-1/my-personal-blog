import { lanterns } from "./moon-lanterns.js";
import { horizon } from "./moon-horizon.js";
import { bathroom, outlet } from "./bathroom.js";
import { wardrobe, runningWater, roomEffects } from "./room-effects.js";
import { kitchen, headset, mediaShelf, plateX } from "./room-furnishings.js";
import * as T from "three";
import { bindWalking, routes, step, eyeHeight, moonMap, district } from "./walking.js";
import { waterside } from "./waterside.js";
import { paintedMaterial, finishRoom } from "./scene-art.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Repeated details share one draw call per shape. Keep the interaction ID per instance.
function workshop(scene, architectural=false) {
  const batches = new Map();
  const cube = new T.BoxGeometry();
  const soft = architectural?cube:new RoundedBoxGeometry(1,1,1,2,.055);
  const tube = new T.CylinderGeometry(.5,.5,1,architectural?12:32);
  const ball = new T.SphereGeometry(.5,architectural?9:16,architectural?6:10);
  const tmp = new T.Object3D();
  function add(shape,x,y,z,w,h,d,color,id,rx=0,ry=0,rz=0) {
    if(shape===cube && Math.min(w,h,d)>.11 && Math.max(w,h,d)<3) shape=soft;
    tmp.position.set(x,y,z);
    tmp.rotation.set(rx,ry,rz);
    tmp.scale.set(w,h,d);
    tmp.updateMatrix();
    if (!batches.has(shape)) batches.set(shape,[]);
    batches.get(shape).push({ matrix: tmp.matrix.clone(), color, id });
  }
  function finish() {
    const mat = paintedMaterial();
    for (const [shape, items] of batches) {
      const mesh = new T.InstancedMesh(shape,mat,items.length);
      mesh.userData.targets = items.map(item => item.id);
      items.forEach(({matrix,color},i) => {
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,new T.Color(color));
      });
      mesh.castShadow=mesh.receiveShadow=true;
      scene.add(mesh);
    }
  }
  return { box:add.bind(null,cube), round:add.bind(null,tube), oval:add.bind(null,ball), add, finish };
}

function room(scene,kit) {
  const {box,round,oval,add}=kit;
  const oak = 0x92533e, cream = 0xffefd7, white = 0xfafaff, ink = 0x394155;
  const books = [0x457bad,0xffae80,0x7ecdc0,0xe56f74,cream];
  box(0,-.2,0,8.2,.38,6.2,oak);
  for(let i=0;i<24;i++) box(0,0,i*.25-2.875,8,.06,.246,[0xe5ac78,0xefbd88,0xdf9e6e][i%3]);
  // Cutaway back wall, balcony and pleated curtains
  const back=new T.Group();
  const rear=workshop(back);
  rear.box(2.32,1.66,-3,3.36,3.32,.14,cream);
  rear.box(-3.59,1.66,-3,.82,3.32,.14,cream);
  rear.box(0,3.25,-2.9,8,.22,.2,oak);
  const sky = new T.Mesh(new T.PlaneGeometry(3.9,3.14),new T.MeshBasicMaterial());
  sky.position.set(-1.27,1.6,-3.13);
  back.add(sky);
  const moon = new T.Mesh(new T.SphereGeometry(.23,24,16),new T.MeshBasicMaterial({color:0xfff5c7}));
  moon.position.set(-1.95,2.52,-3.07);
  back.add(moon);
  for(let i=0;i<16;i++){
    const x=-3.1+i*.24;
    rear.box(x,.72,-2.94,.035,1.4,.04,ink);
    if(i<6) for(const edge of [-3.2,.15]) rear.round(edge+i*.1,1.6,-2.7,.16,3,.18,i%2?cream:white);
  }
  rear.box(-1.27,1.43,-2.92,3.84,.07,.07,ink);
  for(const x of [-3.2,-1.27,.65,3.91]) rear.box(x,1.64,-2.82,.1,3.25,.12,oak);
  rear.finish(); scene.add(back);
  function table(x,y,z,w,d,color) {
    box(x,y,z,w,.1,d,color);
    for(const a of [-1,1]) for(const b of [-1,1]) round(x+a*w*.4,y/2,z+b*d*.4,.08,y,.08,oak);
  }
  table(1.88,1.12,-2.23,2.42,1.15,white);
  round(1.88,.58,-1.21,.82,.12,.82,0x8dc968);
  round(1.88,.3,-1.21,.1,.6,.1,ink);
  box(1.88,.97,-.84,.74,.82,.09,0x8dc968);
  box(1.7,1.22,-2.15,1,.08,.68,ink,".room-laptop");
  box(1.7,1.58,-2.46,1,.7,.07,ink,".room-laptop");
  box(1.7,1.58,-2.41,.91,.59,.02,0x28395d,".room-laptop");
  for(let i=0;i<24;i++) {
    const h=.05+.24*Math.sin(i*.4)**2*Math.abs(Math.cos(i*6));
    box(1.31+i*.034,1.55,-2.394,.023,h,.009,i%3?0x9affed:0xf6aab1,".room-laptop");
  }
  box(1.7,1.355,-2.396,.79,.012,.009,white,".room-laptop");
  const shelf=".room-books";
  mediaShelf(scene,kit);
  round(3.53,1.88,-.49,.43,.36,.43,0xee956a);
  for(let i=-2;i<=2;i++) oval(3.53+i*.105,2.18,-.49,.18,.58,.25,0x55ab78,null,0,0,-i*.48);
  const cabinet=kitchen(scene,kit,workshop);
  // Grid basket above the microwave and a paper packet beside the fridge.
  for(let i=0;i<=10;i++)box(-3.64+i*.064,2.916,3.066,.014,.187,.014,0x667685);
  for(let i=0;i<=5;i++)box(-3.32,2.827+i*.036,3.066,.66,.013,.014,0x667685);
  for(const x of [-3.64,-3])box(x,2.916,3.42,.018,.18,.71,0x8797a0);
  box(-3.32,3.012,3.42,.692,.026,.74,0xb2bfc7);
  // A canvas tote hangs from a magnet beside the calendar.
  const tote=new T.Shape([[-.176,0],[-.155,-.465],[0,-.484],[.155,-.465],[.176,0],[.084,-.041],[-.084,-.041]].map(([x,y])=>new T.Vector2(x,y)));
  add(new T.ExtrudeGeometry(tote,{depth:.032,bevelSize:.008,bevelThickness:.012,bevelSegments:2}),-2.95,1.324,2.738,1,1,1,0xe3cd94);
  for(const side of [-1,1]){
    const strap=new T.CatmullRomCurve3([[.17*side,0,0],[.103*side,.074,0],[0,.299,.018]].map(p=>new T.Vector3(...p)));
    add(new T.TubeGeometry(strap,12,.015,6),-2.95,1.324,2.757,1,1,1,0xd6bb83);
  }
  round(-2.95,1.641,2.773,.089,.098,.089,0xcf7f96,null,Math.PI/2);
  for(let i=0;i<3;i++)box(-3.57,.086+i*.104,2.613,.442,.101,.26,[0x98baad,0xd9b5c1,0xa5bcd6][i]);
  oval(-3.58,.354,2.61,.267,.08,.072,white);
  // Laundry alcove to the left when looking toward the entrance.
  box(2.94,1.67,3.55,2.03,3.34,.13,0xc6c6b8);
  box(2.94,.14,3.46,2.03,.2,.06,oak);
  box(2.93,.092,4.82,1.68,.12,1.72,0xd6d6d3);
  box(2.93,.884,4.82,1.49,1.47,1.55,white);
  box(2.93,1.64,4.82,1.49,.1,1.55,0xa3b5c1);
  box(3.02,1.701,4.82,1.17,.04,1.33,0xe0e6ed);
  for(let i=0;i<6;i++)round(2.31,1.7,4.49+i*.13,.074,.02,.074,i===5?0x49b9be:ink);
  box(3.84,2.03,4.82,.17,.15,.18,0x8797a0);
  const hose=new T.CatmullRomCurve3([[3.77,2.03,4.82],[3.68,2.09,4.82],[3.63,1.7,4.82]].map(p=>new T.Vector3(...p)));
  add(new T.TubeGeometry(hose,16,.031,8),0,0,0,1,1,1,white);
  for(let i=0;i<2;i++)box(3.43,.275+i*.448,2.85,.78,.44,.82,0xb98c60);
  // Tea table, omurice and pendant
  for(const x of [-.5,1.25]) for(const z of [.34,1.43]) round(x,.36,z,.086,.72,.086,oak,null,(z-.89)*.29,0,(x-.38)*.16);
  round(.38,.75,.89,2.62,.08,1.86,0xb5e9e1);
  round(.38,.695,.89,2.51,.035,1.76,0x71908b);
  round(plateX,.825,.9,1,.07,.76,white,"#room-meal");
  oval(plateX,.9,.9,.82,.29,.52,0xffb432,"#room-meal");
  const sauce=Array.from({length:30},(_,i)=>{
    const x=(i-15)*.016,z=.09*Math.sin(i*.68);
    return new T.Vector3(plateX+x,.9+.145*Math.sqrt(1-(x/.41)**2-(z/.26)**2),.9+z);
  });
  add(new T.TubeGeometry(new T.CatmullRomCurve3(sauce),42,.016,6),0,0,0,1,1,1,0xda382b,"#room-meal");
  round(0,3.08,0,.035,.81,.035,ink,"light");
  add(new T.CylinderGeometry(.13,.49,.33,32),0,2.64,0,1,1,1,0x77b9ce,"light");
  oval(0,2.46,0,.48,.26,.48,0xffe49b,"light");
  const bulb = new T.PointLight(0xffb35e,0,6);
  bulb.position.set(0,2.28,0);
  scene.add(bulb);

  // Entry side, inferred dimensions from the reverse living room and bath views.
  box(0,-.2,4.48,8.2,.38,2.98,oak);
  for(let i=0;i<12;i++) box(0,0,3.125+i*.25,8,.06,.246,i%2?0xd7aa80:0xe0b889);
  box(.08,.046,5.02,2.24,.03,1.9,0x938889);
  box(.08,.075,4.09,2.24,.09,.09,oak);
  for(const x of [-.29,.1]){
    oval(x,.13,4.81,.31,.13,.65,0x85babc);
    oval(x,.185,4.94,.31,.15,.35,cream);
  }
  // The bathroom is a side extension. Its local +Z points away from the living room.
  const annex=new T.Group();
  annex.position.set(-1,0,-.25);
  annex.rotation.y=-Math.PI/2;
  scene.add(annex);
  const wash=workshop(annex);
  wash.box(2.62,-.085,4.49,2.84,.21,3.02,oak);
  wash.box(2.62,1.66,5.98,2.84,3.32,.1,0xe8d7b8);
  for(const x of [1.26,3.99])wash.box(x,1.66,4.49,.1,3.32,3,0xe8d7b8);
  bathroom(wash);
  wash.finish();
  const bathDoor=new T.Group(),leaf=workshop(bathDoor);
  bathDoor.position.set(-4,.04,1.105);
  scene.add(bathDoor);
  const doorId="bathDoor";
  leaf.box(0,1.31,.746,.064,2.62,1.49,0xf0d98e,doorId);
  for(const z of [.026,1.466])leaf.box(0,1.31,z,.081,2.62,.05,0x727e88,doorId);
  for(const y of [.034,2.59])leaf.box(0,y,.746,.082,.068,1.49,0x727e88,doorId);
  for(const side of [-1,1]){
    leaf.box(side*.04,.617,.746,.026,.48,1.07,ink,doorId);
    for(let j=0;j<9;j++)leaf.box(side*.063,.411+j*.051,.746,.029,.036,1.018,0x84929e,doorId,.0,0,-.28*side);
    leaf.round(side*.077,1.34,1.33,.108,.103,.108,ink,doorId,0,0,Math.PI/2);
    leaf.box(side*.143,1.34,1.235,.067,.056,.267,0x9fa9b1,doorId);
  }
  leaf.finish();
  // Circular fan, earphones, stationery, books and cushions
  round(-1.17,.09,-1.06,.54,.1,.54,white,"#room-fan");
  round(-1.17,.49,-1.06,.065,.82,.065,ink,"#room-fan");
  const hoop=new T.TorusGeometry(.38,.028,6,36);
  add(hoop,-1.17,.91,-1.06,1,1,1,0x5792aa,"#room-fan");
  for(let i=0;i<12;i++)box(-1.17,.91,-1.02,.014,.76,.016,0x7ab6bc,"#room-fan",0,0,i*Math.PI/12);
  const rotor=new T.Group();
  rotor.position.set(-1.17,.91,-1.07);
  const blades=workshop(rotor);
  for(let i=0;i<3;i++){
    const t=i*Math.PI*2/3;
    blades.oval(-.17*Math.sin(t),.17*Math.cos(t),0,.22,.34,.05,0xa2e4ed,"#room-fan",0,0,t);
  }
  blades.finish();
  scene.add(rotor);
  round(-1.17,.91,-.98,.15,.08,.15,white,"#room-fan",Math.PI/2);
  const grille=new T.Mesh(new T.CircleGeometry(.39,40),new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}));
  grille.position.set(-1.17,.91,-1.008);
  grille.userData.target="#room-fan";
  scene.add(grille);
  headset(kit);
  const spoon=new T.Group();
  const extra=workshop(spoon);
  extra.oval(.61,.808,1.44,.104,.022,.153,0xb6c3d7,"#room-meal");
  extra.box(.43,.808,1.44,.32,.024,.038,0xb6c3d7,"#room-meal");
  extra.finish();
  spoon.visible=!document.querySelector("#room-extra-cutlery").hidden;
  scene.add(spoon);
  round(-.42,.96,.79,.25,.34,.25,white);
  add(new T.TorusGeometry(.081,.018,8,20),-.553,.965,.79,1,1.29,1,white);
  round(-.42,.87,.79,.254,.022,.254,0x6194af);
  oval(-.30,.804,1.29,.102,.022,.157,0x9ea7b7);
  box(-.30,.803,1.096,.032,.02,.32,0xc2cad5);
  round(-.42,1.14,.79,.21,.01,.21,oak);
  for(let i=0;i<6;i++)box(2.4+i*.105,1.49,-2.52,.095,.61,.37,books[i%5],shelf);
  for(let i=0;i<3;i++)box(1.04,1.2+i*.06,-1.87,.49,.055,.35,books[i],shelf,0,.2*i);
  // Outer walls move out of the sight line as the camera orbits.
  const walls=[];
  let closet;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1]]){
    const wall=new T.Group();
    const parts=workshop(wall);
    const b=parts.box;
    if(dx){
      if(dx===1)b(4,1.66,1.47,.12,3.32,9,cream);
      else {
        b(-4,1.66,-2.755,.12,3.32,.49,cream);
        b(-4,1.66,4.31,.12,3.32,3.38,cream);
        b(-4,3.01,1.79,.12,.66,1.66,cream);
        for(const z of [1.03,2.663])b(-4,1.35,z,.17,2.7,.13,ink,doorId);
        b(-4,2.71,1.85,.17,.1,1.76,ink,doorId);
        b(-3.92,1.37,2.754,.05,.2,.103,white);
        b(-4,3.09,-.78,.12,.46,3.48,cream);
      }
      for(const y of [.14,2.86,3.31]){
        if(dx===-1 && y<1){
          b(-3.91,y,-1,.13,.12,4,oak);
          b(-3.91,y,4.33,.13,.12,3.34,oak);
        }else b(dx*3.91,y,1.47,.13,.12,9,oak);
      }
      for(const z of [-2.9,dx===1 ? .45:.96,3.1,5.88])b(dx*3.9,1.68,z,.13,3.3,.12,oak);
      if(dx===1){
        b(3.89,2.19,-1.36,.08,1.47,2.3,0xb5e5ff);
        for(const z of [-2.51,-1.36,-.21]) b(3.82,2.19,z,.1,1.54,.06,oak);
        b(3.82,1.45,-1.36,.1,.09,2.46,oak);
      }else{
        closet=wardrobe(wall,workshop);
      }
    }else{
      b(0,1.66,5.98,8,.14+3.18,.14,cream);
      b(0,3.28,5.89,8,.14,.14,oak);
      b(0,1.46,5.86,2.08,2.88,.1,oak);
      b(0,1.46,5.8,1.83,2.65,.08,0x784434);
      b(.72,1.25,5.71,.29,.07,.11,0xeac278);
      b(0,.96,5.725,.7,.09,.074,ink);
      parts.round(0,2.04,5.74,.052,.075,.052,ink,null,Math.PI/2);
      b(0,2.86,5.82,7.92,.1,.14,oak);
      b(-2.47,2.13,5.84,2.72,1.24,.09,0xc3e5f5);
      for(let j=0;j<=10;j++)b(-3.83+j*.272,2.13,5.78,j%5?.021:.072,1.24,.065,0x818c97);
      for(const y of [1.51,2.75])b(-2.47,y,5.77,2.78,.062,.1,white);
      b(-2.07,3.02,5.63,1.92,.055,.49,oak);
      b(-1.56,3.183,5.61,.53,.265,.376,0xb39471);
      b(-2.33,2.812,5.5,1.24,.063,.086,white);
      b(-3.54,3.103,5.8,.47,.46,.095,0x708189);
      for(let j=0;j<3;j++)parts.oval(-3.54,3.103,5.72,.093,.41,.047,ink,null,0,0,j*Math.PI/3);
      parts.round(-3.54,3.103,5.69,.126,.076,.126,white,null,Math.PI/2);
    }
    parts.finish();
    walls.push({wall,dx,dz});
    scene.add(wall);
  }

  walls.push({wall:back,dx:0,dz:-1});
  const tap=runningWater(scene,-2.07,1.565,5.455,.981,"tap");
  const bathTap=runningWater(annex,...outlet,"bathTap");
  return {sky,moon,bulb,walls,rotor,spoon,...closet,tap,bathTap,bathDoor,cabinet};
}

function stage(scene,{round,box,oval,add}) {
  const red=0xb92821, gold=0xb27745, violet=0x211d46;
  for(let i=0;i<3;i++) add(new T.TorusGeometry(3.6+i*.19,.008,5,100),0,0,0,1,1,1,i%2?0x45babd:violet,null,Math.PI/2);
  box(0,.19,0,6.1,.45,3.98,0x682645,"light");
  box(0,.45,0,6.2,.09,4.1,0x893748,"light");
  round(0,.52,0,3,.08,3,red,"light");
  for(let i=0;i<4;i++) box(0,.39-i*.11,2.2+i*.31,2.63,.13,.36,red,"light");
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const x=2.45*s,z=1.43*t;
      round(x,1.82,z,.31,2.72,.31,red,"light");
      for(const y of [.62,.81,2.79,3]) round(x,y,z,.4,.095,.4,gold);
      box(x,2.96,z,.89,.2,.81,red);
      round(x*.79,2.81,z,.04,.34,.04,gold);
      for(const h of [2.19,2.75])round(x*.79,h,z,.23,.065,.23,0x51162c);
      for(let j=-2;j<=2;j++)round(x*.79,2.47+j*.083,z,.414*Math.sqrt(1-(j*.083/.29)**2),.013,.414*Math.sqrt(1-(j*.083/.29)**2),0xce7831);
      round(x*.79,2.1,z,.043,.18,.043,red);
      for(let j=0;j<3;j++)box(x,2.77+j*.128,z,.56+j*.28,.08,.54+j*.2,red);
    }
    box(0,3.11,s*1.45,6,.25,.25,red);
    for(let i=0;i<10;i++) box(s*2.92,.85,i*.4-1.8,.08,.78,.09,red);
    box(s*2.92,1.24,0,.12,.1,4,gold);
    box(s*2.92,.82,0,.06,.07,4,red);
    for(let i=0;i<28;i++)box((i-13.5)*.205,3.09,s*1.78,.074,.088,.86,red);
    for(let i=0;i<8;i++)box(s*(1.51+.204*i),.8,1.94,.052,.59,.06,red);
    for(const h of [.78,1.07])box(s*2.22,h,1.94,1.53,.064,.08,h>1?gold:red);
  }
  // Each tile follows the concave eaves, rising at both gable ends.
  for(let i=-16;i<=16;i++){
    const u=i/16;
    for(const s of [-1,1]){
      const path=[];
      for(let j=0;j<=8;j++){
        const t=j/8;
        path.push(new T.Vector3(u*(2.33+1.15*t),3.27+1.26*(1-t)**2+.63*u**6,s*t*2.27));
      }
      add(new T.TubeGeometry(new T.CatmullRomCurve3(path),12,.126,10),0,0,0,1,1,1,Math.abs(i)===16?gold:i%2?violet:0x373463,"light");
      for(let j=1;j<8;j++){
        const p=path[j];
        oval(p.x,p.y,p.z,.268,.267,.094,0x25244b,"light",s*(1-j/8)*.84);
      }
      const p=path.at(-1);
      oval(p.x,p.y,p.z,.16,.16,.23,gold);
    }
  }
  // Two taiko flank the clear central dance floor.
  for(const side of [-1,1]){
    const x=side*1.64,id=side<0?"drum0":"drum1";
    for(const sign of [-1,1])box(x,.79,.21,.073,.827,.095,gold,id,0,0,sign*.82);
    round(x,1.305,.185,.802,.564,.802,side<0?red:0x287a8c,id,Math.PI/2);
    for(const z of [-.095,.467]){
      round(x,1.305,z,.829,.062,.829,gold,id,Math.PI/2);
      round(x,1.305,z+(z<0?-.038:.038),.728,.028,.728,0xffe8ac,id,Math.PI/2);
    }
    for(let j=0;j<18;j++){
      const a=j*Math.PI/9;
      oval(x+.324*Math.cos(a),1.305+.324*Math.sin(a),.527,.042,.042,.028,violet,id);
    }
  }
  const spectrum=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),37);
  const bar=new T.Matrix4();
  function equalize(time){
    for(let i=0;i<spectrum.count;i++){
      const h=.08+(.27+.24*Math.cos(i*.45))*(.6+.4*Math.sin(time*.014+i*1.8));
      bar.makeScale(.054,h,.054).setPosition((i-18)*.094,.54+h/2,-1.94);
      spectrum.setMatrixAt(i,bar);
    }
    spectrum.instanceMatrix.needsUpdate=true;
  }
  for(let i=0;i<spectrum.count;i++)spectrum.setColorAt(i,new T.Color().setHSL(.48+.47*i/37,.85,.71));
  equalize(0);
  spectrum.frustumCulled=false;
  scene.add(spectrum);
  const audience=[];
  for(let i=0;i<12500;i++){
    const angle=i*2.39996;
    const r=11+Math.random()*6;
    if(Math.sin(angle)>.54)continue;
    audience.push(Math.cos(angle)*r,(r-11)*1.32+Math.random()*.8,Math.sin(angle)*r);
  }
  const crowd=new T.BufferGeometry();
  crowd.setAttribute("position",new T.Float32BufferAttribute(audience,3));
  const spectators=new T.Points(crowd,new T.PointsMaterial({size:.061,fog:false,color:0x61e4ff,transparent:true,opacity:.78,blending:T.AdditiveBlending}));
  scene.add(spectators);
  for(let j=0;j<42;j++)oval(-3+j*.146,.31,2.01,.068,.068,.068,0xffec94);
  const beam=new T.Mesh(new T.CylinderGeometry(.14,1.32,2.56,48,1,true),
    new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:"varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:"varying vec2 v; void main(){float a=smoothstep(0.,.38,v.y)*(.24+.06*sin(v.x*182.));gl_FragColor=vec4(1.,.82,.63,a);}"
    }));
  beam.position.y=1.86;
  scene.add(beam);
  const spot=new T.PointLight(0xff9447,10,5);
  spot.position.y=1.92;
  scene.add(spot);
  const goldLight=new T.MeshBasicMaterial({color:0xffdf88});
  const bulbShape=new T.SphereGeometry(1,10,8);
  const trim=new T.InstancedMesh(bulbShape,goldLight,130);
  let index=0;
  function light(x,y,z,w,h=w){
    trim.setMatrixAt(index++,new T.Matrix4().makeScale(w,h,w).setPosition(x,y,z));
  }
  for(const s of [-1,1]){
    for(const t of [-1,1])light(s*1.935,2.47,t*1.43,.2,.29);
    for(let j=-16;j<=16;j++){
      light(j*3.48/16,3.27+.63*(j/16)**6,s*2.355,.067);
    }
    for(let j=0;j<28;j++)light(-2.98+j*.22,.31,s*2.04,.036);
  }
  trim.count=index;
  scene.add(trim);
  const glow=document.createElement("canvas");
  glow.width=glow.height=128;
  const ctx=glow.getContext("2d");
  const halo=ctx.createRadialGradient(64,64,0,64,64,64);
  halo.addColorStop(0,"#fff4bf");
  halo.addColorStop(.19,"#ffad5588");
  halo.addColorStop(1,"#ee565500");
  ctx.fillStyle=halo;
  ctx.fillRect(0,0,128,128);
  const material=new T.SpriteMaterial({map:new T.CanvasTexture(glow),blending:T.AdditiveBlending,depthWrite:false});
  for(const s of [-1,1])for(const t of [-1,1]){
    const sprite=new T.Sprite(material);
    sprite.position.set(s*1.935,2.47,t*1.43);
    sprite.scale.setScalar(1.9);
    scene.add(sprite);
  }
  return {spot,beam,crowd:spectators,equalize};
}

export function mount(view,night,lit,signal,activate,fail) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.shadowMap.enabled=!night;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const canvas=renderer.domElement;
  view.append(canvas);
  const scene=new T.Scene();
  const overview=new T.OrthographicCamera(-1,1,1,-1,.04,80);
  const lens=new T.PerspectiveCamera(52,1,.04,night?210:80);
  let camera=lens;
  const home=document.querySelector("#home");
  const ambient=new T.HemisphereLight(0xfffaff,0xffd3b6,1.65);
  const sun=new T.DirectionalLight(0xffecc9,2);
  sun.position.set(4,10,4);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7});
  sun.shadow.normalBias=.025;
  sun.shadow.bias=-.00035;
  if(night){
    ambient.color.set(0xb8adff);
    ambient.groundColor.set(0x633685);
    ambient.intensity=1.1;
    sun.color.set(0x969dff);
    sun.intensity=1.55;
  }
  scene.add(ambient,sun);
  let frame,drag;
  const bubble=document.createElement("div");
  bubble.className="cupboard-bubble";
  bubble.setAttribute("role","status");
  bubble.textContent="咦，辉夜不在这里？";
  bubble.hidden=true;
  if(!night)view.append(bubble);
  const anchor=new T.Vector3();
  let reveal=false,bubbleTimer;
  function hideBubble(){
    reveal=false;
    clearTimeout(bubbleTimer);
    bubbleTimer=undefined;
    bubble.hidden=true;
  }
  signal.addEventListener("abort",()=>{hideBubble();bubble.remove();},{once:true});
  const resize=new ResizeObserver(fit);
  const weather=new MutationObserver(illuminate);
  signal.addEventListener("abort",()=>{
    resize.disconnect();
    weather.disconnect();
    cancelAnimationFrame(frame);
    scene.traverse(obj=>{
      obj.geometry?.dispose();
      obj.material?.map?.dispose();
      obj.material?.dispose();
      if(obj.isInstancedMesh) obj.dispose();
    });
    sun.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  },{once:true});
  canvas.addEventListener("webglcontextlost",fail,{signal});
  const main=new T.Group();
  scene.add(main);
  const architecture=group=>workshop(group,true);
  const kit=workshop(main,night);
  const interior=night ? stage(main,kit) : room(main,kit);
  if(!night)finishRoom(main,interior,kit,draw);
  let skyline,festival;
  kit.finish();
  if(night){
    main.position.set(0,moonMap.deck,moonMap.stage);
    for(const place of ["gate","stairs","shore"]){
      const part=waterside(architecture,place);
      part.position.z=moonMap[place]??0;
      if(place==="shore")part.position.y=moonMap.deck-.3;
      scene.add(part);
    }
    festival=lanterns(scene);
    skyline=horizon(architecture,signal);
    scene.add(skyline.group);
    sun.color.set(0xffdfbe);
    sun.intensity=1.2;
    ambient.intensity=2.15;
  }
  const initial=.58;
  let focusX=0,focusZ=1.47;
  let yaw=initial,pitch=.76,scale=1;
  let inside=false;

  let position=[...routes.living.start];
  const stopWalking=bindWalking(view,signal,(forward,side,elapsed)=>{
    if(!night&&!inside){
      // Change from a cutaway to eye level only when movement begins.
      view.closest("dialog").querySelector('[data-action="living"]').click();
    }
    const place=view.dataset.place;
    if(step(place,position,yaw,forward,side,elapsed,night?0:interior.bathDoor.rotation.y,night?0:interior.cabinet[0].rotation.y)){
      if(night && district(position[1])!==place){
        view.dataset.place=district(position[1]);
        view.dispatchEvent(new Event("districtchange"));
      }
      draw();
    }
  });
  function draw(){
    if(frame || signal.aborted) return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      const distance=20, center=1.22;
      camera.position.set(distance*Math.sin(yaw)*Math.cos(pitch),distance*Math.sin(pitch),distance*Math.cos(yaw)*Math.cos(pitch));
      camera.position.add(new T.Vector3(focusX,center,focusZ));
      camera.lookAt(focusX,center,focusZ);
      if(inside || night){
        const [x,z]=position;
        if(night){
          skyline.update(z,scene);
          interior.crowd.material.opacity=.72*(1-T.MathUtils.smoothstep(z,-34,-5));
          interior.crowd.visible=z< -5;
        }
        const height=eyeHeight(view.dataset.place,z);
        camera.position.set(x,height,z);
        camera.lookAt(x+Math.sin(yaw),height+Math.tan(pitch),z-Math.cos(yaw));
      }
      for(const {wall,dx,dz} of interior?.walls||[]){
        wall.visible=inside || dx*Math.sin(yaw)+dz*Math.cos(yaw)<.08;
      }
      camera.zoom=scale*(night?Math.min(1,camera.aspect*.76):inside?Math.max(.64,Math.min(1,camera.aspect*.66)):1);
      camera.updateProjectionMatrix();
      renderer.render(scene,camera);
      if(reveal && interior.cabinet[0].rotation.y>1.5){
        anchor.set(-1.87,1.15,4.89).project(camera);
        bubble.hidden=Math.abs(anchor.x)>1 || Math.abs(anchor.y)>1 || Math.abs(anchor.z)>1;
        bubble.style.left=`clamp(94px,${(anchor.x+1)*50}%,calc(100% - 94px))`;
        bubble.style.top=`max(64px,${(1-anchor.y)*50}%)`;
        if(!bubbleTimer)bubbleTimer=setTimeout(hideBubble,4200);
      }
    });
  }
  function illuminate(){
    if(!night){
      const dark=Number(home.style.getPropertyValue("--night"));
      const dusk=Number(home.style.getPropertyValue("--dusk"));
      const clear=home.dataset.weather==="clear";
      interior.sky.material.color.set(clear?0xffffff:0xc1cbd7).lerp(new T.Color(0xff9468),dusk).lerp(new T.Color(0x253963),dark);
      interior.sky.material.color.multiplyScalar(1.48);
      interior.windowLight.intensity=(clear?6:2)*(1-dark);
      view.style.setProperty("--sunlight",String((clear?1:.35)*(1-dark)));
      interior.moon.visible=dark>.55 && clear;
      interior.bulb.intensity=lit?9:0;
      sun.position.set(-4,5,-8);
      sun.intensity=(clear?3.9:.85)*(1-dark);
      sun.color.set(0xffefd4).lerp(new T.Color(0xff9060),dusk);
      ambient.intensity=1.74-dark*.84;
      ambient.groundColor.set(0xd7c3be);
      ambient.color.set(0xd7e4ff).lerp(new T.Color(0x779bff),dark);
    }
    draw();
  }
  function fit(){
    const w=view.clientWidth,h=view.clientHeight;
    if(!w||!h)return;
    lens.aspect=w/h;
    const half=Math.max(5.95,(night?6.64:7.64)*h/w);
    overview.top=half;
    overview.bottom=-half;
    overview.right=half*w/h;
    overview.left=-overview.right;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt((night?1050000:1500000)/(w*h))));
    renderer.setSize(w,h,false);
    draw();
  }
  let performanceFrame=0;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  signal.addEventListener("abort",()=>cancelAnimationFrame(performanceFrame),{once:true});
  const effects=night?null:roomEffects(interior,draw,signal,view.closest("dialog"),reduced);
  function playLights(){
    cancelAnimationFrame(performanceFrame);
    const start=performance.now();
    function cue(now){
      const t=reduced.matches?1:Math.min(1,(now-start)/3200);
      interior.equalize(now);
      interior.spot.color.setHSL(.06+.55*Math.sin(t*Math.PI),.94,.62);
      interior.spot.intensity=14+13*Math.sin(t*Math.PI*4)**2;
      interior.beam.rotation.z=.48*Math.sin(t*Math.PI*4);
      ambient.intensity=2.15+.8*Math.sin(t*Math.PI)**2;
      draw();
      if(t<1)performanceFrame=requestAnimationFrame(cue);
    }
    cue(start);
  }
  function control(action,value){
    if(action==="seal"){festival.light(value);draw();return;}
    if(action==="show"){playLights();return;}
    if(action==="meal"){interior.spoon.visible=true;draw();return;}
    if(action==="sinkCabinet"){
      if(inside && position[0]>-2.76 && position[0]<-1 && position[1]>4.09 && position[1]<5)return null;
      hideBubble();
      reveal=effects(action);
      return reveal;
    }
    if(action==="bathDoor"){
      if(inside && position[0]<-3.8 && position[0]>-5.69 && position[1]>.9 && position[1]<2.78)return null;
      return effects(action);
    }
    if(["fan","tap","bathTap","wardrobe"].includes(action)||action?.startsWith("outfit"))return effects(action,value);
    if(!night && ["living","shelf","kitchen","closet","entry","bath","reset"].includes(action)){
      hideBubble();
      inside=action!=="reset";
      camera=inside?lens:overview;
      interior.ceiling.visible=inside;
      view.dataset.place=inside?"living":"room";
    }
    if(night && ["reset","gate","stairs","shore"].includes(action)){
      const place=action==="reset"?"stage":action;
      position=[...routes[place].start];
      view.dataset.place=place;
      yaw=0;pitch=place==="stairs" ? .17:place==="shore"?-.055:place==="stage" ? .04:0;scale=1;
    }
    if(!night && action==="reset"){focusX=0;focusZ=1.47;yaw=initial;pitch=.76;scale=1;}
    if(action==="lamp"){lit=value;illuminate();}
    if(action==="left")yaw-=.25;
    if(action==="right")yaw+=.25;
    if(action==="in"||action==="out")scale=T.MathUtils.clamp(scale*(action==="in"?1.2:1/1.2),.7,2.5);
    if(action==="bath"){effects("bathDoor",true);position=[-4.53,1.59];yaw=-1.98;pitch=-.17;scale=.78;}
    if(action==="living"){position=[...routes.living.start];yaw=.029;pitch=-.115;scale=1.12;}
    if(action==="closet"){position=[-.93,.36];yaw=-1.27;pitch=-.086;scale=1;}
    if(action==="kitchen"){position=[-1.35,2.34];yaw=-2.84;pitch=-.29;scale=.91;}
    if(action==="shelf"){position=[1.65,.12];yaw=.946;pitch=-.46;scale=.93;}
    if(action==="entry"){position=[-.58,-2.33];yaw=-3.06;pitch=-.056;scale=.98;}
    draw();
  }
  canvas.addEventListener("wheel",e=>{
    e.preventDefault();
    control(e.deltaY<0?"in":"out");
  },{signal,passive:false});
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,yaw,pitch};
  };
  function pick(e){
    const rect=canvas.getBoundingClientRect();
    const ray=new T.Raycaster();
    ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
    if(night && view.dataset.place!=="stage")return festival.pick(ray);
    const hit=ray.intersectObjects(main.children).find(({object})=>{
      if(!object.userData.targets&&!object.userData.target)return false;
      for(let p=object;p;p=p.parent)if(!p.visible||p.scale.y<0)return false;
      return true;
    });
    return hit?.object.userData.target || hit?.object.userData.targets?.[hit.instanceId] || (night&&hit?"light":null);
  }
  const titles={drum0:"敲太鼓",drum1:"敲太鼓",seal0:"点亮月灯",seal1:"点亮花灯",seal2:"点亮潮灯",sinkCabinet:"开关洗菜台下的柜门",bathDoor:"推开或关上浴室门",ac:"空调",tap:"厨房水龙头",bathTap:"洗手台水龙头",wardrobe:"开关衣柜",light:night?"舞台灯光":"吊灯"};
  Object.assign(titles,{outfit0:"彩叶的水手服",outfit1:"彩叶的向日葵浴衣",outfit2:"辉夜的黑 T 恤"});
  let hoverTime=0;
  canvas.onpointermove=e=>{
    if(!drag && e.pointerType==="mouse" && main.visible && performance.now()-hoverTime>65){
      hoverTime=performance.now();
      const id=pick(e);
      canvas.style.cursor=id?"pointer":"";
      canvas.title=id?(titles[id]||document.querySelector(id)?.getAttribute("aria-label")||""):"";
    }
    if(!drag||!e.isPrimary)return;
    const x=e.clientX-drag.x,y=e.clientY-drag.y;
    if(Math.hypot(x,y)<5&&!drag.moved)return;
    drag.moved=true;
    const orbit=!night&&!inside;
    yaw=drag.yaw-x*.006*(orbit?1:-1);
    pitch=T.MathUtils.clamp(drag.pitch+y*.006,orbit ? .13:-1.32,orbit?1.33:.92);
    control();
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.onpointerup=e=>{
    if(!drag||drag.moved||!e.isPrimary||!main.visible)return;
    const target=pick(e);
    if(target){
      stopWalking();
      activate(target||"light");
    }
  };
  if(!night)weather.observe(home,{attributes:true,attributeFilter:["style","data-weather"]});
  resize.observe(view);
  if(!night)control("living");
  fit();
  illuminate();
  return control;
}
