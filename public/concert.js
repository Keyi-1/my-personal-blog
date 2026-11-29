(() => {
  const concert = document.querySelector("#concert");
  const closeup = document.querySelector("#concert-close");
  const canvas = document.querySelector("#concert-lights");
  const lights = canvas.getContext("2d");
  const cue = document.querySelector("#concert-cue");
  const cueLabel = document.querySelector("#concert-cue-label");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const shotDuration = 2850;
  let frame;

  // Coordinates describe the tiers and eaves of the wide stage artwork.
  const eaves = Array.from({ length: 35 }, (_, index) => {
    const x = .143 + index * .714 / 34;
    const distance = Math.abs(x - .5) / .357;
    return [x, .289 - .091 * distance ** 5, distance * 590];
  });
  [[.216, .229], [.243, .228], [.268, .217], [.29, .198], [.308, .179], [.323, .15], [.337, .114]]
    .forEach(([x, y], index) => eaves.push([x, y, 530 + index * 44], [1 - x, y, 530 + index * 44]));

  const tiers = [
    { top: .413, depth: .127, width: .28, bend: .028, delay: 160, count: 150 },
    { top: .30, depth: .075, width: .204, bend: .026, delay: 400, count: 93 },
    { top: .174, depth: .082, width: .144, bend: .049, delay: 640, count: 83 },
    { top: .023, depth: .091, width: .292, bend: .080, delay: 825, count: 125 }
  ];
  const audience = tiers.flatMap((tier) => Array.from({ length: tier.count }, () => {
    const x = Math.random() * tier.width;
    const y = tier.top + tier.bend * x / tier.width + Math.random() * tier.depth;
    const size = .6 + Math.random() * 1.65;
    const delay = tier.delay + Math.random() * 200;
    return [[x, y, size, delay], [1 - x, y, size, delay + 18]];
  }).flat());

  function strength(elapsed, delay, duration) {
    return Math.max(0, Math.min(1, (elapsed - delay) / duration));
  }

  function paint(elapsed = 0) {
    if (!lights) return;
    const { width, height } = canvas;
    lights.clearRect(0, 0, width, height);
    lights.fillStyle = "#75f5ef";
    const audienceFade = 1 - strength(elapsed, 1390, 1040);
    audience.forEach(([x, y, size, delay]) => {
      lights.globalAlpha = strength(elapsed, delay, 320) * audienceFade * (.26 + size * .21);
      lights.fillRect(x * width, y * height, size, size);
    });

    lights.fillStyle = "#fff0b1";
    lights.shadowColor = "#ffc266";
    lights.shadowBlur = 11;
    eaves.forEach(([x, y, delay]) => {
      lights.globalAlpha = .58 + .42 * strength(elapsed, delay, 290);
      lights.beginPath();
      lights.arc(x * width, y * height, 2.75, 0, 2 * Math.PI);
      lights.fill();
    });
    lights.shadowBlur = 0;
    lights.globalAlpha = 1;
  }

  function finishCue() {
    cancelAnimationFrame(frame);
    paint(shotDuration);
    concert.dataset.stage = "lit";
    cue.removeAttribute("aria-disabled");
    cueLabel.textContent = "重放灯光";
  }

  function beginCue() {
    if (concert.dataset.stage === "playing") return;
    if (reducedMotion.matches) {
      finishCue();
      return;
    }
    concert.dataset.stage = "playing";
    cue.setAttribute("aria-disabled", "true");
    const start = performance.now();
    paint(0);
    function animate(now) {
      const elapsed = now - start;
      if (elapsed >= shotDuration) {
        finishCue();
      } else {
        paint(elapsed);
        frame = requestAnimationFrame(animate);
      }
    }
    frame = requestAnimationFrame(animate);
  }

  cue.addEventListener("click", beginCue);
  document.querySelector("#concert-shortcut").addEventListener("click", (event) => {
    if (!document.body.classList.contains("dark") || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    beginCue();
  });

  function markCloseupReady() {
    if (closeup.naturalWidth) concert.setAttribute("data-close-ready", "");
  }
  closeup.addEventListener("load", markCloseupReady);
  markCloseupReady();

  new MutationObserver(() => {
    if (document.body.classList.contains("dark") && !document.body.classList.contains("reading-view")) return;
    cancelAnimationFrame(frame);
    paint();
    delete concert.dataset.stage;
    cue.removeAttribute("aria-disabled");
    cueLabel.textContent = "点亮舞台";
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches && concert.dataset.stage === "playing") finishCue();
  });
  paint();
})();
