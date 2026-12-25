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
    location.hash = document.body.hasAttribute("data-phone") &&
      ["games", "status", "books", "films", "album", "about"].includes(activeSection?.id) ? "more" : "home";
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
  const queue = [];
  let x = 50, direction = 1, greeting = 0;
  let active = false, approaching = false, inFlight = false;
  let moveTimer, coinTimer, messageTimer, pickupTimer;
  let previousCount = 0;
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
    approaching = false;
    if (performing) {
      performing = false;
      inFlight = active;
      hop(520, 18);
      scheduleMove(reducedMotion.matches ? 0 : 540);
    }
  }

  // Leave targeted coins alone, and always keep at least one available during idle play.
  function refreshCoins() {
    clearTimeout(coinTimer);
    coinTimer = undefined;
    if (!active || queue.length) return;
    const visible = coins.filter(c => !c.hidden);
    if (!visible.length) {
      coinTimer = setTimeout(spawnCoins, 1300 + Math.random() * 1100);
    } else if (visible.length === 1) {
      coinTimer = setTimeout(spawnCoins, 3800 + Math.random() * 1400);
    } else if (!reducedMotion.matches) {
      coinTimer = setTimeout(() => {
        if (!queue.length && !visible.some(c => c.matches(":hover, :focus"))) {
          visible[Math.floor(Math.random() * visible.length)].hidden = true;
        }
        refreshCoins();
      }, 8500 + Math.random() * 4000);
    }
  }

  function spawnCoins() {
    coinTimer = undefined;
    if (!active || queue.length) return;
    const width = world.clientWidth;
    if (!width) return;
    const occupied = coins.filter(c => !c.hidden).map(c => Number(c.dataset.x));
    const gap = Math.max(9, 58 / width * 100);
    const options = [1, 2, 3].filter(n => n !== previousCount && n > occupied.length);
    if (!options.length) return;
    const count = options[Math.floor(Math.random() * options.length)];
    // A short trail can form on either side. Never spawn under the pet.
    let anchor = 12 + Math.random() * 76;
    for (const coin of coins) {
      if (!coin.hidden || occupied.length >= count) continue;
      const spots = [];
      for (let p = 10; p <= 90; p += 2) {
        if (Math.abs(p - x) * width / 100 < 61 || occupied.some(other => Math.abs(p - other) < gap)) continue;
        spots.push(p);
      }
      if (!spots.length) break;
      const slot = spots.reduce((a,b) => Math.abs(a-anchor) < Math.abs(b-anchor) ? a : b);
      occupied.push(slot);
      anchor = slot + (slot > 50 ? -1 : 1) * (gap + Math.random() * 9);
      coin.dataset.x = slot;
      coin.style.setProperty("--coin-x", slot + "%");
      coin.style.setProperty("--coin-nudge", Math.random() * 2 - 1);
      coin.style.setProperty("--coin-lift", Math.round(Math.random() * 14) + "px");
      coin.removeAttribute("data-queued");
      coin.removeAttribute("aria-disabled");
      coin.hidden = false;
      if (!reducedMotion.matches) coin.animate([
        { opacity: 0, transform: "translateY(9px) scale(.4)" },
        { opacity: 1, transform: "translateY(-6px) scale(1.12)", offset: .65 },
        { opacity: 1, transform: "none" }
      ], { duration: 430, delay: (occupied.length - 1) * 140, fill: "backwards" });
    }
    previousCount = occupied.length;
    refreshCoins();
  }

  function hop(duration = 510, height = 23, sign = 0) {
    if (!active || reducedMotion.matches) return;
    const lean = sign * 6;
    pet.animate([
      { transform: "none" },
      { transform: "scale(1.16,.76)", offset: .13 },
      { transform: `translateY(-${height*.58}px) rotate(${lean}deg) scale(.88,1.15)`, offset: .27, easing: "ease-out" },
      { transform: `translateY(-${height}px) rotate(${lean}deg) scale(.99,1.03)`, offset: .44, easing: "ease-in" },
      { transform: "scale(.94,1.08)", offset: .73 },
      { transform: "scale(1.18,.78)", offset: .79 },
      { transform: "scale(.96,1.06)", offset: .91 },
      { transform: "none" }
    ], { duration });
  }

  function scheduleMove(delay) {
    clearTimeout(moveTimer);
    moveTimer = active ? setTimeout(() => {
      moveTimer = undefined;
      inFlight = false;
      moveAlongPath();
    }, delay) : undefined;
  }

  function moveAlongPath() {
    if (!active || performing) return;
    const width = world.clientWidth;
    if (!width) return scheduleMove(350);
    const coin = queue[0];
    const step = Math.min(16, 13600 / width);
    let target;
    if (coin) target = Number(coin.dataset.x);
    else if (approaching) target = 50;
    else {
      if (reducedMotion.matches) return;
      if (pet.matches(":hover, :focus-visible")) return scheduleMove(900);
      if (Math.random() < .22) direction *= -1;
      const distance = step * (.45 + Math.random() * .5);
      const blocked = p => p < 10 || p > 90 || coins.some(c => !c.hidden && Math.abs(p - Number(c.dataset.x)) * width / 100 < 50);
      target = x + direction * distance;
      if (blocked(target)) target = x + (direction *= -1) * distance;
      if (blocked(target)) {
        // A pair of coins may bracket the pet on narrow screens.
        const exit = [x - step, x + step].find(p => p >= 10 && p <= 90 &&
          coins.every(c => c.hidden || Math.abs(p - Number(c.dataset.x)) * width / 100 >= 35));
        target = exit ?? x;
      }
    }
    const from = x;
    const hops = reducedMotion.matches ? 1 : Math.max(1, Math.ceil(Math.abs(target - x) / step - 1e-8));
    x = hops === 1 ? target : x + (target - x) / hops;
    petPosition.style.setProperty("--pet-x", x + "%");
    const distance = Math.abs(x - from) * width / 100;
    const duration = Math.round(390 + distance * 1.15);
    if (!reducedMotion.matches) {
      inFlight = true;
      petPosition.animate([
        { left: from + "%", offset: 0 },
        { left: from + "%", offset: .13 },
        { left: x + "%", offset: .73 },
        { left: x + "%", offset: 1 }
      ], { duration });
      hop(duration, 16 + distance * .21, Math.sign(x - from));
    }
    const land = () => {
      moveTimer = undefined;
      inFlight = false;
      if (hops > 1 || (!coin && (queue.length || (approaching && x !== 50)))) return moveAlongPath();
      if (coin) finishPickup(queue.shift());
      else if (approaching) {
        approaching = false;
        performing = true;
        world.setAttribute("data-solo", "");
        show.hidden = false;
        greet("我来唱！你打鼓！");
      } else scheduleMove(1200 + Math.random() * 2100);
    };
    if (reducedMotion.matches) land();
    else moveTimer = setTimeout(land, duration);
  }

  function syncPet() {
    const visible = !document.body.hasAttribute("data-phone") && document.body.classList.contains("dark") && !document.body.classList.contains("reading-view") && !intro.open && !panel.open;
    path.hidden = !visible;
    active = visible && !game.open && !miniature.open && !document.hidden;
    if (!active) {
      leaveStage();
      clearTimeout(moveTimer);
      clearTimeout(coinTimer);
      inFlight = false;
      moveTimer = coinTimer = undefined;
      return;
    }
    if (!queue.length && !coinTimer) {
      if (coins.every(c => c.hidden)) spawnCoins();
      else refreshCoins();
    }
    if (!moveTimer && !performing) scheduleMove(queue.length ? 0 : 1600);
  }

  function finishPickup(coin) {
    const coinHadFocus = document.activeElement === coin;
    coin.hidden = true;
    pocket.textContent = `金币：${++collected}`;
    pickup.hidden = heldCoin.hidden = false;
    clearTimeout(pickupTimer);
    pickupTimer = setTimeout(() => { pickup.hidden = heldCoin.hidden = true; }, 700);
    if (coinHadFocus) (coins.find(c => !c.hidden && !c.hasAttribute("data-queued")) || pet).focus({ preventScroll: true });
    refreshCoins();
    scheduleMove(queue.length ? 210 : 1700);
  }

  const observer = new MutationObserver(syncPet);
  observer.observe(document.body, { attributes: true, attributeFilter: ["class", "data-phone"] });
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
    if(queue.length){greet("等我捡完金币！");return}
    if(approaching)return;
    if(performing){
      const lines=["再摸一下！","要一起敲鼓吗？","今晚我主唱！","♪ 啾——"];
      greet(lines[greeting++%lines.length]);
      festival.note(3);
      return;
    }
    festival.note(0);
    approaching=true;
    if (!inFlight) scheduleMove(0);
    pet.setAttribute("aria-label","摸摸舞台上的不死");
    mic.setAttribute("aria-label","和不死打招呼");
    mic.title="和不死打招呼";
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
    coin.addEventListener("click", () => {
      if (coin.hidden || coin.hasAttribute("data-queued")) return;
      if(song.disabled){greet("唱完就来！");return}
      if(performing || approaching)leaveStage();
      coin.setAttribute("data-queued", "");
      coin.setAttribute("aria-disabled", "true");
      queue.push(coin);
      if (queue.length === 1 && !inFlight) scheduleMove(0);
    });
  });
})();
