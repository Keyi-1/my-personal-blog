import * as T from "three";

const white=0xf1f3f6, ink=0x273043, silver=0xadbaca;
const halfPi=Math.PI/2;
export const plateX=.244;

function decal(scene,x,y,z,w,h,yaw,target,paint) {
  const canvas=document.createElement("canvas");
  canvas.width=512;
  canvas.height=Math.round(512*h/w);
  paint(canvas.getContext("2d"),canvas.width,canvas.height);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const label=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map}));
  label.position.set(x,y,z);
  label.rotation.y=yaw;
  label.userData.target=target;
  scene.add(label);
}

export function mediaShelf(scene,{box}) {
  const books=".room-books",films=".room-films";
  const colors=[0x447da9,0xf7c39a,0x589e94,0xe58775,0xffedbe,0x49578a];
  for(const y of [.12,.9,1.68])box(3.54,y,-1.11,.82,.09,2.12,white,y<.9?films:books);
  for(const z of [-2.2,0]){
    for(const y of [.48,1.295])box(3.54,y,z,.82,.815,.08,white,y<.9?films:books);
  }
  box(3.93,.49,-1.1,.04,.73,2.13,ink,films);
  box(3.93,1.29,-1.1,.04,.7,2.13,0xc6c4c1,books);
  for(let i=0;i<13;i++){
    const z=-2.056+i*.157,h=.45+.19*Math.sin(i*7+1)**2;
    const x=3.19+.038*Math.cos(i*7);
    box(x+.29,.945+h/2,z,.58,h,.145,colors[i%6],books);
    box(x-.004,1.09,z,.012,.046,.119,0xffefdd,books);
    box(x-.004,.945+h-.09,z,.012,.027,.119,ink,books);
  }
  for(let i=0;i<16;i++){
    const z=-2.096+i*.092;
    box(3.47,.465,z,.52,.6,.086,ink,films);
    box(3.205,.478,z,.014,.455,.076,colors[(i+2)%6],films);
    box(3.196,.323,z,.006,.06,.051,white,films);
  }
  // One face-out case, plus an end panel visible from the entry.
  function cover(c,w,h){
    const grad=c.createLinearGradient(0,0,w,h);
    grad.addColorStop(0,"#23254c");grad.addColorStop(1,"#834361");
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    c.fillStyle="#ffe1a1";
    for(const y of [22,h-45])for(let i=0;i<10;i++)c.fillRect(i*50+13,y,31,23);
    c.beginPath();c.arc(w/2,h*.39,113,0,Math.PI*2);c.fill();
    c.fillStyle="#492b4a";
    for(let i=0;i<5;i++){
      const t=i*Math.PI*.4;
      c.beginPath();c.arc(w/2+65*Math.sin(t),h*.39+65*Math.cos(t),29,0,Math.PI*2);c.fill();
    }
    c.fillStyle="#fff1cc";c.textAlign="center";c.font="bold 83px sans-serif";
    c.fillText("推荐电影",w/2,h*.82);
  }
  box(3.28,.482,-.35,.16,.63,.51,ink,films);
  decal(scene,3.197,.482,-.35,.49,.604,-halfPi,films,cover);
  decal(scene,3.54,.48,.043,.65,.71,0,films,cover);
  decal(scene,3.54,1.29,.043,.65,.68,0,books,(c,w,h)=>{
    c.fillStyle="#477b78";c.fillRect(0,0,w,h);
    c.strokeStyle="#ffeab9";c.lineWidth=9;c.strokeRect(18,18,w-36,h-36);
    c.fillStyle="#fff1cc";c.textAlign="center";c.font="bold 83px sans-serif";
    c.fillText("推荐书籍",w/2,h*.8);
    for(const s of [-1,1]){
      c.beginPath();c.moveTo(256,142);c.quadraticCurveTo(256+s*68,100,256+s*143,115);
      c.lineTo(256+s*143,254);c.quadraticCurveTo(256+s*68,239,256,281);c.stroke();
    }
  });
}

