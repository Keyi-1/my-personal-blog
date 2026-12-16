import * as T from "three";
import balcony from "./assets/scene-balcony.webp";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Shared grain sampled in world space, so it stays fixed when the camera moves.
export function paintedMaterial() {
  const mat=new T.MeshStandardMaterial({roughness:.69});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 artPos;\n"+shader.vertexShader.replace("#include <project_vertex>",`
      #include <project_vertex>
      artPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    `);
    shader.fragmentShader=`
      varying vec3 artPos;
      float hashArt(vec2 p){
        vec3 p3=fract(vec3(p.xyx)*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float grain(vec2 p){
        vec2 a=floor(p), f=smoothstep(vec2(0.),vec2(1.),fract(p));
        return mix(mix(hashArt(a),hashArt(a+vec2(1,0)),f.x),
          mix(hashArt(a+vec2(0,1)),hashArt(a+vec2(1.)),f.x),f.y);
      }
    `+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec2 q=vec2(artPos.x+artPos.z*.29,artPos.z+artPos.y);
      float paper=hashArt(floor(q*390.));
      float wash=grain(q*4.)*.14+grain(q*21.)*.055+paper*.068;
      diffuseColor.rgb*=.865+wash;
      if((artPos.y<.04 || artPos.y>3.33 || (diffuseColor.r<.49 && diffuseColor.g<.18)) && diffuseColor.r>diffuseColor.b*1.6 && diffuseColor.r>diffuseColor.g*1.14){
        float bend=grain(q*vec2(1.4,7.))*.041;
        float wood=grain(vec2(q.x*1.75,(q.y+bend)*116.));
        diffuseColor.rgb*=.88+.19*wood+.034*sin(q.y*160.+bend*90.);
      }
    `).replace("#include <opaque_fragment>",`
      float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      outgoingLight+=vec3(.06,.077,.115)*edge*edge*edge;
      outgoingLight*=.81+.19*smoothstep(.02,.44,artPos.y);
      #include <opaque_fragment>
    `);
  };
  return mat;
}

export function finishRoom(scene,interior,kit,redraw) {
  const {box,round}=kit;
  floorBedding(scene);
  const tex=new T.TextureLoader().load(balcony,redraw);
  tex.colorSpace=T.SRGBColorSpace;
  interior.sky.material.map=tex;
  const ceiling=new T.Group();
  const boards=new T.BoxGeometry(8.05,.1,.25);
  const slats=new T.InstancedMesh(boards,paintedMaterial(),36);
  for(let i=0;i<36;i++){
    slats.setMatrixAt(i,new T.Matrix4().makeTranslation(0,3.4,-2.875+i*.25));
    slats.setColorAt(i,new T.Color([0xbe906e,0xc59977,0xd1a080][i%3]));
  }
  const bathRoof=new T.Mesh(new T.BoxGeometry(3.08,.12,2.88),new T.MeshStandardMaterial({color:0xefe2c9}));
  bathRoof.position.set(-5.5,3.37,2.37);
  ceiling.add(slats,bathRoof);
  scene.add(ceiling);
  interior.ceiling=ceiling;
  // Split AC, trim, rail, bedside storage and book spines
  box(1.63,2.87,-2.7,1.82,.46,.42,0xe2e6e9,"ac");
  box(1.63,2.76,-2.48,1.59,.095,.04,0x556371,"ac");
  for(let i=0;i<3;i++)box(1.63,2.73+i*.033,-2.447,1.6,.012,.058,0xd1d6db,"ac");
  box(2.38,2.94,-2.48,.09,.026,.03,0x54d4ba,"ac");
  box(-1.23,3.09,-2.66,4.14,.052,.06,0x645149);
  for(let row=0;row<4;row++)for(let i=0;i<10;i++)
    box(1.32+i*.083,1.267,-2.32+row*.091,.071,.015,.076,0x8592a8,".room-laptop");
  for(const x of [1.64,2.12])for(const z of [-.96,-1.46])
    round(x,.31,z,.038,.58,.038,0x825543);
  // Soft contact patches under objects, in one transparent draw.
  const patches=[[-2.66,-1.33,2.9,3.4],[.38,.89,3.66,2.41],
    [3.54,-1.1,1.81,3.45],[-1.17,-1.06,.96,.89],[1.88,-1.21,1.53,1.5],
    [-3.23,3.42,2.2,2.26],[2.93,4.82,2.6,2.6],[-2.58,5.45,4.6,1.82],
    [.932,1.055,.43,.45,.792],[1.298,1.055,.43,.45,.792],[1.115,.46,.44,.15,.792]];
  const paper=document.createElement("canvas");
  paper.width=paper.height=128;
  const g=paper.getContext("2d");
  const shade=g.createRadialGradient(64,64,3,64,64,64);
  shade.addColorStop(0,"#201326a6");shade.addColorStop(.48,"#25132965");shade.addColorStop(1,"#24162800");
  g.fillStyle=shade;g.fillRect(0,0,128,128);
  const shadow=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(paper),transparent:true,depthWrite:false
  }),patches.length);
  patches.forEach(([x,z,w,d,y=.037],i)=>shadow.setMatrixAt(i,new T.Matrix4().makeRotationX(-Math.PI/2)
    .scale(new T.Vector3(w,d,1)).setPosition(x,y,z)));
  scene.add(shadow);
  const windowLight=new T.PointLight(0xffe4ba,3,8);
  windowLight.position.set(-1.27,1.74,-2.54);
  scene.add(windowLight);
  interior.windowLight=windowLight;
}

