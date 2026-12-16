(() => {
  const panel = document.querySelector("#scene-panel");
  const panelTitle = document.querySelector("#scene-panel-title");
  const panelContent = document.querySelector("#scene-panel-content");
  const sections = new Map([...panel.querySelectorAll("[data-home-panel]")].map((section) => [section.id, section]));
  const music = sections.get("music");
  let activeSection;
  let pressedBackdrop = false;

  function syncPanel() {
    const route = location.hash.slice(1);
    const section = sections.get(route === "todo" ? "calendar" : route);
    if (activeSection === section) return;
    if (activeSection === music) ArticleMusic.closeMusicRoom();
    if (activeSection) activeSection.hidden = true;
    activeSection = section;
    if (!section) {
      if (panel.open) panel.close();
      return;
    }
    section.hidden = false;
    panelTitle.textContent = section.dataset.homePanel;
    if (!panel.open) panel.showModal();
    else document.querySelector("#scene-panel-close").focus();
    panelContent.scrollTop = 0;
    if (section === music) ArticleMusic.openMusicRoom();
  }

  function leavePanel() {
    location.hash = "home";
    syncPanel();
  }

  document.querySelector("#scene-panel-close").addEventListener("click", leavePanel);
  panel.addEventListener("cancel", (event) => {
    event.preventDefault();
    leavePanel();
  });
  function isBackdrop(event) {
    if (event.target !== panel) return false;
    const bounds = panel.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
  }
  panel.addEventListener("pointerdown", (event) => { pressedBackdrop = isBackdrop(event); });
  panel.addEventListener("click", (event) => {
    if (pressedBackdrop && isBackdrop(event)) leavePanel();
    pressedBackdrop = false;
  });
  window.addEventListener("hashchange", syncPanel);
  syncPanel();

  const intro = document.querySelector("#night-intro");
  const pet = document.querySelector("#world-pet");
  const path = document.querySelector("#pet-path");
  const petPosition = document.querySelector("#pet-position");
  const message = document.querySelector("#pet-message");
  const pickup = document.querySelector("#pet-pickup");
  const heldCoin = document.querySelector("#pet-held-coin");
  const coins = [...document.querySelectorAll(".world-coin")];
  const pocket = document.querySelector("#coin-pocket");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const stops = [[78, 66], [63, 33], [31, 72], [16, 54], [47, 66], [67, 61]];
  const coinSlots = [13.5, 28.1, 42.7, 57.3, 71.9, 86.5];
  const occupiedSlots = new Map();
  const queue = [];
  let stopIndex = 0;
  let collected=0, performing=false, songTimer;
  const show=document.querySelector("#pet-show");
  const mic=document.querySelector("#fushi-mic");
  const song=document.querySelector("#pet-song");
  const world=document.querySelector(".scene-world");
  const drums=[...world.querySelectorAll(".moon-drum")];
  const game=document.querySelector("#moon-game");
  const miniature=document.querySelector("#miniature");
  const bars=world.querySelector(".sound-bars");
  const festival=window.MoonFestival;
  for(let i=0;i<47;i++){
    const bar=document.createElement("i");
    bar.style.setProperty("--height",Math.round(15+52*Math.abs(Math.sin(i*1.68)*Math.cos(i*.27))+19*Math.sin(i)**2)+"%");
    bar.style.animationDelay=-i*.19+"s";
    bars.append(bar);
  }
  function leaveStage(){
    clearTimeout(songTimer);
    show.hidden=true;
    song.disabled=false;
    world.removeAttribute("data-singing");
    world.removeAttribute("data-solo");
    mic.title="邀请不死上台";
    message.textContent="";
    pet.setAttribute("aria-label","摸摸不死，邀请它上台");
    mic.setAttribute("aria-label","邀请不死上台");
    if(performing)movePet(50,42);
    performing=false;
  }
  let collecting = false;
  let roamTimer;
  let messageTimer;
  let hoppingTimer;
  let pickupTimer;

  function placeCoin(coin) {
    // The last slot stays reserved until its coin reappears in a new spot.
    const occupied = new Set(occupiedSlots.values());
    const available = coinSlots.filter((slot) => !occupied.has(slot));
    const slot = available[Math.floor(Math.random() * available.length)];
    occupiedSlots.set(coin, slot);
    coin.style.setProperty("--coin-x", `${slot}%`);
    coin.style.setProperty("--coin-nudge", Math.random() * 2 - 1);
    coin.removeAttribute("data-queued");
    coin.removeAttribute("aria-disabled");
    coin.hidden = false;
  }

  function movePet(x, y) {
    petPosition.style.setProperty("--pet-x", `${x}%`);
    petPosition.style.setProperty("--pet-y", `${y}%`);
  }

  function hop() {
    if (reducedMotion.matches) return;
    pet.classList.add("pet-hopping");
    clearTimeout(hoppingTimer);
    hoppingTimer = setTimeout(() => pet.classList.remove("pet-hopping"), 970);
  }

  function moveAlongPath() {
    if (performing || collecting || pet.matches(":hover, :focus-visible")) return;
    const [x, y] = stops[stopIndex];
    stopIndex = (stopIndex + 1) % stops.length;
    movePet(x, y);
    hop();
  }

  function syncPet() {
    const visible = document.body.classList.contains("dark") && !document.body.classList.contains("reading-view") && !intro.open && !panel.open;
    if(!visible || game.open || miniature.open || document.hidden)leaveStage();
    path.hidden = !visible;
    if (visible) collectNext();
    if (visible && !game.open && !miniature.open && !reducedMotion.matches && !document.hidden) {
      if (!roamTimer) roamTimer = setInterval(moveAlongPath, 3300);
    } else {
      clearInterval(roamTimer);
      roamTimer = undefined;
    }
  }

  function collectNext() {
    if (collecting || path.hidden || !queue.length) return;
    collecting = true;
    const coin = queue.shift();
    const bounds = path.getBoundingClientRect();
    const target = coin.getBoundingClientRect();
    movePet(
      (target.left + target.width / 2 - bounds.left) / bounds.width * 100,
      (target.top + target.height / 2 - bounds.top) / bounds.height * 100
    );

    function finishPickup() {
      const coinHadFocus = document.activeElement === coin;
      coin.hidden = true;
      collected += 1;
      pocket.textContent = `金币：${collected}`;
      setTimeout(() => placeCoin(coin), 650);
      pet.classList.remove("pet-collecting");
      pickup.hidden = false;
      heldCoin.hidden = false;
      clearTimeout(pickupTimer);
      pickupTimer = setTimeout(() => {
        pickup.hidden = true;
        heldCoin.hidden = true;
      }, 850);
      if (coinHadFocus && !path.hidden) (coins.find((item) => !item.hidden && !item.hasAttribute("data-queued")) || pet).focus({ preventScroll: true });
      setTimeout(() => {
        collecting = false;
        collectNext();
      }, 420);
    }

    if (reducedMotion.matches) {
      finishPickup();
    } else {
      pet.classList.remove("pet-hopping");
      pet.classList.add("pet-collecting");
      setTimeout(finishPickup, 860);
    }
  }

  const observer = new MutationObserver(syncPet);
  observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  observer.observe(intro, { attributes: true, attributeFilter: ["open"] });
  observer.observe(game,{attributes:true,attributeFilter:["open"]});
  observer.observe(miniature,{attributes:true,attributeFilter:["open"]});
  observer.observe(panel, { attributes: true, attributeFilter: ["open"] });
  document.addEventListener("visibilitychange", syncPet);
  reducedMotion.addEventListener("change", syncPet);
  syncPet();

  function greet(text) {
    message.textContent = text;
    pet.classList.add("pet-happy");
    hop();
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => {
      message.textContent = "";
      pet.classList.remove("pet-happy");
    }, 1700);
  }

  function invite(){
    if(collecting||queue.length){greet("等我捡完金币！");return}
    if(performing){
      const lines=["再摸一下！","要一起敲鼓吗？","今晚我主唱！","♪ 啾——"];
      greet(lines[stopIndex++%lines.length]);
      stopIndex%=stops.length;
      festival.note(3);
      return;
    }
    festival.note(0);
    performing=true;
    world.setAttribute("data-solo","");
    show.hidden=false;
    pet.setAttribute("aria-label","摸摸舞台上的不死");
    mic.setAttribute("aria-label","和不死打招呼");
    mic.title="和不死打招呼";
    greet("我来唱！你打鼓！");
  }
  pet.addEventListener("click",invite);
  mic.addEventListener("click",invite);
  document.querySelector("#pet-return").onclick=()=>{leaveStage();pet.focus({preventScroll:true});};
  function beat(i){
    festival.drum(i);
    if(!reducedMotion.matches)drums[i].animate([{scale:".87",filter:"brightness(1.85)"},{scale:"1",filter:"brightness(1)"}],{duration:280});
    if(performing && !reducedMotion.matches)pet.animate([{translate:"0 0"},{translate:"0 -10px"},{translate:"0 0"}],{duration:290});
  }
  drums.forEach((drum,i)=>drum.onclick=()=>beat(i));
  song.onclick=()=>{
    if(!performing||song.disabled)return;
    if(collected<2){greet("还差 "+(2-collected)+" 枚，点前排金币！");return}
    collected-=2;
    pocket.textContent="金币："+collected;
    song.disabled=true;
    world.setAttribute("data-singing","");
    const melody=[0,1,2,3,2,1,0,1,2,2,1,3,2,0,1,0];
    let n=0;
    function phrase(){
      if(n===melody.length){
        world.removeAttribute("data-singing");
        song.disabled=false;
        greet("谢谢你的应援！");
        return;
      }
      festival.note(melody[n]);
      if(n%2===0)beat(n%4===0?0:1);
      if(n%4===0)greet(["♪","♫ ♪","♪ ♫ ♪","再来一次！"][n/4]);
      n++;
      songTimer=setTimeout(phrase,290);
    }
    phrase();
  };

  coins.forEach((coin) => {
    placeCoin(coin);
    coin.addEventListener("click", () => {
      if (coin.hidden || coin.hasAttribute("data-queued")) return;
      if(song.disabled){greet("唱完就来！");return}
      if(performing)leaveStage();
      coin.setAttribute("data-queued", "");
      coin.setAttribute("aria-disabled", "true");
      queue.push(coin);
      collectNext();
    });
  });
})();