// The table top is y=.79. Both padded rings and the crown of the band touch it.
export function headset({add,round,box}) {
  const id=".room-headphones",pink=0xef8fa5,blush=0xffcbd1;
  const ring=new T.TorusGeometry(.105,.033,12,40);
  const x=1.115,z=1.055;
  for(const s of [-1,1]){
    const cx=x+s*.183;
    add(ring,cx,.823,z,1,1.08,1,ink,id,halfPi);
    round(cx,.865,z,.274,.022,.296,ink,id);
    round(cx,.905,z,.292,.06,.317,pink,id);
    round(cx,.939,z,.253,.012,.275,blush,id);
    round(cx,.948,z,.158,.011,.158,0x43516c,id);
    round(cx,.956,z,.124,.008,.124,0x7ce0de,id);
    box(cx,.908,z-.167,.078,.039,.06,silver,id);
  }
  const band=new T.CatmullRomCurve3([
    [-.183,.907,.873],[-.218,.884,.774],[-.223,.854,.626],
    [-.148,.831,.503],[0,.82,.457],[.148,.831,.503],
    [.223,.854,.626],[.218,.884,.774],[.183,.907,.873]
  ].map(([dx,y,b])=>new T.Vector3(x+dx,y,b)));
  const arch=new T.TubeGeometry(band,56,.03,12);
  arch.computeBoundingBox();
  add(arch,0,.79-arch.boundingBox.min.y,0,1,1,1,pink,id);
  // Flat triangular cat ears extend out from the crown in the plane of the band.
  for(const s of [-1,1]){
    const points=new T.Shape();
    points.moveTo(0,0);points.lineTo(.128,0);points.lineTo(.067,.121);points.closePath();
    const ear=new T.ExtrudeGeometry(points,{depth:.023,bevelThickness:.004,bevelSize:.005,bevelSegments:2});
    const angle=s*.58;
    add(ear,x+s*.16-.064*Math.cos(angle),.821,.525-.064*Math.sin(angle),1,1,1,pink,id,-halfPi,0,-angle);
  }
}

