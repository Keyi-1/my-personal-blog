(() => {
  const intro = document.querySelector("#night-intro");
  const street = intro.querySelector(".intro-street-art");
  const pole = intro.querySelector(".intro-pole");
  const skip = intro.querySelector(".intro-skip");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const sessionKey = "keyi-night-intro-seen";
  let timer;
  let seen = false;

  try {
    seen = sessionStorage.getItem(sessionKey) === "1";
  } catch {
    // The current page still works when browser storage is disabled.
  }

  function finishIntro(focusHome = true) {
    if (!intro.open) return;
    clearTimeout(timer);
    street.onload = street.onerror = null;
    intro.close();
    seen = true;
    try {
      sessionStorage.setItem(sessionKey, "1");
    } catch {
      // The in-memory flag covers repeat openings on the current page.
    }
    if (focusHome) {
      window.scrollTo({ top: 0, behavior: "instant" });
      document.querySelector("#home-title")?.focus({ preventScroll: true });
    }
  }

  function approachPole() {
    if (!intro.open || intro.dataset.phase !== "street") return;
    clearTimeout(timer);
    skip.focus({ preventScroll: true });
    const reduced = reducedMotion.matches;
    intro.dataset.phase = reduced ? "gate" : "approach";

    function revealGate() {
      skip.disabled = true;
      intro.dataset.phase = "gate";
      timer = setTimeout(() => {
        intro.dataset.phase = "opening";
        timer = setTimeout(finishIntro, reduced ? 0 : 1470);
      }, reduced ? 400 : 850);
    }

    if (reduced) revealGate();
    else timer = setTimeout(revealGate, 960);
  }

  function openIntro() {
    if (intro.open || typeof intro.showModal !== "function") return;
    intro.dataset.phase = "street";
    skip.disabled = false;
    intro.showModal();
    const queueApproach = () => {
      if (!reducedMotion.matches && intro.open && intro.dataset.phase === "street") {
        clearTimeout(timer);
        timer = setTimeout(approachPole, 6000);
      }
    };
    if (!street.hasAttribute("src")) {
      street.onload = street.onerror = queueApproach;
      street.src = "assets/kaguya-night-street.webp";
      intro.querySelectorAll(".intro-door img").forEach((image) => {
        image.src = "assets/kaguya-gate.webp";
      });
    }
    // Start a fallback timer even if the street illustration loads slowly.
    queueApproach();
  }

  pole.addEventListener("click", approachPole);
  intro.querySelector(".intro-approach").addEventListener("click", approachPole);
  skip.addEventListener("click", () => finishIntro());
  intro.addEventListener("cancel", (event) => {
    event.preventDefault();
    finishIntro();
  });
  window.addEventListener("hashchange", () => {
    if (location.hash && location.hash !== "#home") finishIntro(false);
  });
  if (!seen && (!location.hash || location.hash === "#home")) openIntro();

  document.addEventListener("DOMContentLoaded", () => {
    const live = document.querySelector("#stage-live");
    live.addEventListener("click", () => {
      const lit = live.closest(".hero-stage").classList.toggle("stage-on");
      live.setAttribute("aria-pressed", lit);
    });

    const noteToggle = document.querySelector("#stage-note-toggle");
    const note = document.querySelector("#stage-note");
    noteToggle.addEventListener("click", () => {
      note.hidden = !note.hidden;
      noteToggle.setAttribute("aria-expanded", !note.hidden);
    });

    const room = document.querySelector("#home");
    const lamp = document.querySelector("#room-lamp");
    const signal = document.querySelector("#room-signal");
    let moonSeen = false;
    let signalTimer;

    function setLamp(lit) {
      lamp.setAttribute("aria-pressed", lit);
      room.toggleAttribute("data-lamp-lit", lit);
      signal.textContent = lit ? "检测到月球来客" : "";
      clearTimeout(signalTimer);
      if (lit) signalTimer = setTimeout(() => { signal.textContent = ""; }, 3200);
      if (lit && !moonSeen) {
        moonSeen = true;
        room.setAttribute("data-moon-reflection", "");
      } else if (!lit) {
        room.removeAttribute("data-moon-reflection");
      }
    }

    lamp.addEventListener("click", () => setLamp(lamp.getAttribute("aria-pressed") === "false"));
    const roomObserver = new MutationObserver(() => {
      if (!room.hidden && !document.body.classList.contains("dark")) return;
      moonSeen = false;
      setLamp(false);
    });
    roomObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    roomObserver.observe(room, { attributes: true, attributeFilter: ["hidden"] });

    const washer = document.querySelector("#room-washer");
    const washerButton = document.querySelector("#washer-toggle");
    const washerStatus = document.querySelector("#washer-status");
    const washerPoses = [...washer.querySelectorAll(".washer-rise img")];
    let lastWasherPose;
    let mealOpenedWasher = false;
    function setWasherOpen(opening) {
      if (opening === washer.classList.contains("washer-open")) return;
      if (opening) {
        const choices = washerPoses.filter((pose) => pose !== lastWasherPose);
        const pose = choices[Math.floor(Math.random() * choices.length)];
        lastWasherPose?.removeAttribute("data-current");
        pose.setAttribute("data-current", "");
        lastWasherPose = pose;
      }
      washer.classList.toggle("washer-open", opening);
      washerButton.setAttribute("aria-expanded", opening);
      washerButton.setAttribute("aria-label", opening ? "关上洗衣机盖" : "打开洗衣机盖");
      washerStatus.textContent = opening ? lastWasherPose.dataset.reveal : "";
    }
    washerButton.addEventListener("click", () => {
      mealOpenedWasher = false;
      setWasherOpen(!washer.classList.contains("washer-open"));
    });

    const fan = document.querySelector("#room-fan");
    const meal = document.querySelector("#room-meal");
    const extraCutlery = document.querySelector("#room-extra-cutlery");
    const extraSpoon = document.querySelector("#room-extra-spoon");
    const mealMemory = document.querySelector("#room-meal-memory");
    let mealTimer;
    let memoryTimer;
    fan.setAttribute("aria-pressed", "false");
    fan.addEventListener("click", () => {
      fan.setAttribute("aria-pressed", fan.getAttribute("aria-pressed") === "false");
    });
    meal.addEventListener("click", () => {
      meal.classList.add("served");
      if (!washer.classList.contains("washer-open")) {
        mealOpenedWasher = true;
        setWasherOpen(true);
      }
      washer.classList.add("meal-served");
      clearTimeout(mealTimer);
      // Allow the lid and pose to finish opening before the one-second pause.
      mealTimer = setTimeout(() => {
        meal.classList.remove("served");
        washer.classList.remove("meal-served");
        const retracting = mealOpenedWasher;
        if (retracting) {
          mealOpenedWasher = false;
          setWasherOpen(false);
        }
        if (extraCutlery.hidden) {
          // Wait for the character to finish sinking before revealing the utensils.
          mealTimer = setTimeout(() => { extraCutlery.hidden = false; }, retracting && !reducedMotion.matches ? 280 : 0);
        }
      }, reducedMotion.matches ? 1000 : 1850);
    });
    extraSpoon.addEventListener("click", () => {
      mealMemory.textContent = "第一次一起吃饭";
      clearTimeout(memoryTimer);
      memoryTimer = setTimeout(() => { mealMemory.textContent = ""; }, 2600);
    });

    const doge = document.querySelector("#doge-run");
    const dogeStatus = document.querySelector("#doge-status");
    document.querySelector("#doge-box").addEventListener("click", () => {
      doge.classList.add("running");
      dogeStatus.textContent = "犬 DOGE 从纸箱钻出来，叼走了一颗星星。";
    });
    doge.addEventListener("animationend", () => {
      doge.classList.remove("running");
      dogeStatus.textContent = "";
    });

    const clockMessage = document.querySelector("#clock-message");
    let clockTimer;
    document.querySelector("#clock-toggle").addEventListener("click", () => {
      clockMessage.textContent = "正在同步月读时间……误差约 8000 年";
      clearTimeout(clockTimer);
      clockTimer = setTimeout(() => { clockMessage.textContent = ""; }, 2400);
    });
  });
})();
