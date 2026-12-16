import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

// Sky colour depends only on the sight line. The ridges, towers and shore
// below are world-space geometry, with progressively more parallax.
function firmament(){
  const material=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{sunset:{value:0}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform float sunset;
      float hash(vec2 p){
        vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
          mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(ray);
        float h=max(0.,d.y);
        vec2 p=d.xz/(h+.08);
        float clouds=noise(p*1.3)*.53+noise(p*3.4)*.28+noise(p*7.)*.13+noise(p*17.)*.06;
        vec3 horizon=mix(vec3(.102,.24,.4),vec3(1.,.46,.34),sunset);
        vec3 zenith=mix(vec3(.006,.014,.068),vec3(.145,.132,.396),sunset);
        vec3 c=mix(zenith,horizon,exp(-h*7.4));
        c+=vec3(.016,.068,.112)*exp(-abs(h-.23)*8.)*(1.-sunset);
        float mist=smoothstep(.41,.72,clouds)*smoothstep(.01,.15,h);
        c=mix(c,mix(vec3(.066,.115,.232),vec3(1.,.57,.5),sunset),mist*.55);
        vec2 stars=d.xz/(h+1.)*310.;
        c+=smoothstep(.991,1.,hash(floor(stars)))*(1.-smoothstep(.0,.31,length(fract(stars)-.5)))*(1.-mist)*(1.-sunset);
        float r=distance(d,normalize(mix(vec3(.232,.315,-1.),vec3(-.45,.22,-1.),sunset)));
        vec3 glow=mix(vec3(.52,.79,1.),vec3(1.,.65,.28),sunset);
        c+=glow*(.62*exp(-r*15.)+.45*exp(-r*48.));
        c=mix(c,vec3(1.,.97,.87),1.-smoothstep(.042,.046,r));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  const sky=new T.Mesh(new T.SphereGeometry(128,48,24),material);
  sky.renderOrder=-5;
  return sky;
}

// The reflection camera follows the actual viewpoint. Distort in lake
// coordinates so ripples stay anchored when turning or walking.
function lake(){
  const shader={...Reflector.ReflectorShader,
    vertexShader:`
      uniform mat4 textureMatrix;
      varying vec4 reflected;
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        reflected=textureMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D tDiffuse;
      uniform vec3 color;
      varying vec4 reflected;
      varying vec3 world;
      void main(){
        vec2 p=world.xz;
        float a=sin(53.*p.y+2.*sin(2.6*p.x+3.*p.y))+sin(65.*p.x+sin(p.y*6.));
        vec2 uv=reflected.xy/reflected.w;
        uv+=vec2(sin(p.x*28.+p.y*3.),a)*.0018;
        vec3 reflection=texture2D(tDiffuse,uv).rgb;
        float grazing=1.-abs(normalize(cameraPosition-world).y);
        vec3 c=mix(color,reflection,.31+.46*grazing);
        c+=vec3(.006,.023,.038)*(.5+.25*a);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`};
  const surface=new Reflector(new T.PlaneGeometry(196,196),{
    textureWidth:640,textureHeight:384,clipBias:.001,multisample:0,shader,color:0x144764
  });
  surface.getRenderTarget().texture.type=T.UnsignedByteType;
  surface.rotation.x=-Math.PI/2;
  surface.position.y=-.025;
  surface.renderOrder=-4;
  return surface;
}

function ridge(radius,layer){
  const points=[],faces=[];
  for(let i=0;i<=360;i++){
    const a=i*Math.PI/180,b=a+.77*layer;
    const h=4+layer*3+2*Math.sin(b*7)+1.5*Math.sin(b*13)+.54*Math.sin(b*31)+.28*Math.cos(b*69);
    for(const y of [-1,h])points.push(radius*Math.sin(a),y,radius*Math.cos(a));
    const j=i*2;
    if(i)faces.push(j-2,j-1,j,j,j-1,j+1);
  }
  const mesh=new T.BufferGeometry();
  mesh.setAttribute("position",new T.Float32BufferAttribute(points,3));
  mesh.setIndex(faces);
  return new T.Mesh(mesh,new T.MeshBasicMaterial({color:[0x162546,0x24386a,0x495483][layer],side:T.DoubleSide}));
}

export function horizon(workshop,signal){
  const group=new T.Group(),sky=firmament(),water=lake();
  group.add(sky,water,ridge(69,0),ridge(82,1),ridge(98,2));
  signal.addEventListener("abort",()=>water.dispose(),{once:true});
  const blocks=new T.Group(),lit=new T.Group();
  group.add(blocks,lit);
  const city=workshop(blocks),lights=workshop(lit);
  const roof=new T.CylinderGeometry(.3,1,1,4);
  let seed=117;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<90;i++){
    const a=(i+.39)*Math.PI/45,r=54+random()*9;
    const x=Math.sin(a)*r*.72,z=Math.cos(a)*r;
    const tall=i%9===2 || i===32;
    const floors=tall?5:1+Math.floor(random()*3);
    const step=tall?2.4:1.52;
    for(let j=0;j<floors;j++){
      const w=(tall?3.66:2.88)-j*.23,y=j*step;
      city.box(x,y+step*.46,z,w,step,w,tall?0x742432:0x372643);
      city.add(roof,x,y+step*.92,z,w*1.18,step*.36,w*1.18,0x181e3a,null,0,Math.PI/4);
      for(const side of [-1,1]){
        for(let k=-2;k<=2;k++){
          if(!tall && random()<.38)continue;
          const c=random()>.24?0xffb867:0xff7659;
          lights.box(x+k*w*.18,y+step*.53,z+side*w*.505,w*.129,.32,.054,c);
          lights.box(x+side*w*.505,y+step*.53,z+k*w*.18,.054,.32,w*.129,c);
        }
      }
    }
    if(tall){
      city.round(x,13,z,.091,2.6,.091,0x824334);
      for(let j=0;j<7;j++)lights.round(x,12.52+j*.18,z,.52-j*.052,.055,.52-j*.052,0xffcc7b);
    }
  }
  city.finish();lights.finish();
  for(const mesh of [...blocks.children,...lit.children]){
    mesh.material.dispose();
    mesh.material=new T.MeshBasicMaterial();
    mesh.castShadow=false;
  }
  const haze=new T.FogExp2(0x486694,.016);
  const duskWater=new T.Color(0x99546a),duskHaze=new T.Color(0xecaaa2);
  return {group,update(z,scene){
    const dusk=T.MathUtils.smoothstep(z,2,27);
    sky.material.uniforms.sunset.value=dusk;
    water.material.uniforms.color.value.set(0x154065).lerp(duskWater,dusk);
    haze.color.set(0x486694).lerp(duskHaze,dusk);
    haze.density=.016+.014*dusk;
    scene.fog=haze;
  }};
}