export function kitchen(scene,{box,round,add},workshop){
  // A two-door fridge opens into the aisle (+X). The calendar faces the living area.
  const calendar=".room-calendar";
  box(-3.29,.084,3.42,.99,.1,1.06,ink);
  box(-3.32,1.19,3.42,1.063,2.13,1.21,0xd9e3ec);
  box(-2.778,1.187,3.42,.024,2.085,1.17,0x5c6a7a);
  for(const [y,h,handle] of [[.496,.718,.74],[1.563,1.35,1.015]]){
    box(-2.692,y,3.42,.159,h,1.2,white);
    box(-2.603,handle,3.42,.026,.058,.93,0x586472);
    box(-2.58,handle+.022,3.42,.045,.022,.945,silver);
  }
  box(-2.605,2.105,3.83,.019,.091,.226,ink);
  box(-2.592,2.107,3.83,.009,.022,.13,0x7bfed9);
  decal(scene,-3.467,1.49,2.809,.509,.647,Math.PI,calendar,(c,w,h)=>{
    const now=new Date(),year=now.getFullYear(),month=now.getMonth();
    const offset=new Date(year,month,1).getDay(),days=new Date(year,month+1,0).getDate();
    c.fillStyle="#fffbed";c.fillRect(0,0,w,h);
    c.fillStyle="#cf5b53";c.fillRect(0,0,w,112);
    c.textAlign="center";c.font="bold 60px sans-serif";c.fillStyle="white";
    c.fillText(year+"  /  "+(month+1),w/2,80);
    c.font="bold 36px sans-serif";
    for(let i=0;i<7;i++){
      c.fillStyle="#5c827d";c.fillText("日一二三四五六"[i],46+i*70,176);
    }
    for(let i=0;i<days;i++){
      const col=(offset+i)%7, x=46+col*70,y=248+Math.floor((offset+i)/7)*70;
      c.fillStyle=col===0?"#c6524d":"#364059";
      c.fillText(i+1,x,y);
      if(i+1===now.getDate()){
        c.strokeStyle="#e47258";c.lineWidth=5;c.beginPath();c.arc(x,y-14,30,0,Math.PI*2);c.stroke();
      }
    }
  });
  for(const x of [-3.65,-3.29])round(x,1.786,2.791,.066,.03,.066,0x66ada5,calendar,halfPi);
  // Microwave with a glass door and separate controls
  box(-3.29,2.535,3.42,.849,.55,1.075,white);
  box(-2.856,2.535,3.33,.032,.45,.792,ink);
  box(-2.837,2.535,3.325,.009,.336,.666,0x465673);
  box(-2.827,2.535,3.68,.037,.383,.028,silver);
  for(const y of [2.45,2.62])round(-2.836,y,3.843,.1,.064,.1,0x647281,null,0,0,halfPi);

  // A continuous counter rim surrounds a recessed steel basin.
  const steel=0xb6c8d4, enamel=0xa7bca5;
  box(-2.54,.087,5.414,2.622,.113,.775,0x46515b);
  // Leave the bay beneath the sink hollow, including behind the swinging doors.
  const id="sinkCabinet";
  box(-3.219,.658,5.432,1.348,1.034,.864,0x75858b);
  for(const x of [-3.55,-2.876]){
    box(x,.658,4.97,.651,1.013,.065,enamel);
    box(x,1.039,4.92,.26,.033,.045,ink);
  }
  box(-1.87,.162,5.427,1.36,.055,.855,0x7a906c,id);
  box(-1.87,.67,5.848,1.36,1.01,.038,0x4e6353,id);
  for(const x of [-2.533,-1.212])box(x,.658,5.432,.045,1.034,.864,enamel,id);
  box(-2.01,.938,5.371,.984,.022,.634,0x8396a1,id);
  const waste=new T.CatmullRomCurve3([[-2.08,.935,5.46],[-2.08,.78,5.46],[-2.08,.726,5.77],[-2.08,.19,5.77]].map(p=>new T.Vector3(...p)));
  add(new T.TubeGeometry(waste,20,.041,10),0,0,0,1,1,1,silver,id);
  const doors=[-1,1].map(sign=>{
    const door=new T.Group(),panel=workshop(door);
    door.position.set(-1.87+sign*.666,.658,4.962);
    panel.box(-sign*.332,0,0,.656,1.013,.062,enamel,id);
    for(const y of [-.34,.34])panel.round(0,y,0,.04,.092,.04,silver,id);
    for(const x of [.335,.55])panel.box(-sign*x,.36,-.049,.028,.041,.058,ink,id);
    panel.box(-sign*.443,.36,-.079,.266,.041,.031,ink,id);
    panel.finish();
    scene.add(door);
    return door;
  });
  box(-2.54,1.213,4.988,2.77,.08,.132,steel);
  box(-2.54,1.213,5.785,2.77,.08,.194,steel);
  box(-3.213,1.213,5.371,1.424,.08,.634,steel);
  box(-1.337,1.213,5.371,.364,.08,.634,steel);
  box(-2.01,.95,5.371,.984,.026,.634,0x627f90);
  for(const x of [-2.493,-1.527])box(x,1.108,5.371,.016,.29,.634,0x91a9bc);
  for(const z of [5.06,5.682])box(-2.01,1.108,z,.965,.29,.012,0x8498aa);
  round(-2.08,.968,5.46,.162,.01,.162,steel);
  round(-2.08,.976,5.46,.104,.007,.104,ink);
  // A raised stainless mounting deck bridges the rear lip.
  box(-2.07,1.23,5.674,.251,.046,.225,steel);
  kitchenTap({box,round,add});
  round(-1.36,1.414,5.599,.168,.322,.168,0x68afb3);
  round(-1.36,1.601,5.599,.071,.064,.071,white);
  box(-1.407,1.647,5.599,.154,.03,.04,white);
  box(-1.349,1.287,5.24,.213,.068,.31,0xffdf8e);
  // Hob with a hollow pan and handle, leaving the adjacent sink clear.
  box(-3.214,1.287,5.414,1.06,.068,.748,0x424b56);
  round(-3.07,1.35,5.445,.633,.06,.633,ink);
  const profile=[[0,0],[.245,0],[.29,.032],[.35,.169],[.33,.169],[.266,.047],[.24,.027],[0,.027]];
  add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),40),-3.07,1.38,5.445,1,1,1,0x962e33);
  box(-2.694,1.513,5.27,.34,.067,.103,0x513236,null,0,.49);
  for(const z of [5.22,5.63])round(-3.69,1.346,z,.097,.05,.097,silver);
  return doors;
}

export function kitchenTap({box,round,add}){
  const faucet=new T.CatmullRomCurve3([
    [-2.07,1.27,5.636],[-2.07,1.618,5.636],[-2.07,1.707,5.599],
    [-2.07,1.709,5.493],[-2.07,1.614,5.455]
  ].map(p=>new T.Vector3(...p)));
  add(new T.TubeGeometry(faucet,32,.029,12),0,0,0,1,1,1,0xe0e8f1,"tap");
  round(-2.07,1.322,5.636,.11,.138,.11,0x8097ae,"tap");
  round(-2.07,1.6,5.455,.079,.075,.079,silver,"tap");
  box(-1.964,1.359,5.636,.17,.034,.043,silver,"tap");
}
