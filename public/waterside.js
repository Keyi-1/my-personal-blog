import { moonMap } from "./walking.js";
import * as T from "three";

export function waterside(workshop,place) {
  const gate=place==="gate";
  const stairs=place==="stairs";
  const group=new T.Group();
  const buildings=new T.Group();
  group.add(buildings);
  const {box,round,add,finish}=workshop(buildings);
  const vermilion=0xb53326,slate=0x262039;
  const bulbs=[];
  const petals=[];
  let seed=49;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  function cherry(x,y,z){
    const bark=0x462433;
    round(x,y+1.13,z,.26,2.3,.26,bark);
    for(let b=0;b<9;b++){
      const a=b*2.4;
      const tip=new T.Vector3(1.46*Math.cos(a),.96+rand()*1.24,1.46*Math.sin(a));
      const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),tip.clone().normalize()));
      round(x+tip.x/2,y+1.18+tip.y/2,z+tip.z/2,.096,tip.length(),.096,bark,null,rot.x,rot.y,rot.z);
      for(let j=0;j<115;j++){
        const r=Math.sqrt(rand()),u=rand()*Math.PI*2;
        petals.push(x+tip.x+r*Math.cos(u),y+1.15+tip.y+(rand()-.5)*1.21*(1.35-r),z+tip.z+r*Math.sin(u));
      }
    }
  }
  const glowing=new T.Group();
  group.add(glowing);
  const light=workshop(glowing);
  function torii(z,y,w){
    for(const side of [-1,1]){
      round(side*w*.3,y+w*.316,z,w*.05,w*.68,w*.05,vermilion,null,0,0,side*.026);
      round(side*w*.307,y+w*.051,z,w*.057,w*.102,w*.057,slate);
      round(side*w*.293,y+w*.572,z,w*.067,w*.025,w*.067,0xc68c49);
      lamp(side*w*.217,y+w*.432,z,.46);
    }
    box(0,y+w*.494,z,w*.81,w*.04,w*.039,vermilion);
    box(0,y+w*.567,z,w*.075,w*.121,w*.057,0xb78540);
    box(0,y+w*.567,z,w*.061,w*.106,w*.062,slate);
    for(let i=-12;i<=12;i++){
      const t=i/12;
      box(w*t/24,y+w*(.64+.046*t**4),z,w*.047,w*.051,w*.059,vermilion,null,0,0,.368*t**3);
      box(w*t/24,y+w*(.671+.046*t**4),z,w*.048,w*.024,w*.089,slate,null,0,0,.368*t**3);
    }
  }
  function lamp(x,y,z,w){
    light.box(x,y,z,w,w*1.56,w,0xffdb8b);
    for(const side of [-1,1]){
      box(x,y+side*w*.8,z,w*1.13,.06,w*1.13,slate);
      for(const t of [-1,1])box(x+side*w*.49,y,z+t*w*.49,.03,w*1.56,.03,slate);
    }
    bulbs.push(x,y,z+w*.53,x,y,z-w*.53);
  }
  if(gate){
    for(let i=0;i<65;i++)box(0,-.066,10.71-i*.493,2.54,.141,.49,i%2?0x6d4d66:0x765773);
    const plaque=document.createElement("canvas");
    plaque.width=128;plaque.height=224;
    const ink=plaque.getContext("2d");
    ink.fillStyle="#301929";ink.fillRect(0,0,128,224);
    ink.strokeStyle="#fcca70";ink.lineWidth=4;ink.strokeRect(6,6,116,212);
    ink.font="bold 56px serif";ink.fillStyle="#ffdf88";ink.textAlign="center";
    ink.shadowColor="#ff9042";ink.shadowBlur=12;
    [..."月夜見"].forEach((ch,i)=>ink.fillText(ch,64,63+i*66));
    const plaqueMap=new T.CanvasTexture(plaque);
    plaqueMap.colorSpace=T.SRGBColorSpace;
    const sign=new T.Mesh(new T.PlaneGeometry(.53,.84),new T.MeshBasicMaterial({map:plaqueMap}));
    sign.position.set(0,3.88,.187);
    group.add(sign);
    for(let i=0;i<4;i++){
      const z=-i*7;
      for(const s of [-1,1]){
        round(s*2,2.3,z,.41,4.6,.41,vermilion,null,0,0,s*.035);
        round(s*2.06,.46,z,.46,.92,.46,slate);
        round(s*1.94,4.28,z,.57,.13,.57,vermilion);
        for(let k=0;k<4;k++)lamp(s*1.46,.31,z+1.75*k,.34);
      }
      box(0,3.38,z,5.65,.27,.24,vermilion);
      box(0,3.88,z,.64,.94,.26,0xffb542);
      box(0,3.88,z+.15,.51,.81,.06,slate);
      for(let j=-10;j<=10;j++){
        const u=j/10;
        box(j*.34,4.55+.42*u**4,z,.39,.41,.48,vermilion,null,0,0,.44*u**3);
        box(j*.34,4.83+.42*u**4,z,.39,.18,.73,slate,null,0,0,.44*u**3);
      }
    }
    for(let i=0;i<84;i++){
      const x=Math.sin(i*3.4)*28;
      if(Math.abs(x)>2.5)lamp(x,.21,-6-i*.33,.22);
    }
  }else if(stairs){
    // Landings extend past both ends of the walkable staircase.
    box(0,-.21,6.117,6.4,.42,3.745,0x773f38);
    box(0,1.21,-8.9,10.6,2.52,6.67,0x6a3431);
    torii(-11.55,moonMap.deck,11.2);
    for(const s of [-1,1]){
      cherry(s*4.38,moonMap.deck,-7.42);
      cherry(s*6.04,moonMap.deck,-11.05);
    }

    for(const s of [-1,1]){
      for(let i=0;i<4;i++){
        const z=4.5+i*1.07;
        round(s*2.77,.48,z,.15,.96,.15,vermilion);
        lamp(s*2.77,1.18,z,.31);
        if(i!==2)lamp(s*3.12,2.86,-6.1-i*1.86,.41);
      }
      box(s*2.77,.89,6.08,.16,.14,3.32,vermilion);
      for(let i=0;i<5;i++){
        const z=3.26-i*1.96,y=.13*(4*i+1.5);
        box(s*2.59,y+2.25,z,.05,2.55,1.63,0xdda173);
        for(let j=-4;j<=4;j++)box(s*2.54,y+2.25,z+j*.18,.061,2.55,.034,0x52192c);
        for(const h of [1,1.44,2.17,2.91,3.49])box(s*2.51,y+h,z,.084,.058,1.8,vermilion);
        box(s*2.69,y+3.85,z,1.09,.19,1.96,slate,null,0,0,s*.21);
        light.box(s*2.34,y+3.62,z,.033,.025,1.96,0xffb568);
        for(let k=-4;k<=4;k++)box(s*2.57,y+3.74,z+k*.211,.98,.085,.068,0x8f392d,null,0,0,s*.21);
      }
    }
    const umbrella=new T.ConeGeometry(.78,.32,20);
    for(let i=0;i<20;i++){
      const z=4-i*.49, y=i*.13;
      box(0,y/2-.09,z,5.4,y+.18,.49,i%2?0x8c4835:0x784235);
      box(0,y,z+.2,5.4,.018,.043,0xc88959);
      for(const s of [-1,1]){
        if(i%2===0)lamp(2.29*s,y+.18,z,.22);
        box(s*2.94,y+2.18,z,.64,4.5,.5,0x652126);
        box(s*2.59,y+1.53,z,.12,.06,.5,0xe7ae62);
        if(i%4===0){
          round(s*2.57,y+2.95,z,.25,5.9,.25,vermilion);
          lamp(s*2.28,y+2.45,z,.32);
          add(umbrella,s*1.84,y+4.52,z,1,1,1,i%8?0xd65839:0xc288ce,null,.23,0,s*.43);
          round(s*1.84,y+4.21,z,.037,.61,.037,slate);
          for(let j=0;j<12;j++){
            const angle=j*Math.PI/6;
            const rib=new T.Vector3(.37*Math.cos(angle),-.16,.37*Math.sin(angle));
            const tilt=new T.Euler(.23,0,s*.43);
            const at=rib.clone().add(new T.Vector3(0,.15,0)).applyEuler(tilt);
            const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),rib.normalize().applyEuler(tilt)));
            round(s*1.84+at.x,y+4.52+at.y,z+at.z,.017,.804,.017,0x682832,null,rot.x,rot.y,rot.z);
          }
        }
      }
    }
    for(const y of [5.45,6.22])box(0,y,-3.8,6.2,.33,.36,vermilion);
  }else{
    // The boardwalk sits on tall piers above the same lake as the entrance.
    const {near,far,loopX,shore}=moonMap;
    const timber=0x754334;
    for(const side of [-1,1]){
      for(const z of [10.5,4,-2,-10.9]){
        box(side*12.38,-.96,z,2.17,2.48,2.6,0x563647);
        cherry(side*12.34,.28,z);
      }
      for(let i=0;i<=21;i++){
        const z=near-shore-i;
        box(side*loopX,.14,z,2.42,.32,.988,i%2?timber:0x935042);
        for(const t of [-1,1]){
          if(t===-1 && (i<=1 || i>=20))continue;
          const x=side*(loopX+t*1.13);
          round(x,-.67,z,.119,3.38,.119,vermilion);
          if(i%3===0)lamp(x,1.32,z,.33);
        }
      }
      for(const t of [-1,1])for(const y of [.55,.95]){
        box(side*(loopX+t*1.13),y,(near+far)/2-shore,.085,.095,t===1?21:17,vermilion);
      }
      for(const crossing of [near,far]){
        const z=crossing-shore;
        const inner=crossing===near?5.3:1.326,w=loopX+1.21-inner;
        box(side*(inner+w/2),.124,z,w,.35,2.41,timber);
        for(const t of [-1,1]){
          for(let x=inner+.1;x<loopX-1.07;x+=1.7){
            round(x*side,-.678,z+t*1.122,.15,3.37,.15,vermilion);
            lamp(x*side,1.27,z+t*1.122,.31);
          }
          box(side*(inner+(w-2.31)/2),.917,z+t*1.122,w-2.31,.1,.11,vermilion);
        }
      }
      for(let j=-14;j<=11;j++){
        if(Math.abs(j-(far-shore))<=1)continue;
        round(side*1.22,-.72,j,.098,3.34,.098,vermilion);
        if(j%3===0)lamp(side*1.22,1.24,j,.31);
      }
      for(const [z,length] of [[-11.84,5.76],[3.25,16.5]]){
        for(const y of [.47,.86])box(side*1.22,y,z,.068,.083,length,vermilion);
        box(side*1.22,.92,z,.093,.043,length,slate);
      }
    }
    const roof=new T.CylinderGeometry(.29,1,1,4);
    for(const s of [-1,1]){
      for(const z of [8.8,3.86,-1.2,-11.66]){
        const x=s*5.87;
        box(x,.109,z,4.1,.37,4.4,0x81392b);
        light.box(x,1.61,z,2.8,2.5,3.22,0xffb567);
        for(const t of [-1,1]){
          for(let k=-5;k<=5;k++){
            box(x+t*1.43,1.57,z+k*.31,.085,2.35,.055,vermilion);
            box(x+k*.28,1.57,z+t*1.63,.055,2.35,.08,vermilion);
          }
          for(const h of [.51,1.66,2.68])box(x+t*1.46,h,z,.16,.12,3.63,vermilion);
          for(const j of [-1,1])round(x+t*1.61,1.68,z+j*1.82,.21,2.68,.21,vermilion);
          lamp(x-s*1.98,2.21,z+t*1.58,.37);
        }
        for(let j=0;j<5;j++)add(roof,x,2.96+j*.22,z,3.55-j*.48,.65,3.55-j*.48,slate,null,0,Math.PI/4);
      }
      for(const z of [8.8,3.86,-1.2,-11.66]){
        const x=s*5.87;
        for(const y of [1.02,1.32,2.24,2.43])box(x-s*1.46,y,z,.065,.035,3.45,0x582533);
        for(const t of [-1,1])for(const u of [-1,1])round(x+u*1.84,-1.153,z+t*1.88,.23,2.25,.23,slate);
      }
    }
    for(let i=0;i<91;i++)box(0,.172,11.62-i*.291,2.65,.256,.288,i%2?0x9a5947:0x915043);
    // Piers beneath the stage.
    for(const x of [-2.65,2.65])for(const z of [-19.61,-16.39])round(x,-.945,z,.41,2.55,.41,slate);
  }
  finish();
  light.finish();
  for(const mesh of glowing.children){
    mesh.material.dispose();
    mesh.material=new T.MeshBasicMaterial();
    mesh.castShadow=false;
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(bulbs,3));
  const texture=document.createElement("canvas");
  texture.width=texture.height=64;
  const context=texture.getContext("2d");
  const gradient=context.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,"#fffce0");
  gradient.addColorStop(.23,"#ffc07199");
  gradient.addColorStop(1,"#ff784000");
  context.fillStyle=gradient;
  context.fillRect(0,0,64,64);
  group.add(new T.Points(geo,new T.PointsMaterial({map:new T.CanvasTexture(texture),size:1.54,opacity:.62,depthTest:true,depthWrite:false,transparent:true,blending:T.AdditiveBlending})));
  if(petals.length){
    const branches=new T.BufferGeometry();
    branches.setAttribute("position",new T.Float32BufferAttribute(petals,3));
    const colors=[];
    const palette=[0xffd6eb,0xf6a1b8,0xffebef,0xcc92ca,0xd18cbc].map(c=>new T.Color(c));
    for(let i=0;i<petals.length;i+=3)colors.push(...palette[Math.floor(rand()*5)].toArray());
    branches.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    const bloom=document.createElement("canvas");
    bloom.width=bloom.height=64;
    const brush=bloom.getContext("2d");
    brush.fillStyle="white";
    for(let j=0;j<65;j++){
      const a=rand()*Math.PI*2,r=rand()*28;
      brush.beginPath();
      brush.arc(32+Math.cos(a)*r,32+Math.sin(a)*r,2+rand()*4,0,Math.PI*2);
      brush.fill();
    }
    group.add(new T.Points(branches,new T.PointsMaterial({map:new T.CanvasTexture(bloom),size:.46,vertexColors:true,alphaTest:.42})));
  }
  return group;
}