// A sheet directly on the floor and a folded quilt at the window end.
function floorBedding(scene) {
  const cloth=document.createElement("canvas");
  cloth.width=cloth.height=256;
  const c=cloth.getContext("2d");
  c.fillStyle="#e8f2f6";c.fillRect(0,0,256,256);
  for(let axis=0;axis<2;axis++){
    for(let i=0;i<256;i+=64){
      c.fillStyle="#54789777";c.fillRect(i,0,26,256);
      c.fillStyle="#2444659a";c.fillRect(i+31,0,3,256);
      c.fillStyle="#ffffffa8";c.fillRect(i+6,0,2,256);
    }
    c.translate(256,0);c.rotate(Math.PI/2);
  }
  const fabric=new T.CanvasTexture(cloth);
  fabric.wrapS=fabric.wrapT=T.RepeatWrapping;
  fabric.repeat.set(2.9,2.9);
  fabric.colorSpace=T.SRGBColorSpace;
  fabric.anisotropy=4;
  function fold(x,y,z,w,h,d,angle,map){
    const geo=new RoundedBoxGeometry(w,h,d,12,h*.495);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),k=p.getZ(i);
      const puff=Math.max(0,1-(2*a/w)**2)*Math.max(0,1-(2*k/d)**2);
      const wave=.007*Math.sin(a*19+k*7)+.009*Math.sin(k*14-a*2);
      p.setXYZ(i,a+.012*Math.sin(k*8+y*7),b+(b/h+.5)*(wave+puff*h*.31),k+.018*Math.sin(a*8+y*12));
      geo.attributes.uv.setXY(i,(a+b*.65)/1.72,(k+b*.76)/1.72);
    }
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:map?0xffffff:0xf6f6fc,map,roughness:1}));
    mesh.position.set(x,y,z);
    mesh.rotation.y=angle;
    mesh.receiveShadow=mesh.castShadow=true;
    scene.add(mesh);
  }
  fold(-2.66,.069,-1.1,1.87,.078,2.65,0,null);
  fold(-2.68,.203,-1.87,1.72,.177,1.06,-.025,fabric);
  fold(-2.65,.385,-1.91,1.69,.182,.99,.024,fabric);
  fold(-2.73,.209,-.71,1.02,.15,.5,-.09,null);
}
