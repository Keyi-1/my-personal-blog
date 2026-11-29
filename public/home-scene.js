(() => {
  const panel = document.querySelector("#scene-panel");
  const panelTitle = document.querySelector("#scene-panel-title");
  const panelContent = document.querySelector("#scene-panel-content");
  const sections = new Map([...panel.querySelectorAll("[data-home-panel]")].map((section) => [section.id, section]));
  const music = sections.get("music");
  const player = music.querySelector("#concert-player");
  const video = music.querySelector("#concert-video");
  const videoLink = music.querySelector("#concert-video-link");
  const tracks = [...music.querySelectorAll("[data-track]")];
  let activeSection;
  let activeTrack;
  let pressedBackdrop = false;

  function stopPlayback() {
    if (!activeTrack) return;
    activeTrack.setAttribute("aria-pressed", "false");
    activeTrack = undefined;
    player.hidden = true;
    video.removeAttribute("src");
  }

  tracks.forEach((track) => track.addEventListener("click", () => {
    if (activeTrack === track) return;
    if (activeTrack) activeTrack.setAttribute("aria-pressed", "false");
    activeTrack = track;
    const id = track.dataset.track;
    video.title = track.querySelector("strong").textContent;
    video.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    videoLink.href = `https://www.youtube.com/watch?v=${id}`;
    track.setAttribute("aria-pressed", "true");
    player.hidden = false;
  }));

  function syncPanel() {
    const route = location.hash.slice(1);
    const section = sections.get(route === "todo" ? "calendar" : route);
    if (activeSection === section) return;
    if (activeSection === music) stopPlayback();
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
  let collected = 0;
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
    if (collecting || pet.matches(":hover, :focus-visible")) return;
    const [x, y] = stops[stopIndex];
    stopIndex = (stopIndex + 1) % stops.length;
    movePet(x, y);
    hop();
  }

  function syncPet() {
    const visible = document.body.classList.contains("dark") && !document.body.classList.contains("reading-view") && !intro.open && !panel.open;
    path.hidden = !visible;
    if (visible) collectNext();
    if (visible && !reducedMotion.matches && !document.hidden) {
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

  pet.addEventListener("click", () => {
    if (!collecting) greet("不死蹦了一下！");
  });

  coins.forEach((coin) => {
    placeCoin(coin);
    coin.addEventListener("click", () => {
      if (coin.hidden || coin.hasAttribute("data-queued")) return;
      coin.setAttribute("data-queued", "");
      coin.setAttribute("aria-disabled", "true");
      queue.push(coin);
      collectNext();
    });
  });
})();
