// Floor plan in model coordinates. Bounds include a small shoulder clearance.
const obstacles = [
  [-4,-1.58,-2.8,.29],        // bedding
  [-1.59,-.75,-1.48,-.64],  // fan
  [.55,4,-2.8,-1.5],         // writing desk
  [1.29,2.47,-1.8,-.56],    // chair
  [2.94,4,-2.5,.22],         // shelves
  [-4,-2.42,2.58,4.26],      // fridge
  [-4,-.97,4.69,6],          // kitchen
  [1.73,4,3.26,3.82],          // laundry partition
  [1.89,4,3.82,6],             // washer
  [2.81,4,2.19,3.4],           // cartons
  [-7,-5.91,1,2.46],           // washbasin
  [-7,-4.16,2.26,4]            // bathtub
];

export const routes = {
  living: {start:[-.18,5.28], bounds:[-3.61,3.61,-2.43,5.57]},
  gate: {start:[0,38]},
  stairs: {start:[0,6.6]},
  shore: {start:[0,-19.1]},
  stage: {start:[0,-33.3]}
};

// Landmarks are waypoints in the same world. Crossings link both side
// promenades to the central causeway on either side of the lantern quarter.
export const moonMap={gate:29,shore:-24,stage:-42,deck:19*.13,loopX:10.25,near:-10,far:-31};
export function district(z){
  return z>7.9?"gate":z> -7?"stairs":z> -32.3?"shore":"stage";
}
function onPath(x,z){
  const a=Math.abs(x),{near,far,loopX,stage}=moonMap;
  if(z>39.4 || z<stage-1.65)return false;
  if(z>7.95)return a<=1.03;
  if(z> -5.67)return a<=1.89;
  if(a<=.81)return true;
  if(z<stage+1.62){
    if(z>stage-.44 && z<stage+.81)return a<1.08;
    return a<2.08;
  }
  if(z> -12.4 && z< -5.72 && a<2.49)return true;
  if(z>near-.8 && z<near+.8 && a<loopX+.8)return true;
  if(z>far-.8 && z<far+.8 && a<loopX+.8)return true;
  return z>=far && z<=near && Math.abs(a-loopX)<.8;
}

function allowed(place,x,z,doorAngle) {
  if(place!=="living")return onPath(x,z);
  if(x< -3.61){
    if(x< -5.91 || z<1.36 || z>2.26)return false;
    // Leave shoulder room on either side of the moving leaf.
    const dx=x+4,dz=z-1.105;
    const along=Math.min(1.49,Math.max(0,dx*Math.sin(doorAngle)+dz*Math.cos(doorAngle)));
    return Math.hypot(dx-along*Math.sin(doorAngle),dz-along*Math.cos(doorAngle))>.23;
  }
  const [left,right,far,near]=routes[place].bounds;
  if(x<left || x>right || z<far || z>near)return false;
  if(((x-.38)/1.5)**2+((z-.89)/1.12)**2<1)return false;
  return !obstacles.some(([a,b,c,d])=>x>a && x<b && z>c && z<d);
}

export function eyeHeight(place,z) {
  if(place==="living")return 1.79;
  const stairs=Math.max(0,Math.min(moonMap.deck,(4-z)*.13/.49));
  const stage=Math.max(0,Math.min(.51,(moonMap.stage+3.28-z)*.38));
  return 1.72+stairs+stage;
}

export function step(place,position,yaw,forward,side,seconds,doorAngle=0,cabinetAngle=0) {
  const distance=Math.min(seconds,.05)*(place==="living"?1.9:3.6)/Math.max(1,Math.hypot(forward,side));
  const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*side)*distance;
  const dz=(-Math.cos(yaw)*forward+Math.sin(yaw)*side)*distance;
  const [x,z]=position;
  // Resolve axes independently to slide along walls.
  const clear=(a,b)=>allowed(place,a,b,doorAngle) && !(place==="living" && cabinetAngle>0 && a>-2.76 && a<-1 && b>4.09 && b<5);
  if(clear(x+dx,z))position[0]+=dx;
  if(clear(position[0],z+dz))position[1]+=dz;
  return x!==position[0] || z!==position[1];
}

export function bindWalking(view,signal,move) {
  const pad=document.createElement("div");
  pad.className="walk-pad";
  pad.setAttribute("aria-hidden","true");
  pad.innerHTML="<span></span>";
  view.append(pad);
  const keys=new Set();
  const codes={KeyW:"up",ArrowUp:"up",KeyS:"down",ArrowDown:"down",KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right"};
  let x=0,y=0,last=0,frame=0,pointer;
  function resetPad(){
    x=y=0;
    pointer=undefined;
    pad.firstChild.style.transform="";
  }
  function stop(){
    keys.clear();
    resetPad();
    cancelAnimationFrame(frame);
    frame=0;
  }
  function tick(now){
    frame=0;
    if(!view.closest("dialog").open || document.querySelector("#scene-panel").open || document.hidden)return stop();
    const forward=y+Number(keys.has("up"))-Number(keys.has("down"));
    const side=x+Number(keys.has("right"))-Number(keys.has("left"));
    if(!forward&&!side)return;
    move(forward,side,(now-last)/1000);
    last=now;
    frame=requestAnimationFrame(tick);
  }
  function start(){
    if(frame)return;
    const now=performance.now();
    last=now-16;
    tick(now);
  }
  const dialog=view.closest("dialog");
  dialog.addEventListener("keydown",e=>{
    if(!codes[e.code] || e.ctrlKey || e.metaKey || e.altKey)return;
    e.preventDefault();
    keys.add(codes[e.code]);
    start();
  },{signal});
  window.addEventListener("keyup",e=>{
    if(keys.delete(codes[e.code]) && !keys.size && pointer===undefined)stop();
  },{signal});
  window.addEventListener("blur",stop,{signal});
  document.addEventListener("visibilitychange",stop,{signal});
  window.addEventListener("hashchange",stop,{signal});
  signal.addEventListener("abort",stop,{once:true});
  function steer(e){
    if(pointer!==e.pointerId)return;
    const rect=pad.getBoundingClientRect();
    const dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2;
    const radius=rect.width*.32;
    const norm=Math.max(radius,Math.hypot(dx,dy));
    x=dx/norm;y=-dy/norm;
    if(Math.hypot(dx,dy)<5)x=y=0;
    pad.firstChild.style.transform="translate("+x*radius+"px,"+(-y*radius)+"px)";
    start();
  }
  pad.onpointerdown=e=>{
    pointer=e.pointerId;
    pad.setPointerCapture(pointer);
    steer(e);
  };
  pad.onpointermove=steer;
  pad.onlostpointercapture=e=>{
    if(e.pointerId!==pointer)return;
    if(keys.size)resetPad();
    else stop();
  };
  return stop;
}
