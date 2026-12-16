import * as T from "three";

// Sweep rounded rectangles from the underside over the lip and down into the bowl.
// Each ring specifies height, half width, half depth and the power of the curve.
export function ceramic(profile){
  const points=[],indices=[],segments=64;
  for(const [y,w,d,p] of profile){
    const power=t=>Math.sign(t)*Math.abs(t)**p;
    const base=points.length/3;
    for(let i=0;i<segments;i++){
      const a=i*Math.PI*2/segments;
      points.push(w*power(Math.cos(a)),y,d*power(Math.sin(a)));
      if(!base)continue;
      const u=base+i,v=base+(i+1)%segments;
      indices.push(u-segments,u,v,u-segments,v,v-segments);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export const outlet=[1.91,1.453,5.45,1.005];

export function bathroom({box,round,oval,add}){
  const porcelain=0xfff5df,chrome=0xa6b7c6,shadow=0x46536a,brass=0xc79e68,foam=0xf5ffff;
  const pipe=(pts,r,c,id)=>{
    const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    add(new T.TubeGeometry(curve,32,r,10),0,0,0,1,1,1,c,id);
  };
  box(2.65,.07,4.56,2.7,.08,2.84,0xb5cdd2);
  for(let j=0;j<8;j++)box(2.62,.112,3.2+.36*j,2.62,.005,.009,0x91aaaf);
  for(let j=0;j<7;j++)box(1.46+.36*j,.112,4.56,.009,.005,2.8,0x91aaaf);
  for(let i=0;i<8;i++)box(2.62,.35+i*.38,5.923,2.62,.009,.009,0xd6bf9f);
  for(let i=0;i<6;i++)box(1.47+i*.46,1.7,5.923,.009,3.2,.009,0xd6bf9f);
  // Recessed washbasin with a waste trap, overflow and aerator.
  add(ceramic([
    [.87,.038,.038,1],[.88,.21,.15,.87],[.934,.367,.244,.76],
    [1.11,.498,.342,.56],[1.18,.51,.355,.53],[1.207,.492,.343,.52],
    [1.21,.455,.313,.57],[1.198,.418,.265,.79],[1.165,.407,.254,.8],
    [1.055,.336,.203,.9],[1.01,.226,.135,1],[.996,.055,.055,1]
  ]),1.91,0,5.45,1,1,1,porcelain);
  box(1.91,1.16,5.794,.936,.095,.222,porcelain);
  round(1.91,.995,5.45,.137,.014,.137,chrome);
  round(1.91,1.003,5.45,.085,.003,.085,shadow);
  oval(1.91,1.14,5.694,.075,.028,.017,shadow);
  pipe([[1.91,.91,5.45],[1.91,.5,5.45],[1.91,.44,5.57],[1.91,.535,5.695],[1.91,.54,5.93]],.045,chrome);
  for(const y of [.68,.8])round(1.91,y,5.45,.12,.043,.12,shadow);
  const id="bathTap";
  round(1.91,1.222,5.758,.163,.032,.163,shadow,id);
  round(1.91,1.372,5.758,.104,.284,.104,chrome,id);
  pipe([[1.91,1.435,5.758],[1.91,1.528,5.73],[1.91,1.56,5.515],[1.91,1.487,5.45]],.036,chrome,id);
  round(1.91,1.472,5.45,.087,.038,.087,shadow,id);
  for(const s of [-1,1]){
    const x=1.91+s*.151;
    round(x,1.269,5.769,.081,.135,.081,chrome,id);
    round(x,1.34,5.769,.071,.013,.071,s<0?0x659ad7:0xdf725e,id);
    box(x+.037*s,1.316,5.769,.156,.031,.036,foam,id);
  }
  box(1.91,2.11,5.89,.981,1.06,.055,brass);
  box(1.91,2.11,5.855,.942,1.023,.025,0x99b6c9);
  for(const [x,w] of [[1.77,.094],[1.87,.028]])box(x,2.11,5.837,w,1.084,.006,0xc2d4dc,null,0,0,.38);
  box(1.91,2.712,5.826,.76,.072,.116,foam);
  round(1.546,1.296,5.79,.136,.18,.136,0x82bdbd);
  for(const s of [-1,1]){
    box(1.546+s*.043,1.46,5.79,.016,.269,.02,s<0?0xfb9994:foam,null,0,0,-s*.17);
    box(1.546+s*.064,1.585,5.79,.033,.058,.03,foam);
  }
  round(2.284,1.302,5.786,.122,.19,.122,0xb47753);
  round(2.284,1.427,5.786,.053,.067,.053,brass);
  box(2.26,1.463,5.786,.102,.022,.029,foam);
  // Enamel tub and a gathered fabric curtain beside a hand shower.
  add(ceramic([[.1,.56,1.127,.27],[.82,.591,1.179,.26],[.899,.602,1.19,.27],
    [.93,.588,1.18,.26],[.93,.516,1.09,.37],[.905,.493,1.069,.39],
    [.34,.442,.973,.51],[.288,.37,.88,.54],[.282,.001,.001,1]]),3.28,0,4.59,1,1,1,porcelain);
  add(ceramic([[.752,.498,1.073,.39],[.752,.001,.001,1]]),3.28,0,4.59,1,1,1,0x8ecfd8);
  round(3.41,1.287,5.804,.102,.434,.102,chrome,null,0,0,Math.PI/2);
  for(const x of [3.22,3.59])round(x,1.286,5.847,.129,.161,.129,shadow,null,Math.PI/2);
  pipe([[3.418,1.29,5.794],[3.46,1.064,5.59],[3.69,.995,5.639],[3.61,1.79,5.813],[3.55,2.24,5.786]],.019,chrome);
  round(3.55,2.364,5.74,.066,.396,.066,chrome,null,-.354);
  round(3.55,2.546,5.643,.232,.095,.232,chrome,null,1.03);
  round(3.55,2.516,5.594,.189,.015,.189,shadow,null,1.03);
  round(2.69,2.78,4.55,.042,2.57,.042,chrome,null,Math.PI/2);
  const curtain=new T.PlaneGeometry(1,1,96,8);
  const pos=curtain.attributes.position;
  for(let i=0;i<pos.count;i++){
    const t=pos.getX(i)+.5,v=.5-pos.getY(i);
    pos.setXYZ(i,2.698+.033*Math.cos(12*Math.PI*t),2.729-v*(1.775+.014*Math.sin(t*12)),5.22+t*.6-.09*v);
  }
  curtain.computeVertexNormals();
  add(curtain,0,0,0,1,1,1,foam);
  const ring=new T.TorusGeometry(.057,.009,6,18);
  for(let i=0;i<=6;i++)add(ring,2.69,2.76,5.22+i*.6/6,1,1,1,brass);
  box(3.29,1.01,3.527,.884,.044,.249,porcelain);
  for(let i=0;i<3;i++){
    const x=3.026+i*.252;
    round(x,1.178,3.527,.166,.296,.166,[0x527f69,0xa56341,foam][i]);
    round(x,1.356,3.527,.083,.064,.083,brass);
    round(x,1.189,3.527,.168,.11,.168,0xf6deb0);
  }
}
