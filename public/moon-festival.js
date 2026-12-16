(() => {
  const byId=id=>document.getElementById(id);
  const game=byId("moon-game"),start=byId("notes-start"),line=byId("notes-line");
  const keys=[...byId("notes-lamps").querySelectorAll("button")];
  const names=["月","花","潮","星"],places=["鸟居","大阶梯","水岸"];
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const load=(key,limit)=>{
    try{
      const value=Number(localStorage.getItem("keyi-festival-"+key));
      return Number.isInteger(value)&&value>=0&&value<=limit?value:0;
    }catch{return 0}
  };
  function save(key,value){
    try{localStorage.setItem("keyi-festival-"+key,String(value))}catch{/* Session-only play. */}
  }
  let best=load("best",7),seals=load("seals",7),muted=!!load("muted",1),audio;
  const unlocked=()=>best>=3||seals===7;
  function score(){
    byId("notes-best").textContent="最佳 "+best+" 轮";
    byId("notes-gift").textContent=unlocked()?"已解锁烟花 · 回到月读，点亮舞台试试":"连过 3 轮或集齐 3 枚灯印，解锁舞台烟花";
    const stamps=places.map((p,i)=>(seals&(1<<i)?"◆ ":"◇ ")+p);
    byId("notes-seals").textContent="3D 灯印　"+stamps.join("　");
    byId("moon-stamps").textContent="灯印 "+places.filter((_,i)=>seals&(1<<i)).length+"/3";
    byId("notes-sound").textContent=muted?"音效关":"音效开";
    byId("notes-sound").setAttribute("aria-pressed",String(!muted));
  }
  function prepare(){
    if(muted||!window.AudioContext)return;
    try{
      audio??=new AudioContext();
      if(audio.state==="suspended")audio.resume().catch(()=>{});
    }catch{}
  }
  function tone(i){
    if(muted||!audio)return;
    const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
    osc.frequency.value=[523.25,587.33,659.25,783.99][i];
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(.072,now+.015);
    gain.gain.exponentialRampToValueAtTime(.0001,now+.58);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);osc.stop(now+.62);
  }
  const displays=new WeakMap();
  function sparks(host,x,y){
    if(reduced.matches||document.hidden)return;
    displays.get(host)?.();
    const canvas=document.createElement("canvas");
    canvas.className="moon-sparks";
    canvas.setAttribute("aria-hidden","true");
    const w=canvas.width=host.clientWidth,h=canvas.height=host.clientHeight;
    const ctx=canvas.getContext("2d");
    if(!ctx||!w||!h)return;
    host.append(canvas);
    const colors=["#ffdaa0","#ff9bc6","#88ffef","#c8abff"];
    const bursts=x===undefined?[[.24,.29,0],[.73,.22,.34],[.46,.19,.7],[.85,.4,1.05]]:[[x,y,0]];
    const radius=Math.min(w,h)*(x===undefined ? .21:.105);
    let frame;
    const finish=()=>{cancelAnimationFrame(frame);canvas.remove();displays.delete(host)};
    displays.set(host,finish);
    const t0=performance.now();
    function draw(time){
      const seconds=(time-t0)/1000;
      if(!host.isConnected||!host.clientWidth||document.hidden||seconds>bursts.at(-1)[2]+1.45)return finish();
      ctx.clearRect(0,0,w,h);
      ctx.globalCompositeOperation="lighter";
      bursts.forEach(([cx,cy,delay],b)=>{
        const t=seconds-delay;
        if(t<0||t>1.4)return;
        ctx.globalAlpha=(1-t/1.4)**1.5;
        for(let i=0;i<84;i++){
          const a=i*2.39996,r=radius*(.55+.45*(i%5)/4);
          const u=Math.cos(a)*r,v=Math.sin(a)*r;
          ctx.strokeStyle=i%4?colors[b]:"#fffbe5";
          ctx.lineWidth=i%3?1.65:2.55;
          ctx.beginPath();
          for(const dt of [Math.max(0,t-.078),t]){
            const k=1-Math.exp(-3.45*dt);
            ctx.lineTo(w*cx+u*k,h*cy+v*k+dt*dt*radius*.36);
          }
          ctx.stroke();
        }
      });
      frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
  }
  let tune=[],index=0,round=0,mode="idle",timer;
  const offTimers=[];
  function darken(){
    keys.forEach((key,i)=>{clearTimeout(offTimers[i]);key.removeAttribute("data-on")});
  }
  function flash(i,duration=250){
    tone(i);
    keys[i].setAttribute("data-on","");
    clearTimeout(offTimers[i]);
    offTimers[i]=setTimeout(()=>keys[i].removeAttribute("data-on"),duration);
  }
  function progress(){
    byId("notes-track").textContent="●".repeat(index)+"○".repeat(tune.length-index);
  }
  function idle(){
    clearTimeout(timer);darken();
    tune=[];index=0;round=0;mode="idle";progress();
    start.textContent="开始合奏";start.disabled=false;
    line.textContent="每轮换曲，同一盏灯也会连续亮起。";
  }
  function play(){
    clearTimeout(timer);darken();index=0;progress();
    mode="listen";start.disabled=true;start.textContent="示范中";
    let n=0;
    const beat=660-(round-1)*45;
    line.textContent="第 "+round+" 轮 · 留意亮灯顺序";
    function next(){
      if(n===tune.length){
        mode="input";start.disabled=false;start.textContent="再听一遍";
        line.textContent="轮到你了 · 点灯或按数字 1 到 4";
        return;
      }
      const i=tune[n++];
      line.textContent="第 "+round+" 轮 · "+n+"/"+tune.length+" 拍 · "+names[i];
      flash(i,Math.round(beat*.55));
      timer=setTimeout(next,beat);
    }
    timer=setTimeout(next,425);
  }
  function advance(){
    round++;
    // Draw each beat independently. Replays reuse this exact tune.
    tune=Array.from({length:round+2},()=>Math.floor(Math.random()*keys.length));
    play();
  }
  function press(i){
    if(mode==="listen"||mode==="reward")return;
    prepare();flash(i);
    if(mode!=="input")return;
    if(i!==tune[index]){
      line.textContent="刚才那盏是「"+names[tune[index]]+"」，再试一次吧";
      mode="retry";start.textContent="重试这一轮";return;
    }
    index++;progress();
    if(index!==tune.length)return;
    const earned=!unlocked()&&round===3;
    best=Math.max(round,best);save("best",best);score();
    line.textContent=round===7?"七轮全对！今晚的主奏是你。":earned?"舞台烟花已解锁！":"第 "+round+" 轮完成 · 下一曲 "+(round+3)+" 拍";
    if(earned||round===7)sparks(game);
    if(round===7){mode="done";start.textContent="再来一局";return}
    mode="reward";start.disabled=true;start.textContent="合奏成功";
    timer=setTimeout(advance,earned?2200:1050);
  }
  keys.forEach((key,i)=>key.addEventListener("click",()=>press(i)));
  game.addEventListener("keydown",e=>{
    if(!e.repeat&&/^[1-4]$/.test(e.key)&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();press(Number(e.key)-1)}
  });
  start.onclick=()=>{
    prepare();
    if(mode==="idle"||mode==="done"){idle();advance()}
    else if(mode==="pausedReward")advance();
    else if(mode==="input"||mode==="retry")play();
  };
  byId("notes-sound").onclick=()=>{muted=!muted;save("muted",Number(muted));score();prepare();tone(0)};
  byId("notes-close").onclick=()=>game.close();
  game.addEventListener("close",()=>{idle();displays.get(game)?.()});
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden && game.open && (mode==="listen"||mode==="reward")){
      clearTimeout(timer);darken();
      mode=mode==="reward"?"pausedReward":"retry";
      line.textContent=mode==="pausedReward"?"本轮完成 · 继续下一曲":"合奏暂停 · 再听一次本轮旋律";
      start.textContent="继续合奏";start.disabled=false;
    }
  });
  byId("moon-play").onclick=()=>{score();idle();game.showModal();start.focus()};
  // A sparse layer behind the controls fills the empty sky on portrait screens.
  const sky=document.createElement("div");
  sky.className="festival-stars";sky.setAttribute("aria-hidden","true");
  for(let i=0;i<60;i++){
    const dot=document.createElement("i");
    dot.style.left=((i*61.803)%100)+"%";
    dot.style.top=((i*i*3.73+i*17.4)%100)+"%";
    dot.style.animationDelay=-(i*.773%4)+"s";
    sky.append(dot);
  }
  byId("concert").append(sky);
  byId("home").addEventListener("click",e=>{
    if(e.target!==byId("home")||!document.body.classList.contains("dark"))return;
    const rect=e.currentTarget.getBoundingClientRect();
    sparks(e.currentTarget,(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
  });
  byId("concert-cue").addEventListener("click",()=>{if(unlocked())sparks(byId("home"))});
  byId("concert-shortcut").addEventListener("click",()=>{if(unlocked()&&document.body.classList.contains("dark"))sparks(byId("home"))});
  window.MoonFestival={
    note(i){prepare();tone(i)},
    drum(i){
      prepare();
      if(!audio||muted)return;
      const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
      osc.frequency.setValueAtTime(i?324:178,now);
      osc.frequency.exponentialRampToValueAtTime(i?104:59,now+.112);
      gain.gain.setValueAtTime(.14,now);
      gain.gain.exponentialRampToValueAtTime(.0001,now+.37);
      osc.connect(gain).connect(audio.destination);
      osc.start(now);osc.stop(now+.4);
    },
    has:i=>Boolean(seals&(1<<i)),
    hint:()=>{
      const i=places.findIndex((_,n)=>!(seals&(1<<n)));
      return i<0?"三枚灯印已集齐 · 点亮舞台放烟花":"去"+places[i]+"找「"+names[i]+"」字灯笼，点它收集灯印";
    },
    collect(i){
      prepare();tone(i);
      const old=seals;
      seals|=1<<i;save("seals",seals);score();
      if(seals===7&&old!==seals)sparks(byId("mini-view"));
      return (old===seals?"已点亮":"收到了")+"「"+names[i]+"」 · "+this.hint();
    },
    encore(){if(unlocked())sparks(byId("mini-view"))}
  };
  score();
})();
